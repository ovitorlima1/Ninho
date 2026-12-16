import { Router, type NextFunction, type Request, type Response } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { isJourneyEnabled } from "../lib/journey-rules";
import { ensureJourney } from "../lib/journey-store";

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

export default router;
