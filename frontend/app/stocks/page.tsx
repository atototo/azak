"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  TrendingUp,
  Bell,
  Calendar,
  ChevronRight,
  BarChart3,
  Database,
  Activity,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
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
      staggerChildren: 0.02
    }
  }
};

const item = {
  hidden: { y: 10, opacity: 0 },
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
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-3 gap-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-3"
    >
      {/* Header */}
      <motion.div variants={item} className="terminal-card">
        <div className="p-4">
          <h1 className="text-xl font-bold text-primary">종목 분석</h1>
          <p className="text-xs text-muted-foreground mt-1">추적 중인 종목의 시장 동향과 AI 분석 지표</p>
        </div>
      </motion.div>

      {/* Stats row */}
      <motion.div variants={item} className="terminal-grid grid-cols-3">
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-3.5 h-3.5 text-model-a" />
            <span className="data-label">추적 종목</span>
          </div>
          <p className="text-2xl font-bold font-mono text-model-a">{stocks.length}</p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-3.5 h-3.5 text-signal-buy" />
            <span className="data-label">분석 동향</span>
          </div>
          <p className="text-2xl font-bold font-mono text-signal-buy">{totalNews.toLocaleString()}</p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Bell className="w-3.5 h-3.5 text-model-b" />
            <span className="data-label">AI 시그널</span>
          </div>
          <p className="text-2xl font-bold font-mono text-model-b">{totalNotifs.toLocaleString()}</p>
        </div>
      </motion.div>

      {/* Search area */}
      <motion.div variants={item} className="terminal-card">
        <div className="flex items-center gap-3 px-3 py-2">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="종목명 또는 티커로 검색..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              초기화
            </button>
          )}
        </div>
      </motion.div>

      {/* Stocks Table */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-primary" />
          <span>종목 리스트</span>
          <span className="ml-auto text-[9px] opacity-60">{filteredStocks.length}개 종목</span>
        </div>

        {/* Table Header */}
        <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <div className="col-span-4 sm:col-span-5">종목</div>
          <div className="col-span-3 sm:col-span-2 text-right">분석</div>
          <div className="col-span-3 sm:col-span-2 text-right">시그널</div>
          <div className="col-span-2 sm:col-span-3 text-right hidden sm:block">업데이트</div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-border max-h-[600px] overflow-y-auto">
          {filteredStocks.map((stock, i) => (
            <Link
              key={stock.stock_code}
              href={`/stocks/${stock.stock_code}`}
              className="grid grid-cols-12 gap-2 px-3 py-2.5 hover:bg-secondary/50 transition-colors group"
            >
              <div className="col-span-4 sm:col-span-5 flex items-center gap-2 min-w-0">
                <span className="font-mono text-[10px] text-muted-foreground w-5 flex-shrink-0">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                    {stock.stock_name}
                  </p>
                  <p className="text-[10px] text-muted-foreground font-mono">{stock.stock_code}</p>
                </div>
              </div>
              <div className="col-span-3 sm:col-span-2 flex items-center justify-end">
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-signal-buy" />
                  <span className="font-mono text-sm text-signal-buy">{stock.news_count}</span>
                </div>
              </div>
              <div className="col-span-3 sm:col-span-2 flex items-center justify-end">
                <div className="flex items-center gap-1">
                  <Bell className="w-3 h-3 text-model-b" />
                  <span className="font-mono text-sm text-model-b">{stock.notification_count}</span>
                </div>
              </div>
              <div className="col-span-2 sm:col-span-3 items-center justify-end gap-2 hidden sm:flex">
                <span className="text-[10px] text-muted-foreground font-mono">
                  {stock.latest_news_date
                    ? new Date(stock.latest_news_date).toLocaleDateString("ko-KR", { month: 'short', day: 'numeric' })
                    : '-'}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
              </div>
            </Link>
          ))}
        </div>

        {filteredStocks.length === 0 && (
          <div className="p-12 text-center">
            <Database className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">검색 결과가 없습니다</p>
            <button
              onClick={() => setSearch("")}
              className="mt-2 text-xs text-primary hover:underline"
            >
              필터 초기화
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
