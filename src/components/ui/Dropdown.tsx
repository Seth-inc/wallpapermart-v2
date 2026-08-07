"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface DropdownItem {
  /** Required for action items; a `separator` item may omit it. */
  label?: string;
  href?: string;
  onClick?: () => void;
  icon?: ReactNode;
  destructive?: boolean;
  badge?: ReactNode;
  separator?: boolean;
}

interface DropdownProps {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  items: DropdownItem[];
  align?: "left" | "right";
  /** Optional card header rendered above the item list (e.g. the signed-in user). */
  header?: ReactNode;
  className?: string;
}

/** Accessible dropdown menu — click-outside, ESC, arrow-key navigation. */
export function Dropdown({ trigger, items, align = "right", header, className }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | HTMLAnchorElement | null)[]>([]);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((o) => !o), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        rootRef.current?.querySelector<HTMLElement>("[data-trigger]")?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const moveFocus = (dir: 1 | -1) => {
    const items = itemRefs.current.filter(Boolean);
    const idx = items.indexOf(document.activeElement as (HTMLButtonElement | HTMLAnchorElement) | null);
    const next = idx === -1 ? (dir === 1 ? 0 : items.length - 1) : (idx + dir + items.length) % items.length;
    items[next]?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <div data-trigger>{trigger({ open, toggle })}</div>

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute z-50 mt-2 min-w-56 overflow-hidden rounded-panel border border-line bg-overlay shadow-overlay animate-fade-in-up",
            align === "right" ? "right-0" : "left-0",
            className,
          )}
        >
          {header && <div className="border-b border-line px-4 py-3.5">{header}</div>}
          <div className="py-1.5">
            {items.map((item, i) =>
              item.separator ? (
                <div key={`sep-${i}`} className="my-1.5 border-t border-line" />
              ) : (
                <LinkOrButton
                  key={item.label ?? `item-${i}`}
                  item={item}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      moveFocus(1);
                    }
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      moveFocus(-1);
                    }
                  }}
                  onClick={() => {
                    item.onClick?.();
                    close();
                  }}
                />
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function LinkOrButton({
  item,
  ref,
  onKeyDown,
  onClick,
}: {
  item: DropdownItem;
  ref: (el: HTMLButtonElement | HTMLAnchorElement | null) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onClick: () => void;
}) {
  const classes = cn(
    "flex w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors",
    item.destructive ? "text-danger hover:bg-danger/10" : "text-fg-secondary hover:bg-white/5 hover:text-fg",
  );
  const inner = (
    <>
      {item.icon && <span className="shrink-0">{item.icon}</span>}
      <span className="flex-1 text-left">{item.label}</span>
      {item.badge}
    </>
  );
  if (item.href) {
    return (
      <Link ref={ref as never} href={item.href} role="menuitem" className={classes} onKeyDown={onKeyDown} onClick={onClick}>
        {inner}
      </Link>
    );
  }
  return (
    <button ref={ref as never} role="menuitem" type="button" className={classes} onKeyDown={onKeyDown} onClick={onClick}>
      {inner}
    </button>
  );
}
