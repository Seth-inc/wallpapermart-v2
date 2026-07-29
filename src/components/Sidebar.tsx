"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import {
  Home,
  Compass,
  Heart,
  Bookmark,
  Upload,
  Bell,
  User,
  Settings,
  Shield,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Grid3X3,
  Layers,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    window.location.href = "/";
  };

  const mainLinks = [
    { href: "/", icon: <Home size={20} />, label: "Home" },
    { href: "/explore", icon: <Compass size={20} />, label: "Explore" },
    { href: "/trending", icon: <TrendingUp size={20} />, label: "Trending" },
    { href: "/categories", icon: <Grid3X3 size={20} />, label: "Categories" },
    { href: "/collections", icon: <Layers size={20} />, label: "Collections" },
    { href: "/ai-gallery", icon: <Sparkles size={20} />, label: "AI Gallery", highlight: true },
  ];

  const userLinks = user ? [
    { href: "/notifications", icon: <Bell size={20} />, label: "Notifications", badge: 3 },
    { href: `/profile/${user.username}`, icon: <User size={20} />, label: "Profile" },
    { href: "/favorites", icon: <Heart size={20} />, label: "Favorites" },
    { href: "/saved", icon: <Bookmark size={20} />, label: "Saved" },
    { href: "/upload", icon: <Upload size={20} />, label: "Upload" },
    { href: "/settings", icon: <Settings size={20} />, label: "Settings" },
  ] : [];

  const adminLinks = user?.isAdmin ? [
    { href: "/admin", icon: <Shield size={20} />, label: "Admin Panel" },
  ] : [];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <aside className={`fixed left-0 top-16 bottom-0 z-40 glass-strong border-r border-white/5 transition-all duration-300 ${collapsed ? "w-[72px]" : "w-[250px]"} hidden lg:flex flex-col`}>
      {/* Collapse button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-dark-800 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-dark-700 transition-all z-50 shadow-lg"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {/* Main nav */}
        {mainLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            title={collapsed ? link.label : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group ${
              isActive(link.href)
                ? "bg-gradient-to-r from-neon-blue/20 to-neon-purple/10 text-white"
                : link.highlight
                ? "text-neon-purple hover:bg-neon-purple/10"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <span className={`shrink-0 ${isActive(link.href) ? "text-neon-blue" : ""}`}>{link.icon}</span>
            {!collapsed && <span className="text-sm font-medium truncate">{link.label}</span>}
            {link.highlight && !collapsed && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-neon-purple animate-pulse" />}
          </Link>
        ))}

        {/* User section */}
        {user && userLinks.length > 0 && (
          <>
            <div className="my-3 border-t border-white/5" />
            {!collapsed && <p className="px-3 text-[10px] text-slate-600 uppercase tracking-wider mb-1">Personal</p>}
            {userLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                title={collapsed ? link.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  isActive(link.href)
                    ? "bg-gradient-to-r from-neon-blue/20 to-neon-purple/10 text-white"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className={`shrink-0 relative ${isActive(link.href) ? "text-neon-blue" : ""}`}>
                  {link.icon}
                  {link.badge && link.badge > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-4 h-4 rounded-full bg-red-500 text-[8px] font-bold text-white flex items-center justify-center">
                      {link.badge}
                    </span>
                  )}
                </span>
                {!collapsed && (
                  <>
                    <span className="text-sm font-medium truncate">{link.label}</span>
                    {link.badge && link.badge > 0 && (
                      <span className="ml-auto px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-bold">
                        {link.badge}
                      </span>
                    )}
                  </>
                )}
              </Link>
            ))}
          </>
        )}

        {/* Admin */}
        {adminLinks.length > 0 && (
          <>
            <div className="my-3 border-t border-white/5" />
            {!collapsed && <p className="px-3 text-[10px] text-slate-600 uppercase tracking-wider mb-1">Admin</p>}
            {adminLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                title={collapsed ? link.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  isActive(link.href)
                    ? "bg-gradient-to-r from-neon-blue/20 to-neon-purple/10 text-neon-blue"
                    : "text-neon-blue/70 hover:text-neon-blue hover:bg-neon-blue/10"
                }`}
              >
                <span className="shrink-0">{link.icon}</span>
                {!collapsed && <span className="text-sm font-medium truncate">{link.label}</span>}
              </Link>
            ))}
          </>
        )}
      </div>

      {/* Bottom user card */}
      <div className="p-3 border-t border-white/5">
        {user ? (
          <div className={`flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition ${collapsed ? "justify-center" : ""}`}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center text-sm font-bold text-white shrink-0">
              {(user.displayName || user.username)[0].toUpperCase()}
            </div>
            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{user.displayName || user.username}</p>
                  <p className="text-[10px] text-slate-500 truncate">@{user.username}</p>
                </div>
                <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-500 hover:text-red-400 transition" title="Sign out">
                  <LogOut size={16} />
                </button>
              </>
            )}
          </div>
        ) : (
          <Link href="/login" className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-primary text-white text-sm font-medium ${collapsed ? "px-2" : ""}`}>
            <User size={18} />
            {!collapsed && "Sign In"}
          </Link>
        )}
      </div>
    </aside>
  );
}
