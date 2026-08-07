"use client";

import { useState, useCallback, useRef } from "react";
import Link from "next/link";
import { Bookmark, Plus, X, Check, Loader2 } from "lucide-react";

interface PickerCollection {
  id: number;
  name: string;
  description: string | null;
  isPublic: boolean;
  wallpaperCount: number;
  contains: boolean;
}

interface CollectionPickerProps {
  wallpaperId: number;
  title: string;
}

/**
 * "Save to collection" picker for the wallpaper detail page. Lists the
 * current user's collections (from /api/collections/mine?wallpaperId=N),
 * lets them toggle membership, and create-and-save into a new collection.
 */
export default function CollectionPicker({ wallpaperId, title }: CollectionPickerProps) {
  const [open, setOpen] = useState(false);
  const [collections, setCollections] = useState<PickerCollection[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<"fetch" | "signin" | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/collections/mine?wallpaperId=${wallpaperId}`, { credentials: "include" })
      .then((r) => {
        if (r.status === 401) {
          setError("signin");
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (data) setCollections(data.collections || []);
      })
      .catch(() => setError("fetch"))
      .finally(() => setLoading(false));
  }, [wallpaperId]);

  const openPicker = () => {
    setOpen(true);
    load();
  };

  const toggle = (col: PickerCollection) => {
    if (busyId) return;
    setBusyId(col.id);
    fetch(`/api/collections/${col.id}/wallpapers`, {
      method: col.contains ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ wallpaperId }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then(() => {
        setCollections((prev) =>
          prev.map((c) =>
            c.id === col.id
              ? {
                  ...c,
                  contains: !c.contains,
                  wallpaperCount: Math.max(0, c.wallpaperCount + (c.contains ? -1 : 1)),
                }
              : c,
          ),
        );
      })
      .catch(() => load())
      .finally(() => setBusyId(null));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    setCreateError(null);
    fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name: newName.trim(), isPublic: true }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) {
          setCreateError(d.error || "Failed to create collection");
          return null;
        }
        const created = { ...d.collection, contains: false, wallpaperCount: 0 };
        return fetch(`/api/collections/${d.collection.id}/wallpapers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ wallpaperId }),
        }).then((r) => ({ created, saveFailed: !r.ok }));
      })
      .then((result) => {
        if (!result) return;
        const { created, saveFailed } = result;
        setCollections((prev) => [
          { ...created, contains: !saveFailed, wallpaperCount: saveFailed ? 0 : 1 },
          ...prev,
        ]);
        setNewName("");
        setShowCreate(false);
      })
      .catch(() => setCreateError("Connection error. Please try again."))
      .finally(() => setCreating(false));
  };

  return (
    <>
      <button
        onClick={openPicker}
        className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-line-strong text-fg-secondary hover:bg-white/5 transition"
        aria-label={`Save ${title} to a collection`}
      >
        <Bookmark size={16} />
        Save
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-surface border border-line-strong rounded-panel shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line">
              <h3 className="text-sm font-semibold text-fg">Save to collection</h3>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-raised text-fg-muted" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="p-4 max-h-[50vh] overflow-y-auto">
              {error === "signin" ? (
                <div className="text-center py-8">
                  <p className="text-sm text-fg-secondary mb-4">Sign in to save wallpapers</p>
                  <Link href="/login" className="btn-primary px-5 py-2.5 rounded-full text-sm font-medium text-white inline-block">
                    Sign In
                  </Link>
                </div>
              ) : error === "fetch" ? (
                <div className="text-center py-8">
                  <p className="text-sm text-fg-secondary mb-4">Could not load your collections.</p>
                  <button onClick={load} className="px-4 py-2 rounded-lg bg-raised text-sm text-fg hover:bg-overlay">
                    Retry
                  </button>
                </div>
              ) : loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-12 bg-raised rounded-card animate-pulse" />
                  ))}
                </div>
              ) : collections.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-fg-secondary mb-4">No collections yet — create one below.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {collections.map((col) => (
                    <button
                      key={col.id}
                      onClick={() => toggle(col)}
                      disabled={busyId !== null}
                      className="w-full flex items-center justify-between px-4 py-3 rounded-card bg-surface border border-line hover:bg-raised transition text-left disabled:opacity-60"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-fg truncate">{col.name}</p>
                        <p className="text-[11px] text-fg-muted">{col.wallpaperCount} wallpapers</p>
                      </div>
                      {busyId === col.id ? (
                        <Loader2 size={16} className="animate-spin text-fg-muted" />
                      ) : col.contains ? (
                        <span className="flex items-center gap-1 text-xs text-success">
                          <Check size={14} /> Saved
                        </span>
                      ) : (
                        <span className="text-xs text-fg-muted">Save</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="px-4 pb-4">
              {showCreate ? (
                <form onSubmit={handleCreate} className="space-y-2">
                  <input
                    ref={inputRef}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="New collection name"
                    className="w-full px-3 py-2.5 rounded-lg bg-raised border border-line-strong text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50"
                    maxLength={200}
                  />
                  {createError && <p className="text-xs text-danger">{createError}</p>}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={creating || !newName.trim()}
                      className="flex-1 py-2 rounded-full bg-fg text-sm font-medium text-[#0a0a0b] hover:bg-fg/90 disabled:opacity-50"
                    >
                      {creating ? "Creating..." : "Create & Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="px-4 py-2 rounded-full bg-raised text-sm text-fg-secondary hover:bg-overlay"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => {
                    setShowCreate(true);
                    requestAnimationFrame(() => inputRef.current?.focus());
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-card border border-dashed border-line-strong text-sm text-fg-secondary hover:border-accent/40 hover:text-fg transition"
                >
                  <Plus size={16} /> New Collection
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
