import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto rounded-card bg-gradient-to-br from-accent/15 to-accent-dim/10 flex items-center justify-center mb-6">
          <Compass size={30} className="text-accent" />
        </div>
        <h1 className="text-6xl font-bold tracking-tight text-fg mb-3">404</h1>
        <h2 className="text-xl font-semibold text-fg mb-2">Page not found</h2>
        <p className="text-fg-secondary text-sm mb-8">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link href="/" className="btn-primary px-6 py-3 rounded-full text-white text-sm font-medium inline-block">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
