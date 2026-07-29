"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { Heart, Compass } from "lucide-react";

export default function FavoritesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading || !user) return <AppLayout showFooter={false}><div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-2 border-neon-blue border-t-transparent rounded-full" /></div></AppLayout>;

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center"><Heart size={24} className="text-white" /></div>
          <div><h1 className="text-2xl font-bold text-white">Favorites</h1><p className="text-sm text-slate-500">Wallpapers you&apos;ve liked</p></div>
        </div>
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-2xl bg-dark-800 flex items-center justify-center mx-auto mb-6"><Heart size={36} className="text-slate-600" /></div>
          <h2 className="text-xl font-bold text-white mb-2">No favorites yet</h2>
          <p className="text-slate-500 mb-8 max-w-md mx-auto">Like wallpapers to save them here!</p>
          <Link href="/explore" className="btn-primary px-6 py-3 rounded-xl text-white font-medium inline-flex items-center gap-2"><Compass size={18} /> Explore Wallpapers</Link>
        </div>
      </div>
    </AppLayout>
  );
}
