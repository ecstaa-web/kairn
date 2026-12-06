/** Langues proposées. Le français reste la langue de référence (contenus réglementaires). */
export const LOCALES = ["fr", "en", "it"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE = "kairn_locale";

export const LOCALE_LABELS: Record<Locale, { short: string; name: string; intl: string }> = {
  fr: { short: "FR", name: "Français", intl: "fr-FR" },
  en: { short: "EN", name: "English", intl: "en-GB" },
  it: { short: "IT", name: "Italiano", intl: "it-IT" },
};

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

/** Choix explicite (cookie) > langue préférée du navigateur > français. */
export function resolveLocale(cookie: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(cookie)) return cookie;
  const ranked = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { base: tag.toLowerCase().split("-")[0]!, q: q ? Number(q.split("=")[1]) : 1 };
    })
    .filter((x) => x.base && !Number.isNaN(x.q) && x.q > 0)
    .sort((a, b) => b.q - a.q);
  return ranked.map((x) => x.base).find(isLocale) ?? DEFAULT_LOCALE;
}
