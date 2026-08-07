"use client";

import type { ReactNode } from "react";

/**
 * PageHeader — the spec-sheet page opener for interior pages.
 * Mono eyebrow over a display title, optional description,
 * and an optional right-aligned action area (filters, segmented controls).
 * Fades up on mount — no scroll dependency, so it works with async data.
 */
export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="animate-fade-in-up">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow mb-4">{eyebrow}</p>
          <h1 className="hero text-fg">{title}</h1>
          {description && (
            <p className="mt-4 max-w-xl text-fg-muted">{description}</p>
          )}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
    </div>
  );
}
