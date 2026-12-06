import { Languages } from "lucide-react";
import { getLocale, getT } from "./server";

/** Bandeau affiché sur les contenus rédigés en français seulement (blog, pages légales). */
export async function FrenchOnlyNotice() {
  const locale = await getLocale();
  if (locale === "fr") return null;
  const t = await getT();
  return (
    <p className="bg-surface-1 shadow-1 text-fg-muted mb-8 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.875rem]">
      <Languages className="text-accent size-4" aria-hidden />
      {t.common.frenchOnly}
    </p>
  );
}
