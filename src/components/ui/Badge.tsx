import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "accent" | "success" | "danger" | "warning" | "outline";

const VARIANTS: Record<BadgeVariant, string> = {
  default: "bg-fg text-[#0a0a0b]",
  accent: "bg-accent/15 text-accent border border-accent/25",
  success: "bg-success/15 text-success border border-success/25",
  danger: "bg-danger/15 text-danger border border-danger/25",
  warning: "bg-warning/15 text-warning border border-warning/25",
  outline: "bg-black/40 text-fg-secondary border border-line backdrop-blur-md",
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

/** Pill badge for status, AI, category and metric chips. */
export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold leading-none tracking-tight",
        VARIANTS[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
