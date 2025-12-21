"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  TrendingUp,
  MessageSquare,
  Bell,
  Calendar,
  ChevronRight,
  BarChart3,
  Cookie
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface StockSummary {
  stock_code: string;
  stock_name: string;
  news_count: number;
  notification_count: number;
  latest_news_date: string | null;
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const item = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

export default function StocksPage() {
  const [stocks, setStocks] = useState<StockSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/stocks/summary")
      .then((res) => res.json())
      .then((data) => {
        setStocks(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch stocks:", err);
        setStocks([]);
        setLoading(false);
      });
  }, []);

  const filteredStocks = stocks.filter(
    (stock) =>
      stock.stock_name.toLowerCase().includes(search.toLowerCase()) ||
      stock.stock_code.includes(search)
  );

  const totalNews = stocks.reduce((sum, s) => sum + s.news_count, 0);
  const totalNotifs = stocks.reduce((sum, s) => sum + s.notification_count, 0);

  if (loading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-20 w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <Skeleton className="h-12 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      <motion.div variants={item}>
        <h1 className="text-4xl font-extrabold font-heading text-white tracking-tight">
          종목 인사이트 <span className="gold-gradient bg-clip-text text-transparent">탐색</span>
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">전체 종목의 시장 동향과 AI 분석 지표를 확인하세요.</p>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "추적 종목", value: stocks.length, sub: "Coverage", icon: BarChart3, color: "text-blue-400" },
          { label: "분석 동향", value: totalNews.toLocaleString(), sub: "Total News", icon: MessageSquare, color: "text-emerald-400" },
          { label: "AI 시그널", value: totalNotifs.toLocaleString(), sub: "Total Alerts", icon: Bell, color: "text-purple-400" },
        ].map((stat, i) => (
          <motion.div key={i} variants={item}>
            <Card className="bg-white/5 border-white/5 relative overflow-hidden group">
              <div className="p-6 relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">{stat.label}</p>
                  <p className={cn("text-3xl font-extrabold font-mono", stat.color)}>{stat.value}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <stat.icon className={cn("w-6 h-6", stat.color)} />
                </div>
              </div>
              <div className="absolute right-0 bottom-0 opacity-10 font-bold text-6xl translate-y-4 translate-x-4 rotate-12 transition-transform group-hover:scale-150">
                {stat.sub[0]}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Search area */}
      <motion.div variants={item} className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground transition-colors group-focus-within:text-primary" />
        <Input
          type="text"
          placeholder="종목명 또는 티커로 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-12 h-14 bg-white/5 border-white/10 text-lg hover:bg-white/10 transition-all focus:ring-primary/20"
        />
      </motion.div>

      {/* Stocks grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStocks.map((stock) => (
          <motion.div key={stock.stock_code} variants={item}>
            <Link href={`/stocks/${stock.stock_code}`}>
              <Card className="overflow-hidden hover:border-primary/50 transition-all group bg-slate-900/50 hover:bg-slate-900 shadow-xl">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h3 className="text-xl font-bold text-white group-hover:text-primary transition-colors">{stock.stock_name}</h3>
                      <p className="text-xs text-slate-500 font-mono tracking-wider">{stock.stock_code}</p>
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-primary" />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2 text-slate-400">
                        <TrendingUp className="w-4 h-4 text-blue-400" />
                        <span>시장 동향 분석</span>
                      </div>
                      <span className="font-bold text-blue-400">{stock.news_count}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2 text-slate-400">
                        <Bell className="w-4 h-4 text-purple-400" />
                        <span>AI 인사이트 알림</span>
                      </div>
                      <span className="font-bold text-purple-400">{stock.notification_count}</span>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-3 bg-white/5 border-t border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-tighter text-slate-500">
                    <Calendar className="w-3 h-3" />
                    <span>Last Updated</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">
                    {stock.latest_news_date ? new Date(stock.latest_news_date).toLocaleDateString("ko-KR") : 'N/A'}
                  </span>
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {filteredStocks.length === 0 && (
        <motion.div variants={item} className="p-20 text-center rounded-3xl border border-dashed border-white/10 bg-white/5">
          <Cookie className="w-12 h-12 text-slate-700 mx-auto mb-4" />
          <p className="text-slate-400 text-lg font-medium">검색 결과가 발견되지 않았습니다.</p>
          <Button variant="link" onClick={() => setSearch("")} className="mt-2">필터 초기화</Button>
        </motion.div>
      )}
    </motion.div>
  );
}
