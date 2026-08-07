"use client";

import { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import WallpaperGrid from "@/components/WallpaperGrid";
import WallpaperGridSkeleton from "@/components/WallpaperGridSkeleton";
import PageHeader from "@/components/PageHeader";
import { FilterPanel, EMPTY_FILTERS, type FilterState } from "@/components/FilterPanel";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";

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

const SORT_OPTIONS = [
  { value: "latest", label: "Latest" },
  { value: "popular", label: "Most Downloaded" },
  { value: "trending", label: "Trending" },
  { value: "liked", label: "Most Liked" },
];

const CATEGORIES = [
  { value: "All", icon: "🎯" },
  { value: "Abstract", icon: "🎨" },
  { value: "Nature", icon: "🌿" },
  { value: "Cities", icon: "🏙️" },
  { value: "Space", icon: "🚀" },
  { value: "Dark", icon: "🌑" },
  { value: "Minimalist", icon: "◽" },
  { value: "Anime", icon: "⛩️" },
  { value: "Gaming", icon: "🎮" },
  { value: "Cars", icon: "🏎️" },
  { value: "Cyberpunk", icon: "🤖" },
  { value: "AMOLED", icon: "⬛" },
];

export default function ExplorePage() {
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("latest");
  const [category, setCategory] = useState("All");
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const updateFilters = (patch: Partial<FilterState>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  useEffect(() => {
    const fetchWallpapers = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ sort, page: page.toString(), limit: "24" });
        if (category !== "All") params.set("category", category);
        if (filters.orientation) params.set("orientation", filters.orientation);
        if (filters.aspect) params.set("aspect", filters.aspect);
        if (filters.resolution) params.set("minWidth", filters.resolution);
        if (filters.color) params.set("color", filters.color);
        if (filters.aiOnly) params.set("ai", "true");

        const res = await fetch(`/api/wallpapers?${params}`);
        const data = await res.json();
        setWallpapers(data.wallpapers || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      } catch {
        setWallpapers([]);
      }
      setLoading(false);
    };
    fetchWallpapers();
  }, [sort, category, page, filters]);

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-8">
        <PageHeader
          eyebrow="Discover"
          title="Explore wallpapers"
          description={`${total.toLocaleString()} high-quality wallpapers — every resolution, every mood.`}
        />
      </div>

      {/* Sticky filter bar */}
      <div className="sticky top-20 z-30 bg-bg/85 backdrop-blur-xl border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 py-4">
            {/* Categories — segmented pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 w-full lg:w-auto scrollbar-hide">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => { setCategory(cat.value); setPage(1); }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                    category === cat.value
                      ? "bg-fg text-[#0a0a0b]"
                      : "bg-white/5 text-fg-muted hover:text-fg hover:bg-white/10 border border-line"
                  }`}
                >
                  <span className="text-[11px] leading-none">{cat.icon}</span>
                  {cat.value}
                </button>
              ))}
            </div>

            {/* Sort + Filters */}
            <div className="flex items-center gap-3 shrink-0">
              <Select
                value={sort}
                onChange={(e) => { setSort(e.target.value); setPage(1); }}
                className="w-[180px]"
                aria-label="Sort wallpapers"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-surface">
                    {opt.label}
                  </option>
                ))}
              </Select>
              <FilterPanel filters={filters} onChange={updateFilters} />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12">
        {/* Grid */}
        {loading ? (
          <WallpaperGridSkeleton count={12} />
        ) : (
          <WallpaperGrid wallpapers={wallpapers} />
        )}

        {/* Pagination */}
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} className="mt-16" />
      </div>
    </AppLayout>
  );
}
