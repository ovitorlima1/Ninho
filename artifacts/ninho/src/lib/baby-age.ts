/**
 * Idade do bebê pela data civil de nascimento (sem hora, sem fuso). Toda a
 * conta é feita sobre "YYYY-MM-DD" em UTC, então o horário de verão não entra.
 */

const DAY_MS = 86_400_000;

function parts(iso: string): [number, number, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return [y!, m! - 1, d!];
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/** Dia do "mêsversário" num mês: do dia 31 para um mês sem 31, vale o último dia. */
function anniversary(year: number, month: number, birthDay: number): number {
  const normalizedYear = year + Math.floor(month / 12);
  const normalizedMonth = ((month % 12) + 12) % 12;
  return Date.UTC(normalizedYear, normalizedMonth, Math.min(birthDay, daysInMonth(normalizedYear, normalizedMonth)));
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function babyAgeLabel(birthDate: string, today: string): string {
  const [by, bm, bd] = parts(birthDate);
  const [ty, tm, td] = parts(today);
  const todayMs = Date.UTC(ty, tm, td);

  let months = (ty - by) * 12 + (tm - bm);
  if (anniversary(by, bm + months, bd) > todayMs) months -= 1;

  if (months <= 0) {
    const days = Math.round((todayMs - Date.UTC(by, bm, bd)) / DAY_MS);
    return days <= 0 ? "Nasceu hoje" : plural(days, "dia", "dias");
  }

  if (months < 12) {
    const days = Math.round((todayMs - anniversary(by, bm + months, bd)) / DAY_MS);
    const label = plural(months, "mês", "meses");
    return days > 0 ? `${label} e ${plural(days, "dia", "dias")}` : label;
  }

  const years = Math.floor(months / 12);
  const rest = months % 12;
  const label = plural(years, "ano", "anos");
  return rest > 0 ? `${label} e ${plural(rest, "mês", "meses")}` : label;
}

/** Data de hoje no aparelho, "YYYY-MM-DD". */
export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
