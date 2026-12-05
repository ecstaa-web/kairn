"use client";

import { X } from "lucide-react";
import { Dialog as RDialog, Popover, Tabs as RTabs, Tooltip as RTooltip } from "radix-ui";
import { cn } from "@/lib/cn";

/* ── Dialogue modal ─────────────────────────────────────────────────────────── */
export const Dialog = RDialog.Root;
export const DialogTrigger = RDialog.Trigger;
export const DialogClose = RDialog.Close;

const overlay =
  "fixed inset-0 z-50 bg-[rgb(3_4_8/0.6)] backdrop-blur-[6px] data-[state=open]:animate-[fade-in_var(--dur-normal)_var(--ease-out-expo)] data-[state=closed]:animate-[fade-out_var(--dur-fast)_var(--ease-in)]";

export function DialogContent({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <RDialog.Portal>
      <RDialog.Overlay className={overlay} />
      <RDialog.Content
        className={cn(
          "bg-surface-1 shadow-3 fixed top-1/2 left-1/2 z-50 w-[min(92vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-[22px] p-6",
          "data-[state=closed]:animate-[fade-out_var(--dur-fast)_var(--ease-in)] data-[state=open]:animate-[dialog-in_var(--dur-normal)_var(--ease-out-expo)]",
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <RDialog.Title className="text-h3">{title}</RDialog.Title>
            {description ? (
              <RDialog.Description className="text-fg-muted mt-1.5 text-[0.9375rem]">
                {description}
              </RDialog.Description>
            ) : (
              <RDialog.Description className="sr-only">{title}</RDialog.Description>
            )}
          </div>
          <RDialog.Close
            className="text-fg-muted hover:text-fg hover:bg-surface-2 -m-1 rounded-full p-1.5"
            aria-label="Fermer"
          >
            <X className="size-4" />
          </RDialog.Close>
        </div>
        {children}
      </RDialog.Content>
    </RDialog.Portal>
  );
}

/* ── Panneau coulissant (aide contextuelle, détails) ────────────────────────── */
export const Sheet = RDialog.Root;
export const SheetTrigger = RDialog.Trigger;

export function SheetContent({
  title,
  description,
  children,
  side = "right",
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  side?: "right" | "left" | "bottom";
  className?: string;
}) {
  return (
    <RDialog.Portal>
      <RDialog.Overlay className={overlay} />
      <RDialog.Content
        className={cn(
          "bg-surface-1 shadow-3 fixed z-50 flex flex-col",
          side === "left"
            ? "inset-y-2 left-2 w-[min(88vw,340px)] rounded-[22px] data-[state=closed]:animate-[sheet-out-left_var(--dur-fast)_var(--ease-in)] data-[state=open]:animate-[sheet-in-left_var(--dur-normal)_var(--ease-out-expo)]"
            : side === "right"
              ? "inset-y-2 right-2 w-[min(94vw,440px)] rounded-[22px] data-[state=closed]:animate-[sheet-out-right_var(--dur-fast)_var(--ease-in)] data-[state=open]:animate-[sheet-in-right_var(--dur-normal)_var(--ease-out-expo)]"
              : "inset-x-2 bottom-2 max-h-[85dvh] rounded-[22px] data-[state=closed]:animate-[fade-out_var(--dur-fast)_var(--ease-in)] data-[state=open]:animate-[sheet-in-bottom_var(--dur-normal)_var(--ease-out-expo)]",
          className,
        )}
      >
        <div className="border-border flex items-start justify-between gap-4 border-b p-5">
          <div>
            <RDialog.Title className="text-[1.125rem] font-[620] tracking-[-0.015em]">
              {title}
            </RDialog.Title>
            {description ? (
              <RDialog.Description className="text-fg-muted mt-1 text-[0.875rem]">
                {description}
              </RDialog.Description>
            ) : (
              <RDialog.Description className="sr-only">{title}</RDialog.Description>
            )}
          </div>
          <RDialog.Close
            className="text-fg-muted hover:text-fg hover:bg-surface-2 -m-1 rounded-full p-1.5"
            aria-label="Fermer le panneau"
          >
            <X className="size-4" />
          </RDialog.Close>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </RDialog.Content>
    </RDialog.Portal>
  );
}

/* ── Infobulle ──────────────────────────────────────────────────────────────── */
export function Tooltip({
  content,
  children,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <RTooltip.Provider delayDuration={250}>
      <RTooltip.Root>
        <RTooltip.Trigger asChild>{children}</RTooltip.Trigger>
        <RTooltip.Portal>
          <RTooltip.Content
            sideOffset={6}
            className="bg-surface-3 text-fg shadow-2 z-50 max-w-72 rounded-[10px] px-3 py-2 text-[0.8125rem] leading-snug data-[state=delayed-open]:animate-[fade-in_var(--dur-fast)_var(--ease-out-expo)]"
          >
            {content}
          </RTooltip.Content>
        </RTooltip.Portal>
      </RTooltip.Root>
    </RTooltip.Provider>
  );
}

/**
 * Terme technique expliqué au survol ET au clic/clavier (Popover, accessible au tactile).
 * Règle éditoriale : aucun jargon sans explication.
 */
export function Term({ children, definition }: { children: React.ReactNode; definition: string }) {
  return (
    <Popover.Root>
      <Popover.Trigger className="hover:decoration-accent cursor-help underline decoration-dotted decoration-from-font underline-offset-[3px]">
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          className="bg-surface-3 text-fg shadow-2 z-50 max-w-80 rounded-[12px] p-3.5 text-[0.875rem] leading-relaxed data-[state=open]:animate-[fade-in_var(--dur-fast)_var(--ease-out-expo)]"
        >
          {definition}
          <Popover.Arrow className="fill-[var(--surface-3)]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/* ── Onglets ────────────────────────────────────────────────────────────────── */
export const Tabs = RTabs.Root;
export const TabsContent = RTabs.Content;

export function TabsList({
  items,
  className,
}: {
  items: { value: string; label: React.ReactNode }[];
  className?: string;
}) {
  return (
    <RTabs.List className={cn("bg-surface-2 inline-flex gap-1 rounded-[12px] p-1", className)}>
      {items.map((t) => (
        <RTabs.Trigger
          key={t.value}
          value={t.value}
          className="text-fg-muted hover:text-fg data-[state=active]:bg-surface-1 data-[state=active]:text-fg data-[state=active]:shadow-1 inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[0.875rem] font-[560] transition-colors duration-[var(--dur-fast)]"
        >
          {t.label}
        </RTabs.Trigger>
      ))}
    </RTabs.List>
  );
}
