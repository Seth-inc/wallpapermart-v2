"use client";

import { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import WallpaperGrid from "@/components/WallpaperGrid";
import { FilterPanel, EMPTY_FILTERS, type FilterState } from "@/components/FilterPanel";
import { Filter, SlidersHorizontal, Loader2, Compass, ChevronLeft, ChevronRight } from "lucide-react";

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
      {/* Hero banner */}
      <div className="bg-gradient-to-b from-neon-blue/5 to-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center">
              <Compass size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Explore Wallpapers</h1>
              <p className="text-slate-400 text-sm mt-0.5">{total.toLocaleString()} high-quality wallpapers</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        {/* Filters */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-8 sticky top-16 z-30 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 bg-dark-950/80 backdrop-blur-xl border-b border-white/5">
          {/* Categories */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 w-full lg:w-auto scrollbar-hide">
            <Filter size={16} className="text-slate-500 shrink-0" />
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => { setCategory(cat.value); setPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all flex items-center gap-2 ${
                  category === cat.value
                    ? "bg-gradient-to-r from-neon-blue to-neon-purple text-white shadow-lg shadow-neon-blue/20"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white border border-white/5"
                }`}
              >
                <span>{cat.icon}</span>
                {cat.value}
              </button>
            ))}
          </div>

          {/* Sort + Filters */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={14} className="text-slate-500" />
              <select
                value={sort}
                onChange={(e) => { setSort(e.target.value); setPage(1); }}
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/30 cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-dark-900">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <FilterPanel filters={filters} onChange={updateFilters} />
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 size={40} className="text-neon-blue animate-spin mb-4" />
            <p className="text-slate-500">Loading wallpapers...</p>
          </div>
        ) : (
          <WallpaperGrid wallpapers={wallpapers} />
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-16">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-10 h-10 rounded-xl text-sm font-medium transition ${
                      page === pageNum
                        ? "bg-gradient-to-r from-neon-blue to-neon-purple text-white"
                        : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
