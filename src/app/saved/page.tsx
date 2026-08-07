"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import AppLayout from "@/components/AppLayout";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuth } from "@/components/AuthProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { Bookmark, Plus, Globe, Lock, Trash2, X } from "lucide-react";

interface Collection {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  coverImage: string | null;
  isPublic: boolean;
  wallpaperCount: number;
  createdAt: string;
}

export default function SavedPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [fetching, setFetching] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ collection: Collection | null; busy: boolean }>({
    collection: null,
    busy: false,
  });

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  const fetchCollections = useCallback(() => {
    setFetching(true);
    fetch("/api/collections/mine", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        setCollections(data.collections || []);
        setFetching(false);
      })
      .catch(() => setFetching(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch("/api/collections/mine", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setCollections(data.collections || []);
        setFetching(false);
      })
      .catch(() => {
        if (!cancelled) setFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          isPublic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create collection");
        setCreating(false);
        return;
      }
      setShowCreate(false);
      setName("");
      setDescription("");
      setIsPublic(true);
      fetchCollections();
    } catch {
      setError("Connection error. Please try again.");
    }
    setCreating(false);
  };

  const handleDelete = (collection: Collection) => {
    setConfirmDelete({ collection, busy: false });
  };

  const doDelete = async () => {
    const { collection } = confirmDelete;
    if (!collection || confirmDelete.busy) return;
    setConfirmDelete({ collection, busy: true });
    try {
      const res = await fetch(`/api/collections/${collection.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setCollections((prev) => prev.filter((c) => c.id !== collection.id));
        setConfirmDelete({ collection: null, busy: false });
        return;
      }
    } catch {
      // ignore
    }
    setConfirmDelete({ collection, busy: false });
  };

  if (loading || !user) {
    return <AppLayout showFooter={false}><div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-2 border-line-strong border-t-transparent rounded-full" /></div></AppLayout>;
  }

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-card bg-gradient-to-br from-warning/25 to-accent-dim/15 flex items-center justify-center"><Bookmark size={24} className="text-warning" /></div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-fg">My Collections</h1>
              <p className="text-sm text-fg-muted">Organize your favorite wallpapers</p>
            </div>
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary px-4 py-2 rounded-full text-white text-sm font-medium flex items-center gap-2">
            <Plus size={16} /> New Collection
          </button>
        </div>

        {/* Create form */}
        {showCreate && (
          <form onSubmit={handleCreate} className="mb-8 p-5 rounded-panel bg-surface border border-line">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-fg">New Collection</h2>
              <button type="button" onClick={() => { setShowCreate(false); setError(null); }} className="p-1.5 rounded-lg hover:bg-raised text-fg-muted" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Collection name"
                maxLength={200}
                className="w-full px-4 py-2.5 rounded-card bg-raised border border-line-strong text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description (optional)"
                rows={2}
                className="w-full px-4 py-2.5 rounded-card bg-raised border border-line-strong text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50 resize-none"
              />
              <label className="flex items-center gap-2 text-sm text-fg-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="accent-accent"
                />
                Public (visible to everyone)
              </label>
              {error && <p className="text-xs text-danger">{error}</p>}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={creating || !name.trim()}
                  className="flex-1 py-2.5 rounded-full bg-fg text-sm font-semibold text-[#0a0a0b] hover:bg-fg/90 transition disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create Collection"}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowCreate(false); setError(null); }}
                  className="px-4 py-2.5 rounded-full bg-raised text-sm text-fg-secondary hover:bg-overlay transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {fetching ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="rounded-panel h-48" />
            ))}
          </div>
        ) : collections.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-panel bg-raised flex items-center justify-center mx-auto mb-6"><Bookmark size={36} className="text-fg-faint" /></div>
            <h2 className="text-xl font-semibold tracking-tight text-fg mb-2">No collections yet</h2>
            <p className="text-fg-muted mb-8 max-w-md mx-auto">Create collections to organize wallpapers you love.</p>
            <div className="flex items-center justify-center gap-3">
              <button onClick={() => setShowCreate(true)} className="btn-primary px-6 py-3 rounded-full text-white font-medium inline-flex items-center gap-2"><Plus size={18} /> Create Collection</button>
              <Link href="/explore" className="px-6 py-3 rounded-full bg-raised border border-line-strong text-fg font-medium inline-flex items-center gap-2 hover:bg-overlay transition">Explore</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {collections.map((col) => (
              <div key={col.id} className="group relative rounded-panel overflow-hidden card-hover">
                <Link href={`/collections/${col.slug}`} className="block relative h-48">
                  {col.coverImage ? (
                    <Image src={col.coverImage} alt={col.name} fill className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-raised to-overlay" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <h3 className="text-lg font-semibold text-white mb-0.5 group-hover:text-white/70 transition">{col.name}</h3>
                    <span className="text-xs text-white/80">{col.wallpaperCount} wallpapers</span>
                  </div>
                </Link>
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <span className="px-2 py-1 rounded-lg bg-black/50 backdrop-blur-sm text-[10px] font-medium text-white/80 flex items-center gap-1">
                    {col.isPublic ? <><Globe size={10} /> Public</> : <><Lock size={10} /> Private</>}
                  </span>
                  <button
                    onClick={() => handleDelete(col)}
                    className="p-1.5 rounded-lg bg-black/50 backdrop-blur-sm text-white/80 hover:text-danger transition"
                    aria-label={`Delete ${col.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={confirmDelete.collection !== null}
        title="Delete collection?"
        message={
          confirmDelete.collection
            ? `Delete "${confirmDelete.collection.name}" and all its saved wallpapers? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        danger
        busy={confirmDelete.busy}
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete({ collection: null, busy: false })}
      />
    </AppLayout>
  );
}
