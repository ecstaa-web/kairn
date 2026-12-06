"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, LOCALE_LABELS, type Locale } from "./config";
import { DICTS, type Dict } from "./dict";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export function useT(): Dict {
  return DICTS[useContext(LocaleContext)];
}

/** Balise BCP 47 pour `Intl` (dates, nombres). */
export function useIntlLocale(): string {
  return LOCALE_LABELS[useContext(LocaleContext)].intl;
}
