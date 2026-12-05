"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { motion } from "motion/react";
import { Checkbox as RCheckbox, Switch as RSwitch } from "radix-ui";
import { cn } from "@/lib/cn";
import { useMotionPreference } from "@/design-system/motion/preference";

const control =
  "w-full rounded-[var(--radius-control)] bg-surface-1 px-3.5 text-[0.9375rem] text-fg shadow-[inset_0_0_0_1px_var(--border-strong)] transition-shadow duration-[var(--dur-fast)] placeholder:text-fg-subtle hover:shadow-[inset_0_0_0_1px_var(--fg-subtle)] focus-visible:shadow-[inset_0_0_0_1.5px_var(--accent)] aria-[invalid=true]:shadow-[inset_0_0_0_1.5px_var(--crit)] disabled:opacity-50";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...p }, ref) {
    return <input ref={ref} className={cn(control, "h-11", className)} {...p} />;
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...p }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(control, "min-h-24 py-2.5 leading-relaxed", className)}
      {...p}
    />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, ...p }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          control,
          "h-11 appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-10",
          className,
        )}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a90a0' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        }}
        {...p}
      />
    );
  },
);

/** Champ complet : libellé, aide, erreur explicite reliés par aria-describedby. */
export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: (props: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
  }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-[0.875rem] font-[560]">
        {label}
      </label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {hint ? (
        <p id={hintId} className="text-fg-subtle text-[0.8125rem]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-crit text-[0.8125rem] font-[540]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Case à cocher dont la coche se dessine. */
export function Checkbox({
  checked,
  onCheckedChange,
  id,
  name,
  required,
  className,
  "aria-label": ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  id?: string;
  name?: string;
  required?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const { reduced } = useMotionPreference();
  return (
    <RCheckbox.Root
      id={id}
      name={name}
      required={required}
      checked={checked}
      onCheckedChange={(v) => onCheckedChange(v === true)}
      aria-label={ariaLabel}
      className={cn(
        "data-[state=checked]:bg-accent grid size-5 shrink-0 place-items-center rounded-[6px] shadow-[inset_0_0_0_1.5px_var(--border-strong)] transition-colors duration-[var(--dur-fast)] data-[state=checked]:shadow-none",
        className,
      )}
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
        <motion.path
          d="M3.5 8.5 6.5 11.5 12.5 4.5"
          fill="none"
          stroke="var(--accent-fg)"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
    </RCheckbox.Root>
  );
}

export function Switch({
  checked,
  onCheckedChange,
  id,
  className,
  "aria-label": ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  id?: string;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <RSwitch.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      className={cn(
        "bg-surface-3 data-[state=checked]:bg-accent relative h-6 w-10 shrink-0 rounded-full shadow-[inset_0_0_0_1px_var(--border-strong)] transition-colors duration-[var(--dur-fast)]",
        className,
      )}
    >
      <RSwitch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-md transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] data-[state=checked]:translate-x-[18px]" />
    </RSwitch.Root>
  );
}
