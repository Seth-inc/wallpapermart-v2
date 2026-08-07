"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { Heart, Compass } from "lucide-react";

interface LikedWallpaper {
  id: number;
  title: string;
  slug: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  category: string | null;
  likes: number;
  views: number;
  creatorName: string | null;
  isAiGenerated: boolean;
  createdAt: string;
}

export default function FavoritesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [wallpapers, setWallpapers] = useState<LikedWallpaper[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    const fetchLiked = async () => {
      try {
        const res = await fetch("/api/wallpapers/liked");
        if (res.ok) {
          const data = await res.json();
          setWallpapers(data.wallpapers || []);
        }
      } catch {
        // ignore
      }
      setLoading(false);
    };
    fetchLiked();
  }, [user]);

  if (authLoading || !user) {
    return (
      <AppLayout showFooter={false}>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-8 h-8 border-2 border-line-strong border-t-transparent rounded-full" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-card bg-gradient-to-br from-danger/25 to-accent-dim/15 flex items-center justify-center">
            <Heart size={24} className="text-danger" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-fg">Favorites</h1>
            <p className="text-sm text-fg-muted">Wallpapers you&apos;ve liked</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/3] rounded-panel" />
            ))}
          </div>
        ) : wallpapers.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-panel bg-raised flex items-center justify-center mx-auto mb-6">
              <Heart size={36} className="text-fg-faint" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-fg mb-2">No favorites yet</h2>
            <p className="text-fg-muted mb-8 max-w-md mx-auto">
              Like wallpapers to save them here!
            </p>
            <Link
              href="/explore"
              className="btn-primary px-6 py-3 rounded-full text-white font-medium inline-flex items-center gap-2"
            >
              <Compass size={18} /> Explore Wallpapers
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {wallpapers.map((wp) => (
              <Link
                key={wp.id}
                href={`/wallpaper/${wp.slug}`}
                className="group relative rounded-panel overflow-hidden bg-raised border border-line aspect-[4/3]"
              >
                <Image
                  src={wp.thumbnailUrl || wp.imageUrl}
                  alt={wp.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform">
                  <p className="text-sm font-medium text-white truncate">
                    {wp.title}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-white/70 mt-1">
                    <span>❤ {wp.likes}</span>
                    <span>👁 {wp.views}</span>
                  </div>
                </div>
                {wp.isAiGenerated && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-accent/20 text-accent text-[9px] font-medium">
                    AI
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
