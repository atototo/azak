import type { Metadata } from "next";
import { Outfit, Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "./contexts/AuthContext";
import { ViewLimitProvider } from "./contexts/ViewLimitContext";
import LayoutWrapper from "./components/LayoutWrapper";
import DonationModal from "./components/DonationModal";
import { cn } from "@/lib/utils";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "아작 (주식 한입) | AI Portfolio & Market Insights",
  description: "시장을 아작아작 씹어먹는 AI 주식 분석 시스템",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" suppressHydrationWarning className="dark">
      <body className={cn(
        "min-h-screen bg-background font-sans antialiased selection:bg-accent/30",
        outfit.variable,
        inter.variable
      )}>
        <AuthProvider>
          <ViewLimitProvider>
            <LayoutWrapper>{children}</LayoutWrapper>
            <DonationModal />
          </ViewLimitProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
