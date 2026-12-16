import { expect, test, type Page } from "@playwright/test";
import { withTestDb } from "./db";
import { createAccount, isoDaysFromToday } from "./support";

/** Jornada da família pela API (spec `jornada-familiar`). O E2E roda com NINHO_JORNADA=1. */

type JourneyView = {
  status: "gestating" | "born" | "ended";
  dueDate: string | null;
  endedAt: string | null;
  baby: { displayName: string; birthDate: string; birthTime: string | null; birthWeightG: number | null; birthLengthCm: number | null } | null;
};

async function readJourney(page: Page): Promise<JourneyView | null> {
  const response = await page.request.get("/api/me/journey");
  expect(response.status(), await response.text()).toBe(200);
  return ((await response.json()) as { journey: JourneyView | null }).journey;
}

async function userIdOf(email: string): Promise<string> {
  return withTestDb(async (db) => {
    const { rows } = await db.query<{ id: string }>("SELECT id FROM auth_users WHERE email = $1", [email]);
    return rows[0]!.id;
  });
}

async function journeyRows(email: string) {
  const userId = await userIdOf(email);
  return withTestDb(async (db) => (await db.query<{ id: number; status: string; due_date: string | null }>(
    "SELECT id, status, due_date FROM pregnancy_journeys WHERE user_id = $1", [userId])).rows);
}

test.describe("leitura da jornada", () => {
  test("JF-18: sem sessão a jornada responde 401", async ({ request }) => {
    const response = await request.get("/api/me/journey");
    expect(response.status()).toBe(401);
  });

  test("JF-15: conta com data prevista ganha uma jornada gestante, sem bebê", async ({ page }) => {
    const dueDate = isoDaysFromToday(60);
    const { email } = await createAccount(page, { dueDate });
    expect(await readJourney(page)).toEqual({ status: "gestating", dueDate, endedAt: null, baby: null });
    const rows = await journeyRows(email);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "gestating", due_date: dueDate });
  });

  test("JF-15: conta sem data prevista recebe null e nada é criado", async ({ page }) => {
    const { email } = await createAccount(page, { dueDate: null });
    expect(await readJourney(page)).toBeNull();
    expect(await journeyRows(email)).toHaveLength(0);
  });

  test("JF-15: duas primeiras leituras ao mesmo tempo deixam uma só jornada", async ({ page }) => {
    const { email } = await createAccount(page, { dueDate: isoDaysFromToday(30) });
    const responses = await Promise.all([1, 2, 3, 4].map(() => page.request.get("/api/me/journey")));
    for (const response of responses) expect(response.status()).toBe(200);
    expect(await journeyRows(email)).toHaveLength(1);
  });
});

const BIRTH = { displayName: "Matteo Zylberstajn", birthDate: isoDaysFromToday(-3), birthTime: "14:05", birthWeightG: 3250, birthLengthCm: 49.5 };

function putBirth(page: Page, data: Record<string, unknown>) {
  return page.request.put("/api/me/journey/birth", { data });
}

async function babyRows(email: string) {
  const userId = await userIdOf(email);
  return withTestDb(async (db) => (await db.query<{ id: number; journey_id: number; display_name: string; birth_length_mm: number | null }>(
    "SELECT id, journey_id, display_name, birth_length_mm FROM babies WHERE user_id = $1", [userId])).rows);
}

