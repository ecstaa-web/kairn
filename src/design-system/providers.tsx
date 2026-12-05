"use client";

import { MotionPreferenceProvider } from "@/design-system/motion/preference";
import { ToastProvider } from "@/design-system/components/toast";

export function Providers({
  motion,
  sound,
  children,
}: {
  motion: "auto" | "reduced";
  sound: boolean;
  children: React.ReactNode;
}) {
  return (
    <MotionPreferenceProvider initial={motion} initialSound={sound}>
      <ToastProvider>{children}</ToastProvider>
    </MotionPreferenceProvider>
  );
}
