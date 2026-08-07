"use client";

import { useState, useEffect, useRef, use } from "react";
import Image from "next/image";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import WallpaperGrid from "@/components/WallpaperGrid";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  User,
  Upload,
  Download,
  Heart,
  Calendar,
  Link as LinkIcon,
  Settings,
  Share2,
  Check,
  Bookmark,
  Award,
  Camera,
  Loader2,
} from "lucide-react";

interface UserProfile {
  id: number;
  username: string;
  displayName: string | null;
  avatar: string | null;
  coverImage: string | null;
  bio: string | null;
  isAdmin: boolean;
  totalUploads: number;
  totalDownloads: number;
  totalLikesReceived: number;
  totalCollections: number;
  createdAt: string;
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

interface CollectionItem {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  coverImage: string | null;
  wallpaperCount: number;
}

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [favorites, setFavorites] = useState<Wallpaper[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  // Loading flags start true so the first tab visit shows a spinner; they are
  // only ever cleared in the fetch `.finally`, never set synchronously in the
  // effect body (strict `react-hooks/set-state-in-effect`).
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"uploads" | "favorites" | "collections">("uploads");
  const [copied, setCopied] = useState(false);
  const [imageBusy, setImageBusy] = useState<"avatar" | "cover" | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Initial load: profile + their uploads.
  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    fetch(`/api/users/${username}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (!data.user) {
          setProfile(null);
          setLoading(false);
          return;
        }
        setProfile(data.user);
        return fetch(`/api/wallpapers?limit=20&creatorId=${data.user.id}`)
          .then((r) => r.json())
          .then((wp) => {
            if (!cancelled) setWallpapers(wp.wallpapers || []);
          })
          .catch(() => {});
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  // Lazy-load favorites when the tab is opened.
  useEffect(() => {
    if (activeTab !== "favorites" || !profile) return;
    let cancelled = false;
    fetch(`/api/users/${profile.username}/favorites`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setFavorites(data.wallpapers || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setFavoritesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, profile]);

  // Lazy-load collections when the tab is opened.
  useEffect(() => {
    if (activeTab !== "collections" || !profile) return;
    let cancelled = false;
    fetch(`/api/users/${profile.username}/collections`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setCollections(data.collections || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCollectionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, profile]);

  const isOwnProfile = currentUser?.username === username;

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: `${profile?.displayName || profile?.username} on WallpaperMart`, url });
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const uploadImage = async (kind: "avatar" | "cover", file: File) => {
    setImageBusy(kind);
    setImageError(null);
    try {
      const form = new FormData();
      form.append("kind", kind);
      form.append("file", file);
      const res = await fetch("/api/users/me/image", {
        method: "POST",
        body: form,
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setImageError(data.error || "Upload failed");
      } else if (data.user) {
        setProfile((prev) => (prev ? { ...prev, avatar: data.user.avatar, coverImage: data.user.coverImage } : prev));
        await refreshProfile();
      }
    } catch {
      setImageError("Connection error. Please try again.");
    }
    setImageBusy(null);
  };

  const refreshProfile = async () => {
    try {
      const res = await fetch(`/api/users/${username}`);
      const data = await res.json();
      if (data.user) setProfile(data.user);
    } catch {
      // ignore — local optimistic update already applied
    }
  };

  const stats = [
    { icon: <Upload size={18} />, value: profile?.totalUploads || 0, label: "Uploads", color: "text-accent" },
    { icon: <Download size={18} />, value: profile?.totalDownloads || 0, label: "Downloads", color: "text-success" },
    { icon: <Heart size={18} />, value: profile?.totalLikesReceived || 0, label: "Likes", color: "text-danger" },
    { icon: <Bookmark size={18} />, value: profile?.totalCollections || 0, label: "Collections", color: "text-accent-dim" },
  ];

  const tabs = [
    { key: "uploads", label: "Uploads", icon: <Upload size={16} />, count: profile?.totalUploads || 0 },
    { key: "favorites", label: "Favorites", icon: <Heart size={16} />, count: favorites.length },
    { key: "collections", label: "Collections", icon: <Bookmark size={16} />, count: collections.length },
  ];

  if (loading) {
    return (
      <AppLayout showFooter={false}>
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <Skeleton className="h-48 rounded-hero" />
            <div className="flex gap-6">
              <Skeleton className="w-32 h-32 rounded-panel -mt-16 ml-6" />
              <div className="flex-1 pt-4 space-y-3">
                <Skeleton className="h-6 rounded-full w-1/3" />
                <Skeleton className="h-4 rounded-full w-1/4" />
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!profile) {
    return (
      <AppLayout showFooter={false}>
        <div className="max-w-5xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 rounded-full bg-raised flex items-center justify-center mx-auto mb-6">
            <User size={40} className="text-fg-faint" />
          </div>
          <h1 className="text-2xl font-bold text-fg mb-2">User not found</h1>
          <p className="text-fg-secondary mb-6">The user @{username} doesn&apos;t exist or has been removed.</p>
          <Link href="/explore" className="btn-primary px-6 py-3 rounded-full text-white font-medium inline-block">
            Explore Wallpapers
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Cover Image */}
        <div className="relative h-48 sm:h-64 rounded-hero overflow-hidden bg-surface border border-line">
          {profile.coverImage ? (
            <Image
              src={profile.coverImage}
              alt=""
              fill
              sizes="1024px"
              priority
              className="object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-raised to-overlay" />
          )}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />

          {isOwnProfile && (
            <>
              <button
                onClick={() => coverInputRef.current?.click()}
                disabled={imageBusy === "cover"}
                className="absolute top-4 right-4 px-4 py-2 rounded-full bg-black/30 backdrop-blur-sm text-white text-sm hover:bg-black/50 transition flex items-center gap-2 disabled:opacity-60"
              >
                {imageBusy === "cover" ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                {profile.coverImage ? "Edit Cover" : "Add Cover"}
              </button>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage("cover", file);
                  e.target.value = "";
                }}
              />
            </>
          )}
        </div>

        {/* Profile Header */}
        <div className="relative px-4 sm:px-6">
          {/* Avatar */}
          <div className="absolute -top-16 left-4 sm:left-6">
            <div className="relative">
              <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-panel bg-gradient-to-br from-raised via-raised to-overlay p-1 shadow-2xl shadow-black/30">
                <div className="w-full h-full rounded-card bg-surface overflow-hidden flex items-center justify-center text-4xl sm:text-5xl font-bold text-fg">
                  {profile.avatar ? (
                    <Image
                      src={profile.avatar}
                      alt=""
                      width={144}
                      height={144}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (profile.displayName || profile.username)[0].toUpperCase()
                  )}
                </div>
              </div>
              {profile.isAdmin && (
                <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-lg bg-gradient-to-br from-accent/25 to-accent-dim/25 flex items-center justify-center shadow-lg">
                  <Award size={16} className="text-accent" />
                </div>
              )}
              {isOwnProfile && (
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={imageBusy === "avatar"}
                  className="absolute -bottom-2 -left-2 w-8 h-8 rounded-lg bg-fg flex items-center justify-center shadow-lg hover:bg-fg/90 transition disabled:opacity-60"
                  aria-label="Change profile photo"
                >
                  {imageBusy === "avatar" ? (
                    <Loader2 size={14} className="animate-spin text-[#0a0a0b]" />
                  ) : (
                    <Camera size={14} className="text-[#0a0a0b]" />
                  )}
                </button>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage("avatar", file);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end pt-4 gap-2">
            {isOwnProfile && (
              <Link
                href="/settings"
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-surface border border-line-strong text-sm text-fg hover:bg-raised transition"
              >
                <Settings size={16} />
                Edit Profile
              </Link>
            )}
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-3 py-2 rounded-full bg-surface border border-line-strong text-sm text-fg-muted hover:text-fg hover:bg-raised transition"
              aria-label="Share profile"
            >
              {copied ? <Check size={16} className="text-success" /> : <Share2 size={16} />}
            </button>
          </div>

          {imageError && (
            <p className="text-sm text-danger mt-3">{imageError}</p>
          )}

          {/* Profile Info */}
          <div className="mt-6 sm:mt-4 pt-8 sm:pt-0 sm:pl-40">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-fg">
                {profile.displayName || profile.username}
              </h1>
              {profile.isAdmin && (
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-fg-secondary text-[10px] font-semibold uppercase tracking-wider">
                  Admin
                </span>
              )}
            </div>
            <p className="text-fg-secondary mb-4">@{profile.username}</p>

            {profile.bio && (
              <p className="text-fg-secondary mb-4 max-w-xl leading-relaxed">{profile.bio}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-fg-muted">
              <span className="flex items-center gap-1.5">
                <Calendar size={14} />
                Joined {new Date(profile.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </span>
              <span className="flex items-center gap-1.5">
                <Bookmark size={14} />
                {profile.totalCollections} collection{profile.totalCollections === 1 ? "" : "s"}
              </span>
              <span className="flex items-center gap-1.5">
                <LinkIcon size={14} />
                wallpapermart.com/{profile.username}
              </span>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-3 mt-8">
            {stats.map((stat, i) => (
              <div key={i} className="glass rounded-card p-4 text-center group hover:bg-white/5 transition">
                <div className={`${stat.color} mb-2 flex justify-center group-hover:scale-110 transition-transform`}>
                  {stat.icon}
                </div>
                <p className="text-xl sm:text-2xl font-bold text-fg">{stat.value.toLocaleString()}</p>
                <p className="text-[10px] text-fg-muted uppercase tracking-wider">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-10 border-b border-line">
          <div className="flex gap-1 px-4">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                aria-selected={activeTab === tab.key}
                role="tab"
                className={`flex items-center gap-2 px-5 py-4 text-sm font-medium border-b-2 transition ${
                  activeTab === tab.key
                    ? "border-line-strong text-fg"
                    : "border-transparent text-fg-muted hover:text-fg"
                }`}
              >
                {tab.icon}
                {tab.label}
                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                  activeTab === tab.key ? "bg-white/10 text-fg-secondary" : "bg-white/5 text-fg-muted"
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="py-8 px-4">
          {activeTab === "uploads" && (
            <>
              {wallpapers.length > 0 ? (
                <WallpaperGrid wallpapers={wallpapers} />
              ) : (
                <div className="text-center py-16">
                  <div className="w-16 h-16 rounded-panel bg-raised flex items-center justify-center mx-auto mb-4">
                    <Upload size={28} className="text-fg-faint" />
                  </div>
                  <h3 className="text-lg font-semibold text-fg mb-2">No uploads yet</h3>
                  <p className="text-fg-muted text-sm mb-6">
                    {isOwnProfile ? "Share your first wallpaper with the community" : "This user hasn&apos;t uploaded any wallpapers"}
                  </p>
                  {isOwnProfile && (
                    <Link href="/upload" className="btn-primary px-6 py-3 rounded-full text-white font-medium inline-flex items-center gap-2">
                      <Upload size={18} />
                      Upload Wallpaper
                    </Link>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === "favorites" && (
            favoritesLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-[3/4] rounded-card" />
                ))}
              </div>
            ) : favorites.length > 0 ? (
              <WallpaperGrid wallpapers={favorites} />
            ) : (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-panel bg-raised flex items-center justify-center mx-auto mb-4">
                  <Heart size={28} className="text-fg-faint" />
                </div>
                <h3 className="text-lg font-semibold text-fg mb-2">No favorites yet</h3>
                <p className="text-fg-muted text-sm">
                  {isOwnProfile ? "Like wallpapers to add them to your favorites" : "This user hasn&apos;t liked any wallpapers"}
                </p>
              </div>
            )
          )}

          {activeTab === "collections" && (
            collectionsLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-[16/10] rounded-panel" />
                ))}
              </div>
            ) : collections.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {collections.map((c) => (
                  <Link
                    key={c.id}
                    href={`/collections/${c.slug}`}
                    className="group relative aspect-[16/10] rounded-panel overflow-hidden bg-raised border border-line hover:border-line-strong transition"
                  >
                    {c.coverImage ? (
                      <Image
                        src={c.coverImage}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 50vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-raised to-overlay">
                        <Bookmark size={28} className="text-fg-muted" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 inset-x-0 p-3">
                      <p className="text-sm font-semibold text-white truncate">{c.name}</p>
                      <p className="text-[10px] text-white/70">
                        {c.wallpaperCount} wallpaper{c.wallpaperCount === 1 ? "" : "s"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-panel bg-raised flex items-center justify-center mx-auto mb-4">
                  <Bookmark size={28} className="text-fg-faint" />
                </div>
                <h3 className="text-lg font-semibold text-fg mb-2">No collections yet</h3>
                <p className="text-fg-muted text-sm">
                  {isOwnProfile ? "Create collections to organize your favorite wallpapers" : "This user hasn&apos;t created any collections"}
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </AppLayout>
  );
}
