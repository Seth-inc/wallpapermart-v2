import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  size?: "default" | "narrow";
}

/** The single page-width wrapper. Replaces ad-hoc `max-w-7xl mx-auto px-4 sm:px-6`. */
export function Container({ size = "default", className, ...props }: ContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-4 sm:px-6", size === "default" ? "max-w-7xl" : "max-w-5xl", className)}
      {...props}
    />
  );
}
