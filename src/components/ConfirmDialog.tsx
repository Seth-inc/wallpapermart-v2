"use client";

import type { ReactNode } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Reusable confirmation modal — replaces native `window.confirm()` so the
 * dialog matches the site design and stays accessible.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-strong rounded-panel p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-semibold tracking-tight text-fg mb-2">{title}</h3>
        <div className="text-sm text-fg-secondary mb-4">{message}</div>
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 rounded-full text-sm text-fg-muted hover:text-fg transition disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className={`px-4 py-2 rounded-full text-sm font-medium transition disabled:opacity-50 ${
              danger
                ? "bg-danger/10 text-danger border border-danger/25 hover:bg-danger/20"
                : "bg-raised text-fg-secondary border border-line-strong hover:bg-overlay"
            }`}
          >
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
