"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import WallpaperGrid from "@/components/WallpaperGrid";
import {
  ArrowLeft,
  Layers,
  Globe,
  Lock,
  Pencil,
  Trash2,
  X,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

interface Collection {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  isPublic: boolean;
  wallpaperCount: number;
}

interface Wallpaper {
  id: number;
  title: string;
  slug: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  originalWidth: number;
  originalHeight: number;
  category: string | null;
  views: number;
  downloads: number;
  likes: number;
  isAiGenerated: boolean;
  creatorName: string | null;
}

export default function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const router = useRouter();
  const [slug, setSlug] = useState<string | null>(null);
  const [collection, setCollection] = useState<Collection | null>(null);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    params.then((p) => setSlug(p.slug));
  }, [params]);

  const fetchCollection = useCallback((slugValue: string) => {
    setLoading(true);
    setNotFound(false);
    fetch(`/api/collections/${slugValue}?limit=100`)
      .then((r) => r.json())
      .then((data) => {
        if (data.collection) {
          setCollection(data.collection);
          setWallpapers(data.wallpapers || []);
          setIsOwner(Boolean(data.isOwner));
        } else {
          setNotFound(true);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    fetch(`/api/collections/${slug}?limit=100`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.collection) {
          setCollection(data.collection);
          setWallpapers(data.wallpapers || []);
          setIsOwner(Boolean(data.isOwner));
        } else {
          setNotFound(true);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const startEdit = () => {
    if (!collection) return;
    setEditName(collection.name);
    setEditDescription(collection.description || "");
    setEditing(true);
    setError(null);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collection || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/collections/${collection.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: editName.trim(),
          description: editDescription.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update collection");
        setSaving(false);
        return;
      }
      setCollection(data.collection);
      setEditing(false);
      if (data.collection.slug !== slug) {
        router.replace(`/collections/${data.collection.slug}`);
      }
    } catch {
      setError("Connection error. Please try again.");
    }
    setSaving(false);
  };

  const togglePublic = async () => {
    if (!collection || saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/collections/${collection.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isPublic: !collection.isPublic }),
      });
      const data = await res.json();
      if (res.ok && data.collection) setCollection(data.collection);
    } catch {
      // ignore
    }
    setSaving(false);
  };

  const deleteCollection = () => {
    if (!collection) return;
    setConfirmDelete(true);
  };

  const doDeleteCollection = async () => {
    if (!collection || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/collections/${collection.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        router.push("/collections");
        return;
      }
    } catch {
      // ignore
    }
    setDeleting(false);
  };

  const removeWallpaper = async (wallpaperId: number) => {
    if (!collection || busyId) return;
    setBusyId(wallpaperId);
    try {
      const res = await fetch(`/api/collections/${collection.id}/wallpapers`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ wallpaperId }),
      });
      if (res.ok) {
        setWallpapers((prev) => prev.filter((w) => w.id !== wallpaperId));
        setCollection((prev) =>
          prev ? { ...prev, wallpaperCount: Math.max(0, prev.wallpaperCount - 1) } : prev,
        );
      }
    } catch {
      // ignore
    }
    setBusyId(null);
  };

  const moveWallpaper = (index: number, direction: -1 | 1) => {
    if (!collection || busyId) return;
    const target = index + direction;
    if (target < 0 || target >= wallpapers.length) return;
    const next = [...wallpapers];
    [next[index], next[target]] = [next[target], next[index]];
    setWallpapers(next);
    setBusyId(-1); // lock during reorder

    fetch(`/api/collections/${collection.id}/order`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ wallpaperIds: next.map((w) => w.id) }),
    })
      .then((r) => {
        if (!r.ok && slug) fetchCollection(slug); // revert on failure
      })
      .catch(() => {
        if (slug) fetchCollection(slug);
      })
      .finally(() => setBusyId(null));
  };

  if (notFound) {
    return (
      <div className="min-h-screen bg-dark-950">
        <Navbar />
        <div className="pt-40 text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Collection Not Found</h1>
          <p className="text-slate-400 mb-6">This collection does not exist or is private.</p>
          <Link href="/collections" className="text-neon-blue hover:underline">
            ← Back to Collections
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950">
      <Navbar />
      <div className="pt-24 pb-8 max-w-7xl mx-auto px-4 sm:px-6">
        <Link href="/collections" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-6">
          <ArrowLeft size={16} />
          Back to Collections
        </Link>

        {loading || !collection ? (
          <div className="space-y-6">
            <div className="h-8 bg-dark-800 rounded w-1/3 animate-pulse" />
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-dark-800 rounded-xl animate-pulse h-48" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 mb-2">
              <div className="flex items-center gap-3">
                <Layers size={24} className="text-neon-blue" />
                <div>
                  <h1 className="text-3xl font-bold text-white">{collection.name}</h1>
                  <p className="text-slate-400 text-sm mt-1 flex items-center gap-2">
                    {collection.isPublic ? (
                      <><Globe size={12} /> Public</>
                    ) : (
                      <><Lock size={12} /> Private</>
                    )}
                    <span>•</span>
                    <span>{collection.wallpaperCount} wallpapers</span>
                  </p>
                </div>
              </div>

              {isOwner && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={togglePublic}
                    disabled={saving}
                    className="px-3 py-2 rounded-lg border border-white/10 text-sm text-slate-300 hover:bg-white/5 transition disabled:opacity-50"
                  >
                    {collection.isPublic ? "Make Private" : "Make Public"}
                  </button>
                  <button
                    onClick={startEdit}
                    className="p-2.5 rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 transition"
                    aria-label="Edit collection"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={deleteCollection}
                    className="p-2.5 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 transition"
                    aria-label="Delete collection"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>

            {collection.description && (
              <p className="text-slate-400 text-sm mb-8 max-w-2xl">{collection.description}</p>
            )}

            {/* Edit form */}
            {editing && (
              <form onSubmit={saveEdit} className="mb-8 p-5 rounded-2xl bg-white/3 border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-white">Edit Collection</h2>
                  <button type="button" onClick={() => setEditing(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400" aria-label="Close">
                    <X size={16} />
                  </button>
                </div>
                <div className="space-y-3">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Collection name"
                    maxLength={200}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50"
                  />
                  <textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Description (optional)"
                    rows={2}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 resize-none"
                  />
                  {error && <p className="text-xs text-red-400">{error}</p>}
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving || !editName.trim()} className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple text-sm font-semibold text-white hover:opacity-90 transition disabled:opacity-50">
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                    <button type="button" onClick={() => setEditing(false)} className="px-4 py-2.5 rounded-xl bg-white/5 text-sm text-slate-300 hover:bg-white/10 transition">
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}

            {wallpapers.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-slate-400 text-lg">No wallpapers in this collection yet</p>
                <p className="text-slate-500 text-sm mt-2">
                  {isOwner ? "Browse wallpapers and use the Save button to add them." : "Check back later."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {isOwner && wallpapers.length > 1 && (
                  <p className="text-xs text-slate-500">Use the arrows to reorder your wallpapers.</p>
                )}
                <div className="masonry-grid">
                  {wallpapers.map((wallpaper, i) => (
                    <div key={wallpaper.id} className="relative">
                      <div className="masonry-item">
                        <Link href={`/wallpaper/${wallpaper.slug}`} className="block group relative rounded-2xl overflow-hidden card-hover">
                          <div className="relative w-full overflow-hidden bg-dark-800 border border-white/5 hover:border-white/10">
                            <div style={{ height: `${Math.max(180, Math.min(380, 280 * (wallpaper.originalHeight / wallpaper.originalWidth)))}px` }} className="relative w-full">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={wallpaper.thumbnailUrl || wallpaper.imageUrl}
                                alt={wallpaper.title}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </div>
                        </Link>
                      </div>

                      {isOwner && (
                        <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => moveWallpaper(i, -1)}
                            disabled={i === 0 || busyId !== null}
                            className="p-1.5 rounded-lg bg-black/60 backdrop-blur-sm text-white hover:bg-black/80 disabled:opacity-30 transition"
                            aria-label={`Move ${wallpaper.title} up`}
                          >
                            <ChevronUp size={14} />
                          </button>
                          <button
                            onClick={() => moveWallpaper(i, 1)}
                            disabled={i === wallpapers.length - 1 || busyId !== null}
                            className="p-1.5 rounded-lg bg-black/60 backdrop-blur-sm text-white hover:bg-black/80 disabled:opacity-30 transition"
                            aria-label={`Move ${wallpaper.title} down`}
                          >
                            <ChevronDown size={14} />
                          </button>
                          <button
                            onClick={() => removeWallpaper(wallpaper.id)}
                            disabled={busyId !== null}
                            className="p-1.5 rounded-lg bg-black/60 backdrop-blur-sm text-red-400 hover:bg-red-500/30 transition"
                            aria-label={`Remove ${wallpaper.title} from collection`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete collection?"
        message={
          collection
            ? `Delete "${collection.name}" and all its saved wallpapers? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={doDeleteCollection}
        onCancel={() => {
          setConfirmDelete(false);
          setDeleting(false);
        }}
      />
    </div>
  );
}
