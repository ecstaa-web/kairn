"use client";

import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { useSpotlight } from "@/design-system/motion/use-spotlight";
import { useMotionPreference } from "@/design-system/motion/preference";

type CardProps = HTMLAttributes<HTMLElement> & {
  /** Lumière qui suit le curseur. */
  spotlight?: boolean;
  /** Surface de verre dépoli (pour les cartes posées sur un fond animé). */
  glass?: boolean;
  as?: "div" | "section" | "article" | "li";
};

export function Card({ className, spotlight, glass, as: As = "div", ...props }: CardProps) {
  const spot = useSpotlight();
  const { reduced } = useMotionPreference();
  const withSpot = spotlight && !reduced;
  return (
    <As
      className={cn(
        "rounded-[var(--radius-panel)]",
        // `p-0` doit annuler aussi le padding responsive (tailwind-merge ne retire pas `sm:p-6`).
        !/(^|\s)p-0(\s|$)/.test(className ?? "") && "p-5 sm:p-6",
        glass ? "glass" : "bg-surface-1 shadow-1",
        withSpot && "spotlight",
        className,
      )}
      {...(withSpot ? spot : {})}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn("text-[1.0625rem] font-[620] tracking-[-0.015em]", className)} {...props} />
  );
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-fg-muted text-[0.9375rem] leading-relaxed", className)} {...props} />
  );
}
