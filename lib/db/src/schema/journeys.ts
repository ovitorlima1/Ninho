import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { isoDate } from "./profiles";

/**
 * Jornada da família: a gestação e, depois do nascimento, o bebê. Base das
 * fases seguintes (pré-parto, rotina do bebê, pós-parto). Uma jornada não
 * arquivada por conta nesta fase; `archived_at` fica para a segunda gestação.
 */
export const JOURNEY_STATUSES = ["gestating", "born", "ended"] as const;
export type JourneyStatus = (typeof JOURNEY_STATUSES)[number];

export const pregnancyJourneys = pgTable(
  "pregnancy_journeys",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    status: text("status").$type<JourneyStatus>().notNull().default("gestating"),
    /** "YYYY-MM-DD"; cópia da data prevista do perfil enquanto a jornada está em `gestating`. */
    dueDate: text("due_date"),
    endedAt: timestamp("ended_at"),
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("pregnancy_journeys_user_id_idx").on(table.userId),
    uniqueIndex("pregnancy_journeys_user_active_idx").on(table.userId).where(sql`${table.archivedAt} is null`),
    check("pregnancy_journeys_status_check", sql`${table.status} in ('gestating', 'born', 'ended')`),
  ],
);

export const babies = pgTable(
  "babies",
  {
    id: serial("id").primaryKey(),
    journeyId: integer("journey_id").notNull().references(() => pregnancyJourneys.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    displayName: text("display_name").notNull(),
    /** Data civil do nascimento, "YYYY-MM-DD". */
    birthDate: text("birth_date").notNull(),
    /** Hora civil do nascimento, "HH:MM". */
    birthTime: text("birth_time"),
    birthWeightG: integer("birth_weight_g"),
    /** Comprimento em milímetros (a tela usa centímetros com uma casa). */
    birthLengthMm: integer("birth_length_mm"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("babies_journey_id_idx").on(table.journeyId),
    index("babies_user_id_idx").on(table.userId),
  ],
);

export const BIRTH_WEIGHT_RANGE_G = { min: 300, max: 7000 } as const;
export const BIRTH_LENGTH_RANGE_CM = { min: 20, max: 65 } as const;

/**
 * Dados do registro e da correção do nascimento. Só os campos abaixo passam:
 * ids e dono vindos do corpo são descartados pelo Zod.
 * Os limites de data (futuro e 3 anos) dependem de "hoje" e ficam na API.
 */
export const birthInputSchema = z.object({
  displayName: z.string({ error: "Informe o nome do bebê." }).trim().min(1, "Informe o nome do bebê.").max(120, "Informe o nome do bebê."),
  birthDate: z.string({ error: "Use uma data válida." }).pipe(isoDate),
  birthTime: z.string({ error: "Use a hora no formato 00:00." }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a hora no formato 00:00.").optional().nullable(),
  birthWeightG: z
    .number({ error: "O peso deve ficar entre 300 e 7000 g." })
    .int("O peso deve ficar entre 300 e 7000 g.")
    .min(BIRTH_WEIGHT_RANGE_G.min, "O peso deve ficar entre 300 e 7000 g.")
    .max(BIRTH_WEIGHT_RANGE_G.max, "O peso deve ficar entre 300 e 7000 g.")
    .optional()
    .nullable(),
  birthLengthCm: z
    .number({ error: "O comprimento deve ficar entre 20 e 65 cm." })
    .min(BIRTH_LENGTH_RANGE_CM.min, "O comprimento deve ficar entre 20 e 65 cm.")
    .max(BIRTH_LENGTH_RANGE_CM.max, "O comprimento deve ficar entre 20 e 65 cm.")
    .refine((value) => Number.isInteger(Math.round(value * 10)) && Math.abs(value * 10 - Math.round(value * 10)) < 1e-9, "Use no máximo uma casa decimal no comprimento.")
    .optional()
    .nullable(),
});

export type Journey = typeof pregnancyJourneys.$inferSelect;
export type Baby = typeof babies.$inferSelect;
export type BirthInput = z.infer<typeof birthInputSchema>;
