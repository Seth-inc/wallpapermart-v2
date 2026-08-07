"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { Bell, Heart, Download, UserPlus, Award, Check, Trash2, Settings, Sparkles } from "lucide-react";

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
  const icons = { like: <Heart size={18} className="text-danger" />, download: <Download size={18} className="text-success" />, follow: <UserPlus size={18} className="text-accent" />, featured: <Award size={18} className="text-accent-dim" />, system: <Sparkles size={18} className="text-fg-muted" /> };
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

  if (authLoading || !user) return <AppLayout showFooter={false}><div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-2 border-line-strong border-t-transparent rounded-full" /></div></AppLayout>;

  const filtered = filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-card bg-surface border border-line flex items-center justify-center"><Bell size={24} className="text-accent" /></div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-fg">Notifications</h1>
              <p className="text-sm text-fg-muted">{unreadCount > 0 ? `${unreadCount} unread` : "All caught up!"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && <button onClick={markAllRead} className="flex items-center gap-2 px-4 py-2 rounded-full bg-raised text-sm text-fg-muted hover:text-fg hover:bg-overlay transition"><Check size={14} /> Mark all read</button>}
            <Link href="/settings" className="p-2 rounded-full bg-raised text-fg-muted hover:text-fg hover:bg-overlay transition"><Settings size={18} /></Link>
          </div>
        </div>

        <div className="flex gap-2 mb-6">
          {(["all", "unread"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-full text-sm font-medium transition flex items-center gap-2 ${filter === f ? "bg-fg text-[#0a0a0b]" : "text-fg-muted hover:text-fg"}`}>
              {f === "all" ? "All" : "Unread"}
              {f === "unread" && unreadCount > 0 && <span className="px-1.5 py-0.5 rounded-full bg-danger text-[10px] text-white">{unreadCount}</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-panel bg-raised animate-pulse">
                <div className="w-10 h-10 rounded-card bg-overlay" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-overlay rounded-full w-1/3" />
                  <div className="h-3 bg-overlay rounded-full w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-panel bg-raised flex items-center justify-center mx-auto mb-4"><Bell size={28} className="text-fg-faint" /></div>
            <h3 className="text-lg font-semibold text-fg mb-2">{filter === "unread" ? "You're all caught up!" : "No notifications"}</h3>
            {filter === "all" && (
              <p className="text-sm text-fg-muted max-w-md mx-auto">You&apos;ll be notified here when someone likes your wallpapers or when one of your uploads is featured.</p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((n) => (
              <div key={n.id} className={`group relative flex items-start gap-4 p-4 rounded-panel transition ${n.read ? "bg-surface hover:bg-raised" : "bg-raised border border-line-strong"}`}>
                {!n.read && <div className="absolute top-5 left-2 w-2 h-2 rounded-full bg-accent" />}
                <div className={`shrink-0 w-10 h-10 rounded-card flex items-center justify-center ${n.read ? "bg-raised" : "bg-overlay"}`}><NotificationIcon type={n.type} /></div>
                <div className="flex-1 min-w-0">
                  {n.link ? (
                    <Link href={n.link} onClick={() => { if (!n.read) markAsRead(n.id); }} className="block">
                      <h4 className="text-sm font-medium text-fg mb-0.5 hover:text-fg/70 transition">{n.title}</h4>
                      <p className="text-sm text-fg-secondary">{n.message}</p>
                    </Link>
                  ) : (
                    <><h4 className="text-sm font-medium text-fg mb-0.5">{n.title}</h4><p className="text-sm text-fg-secondary">{n.message}</p></>
                  )}
                  <p className="text-xs text-fg-faint mt-1">{formatTime(n.createdAt)}</p>
                </div>
                <div className="shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  {!n.read && <button onClick={() => markAsRead(n.id)} aria-label="Mark as read" className="p-2 rounded-lg hover:bg-raised text-fg-muted hover:text-success transition"><Check size={14} /></button>}
                  <button onClick={() => deleteN(n.id)} aria-label="Delete notification" className="p-2 rounded-lg hover:bg-raised text-fg-muted hover:text-danger transition"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
