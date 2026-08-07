import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const GAPS = {
  0: "gap-0",
  2: "gap-2",
  3: "gap-3",
  4: "gap-4",
  5: "gap-5",
  6: "gap-6",
  8: "gap-8",
  10: "gap-10",
  12: "gap-12",
} as const;

interface StackProps extends HTMLAttributes<HTMLDivElement> {
  gap?: keyof typeof GAPS;
}

/** Vertical stack — the layout primitive for column rhythm. */
export function Stack({ gap = 4, className, ...props }: StackProps) {
  return <div className={cn("flex flex-col", GAPS[gap], className)} {...props} />;
}

interface InlineProps extends HTMLAttributes<HTMLDivElement> {
  gap?: keyof typeof GAPS;
  wrap?: boolean;
}

/** Horizontal row — the layout primitive for inline elements. */
export function Inline({ gap = 3, wrap, className, ...props }: InlineProps) {
  return <div className={cn("flex items-center", GAPS[gap], wrap && "flex-wrap", className)} {...props} />;
}
