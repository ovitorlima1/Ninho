import { expect, test, type Page } from "@playwright/test";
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