test.describe("registrar o nascimento", () => {
  test("JF-02/JF-08: registro grava o bebê, muda para born e copia o nome para o perfil", async ({ page }) => {
    const dueDate = isoDaysFromToday(5);
    const { email } = await createAccount(page, { dueDate });
    const response = await putBirth(page, BIRTH);
    expect(response.status(), await response.text()).toBe(200);
    const expected: JourneyView = {
      status: "born",
      dueDate,
      endedAt: null,
      baby: { displayName: "Matteo Zylberstajn", birthDate: BIRTH.birthDate, birthTime: "14:05", birthWeightG: 3250, birthLengthCm: 49.5 },
    };
    expect((await response.json()).journey).toEqual(expected);
    expect(await readJourney(page)).toEqual(expected);
    expect((await babyRows(email))[0]).toMatchObject({ display_name: "Matteo Zylberstajn", birth_length_mm: 495 });

    const workspace = await (await page.request.get("/api/me/workspace")).json() as { profile: { babyName: string | null } };
    expect(workspace.profile.babyName).toBe("Matteo Zylberstajn");
  });

  test("JF-03: envio repetido e simultâneo mantém um único bebê, com o mesmo id", async ({ page }) => {
    const { email } = await createAccount(page);
    expect((await putBirth(page, BIRTH)).status()).toBe(200);
    const [first] = await babyRows(email);
    const repeated = await Promise.all([putBirth(page, BIRTH), putBirth(page, BIRTH)]);
    for (const response of repeated) expect(response.status()).toBe(200);
    const rows = await babyRows(email);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe(first!.id);
    expect(await journeyRows(email)).toHaveLength(1);
  });

  test("JF-03: duas primeiras confirmações ao mesmo tempo, sem jornada ainda, deixam uma jornada e um bebê", async ({ page }) => {
    const { email } = await createAccount(page, { dueDate: null });
    const responses = await Promise.all([putBirth(page, BIRTH), putBirth(page, BIRTH)]);
    for (const response of responses) expect(response.status(), await response.text()).toBe(200);
    expect(await journeyRows(email)).toHaveLength(1);
    expect(await babyRows(email)).toHaveLength(1);
  });

  test("JF-04 a JF-07: dado inválido responde 400, aponta o campo e não grava nada", async ({ page }) => {
    const { email } = await createAccount(page, { dueDate: isoDaysFromToday(10) });
    const cases: [Record<string, unknown>, string, string][] = [
      [{ displayName: "   " }, "displayName", "Informe o nome do bebê."],
      [{ displayName: "x".repeat(121) }, "displayName", "Informe o nome do bebê."],
      [{ displayName: undefined }, "displayName", "Informe o nome do bebê."],
      [{ birthDate: isoDaysFromToday(3) }, "birthDate", "A data de nascimento não pode estar no futuro."],
      [{ birthDate: isoDaysFromToday(-(3 * 366 + 2)) }, "birthDate", "Use uma data válida."],
      [{ birthDate: "2026-02-31" }, "birthDate", "Use uma data válida."],
      [{ birthDate: undefined }, "birthDate", "Use uma data válida."],
      [{ birthTime: "24:00" }, "birthTime", "Use a hora no formato 00:00."],
      [{ birthTime: "9:5" }, "birthTime", "Use a hora no formato 00:00."],
      [{ birthWeightG: 299 }, "birthWeightG", "O peso deve ficar entre 300 e 7000 g."],
      [{ birthWeightG: 7001 }, "birthWeightG", "O peso deve ficar entre 300 e 7000 g."],
      [{ birthWeightG: 3250.5 }, "birthWeightG", "O peso deve ficar entre 300 e 7000 g."],
      [{ birthLengthCm: 19.9 }, "birthLengthCm", "O comprimento deve ficar entre 20 e 65 cm."],
      [{ birthLengthCm: 65.1 }, "birthLengthCm", "O comprimento deve ficar entre 20 e 65 cm."],
      [{ birthLengthCm: 49.55 }, "birthLengthCm", "Use no máximo uma casa decimal no comprimento."],
    ];
    for (const [change, field, message] of cases) {
      const response = await putBirth(page, { ...BIRTH, ...change });
      expect(response.status(), JSON.stringify(change)).toBe(400);
      expect(await response.json(), JSON.stringify(change)).toEqual({ error: message, field });
    }
    expect(await babyRows(email)).toHaveLength(0);
    expect((await readJourney(page))?.status).toBe("gestating");
  });

  test("os limites aceitos: hoje, 300 g, 7000 g, 20 cm e 65 cm", async ({ page }) => {
    await createAccount(page);
    for (const change of [
      { birthDate: isoDaysFromToday(0) },
      { birthWeightG: 300, birthLengthCm: 20 },
      { birthWeightG: 7000, birthLengthCm: 65 },
    ]) {
      const response = await putBirth(page, { ...BIRTH, ...change });
      expect(response.status(), JSON.stringify(change)).toBe(200);
    }
  });

  test("JF-09: conta sem data prevista registra direto, com a jornada já born", async ({ page }) => {
    const { email } = await createAccount(page, { dueDate: null });
    const response = await putBirth(page, { displayName: "Lia", birthDate: isoDaysFromToday(-1) });
    expect(response.status()).toBe(200);
    expect((await response.json()).journey).toEqual({
      status: "born", dueDate: null, endedAt: null,
      baby: { displayName: "Lia", birthDate: isoDaysFromToday(-1), birthTime: null, birthWeightG: null, birthLengthCm: null },
    });
    expect(await journeyRows(email)).toHaveLength(1);
  });

  test("JF-14: corrigir mantém o mesmo bebê e apaga os opcionais enviados vazios", async ({ page }) => {
    const { email } = await createAccount(page);
    await putBirth(page, BIRTH);
    const [before] = await babyRows(email);
    const response = await putBirth(page, { displayName: "Matteo", birthDate: isoDaysFromToday(-4), birthTime: null, birthWeightG: null, birthLengthCm: null });
    expect(response.status()).toBe(200);
    expect((await response.json()).journey.baby).toEqual({
      displayName: "Matteo", birthDate: isoDaysFromToday(-4), birthTime: null, birthWeightG: null, birthLengthCm: null,
    });
    const [after] = await babyRows(email);
    expect(after!.id).toBe(before!.id);
  });

  test("JF-19: ids e dono vindos no corpo não alcançam outra conta", async ({ page, browser, baseURL }) => {
    const { email: emailA } = await createAccount(page);
    await putBirth(page, BIRTH);
    const [babyA] = await babyRows(emailA);
    const userA = await userIdOf(emailA);

    const contextB = await browser.newContext({ baseURL });
    const pageB = await contextB.newPage();
    const { email: emailB } = await createAccount(pageB);
    const forged = await putBirth(pageB, {
      ...BIRTH, displayName: "Invasor", id: babyA!.id, babyId: babyA!.id, journeyId: babyA!.journey_id, ownerUserId: userA, userId: userA,
    });
    expect(forged.status()).toBe(200);

    const [stillA] = await babyRows(emailA);
    expect(stillA).toMatchObject({ id: babyA!.id, display_name: "Matteo Zylberstajn" });
    const [babyB] = await babyRows(emailB);
    expect(babyB).toMatchObject({ display_name: "Invasor" });
    expect(babyB!.id).not.toBe(babyA!.id);
    await contextB.close();
  });

  test("borda: jornada encerrada recusa o registro com 409", async ({ page }) => {
    const { email } = await createAccount(page);
    await readJourney(page);
    const userId = await userIdOf(email);
    await withTestDb((db) => db.query("UPDATE pregnancy_journeys SET status = 'ended', ended_at = now() WHERE user_id = $1", [userId]));
    const response = await putBirth(page, BIRTH);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: "Retome o acompanhamento antes de registrar o nascimento." });
    expect(await babyRows(email)).toHaveLength(0);
  });

  test("JF-18: sem sessão o registro responde 401", async ({ request }) => {
    expect((await request.put("/api/me/journey/birth", { data: BIRTH })).status()).toBe(401);
  });
});

