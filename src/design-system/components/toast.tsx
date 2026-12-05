"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Info, OctagonAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useMotionPreference } from "@/design-system/motion/preference";
import { playSound } from "@/design-system/motion/sounds";

type ToastKind = "success" | "info" | "error";
type ToastItem = { id: number; kind: ToastKind; title: string; description?: string };
type ToastApi = { toast: (t: Omit<ToastItem, "id">) => void };

const ToastContext = createContext<ToastApi>({ toast: () => undefined });

const ICONS = { success: CheckCircle2, info: Info, error: OctagonAlert };
const TONES = { success: "text-ok", info: "text-accent", error: "text-crit" };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const { reduced, soundEnabled } = useMotionPreference();

  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (t: Omit<ToastItem, "id">) => {
      const id = ++seq.current;
      setItems((xs) => [...xs.slice(-2), { ...t, id }]);
      if (t.kind === "success") playSound("confirm", soundEnabled);
      setTimeout(() => dismiss(id), t.kind === "error" ? 8000 : 4500);
    },
    [dismiss, soundEnabled],
  );
  const api = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6"
      >
        <AnimatePresence initial={false}>
          {items.map((t) => {
            const Icon = ICONS[t.kind];
            return (
              <motion.div
                key={t.id}
                layout={!reduced}
                role={t.kind === "error" ? "alert" : "status"}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduced
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, transition: { duration: 0.15 } }
                }
                transition={
                  reduced ? { duration: 0.08 } : { type: "spring", stiffness: 420, damping: 22 }
                }
                className="glass shadow-2 pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[14px] p-3.5 pr-2.5"
              >
                <Icon aria-hidden className={cn("mt-0.5 size-4.5 shrink-0", TONES[t.kind])} />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.9375rem] font-[600]">{t.title}</p>
                  {t.description ? (
                    <p className="text-fg-muted mt-0.5 text-[0.875rem]">{t.description}</p>
                  ) : null}
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  aria-label="Fermer la notification"
                  className="text-fg-subtle hover:text-fg rounded-md p-1"
                >
                  <X className="size-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  return useContext(ToastContext);
}
