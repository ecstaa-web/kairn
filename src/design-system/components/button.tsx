"use client";

import { forwardRef, useRef, type ButtonHTMLAttributes, type PointerEvent } from "react";
import { Slot } from "radix-ui";
import type { VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";
import { useMotionPreference } from "@/design-system/motion/preference";
import { buttonVariants } from "./button-variants";

export { buttonVariants };

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Le bouton est légèrement attiré par le curseur (souris uniquement, désactivé en mouvement réduit). */
    magnetic?: boolean;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild, magnetic, onPointerMove, onPointerLeave, ...props },
  ref,
) {
  const { reduced } = useMotionPreference();
  const inner = useRef<HTMLElement | null>(null);
  const Comp = asChild ? Slot.Root : "button";

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (!magnetic || reduced || e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
    const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    el.style.transform = `translate3d(${dx * 8}px, ${dy * 6}px, 0)`;
    inner.current = el;
  };
  const leave = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    e.currentTarget.style.transform = "";
  };

  return (
    <Comp
      ref={ref}
      className={cn(
        buttonVariants({ variant, size }),
        magnetic && "will-change-transform",
        className,
      )}
      onPointerMove={move}
      onPointerLeave={leave}
      {...props}
    />
  );
});
