"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useToast } from "@/components/Toast";
import { ScheduleTab } from "./ScheduleTab";
import {
  Shield,
  LayoutDashboard,
  ImageIcon,
  Users,
  Download,
  Eye,
  Heart,
  Sparkles,
  Clock,
  Check,
  X,
  Star,
  Trash2,
  Search,
  TrendingUp,
  BarChart3,
  Activity,
  Loader2,
  Pencil,
  ChevronLeft,
  ChevronRight,
  Upload,
} from "lucide-react";

interface StatsData {
  totalWallpapers: number;
  pendingWallpapers: number;
  approvedWallpapers: number;
  totalUsers: number;
  totalDownloads: number;
  totalViews: number;
  totalLikes: number;
  aiWallpapers: number;
  recentSearches: Array<{ id: number; query: string; createdAt: string }>;
}

interface WallpaperData {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  imageUrl: string;
  thumbnailUrl: string | null;
  status: string;
  source: string;
  category: string | null;
  tags: string[];
  colors: string[];
  views: number;
  downloads: number;
  likes: number;
  isAiGenerated: boolean;
  isFeatured: boolean;
  aiPrompt: string | null;
  aiModel: string | null;
  creatorName: string | null;
  nsfwScore: number | null;
  qualityScore: number | null;
  createdAt: string;
}

interface UserData {
  id: number;
  email: string;
  username: string;
  displayName: string | null;
  isAdmin: boolean;
}

interface AdminUser {
  id: number;
  email: string;
  username: string;
  displayName: string | null;
  avatar: string | null;
  isAdmin: boolean;
  totalUploads: number;
  totalDownloads: number;
  createdAt: string;
}

interface ProviderHealth {
  name: string;
  configured: boolean;
  models: string[];
  healthy: boolean;
  detail?: string;
  checkedAt: string;
}

interface AvailableModel {
  model: string;
  provider: string;
  available: boolean;
}

interface AiUsage {
  days: number;
  total: number;
  byStatus: Record<string, number>;
  byProvider: { provider: string; success: number; error: number; fallback: number }[];
  byModel: { model: string; count: number }[];
  recent: Array<{
    id: number;
    provider: string;
    model: string;
    status: string;
    category: string | null;
    durationMs: number | null;
    error: string | null;
    createdAt: string;
  }>;
}

function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

