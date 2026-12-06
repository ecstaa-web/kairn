"use client";

import { Info } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";

/** Mentions obligatoires (aide à la décision, brouillon réglementaire, données fictives), traduites. */
export function Disclaimer({
  kind,
  className,
}: {
  kind: "decisionSupport" | "regulatoryDraft" | "fictionalData";
  className?: string;
}) {
  const t = useT();
  return (
    <p className={cn("text-fg-subtle flex items-start gap-2 text-[0.8125rem]", className)}>
      <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      <span>{t.notices[kind]}</span>
    </p>
  );
}
