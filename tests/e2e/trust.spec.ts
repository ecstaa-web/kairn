import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, email: string) {
  await page.goto("/connexion");
  await page.getByLabel("Email professionnel").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Kairn-demo-2026");
  await page.getByRole("button", { name: /se connecter/i }).click();
  await page.waitForURL(/\/app/);
}

test("page de confiance de démonstration : publique, non indexée, sans fichier", async ({
  page,
}) => {
  const res = await page.goto("/trust/mecanova-industrie-demo");
  expect(res?.status()).toBe(200);
  expect(res?.headers()["cache-control"]).toContain("no-store");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mécanova");
  await expect(page.getByText("Ce que nous pouvons démontrer")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  // Aucun lien de téléchargement de justificatif.
  await expect(page.locator('a[href*="/api/"]')).toHaveCount(0);
  expect((await page.goto("/trust/inconnue-00000000"))?.status()).toBe(404);
});

test("le dirigeant publie sa page puis la retire", async ({ page, context }) => {
  await login(page, "dirigeant@batisud.example");
  await page.goto("/app/confiance");
  await expect(page.getByRole("heading", { name: /Page de confiance/ })).toBeVisible();

  const headline = page.getByLabel("Phrase d'accroche");
  await headline.fill(`Batisud suit sa conformité pas à pas (${Date.now()}).`);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Réglages enregistrés")).toBeVisible();

  const toggle = page.getByRole("switch", { name: /Page (en|hors) ligne/ });
  if ((await toggle.getAttribute("aria-checked")) !== "true") {
    await toggle.click();
    await expect(page.getByText("Page publiée")).toBeVisible();
  }
  const url = await page.getByRole("link", { name: "Voir la page" }).getAttribute("href");
  const path = new URL(url!).pathname;

  const visitor = await context.browser()!.newContext();
  const pub = await visitor.newPage();
  expect((await pub.goto(path))?.status()).toBe(200);
  await expect(pub.getByRole("heading", { level: 1 })).toContainText("Batisud");
  await expect(pub.getByText("Auto-évaluation suivie avec Kairn")).toBeVisible();

  await page.getByRole("switch", { name: "Page en ligne" }).click();
  await expect(page.getByText("Page retirée")).toBeVisible();
  expect((await pub.goto(path))?.status()).toBe(404);
  await visitor.close();
});
