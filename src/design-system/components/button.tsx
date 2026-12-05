"use client";

import { forwardRef, useRef, type ButtonHTMLAttributes, type PointerEvent } from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";
import { useMotionPreference } from "@/design-system/motion/preference";

export const buttonVariants = cva(
  [
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-[580]",
    "rounded-[var(--radius-control)] transition-[background-color,box-shadow,color,transform,opacity]",
    "duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] active:scale-[0.97]",
    "disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[1.1em] [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-accent-fg shadow-[0_0_0_1px_var(--accent),0_8px_24px_-8px_var(--glow)] hover:bg-accent-strong hover:shadow-[0_0_0_1px_var(--accent-strong),0_12px_36px_-8px_var(--glow)]",
        secondary: "bg-surface-2 text-fg shadow-1 hover:bg-surface-3",
        ghost: "text-fg-muted hover:bg-surface-2 hover:text-fg",
        outline: "text-fg shadow-[inset_0_0_0_1px_var(--border-strong)] hover:bg-surface-2",
        danger: "bg-crit text-white hover:brightness-110 dark:text-[#07080c]",
      },
      size: {
        sm: "h-9 px-3.5 text-[0.875rem]",
        md: "h-11 px-5 text-[0.9375rem]",
        lg: "h-14 px-7 text-[1.0625rem] rounded-[14px]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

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
