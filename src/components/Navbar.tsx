"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Menu, X, User, LogOut, Shield, ChevronDown, Sparkles, Grid3X3, Layers, Compass, Bell } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
    setSearchOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  // Refresh the unread notification badge on mount and after navigation.
  // The endpoint returns unread: 0 for unauthenticated requests, so this
  // also clears the badge after logout.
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
    setUserMenuOpen(false);
    window.location.href = "/";
  };

  const navLinks = [
    { href: "/explore", label: "Explore", icon: <Compass size={16} /> },
    { href: "/categories", label: "Categories", icon: <Grid3X3 size={16} /> },
    { href: "/collections", label: "Collections", icon: <Layers size={16} /> },
    { href: "/ai-gallery", label: "AI Gallery", icon: <Sparkles size={16} />, highlight: true },
  ];

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 glass-strong">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-blue via-neon-purple to-neon-pink flex items-center justify-center font-bold text-white text-sm shadow-lg shadow-neon-purple/20 group-hover:shadow-neon-purple/40 transition-shadow">
                W
              </div>
              <span className="text-lg font-bold text-white hidden sm:block">
                Wallpaper<span className="text-gradient">Mart</span>
              </span>
            </Link>

            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                    pathname === link.href
                      ? "bg-white/10 text-white"
                      : link.highlight
                      ? "text-neon-blue hover:bg-neon-blue/10"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {link.highlight && <span className="w-1.5 h-1.5 rounded-full bg-neon-blue animate-pulse" />}
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => setSearchOpen(true)} className="p-2.5 rounded-xl hover:bg-white/5 transition-colors text-slate-300 hover:text-white" aria-label="Open search">
                <Search size={20} />
              </button>

              {!loading && (
                <>
                  {user ? (
                    <>
                      {/* Notifications */}
                      <Link href="/notifications" className="p-2.5 rounded-xl hover:bg-white/5 transition-colors text-slate-300 hover:text-white relative" aria-label={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ""}`}>
                        <Bell size={20} />
                        {unreadNotifications > 0 && (
                          <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                            {unreadNotifications > 9 ? "9+" : unreadNotifications}
                          </span>
                        )}
                      </Link>

                      <div className="relative" ref={userMenuRef}>
                        <button onClick={() => setUserMenuOpen(!userMenuOpen)} className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-white/5 transition-colors">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                            {user.avatar ? (
                              <Image
                                src={user.avatar}
                                alt=""
                                width={32}
                                height={32}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              (user.displayName || user.username)[0].toUpperCase()
                            )}
                          </div>
                          <span className="text-sm text-slate-300 hidden sm:block max-w-[100px] truncate">{user.displayName || user.username}</span>
                          <ChevronDown size={14} className={`text-slate-400 transition-transform hidden sm:block ${userMenuOpen ? "rotate-180" : ""}`} />
                        </button>

                        {userMenuOpen && (
                          <div className="absolute right-0 mt-2 w-64 glass-strong rounded-2xl overflow-hidden shadow-2xl shadow-black/50 border border-white/10 animate-fade-in-up">
                            <div className="px-5 py-4 border-b border-white/5 bg-white/3">
                              <p className="text-sm font-medium text-white truncate">{user.displayName || user.username}</p>
                              <p className="text-xs text-slate-500 truncate">@{user.username}</p>
                              <p className="text-[10px] text-slate-600 truncate mt-0.5">{user.email}</p>
                            </div>
                            <div className="py-1">
                              <Link href={`/profile/${user.username}`} className="flex items-center gap-3 px-5 py-3 text-sm text-slate-300 hover:bg-white/5 transition-colors">
                                <User size={16} /> My Profile
                              </Link>
                              <Link href="/notifications" className="flex items-center gap-3 px-5 py-3 text-sm text-slate-300 hover:bg-white/5 transition-colors">
                                <Bell size={16} /> Notifications
                                {unreadNotifications > 0 && (
                                  <span className="ml-auto px-1.5 py-0.5 rounded-full bg-red-500 text-[10px] text-white">{unreadNotifications}</span>
                                )}
                              </Link>
                              <Link href="/saved" className="flex items-center gap-3 px-5 py-3 text-sm text-slate-300 hover:bg-white/5 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
                                My Collections
                              </Link>
                              <Link href="/downloads" className="flex items-center gap-3 px-5 py-3 text-sm text-slate-300 hover:bg-white/5 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                                My Downloads
                              </Link>
                              {user.isAdmin && (
                                <Link href="/admin" className="flex items-center gap-3 px-5 py-3 text-sm text-neon-blue hover:bg-white/5 transition-colors">
                                  <Shield size={16} /> Admin Panel
                                </Link>
                              )}
                              <Link href="/settings" className="flex items-center gap-3 px-5 py-3 text-sm text-slate-300 hover:bg-white/5 transition-colors border-t border-white/5">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                                Settings
                              </Link>
                            </div>
                            <div className="border-t border-white/5">
                              <button onClick={handleLogout} className="flex items-center gap-3 px-5 py-3 text-sm text-red-400 hover:bg-white/5 transition-colors w-full">
                                <LogOut size={16} /> Sign Out
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <Link href="/login" className="btn-primary px-5 py-2.5 rounded-xl text-sm font-medium text-white">
                      Sign In
                    </Link>
                  )}
                </>
              )}

              <button onClick={() => setMenuOpen(!menuOpen)} className="lg:hidden p-2.5 rounded-xl hover:bg-white/5 transition-colors text-slate-300" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden glass-strong border-t border-white/5 animate-fade-in-up">
            <div className="px-4 py-4 space-y-1">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${pathname === link.href ? "bg-white/10 text-white" : link.highlight ? "text-neon-blue" : "text-slate-300 hover:text-white hover:bg-white/5"}`}>
                  {link.icon} {link.label}
                </Link>
              ))}
              {user && (
                <>
                  <div className="border-t border-white/5 my-2" />
                  <Link href={`/profile/${user.username}`} className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-slate-300 hover:text-white hover:bg-white/5">
                    <User size={16} /> Profile
                  </Link>
                  <Link href="/notifications" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-slate-300 hover:text-white hover:bg-white/5">
                    <Bell size={16} /> Notifications
                  </Link>
                  <Link href="/saved" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-slate-300 hover:text-white hover:bg-white/5">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
                    My Collections
                  </Link>
                  <Link href="/downloads" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-slate-300 hover:text-white hover:bg-white/5">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                    My Downloads
                  </Link>
                  {user.isAdmin && (
                    <Link href="/admin" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-neon-blue hover:bg-white/5">
                      <Shield size={16} /> Admin Panel
                    </Link>
                  )}
                </>
              )}
              {!user && (
                <Link href="/login" className="block px-4 py-3 text-sm text-white btn-primary rounded-xl text-center mt-3">
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>

      {searchOpen && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-start justify-center pt-[15vh] animate-fade-in-up" onClick={(e) => { if (e.target === e.currentTarget) setSearchOpen(false); }}>
          <div className="w-full max-w-2xl px-4">
            <form onSubmit={handleSearch}>
              <div className="relative">
                <Search size={24} className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search wallpapers..." className="w-full pl-16 pr-16 py-6 bg-white/5 border border-white/10 rounded-2xl text-xl text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 focus:ring-2 focus:ring-neon-blue/20 transition-all" />
                <button type="button" onClick={() => setSearchOpen(false)} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition">
                  <X size={24} />
                </button>
              </div>
            </form>
            <div className="mt-8">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-3 text-center">Popular Searches</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {["Nature", "Anime", "Space", "Dark", "AMOLED", "Cars", "Minimalist", "Cyberpunk", "4K", "Abstract"].map((tag) => (
                  <button key={tag} onClick={() => { router.push(`/search?q=${tag}`); setSearchOpen(false); }} className="px-4 py-2.5 rounded-xl text-sm text-slate-300 bg-white/5 border border-white/10 hover:border-neon-blue/30 hover:text-white hover:bg-white/8 transition-all">
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-center text-slate-600 text-xs mt-8">Press ESC to close</p>
          </div>
        </div>
      )}
    </>
  );
}