test.describe("encerrar e retomar", () => {
  async function listsSnapshot(page: Page) {
    const workspace = await (await page.request.get("/api/me/workspace")).json() as Record<string, unknown>;
    return { lists: workspace.lists, categories: workspace.categories, items: workspace.items, milestones: workspace.milestones };
  }

  test("JF-25/JF-26: encerrar sem motivo, retomar com a data do perfil, sem apagar nada", async ({ page }) => {
    const dueDate = isoDaysFromToday(40);
    await createAccount(page, { dueDate });
    await readJourney(page);
    const before = await listsSnapshot(page);

    const ended = await page.request.post("/api/me/journey/end");
    expect(ended.status()).toBe(200);
    const endedJourney = (await ended.json()).journey as JourneyView;
    expect(endedJourney).toMatchObject({ status: "ended", dueDate, baby: null });
    expect(endedJourney.endedAt).not.toBeNull();
    expect(await listsSnapshot(page)).toEqual(before);

    // Repetir não muda nada.
    expect((await page.request.post("/api/me/journey/end")).status()).toBe(200);

    // A data prevista mudou no perfil enquanto estava encerrada: retomar usa a do perfil.
    const newDue = isoDaysFromToday(45);
    expect((await page.request.put("/api/me/profile", { data: { dueDate: newDue } })).ok()).toBe(true);
    const resumed = await page.request.post("/api/me/journey/resume");
    expect(resumed.status()).toBe(200);
    expect((await resumed.json()).journey).toEqual({ status: "gestating", dueDate: newDue, endedAt: null, baby: null });
    expect(await listsSnapshot(page)).toEqual(before);
  });

  test("JF-25: conta sem jornada pode encerrar; a jornada nasce encerrada", async ({ page }) => {
    const { email } = await createAccount(page, { dueDate: null });
    const ended = await page.request.post("/api/me/journey/end");
    expect(ended.status()).toBe(200);
    expect((await ended.json()).journey).toMatchObject({ status: "ended", dueDate: null, baby: null });
    expect(await journeyRows(email)).toHaveLength(1);
  });

  test("JF-26: depois do nascimento, encerrar responde 409 e nada muda", async ({ page }) => {
    await createAccount(page);
    await putBirth(page, BIRTH);
    const response = await page.request.post("/api/me/journey/end");
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: "O nascimento já foi registrado." });
    expect((await readJourney(page))?.status).toBe("born");
  });

  test("JF-26: retomar o que não está encerrado responde 409", async ({ page }) => {
    await createAccount(page);
    await readJourney(page);
    const gestating = await page.request.post("/api/me/journey/resume");
    expect(gestating.status()).toBe(409);
    expect(await gestating.json()).toEqual({ error: "O acompanhamento não está encerrado." });
    await putBirth(page, BIRTH);
    expect((await page.request.post("/api/me/journey/resume")).status()).toBe(409);
    expect((await readJourney(page))?.status).toBe("born");
  });

  test("JF-18: sem sessão encerrar e retomar respondem 401", async ({ request }) => {
    expect((await request.post("/api/me/journey/end")).status()).toBe(401);
    expect((await request.post("/api/me/journey/resume")).status()).toBe(401);
  });
});
