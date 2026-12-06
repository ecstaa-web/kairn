import { test, expect } from "@playwright/test";

test("diagnostic gratuit : 10 questions → score → 3 actions → email consenti", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: "kairn_motion", value: "reduced", url: baseURL! }]);
  await page.goto("/diagnostic?secteur=btp");
  const choices = ["Oui", "En partie", "Non", "Je ne sais pas"];
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`${i + 1} / 10`)).toBeVisible();
    // Une réponse au clavier sur deux : les raccourcis 1 à 4 fonctionnent.
    if (i % 2) await page.keyboard.press(String((i % 4) + 1));
    else await page.getByRole("radio", { name: choices[i % 4], exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: /Votre score\s*: \d+ sur 100/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vos trois actions prioritaires" })).toBeVisible();
  await expect(page.locator("ol li").filter({ hasText: "pts" }).first()).toBeVisible();

  // Le consentement est obligatoire.
  await page.getByLabel("Email professionnel").fill("e2e.lead@exemple.test");
  await page.getByRole("button", { name: "Recevoir mon résultat" }).click();
  await expect(page.getByText("Votre accord est nécessaire").first()).toBeVisible();

  await page.getByRole("checkbox", { name: /résultat de ce diagnostic/ }).click();
  await page.getByRole("button", { name: "Recevoir mon résultat" }).click();
  await expect(page.getByText("C'est envoyé.")).toBeVisible();
});

test("diagnostic : retour à la question précédente", async ({ page }) => {
  await page.goto("/diagnostic");
  await page.getByRole("radio", { name: "Oui", exact: true }).click();
  await expect(page.getByText("2 / 10")).toBeVisible();
  await page.getByRole("button", { name: "Précédente" }).click();
  await expect(page.getByText("1 / 10")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Oui", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});
