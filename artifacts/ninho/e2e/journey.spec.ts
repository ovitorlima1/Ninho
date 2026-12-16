import { expect, test, type Page } from "@playwright/test";
import { babyAgeLabel } from "../src/lib/baby-age";
import { createAccount, expectAccessible, isoDaysFromToday } from "./support";

/** Jornada da família pela tela (spec `jornada-familiar`). O E2E roda com NINHO_JORNADA=1. */

async function expectNoSideScroll(page: Page) {
  const [scrollWidth, clientWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scrollWidth, "rolagem lateral").toBeLessThanOrEqual(clientWidth);
}

test.describe("nascimento no Perfil", () => {
  test("JF-01: o Perfil mostra a seção Nascimento com 'registrar nascimento'", async ({ page }) => {
    await createAccount(page);
    await page.goto("/profile");
    const section = page.getByRole("region", { name: "Nascimento" });
    await expect(section).toBeVisible();
    await expect(section.getByTestId("button-register-birth")).toHaveText(/registrar nascimento/i);
    await expectAccessible(page);
  });

  test("JF-01/JF-02: registrar pela tela, com o nome do perfil pré-preenchido, mostra o resumo", async ({ page }) => {
    await createAccount(page);
    expect((await page.request.put("/api/me/profile", { data: { babyName: "Matteo" } })).ok()).toBe(true);
    await page.goto("/profile");
    await page.getByTestId("button-register-birth").click();
    const dialog = page.getByRole("dialog", { name: "O bebê chegou?" });
    await expect(dialog.getByTestId("input-birth-name")).toHaveValue("Matteo");
    await expectAccessible(page);
    await expectNoSideScroll(page);

    const birthDate = isoDaysFromToday(-2);
    await dialog.getByTestId("input-birth-date").fill(birthDate);
    await dialog.getByTestId("input-birth-time").fill("06:40");
    await dialog.getByTestId("input-birth-weight").fill("3.250");
    await dialog.getByTestId("input-birth-length").fill("49,5");
    await dialog.getByTestId("button-confirm-birth").click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByText("Nascimento registrado.")).toBeVisible();
    const summary = page.getByTestId("birth-summary");
    await expect(summary).toContainText("Matteo");
    await expect(summary).toContainText("às 06:40");
    await expect(summary).toContainText("2 dias");
    await expect(summary).toContainText("3.250 g");
    await expect(summary).toContainText("49,5 cm");
    await expect(page.getByTestId("button-register-birth")).toHaveCount(0);
    await expect(page.getByTestId("button-edit-birth")).toBeVisible();
  });

  test("JF-04: sem nome o erro aparece no campo, em texto, e nada é gravado", async ({ page }) => {
    await createAccount(page);
    await page.goto("/profile");
    await page.getByTestId("button-register-birth").click();
    const dialog = page.getByRole("dialog", { name: "O bebê chegou?" });
    await dialog.getByTestId("input-birth-date").fill(isoDaysFromToday(-1));
    await dialog.getByTestId("button-confirm-birth").click();
    await expect(dialog.getByRole("alert")).toHaveText("Informe o nome do bebê.");
    await expect(dialog.getByTestId("input-birth-name")).toHaveAttribute("aria-invalid", "true");
    const journey = await (await page.request.get("/api/me/journey")).json() as { journey: { status: string } };
    expect(journey.journey.status).toBe("gestating");
  });

  test("JF-07: peso fora da faixa volta do servidor apontando o campo", async ({ page }) => {
    await createAccount(page);
    await page.goto("/profile");
    await page.getByTestId("button-register-birth").click();
    const dialog = page.getByRole("dialog", { name: "O bebê chegou?" });
    await dialog.getByTestId("input-birth-name").fill("Lia");
    await dialog.getByTestId("input-birth-date").fill(isoDaysFromToday(-1));
    await dialog.getByTestId("input-birth-weight").fill("120");
    await dialog.getByTestId("button-confirm-birth").click();
    await expect(dialog.getByRole("alert")).toHaveText("O peso deve ficar entre 300 e 7000 g.");
    await expect(dialog.getByTestId("input-birth-weight")).toHaveAttribute("aria-invalid", "true");
  });

  test("JF-14: corrigir os dados atualiza o resumo e apaga o opcional deixado em branco", async ({ page }) => {
    await createAccount(page);
    await page.request.put("/api/me/journey/birth", {
      data: { displayName: "Matteo", birthDate: isoDaysFromToday(-5), birthWeightG: 3100 },
    });
    await page.goto("/profile");
    await page.getByTestId("button-edit-birth").click();
    const dialog = page.getByRole("dialog", { name: "Dados do nascimento" });
    await expect(dialog.getByTestId("input-birth-weight")).toHaveValue("3100");
    await dialog.getByTestId("input-birth-name").fill("Matteo Lima");
    await dialog.getByTestId("input-birth-weight").fill("");
    await dialog.getByTestId("button-confirm-birth").click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText("Dados do nascimento corrigidos.")).toBeVisible();
    const summary = page.getByTestId("birth-summary");
    await expect(summary).toContainText("Matteo Lima");
    await expect(summary).not.toContainText("Peso ao nascer");
    await expect(page.getByTestId("input-phone-profile-baby-name")).toHaveValue("Matteo Lima");
  });
});


