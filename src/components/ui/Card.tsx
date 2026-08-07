import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Subtle lift + shadow on hover (images/links). */
  hover?: boolean;
}

/** Surface panel — the shared card chrome. */
export function Card({ hover, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-card bg-surface border border-line",
        hover && "card-hover hover:border-line-strong",
        className,
      )}
      {...props}
    />
  );
}
