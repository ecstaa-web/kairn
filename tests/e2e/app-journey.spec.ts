import { expect, test, type Page } from "@playwright/test";

/** SIREN fictif valide (clé de Luhn), unique à chaque exécution. */
function randomSiren(): string {
  const body = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10));
  for (let check = 0; check < 10; check++) {
    const digits = [...body, check];
    const sum = digits.reduce((acc, d, i) => {
      const v = i % 2 === 1 ? d * 2 : d;
      return acc + (v > 9 ? v - 9 : v);
    }, 0);
    if (sum % 10 === 0) return digits.join("");
  }
  throw new Error("unreachable");
}

async function login(page: Page, email: string) {
  await page.goto("/connexion");
  await page.getByLabel("Email professionnel").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Kairn-demo-2026");
  await page.getByRole("button", { name: /se connecter/i }).click();
  await page.waitForURL(/\/app/);
}

test("inscription → onboarding → audit avec sauvegarde automatique → plan d'action", async ({
  page,
}) => {
  const email = `e2e-${Date.now()}@exemple.test`;
  await page.goto("/inscription");
  await page.getByLabel("Votre nom").fill("Personne Fictive");
  await page.getByLabel("Email professionnel").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Une-phrase-solide-2026");
  await page.getByLabel("Entreprise").fill("Entreprise Test E2E");
  await page.getByLabel("SIREN").fill(randomSiren());
  await page.getByLabel("Secteur").selectOption({ index: 1 });
  await page.getByLabel("Effectif").fill("42");
  await page.getByRole("checkbox", { name: /conditions/i }).click();
  await page.getByRole("button", { name: /créer/i }).click();

  await page.waitForURL(/\/app\/bienvenue/);
  await expect(page.getByRole("heading", { name: /Bienvenue/ })).toBeVisible();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Microsoft 365" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: /Lancer l'audit/ }).click();

  await page.waitForURL(/\/app\/audit/);
  const first = page.getByRole("article").first();
  await first.getByText("Non", { exact: true }).click();
  await expect(page.getByText(/Enregistré à/)).toBeVisible();
  // Le score apparaît dès la première réponse.
  await expect(page.getByRole("img", { name: /Score global : \d+ sur 100/ })).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("article").first().getByRole("radio", { name: "Non", exact: true }),
  ).toBeChecked();

  // Dépôt d'une preuve : envoi, analyse, puis téléchargement disponible.
  await page.goto("/app/preuves");
  await page
    .getByLabel("Fichier de preuve")
    .setInputFiles({
      name: "attestation-mfa.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.7\nPreuve fictive\n%%EOF"),
    });
  await page.getByRole("button", { name: "Déposer" }).click();
  await expect(page.getByText("Saine")).toBeVisible();
  await expect(page.getByRole("link", { name: /Télécharger attestation mfa/ })).toBeVisible();

  await page.goto("/app/plan");
  await expect(page.getByRole("heading", { name: /Plan d'action/ })).toBeVisible();
  const before = await page.getByRole("img", { name: /Score global/ }).getAttribute("aria-label");
  await page
    .getByRole("checkbox", { name: /Marquer comme terminée/ })
    .first()
    .click();
  await expect(page.getByText(/^\+\d+ points$/).first()).toBeVisible();
  await expect(page.getByRole("img", { name: /Score global/ })).not.toHaveAttribute(
    "aria-label",
    before!,
  );

  // Les vues kanban et calendrier s'affichent.
  await page.getByRole("radio", { name: "Kanban" }).click();
  await expect(page.getByRole("region", { name: /Terminée, 1 action/ })).toBeVisible();
  await page.getByRole("radio", { name: "Calendrier" }).click();
  await expect(page.getByRole("button", { name: "Mois suivant" })).toBeVisible();
});

test("un contributeur ne voit pas la gestion d'équipe ; le prescripteur n'a aucun accès aux données", async ({
  page,
}) => {
  await login(page, "contributeur@batisud.example");
  await page.goto("/app/equipe");
  await expect(page.getByRole("heading", { name: "Inviter" })).toHaveCount(0);
  await page
    .getByRole("button", { name: /Claude|Dominique/ })
    .last()
    .click();
  await page.getByRole("menuitem", { name: /Se déconnecter/ }).click();
  await page.waitForURL(/\/connexion/);

  await login(page, "prescripteur@cabinet-exemple.fr");
  for (const path of ["/app/audit", "/app/plan", "/app/equipe"]) {
    await page.goto(path);
    await expect(page.getByRole("radio", { name: "Oui" })).toHaveCount(0);
    await expect(page.getByText("Batisud Construction")).toHaveCount(0);
  }
});
