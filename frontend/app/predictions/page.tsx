"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  History,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Bell,
  Newspaper,
  Filter,
} from "lucide-react";
import { format } from "date-fns";
import NewsImpact from "../components/NewsImpact";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface News {
  id: number;
  title: string;
  url: string;
  source: string;
  created_at: string;
  notified: boolean;
  stock_code: string | null;
  stock_name: string | null;
  prediction_direction: string | null;
  prediction_confidence: number | null;
  prediction_detail?: any | null;
  prediction?: any | null;
}

interface NewsResponse {
  items: News[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export default function PredictionsPage() {
  const [data, setData] = useState<NewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [notifiedFilter, setNotifiedFilter] = useState<string>("all");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      limit: "15",
      sort_by: "created_at",
      sort_order: "desc",
    });

    if (search) params.append("search", search);
    if (stockFilter) params.append("stock_code", stockFilter);
    if (notifiedFilter !== "all") {
      params.append("notified", notifiedFilter === "yes" ? "true" : "false");
    }

    fetch(`/api/news?${params}`)
      .then((res) => res.json())
      .then((data) => {
        setData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch news:", err);
        setLoading(false);
      });
  }, [page, search, stockFilter, notifiedFilter]);

  if (loading && !data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="terminal-card">
        <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-primary">예측 히스토리</h1>
            <p className="text-xs text-muted-foreground mt-1">AI 뉴스 분석 기반 예측 데이터</p>
          </div>
          <div className="text-[10px] font-mono text-muted-foreground">
            Total <span className="text-primary font-bold">{(data?.total || 0).toLocaleString()}</span> Records
          </div>
        </div>
      </div>

      {/* Filter Card */}
      <div className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-primary" />
          <span>필터</span>
        </div>
        <div className="p-3 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 space-y-1">
            <label className="data-label">검색</label>
            <div className="flex items-center gap-2 bg-secondary/50 px-2 py-1.5">
              <Search className="w-3.5 h-3.5 text-muted-foreground" />
              <input
                placeholder="제목 또는 내용..."
                className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="data-label">종목 코드</label>
            <input
              placeholder="005930"
              className="w-full bg-secondary/50 px-2 py-1.5 border-none outline-none text-sm font-mono placeholder:text-muted-foreground"
              value={stockFilter}
              onChange={e => { setStockFilter(e.target.value); setPage(1); }}
            />
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="data-label">상태</label>
            <div className="flex gap-1">
              {[
                { value: 'all', label: '전체' },
                { value: 'yes', label: '알림' },
                { value: 'no', label: '미추적' }
              ].map((opt) => (
                <button
                  key={opt.value}
                  className={cn(
                    "flex-1 px-2 py-1.5 text-xs font-medium transition-colors",
                    notifiedFilter === opt.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/50 text-muted-foreground hover:text-foreground"
                  )}
                  onClick={() => { setNotifiedFilter(opt.value); setPage(1); }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Newspaper className="w-3.5 h-3.5 text-primary" />
          <span>뉴스 피드</span>
          <span className="ml-auto text-[9px] opacity-60">{data?.items.length || 0}개 항목</span>
        </div>

        <div className="divide-y divide-border">
          <AnimatePresence mode="popLayout">
            {data?.items.map((news, i) => (
              <motion.div
                key={news.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: i * 0.02 }}
                className="p-3 hover:bg-secondary/30 transition-colors"
              >
                <div className="flex gap-3">
                  {/* Left: Direction indicator */}
                  <div className="flex-shrink-0 w-6 flex items-start justify-center pt-1">
                    {news.prediction_direction === 'up' && (
                      <ArrowUpRight className="w-4 h-4 text-signal-buy" />
                    )}
                    {news.prediction_direction === 'down' && (
                      <ArrowDownRight className="w-4 h-4 text-signal-sell" />
                    )}
                    {news.prediction_direction === 'hold' && (
                      <Minus className="w-4 h-4 text-signal-hold" />
                    )}
                    {!news.prediction_direction && (
                      <div className="w-4 h-4" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[10px] px-1.5 py-0.5 bg-secondary text-muted-foreground">
                        {news.source}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {format(new Date(news.created_at), "MM.dd HH:mm")}
                      </span>
                      {news.notified && (
                        <span className="text-[9px] px-1.5 py-0.5 bg-model-b/20 text-model-b flex items-center gap-0.5">
                          <Bell className="w-2.5 h-2.5" /> ALERT
                        </span>
                      )}
                      {news.stock_code && (
                        <Link href={`/stocks/${news.stock_code}`}>
                          <span className="text-[10px] px-1.5 py-0.5 bg-primary/20 text-primary font-medium hover:bg-primary/30 transition-colors">
                            {news.stock_name || news.stock_code}
                          </span>
                        </Link>
                      )}
                    </div>

                    <h3 className="text-sm font-medium leading-snug mb-2 line-clamp-2">
                      {news.title}
                    </h3>

                    {(news.prediction || news.prediction_detail) && (
                      <NewsImpact prediction={news.prediction || news.prediction_detail} />
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {data?.items.length === 0 && (
            <div className="p-12 text-center">
              <History className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">조회된 데이터가 없습니다</p>
            </div>
          )}
        </div>
      </div>

      {/* Pagination */}
      {data && data.pages > 1 && (
        <div className="terminal-card">
          <div className="p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[10px] text-muted-foreground font-mono">
              Page {page} / {data.pages} <span className="mx-2 opacity-30">|</span> Total {data.total.toLocaleString()}
            </p>
            <div className="flex items-center gap-1">
              <button
                disabled={page === 1}
                onClick={() => { setPage(p => Math.max(1, p - 1)); window.scrollTo(0, 0); }}
                className="px-2 py-1 text-xs bg-secondary hover:bg-secondary/80 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="w-3 h-3" /> 이전
              </button>
              <div className="flex gap-0.5">
                {[...Array(Math.min(5, data.pages))].map((_, i) => {
                  const p = i + 1;
                  return (
                    <button
                      key={p}
                      className={cn(
                        "w-7 h-7 text-xs font-mono",
                        page === p
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground hover:text-foreground"
                      )}
                      onClick={() => { setPage(p); window.scrollTo(0, 0); }}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
              <button
                disabled={page === data.pages}
                onClick={() => { setPage(p => Math.min(data.pages, p + 1)); window.scrollTo(0, 0); }}
                className="px-2 py-1 text-xs bg-secondary hover:bg-secondary/80 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
              >
                다음 <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
