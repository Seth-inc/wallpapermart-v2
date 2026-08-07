import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const SIZES = {
  md: "py-16",
  lg: "py-20",
  xl: "py-24",
  "2xl": "py-28",
} as const;

interface SectionProps extends HTMLAttributes<HTMLElement> {
  /** Vertical rhythm. Default xl (96px). */
  size?: keyof typeof SIZES;
}

/** A page section with consistent vertical rhythm. */
export function Section({ size = "xl", className, ...props }: SectionProps) {
  return <section className={cn(SIZES[size], className)} {...props} />;
}
