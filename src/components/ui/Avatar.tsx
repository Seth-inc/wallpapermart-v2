"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-12 w-12 text-base",
} as const;

interface AvatarProps {
  src?: string | null;
  alt?: string;
  /** Initials/fallback node rendered when no image (or while loading). */
  fallback?: ReactNode;
  size?: keyof typeof SIZES;
  className?: string;
}

/** Circular avatar with image or initials fallback. */
export function Avatar({ src, alt = "", fallback, size = "md", className }: AvatarProps) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10 flex items-center justify-center font-semibold text-white",
        SIZES[size],
        className,
      )}
    >
      {src ? <Image src={src} alt={alt} fill sizes="48px" className="object-cover" /> : fallback}
    </div>
  );
}
