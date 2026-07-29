"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, Download, Heart, Sparkles, ArrowUpRight } from "lucide-react";

interface WallpaperCardProps {
  wallpaper: {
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
  };
  priority?: boolean;
}

function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

export default function WallpaperCard({ wallpaper, priority }: WallpaperCardProps) {
  const aspectRatio = wallpaper.originalHeight / wallpaper.originalWidth;
  const displayHeight = Math.max(180, Math.min(380, 280 * aspectRatio));

  return (
    <Link href={`/wallpaper/${wallpaper.slug}`} className="masonry-item block group">
      <div className="relative rounded-2xl overflow-hidden card-hover bg-dark-800 border border-white/5 hover:border-white/10">
        <div style={{ height: `${displayHeight}px` }} className="relative w-full overflow-hidden">
          <Image
            src={wallpaper.thumbnailUrl || wallpaper.imageUrl}
            alt={wallpaper.title}
            fill
            className="object-cover transition-all duration-700 group-hover:scale-110 group-hover:brightness-90"
            sizes="(max-width: 480px) 100vw, (max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
            priority={priority}
          />

          {/* Top gradient */}
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {/* Bottom gradient */}
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* AI Badge */}
          {wallpaper.isAiGenerated && (
            <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-neon-purple/90 to-neon-pink/90 backdrop-blur-sm text-[10px] font-semibold text-white shadow-lg">
              <Sparkles size={10} />
              AI
            </div>
          )}

          {/* Category badge */}
          {wallpaper.category && (
            <div className="absolute top-3 right-3 px-2.5 py-1.5 rounded-lg bg-black/40 backdrop-blur-sm text-[10px] font-medium text-white/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              {wallpaper.category}
            </div>
          )}

          {/* Quick view indicator */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 scale-50 group-hover:scale-100 transition-all duration-300">
            <ArrowUpRight size={20} className="text-white" />
          </div>

          {/* Info overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
            <h3 className="text-sm font-semibold text-white mb-1.5 line-clamp-2 leading-snug">{wallpaper.title}</h3>
            {wallpaper.creatorName && (
              <p className="text-[11px] text-slate-300/80 mb-2.5">by {wallpaper.creatorName}</p>
            )}
            <div className="flex items-center gap-4 text-[11px] text-slate-300/70">
              <span className="flex items-center gap-1">
                <Eye size={12} />
                {formatNumber(wallpaper.views)}
              </span>
              <span className="flex items-center gap-1">
                <Download size={12} />
                {formatNumber(wallpaper.downloads)}
              </span>
              <span className="flex items-center gap-1">
                <Heart size={12} />
                {formatNumber(wallpaper.likes)}
              </span>
            </div>
          </div>

          {/* Resolution badge */}
          <div className="absolute bottom-3 right-3 px-2 py-1 rounded bg-black/40 backdrop-blur-sm text-[9px] font-medium text-white/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {wallpaper.originalWidth}×{wallpaper.originalHeight}
          </div>
        </div>
      </div>
    </Link>
  );
}
