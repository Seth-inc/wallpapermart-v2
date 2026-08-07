"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";

interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  wallpaperCount: number;
  description: string | null;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => {
        setCategories(data.categories || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="pt-14 pb-8 max-w-7xl mx-auto px-4 sm:px-6">
        <PageHeader
          eyebrow="Browse"
          title="Categories"
          description="Find a mood, a style, a world — start with a theme."
        />

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-10">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="rounded-panel h-36" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-10">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/search?q=${cat.slug}`}
                className="group flex flex-col items-center justify-center text-center rounded-panel bg-surface border border-line p-7 card-hover hover:border-line-strong"
              >
                <div className="text-3xl mb-4 group-hover:scale-110 transition-transform duration-300">
                  {cat.icon || "🖼️"}
                </div>
                <p className="text-sm font-medium text-fg">{cat.name}</p>
                {cat.description && (
                  <p className="text-[11px] text-fg-muted mt-1 line-clamp-1">{cat.description}</p>
                )}
                <p className="spec mt-1.5 text-fg-faint">{cat.wallpaperCount} wallpapers</p>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
