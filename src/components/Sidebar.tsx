"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { Avatar } from "@/components/ui/Avatar";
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

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);

  // Real unread count — mirrors the Navbar bell.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications/unread", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setUnread(Number(data.unread) || 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, pathname]);

  const handleLogout = async () => {
    await logout();
    window.location.href = "/";
  };

  const mainLinks = [
    { href: "/", icon: <Home size={18} />, label: "Home" },
    { href: "/explore", icon: <Compass size={18} />, label: "Explore" },
    { href: "/trending", icon: <TrendingUp size={18} />, label: "Trending" },
    { href: "/categories", icon: <Grid3X3 size={18} />, label: "Categories" },
    { href: "/collections", icon: <Layers size={18} />, label: "Collections" },
    { href: "/ai-gallery", icon: <Sparkles size={18} />, label: "AI Gallery" },
  ];

  const userLinks = user
    ? [
        { href: "/notifications", icon: <Bell size={18} />, label: "Notifications", badge: unread },
        { href: `/profile/${user.username}`, icon: <User size={18} />, label: "Profile" },
        { href: "/favorites", icon: <Heart size={18} />, label: "Favorites" },
        { href: "/saved", icon: <Bookmark size={18} />, label: "Saved" },
        { href: "/upload", icon: <Upload size={18} />, label: "Upload" },
        { href: "/settings", icon: <Settings size={18} />, label: "Settings" },
      ]
    : [];

  const adminLinks = user?.isAdmin
    ? [{ href: "/admin", icon: <Shield size={18} />, label: "Admin Panel" }]
    : [];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const linkClass = (active: boolean, collapsed: boolean) =>
    `flex items-center gap-3 px-3.5 py-2 rounded-full text-sm transition-colors ${
      collapsed ? "justify-center px-0 mx-2" : ""
    } ${
      active
        ? "bg-white/10 text-fg font-medium"
        : "text-fg-secondary hover:text-fg hover:bg-white/5"
    }`;

  return (
    <aside
      className={`fixed left-0 top-20 bottom-0 z-40 bg-bg/70 backdrop-blur-xl border-r border-line transition-all duration-300 ${
        collapsed ? "w-[72px]" : "w-[250px]"
      } hidden lg:flex flex-col`}
    >
      {/* Collapse toggle — always reachable so the sidebar can be restored */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-6 z-50 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-raised text-fg-muted shadow-lg transition-all hover:bg-overlay hover:text-fg"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      <div className="flex-1 overflow-y-auto py-5 px-3 space-y-0.5">
        {/* Main nav */}
        {mainLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            title={collapsed ? link.label : undefined}
            className={linkClass(isActive(link.href), collapsed)}
          >
            <span className={`shrink-0 ${isActive(link.href) ? "" : "text-fg-muted"}`}>
              {link.icon}
            </span>
            {!collapsed && (
              <span className="text-sm truncate">
                {link.label}
              </span>
            )}
          </Link>
        ))}

        {/* User section */}
        {user && userLinks.length > 0 && (
          <>
            <div className="my-3 border-t border-line" />
            {!collapsed && (
              <p className="eyebrow px-4 mb-2 text-fg-faint">
                Personal
              </p>
            )}
            {userLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                title={collapsed ? link.label : undefined}
                className={linkClass(isActive(link.href), collapsed)}
              >
                <span className={`shrink-0 relative ${isActive(link.href) ? "" : "text-fg-muted"}`}>
                  {link.icon}
                  {(link.badge ?? 0) > 0 && (
                    <span className="absolute -top-1 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-danger text-[9px] font-bold text-white flex items-center justify-center">
                      {(link.badge ?? 0) > 9 ? "9+" : link.badge}
                    </span>
                  )}
                </span>
                {!collapsed && (
                  <>
                    <span className="text-sm truncate">{link.label}</span>
                    {(link.badge ?? 0) > 0 && (
                      <span className="ml-auto px-1.5 py-0.5 rounded-full bg-danger/20 text-danger text-[10px] font-bold">
                        {(link.badge ?? 0) > 9 ? "9+" : link.badge}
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
            <div className="my-3 border-t border-line" />
            {!collapsed && (
              <p className="eyebrow px-4 mb-2 text-fg-faint">
                Admin
              </p>
            )}
            {adminLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                title={collapsed ? link.label : undefined}
                className={linkClass(isActive(link.href), collapsed)}
              >
                <span className={`shrink-0 ${isActive(link.href) ? "" : "text-fg-muted"}`}>
                  {link.icon}
                </span>
                {!collapsed && <span className="text-sm truncate">{link.label}</span>}
              </Link>
            ))}
          </>
        )}
      </div>

      {/* Bottom user card */}
      <div className="p-3 border-t border-line">
        {user ? (
          <div
            className={`flex items-center gap-3 p-2 rounded-full hover:bg-white/5 transition ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <Avatar
              src={user.avatar}
              fallback={(user.displayName || user.username)[0].toUpperCase()}
              size="md"
            />
            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-fg truncate">
                    {user.displayName || user.username}
                  </p>
                  <p className="spec truncate text-fg-muted">@{user.username}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-full hover:bg-white/10 text-fg-muted hover:text-danger transition"
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </>
            )}
          </div>
        ) : (
          <Link
            href="/login"
            className={`btn-primary px-5 py-2.5 text-sm w-full ${collapsed ? "px-0" : ""}`}
          >
            <User size={16} />
            {!collapsed && "Sign In"}
          </Link>
        )}
      </div>
    </aside>
  );
}
