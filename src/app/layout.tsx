import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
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
  const theme = store.get("kairn_theme")?.value === "light" ? "light" : "dark";
  const motion = store.get("kairn_motion")?.value === "reduced" ? "reduced" : "auto";
  const sound = store.get("kairn_sound")?.value === "on";
  return (
    <html
      lang="fr"
      data-theme={theme}
      data-motion={motion}
      className={`${monaSans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body className="grain">
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        <Providers motion={motion} sound={sound}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
