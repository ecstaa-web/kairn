"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { cn } from "@/lib/cn";
import { LOCALES, LOCALE_LABELS } from "./config";
import { setLocaleAction } from "./actions";
import { useLocale, useT } from "./client";

/** Sélecteur de langue compact (globe + code), utilisable sur la vitrine et dans l'application. */
export function LocaleSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-busy={pending}
        className={cn(
          "text-fg-muted hover:text-fg hover:bg-surface-2 inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-[0.8125rem] font-[600] transition-colors aria-busy:opacity-60",
          className,
        )}
      >
        <Languages aria-hidden className="size-4" />
        <span className="sr-only">{t.common.language} : </span>
        {LOCALE_LABELS[locale].short}
        <span className="sr-only"> ({LOCALE_LABELS[locale].name})</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="bg-surface-1 shadow-3 z-[60] min-w-[160px] rounded-[14px] p-1.5"
        >
          <DropdownMenu.RadioGroup
            value={locale}
            onValueChange={(v) =>
              start(async () => {
                await setLocaleAction(v);
                document.documentElement.lang = v;
                router.refresh();
              })
            }
          >
            {LOCALES.map((l) => (
              <DropdownMenu.RadioItem
                key={l}
                value={l}
                lang={l}
                className="data-[highlighted]:bg-surface-2 data-[state=checked]:text-accent flex cursor-default items-center justify-between gap-3 rounded-[9px] px-2.5 py-2 text-[0.875rem] outline-none"
              >
                {LOCALE_LABELS[l].name}
                <span className="text-fg-subtle text-[0.75rem] font-[600]">
                  {LOCALE_LABELS[l].short}
                </span>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
