import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Showcase } from "./showcase";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

/** Vitrine interne du design system (désactivée en production hors mode démo). */
export default async function DesignSystemPage() {
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "true") notFound();
  const theme = (await cookies()).get("kairn_theme")?.value === "light" ? "light" : "dark";
  return <Showcase theme={theme} />;
}
