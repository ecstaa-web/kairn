import { expect, test } from "@playwright/test";

/** Bascule de langue : l'accueil, puis la navigation de l'application, suivent le choix enregistré. */
test("langues : anglais puis italien, choix conservé jusque dans l'application", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("conformité");

  const header = page.getByRole("banner");
  await header.getByRole("button", { name: /^Langue/ }).click();
  await page.getByRole("menuitemradio", { name: /English/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("compliance");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  // Le choix tient au rechargement et sur les autres pages publiques.
  await page.goto("/offres");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Clear pricing, sized for you.");

  await page
    .getByRole("banner")
    .getByRole("button", { name: /^Language/ })
    .click();
  await page.getByRole("menuitemradio", { name: /Italiano/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Un prezzo chiaro, su misura.");

  // Connexion en italien, puis navigation de l'application en italien.
  await page.goto("/connexion");
  await page.getByLabel("Email di lavoro").fill("dirigeant@batisud.example");
  await page.getByLabel("Password", { exact: true }).fill("Kairn-demo-2026");
  await page.locator("form[data-login]").getByRole("button", { name: "Accedi" }).click();
  await page.waitForURL(/\/app/);
  const nav = page.getByRole("navigation", { name: "Navigazione principale" }).first();
  await expect(nav.getByRole("link", { name: "Piano d'azione" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Prove" })).toBeVisible();

  // Retour au français depuis l'application.
  await page
    .getByRole("button", { name: /^Lingua/ })
    .first()
    .click();
  await page.getByRole("menuitemradio", { name: /Français/ }).click();
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" }).first().getByRole("link", {
      name: "Plan d'action",
    }),
  ).toBeVisible();
});
