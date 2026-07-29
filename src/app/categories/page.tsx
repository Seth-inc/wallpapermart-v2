"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Grid3X3 } from "lucide-react";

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
      <div className="pt-24 pb-8 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-3 mb-2">
          <Grid3X3 size={24} className="text-neon-blue" />
          <h1 className="text-3xl font-bold text-white">Categories</h1>
        </div>
        <p className="text-slate-400 mb-8">Browse wallpapers by category</p>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="bg-dark-800 rounded-xl animate-pulse h-40" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/search?q=${cat.slug}`}
                className="group glass rounded-2xl p-6 text-center card-hover relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-neon-blue/5 to-neon-purple/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="text-4xl mb-4">{cat.icon || "🖼️"}</div>
                  <h3 className="text-base font-semibold text-white mb-1 group-hover:text-neon-blue transition">{cat.name}</h3>
                  <p className="text-xs text-slate-500 mb-3">{cat.description}</p>
                  <span className="inline-flex px-3 py-1 rounded-full bg-white/5 text-[10px] text-slate-400 font-medium">
                    {cat.wallpaperCount} wallpapers
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
