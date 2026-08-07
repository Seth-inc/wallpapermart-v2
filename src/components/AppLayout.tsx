"use client";

import { ReactNode, useState } from "react";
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
  const { loading } = useAuth();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const noSidebarPages = ["/login", "/register", "/admin"];
  const shouldShowSidebar = showSidebar && !noSidebarPages.some(p => pathname.startsWith(p)) && !loading;

  return (
    <div className="min-h-screen">
      <Navbar />

      {shouldShowSidebar && (
        <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((c) => !c)} />
      )}

      {/* pt-20 clears the h-20 navbar; pl follows the fixed sidebar width */}
      <main
        className={`pt-20 transition-all duration-300 ${
          shouldShowSidebar ? (sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-[250px]") : ""
        }`}
      >
        {children}
      </main>

      {showFooter && <Footer />}
    </div>
  );
}
