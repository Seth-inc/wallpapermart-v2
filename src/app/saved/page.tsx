"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { Bookmark, Plus, Compass } from "lucide-react";

export default function SavedPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading || !user) return <AppLayout showFooter={false}><div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-2 border-neon-blue border-t-transparent rounded-full" /></div></AppLayout>;

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center"><Bookmark size={24} className="text-white" /></div>
            <div><h1 className="text-2xl font-bold text-white">Saved Collections</h1><p className="text-sm text-slate-500">Organize your favorite wallpapers</p></div>
          </div>
          <button className="btn-primary px-4 py-2 rounded-xl text-white text-sm font-medium flex items-center gap-2"><Plus size={16} /> New Collection</button>
        </div>
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-2xl bg-dark-800 flex items-center justify-center mx-auto mb-6"><Bookmark size={36} className="text-slate-600" /></div>
          <h2 className="text-xl font-bold text-white mb-2">No collections yet</h2>
          <p className="text-slate-500 mb-8 max-w-md mx-auto">Create collections to organize wallpapers!</p>
          <div className="flex items-center justify-center gap-3">
            <button className="btn-primary px-6 py-3 rounded-xl text-white font-medium inline-flex items-center gap-2"><Plus size={18} /> Create Collection</button>
            <Link href="/explore" className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-medium inline-flex items-center gap-2 hover:bg-white/10 transition"><Compass size={18} /> Explore</Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
