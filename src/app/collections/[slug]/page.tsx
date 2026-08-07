"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import WallpaperGrid from "@/components/WallpaperGrid";
import PageHeader from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  ArrowLeft,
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
      <div className="min-h-screen bg-bg">
        <Navbar />
        <div className="pt-40 text-center px-4">
          <h1 className="text-2xl font-semibold tracking-tight text-fg mb-2">Collection Not Found</h1>
          <p className="text-fg-muted mb-6">This collection does not exist or is private.</p>
          <Link href="/collections" className="btn-ghost px-6 py-2.5 text-sm">
            <ArrowLeft size={16} />
            Back to Collections
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      <div className="pt-14 pb-8 max-w-7xl mx-auto px-4 sm:px-6">
        <Link href="/collections" className="inline-flex items-center gap-2 text-sm text-fg-muted hover:text-fg transition mb-6">
          <ArrowLeft size={16} />
          Back to Collections
        </Link>

        {loading || !collection ? (
          <div className="space-y-6">
            <Skeleton className="h-6 rounded-full w-1/3" />
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="rounded-panel h-48" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <PageHeader
              eyebrow="Collection"
              title={collection.name}
              description={collection.description || undefined}
              actions={
                isOwner ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={togglePublic}
                      disabled={saving}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-line-strong text-sm text-fg-secondary hover:bg-white/5 transition disabled:opacity-50"
                    >
                      {collection.isPublic ? <><Globe size={14} /> Make Private</> : <><Lock size={14} /> Make Public</>}
                    </button>
                    <button
                      onClick={startEdit}
                      className="p-3 rounded-full border border-line-strong text-fg-secondary hover:bg-white/5 transition"
                      aria-label="Edit collection"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={deleteCollection}
                      className="p-3 rounded-full border border-danger/30 text-danger hover:bg-danger/10 transition"
                      aria-label="Delete collection"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ) : undefined
              }
            />
            <div className="flex items-center gap-3 text-xs text-fg-muted mt-4">
              <span className="flex items-center gap-1.5">
                {collection.isPublic ? <Globe size={12} /> : <Lock size={12} />}
                {collection.isPublic ? "Public" : "Private"}
              </span>
              <span>•</span>
              <span>{collection.wallpaperCount} wallpapers</span>
            </div>

            {/* Edit form */}
            {editing && (
              <form onSubmit={saveEdit} className="mt-8 p-6 rounded-panel bg-surface border border-line">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-fg">Edit Collection</h2>
                  <button type="button" onClick={() => setEditing(false)} className="p-1.5 rounded-full hover:bg-white/10 text-fg-secondary" aria-label="Close">
                    <X size={16} />
                  </button>
                </div>
                <div className="space-y-3">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Collection name"
                    maxLength={200}
                    className="w-full px-5 py-3 rounded-full bg-raised border border-line-strong text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50"
                  />
                  <textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Description (optional)"
                    rows={2}
                    className="w-full px-5 py-3 rounded-card bg-raised border border-line-strong text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50 resize-none"
                  />
                  {error && <p className="text-xs text-danger">{error}</p>}
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving || !editName.trim()} className="flex-1 py-3 rounded-full bg-fg text-[#0a0a0b] text-sm font-semibold hover:bg-fg/90 transition disabled:opacity-50">
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                    <button type="button" onClick={() => setEditing(false)} className="px-5 py-3 rounded-full bg-white/5 text-sm text-fg-secondary hover:bg-white/10 transition">
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}

            {wallpapers.length === 0 ? (
              <div className="text-center py-24">
                <p className="text-fg-secondary text-lg">No wallpapers in this collection yet</p>
                <p className="text-fg-faint text-sm mt-2">
                  {isOwner ? "Browse wallpapers and use the Save button to add them." : "Check back later."}
                </p>
              </div>
            ) : (
              <div className="mt-10">
                {isOwner && wallpapers.length > 1 && (
                  <p className="text-xs text-fg-faint mb-4">Use the arrows to reorder your wallpapers.</p>
                )}
                <div className="masonry-grid">
                  {wallpapers.map((wallpaper, i) => (
                    <div key={wallpaper.id} className="relative group">
                      <div className="masonry-item">
                        <Link href={`/wallpaper/${wallpaper.slug}`} className="block relative rounded-panel overflow-hidden bg-surface border border-line card-hover group-hover:border-line-strong">
                          <div className="relative w-full overflow-hidden">
                            <div style={{ height: `${Math.max(180, Math.min(380, 280 * (wallpaper.originalHeight / wallpaper.originalWidth)))}px` }} className="relative w-full">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={wallpaper.thumbnailUrl || wallpaper.imageUrl}
                                alt={wallpaper.title}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                              />
                            </div>
                          </div>
                        </Link>
                      </div>

                      {isOwner && (
                        <div className="absolute top-3 right-3 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => moveWallpaper(i, -1)}
                            disabled={i === 0 || busyId !== null}
                            className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-black/80 disabled:opacity-30 transition flex items-center justify-center"
                            aria-label={`Move ${wallpaper.title} up`}
                          >
                            <ChevronUp size={14} />
                          </button>
                          <button
                            onClick={() => moveWallpaper(i, 1)}
                            disabled={i === wallpapers.length - 1 || busyId !== null}
                            className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-black/80 disabled:opacity-30 transition flex items-center justify-center"
                            aria-label={`Move ${wallpaper.title} down`}
                          >
                            <ChevronDown size={14} />
                          </button>
                          <button
                            onClick={() => removeWallpaper(wallpaper.id)}
                            disabled={busyId !== null}
                            className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm text-danger hover:bg-danger/30 transition flex items-center justify-center"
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
