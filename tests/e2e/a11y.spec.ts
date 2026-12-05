import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = ["/systeme"];

for (const theme of ["dark", "light"] as const) {
  for (const path of PAGES) {
    test(`axe : ${path} (${theme})`, async ({ page, context, baseURL }) => {
      await context.addCookies([
        { name: "kairn_theme", value: theme, url: baseURL! },
        { name: "kairn_motion", value: "reduced", url: baseURL! },
      ]);
      await page.goto(path);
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
