"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";

interface AppLayoutProps {
  children: ReactNode;
  showSidebar?: boolean;
  showFooter?: boolean;
}

export default function AppLayout({ children, showSidebar = true, showFooter = true }: AppLayoutProps) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  const noSidebarPages = ["/login", "/register", "/admin"];
  const shouldShowSidebar = showSidebar && !noSidebarPages.some(p => pathname.startsWith(p)) && !loading;

  return (
    <div className="min-h-screen">
      <Navbar />
      
      {shouldShowSidebar && <Sidebar />}

      <main className={`pt-16 ${shouldShowSidebar && user ? "lg:pl-[250px]" : ""} transition-all duration-300`}>
        {children}
      </main>

      {showFooter && <Footer />}
    </div>
  );
}
