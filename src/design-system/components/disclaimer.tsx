import { Info } from "lucide-react";
import { legalNotices } from "@/config/company";
import { cn } from "@/lib/cn";

/** Mentions obligatoires : aide à la décision, brouillon réglementaire, données fictives. */
export function Disclaimer({
  kind,
  className,
}: {
  kind: keyof typeof legalNotices;
  className?: string;
}) {
  return (
    <p className={cn("text-fg-subtle flex items-start gap-2 text-[0.8125rem]", className)}>
      <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      <span>{legalNotices[kind]}</span>
    </p>
  );
}
