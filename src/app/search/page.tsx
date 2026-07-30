"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WallpaperGrid from "@/components/WallpaperGrid";
import { Search } from "lucide-react";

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

function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);

  const doSearch = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setWallpapers(data.wallpapers || []);
      setTotal(data.total || 0);
    } catch {
      setWallpapers([]);
    }
    setLoading(false);
  }, [query]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    doSearch();
  }, [doSearch]);

  return (
    <div className="pt-24 pb-8 max-w-7xl mx-auto px-4 sm:px-6">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Search size={24} className="text-neon-blue" />
          <h1 className="text-3xl font-bold text-white">
            {query ? `"${query}"` : "Search Wallpapers"}
          </h1>
        </div>
        {query && (
          <p className="text-slate-400">{total} wallpaper{total !== 1 ? "s" : ""} found</p>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-dark-800 rounded-xl animate-pulse" style={{ height: `${200 + ((i * 37) % 150)}px` }} />
          ))}
        </div>
      ) : (
        <WallpaperGrid wallpapers={wallpapers} />
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Suspense fallback={
        <div className="pt-24 max-w-7xl mx-auto px-4">
          <div className="animate-pulse bg-dark-800 rounded-xl h-8 w-48 mb-4" />
        </div>
      }>
        <SearchContent />
      </Suspense>
      <Footer />
    </div>
  );
}