export default function AdminPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [wallpapers, setWallpapers] = useState<WallpaperData[]>([]);
  const [activeTab, setActiveTab] = useState<"dashboard" | "wallpapers" | "pending" | "ai" | "searches" | "users" | "schedule">("dashboard");
  const [genCategory, setGenCategory] = useState("Abstract");
  const [genModel, setGenModel] = useState("stable-diffusion-xl");
  const [genCount, setGenCount] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [genResults, setGenResults] = useState<Array<{success: boolean; title?: string; slug?: string; error?: string}>>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [rejectModal, setRejectModal] = useState<{
    open: boolean;
    ids: number[];
    action: "reject" | "delete";
  }>({ open: false, ids: [], action: "reject" });
  const [rejectReason, setRejectReason] = useState("");
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  const [aiModels, setAiModels] = useState<{ providers: ProviderHealth[]; models: AvailableModel[] } | null>(null);
  const [aiUsage, setAiUsage] = useState<AiUsage | null>(null);
  const [sortFilter, setSortFilter] = useState("newest");

  // Import tool (bulk content import — the initial content pipeline)
  const [importOpen, setImportOpen] = useState(false);
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [importCategory, setImportCategory] = useState("");
  const [importTags, setImportTags] = useState("");
  const [importApprove, setImportApprove] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResults, setImportResults] = useState<Array<{
    filename: string;
    status: "imported" | "duplicate" | "failed";
    slug?: string;
    error?: string;
  }>>([]);
  const [importError, setImportError] = useState("");

  // Batch metadata editor (batch tagging / categorization)
  const [batchEditOpen, setBatchEditOpen] = useState(false);
  const [batchEditForm, setBatchEditForm] = useState({
    category: "",
    tags: "",
    colors: "",
    aiModel: "",
    featured: "leave" as "leave" | "true" | "false",
  });
  const [batchSaving, setBatchSaving] = useState(false);
  const [batchError, setBatchError] = useState("");

  // Bumped after import / batch edits so the wallpaper list re-fetches.
  const [refreshKey, setRefreshKey] = useState(0);

  // Users tab
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userSearch, setUserSearch] = useState("");
  const [userAdminOnly, setUserAdminOnly] = useState(false);
  const [userSort, setUserSort] = useState("newest");
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(0);
  const [userTotal, setUserTotal] = useState(0);
  const [userActionLoading, setUserActionLoading] = useState<number | null>(null);
  const [confirmUserDelete, setConfirmUserDelete] = useState<AdminUser | null>(null);

  // Wallpaper metadata editor
  const [editModal, setEditModal] = useState<WallpaperData | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    category: "",
    tags: "",
    colors: "",
    aiPrompt: "",
    aiModel: "",
    isFeatured: false,
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!data.user || !data.user.isAdmin) {
          router.push("/login");
          return;
        }
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  useEffect(() => {
    if (!user?.isAdmin) return;
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((data) => setStats(data))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user?.isAdmin) return;
    const status = activeTab === "pending" ? "pending" : statusFilter;
    const params = new URLSearchParams({ status });
    if (searchQuery) params.set("search", searchQuery);
    if (sourceFilter !== "all") params.set("source", sourceFilter);
    if (sortFilter !== "newest") params.set("sort", sortFilter);
    fetch(`/api/admin/wallpapers?${params}`)
      .then((r) => r.json())
      .then((data) => setWallpapers(data.wallpapers || []))
      .catch(() => {});
  }, [user, activeTab, statusFilter, searchQuery, sourceFilter, sortFilter, refreshKey]);

  // Users tab — fetch on tab open and when filters change.
  useEffect(() => {
    if (!user?.isAdmin || activeTab !== "users") return;
    const params = new URLSearchParams({ page: String(userPage), limit: "20", sort: userSort });
    if (userSearch) params.set("search", userSearch);
    if (userAdminOnly) params.set("adminOnly", "true");
    let cancelled = false;
    fetch(`/api/admin/users?${params}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users || []);
        setUserTotal(data.total || 0);
        setUserTotalPages(data.totalPages || 0);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setUsersLoading(false);
      });
    return () => { cancelled = true; };
  }, [user, activeTab, userSearch, userAdminOnly, userSort, userPage]);

  // AI engine status + usage come from the server — provider API keys are
  // never exposed to the client.
  useEffect(() => {
    if (!user?.isAdmin) return;
    fetch("/api/admin/models")
      .then((r) => r.json())
      .then((data) => setAiModels(data))
      .catch(() => {});
    fetch("/api/admin/ai/usage?days=7")
      .then((r) => r.json())
      .then((data) => setAiUsage(data))
      .catch(() => {});
  }, [user]);

  const handleAction = async (id: number, action: string, value?: boolean) => {
    setActionLoading(id);
    try {
      if (action === "delete") {
        await fetch("/api/admin/wallpapers", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        });
        setWallpapers((prev) => prev.filter((w) => w.id !== id));
      } else if (action === "feature") {
        await fetch("/api/admin/wallpapers", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, isFeatured: value }),
        });
        setWallpapers((prev) => prev.map((w) => (w.id === id ? { ...w, isFeatured: !!value } : w)));
      } else {
        await fetch("/api/admin/wallpapers", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, status: action }),
        });
        setWallpapers((prev) => prev.map((w) => (w.id === id ? { ...w, status: action } : w)));
      }
    } catch {
      // ignore
    }
    setActionLoading(null);
  };

  // If the stored selection is not currently available (e.g. a provider key
  // was removed), fall back to the first available model. Derived during
  // render so no setState-in-effect is needed.
  const effectiveGenModel = aiModels
    ? aiModels.models.some((m) => m.available && m.model === genModel)
      ? genModel
      : (aiModels.models.find((m) => m.available)?.model ?? genModel)
    : genModel;

  const handleGenerate = async () => {
    setGenerating(true);
    setGenResults([]);
    try {
      const res = await fetch("/api/admin/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: genCount,
          category: genCategory,
          model: effectiveGenModel,
        }),
      });
      const data = await res.json();
      if (data.results) {
        setGenResults(data.results);
      } else {
        setGenResults([{ success: false, error: data.error || "Generation failed" }]);
      }
      // Refresh stats
      fetch("/api/admin/stats")
        .then((r) => r.json())
        .then((data) => setStats(data))
        .catch(() => {});
    } catch {
      setGenResults([{ success: false, error: "Network error — check console" }]);
    }
    setGenerating(false);
  };

  const openEditModal = (wp: WallpaperData) => {
    setEditModal(wp);
    setEditForm({
      title: wp.title,
      description: wp.description || "",
      category: wp.category || "",
      tags: (wp.tags || []).join(", "),
      colors: (wp.colors || []).join(", "),
      aiPrompt: wp.aiPrompt || "",
      aiModel: wp.aiModel || "",
      isFeatured: wp.isFeatured,
    });
    setEditError("");
  };

  const saveEdit = async () => {
    if (!editModal) return;
    setEditSaving(true);
    setEditError("");
    try {
      const tags = editForm.tags.split(",").map((t) => t.trim()).filter(Boolean);
      const colors = editForm.colors.split(",").map((c) => c.trim()).filter(Boolean);
      const res = await fetch("/api/admin/wallpapers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editModal.id,
          title: editForm.title,
          description: editForm.description,
          category: editForm.category,
          tags,
          colors,
          aiPrompt: editForm.aiPrompt,
          aiModel: editForm.aiModel,
          isFeatured: editForm.isFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Failed to save changes");
        return;
      }
      // Reflect the edits in the local list.
      setWallpapers((prev) => prev.map((w) =>
        w.id === editModal.id
          ? {
              ...w,
              title: editForm.title,
              description: editForm.description || null,
              category: editForm.category || null,
              tags,
              colors,
              aiPrompt: editForm.aiPrompt || null,
              aiModel: editForm.aiModel || null,
              isFeatured: editForm.isFeatured,
            }
          : w,
      ));
      setEditModal(null);
    } catch {
      setEditError("Network error — check console");
    }
    setEditSaving(false);
  };

  const handleImport = async () => {
    if (importFiles.length === 0) {
      setImportError("Select at least one file");
      return;
    }
    if (!importCategory.trim()) {
      setImportError("Category is required");
      return;
    }
    setImporting(true);
    setImportError("");
    setImportResults([]);
    try {
      const formData = new FormData();
      importFiles.forEach((f) => formData.append("files", f));
      formData.set("category", importCategory.trim());
      if (importTags.trim()) formData.set("tags", importTags.trim());
      if (importApprove) formData.set("approve", "true");
      const res = await fetch("/api/admin/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error || "Import failed");
        return;
      }
      setImportResults(data.results || []);
      toast("success", `Imported ${data.imported} wallpaper${data.imported === 1 ? "" : "s"}`);
      setRefreshKey((k) => k + 1);
      fetch("/api/admin/stats")
        .then((r) => r.json())
        .then((d) => setStats(d))
        .catch(() => {});
    } catch {
      setImportError("Network error — check console");
    }
    setImporting(false);
  };

  const saveBatchEdit = async () => {
    if (selectedIds.size === 0) return;
    setBatchSaving(true);
    setBatchError("");
    try {
      const metadata: Record<string, unknown> = {};
      if (batchEditForm.category.trim()) metadata.category = batchEditForm.category.trim();
      if (batchEditForm.tags.trim()) {
        metadata.tags = batchEditForm.tags.split(",").map((t) => t.trim()).filter(Boolean);
      }
      if (batchEditForm.colors.trim()) {
        metadata.colors = batchEditForm.colors.split(",").map((c) => c.trim()).filter(Boolean);
      }
      if (batchEditForm.aiModel.trim()) metadata.aiModel = batchEditForm.aiModel.trim();
      if (batchEditForm.featured !== "leave") metadata.isFeatured = batchEditForm.featured === "true";

      if (Object.keys(metadata).length === 0) {
        setBatchError("Fill in at least one field");
        return;
      }

      const res = await fetch("/api/admin/wallpapers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "metadata",
          ids: [...selectedIds],
          metadata,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBatchError(data.error || "Failed to update wallpapers");
        return;
      }
      toast("success", `Updated ${data.count} wallpaper${data.count === 1 ? "" : "s"}`);
      setBatchEditOpen(false);
      setSelectedIds(new Set());
      setBatchEditForm({ category: "", tags: "", colors: "", aiModel: "", featured: "leave" });
      setRefreshKey((k) => k + 1);
    } catch {
      setBatchError("Network error — check console");
    }
    setBatchSaving(false);
  };

  const handleUserAction = async (id: number, action: "admin" | "delete") => {
    setUserActionLoading(id);
    try {
      if (action === "admin") {
        const target = users.find((u) => u.id === id);
        if (!target) return;
        const res = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, isAdmin: !target.isAdmin }),
        });
        if (res.ok) {
          setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, isAdmin: !u.isAdmin } : u)));
        }
      } else {
        const res = await fetch("/api/admin/users", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        });
        if (res.ok) {
          setUsers((prev) => prev.filter((u) => u.id !== id));
          setConfirmUserDelete(null);
        }
      }
    } catch {}
    setUserActionLoading(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-neon-blue border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user?.isAdmin) return null;

  const tabs = [
    { key: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} /> },
    { key: "wallpapers", label: "Wallpapers", icon: <ImageIcon size={16} /> },
    { key: "pending", label: "Pending", icon: <Clock size={16} />, count: stats?.pendingWallpapers },
    { key: "users", label: "Users", icon: <Users size={16} /> },
    { key: "ai", label: "AI Engine", icon: <Sparkles size={16} /> },
    { key: "searches", label: "Searches", icon: <Search size={16} /> },
    { key: "schedule", label: "Schedule", icon: <Clock size={16} /> },
  ];

  return (
    <div className="min-h-screen bg-dark-950">
      <Navbar />
      <div className="pt-20 flex">
        {/* Sidebar */}
        <aside className="hidden lg:block w-64 min-h-screen glass-strong border-r border-white/5 p-4">
          <div className="flex items-center gap-2 px-4 py-3 mb-6">
            <Shield size={20} className="text-neon-blue" />
            <span className="font-bold text-white">Admin Panel</span>
          </div>
          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm transition ${
                  activeTab === tab.key
                    ? "bg-neon-blue/10 text-neon-blue"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2">
                  {tab.icon}
                  {tab.label}
                </span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-bold">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="mt-8 p-4 glass rounded-xl">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Logged in as</p>
            <p className="text-sm text-white font-medium">{user.displayName || user.username}</p>
            <p className="text-[10px] text-slate-500">{user.email}</p>
          </div>
        </aside>

        {/* Mobile tabs */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 glass-strong border-t border-white/5 z-40 flex">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`flex-1 flex flex-col items-center py-3 text-[10px] transition ${
                activeTab === tab.key ? "text-neon-blue" : "text-slate-500"
              }`}
            >
              {tab.icon}
              <span className="mt-1">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-8 pb-24 lg:pb-8">
          {/* Dashboard */}
          {activeTab === "dashboard" && stats && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <LayoutDashboard size={24} />
                Dashboard
              </h1>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: <ImageIcon size={20} />, label: "Total Wallpapers", value: stats.totalWallpapers, color: "from-blue-500 to-cyan-500" },
                  { icon: <Clock size={20} />, label: "Pending Review", value: stats.pendingWallpapers, color: "from-yellow-500 to-orange-500" },
                  { icon: <Download size={20} />, label: "Total Downloads", value: stats.totalDownloads, color: "from-green-500 to-emerald-500" },
                  { icon: <Users size={20} />, label: "Total Users", value: stats.totalUsers, color: "from-purple-500 to-pink-500" },
                  { icon: <Eye size={20} />, label: "Total Views", value: stats.totalViews, color: "from-indigo-500 to-blue-500" },
                  { icon: <Heart size={20} />, label: "Total Likes", value: stats.totalLikes, color: "from-red-500 to-pink-500" },
                  { icon: <Sparkles size={20} />, label: "AI Wallpapers", value: stats.aiWallpapers, color: "from-violet-500 to-purple-500" },
                  { icon: <Check size={20} />, label: "Published", value: stats.approvedWallpapers, color: "from-teal-500 to-green-500" },
                ].map((stat, i) => (
                  <div key={i} className="glass rounded-xl p-5">
                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center text-white mb-3`}>
                      {stat.icon}
                    </div>
                    <p className="text-2xl font-bold text-white">{formatNumber(stat.value)}</p>
                    <p className="text-xs text-slate-500">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="glass rounded-xl p-6">
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <Activity size={16} />
                  Quick Actions
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button onClick={() => setActiveTab("pending")} className="px-4 py-3 rounded-lg bg-yellow-500/10 text-yellow-400 text-sm hover:bg-yellow-500/20 transition">
                    Review Pending ({stats.pendingWallpapers})
                  </button>
                  <button onClick={() => setActiveTab("wallpapers")} className="px-4 py-3 rounded-lg bg-blue-500/10 text-blue-400 text-sm hover:bg-blue-500/20 transition">
                    Manage Wallpapers
                  </button>
                  <button onClick={() => setActiveTab("ai")} className="px-4 py-3 rounded-lg bg-purple-500/10 text-purple-400 text-sm hover:bg-purple-500/20 transition">
                    AI Engine
                  </button>
                  <button onClick={() => setActiveTab("users")} className="px-4 py-3 rounded-lg bg-indigo-500/10 text-indigo-400 text-sm hover:bg-indigo-500/20 transition">
                    Manage Users
                  </button>
                  <Link href="/" className="px-4 py-3 rounded-lg bg-green-500/10 text-green-400 text-sm hover:bg-green-500/20 transition text-center">
                    View Website
                  </Link>
                </div>
              </div>

              {/* Recent Searches */}
              {stats.recentSearches?.length > 0 && (
                <div className="glass rounded-xl p-6">
                  <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                    <TrendingUp size={16} />
                    Recent Searches
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {stats.recentSearches.map((s) => (
                      <span key={s.id} className="px-3 py-1.5 rounded-full bg-white/5 text-xs text-slate-400 border border-white/5">
                        {s.query}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Most Viewed */}
              {(stats as any).mostViewed?.length > 0 && (
                <div className="glass rounded-xl p-6">
                  <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                    <Eye size={16} />
                    Most Viewed (7 days)
                  </h3>
                  <div className="space-y-2">
                    {(stats as any).mostViewed.slice(0, 5).map((item: any) => (
                      <div key={item.id} className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/3">
                        <Link href={`/wallpaper/${item.slug}`} className="text-sm text-slate-300 hover:text-white truncate mr-4">
                          {item.title}
                        </Link>
                        <span className="text-xs text-slate-500 shrink-0">{item.value} views</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Most Downloaded */}
              {(stats as any).mostDownloaded?.length > 0 && (
                <div className="glass rounded-xl p-6">
                  <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                    <Download size={16} />
                    Most Downloaded (7 days)
                  </h3>
                  <div className="space-y-2">
                    {(stats as any).mostDownloaded.slice(0, 5).map((item: any) => (
                      <div key={item.id} className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/3">
                        <Link href={`/wallpaper/${item.slug}`} className="text-sm text-slate-300 hover:text-white truncate mr-4">
                          {item.title}
                        </Link>
                        <span className="text-xs text-slate-500 shrink-0">{item.value} downloads</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Moderation Rates */}
              {(stats as any).moderationRates && (
                <div className="glass rounded-xl p-6">
                  <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                    <Activity size={16} />
                    Moderation Rates (7 days)
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="px-4 py-3 rounded-lg bg-green-500/10">
                      <p className="text-2xl font-bold text-green-400">{(stats as any).moderationRates.approvalRate}%</p>
                      <p className="text-xs text-slate-500">Approval Rate ({(stats as any).moderationRates.approved})</p>
                    </div>
                    <div className="px-4 py-3 rounded-lg bg-red-500/10">
                      <p className="text-2xl font-bold text-red-400">{(stats as any).moderationRates.rejectionRate}%</p>
                      <p className="text-xs text-slate-500">Rejection Rate ({(stats as any).moderationRates.rejected})</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Daily Stats Bar Chart */}
              {(stats as any).dailyStats?.length > 0 && (
                <div className="glass rounded-xl p-6">
                  <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                    <BarChart3 size={16} />
                    Daily Activity (7 days)
                  </h3>
                  <div className="space-y-3">
                    {["view", "download", "upload", "search"].map((metric) => {
                      const days = (stats as any).dailyStats.filter((d: any) => d.metric === metric);
                      const maxVal = Math.max(...days.map((d: any) => d.value), 1);
                      return (
                        <div key={metric} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400 capitalize">{metric}s</span>
                            <span className="text-slate-500">{days.reduce((a: number, b: any) => a + b.value, 0)}</span>
                          </div>
                          <div className="flex gap-1 h-8 items-end">
                            {days.map((d: any) => (
                              <div
                                key={d.date}
                                className="flex-1 rounded-t"
                                style={{
                                  height: `${Math.max((d.value / maxVal) * 100, 4)}%`,
                                  background: metric === "view" ? "linear-gradient(to top, #3b82f6, #06b6d4)" :
                                    metric === "download" ? "linear-gradient(to top, #22c55e, #10b981)" :
                                    metric === "upload" ? "linear-gradient(to top, #a855f7, #d946ef)" :
                                    "linear-gradient(to top, #f59e0b, #f97316)",
                                }}
                                title={`${d.date}: ${d.value}`}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Wallpapers Management */}
          {(activeTab === "wallpapers" || activeTab === "pending") && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-white flex items-center gap-2 shrink-0">
                  {activeTab === "pending" ? <Clock size={24} /> : <ImageIcon size={24} />}
                  {activeTab === "pending" ? "Pending Review" : "All Wallpapers"}
                </h1>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {/* Search input */}
                  <div className="relative flex-1 sm:flex-initial">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search title or creator..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full sm:w-48 bg-white/5 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-neon-blue/50"
                    />
                  </div>
                  {/* Source filter */}
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="all" className="bg-dark-900">All Sources</option>
                    <option value="user" className="bg-dark-900">User</option>
                    <option value="ai" className="bg-dark-900">AI</option>
                  </select>
                  {/* Status filter (wallpapers tab only) */}
                  {activeTab === "wallpapers" && (
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="all" className="bg-dark-900">All</option>
                      <option value="approved" className="bg-dark-900">Approved</option>
                      <option value="pending" className="bg-dark-900">Pending</option>
                      <option value="rejected" className="bg-dark-900">Rejected</option>
                      <option value="archived" className="bg-dark-900">Archived</option>
                    </select>
                  )}
                  {/* Sort */}
                  <select
                    value={sortFilter}
                    onChange={(e) => setSortFilter(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
                    title="Sort"
                  >
                    <option value="newest" className="bg-dark-900">Newest</option>
                    <option value="oldest" className="bg-dark-900">Oldest</option>
                    <option value="views" className="bg-dark-900">Most Viewed</option>
                    <option value="downloads" className="bg-dark-900">Most Downloaded</option>
                    <option value="likes" className="bg-dark-900">Most Liked</option>
                  </select>
                  {/* Bulk import tool */}
                  <button
                    onClick={() => { setImportOpen(true); setImportError(""); setImportResults([]); }}
                    className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-300 hover:bg-white/10 transition flex items-center gap-1.5 shrink-0"
                    title="Bulk import wallpapers"
                  >
                    <Upload size={14} /> Import
                  </button>
                </div>
              </div>

              {/* Bulk action bar */}
              {selectedIds.size > 0 && (
                <div className="flex items-center gap-3 px-4 py-3 glass rounded-xl border border-neon-blue/20">
                  <span className="text-sm text-slate-300">
                    {selectedIds.size} selected
                  </span>
                  <button
                    onClick={async () => {
                      setBulkActionLoading(true);
                      try {
                        await fetch("/api/admin/wallpapers", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "approve",
                            ids: [...selectedIds],
                          }),
                        });
                        setWallpapers((prev) => prev.filter((w) => !selectedIds.has(w.id)));
                        setSelectedIds(new Set());
                      } catch {}
                      setBulkActionLoading(false);
                    }}
                    disabled={bulkActionLoading}
                    className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 text-xs hover:bg-green-500/30 transition disabled:opacity-50"
                  >
                    Approve All
                  </button>
                  <button
                    onClick={() => {
                      setRejectModal({ open: true, ids: [...selectedIds], action: "reject" });
                    }}
                    disabled={bulkActionLoading}
                    className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-xs hover:bg-red-500/30 transition disabled:opacity-50"
                  >
                    Reject All
                  </button>
                  <button
                    onClick={() => {
                      setRejectModal({ open: true, ids: [...selectedIds], action: "delete" });
                    }}
                    disabled={bulkActionLoading}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 text-xs hover:bg-red-500/20 transition disabled:opacity-50"
                  >
                    Delete All
                  </button>
                  <button
                    onClick={() => { setBatchEditOpen(true); setBatchError(""); }}
                    disabled={bulkActionLoading}
                    className="px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 text-xs hover:bg-blue-500/30 transition disabled:opacity-50"
                  >
                    Edit Fields
                  </button>
                  <button
                    onClick={() => setSelectedIds(new Set())}
                    className="px-3 py-1.5 rounded-lg bg-white/5 text-slate-400 text-xs hover:bg-white/10 transition"
                  >
                    Clear
                  </button>
                </div>
              )}

              {wallpapers.length === 0 ? (
                <div className="glass rounded-xl p-12 text-center">
                  <ImageIcon size={48} className="text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">No wallpapers found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {wallpapers.map((wp) => (
                    <div key={wp.id} className={`glass rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 transition ${selectedIds.has(wp.id) ? "ring-1 ring-neon-blue/40" : ""}`}>
                      {/* Checkbox */}
                      <label className="flex items-center gap-2 shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(wp.id)}
                          onChange={() => {
                            const next = new Set(selectedIds);
                            if (next.has(wp.id)) next.delete(wp.id);
                            else next.add(wp.id);
                            setSelectedIds(next);
                          }}
                          className="w-4 h-4 rounded border-white/20 bg-white/5 text-neon-blue focus:ring-neon-blue/50"
                        />
                      </label>
                      <div className="relative w-24 h-16 rounded-lg overflow-hidden shrink-0">
                        <Image
                          src={wp.thumbnailUrl || wp.imageUrl}
                          alt={wp.title}
                          fill
                          className="object-cover"
                          sizes="96px"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-medium text-white truncate">{wp.title}</h3>
                          {wp.isAiGenerated && (
                            <span className="px-1.5 py-0.5 rounded bg-neon-purple/20 text-neon-purple text-[9px]">AI</span>
                          )}
                          {wp.isFeatured && (
                            <span className="px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-400 text-[9px]">Featured</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-slate-500">
                          <span className={`px-1.5 py-0.5 rounded ${
                            wp.status === "approved" ? "bg-green-500/20 text-green-400" :
                            wp.status === "pending" ? "bg-yellow-500/20 text-yellow-400" :
                            wp.status === "rejected" ? "bg-red-500/20 text-red-400" :
                            "bg-white/10 text-slate-400"
                          }`}>
                            {wp.status}
                          </span>
                          <span>👁 {formatNumber(wp.views)}</span>
                          <span>⬇ {formatNumber(wp.downloads)}</span>
                          <span>❤ {formatNumber(wp.likes)}</span>
                          {wp.qualityScore !== null && <span>Quality: {wp.qualityScore}%</span>}
                          {wp.nsfwScore !== null && <span>NSFW: {wp.nsfwScore}%</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {wp.status !== "approved" && (
                          <button
                            onClick={() => handleAction(wp.id, "approved")}
                            disabled={actionLoading === wp.id}
                            className="p-2 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition disabled:opacity-50"
                            title="Approve"
                          >
                            <Check size={14} />
                          </button>
                        )}
                        {wp.status !== "rejected" && (
                          <button
                            onClick={() => handleAction(wp.id, "rejected")}
                            disabled={actionLoading === wp.id}
                            className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition disabled:opacity-50"
                            title="Reject"
                          >
                            <X size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => handleAction(wp.id, "feature", !wp.isFeatured)}
                          disabled={actionLoading === wp.id}
                          className={`p-2 rounded-lg transition disabled:opacity-50 ${
                            wp.isFeatured
                              ? "bg-yellow-500/20 text-yellow-400"
                              : "bg-white/5 text-slate-500 hover:bg-yellow-500/10 hover:text-yellow-400"
                          }`}
                          title={wp.isFeatured ? "Unfeature" : "Feature"}
                        >
                          <Star size={14} />
                        </button>
                        <button
                          onClick={() => openEditModal(wp)}
                          disabled={actionLoading === wp.id}
                          className="p-2 rounded-lg bg-white/5 text-slate-500 hover:bg-neon-blue/10 hover:text-neon-blue transition disabled:opacity-50"
                          title="Edit metadata"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleAction(wp.id, "delete")}
                          disabled={actionLoading === wp.id}
                          className="p-2 rounded-lg bg-white/5 text-slate-500 hover:bg-red-500/10 hover:text-red-400 transition disabled:opacity-50"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AI Engine */}
          {activeTab === "ai" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Sparkles size={24} />
                AI Engine
              </h1>

              {/* Generate Now */}
              <div className="glass rounded-xl p-6">
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <Sparkles size={16} className="text-neon-purple" />
                  Generate Now
                </h3>
                <p className="text-sm text-slate-400 mb-4">
                  Trigger AI wallpaper generation. Generated wallpapers are saved as pending and need admin approval.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                  <select
                    value={genCategory}
                    onChange={(e) => setGenCategory(e.target.value)}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-300 focus:outline-none"
                  >
                    {["Abstract", "Nature", "Cities", "Space", "Dark", "Anime", "Gaming"].map((cat) => (
                      <option key={cat} value={cat} className="bg-dark-900">{cat}</option>
                    ))}
                  </select>
                  <select
                    value={effectiveGenModel}
                    onChange={(e) => setGenModel(e.target.value)}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-300 focus:outline-none"
                  >
                    {aiModels ? (
                      (aiModels.models ?? [])
                        .filter((m) => m.available)
                        .map((m) => (
                          <option key={`${m.provider}-${m.model}`} value={m.model} className="bg-dark-900">
                            {m.model} ({m.provider})
                          </option>
                        ))
                    ) : (
                      <>
                        <option value="stable-diffusion-xl" className="bg-dark-900">Stable Diffusion XL</option>
                        <option value="stable-diffusion-3" className="bg-dark-900">Stable Diffusion 3</option>
                        <option value="flux-pro" className="bg-dark-900">FLUX Pro</option>
                      </>
                    )}
                  </select>
                  <select
                    value={genCount}
                    onChange={(e) => setGenCount(Number(e.target.value))}
                    className="w-24 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-300 focus:outline-none"
                  >
                    {[1, 2, 3, 5].map((n) => (
                      <option key={n} value={n} className="bg-dark-900">{n}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleGenerate}
                    disabled={generating}
                    className="btn-primary px-6 py-2.5 rounded-xl text-white font-medium flex items-center gap-2 disabled:opacity-50 whitespace-nowrap"
                  >
                    {generating ? (
                      <><Loader2 size={16} className="animate-spin" /> Generating...</>
                    ) : (
                      <><Sparkles size={16} /> Generate</>
                    )}
                  </button>
                </div>

                {/* Generation results */}
                {genResults && genResults.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">
                      Generated {genResults.filter(r => r.success).length}/{genResults.length} wallpapers
                    </p>
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {genResults.map((r, i) => (
                        <div key={i} className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm ${r.success ? "bg-green-500/10" : "bg-red-500/10"}`}>
                          <span className={r.success ? "text-green-400" : "text-red-400"}>
                            {r.success ? r.title || "Generated" : `Failed: ${r.error}`}
                          </span>
                          {r.success && r.slug && (
                            <a href={`/wallpaper/${r.slug}`} className="text-neon-blue hover:underline text-xs" target="_blank">View</a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Provider Status */}
              <div className="glass rounded-xl p-6">
                <h3 className="text-base font-semibold text-white mb-4">AI Providers</h3>
                <div className="space-y-2">
                  {(aiModels?.providers ?? []).map((p) => (
                    <div key={p.name} className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/3">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${p.healthy ? "bg-green-400" : "bg-slate-500"}`} />
                        <span className="text-sm text-slate-300">{p.name}</span>
                        {p.configured && <span className="text-[10px] text-slate-500">configured</span>}
                      </div>
                      <span className={`text-xs ${p.healthy ? "text-green-400" : "text-slate-500"}`}>
                        {p.healthy ? `${p.models.length} model(s) ready` : p.detail || "Not configured"}
                      </span>
                    </div>
                  ))}
                  {(aiModels?.providers ?? []).length === 0 && (
                    <p className="text-sm text-slate-500">Loading providers…</p>
                  )}
                </div>
              </div>

              {/* Model Status */}
              <div className="glass rounded-xl p-6">
                <h3 className="text-base font-semibold text-white mb-4">AI Models</h3>
                <div className="space-y-2">
                  {(aiModels?.models ?? []).map((m) => (
                    <div key={`${m.provider}-${m.model}`} className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/3">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${m.available ? "bg-green-400" : "bg-slate-500"}`} />
                        <span className="text-sm text-slate-300">{m.model}</span>
                      </div>
                      <span className={`text-xs ${m.available ? "text-green-400" : "text-slate-500"}`}>
                        {m.available ? m.provider : "API Key Required"}
                      </span>
                    </div>
                  ))}
                  {(aiModels?.models ?? []).length === 0 && (
                    <p className="text-sm text-slate-500">Loading models…</p>
                  )}
                </div>
              </div>

              {/* AI Usage */}
              <div className="glass rounded-xl p-6">
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <BarChart3 size={16} />
                  AI Usage (7 days)
                </h3>
                {aiUsage ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="px-4 py-3 rounded-lg bg-white/3">
                        <p className="text-xl font-bold text-white">{aiUsage.total}</p>
                        <p className="text-xs text-slate-500">Total</p>
                      </div>
                      <div className="px-4 py-3 rounded-lg bg-green-500/10">
                        <p className="text-xl font-bold text-green-400">{aiUsage.byStatus.success ?? 0}</p>
                        <p className="text-xs text-slate-500">Succeeded</p>
                      </div>
                      <div className="px-4 py-3 rounded-lg bg-yellow-500/10">
                        <p className="text-xl font-bold text-yellow-400">{aiUsage.byStatus.fallback ?? 0}</p>
                        <p className="text-xs text-slate-500">Fallback</p>
                      </div>
                      <div className="px-4 py-3 rounded-lg bg-red-500/10">
                        <p className="text-xl font-bold text-red-400">{aiUsage.byStatus.error ?? 0}</p>
                        <p className="text-xs text-slate-500">Errors</p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {aiUsage.recent.map((log) => (
                        <div key={log.id} className="flex items-center justify-between px-3 py-2 rounded-lg text-xs bg-white/3">
                          <span className="text-slate-300 truncate mr-3">{log.provider} · {log.model}</span>
                          <span className={`shrink-0 ${
                            log.status === "success" ? "text-green-400"
                              : log.status === "fallback" ? "text-yellow-400"
                                : "text-red-400"
                          }`}>
                            {log.status}
                          </span>
                        </div>
                      ))}
                      {aiUsage.recent.length === 0 && (
                        <p className="text-sm text-slate-500">No generation activity yet</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">Loading usage…</p>
                )}
              </div>

              {/* Stats Summary */}
              <div className="glass rounded-xl p-6">
                <h3 className="text-base font-semibold text-white mb-2 flex items-center gap-2">
                  <BarChart3 size={16} />
                  Generation Stats
                </h3>
                <p className="text-sm text-slate-400">
                  Total AI wallpapers: <span className="text-white font-semibold">{stats?.aiWallpapers ?? 0}</span>
                </p>
              </div>
            </div>
          )}

          {/* Searches */}
          {activeTab === "searches" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <BarChart3 size={24} />
                Search Analytics
              </h1>

              <div className="glass rounded-xl p-6">
                <h3 className="text-base font-semibold text-white mb-4">Recent Searches</h3>
                {stats?.recentSearches && stats.recentSearches.length > 0 ? (
                  <div className="space-y-2">
                    {stats.recentSearches.map((s) => (
                      <div key={s.id} className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/3">
                        <span className="text-sm text-slate-300 flex items-center gap-2">
                          <Search size={14} className="text-slate-500" />
                          {s.query}
                        </span>
                        <span className="text-xs text-slate-500">
                          {new Date(s.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm text-center py-8">No searches yet</p>
                )}
              </div>

            </div>
          )}

          {/* Users */}
          {activeTab === "users" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-white flex items-center gap-2 shrink-0">
                  <Users size={24} />
                  User Management
                </h1>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:flex-initial">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search name or email..."
                      value={userSearch}
                      onChange={(e) => { setUserSearch(e.target.value); setUsersLoading(true); }}
                      className="w-full sm:w-48 bg-white/5 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-neon-blue/50"
                    />
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-slate-400 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={userAdminOnly}
                      onChange={(e) => { setUserAdminOnly(e.target.checked); setUsersLoading(true); }}
                      className="w-3.5 h-3.5 rounded border-white/20 bg-white/5 text-neon-blue focus:ring-neon-blue/50"
                    />
                    Admins
                  </label>
                  <select
                    value={userSort}
                    onChange={(e) => { setUserSort(e.target.value); setUsersLoading(true); }}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
                    title="Sort users"
                  >
                    <option value="newest" className="bg-dark-900">Newest</option>
                    <option value="oldest" className="bg-dark-900">Oldest</option>
                    <option value="uploads" className="bg-dark-900">Most Uploads</option>
                    <option value="downloads" className="bg-dark-900">Most Downloads</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{userTotal} user{userTotal !== 1 ? "s" : ""}</span>
                {userTotalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { setUserPage((p) => Math.max(1, p - 1)); setUsersLoading(true); }}
                      disabled={userPage <= 1}
                      className="p-1.5 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10 transition disabled:opacity-40"
                      title="Previous page"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span>Page {userPage} / {userTotalPages}</span>
                    <button
                      onClick={() => { setUserPage((p) => Math.min(userTotalPages, p + 1)); setUsersLoading(true); }}
                      disabled={userPage >= userTotalPages}
                      className="p-1.5 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10 transition disabled:opacity-40"
                      title="Next page"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>

              {usersLoading && users.length === 0 ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 size={24} className="animate-spin text-neon-blue" />
                </div>
              ) : users.length === 0 ? (
                <div className="glass rounded-xl p-12 text-center">
                  <Users size={48} className="text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">No users found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {users.map((u) => (
                    <div key={u.id} className="glass rounded-xl p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center text-xs font-bold text-white overflow-hidden shrink-0">
                        {u.avatar ? (
                          <Image
                            src={u.avatar}
                            alt=""
                            width={40}
                            height={40}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (u.displayName || u.username)[0].toUpperCase()
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-sm font-medium text-white truncate">
                            {u.displayName || u.username}
                          </p>
                          {u.isAdmin && (
                            <span className="px-1.5 py-0.5 rounded bg-neon-blue/20 text-neon-blue text-[9px] flex items-center gap-1">
                              <Shield size={9} /> Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          @{u.username} · {u.email}
                        </p>
                        <p className="text-[10px] text-slate-600">
                          {u.totalUploads} uploads · {u.totalDownloads} downloads · joined {new Date(u.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleUserAction(u.id, "admin")}
                          disabled={userActionLoading === u.id}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition disabled:opacity-50 ${
                            u.isAdmin
                              ? "bg-white/5 text-slate-400 hover:bg-white/10"
                              : "bg-neon-blue/10 text-neon-blue hover:bg-neon-blue/20"
                          }`}
                          title={u.isAdmin ? "Revoke admin" : "Make admin"}
                        >
                          {u.isAdmin ? "Revoke Admin" : "Make Admin"}
                        </button>
                        <button
                          onClick={() => setConfirmUserDelete(u)}
                          disabled={userActionLoading === u.id}
                          className="p-2 rounded-lg bg-white/5 text-slate-500 hover:bg-red-500/10 hover:text-red-400 transition disabled:opacity-50"
                          title="Delete user"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Schedule */}
          {activeTab === "schedule" && (
            <ScheduleTab />
          )}

          {/* Reject Reason Modal */}
          {rejectModal.open && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="glass-strong rounded-2xl p-6 w-full max-w-md mx-4">
                <h3 className="text-lg font-semibold text-white mb-2">
                  {rejectModal.action === "reject" ? "Reject Wallpaper" : "Delete Wallpaper"}
                </h3>
                <p className="text-sm text-slate-400 mb-4">
                  {rejectModal.ids.length > 1
                    ? `${rejectModal.ids.length} wallpapers selected`
                    : "Provide a reason (required):"}
                </p>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter reason..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-neon-blue/50 min-h-[100px] resize-none"
                />
                <div className="flex items-center justify-end gap-3 mt-4">
                  <button
                    onClick={() => {
                      setRejectModal({ open: false, ids: [], action: "reject" });
                      setRejectReason("");
                    }}
                    className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (!rejectReason.trim()) return;
                      setBulkActionLoading(true);
                      try {
                        const action = rejectModal.action;
                        const url = "/api/admin/wallpapers";
                        if (action === "reject") {
                          await fetch(url, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "reject", ids: rejectModal.ids, reason: rejectReason }),
                          });
                          setWallpapers((prev) => prev.filter((w) => !rejectModal.ids.includes(w.id)));
                        } else {
                          await fetch(url, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "delete", ids: rejectModal.ids, reason: rejectReason }),
                          });
                          setWallpapers((prev) => prev.filter((w) => !rejectModal.ids.includes(w.id)));
                        }
                        setSelectedIds(new Set());
                        setRejectModal({ open: false, ids: [], action: "reject" });
                        setRejectReason("");
                        // Refresh stats
                        fetch("/api/admin/stats").then((r) => r.json()).then(setStats).catch(() => {});
                      } catch {}
                      setBulkActionLoading(false);
                    }}
                    disabled={!rejectReason.trim() || bulkActionLoading}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 transition disabled:opacity-50"
                  >
                    {bulkActionLoading ? "Processing..." : "Confirm"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Edit Metadata Modal */}
          {editModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="glass-strong rounded-2xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
                <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
                  <Pencil size={16} className="text-neon-blue" />
                  Edit Wallpaper
                </h3>
                <p className="text-xs text-slate-500 mb-4 truncate">{editModal.slug}</p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Title</label>
                    <input
                      type="text"
                      value={editForm.title}
                      onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                      maxLength={300}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Description</label>
                    <textarea
                      value={editForm.description}
                      onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                      maxLength={1000}
                      rows={3}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50 resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Category</label>
                      <input
                        type="text"
                        value={editForm.category}
                        onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                        maxLength={100}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">AI Model</label>
                      <input
                        type="text"
                        value={editForm.aiModel}
                        onChange={(e) => setEditForm((f) => ({ ...f, aiModel: e.target.value }))}
                        maxLength={100}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Tags (comma-separated)</label>
                      <input
                        type="text"
                        value={editForm.tags}
                        onChange={(e) => setEditForm((f) => ({ ...f, tags: e.target.value }))}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Colors (comma-separated)</label>
                      <input
                        type="text"
                        value={editForm.colors}
                        onChange={(e) => setEditForm((f) => ({ ...f, colors: e.target.value }))}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">AI Prompt</label>
                    <textarea
                      value={editForm.aiPrompt}
                      onChange={(e) => setEditForm((f) => ({ ...f, aiPrompt: e.target.value }))}
                      maxLength={2000}
                      rows={3}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50 resize-none"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      checked={editForm.isFeatured}
                      onChange={(e) => setEditForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                      className="w-4 h-4 rounded border-white/20 bg-white/5 text-yellow-500 focus:ring-yellow-500/50"
                    />
                    Featured wallpaper
                  </label>
                </div>

                {editError && (
                  <p className="mt-3 text-sm text-red-400">{editError}</p>
                )}

                <div className="flex items-center justify-end gap-3 mt-6">
                  <button
                    onClick={() => setEditModal(null)}
                    disabled={editSaving}
                    className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white transition disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveEdit}
                    disabled={editSaving || !editForm.title.trim()}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-neon-blue/20 text-neon-blue hover:bg-neon-blue/30 transition disabled:opacity-50 flex items-center gap-2"
                  >
                    {editSaving && <Loader2 size={14} className="animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Import Modal */}
          {importOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="glass-strong rounded-2xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Upload size={16} className="text-neon-blue" />
                    Bulk Import
                  </h3>
                  <button
                    onClick={() => setImportOpen(false)}
                    disabled={importing}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 disabled:opacity-50"
                    aria-label="Close"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Images (up to 20)</label>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      disabled={importing}
                      onChange={(e) => setImportFiles(Array.from(e.target.files || []))}
                      className="w-full text-xs text-slate-400 file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-white/10 file:text-slate-300 file:text-xs file:hover:bg-white/15 file:cursor-pointer"
                    />
                    {importFiles.length > 0 && (
                      <p className="text-[10px] text-slate-500 mt-1">{importFiles.length} file(s) selected</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Category (shared)</label>
                    <input
                      type="text"
                      value={importCategory}
                      onChange={(e) => setImportCategory(e.target.value)}
                      maxLength={100}
                      placeholder="e.g. Nature"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-neon-blue/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Tags (comma-separated, optional)</label>
                    <input
                      type="text"
                      value={importTags}
                      onChange={(e) => setImportTags(e.target.value)}
                      placeholder="e.g. 4k, mountains"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-neon-blue/50"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={importApprove}
                      onChange={(e) => setImportApprove(e.target.checked)}
                      disabled={importing}
                      className="w-4 h-4 rounded border-white/20 bg-white/5 text-green-500 focus:ring-green-500/50"
                    />
                    Approve immediately (skip moderation queue)
                  </label>
                </div>

                {importError && <p className="mt-3 text-sm text-red-400">{importError}</p>}

                {importResults.length > 0 && (
                  <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
                    {importResults.map((r, i) => (
                      <div
                        key={i}
                        className={`px-3 py-2 rounded-lg text-xs flex items-start justify-between gap-2 ${
                          r.status === "imported"
                            ? "bg-green-500/10 text-green-400"
                            : r.status === "duplicate"
                              ? "bg-yellow-500/10 text-yellow-400"
                              : "bg-red-500/10 text-red-400"
                        }`}
                      >
                        <span className="truncate">{r.filename}</span>
                        <span className="shrink-0 capitalize">{r.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 mt-6">
                  <button
                    onClick={() => setImportOpen(false)}
                    disabled={importing}
                    className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white transition disabled:opacity-50"
                  >
                    Close
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={importing || importFiles.length === 0}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-neon-blue/20 text-neon-blue hover:bg-neon-blue/30 transition disabled:opacity-50 flex items-center gap-2"
                  >
                    {importing && <Loader2 size={14} className="animate-spin" />}
                    {importing ? "Importing..." : "Import"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Batch Metadata Edit Modal */}
          {batchEditOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="glass-strong rounded-2xl p-6 w-full max-w-lg mx-4">
                <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
                  <Pencil size={16} className="text-neon-blue" />
                  Edit {selectedIds.size} Wallpapers
                </h3>
                <p className="text-xs text-slate-500 mb-4">Only filled-in fields are applied to every selected wallpaper.</p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Category (set for all)</label>
                    <input
                      type="text"
                      value={batchEditForm.category}
                      onChange={(e) => setBatchEditForm((f) => ({ ...f, category: e.target.value }))}
                      maxLength={100}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Tags (comma-separated, replaces existing)</label>
                    <input
                      type="text"
                      value={batchEditForm.tags}
                      onChange={(e) => setBatchEditForm((f) => ({ ...f, tags: e.target.value }))}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Colors (comma-separated, replaces existing)</label>
                    <input
                      type="text"
                      value={batchEditForm.colors}
                      onChange={(e) => setBatchEditForm((f) => ({ ...f, colors: e.target.value }))}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">AI Model</label>
                      <input
                        type="text"
                        value={batchEditForm.aiModel}
                        onChange={(e) => setBatchEditForm((f) => ({ ...f, aiModel: e.target.value }))}
                        maxLength={100}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-blue/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Featured</label>
                      <select
                        value={batchEditForm.featured}
                        onChange={(e) => setBatchEditForm((f) => ({ ...f, featured: e.target.value as "leave" | "true" | "false" }))}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-300 focus:outline-none"
                      >
                        <option value="leave" className="bg-dark-900">Leave as is</option>
                        <option value="true" className="bg-dark-900">Feature</option>
                        <option value="false" className="bg-dark-900">Unfeature</option>
                      </select>
                    </div>
                  </div>
                </div>

                {batchError && <p className="mt-3 text-sm text-red-400">{batchError}</p>}

                <div className="flex items-center justify-end gap-3 mt-6">
                  <button
                    onClick={() => setBatchEditOpen(false)}
                    disabled={batchSaving}
                    className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white transition disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveBatchEdit}
                    disabled={batchSaving}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-neon-blue/20 text-neon-blue hover:bg-neon-blue/30 transition disabled:opacity-50 flex items-center gap-2"
                  >
                    {batchSaving && <Loader2 size={14} className="animate-spin" />}
                    {batchSaving ? "Applying..." : `Apply to ${selectedIds.size}`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Confirm User Delete Modal */}
          {confirmUserDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="glass-strong rounded-2xl p-6 w-full max-w-md mx-4">
                <h3 className="text-lg font-semibold text-white mb-2">Delete User</h3>
                <p className="text-sm text-slate-400 mb-4">
                  Permanently delete <span className="text-white font-medium">{confirmUserDelete.displayName || confirmUserDelete.username}</span>?
                  This removes their account, wallpapers, collections, likes and download history. This action cannot be undone.
                </p>
                <div className="flex items-center justify-end gap-3">
                  <button
                    onClick={() => setConfirmUserDelete(null)}
                    disabled={userActionLoading === confirmUserDelete.id}
                    className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white transition disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleUserAction(confirmUserDelete.id, "delete")}
                    disabled={userActionLoading === confirmUserDelete.id}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 transition disabled:opacity-50"
                  >
                    {userActionLoading === confirmUserDelete.id ? "Deleting..." : "Delete User"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
