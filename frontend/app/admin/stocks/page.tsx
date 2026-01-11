"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  X,
  Power,
  PowerOff,
  Trash2,
  Link2,
  Filter,
  TrendingUp,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Stock {
  id: number;
  code: string;
  name: string;
  priority: number;
  is_active: boolean;
}

interface StockListResponse {
  total: number;
  stocks: Stock[];
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.03 }
  }
};

const item = {
  hidden: { y: 10, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

export default function AdminStocksPage() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newStock, setNewStock] = useState({ code: "", name: "" });
  const [filterActive, setFilterActive] = useState<boolean | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchStocks = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterActive !== null) params.append("is_active", filterActive.toString());

      const url = `/api/admin/stocks${params.toString() ? `?${params.toString()}` : ""}`;
      const res = await fetch(url);

      if (!res.ok) throw new Error("종목 목록을 가져올 수 없습니다");

      const data: StockListResponse = await res.json();
      setStocks(data.stocks);
      setError(null);
    } catch (err: any) {
      console.error("Failed to fetch stocks:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStocks();
  }, [filterActive]);

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/stocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStock),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "종목 추가 실패");
      }

      setNewStock({ code: "", name: "" });
      setShowAddForm(false);
      fetchStocks();
      alert("종목이 추가되었습니다");
    } catch (err: any) {
      alert(`추가 실패: ${err.message}`);
    }
  };

  const handleToggleActive = async (stock: Stock) => {
    try {
      const res = await fetch(`/api/admin/stocks/${stock.code}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !stock.is_active }),
      });

      if (!res.ok) throw new Error("상태 변경 실패");
      fetchStocks();
    } catch (err: any) {
      alert(`상태 변경 실패: ${err.message}`);
    }
  };

  const handleDeleteStock = async (stock: Stock) => {
    if (!confirm(`${stock.name} (${stock.code})를 비활성화하시겠습니까?`)) return;

    try {
      const res = await fetch(`/api/admin/stocks/${stock.code}`, { method: "DELETE" });
      if (!res.ok) throw new Error("삭제 실패");
      fetchStocks();
      alert("종목이 비활성화되었습니다");
    } catch (err: any) {
      alert(`삭제 실패: ${err.message}`);
    }
  };

  const handleCreatePreviewLink = async (stock: Stock) => {
    try {
      const res = await fetch("/api/admin/preview-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock_code: stock.code }),
      });

      if (!res.ok) throw new Error("링크 생성 실패");

      const data = await res.json();
      const fullUrl = `${window.location.origin}/public/${data.link_id}`;
      await navigator.clipboard.writeText(fullUrl);
      alert(`홍보 링크가 생성되었습니다!\n\n${fullUrl}\n\n클립보드에 복사되었습니다.`);
    } catch (err: any) {
      alert(`링크 생성 실패: ${err.message}`);
    }
  };

  const filteredStocks = stocks.filter((stock) => {
    const matchesSearch =
      stock.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stock.code.includes(searchQuery.toUpperCase());
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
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
        <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-primary">종목 관리</h1>
            <p className="text-xs text-muted-foreground mt-1">종목 추가, 수정, 삭제</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="px-3 py-1.5 text-xs bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            >
              ← 대시보드
            </Link>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className={cn(
                "px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1",
                showAddForm
                  ? "bg-secondary text-muted-foreground"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            >
              {showAddForm ? <><X className="w-3 h-3" /> 취소</> : <><Plus className="w-3 h-3" /> 종목 추가</>}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Error */}
      {error && (
        <motion.div variants={item} className="p-3 bg-signal-sell/10 border border-signal-sell/30 text-signal-sell text-sm">
          {error}
        </motion.div>
      )}

      {/* Add Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="terminal-card">
              <div className="terminal-header flex items-center gap-2">
                <Plus className="w-3.5 h-3.5 text-primary" />
                <span>새 종목 추가</span>
              </div>
              <form onSubmit={handleAddStock} className="p-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="data-label">종목 코드 (6자리)</label>
                    <input
                      type="text"
                      maxLength={6}
                      pattern="[0-9A-Z]{6}"
                      value={newStock.code}
                      onChange={(e) => setNewStock({ ...newStock, code: e.target.value.toUpperCase() })}
                      placeholder="005930"
                      required
                      className="w-full px-2 py-1.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">종목명</label>
                    <input
                      type="text"
                      value={newStock.name}
                      onChange={(e) => setNewStock({ ...newStock, name: e.target.value })}
                      placeholder="삼성전자"
                      required
                      className="w-full px-2 py-1.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full px-4 py-1.5 bg-signal-buy text-white text-xs font-bold uppercase tracking-wider hover:bg-signal-buy/90 transition-colors"
                    >
                      추가
                    </button>
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">
                  활성화된 종목은 하루 3회 자동 분석 리포트를 받습니다
                </p>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-primary" />
          <span>필터</span>
        </div>
        <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="data-label">검색</label>
            <div className="flex items-center gap-2 bg-secondary/50 px-2 py-1.5">
              <Search className="w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="종목명 또는 코드..."
                className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="data-label">활성화 상태</label>
            <div className="flex gap-1">
              {[
                { value: null, label: '전체' },
                { value: true, label: '활성화' },
                { value: false, label: '비활성화' }
              ].map((opt) => (
                <button
                  key={String(opt.value)}
                  className={cn(
                    "flex-1 px-2 py-1.5 text-xs font-medium transition-colors",
                    filterActive === opt.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/50 text-muted-foreground hover:text-foreground"
                  )}
                  onClick={() => setFilterActive(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stocks Table */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <TrendingUp className="w-3.5 h-3.5 text-primary" />
          <span>종목 목록</span>
          <span className="ml-auto text-[9px] opacity-60">
            {filteredStocks.length}개 / 전체 {stocks.length}개
          </span>
        </div>

        {/* Table Header */}
        <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <div className="col-span-2">코드</div>
          <div className="col-span-4">종목명</div>
          <div className="col-span-2">상태</div>
          <div className="col-span-4 text-right">액션</div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-border">
          {filteredStocks.length === 0 ? (
            <div className="p-12 text-center">
              <TrendingUp className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                {searchQuery ? "검색 결과가 없습니다" : "등록된 종목이 없습니다"}
              </p>
            </div>
          ) : (
            filteredStocks.map((stock, i) => (
              <motion.div
                key={stock.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                className={cn(
                  "grid grid-cols-12 gap-2 px-3 py-3 items-center transition-colors",
                  stock.is_active ? "hover:bg-secondary/30" : "opacity-50"
                )}
              >
                <div className="col-span-2">
                  <span className="text-sm font-mono text-foreground">{stock.code}</span>
                </div>
                <div className="col-span-4">
                  <span className="text-sm font-medium text-foreground">{stock.name}</span>
                </div>
                <div className="col-span-2">
                  <button
                    onClick={() => handleToggleActive(stock)}
                    className={cn(
                      "text-[10px] px-2 py-1 font-bold transition-colors flex items-center gap-1",
                      stock.is_active
                        ? "bg-signal-buy/20 text-signal-buy hover:bg-signal-buy/30"
                        : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                    )}
                  >
                    {stock.is_active ? (
                      <><Power className="w-3 h-3" /> ACTIVE</>
                    ) : (
                      <><PowerOff className="w-3 h-3" /> INACTIVE</>
                    )}
                  </button>
                </div>
                <div className="col-span-4 flex items-center justify-end gap-1">
                  <button
                    onClick={() => handleCreatePreviewLink(stock)}
                    className="px-2 py-1 text-[10px] bg-model-a/10 text-model-a hover:bg-model-a/20 transition-colors flex items-center gap-1"
                  >
                    <Link2 className="w-3 h-3" /> 링크
                  </button>
                  <button
                    onClick={() => handleDeleteStock(stock)}
                    className="w-7 h-7 flex items-center justify-center text-signal-sell/60 hover:text-signal-sell hover:bg-signal-sell/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
