import assert from "node:assert/strict";
import { test } from "vitest";
import type { Baby, Journey } from "@workspace/db/schema";
import type { Request, Response } from "express";
import { birthDateProblem, canTransition, isJourneyEnabled, journeyGuard, lengthCmToMm, toJourneyView } from "./journey-rules";

function runGuard(env: Record<string, string | undefined>) {
  const sent: { status?: number; body?: unknown } = {};
  let passed = false;
  const res = {
    status(code: number) { sent.status = code; return this; },
    json(body: unknown) { sent.body = body; return this; },
  } as unknown as Response;
  journeyGuard(env)({} as Request, res, () => { passed = true; });
  return { passed, ...sent };
}

test("JF-17: desligada, as rotas da jornada respondem 404 e não seguem adiante", () => {
  assert.deepEqual(runGuard({}), { passed: false, status: 404, body: { error: "Não encontrado." } });
  assert.deepEqual(runGuard({ NINHO_JORNADA: "0" }), { passed: false, status: 404, body: { error: "Não encontrado." } });
  assert.deepEqual(runGuard({ NINHO_JORNADA: "1" }), { passed: true });
});

// 16/12/2026 às 23:30 UTC (20:30 em Brasília).
const NOW = new Date("2026-12-16T23:30:00Z");

test("JF-17: a jornada só liga com NINHO_JORNADA=1", () => {
  assert.equal(isJourneyEnabled({ NINHO_JORNADA: "1" }), true);
  assert.equal(isJourneyEnabled({}), false);
  assert.equal(isJourneyEnabled({ NINHO_JORNADA: "0" }), false);
  assert.equal(isJourneyEnabled({ NINHO_JORNADA: "true" }), false);
});

test("JF-05: o servidor aceita até 1 dia à frente do dia UTC e recusa depois disso", () => {
  assert.equal(birthDateProblem("2026-12-16", NOW), null);
  assert.equal(birthDateProblem("2026-12-17", NOW), null);
  assert.equal(birthDateProblem("2026-12-18", NOW), "future");
  assert.equal(birthDateProblem("2027-01-01", NOW), "future");
});

test("JF-06: 3 anos exatos é aceito; um dia antes é recusado", () => {
  assert.equal(birthDateProblem("2023-12-16", NOW), null);
  assert.equal(birthDateProblem("2023-12-15", NOW), "too_old");
  assert.equal(birthDateProblem("2020-01-01", NOW), "too_old");
});

test("JF-26: transições válidas da jornada", () => {
  // Registrar: sem jornada, gestante e (corrigir) nascido.
  assert.equal(canTransition(null, "register"), true);
  assert.equal(canTransition("gestating", "register"), true);
  assert.equal(canTransition("born", "register"), true);
  assert.equal(canTransition("ended", "register"), false);
  // Encerrar: só gestação (ou conta ainda sem jornada).
  assert.equal(canTransition(null, "end"), true);
  assert.equal(canTransition("gestating", "end"), true);
  assert.equal(canTransition("born", "end"), false);
  assert.equal(canTransition("ended", "end"), false);
  // Retomar: só o que foi encerrado.
  assert.equal(canTransition("ended", "resume"), true);
  assert.equal(canTransition("gestating", "resume"), false);
  assert.equal(canTransition("born", "resume"), false);
  assert.equal(canTransition(null, "resume"), false);
});

test("comprimento em cm com uma casa vira milímetros inteiros", () => {
  assert.equal(lengthCmToMm(49.5), 495);
  assert.equal(lengthCmToMm(50), 500);
  assert.equal(lengthCmToMm(48.3), 483);
});

test("JF-18: a visão da jornada não leva ids nem dono e devolve o comprimento em cm", () => {
  const createdAt = new Date("2026-12-01T10:00:00Z");
  const journey: Journey = {
    id: 7, userId: "user-a", status: "born", dueDate: "2026-12-20", endedAt: null, archivedAt: null, createdAt, updatedAt: createdAt,
  };
  const baby: Baby = {
    id: 3, journeyId: 7, userId: "user-a", displayName: "Matteo", birthDate: "2026-12-10", birthTime: "14:05",
    birthWeightG: 3250, birthLengthMm: 495, createdAt, updatedAt: createdAt,
  };
  assert.deepEqual(toJourneyView(journey, baby), {
    status: "born",
    dueDate: "2026-12-20",
    endedAt: null,
    baby: { displayName: "Matteo", birthDate: "2026-12-10", birthTime: "14:05", birthWeightG: 3250, birthLengthCm: 49.5 },
  });
  const ended: Journey = { ...journey, status: "ended", endedAt: new Date("2026-12-02T08:00:00Z") };
  assert.deepEqual(toJourneyView(ended, undefined), { status: "ended", dueDate: "2026-12-20", endedAt: "2026-12-02T08:00:00.000Z", baby: null });
  const optionalsEmpty = toJourneyView(journey, { ...baby, birthTime: null, birthWeightG: null, birthLengthMm: null });
  assert.deepEqual(optionalsEmpty.baby, { displayName: "Matteo", birthDate: "2026-12-10", birthTime: null, birthWeightG: null, birthLengthCm: null });
});
