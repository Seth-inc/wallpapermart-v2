"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";

interface Collection {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  coverImage: string | null;
  wallpaperCount: number;
}

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/collections")
      .then((r) => r.json())
      .then((data) => {
        setCollections(data.collections || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="pt-14 pb-8 max-w-7xl mx-auto px-4 sm:px-6">
        <PageHeader
          eyebrow="Curated"
          title="Collections"
          description="Wallpapers grouped into stories and themes."
        />

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="rounded-hero h-64" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
            {collections.map((col) => (
              <Link
                key={col.id}
                href={`/collections/${col.slug}`}
                className="group relative h-64 rounded-hero overflow-hidden border border-line card-hover"
              >
                {col.coverImage ? (
                  <Image
                    src={col.coverImage}
                    alt={col.name}
                    fill
                    className="object-cover transition-transform duration-[900ms] group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-raised to-overlay" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3 className="text-xl font-semibold tracking-tight text-fg mb-1 group-hover:text-fg/90 transition-colors">
                    {col.name}
                  </h3>
                  {col.description && (
                    <p className="text-sm text-fg-secondary line-clamp-1">{col.description}</p>
                  )}
                  <p className="spec mt-2 text-fg-muted">{col.wallpaperCount} wallpapers</p>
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
