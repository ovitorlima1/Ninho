import type { NextFunction, Request, Response } from "express";
import type { Baby, Journey, JourneyStatus } from "@workspace/db/schema";

/** Regras puras da jornada (sem banco), testadas em `journey-rules.test.ts`. */

export function isJourneyEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.NINHO_JORNADA === "1";
}

/**
 * Porta das rotas da jornada: desligada, responde 404 antes de qualquer
 * autenticação, como se a rota não existisse (JF-17). A flag é lida a cada requisição.
 */
export function journeyGuard(env: Record<string, string | undefined> = process.env) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    if (!isJourneyEnabled(env)) {
      res.status(404).json({ error: "Não encontrado." });
      return;
    }
    next();
  };
}

function utcIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Limites da data de nascimento. "Hoje" no servidor é o dia UTC; aceita até um
 * dia à frente porque a mãe pode estar num fuso em que já é amanhã em UTC (ou vice-versa).
 */
export function birthDateProblem(birthDate: string, now: Date): "future" | "too_old" | null {
  const latest = utcIsoDate(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)));
  if (birthDate > latest) return "future";
  const earliest = utcIsoDate(new Date(Date.UTC(now.getUTCFullYear() - 3, now.getUTCMonth(), now.getUTCDate())));
  if (birthDate < earliest) return "too_old";
  return null;
}

export type JourneyAction = "register" | "end" | "resume";

/** `born` é final nesta fase: só aceita a correção dos dados (register). */
export function canTransition(from: JourneyStatus | null, action: JourneyAction): boolean {
  switch (action) {
    case "register":
      return from !== "ended";
    case "end":
      return from === null || from === "gestating";
    case "resume":
      return from === "ended";
  }
}

export function lengthCmToMm(cm: number): number {
  return Math.round(cm * 10);
}

export type JourneyView = {
  status: JourneyStatus;
  dueDate: string | null;
  endedAt: string | null;
  baby: {
    displayName: string;
    birthDate: string;
    birthTime: string | null;
    birthWeightG: number | null;
    birthLengthCm: number | null;
  } | null;
};

/** O que o front recebe: sem ids nem dono, comprimento em centímetros. */
export function toJourneyView(journey: Journey, baby: Baby | undefined): JourneyView {
  return {
    status: journey.status,
    dueDate: journey.dueDate,
    endedAt: journey.endedAt ? journey.endedAt.toISOString() : null,
    baby: baby
      ? {
          displayName: baby.displayName,
          birthDate: baby.birthDate,
          birthTime: baby.birthTime,
          birthWeightG: baby.birthWeightG,
          birthLengthCm: baby.birthLengthMm === null ? null : baby.birthLengthMm / 10,
        }
      : null,
  };
}
