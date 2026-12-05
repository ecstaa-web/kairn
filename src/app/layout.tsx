import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { company } from "@/config/company";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: {
    default: `${company.productName} — ${company.baseline}`,
    template: `%s · ${company.productName}`,
  },
  description: company.promise,
  applicationName: company.productName,
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#07080C" },
    { media: "(prefers-color-scheme: light)", color: "#F7F7FA" },
  ],
  colorScheme: "dark light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const theme = store.get("kairn_theme")?.value === "light" ? "light" : "dark";
  const motion = store.get("kairn_motion")?.value === "reduced" ? "reduced" : "auto";
  return (
    <html
      lang="fr"
      data-theme={theme}
      data-motion={motion}
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
