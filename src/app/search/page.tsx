"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WallpaperGrid from "@/components/WallpaperGrid";
import WallpaperGridSkeleton from "@/components/WallpaperGridSkeleton";
import PageHeader from "@/components/PageHeader";
import { FilterPanel, EMPTY_FILTERS, type FilterState } from "@/components/FilterPanel";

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
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);

  const doSearch = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ q: query });
      if (filters.orientation) params.set("orientation", filters.orientation);
      if (filters.aspect) params.set("aspect", filters.aspect);
      if (filters.resolution) params.set("minWidth", filters.resolution);
      if (filters.color) params.set("color", filters.color);
      if (filters.creator) params.set("creator", filters.creator);
      if (filters.aiOnly) params.set("ai", "true");
      const res = await fetch(`/api/search?${params}`);
      const data = await res.json();
      setWallpapers(data.wallpapers || []);
      setTotal(data.total || 0);
    } catch {
      setWallpapers([]);
    }
    setLoading(false);
  }, [query, filters]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    doSearch();
  }, [doSearch]);

  return (
    <div className="pt-14 pb-8 max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader
        eyebrow="Search"
        title={query ? <span className="text-fg">“{query}”</span> : "Search wallpapers"}
        description={query ? `${total} wallpaper${total !== 1 ? "s" : ""} found` : undefined}
        actions={
          <FilterPanel
            filters={filters}
            onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
            showCreator
          />
        }
      />

      <div className="mt-10">
        {loading ? (
          <WallpaperGridSkeleton count={8} />
        ) : (
          <WallpaperGrid wallpapers={wallpapers} />
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Suspense
        fallback={
          <div className="pt-14 max-w-7xl mx-auto px-4">
            <div className="animate-pulse bg-white/5 rounded-full h-4 w-40 mb-4" />
            <div className="animate-pulse bg-white/5 rounded-panel h-12 w-96 max-w-full" />
          </div>
        }
      >
        <SearchContent />
      </Suspense>
      <Footer />
    </div>
  );
}
