import { cva } from "class-variance-authority";

/** Classes du bouton, utilisables aussi dans un composant serveur (liens stylés en bouton). */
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
