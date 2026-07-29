import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-white/5 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center font-bold text-white text-sm">
                W
              </div>
              <span className="text-lg font-bold text-white">
                Wallpaper<span className="text-gradient">Mart</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every screen deserves a perfect wallpaper. Free, high quality, no watermarks.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Browse</h4>
            <ul className="space-y-2.5">
              <li><Link href="/explore" className="text-sm text-slate-400 hover:text-neon-blue transition">Explore</Link></li>
              <li><Link href="/categories" className="text-sm text-slate-400 hover:text-neon-blue transition">Categories</Link></li>
              <li><Link href="/collections" className="text-sm text-slate-400 hover:text-neon-blue transition">Collections</Link></li>
              <li><Link href="/ai-gallery" className="text-sm text-slate-400 hover:text-neon-blue transition">AI Gallery</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Categories</h4>
            <ul className="space-y-2.5">
              <li><Link href="/search?q=nature" className="text-sm text-slate-400 hover:text-neon-blue transition">Nature</Link></li>
              <li><Link href="/search?q=abstract" className="text-sm text-slate-400 hover:text-neon-blue transition">Abstract</Link></li>
              <li><Link href="/search?q=dark" className="text-sm text-slate-400 hover:text-neon-blue transition">Dark & AMOLED</Link></li>
              <li><Link href="/search?q=space" className="text-sm text-slate-400 hover:text-neon-blue transition">Space</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Platform</h4>
            <ul className="space-y-2.5">
              <li><Link href="/login" className="text-sm text-slate-400 hover:text-neon-blue transition">Sign In</Link></li>
              <li><Link href="/register" className="text-sm text-slate-400 hover:text-neon-blue transition">Create Account</Link></li>
              <li><Link href="/about" className="text-sm text-slate-400 hover:text-neon-blue transition">About</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} WallpaperMart. All wallpapers are free to use.
          </p>
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <span>Made with</span>
            <span className="text-red-500">♥</span>
            <span>for every screen</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
