import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = [
  "/systeme",
  "/",
  "/diagnostic",
  "/offres",
  "/secteurs",
  "/secteurs/btp",
  "/blog",
  "/blog/double-authentification",
  "/confidentialite",
  "/cookies",
  "/prescripteurs",
  "/page-inexistante",
];

for (const theme of ["dark", "light"] as const) {
  for (const path of PAGES) {
    for (const motion of ["reduced", "auto"] as const) {
      if (motion === "auto" && path !== "/") continue;
      test(`axe : ${path} (${theme}, mouvement ${motion})`, async ({ page, context, baseURL }) => {
        await context.addCookies([
          { name: "kairn_theme", value: theme, url: baseURL! },
          { name: "kairn_motion", value: motion, url: baseURL! },
        ]);
        await page.goto(path);
        // Analyse de l'état stable : on attend la fin des animations d'entrée (les boucles infinies,
        // comme la respiration du score, sont exclues). Les contrastes restent vérifiés sur le rendu final.
        await page.evaluate(() =>
          Promise.all(
            document
              .getAnimations()
              .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
              .map((a) => a.finished.catch(() => undefined)),
          ),
        );
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        const summary = results.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
        );
        expect(summary).toEqual([]);
      });
    }
  }
}
