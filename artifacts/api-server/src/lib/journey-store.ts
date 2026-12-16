import { and, eq, isNull } from "drizzle-orm";
import { db } from "@workspace/db";
import { babies, pregnancyJourneys, profiles, type Baby, type BirthInput, type Journey } from "@workspace/db/schema";
import { canTransition, lengthCmToMm, toJourneyView, type JourneyView } from "./journey-rules";

type Db = typeof db;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Executor = Db | Tx;

/** A jornada não arquivada da conta (no máximo uma, pelo índice único parcial). */
export async function findActiveJourney(executor: Executor, userId: string): Promise<Journey | undefined> {
  const [journey] = await executor
    .select()
    .from(pregnancyJourneys)
    .where(and(eq(pregnancyJourneys.userId, userId), isNull(pregnancyJourneys.archivedAt)));
  return journey;
}

export async function findBaby(executor: Executor, journeyId: number): Promise<Baby | undefined> {
  const [baby] = await executor.select().from(babies).where(eq(babies.journeyId, journeyId));
  return baby;
}

export async function journeyView(executor: Executor, journey: Journey): Promise<JourneyView> {
  return toJourneyView(journey, await findBaby(executor, journey.id));
}

/**
 * Jornada da conta para leitura. Conta antiga com data prevista ganha a jornada
 * aqui, uma única vez (o deploy usa `drizzle-kit push`, que não roda script de
 * dados). Sem data prevista nada é criado: o Ninho não inventa gestação.
 */
export async function ensureJourney(userId: string): Promise<JourneyView | null> {
  const existing = await findActiveJourney(db, userId);
  if (existing) return journeyView(db, existing);

  const [profile] = await db.select({ dueDate: profiles.dueDate }).from(profiles).where(eq(profiles.userId, userId));
  if (!profile?.dueDate) return null;

  // Duas leituras ao mesmo tempo: o índice único parcial deixa só uma inserção passar.
  await db.insert(pregnancyJourneys).values({ userId, status: "gestating", dueDate: profile.dueDate }).onConflictDoNothing();
  const created = await findActiveJourney(db, userId);
  return created ? journeyView(db, created) : null;
}

export class JourneyConflict extends Error {}

/**
 * Registra ou corrige o nascimento numa transação: cria a jornada se faltar,
 * grava o bebê (um por jornada; repetir o envio atualiza o mesmo), marca a
 * jornada como `born` e copia o nome para o perfil.
 */
export async function registerBirth(userId: string, input: BirthInput): Promise<JourneyView> {
  return db.transaction(async (tx) => {
    let journey = await findActiveJourney(tx, userId);
    if (!canTransition(journey?.status ?? null, "register")) {
      throw new JourneyConflict("Retome o acompanhamento antes de registrar o nascimento.");
    }
    if (!journey) {
      const [profile] = await tx.select({ dueDate: profiles.dueDate }).from(profiles).where(eq(profiles.userId, userId));
      await tx.insert(pregnancyJourneys).values({ userId, status: "born", dueDate: profile?.dueDate ?? null }).onConflictDoNothing();
      journey = await findActiveJourney(tx, userId);
      if (!journey) throw new Error("journey not created");
    }

    const now = new Date();
    const values = {
      displayName: input.displayName,
      birthDate: input.birthDate,
      birthTime: input.birthTime ?? null,
      birthWeightG: input.birthWeightG ?? null,
      birthLengthMm: input.birthLengthCm == null ? null : lengthCmToMm(input.birthLengthCm),
      updatedAt: now,
    };
    await tx.insert(babies).values({ journeyId: journey.id, userId, ...values })
      .onConflictDoUpdate({ target: babies.journeyId, set: values });
    const [born] = await tx.update(pregnancyJourneys).set({ status: "born", updatedAt: now })
      .where(eq(pregnancyJourneys.id, journey.id)).returning();
    await tx.update(profiles).set({ babyName: input.displayName, updatedAt: now }).where(eq(profiles.userId, userId));
    return journeyView(tx, born!);
  });
}

async function profileDueDate(executor: Executor, userId: string): Promise<string | null> {
  const [profile] = await executor.select({ dueDate: profiles.dueDate }).from(profiles).where(eq(profiles.userId, userId));
  return profile?.dueDate ?? null;
}

/**
 * Encerra o acompanhamento da gestação sem pedir motivo. Nada é apagado.
 * Repetir em jornada já encerrada devolve a mesma jornada.
 */
export async function endJourney(userId: string): Promise<JourneyView> {
  return db.transaction(async (tx) => {
    const journey = await findActiveJourney(tx, userId);
    if (journey?.status === "ended") return journeyView(tx, journey);
    if (!canTransition(journey?.status ?? null, "end")) throw new JourneyConflict("O nascimento já foi registrado.");
    const now = new Date();
    if (!journey) {
      await tx.insert(pregnancyJourneys)
        .values({ userId, status: "ended", dueDate: await profileDueDate(tx, userId), endedAt: now })
        .onConflictDoNothing();
      const created = await findActiveJourney(tx, userId);
      if (!created) throw new Error("journey not created");
      return journeyView(tx, created);
    }
    const [ended] = await tx.update(pregnancyJourneys).set({ status: "ended", endedAt: now, updatedAt: now })
      .where(eq(pregnancyJourneys.id, journey.id)).returning();
    return journeyView(tx, ended!);
  });
}

/** Retoma o acompanhamento encerrado, com a data prevista que está no perfil. */
export async function resumeJourney(userId: string): Promise<JourneyView> {
  return db.transaction(async (tx) => {
    const journey = await findActiveJourney(tx, userId);
    if (!journey || !canTransition(journey.status, "resume")) throw new JourneyConflict("O acompanhamento não está encerrado.");
    const now = new Date();
    const [resumed] = await tx.update(pregnancyJourneys)
      .set({ status: "gestating", dueDate: await profileDueDate(tx, userId), endedAt: null, updatedAt: now })
      .where(eq(pregnancyJourneys.id, journey.id)).returning();
    return journeyView(tx, resumed!);
  });
}

/**
 * A data prevista é editada no Perfil; enquanto a jornada está em `gestating`,
 * a jornada acompanha. Nascido ou encerrado, a jornada guarda a data que tinha.
 */
export async function syncDueDate(executor: Executor, userId: string, dueDate: string | null): Promise<void> {
  await executor.update(pregnancyJourneys).set({ dueDate, updatedAt: new Date() }).where(and(
    eq(pregnancyJourneys.userId, userId),
    isNull(pregnancyJourneys.archivedAt),
    eq(pregnancyJourneys.status, "gestating"),
  ));
}
