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
