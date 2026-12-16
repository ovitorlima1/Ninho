import { Router } from "express";
import { asc, eq } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  authSessions,
  authUsers,
  babies,
  budgetCategories,
  checklistCategories,
  checklistItems,
  checklists,
  deleteAccountSchema,
  emailVerificationTokens,
  giftListItems,
  giftLists,
  giftPledges,
  giftReservations,
  giftShareLinks,
  mediaFiles,
  milestones,
  passwordResetTokens,
  pixAccounts,
  pregnancyJourneys,
  profiles,
} from "@workspace/db/schema";
import { expiredSessionCookie, verifyPassword } from "../lib/auth";
import { accountDeletionLimiter, authAttemptLimiter, limiterKey, passwordResetEmailLimiter, verificationEmailLimiter } from "../lib/rate-limit";
import { deleteAllMedia, removeMediaFiles } from "../lib/media-store";
import { revokeAllSessions } from "../lib/sessions";
import { firstIssueMessage } from "../lib/validation";
import { requireAuth } from "../middlewares/requireAuth";

/** Rotas da conta em si (sessões e LGPD), montadas em `/api/me`. */
const router = Router();

/** POST /api/me/sessions/revoke-all — encerra a conta em todos os aparelhos. */
router.post("/sessions/revoke-all", requireAuth, async (req, res) => {
  try {
    await revokeAllSessions(res.locals.userId as string);
  } catch (err) {
    req.log.error({ err }, "revoke all sessions error");
    res.status(500).json({ error: "Não foi possível sair dos aparelhos agora. Tente novamente." });
    return;
  }
  res.append("Set-Cookie", expiredSessionCookie());
  res.status(204).send();
});

/**
 * GET /api/me/export — todos os dados da conta num arquivo JSON (LGPD, art. 18).
 * O token do link de presentes fica de fora: é uma credencial, não um dado.
 */
router.get("/export", requireAuth, async (req, res) => {
  const userId = res.locals.userId as string;
  try {
    const [account] = await db
      .select({ email: authUsers.email, createdAt: authUsers.createdAt, updatedAt: authUsers.updatedAt })
      .from(authUsers)
      .where(eq(authUsers.id, userId));
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    const items = await db.select().from(checklistItems).where(eq(checklistItems.userId, userId)).orderBy(asc(checklistItems.sortOrder), asc(checklistItems.id));
    const userMilestones = await db.select().from(milestones).where(eq(milestones.userId, userId)).orderBy(asc(milestones.week));
    const lists = await db.select().from(checklists).where(eq(checklists.userId, userId)).orderBy(asc(checklists.sortOrder), asc(checklists.id));
    const categories = await db.select().from(checklistCategories).where(eq(checklistCategories.userId, userId)).orderBy(asc(checklistCategories.sortOrder), asc(checklistCategories.id));
    const shareLinks = await db.select().from(giftShareLinks).where(eq(giftShareLinks.userId, userId)).orderBy(asc(giftShareLinks.id));
    const reservations = await db.select().from(giftReservations).where(eq(giftReservations.userId, userId));
    const presentLists = await db.select().from(giftLists).where(eq(giftLists.userId, userId)).orderBy(asc(giftLists.id));
    const listItems = await db.select().from(giftListItems).where(eq(giftListItems.userId, userId)).orderBy(asc(giftListItems.id));
    const pledges = await db.select().from(giftPledges).where(eq(giftPledges.userId, userId)).orderBy(asc(giftPledges.id));
    const [pix] = await db.select().from(pixAccounts).where(eq(pixAccounts.userId, userId));
    const journeys = await db.select().from(pregnancyJourneys).where(eq(pregnancyJourneys.userId, userId)).orderBy(asc(pregnancyJourneys.id));
    const babyRows = await db.select().from(babies).where(eq(babies.userId, userId)).orderBy(asc(babies.id));
    const photos = await db.select().from(mediaFiles).where(eq(mediaFiles.userId, userId)).orderBy(asc(mediaFiles.id));
    const sessions = await db
      .select({ createdAt: authSessions.createdAt, lastSeenAt: authSessions.lastSeenAt, expiresAt: authSessions.expiresAt, revokedAt: authSessions.revokedAt })
      .from(authSessions)
      .where(eq(authSessions.userId, userId))
      .orderBy(asc(authSessions.createdAt));

    const omitOwner = <T extends { userId: string }>({ userId: _owner, ...rest }: T) => rest;
    const exportedAt = new Date();
    const payload = {
      app: "Ninho",
      exportedAt: exportedAt.toISOString(),
      account: account ?? null,
      profile: profile ? omitOwner(profile) : null,
      // Listas do Enxoval, com as categorias e o valor planejado de cada uma (o orçamento).
      checklists: lists.map(omitOwner),
      checklistCategories: categories.map((category) => ({ ...omitOwner(category), planned: Number(category.planned) })),
      items: items.map((item) => ({ ...omitOwner(item), price: Number(item.price) })),
      milestones: userMilestones.map(omitOwner),
      giftShareLinks: shareLinks.map(({ id, createdAt, revokedAt }) => ({ id, createdAt, revokedAt, active: revokedAt === null })),
      giftReservations: reservations.map(omitOwner),
      // Os tokens (link da lista e link de gerenciamento do convidado) são credenciais e ficam de fora.
      giftLists: presentLists.map(({ token: _token, ...list }) => omitOwner(list)),
      giftListItems: listItems.map(omitOwner),
      giftPledges: pledges.map(({ manageTokenHash: _hash, ...pledge }) => omitOwner(pledge)),
      pixAccount: pix ? omitOwner(pix) : null,
      // Gestação e bebê (jornada da família); comprimento ao nascer em milímetros.
      pregnancyJourneys: journeys.map(omitOwner),
      babies: babyRows.map(omitOwner),
      // As fotos em si ficam nos endereços abaixo; o item aponta para a dele por `photoKey`.
      photos: photos.map(({ key, bytes, width, height, createdAt }) => ({
        key, bytes, width, height, createdAt, url: `${process.env.PUBLIC_APP_URL ?? ""}/api/media/${key}`,
      })),
      sessions,
    };

    const filename = `ninho-meus-dados-${exportedAt.toISOString().slice(0, 10)}.json`;
    res.set("Content-Disposition", `attachment; filename="${filename}"`);
    res.type("application/json").send(JSON.stringify(payload, null, 2));
  } catch (err) {
    req.log.error({ err }, "data export error");
    res.status(500).json({ error: "Não foi possível gerar o arquivo agora. Tente de novo em instantes." });
  }
});

