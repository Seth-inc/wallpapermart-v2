"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Menu, X, User, LogOut, Shield, ChevronDown, Sparkles, Grid3X3, Layers, Compass, Bell, Bookmark, Download, Settings } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { Dropdown, type DropdownItem } from "@/components/ui/Dropdown";
import { Avatar } from "@/components/ui/Avatar";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Navbar turns to glass once the page is scrolled
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Refresh the unread notification badge on mount and after navigation.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications/unread", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setUnreadNotifications(Number(data.unread) || 0);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user, pathname]);

  // ESC closes search; "/" opens it (unless the user is typing in a field)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        return;
      }
      if (e.key === "/") {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = "/";
  };

  const navLinks = [
    { href: "/explore", label: "Explore", icon: <Compass size={16} /> },
    { href: "/categories", label: "Categories", icon: <Grid3X3 size={16} /> },
    { href: "/collections", label: "Collections", icon: <Layers size={16} /> },
    { href: "/ai-gallery", label: "AI Gallery", icon: <Sparkles size={16} /> },
  ];

  const unreadBadge = unreadNotifications > 0 ? (
    <span className="rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-semibold text-white">
      {unreadNotifications > 9 ? "9+" : unreadNotifications}
    </span>
  ) : undefined;

  const userMenuItems: DropdownItem[] = user
    ? [
        { label: "My Profile", href: `/profile/${user.username}`, icon: <User size={16} /> },
        { label: "Notifications", href: "/notifications", icon: <Bell size={16} />, badge: unreadBadge },
        { label: "My Collections", href: "/saved", icon: <Bookmark size={16} /> },
        { label: "My Downloads", href: "/downloads", icon: <Download size={16} /> },
        ...(user.isAdmin ? [{ label: "Admin Panel", href: "/admin", icon: <Shield size={16} /> }] : []),
        { separator: true },
        { label: "Settings", href: "/settings", icon: <Settings size={16} /> },
        { label: "Sign Out", onClick: handleLogout, icon: <LogOut size={16} />, destructive: true },
      ]
    : [];

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? "glass-strong" : "bg-transparent border-transparent"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="flex items-center gap-3 group shrink-0" aria-label="WallpaperMart — Home">
              <Image
                src="/logosmall.png"
                alt=""
                width={36}
                height={36}
                className="w-9 h-9 object-cover rounded-[10px] border border-line transition-transform duration-300 group-hover:scale-105"
              />
              <span className="text-lg font-semibold tracking-tight text-fg hidden sm:block">
                Wallpaper<span className="text-fg-faint font-medium">Mart</span>
              </span>
            </Link>

            {/* Desktop links — clean, text-only */}
            <div className="hidden lg:flex items-center gap-8">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-[15px] transition-colors duration-200 ${
                    pathname === link.href
                      ? "text-fg font-medium"
                      : "text-fg-secondary hover:text-fg"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button onClick={() => setSearchOpen(true)} className="p-2.5 rounded-full hover:bg-white/5 transition-colors text-fg-secondary hover:text-fg" aria-label="Open search">
                <Search size={20} strokeWidth={1.75} />
              </button>

              {!loading && (
                <>
                  {user ? (
                    <>
                      <Link href="/notifications" className="p-2.5 rounded-full hover:bg-white/5 transition-colors text-fg-secondary hover:text-fg relative" aria-label={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ""}`}>
                        <Bell size={20} strokeWidth={1.75} />
                        {unreadNotifications > 0 && (
                          <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-danger text-white text-[9px] font-bold flex items-center justify-center">
                            {unreadNotifications > 9 ? "9+" : unreadNotifications}
                          </span>
                        )}
                      </Link>

                      <Dropdown
                        align="right"
                        header={
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-fg">{user.displayName || user.username}</p>
                            <p className="spec mt-0.5 truncate">@{user.username}</p>
                            <p className="spec mt-0.5 truncate text-fg-faint">{user.email}</p>
                          </div>
                        }
                        items={userMenuItems}
                        trigger={({ open, toggle }) => (
                          <button onClick={toggle} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 p-1.5 rounded-full hover:bg-white/5 transition-colors">
                            <Avatar
                              src={user.avatar}
                              fallback={(user.displayName || user.username)[0].toUpperCase()}
                              size="sm"
                            />
                            <ChevronDown size={14} className={`text-fg-muted transition-transform hidden sm:block ${open ? "rotate-180" : ""}`} />
                          </button>
                        )}
                      />
                    </>
                  ) : (
                    <Link href="/login" className="btn-primary px-6 py-2.5 text-sm">
                      Sign In
                    </Link>
                  )}
                </>
              )}

              <button onClick={() => setMenuOpen(!menuOpen)} className="lg:hidden p-2.5 rounded-full hover:bg-white/5 transition-colors text-fg-secondary" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden glass-strong border-t border-line animate-fade-in-up">
            <div className="px-4 py-4 space-y-1">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${pathname === link.href ? "bg-white/10 text-fg" : "text-fg-secondary hover:text-fg hover:bg-white/5"}`}>
                  {link.icon} {link.label}
                </Link>
              ))}
              {user && (
                <>
                  <div className="border-t border-line my-2" />
                  <Link href={`/profile/${user.username}`} className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-fg-secondary hover:text-fg hover:bg-white/5">
                    <User size={16} /> Profile
                  </Link>
                  <Link href="/notifications" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-fg-secondary hover:text-fg hover:bg-white/5">
                    <Bell size={16} /> Notifications
                  </Link>
                  <Link href="/saved" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-fg-secondary hover:text-fg hover:bg-white/5">
                    <Bookmark size={16} /> My Collections
                  </Link>
                  <Link href="/downloads" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-fg-secondary hover:text-fg hover:bg-white/5">
                    <Download size={16} /> My Downloads
                  </Link>
                  {user.isAdmin && (
                    <Link href="/admin" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-fg hover:bg-white/5">
                      <Shield size={16} /> Admin Panel
                    </Link>
                  )}
                </>
              )}
              {!user && (
                <Link href="/login" className="block px-4 py-3 text-sm btn-primary text-center mt-3">
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>

      {searchOpen && (
        <div className="fixed inset-0 z-[100] bg-bg/90 backdrop-blur-xl flex items-start justify-center pt-[15vh] animate-fade-in-up" onClick={(e) => { if (e.target === e.currentTarget) setSearchOpen(false); }}>
          <div className="w-full max-w-2xl px-4">
            <form onSubmit={handleSearch}>
              <div className="relative">
                <Search size={24} className="absolute left-6 top-1/2 -translate-y-1/2 text-fg-muted" strokeWidth={1.75} />
                <input type="text" autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search wallpapers..." className="w-full pl-16 pr-16 py-6 bg-white/5 border border-line rounded-panel text-xl text-fg placeholder:text-fg-faint focus:outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20 transition-all" />
                <button type="button" onClick={() => setSearchOpen(false)} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-xl hover:bg-white/10 text-fg-muted hover:text-fg transition">
                  <X size={24} />
                </button>
              </div>
            </form>
            <div className="mt-8">
              <p className="eyebrow mb-3 text-center">Popular Searches</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {["Nature", "Anime", "Space", "Dark", "AMOLED", "Cars", "Minimalist", "Cyberpunk", "4K", "Abstract"].map((tag) => (
                  <button key={tag} onClick={() => { router.push(`/search?q=${tag}`); setSearchOpen(false); }} className="px-4 py-2.5 rounded-full text-sm text-fg-secondary bg-white/5 border border-line hover:border-accent/40 hover:text-fg hover:bg-white/8 transition-all">
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <p className="spec text-center text-fg-faint mt-8">Press ESC to close</p>
          </div>
        </div>
      )}
    </>
  );
}
