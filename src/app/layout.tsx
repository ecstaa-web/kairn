import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { getLocale, getT } from "@/i18n/server";
import { company } from "@/config/company";
import { monaSans, mono } from "@/design-system/fonts";
import { Providers } from "@/design-system/providers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.APP_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000"),
  ),
  title: {
    default: `${company.productName} — ${company.baseline}`,
    template: `%s · ${company.productName}`,
  },
  description: company.promise,
  applicationName: company.productName,
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#07080C" },
    { media: "(prefers-color-scheme: light)", color: "#F6F7FB" },
  ],
  colorScheme: "dark light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const saved = store.get("kairn_theme")?.value;
  const theme = saved === "light" ? "light" : "dark";
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const [locale, t] = await Promise.all([getLocale(), getT()]);
  const motion = store.get("kairn_motion")?.value === "reduced" ? "reduced" : "auto";
  const sound = store.get("kairn_sound")?.value === "on";
  return (
    <html
      lang={locale}
      data-theme={theme}
      data-motion={motion}
      className={`${monaSans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {saved ? null : (
          // Aucun choix enregistré : suivre le réglage du système avant le premier rendu (pas de flash).
          <script
            nonce={nonce}
            dangerouslySetInnerHTML={{
              __html: `if(matchMedia("(prefers-color-scheme: light)").matches)document.documentElement.dataset.theme="light"`,
            }}
          />
        )}
      </head>
      <body className="grain">
        <a href="#contenu" className="skip-link">
          {t.common.skip}
        </a>
        <Providers motion={motion} sound={sound} locale={locale}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
