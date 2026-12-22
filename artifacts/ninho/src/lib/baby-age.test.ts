import assert from "node:assert/strict";
import { test } from "vitest";
import { babyAgeLabel, todayIso } from "./baby-age";

test("JF-13/borda: no dia do nascimento mostra 'Nasceu hoje'", () => {
  assert.equal(babyAgeLabel("2026-12-16", "2026-12-16"), "Nasceu hoje");
});

test("JF-13: antes de 1 mês civil conta dias, com singular para 1", () => {
  assert.equal(babyAgeLabel("2026-12-15", "2026-12-16"), "1 dia");
  assert.equal(babyAgeLabel("2026-01-01", "2026-01-31"), "30 dias");
});

test("JF-13: de 1 a 11 meses mostra meses e dias, sem 'e 0 dias'", () => {
  assert.equal(babyAgeLabel("2026-11-16", "2026-12-16"), "1 mês");
  assert.equal(babyAgeLabel("2026-11-04", "2026-12-16"), "1 mês e 12 dias");
  assert.equal(babyAgeLabel("2026-10-15", "2026-12-16"), "2 meses e 1 dia");
  assert.equal(babyAgeLabel("2025-01-01", "2025-12-31"), "11 meses e 30 dias");
});

test("JF-13: a partir de 12 meses mostra anos e meses, sem 'e 0 meses'", () => {
  assert.equal(babyAgeLabel("2025-12-16", "2026-12-16"), "1 ano");
  assert.equal(babyAgeLabel("2025-10-16", "2026-12-20"), "1 ano e 2 meses");
  assert.equal(babyAgeLabel("2025-11-16", "2026-12-16"), "1 ano e 1 mês");
  assert.equal(babyAgeLabel("2024-12-16", "2026-12-16"), "2 anos");
});

test("JF-13: nascido em 31/01, o mês fecha no último dia de fevereiro", () => {
  assert.equal(babyAgeLabel("2026-01-31", "2026-02-27"), "27 dias");
  assert.equal(babyAgeLabel("2026-01-31", "2026-02-28"), "1 mês");
  assert.equal(babyAgeLabel("2026-01-31", "2026-03-01"), "1 mês e 1 dia");
  assert.equal(babyAgeLabel("2026-01-31", "2026-03-31"), "2 meses");
});

test("JF-13: só datas civis — a troca de horário de verão não muda a contagem", () => {
  // EUA trocam o horário em 08/03/2026; Brasil não tem horário de verão. Resultado igual.
  assert.equal(babyAgeLabel("2026-03-01", "2026-03-31"), "30 dias");
  assert.equal(babyAgeLabel("2026-10-01", "2026-10-31"), "30 dias");
});

test("todayIso usa a data local do aparelho", () => {
  assert.equal(todayIso(new Date(2026, 11, 16, 23, 59)), "2026-12-16");
  assert.equal(todayIso(new Date(2026, 0, 1, 0, 1)), "2026-01-01");
});
