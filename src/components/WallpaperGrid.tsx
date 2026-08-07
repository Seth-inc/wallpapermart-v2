"use client";

import { Search } from "lucide-react";
import WallpaperCard from "./WallpaperCard";
import { EmptyState } from "@/components/ui/EmptyState";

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
      <EmptyState
        icon={<Search size={24} />}
        title="No wallpapers found"
        description="Try a different search or category."
      />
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
