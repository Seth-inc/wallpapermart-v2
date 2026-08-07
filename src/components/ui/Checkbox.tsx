"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
}

/** Accessible checkbox with label. Uses native accent-color (no fragile SVG masks). */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, className, id, ...props },
  ref,
) {
  const inputId = id ?? props.name;
  return (
    <label htmlFor={inputId} className="flex cursor-pointer select-none items-center gap-2.5">
      <input
        ref={ref}
        id={inputId}
        type="checkbox"
        className={cn(
          "h-4 w-4 shrink-0 cursor-pointer rounded-[4px] border border-line-strong bg-white/5",
          "accent-accent transition-colors",
          className,
        )}
        {...props}
      />
      {label && <span className="text-sm text-fg-secondary">{label}</span>}
    </label>
  );
});
