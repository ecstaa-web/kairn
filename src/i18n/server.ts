import "server-only";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, resolveLocale, type Locale } from "./config";
import { DICTS, type Dict } from "./dict";
import { PAGE_TEXTS } from "./pages";

/** Langue de la requête : cookie de choix, sinon langue du navigateur, sinon français. */
export async function getLocale(): Promise<Locale> {
  const [store, h] = await Promise.all([cookies(), headers()]);
  return resolveLocale(store.get(LOCALE_COOKIE)?.value, h.get("accept-language"));
}

export async function getT(): Promise<Dict> {
  return DICTS[await getLocale()];
}

/** Textes des pages publiques secondaires, plus le dictionnaire commun et la langue. */
export async function getPageTexts() {
  const locale = await getLocale();
  return { locale, t: DICTS[locale], p: PAGE_TEXTS[locale] };
}
