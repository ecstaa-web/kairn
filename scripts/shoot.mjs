// Captures d'écran : node scripts/shoot.mjs <chemin> <sortie> [largeur] [theme] [motion] [fullPage]
import { chromium } from "playwright";
const [
  path = "/",
  out = "shot.png",
  width = "1440",
  theme = "dark",
  motion = "auto",
  full = "true",
] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: Number(width), height: Number(width) < 500 ? 844 : 900 },
  deviceScaleFactor: 1,
  reducedMotion: motion === "reduced" ? "reduce" : "no-preference",
});
await ctx.addCookies([
  { name: "kairn_theme", value: theme, url: "http://localhost:3000" },
  { name: "kairn_motion", value: motion, url: "http://localhost:3000" },
]);
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`http://localhost:3000${path}`, { waitUntil: "networkidle" });
// Défilement progressif : déclenche les animations d'entrée et les compteurs avant la capture.
if (full === "true") {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
}
await page.waitForTimeout(2500);
await page.screenshot({ path: out, fullPage: full === "true" });
if (errors.length) console.log("ERREURS CONSOLE:\n" + errors.join("\n"));
await browser.close();
