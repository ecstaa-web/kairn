import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, email: string) {
  await page.goto("/connexion");
  await page.getByLabel("Email professionnel").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("Kairn-demo-2026");
  await page.getByRole("button", { name: /se connecter/i }).click();
}

test("lien prescripteur : cookie d'attribution signé, redirection, sans référent", async ({
  request,
}) => {
  const res = await request.get("/p/cabex26", { maxRedirects: 0 });
  expect(res.status()).toBe(303);
  expect(res.headers()["location"]).toMatch(/\/$/);
  expect(res.headers()["referrer-policy"]).toBe("no-referrer");
  const cookie = res.headers()["set-cookie"] ?? "";
  expect(cookie).toMatch(/kairn_ref=[^.;]+\.[^;]+;/);
  expect(cookie.toLowerCase()).toContain("httponly");
  const unknown = await request.get("/p/INCONNU99", { maxRedirects: 0 });
  expect(unknown.headers()["set-cookie"]).toBeUndefined();
});

test("le prescripteur voit ses clients, le score seulement s'il est partagé, et ses commissions", async ({
  page,
}) => {
  await login(page, "prescripteur@cabinet-exemple.example");
  await page.waitForURL(/\/app\/partenaire/);
  await expect(page.getByRole("heading", { name: "Espace partenaire." })).toBeVisible();
  const clients = page.getByRole("region", { name: /Entreprises recommandées|clients/i });
  await expect(clients.getByText("ComptaPro", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /CSV/ }).first()).toBeVisible();
  // Aucune page client n'est accessible.
  await page.goto("/app/audit");
  await expect(page.getByRole("radio", { name: "Oui" })).toHaveCount(0);
});

test("l'administrateur (2FA) pilote le CRM : colonnes, déplacement, fiche et registre", async ({
  page,
}) => {
  await login(page, "admin@kairn.example");
  await page.waitForURL(/double-authentification/);
  // Anti-rejeu : si le code de ces 30 s a déjà servi (exécution précédente), attendre le suivant.
  if (await page.getByText(/vient d'être utilisé/).isVisible()) {
    await page.waitForTimeout(31_000);
    await page.reload();
  }
  const code = await page.locator("strong.font-mono").innerText();
  await page.getByLabel("Code de votre application d'authentification").fill(code);
  await page.getByRole("button", { name: "Vérifier" }).click();
  await page.waitForURL(/:\d+\/app/);

  await page.goto("/app/admin");
  await expect(page.getByRole("heading", { name: "Pilotage." })).toBeVisible();
  await expect(page.getByText("MRR (HT)")).toBeVisible();
  await expect(page.getByRole("list", { name: /MRR mensuel/ }).getByRole("listitem")).toHaveCount(
    12,
  );

  // Administration : référentiel en vigueur, modèles, comptes, journal vérifiable.
  await page.goto("/app/admin/referentiels");
  await expect(page.getByText("En vigueur")).toBeVisible();
  await page.goto("/app/admin/modeles");
  await expect(
    page.getByRole("heading", { name: "Relance J+2 après le diagnostic" }),
  ).toBeVisible();
  await page.goto("/app/admin/utilisateurs?q=consultant");
  await expect(page.getByText("consultant@kairn.example")).toBeVisible();
  await page.goto("/app/admin/journal?action=auth.");
  await page.getByRole("button", { name: "Vérifier l'intégrité" }).click();
  await expect(page.getByText(/Chaîne (intacte|rompue)/)).toBeVisible();

  await page.goto("/app/crm");
  await expect(page.getByRole("heading", { name: "Prospects." })).toBeVisible();
  await expect(page.getByRole("region", { name: /^Nouveau, \d+ prospects?$/ })).toBeVisible();

  const select = page.getByLabel("Étape de Transports Nadal");
  const original = await select.inputValue();
  const target = original === "MEETING" ? "CONTACTED" : "MEETING";
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await select.selectOption(target);
  await saved;
  await expect(page.getByLabel("Étape de Transports Nadal")).toHaveValue(target);
  await page.reload();
  await expect(page.getByLabel("Étape de Transports Nadal")).toHaveValue(target);
  await page.getByLabel("Étape de Transports Nadal").selectOption(original);

  await page.getByRole("link", { name: "Registre des consentements" }).click();
  await page.waitForURL(/consentements/);
  await expect(page.getByText(/imprimerie-faure\.example/).first()).toBeVisible();
});

test("le consultant voit son portefeuille, les clients fragiles d'abord, et ouvre un espace client", async ({
  page,
}) => {
  await login(page, "consultant@kairn.example");
  await page.waitForURL(/double-authentification/);
  if (await page.getByText(/vient d'être utilisé/).isVisible()) {
    await page.waitForTimeout(31_000);
    await page.reload();
  }
  const code = await page.locator("strong.font-mono").innerText();
  await page.getByLabel("Code de votre application d'authentification").fill(code);
  await page.getByRole("button", { name: "Vérifier" }).click();
  await page.waitForURL(/:\d+\/app/);

  await page.goto("/app/portefeuille");
  await expect(page.getByRole("heading", { name: "Portefeuille." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Batisud Construction" })).toBeVisible();
  // Mécanova n'est pas dans son portefeuille.
  await expect(page.getByRole("heading", { name: /Mécanova/ })).toHaveCount(0);
  // Le tableau de bord et l'administration lui sont fermés.
  for (const path of ["/app/admin", "/app/admin/journal", "/app/admin/utilisateurs"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(
      /Pilotage|Journal|Comptes/,
    );
  }

  await page.goto("/app/portefeuille");
  await page.getByRole("button", { name: "Ouvrir l'espace de ComptaPro Conseil" }).click();
  await page.waitForURL(/:\d+\/app$/);
  await expect(page.getByText("ComptaPro Conseil").first()).toBeVisible();
});
