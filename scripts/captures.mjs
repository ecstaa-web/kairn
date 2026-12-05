// Captures de référence de la vitrine : node scripts/captures.mjs [dossier]
// Pleine page en mouvement réduit (tout le contenu, statique) ; premier écran en mouvement animé.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "docs/captures/vitrine";
const base = process.env.CAPTURE_URL ?? "http://localhost:3000";
mkdirSync(out, { recursive: true });

const PAGES = [
  { path: "/", name: "accueil" },
  { path: "/diagnostic", name: "diagnostic" },
  { path: "/offres", name: "offres" },
  { path: "/secteurs/btp", name: "secteur-btp" },
  { path: "/blog/double-authentification", name: "article" },
];
const browser = await chromium.launch();
for (const width of [390, 820, 1440]) {
  for (const theme of ["dark", "light"]) {
    for (const motion of ["reduced", "auto"]) {
      const ctx = await browser.newContext({
        viewport: { width, height: width < 500 ? 844 : width < 1000 ? 1180 : 900 },
        reducedMotion: motion === "reduced" ? "reduce" : "no-preference",
        deviceScaleFactor: 1,
      });
      await ctx.addCookies([
        { name: "kairn_theme", value: theme, url: base },
        { name: "kairn_motion", value: motion, url: base },
      ]);
      const page = await ctx.newPage();
      for (const p of motion === "auto" ? PAGES.slice(0, 1) : PAGES) {
        await page.goto(base + p.path, { waitUntil: "networkidle" });
        await page.waitForTimeout(motion === "auto" ? 2200 : 600);
        await page.screenshot({
          path: `${out}/${p.name}-${width}-${theme === "dark" ? "sombre" : "clair"}-${motion === "reduced" ? "reduit" : "anime"}.jpg`,
          fullPage: motion === "reduced",
          type: "jpeg",
          quality: 78,
        });
      }
      await ctx.close();
    }
  }
}
await browser.close();
console.log("captures écrites dans", out);
