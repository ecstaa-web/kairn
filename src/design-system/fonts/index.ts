import localFont from "next/font/local";

/** Mona Sans (SIL OFL 1.1) : axes graisse 200–900 et chasse 75–125 %. */
export const monaSans = localFont({
  src: [{ path: "./MonaSans-Variable.woff2", weight: "200 900", style: "normal" }],
  variable: "--font-sans",
  display: "swap",
  preload: true,
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  fallback: ["system-ui", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

/** Geist Mono (SIL OFL 1.1) : réservée aux références (SIREN, identifiants). */
export const mono = localFont({
  src: [{ path: "./GeistMono-Variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});
