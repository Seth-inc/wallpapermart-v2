import Link from "next/link";
import Image from "next/image";
import { Container } from "@/components/ui/Container";

const columns = [
  {
    heading: "Browse",
    links: [
      { label: "Explore", href: "/explore" },
      { label: "Categories", href: "/categories" },
      { label: "Collections", href: "/collections" },
      { label: "AI Gallery", href: "/ai-gallery" },
    ],
  },
  {
    heading: "Categories",
    links: [
      { label: "Nature", href: "/search?q=nature" },
      { label: "Abstract", href: "/search?q=abstract" },
      { label: "Dark & AMOLED", href: "/search?q=dark" },
      { label: "Space", href: "/search?q=space" },
    ],
  },
  {
    heading: "Platform",
    links: [
      { label: "Sign In", href: "/login" },
      { label: "Create Account", href: "/register" },
      { label: "About", href: "/about" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <Container className="py-20">
        {/* Large wordmark */}
        <div className="mb-16 flex items-center gap-3">
          <Image
            src="/logobig.png"
            alt="WallpaperMart"
            width={1966}
            height={742}
            className="h-12 w-auto"
          />
        </div>

        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <p className="text-sm leading-relaxed text-fg-secondary">
              Every screen deserves a perfect wallpaper. Free, high quality, no watermarks.
            </p>
            <p className="mt-4 text-sm text-fg-faint">
              © {new Date().getFullYear()} WallpaperMart
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.heading}>
              <h4 className="eyebrow mb-5">{col.heading}</h4>
              <ul className="space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-fg-secondary transition hover:text-fg">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-line pt-8 sm:flex-row">
          <p className="text-xs text-fg-faint">
            All wallpapers are free to use.
          </p>
          <div className="flex items-center gap-1 text-xs text-fg-faint">
            <span>Made with</span>
            <span className="text-fg-muted">♥</span>
            <span>for every screen</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