/**
 * DELETE /api/me/account — exclui a conta na hora, com a senha e a palavra
 * EXCLUIR. Tudo sai numa transação: se uma tabela falhar, nada é apagado.
 */
router.delete("/account", requireAuth, async (req, res) => {
  const userId = res.locals.userId as string;
  const parsed = deleteAccountSchema.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    res.status(400).json({ error: firstIssueMessage(parsed.error), field: issue?.path[0] ?? null });
    return;
  }

  const deletionKey = limiterKey("account-deletion:account", userId);
  const rateLimit = await accountDeletionLimiter.consume([deletionKey]);
  if (!rateLimit.allowed) {
    res.set("Retry-After", String(rateLimit.retryAfterSeconds));
    res.status(429).json({ error: "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.", retryAfterSeconds: rateLimit.retryAfterSeconds });
    return;
  }

  try {
    const [user] = await db.select().from(authUsers).where(eq(authUsers.id, userId));
    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      // 400, não 401: senha errada aqui não é sessão expirada.
      res.status(400).json({ error: "Senha incorreta.", field: "password" });
      return;
    }

    const photoKeys = await db.transaction(async (tx) => {
      const keys = await deleteAllMedia(tx, userId);
      await tx.delete(giftReservations).where(eq(giftReservations.userId, userId));
      await tx.delete(giftPledges).where(eq(giftPledges.userId, userId));
      await tx.delete(giftListItems).where(eq(giftListItems.userId, userId));
      await tx.delete(giftLists).where(eq(giftLists.userId, userId));
      await tx.delete(pixAccounts).where(eq(pixAccounts.userId, userId));
      await tx.delete(giftShareLinks).where(eq(giftShareLinks.userId, userId));
      await tx.delete(checklistItems).where(eq(checklistItems.userId, userId));
      await tx.delete(checklistCategories).where(eq(checklistCategories.userId, userId));
      await tx.delete(checklists).where(eq(checklists.userId, userId));
      await tx.delete(milestones).where(eq(milestones.userId, userId));
      await tx.delete(babies).where(eq(babies.userId, userId));
      await tx.delete(pregnancyJourneys).where(eq(pregnancyJourneys.userId, userId));
      await tx.delete(budgetCategories).where(eq(budgetCategories.userId, userId));
      await tx.delete(profiles).where(eq(profiles.userId, userId));
      await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
      await tx.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, userId));
      await tx.delete(authSessions).where(eq(authSessions.userId, userId));
      await tx.delete(authUsers).where(eq(authUsers.id, userId));
      return keys;
    });
    // Os arquivos saem depois que o banco confirmou: se a exclusão falhar, nada se perde (FP-R14).
    await removeMediaFiles(photoKeys);

    // Contadores de tentativa ligados à conta também saem (são só hashes).
    await authAttemptLimiter.release([
      limiterKey("login:account", user.email),
      limiterKey("register:account", user.email),
      deletionKey,
    ]);
    await passwordResetEmailLimiter.release([limiterKey("password-reset:account", user.email)]);
    await verificationEmailLimiter.release([limiterKey("verification-resend:account", user.email)]);

    req.log.info({ event: "account_deleted" }, "account deleted");
    res.append("Set-Cookie", expiredSessionCookie());
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "account deletion error");
    res.status(500).json({ error: "Não foi possível excluir sua conta agora. Nada foi apagado; tente de novo em instantes." });
  }
});

export default router;
