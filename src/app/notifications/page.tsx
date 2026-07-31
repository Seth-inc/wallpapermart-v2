"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { Bell, Heart, Download, UserPlus, Award, Check, Trash2, Settings, Sparkles, Loader2 } from "lucide-react";

interface Notification {
  id: number;
  type: "like" | "download" | "follow" | "featured" | "system";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string | null;
}

const NotificationIcon = ({ type }: { type: Notification["type"] }) => {
  const icons = { like: <Heart size={18} className="text-red-400" />, download: <Download size={18} className="text-green-400" />, follow: <UserPlus size={18} className="text-blue-400" />, featured: <Award size={18} className="text-purple-400" />, system: <Sparkles size={18} className="text-neon-blue" /> };
  return icons[type] || icons.system;
};

export default function NotificationsPage() {
  const { user, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const router = useRouter();

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // ignore
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) { router.push("/login"); return; }
    if (!user) return;
    let cancelled = false;
    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [user, authLoading, router]);

  const markAsRead = async (id: number) => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    } catch {
      // Rollback on failure
      fetchNotifications();
    }
  };

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    try {
      await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
    } catch {
      fetchNotifications();
    }
  };

  const deleteN = async (id: number) => {
    const target = notifications.find((n) => n.id === id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (target && !target.read) setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await fetch("/api/notifications", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    } catch {
      fetchNotifications();
    }
  };

  const formatTime = (d: string) => {
    const diff = new Date().getTime() - new Date(d).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  if (authLoading || !user) return <AppLayout showFooter={false}><div className="flex items-center justify-center py-20"><Loader2 size={32} className="animate-spin text-neon-blue" /></div></AppLayout>;

  const filtered = filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center"><Bell size={24} className="text-white" /></div>
            <div>
              <h1 className="text-2xl font-bold text-white">Notifications</h1>
              <p className="text-sm text-slate-500">{unreadCount > 0 ? `${unreadCount} unread` : "All caught up!"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && <button onClick={markAllRead} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 text-sm text-slate-400 hover:text-white hover:bg-white/10 transition"><Check size={14} /> Mark all read</button>}
            <Link href="/settings" className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition"><Settings size={18} /></Link>
          </div>
        </div>

        <div className="flex gap-2 mb-6">
          {(["all", "unread"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${filter === f ? "bg-white/10 text-white" : "text-slate-500 hover:text-white"}`}>
              {f === "all" ? "All" : "Unread"}
              {f === "unread" && unreadCount > 0 && <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-[10px] text-white">{unreadCount}</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-dark-800 animate-pulse">
                <div className="w-10 h-10 rounded-xl bg-dark-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-dark-700 rounded w-1/3" />
                  <div className="h-3 bg-dark-700 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-dark-800 flex items-center justify-center mx-auto mb-4"><Bell size={28} className="text-slate-600" /></div>
            <h3 className="text-lg font-semibold text-white mb-2">{filter === "unread" ? "You're all caught up!" : "No notifications"}</h3>
            {filter === "all" && (
              <p className="text-sm text-slate-500 max-w-md mx-auto">You&apos;ll be notified here when someone likes your wallpapers or when one of your uploads is featured.</p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((n) => (
              <div key={n.id} className={`group relative flex items-start gap-4 p-4 rounded-2xl transition ${n.read ? "bg-white/3 hover:bg-white/5" : "bg-neon-blue/5 hover:bg-neon-blue/10 border border-neon-blue/10"}`}>
                {!n.read && <div className="absolute top-5 left-2 w-2 h-2 rounded-full bg-neon-blue" />}
                <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${n.read ? "bg-white/5" : "bg-white/10"}`}><NotificationIcon type={n.type} /></div>
                <div className="flex-1 min-w-0">
                  {n.link ? (
                    <Link href={n.link} onClick={() => { if (!n.read) markAsRead(n.id); }} className="block">
                      <h4 className="text-sm font-medium text-white mb-0.5 hover:text-neon-blue transition">{n.title}</h4>
                      <p className="text-sm text-slate-400">{n.message}</p>
                    </Link>
                  ) : (
                    <><h4 className="text-sm font-medium text-white mb-0.5">{n.title}</h4><p className="text-sm text-slate-400">{n.message}</p></>
                  )}
                  <p className="text-xs text-slate-600 mt-1">{formatTime(n.createdAt)}</p>
                </div>
                <div className="shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  {!n.read && <button onClick={() => markAsRead(n.id)} aria-label="Mark as read" className="p-2 rounded-lg hover:bg-white/10 text-slate-500 hover:text-green-400 transition"><Check size={14} /></button>}
                  <button onClick={() => deleteN(n.id)} aria-label="Delete notification" className="p-2 rounded-lg hover:bg-white/10 text-slate-500 hover:text-red-400 transition"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
