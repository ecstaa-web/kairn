import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("mobile 390 px : aucune page de l'application ne déborde horizontalement", async ({
  page,
}) => {
  await page.goto("/connexion");
  await page.getByLabel("Email professionnel").fill("dirigeant@mecanova.example");
  await page.getByLabel("Mot de passe", { exact: true }).fill("Kairn-demo-2026");
  await page.getByRole("button", { name: /se connecter/i }).click();
  await page.waitForURL(/\/app/);
  for (const path of [
    "/app",
    "/app/audit",
    "/app/audit?mode=liste",
    "/app/plan",
    "/app/preuves",
    "/app/rapports",
    "/app/equipe",
  ]) {
    await page.goto(path, { waitUntil: "networkidle" });
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, `${path} fait ${width} px de large`).toBeLessThanOrEqual(390);
  }
});
