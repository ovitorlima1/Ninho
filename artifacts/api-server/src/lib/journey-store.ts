import { and, eq, isNull } from "drizzle-orm";
import { db } from "@workspace/db";
import { babies, pregnancyJourneys, profiles, type Baby, type Journey } from "@workspace/db/schema";
import { toJourneyView, type JourneyView } from "./journey-rules";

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
