"use client";

import WallpaperCard from "./WallpaperCard";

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

export default function WallpaperGrid({ wallpapers }: { wallpapers: Wallpaper[] }) {
  if (wallpapers.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-400 text-lg">No wallpapers found</p>
        <p className="text-slate-500 text-sm mt-2">Try a different search or category</p>
      </div>
    );
  }

  return (
    <div className="masonry-grid">
      {wallpapers.map((wallpaper, i) => (
        <WallpaperCard key={wallpaper.id} wallpaper={wallpaper} priority={i < 4} />
      ))}
    </div>
  );
}
