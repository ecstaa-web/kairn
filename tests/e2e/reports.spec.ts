import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

async function login(page: Page, email: string) {
  await page.goto("/connexion");
  await page.getByLabel("Email professionnel").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Kairn-demo-2026");
  await page.getByRole("button", { name: /se connecter/i }).click();
  await page.waitForURL(/\/app/);
}

test("rapports : génération, PDF, CSV, lien partagé puis révoqué", async ({ page, browser }) => {
  await login(page, "dirigeant@comptapro.example");
  await page.goto("/app/rapports");
  await expect(page.getByRole("heading", { name: "Rapports." })).toBeVisible();
  const before = await page.getByRole("button", { name: "Partager" }).count();
  await page.getByRole("button", { name: "Générer" }).first().click();
  await expect(page.getByText("Synthèse direction prête")).toBeVisible();
  await expect(page.getByRole("button", { name: "Partager" })).toHaveCount(before + 1);

  const [pdf] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "PDF" }).first().click(),
  ]);
  expect(pdf.suggestedFilename()).toMatch(/^kairn-synthese-\d{4}-\d{2}-\d{2}\.pdf$/);
  expect(
    readFileSync((await pdf.path())!)
      .subarray(0, 5)
      .toString(),
  ).toBe("%PDF-");

  const [csv] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#contenu").getByRole("link", { name: "Plan d'action" }).click(),
  ]);
  expect(readFileSync((await csv.path())!, "utf8")).toMatch(/^﻿Action;Domaine;/);

  await page.getByRole("button", { name: "Partager" }).first().click();
  await page.getByRole("button", { name: "Créer le lien" }).click();
  const url = (await page.locator("code").textContent())!;
  expect(url).toMatch(/\/r\/[\w-]+\.[\w-]+$/);
  await page.getByRole("button", { name: "Terminé" }).click();

  // Visiteur sans compte.
  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  const res = await v.goto(url);
  expect(res?.status()).toBe(200);
  expect(res?.headers()["referrer-policy"]).toBe("no-referrer");
  expect(res?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(v.getByRole("heading", { level: 1 })).toContainText("ComptaPro");
  await expect(
    v.getByText("Aide à la décision, ne constitue pas un avis juridique."),
  ).toBeVisible();

  await page.reload();
  await expect(page.getByText(/1 consultation/).first()).toBeVisible();
  await page.getByRole("button", { name: "Révoquer" }).first().click();
  await expect(page.getByText("Lien révoqué")).toBeVisible();
  expect((await v.goto(url))?.status()).toBe(404);
  await visitor.close();
});

test("rapports : un contributeur consulte sans générer ni exporter", async ({ page }) => {
  await login(page, "contributeur@batisud.example");
  await page.goto("/app/rapports");
  await expect(page.getByRole("heading", { name: "Rapports." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Générer" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Partager" })).toHaveCount(0);
  expect((await page.request.get("/api/exports/plan")).status()).toBe(404);
});