test.describe("bebê no Início", () => {
  test("JF-10/JF-11: depois do registro o Início mostra o bebê e a idade, sem semanas e sem aviso", async ({ page }) => {
    await createAccount(page, { dueDate: isoDaysFromToday(-3) });
    await page.goto("/dashboard");
    await expect(page.getByText("A chegada pode ser a qualquer momento.")).toBeVisible();

    const birthDate = isoDaysFromToday(-40);
    expect((await page.request.put("/api/me/journey/birth", { data: { displayName: "Matteo", birthDate } })).ok()).toBe(true);
    await page.reload();
    const card = page.getByTestId("baby-card");
    await expect(card.getByRole("heading", { name: "Olá, Matteo!" })).toBeVisible();
    await expect(card).toContainText(babyAgeLabel(birthDate, isoDaysFromToday(0)));
    await expect(page.locator(".overview-week")).toHaveCount(0);
    await expect(page.getByText("a data prevista chegou.")).toHaveCount(0);
    await expect(page.getByText("A chegada pode ser a qualquer momento.")).toHaveCount(0);
    await expectAccessible(page);
    await expectNoSideScroll(page);

    await page.goto("/milestones");
    await expect(page.getByRole("heading", { level: 1, name: "Marcos" })).toBeVisible();
    await expect(page.locator(".gestation-card")).toBeVisible();
    await expect(page.getByText("A chegada pode ser a qualquer momento.")).toHaveCount(0);
    await page.goto("/profile");
    await expect(page.getByTestId("profile-card-meta")).toHaveText(`Matteo · ${babyAgeLabel(birthDate, isoDaysFromToday(0))}`);
  });

  test("borda: no dia do nascimento o Início mostra 'Nasceu hoje'", async ({ page }) => {
    await createAccount(page);
    await page.request.put("/api/me/journey/birth", { data: { displayName: "Lia", birthDate: isoDaysFromToday(0) } });
    await page.goto("/dashboard");
    await expect(page.getByTestId("baby-card")).toContainText("Nasceu hoje");
  });

  test("JF-12: com a data prevista passada, o aviso abre o registro do nascimento", async ({ page }) => {
    await createAccount(page, { dueDate: isoDaysFromToday(-2) });
    await page.goto("/milestones");
    await page.getByTestId("button-arrival-register-birth").click();
    await expect(page).toHaveURL(/\/profile/);
    const dialog = page.getByRole("dialog", { name: "O bebê chegou?" });
    await expect(dialog).toBeVisible();
    await dialog.getByTestId("input-birth-name").fill("Teo");
    await dialog.getByTestId("input-birth-date").fill(isoDaysFromToday(-1));
    await dialog.getByTestId("button-confirm-birth").click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/profile$/);
    await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Início", exact: true }).click();
    await expect(page.getByTestId("baby-card")).toContainText("1 dia");
  });

  test("JF-13: corrigir a data muda a idade sem recarregar a página", async ({ page }) => {
    await createAccount(page);
    await page.request.put("/api/me/journey/birth", { data: { displayName: "Lia", birthDate: isoDaysFromToday(-3) } });
    await page.goto("/profile");
    await page.getByTestId("button-edit-birth").click();
    const dialog = page.getByRole("dialog", { name: "Dados do nascimento" });
    await dialog.getByTestId("input-birth-date").fill(isoDaysFromToday(-10));
    await dialog.getByTestId("button-confirm-birth").click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Início", exact: true }).click();
    await expect(page.getByTestId("baby-card")).toContainText("10 dias");
  });

  test("JF-17: os endereços de antes continuam abrindo as mesmas telas", async ({ page }) => {
    await createAccount(page);
    await page.request.put("/api/me/journey/birth", { data: { displayName: "Lia", birthDate: isoDaysFromToday(-3) } });
    const screens: [string, string][] = [
      ["/dashboard", "Início"], ["/checklist", "Lista"], ["/gifts", "Lista"], ["/recommendations", "Lista"],
      ["/milestones", "Marcos"], ["/budget", "Orçamento"], ["/profile", "Perfil"],
    ];
    for (const [path, heading] of screens) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading }), path).toBeVisible();
    }
  });
});

