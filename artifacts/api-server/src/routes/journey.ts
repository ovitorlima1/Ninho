import { Router, type NextFunction, type Request, type Response } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { birthInputSchema } from "@workspace/db/schema";
import { ensureUserInitialized } from "../lib/seed";
import { birthDateProblem, isJourneyEnabled } from "../lib/journey-rules";
import { endJourney, ensureJourney, JourneyConflict, registerBirth, resumeJourney } from "../lib/journey-store";

/**
 * Jornada da família (gestação e bebê). As rotas são no singular: operam só
 * sobre a jornada da conta da sessão e não recebem id na URL (JF-18).
 */
const router = Router();

/** Desligada (`NINHO_JORNADA` diferente de "1"), a jornada não existe para ninguém (JF-17). */
function journeyEnabled(_req: Request, res: Response, next: NextFunction): void {
  if (!isJourneyEnabled()) {
    res.status(404).json({ error: "Não encontrado." });
    return;
  }
  next();
}

router.use("/journey", journeyEnabled, requireAuth);

/** GET /api/me/journey — a jornada da conta, ou `null` se ainda não houver. */
router.get("/journey", async (req, res) => {
  const userId = res.locals.userId as string;
  try {
    res.json({ journey: await ensureJourney(userId) });
  } catch (err) {
    req.log.error({ err }, "journey read error");
    res.status(500).json({ error: "Não foi possível carregar a jornada agora." });
  }
});

/**
 * PUT /api/me/journey/birth — registra ou corrige o nascimento. Repetir o mesmo
 * envio não cria outro bebê. Ids e dono no corpo são descartados pelo esquema.
 * Nada do bebê vai para o log (JF-21).
 */
router.put("/journey/birth", async (req, res) => {
  const userId = res.locals.userId as string;
  const parsed = birthInputSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    res.status(400).json({ error: issue.message, field: String(issue.path[0] ?? "") });
    return;
  }
  const problem = birthDateProblem(parsed.data.birthDate, new Date());
  if (problem) {
    res.status(400).json({
      error: problem === "future" ? "A data de nascimento não pode estar no futuro." : "Use uma data válida.",
      field: "birthDate",
    });
    return;
  }
  try {
    await ensureUserInitialized(userId);
    const journey = await registerBirth(userId, parsed.data);
    req.log.info({ event: "journey_birth_registered" }, "journey birth registered");
    res.json({ journey });
  } catch (err) {
    if (err instanceof JourneyConflict) {
      res.status(409).json({ error: err.message });
      return;
    }
    req.log.error({ err }, "journey birth error");
    res.status(500).json({ error: "Não foi possível registrar o nascimento agora." });
  }
});

async function changeJourney(req: Request, res: Response, change: (userId: string) => ReturnType<typeof endJourney>, event: string) {
  const userId = res.locals.userId as string;
  try {
    await ensureUserInitialized(userId);
    const journey = await change(userId);
    req.log.info({ event }, event);
    res.json({ journey });
  } catch (err) {
    if (err instanceof JourneyConflict) {
      res.status(409).json({ error: err.message });
      return;
    }
    req.log.error({ err }, "journey change error");
    res.status(500).json({ error: "Não foi possível atualizar o acompanhamento agora." });
  }
}

/** POST /api/me/journey/end — encerra o acompanhamento da gestação (sem motivo). */
router.post("/journey/end", (req, res) => changeJourney(req, res, endJourney, "journey_ended"));

/** POST /api/me/journey/resume — volta a acompanhar a gestação. */
router.post("/journey/resume", (req, res) => changeJourney(req, res, resumeJourney, "journey_resumed"));

export default router;
