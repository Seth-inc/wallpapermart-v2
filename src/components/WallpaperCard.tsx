"use client";

import Link from "next/link";
import { Eye, Heart, Sparkles, ArrowUpRight } from "lucide-react";
import ResponsiveWallpaperImage from "@/components/ResponsiveWallpaperImage";
import { Badge } from "@/components/ui/Badge";
import { formatNumber } from "@/lib/utils";

interface WallpaperCardProps {
  wallpaper: {
    id: number;
    title: string;
    slug: string;
    imageUrl: string;
    thumbnailUrl: string | null;
    previewUrl?: string | null;
    originalWidth: number;
    originalHeight: number;
    category: string | null;
    views: number;
    downloads: number;
    likes: number;
    isAiGenerated: boolean;
    creatorName: string | null;
  };
  priority?: boolean;
}

export default function WallpaperCard({ wallpaper, priority }: WallpaperCardProps) {
  const aspectRatio = wallpaper.originalHeight / wallpaper.originalWidth;
  const displayHeight = Math.max(180, Math.min(400, 300 * aspectRatio));

  return (
    <Link href={`/wallpaper/${wallpaper.slug}`} className="masonry-item block group">
      <article className="overflow-hidden rounded-card border border-line bg-surface card-hover group-hover:border-line-strong">
        <div style={{ height: `${displayHeight}px` }} className="relative w-full overflow-hidden">
          <ResponsiveWallpaperImage
            wallpaper={wallpaper}
            variant="card"
            priority={priority}
            className="object-cover transition-all duration-700 ease-out group-hover:scale-[1.04]"
          />

          {/* Quiet bottom scrim on hover */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* AI badge */}
          {wallpaper.isAiGenerated && (
            <div className="absolute left-3.5 top-3.5">
              <Badge variant="default">
                <Sparkles size={11} />
                AI
              </Badge>
            </div>
          )}

          {/* Category badge — hover reveal */}
          {wallpaper.category && (
            <div className="absolute right-3.5 top-3.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <Badge variant="outline" className="font-mono font-medium">
                {wallpaper.category}
              </Badge>
            </div>
          )}

          {/* Resolution badge — hover reveal */}
          <div className="absolute bottom-3.5 right-3.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <Badge variant="outline" className="font-mono font-medium">
              {wallpaper.originalWidth}×{wallpaper.originalHeight}
            </Badge>
          </div>

          {/* Open indicator */}
          <div className="absolute bottom-3.5 left-3.5 flex h-9 w-9 scale-75 items-center justify-center rounded-full bg-white text-[#0a0a0b] opacity-0 shadow-lg shadow-black/40 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
            <ArrowUpRight size={16} strokeWidth={2.25} />
          </div>
        </div>

        {/* Caption bar — always visible */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-medium leading-snug text-fg">{wallpaper.title}</h3>
            <p className="spec mt-1 truncate">
              {wallpaper.creatorName ? `by ${wallpaper.creatorName}` : (wallpaper.category ?? "Wallpaper")}
            </p>
          </div>
          <div className="spec flex shrink-0 items-center gap-3">
            <span className="flex items-center gap-1">
              <Eye size={11} strokeWidth={1.75} />
              {formatNumber(wallpaper.views)}
            </span>
            <span className="flex items-center gap-1">
              <Heart size={11} strokeWidth={1.75} />
              {formatNumber(wallpaper.likes)}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