test.describe("encerrar o acompanhamento", () => {
  test("JF-25/JF-26: encerrar sem motivo, Início sem semanas, retomar devolve as semanas", async ({ page }) => {
    await createAccount(page, { dueDate: isoDaysFromToday(70) });
    await page.goto("/dashboard");
    await expect(page.locator(".overview-week")).toBeVisible();

    await page.goto("/profile");
    await page.getByTestId("button-end-journey").click();
    const dialog = page.getByRole("dialog", { name: "Encerrar o acompanhamento?" });
    await expect(dialog).toContainText(
      "As semanas e os avisos de chegada deixam de aparecer. Suas listas, presentes e orçamento continuam aqui. Você pode desfazer quando quiser.",
    );
    await expect(dialog.getByRole("textbox")).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Encerrar" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Voltar" })).toBeVisible();
    await expectAccessible(page);

    // "Voltar" não muda nada.
    await dialog.getByRole("button", { name: "Voltar" }).click();
    await expect(dialog).toHaveCount(0);
    expect(((await (await page.request.get("/api/me/journey")).json()) as { journey: { status: string } }).journey.status).toBe("gestating");

    await page.getByTestId("button-end-journey").click();
    await page.getByRole("dialog", { name: "Encerrar o acompanhamento?" }).getByRole("button", { name: "Encerrar" }).click();
    await expect(page.getByRole("region", { name: "Acompanhamento encerrado" })).toBeVisible();
    await expect(page.getByTestId("profile-card-meta")).toHaveText("Acompanhamento encerrado");

    const nav = page.getByRole("navigation", { name: "Navegação principal" });
    await nav.getByRole("link", { name: "Início", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Início" })).toBeVisible();
    await expect(page.locator(".overview-week")).toHaveCount(0);
    await expect(page.getByTestId("button-overview-set-due-date")).toHaveCount(0);
    await nav.getByRole("link", { name: "Marcos", exact: true }).click();
    await expect(page.locator(".gestation-card")).toHaveCount(0);
    await expect(page.getByText("Acompanhamento encerrado.")).toBeVisible();

    await nav.getByRole("link", { name: "Perfil", exact: true }).click();
    await page.getByTestId("button-resume-journey").click();
    await expect(page.getByRole("region", { name: "Nascimento" })).toBeVisible();
    await nav.getByRole("link", { name: "Início", exact: true }).click();
    await expect(page.locator(".overview-week")).toBeVisible();
  });

  test("JF-24: sair e entrar com outra conta não mostra o bebê da anterior", async ({ page }) => {
    await createAccount(page);
    await page.request.put("/api/me/journey/birth", { data: { displayName: "Bebê Da Conta A", birthDate: isoDaysFromToday(-3) } });
    await page.goto("/dashboard");
    await expect(page.getByTestId("baby-card")).toContainText("Bebê Da Conta A");

    await page.goto("/profile");
    await page.getByTestId("button-profile-sign-out").click();
    await expect(page).toHaveURL(/\/sign-in/);

    await createAccount(page);
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1, name: "Início" })).toBeVisible();
    await expect(page.getByTestId("baby-card")).toHaveCount(0);
    await expect(page.getByText("Bebê Da Conta A")).toHaveCount(0);
  });
});
