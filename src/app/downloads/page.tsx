"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { Download, ChevronLeft, ChevronRight, Calendar } from "lucide-react";

interface HistoryItem {
  id: number;
  wallpaperId: number;
  downloadedAt: string;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  imageUrl: string;
}

interface HistoryPage {
  downloads: HistoryItem[];
  total: number;
  page: number;
  totalPages: number;
}

export default function DownloadsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch(`/api/downloads/history?page=${page}&limit=24`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setHistory(data.downloads || []);
        setTotal(data.total || 0);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
        setFetching(false);
      })
      .catch(() => {
        if (!cancelled) setFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, page]);

  if (loading || !user) {
    return <AppLayout showFooter={false}><div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-2 border-line-strong border-t-transparent rounded-full" /></div></AppLayout>;
  }

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-card bg-surface border border-line flex items-center justify-center">
            <Download size={24} className="text-accent" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-fg">Downloads</h1>
            <p className="text-sm text-fg-muted">{total} wallpaper{total === 1 ? "" : "s"} downloaded</p>
          </div>
        </div>

        {fetching ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-panel" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-panel bg-raised flex items-center justify-center mx-auto mb-6">
              <Download size={36} className="text-fg-faint" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-fg mb-2">No downloads yet</h2>
            <p className="text-fg-muted mb-8 max-w-md mx-auto">Wallpapers you download will show up here.</p>
            <Link href="/explore" className="btn-primary px-6 py-3 rounded-full text-white font-medium inline-flex items-center gap-2">
              Explore Wallpapers
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {history.map((item) => (
                <Link
                  key={item.id}
                  href={`/wallpaper/${item.slug}`}
                  className="flex items-center gap-4 p-3 rounded-panel bg-surface border border-line hover:border-line-strong hover:bg-raised transition group"
                >
                  <div className="relative w-16 h-16 shrink-0 rounded-card overflow-hidden bg-raised">
                    <Image
                      src={item.thumbnailUrl || item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-fg truncate group-hover:text-fg/70 transition">
                      {item.title}
                    </p>
                    <p className="text-xs text-fg-muted flex items-center gap-1 mt-0.5">
                      <Calendar size={12} />
                      {new Date(item.downloadedAt).toLocaleDateString()} •{" "}
                      {new Date(item.downloadedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="p-2 rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay disabled:opacity-30 transition"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm text-fg-muted">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="p-2 rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay disabled:opacity-30 transition"
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
