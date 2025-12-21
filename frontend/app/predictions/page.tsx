"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  History,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Bell,
  Cookie
} from "lucide-react";
import { format } from "date-fns";
import NewsImpact from "../components/NewsImpact";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
      <div className="space-y-8">
        <Skeleton className="h-20 w-1/3" />
        <Skeleton className="h-40 w-full" />
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold font-heading text-white tracking-tight">
            예측 <span className="gold-gradient bg-clip-text text-transparent">히스토리</span>
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">AI가 뉴스 실시간 분석을 통해 예측한 모든 데이터입니다.</p>
        </div>
        <div className="text-right">
          <Badge variant="outline" className="text-slate-500 font-mono text-[10px] tracking-widest uppercase">
            Total {data?.total || 0} Records
          </Badge>
        </div>
      </div>

      {/* Modern Filter Card */}
      <Card className="bg-white/5 border-white/5 shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 right-0 p-4 opacity-5">
          <Filter className="w-20 h-20" />
        </div>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-5 space-y-2">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Search Keywords</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  placeholder="제목 또는 내용 검색..."
                  className="pl-10 bg-white/5 border-white/10"
                  value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1); }}
                />
              </div>
            </div>

            <div className="md:col-span-3 space-y-2">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Stock Code</label>
              <Input
                placeholder="Ex. 005930"
                className="bg-white/5 border-white/10"
                value={stockFilter}
                onChange={e => { setStockFilter(e.target.value); setPage(1); }}
              />
            </div>

            <div className="md:col-span-4 space-y-2">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Status Filter</label>
              <div className="flex gap-2">
                {['all', 'yes', 'no'].map((val) => (
                  <Button
                    key={val}
                    variant={notifiedFilter === val ? "default" : "outline"}
                    size="sm"
                    className={cn(
                      "flex-1 text-[10px] font-bold uppercase",
                      notifiedFilter === val && "gold-gradient text-slate-900 border-none"
                    )}
                    onClick={() => { setNotifiedFilter(val); setPage(1); }}
                  >
                    {val === 'all' ? 'All' : val === 'yes' ? 'Notified' : 'Untracked'}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Feed */}
      <div className="space-y-6">
        <AnimatePresence mode="popLayout">
          {data?.items.map((news, i) => (
            <motion.div
              key={news.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: i * 0.02 }}
            >
              <Card className="group border-white/5 bg-slate-900/50 hover:bg-slate-900 hover:border-primary/30 transition-all shadow-xl">
                <div className="p-6">
                  <div className="flex flex-col md:flex-row gap-6">
                    {/* Left: Metadata */}
                    <div className="md:w-48 space-y-3 flex flex-col items-start md:items-end md:text-right flex-shrink-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="border-white/10 bg-white/5 text-[10px]">{news.source}</Badge>
                        {news.notified && <Badge variant="info" className="text-[9px] uppercase"><Bell className="w-2 h-2 mr-1" /> Alert</Badge>}
                      </div>
                      <p className="text-[10px] font-bold text-slate-500 font-mono">
                        {format(new Date(news.created_at), "yyyy.MM.dd HH:mm")}
                      </p>
                      {news.stock_code && (
                        <Link href={`/stocks/${news.stock_code}`}>
                          <Badge variant="premium" className="font-bold cursor-pointer hover:scale-105 transition-transform">
                            {news.stock_name || news.stock_code}
                          </Badge>
                        </Link>
                      )}
                    </div>

                    {/* Right: Content & Detail */}
                    <div className="flex-1 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="text-xl font-bold text-white group-hover:text-primary transition-colors leading-snug">
                          {news.title}
                        </h3>
                        <div className="flex-shrink-0">
                          {news.prediction_direction === 'up' && <ArrowUpRight className="w-6 h-6 text-rose-500" />}
                          {news.prediction_direction === 'down' && <ArrowDownRight className="w-6 h-6 text-blue-500" />}
                          {news.prediction_direction === 'hold' && <Minus className="w-6 h-6 text-slate-500" />}
                        </div>
                      </div>

                      {(news.prediction || news.prediction_detail) && (
                        <NewsImpact prediction={news.prediction || news.prediction_detail} />
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        {data?.items.length === 0 && (
          <div className="p-20 text-center rounded-3xl border border-dashed border-white/10 bg-white/5">
            <History className="w-12 h-12 text-slate-700 mx-auto mb-4" />
            <p className="text-slate-400 text-lg font-medium">조회된 예측 데이터가 없습니다.</p>
          </div>
        )}
      </div>

      {/* Premium Pagination */}
      {data && data.pages > 1 && (
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t border-white/5">
          <p className="text-xs text-muted-foreground font-medium">
            Page {page} of {data.pages} <span className="mx-2 opacity-20">|</span> Total {data.total} Items
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => { setPage(p => Math.max(1, p - 1)); window.scrollTo(0, 0); }}
              className="border-white/10 bg-white/5"
            >
              <ChevronLeft className="w-4 h-4 mr-2" /> Previous
            </Button>
            <div className="flex gap-1">
              {[...Array(Math.min(5, data.pages))].map((_, i) => {
                const p = i + 1;
                return (
                  <Button
                    key={p}
                    variant={page === p ? "default" : "ghost"}
                    size="sm"
                    className={cn("w-8 h-8 p-0", page === p ? "gold-gradient text-slate-900 border-none" : "text-slate-500")}
                    onClick={() => { setPage(p); window.scrollTo(0, 0); }}
                  >
                    {p}
                  </Button>
                );
              })}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={page === data.pages}
              onClick={() => { setPage(p => Math.min(data.pages, p + 1)); window.scrollTo(0, 0); }}
              className="border-white/10 bg-white/5"
            >
              Next <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
