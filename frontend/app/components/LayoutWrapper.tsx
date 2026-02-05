"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/app/contexts/AuthContext";
import Sidebar from "./Sidebar";
import BetaNoticeBanner from "./BetaNoticeBanner";
import PredictionStatusBanner from "./PredictionStatusBanner";
import ViewLimitBanner from "./ViewLimitBanner";
import Footer from "./Footer";
import { cn } from "@/lib/utils";

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { loading, isAuthenticated } = useAuth();

  const isLoginPage = pathname === "/login";
  const isPreviewPage = pathname.startsWith("/preview/");

  // Public pages
  const isPublicPage =
    pathname === "/" ||
    pathname === "/stocks" ||
    pathname.startsWith("/stocks/") ||
    pathname === "/evaluations" ||
    pathname.startsWith("/evaluations/");

  const shouldShowSidebar = !isLoginPage && !isPreviewPage && (isAuthenticated || isPublicPage);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
          <p className="mt-6 text-lg font-medium text-muted-foreground animate-pulse">AZAK 로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {shouldShowSidebar && <Sidebar />}

      <main className={cn(
        "flex-1 flex flex-col min-w-0 transition-all duration-300",
        shouldShowSidebar ? "md:ml-0" : ""
      )}>
        {shouldShowSidebar && (
          <div className="w-full">
            <BetaNoticeBanner />
            <PredictionStatusBanner />
            <ViewLimitBanner />
          </div>
        )}

        <div className={cn(
          "flex-1 w-full",
          !isLoginPage && !isPreviewPage ? "p-4 md:p-6" : ""
        )}>
          {children}
        </div>

        {!isPreviewPage && <Footer />}
      </main>
    </div>
  );
}
