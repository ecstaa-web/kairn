"use client";

import { MotionPreferenceProvider } from "@/design-system/motion/preference";
import { ToastProvider } from "@/design-system/components/toast";
import { I18nProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/config";

export function Providers({
  motion,
  sound,
  locale,
  children,
}: {
  locale: Locale;
  motion: "auto" | "reduced";
  sound: boolean;
  children: React.ReactNode;
}) {
  return (
    <I18nProvider locale={locale}>
      <MotionPreferenceProvider initial={motion} initialSound={sound}>
        <ToastProvider>{children}</ToastProvider>
      </MotionPreferenceProvider>
    </I18nProvider>
  );
}
