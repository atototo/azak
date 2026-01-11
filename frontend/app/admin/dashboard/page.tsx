"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Target,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle,
  Database,
  BarChart3,
  Clock,
  Terminal,
  Zap,
  Server,
  Cpu,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface DashboardSummary {
  today_predictions: number;
  total_predictions: number;
  total_news: number;
  recent_news: number;
  average_confidence: number;
  direction_distribution: {
    up: number;
    down: number;
    hold: number;
  };
}

interface ForceUpdateResult {
  total_stocks: number;
  stale_stocks: number;
  updated: number;
  failed: number;
  message: string;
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

export default function AdminDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [updateResult, setUpdateResult] = useState<ForceUpdateResult | null>(null);
  const [ttlHours, setTtlHours] = useState(6.0);

  useEffect(() => {
    fetch("/api/dashboard/summary")
      .then((res) => res.json())
      .then((data) => {
        setSummary(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch dashboard summary:", err);
        setLoading(false);
      });
  }, []);

  const handleForceUpdate = async () => {
    setUpdating(true);
    setUpdateResult(null);

    try {
      const response = await fetch(`/api/reports/force-update?ttl_hours=${ttlHours}`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed");

      const result: ForceUpdateResult = await response.json();
      setUpdateResult(result);
    } catch (error) {
      console.error(error);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-3 gap-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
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
            <h1 className="text-xl font-bold text-primary">시스템 커맨드 센터</h1>
            <p className="text-xs text-muted-foreground mt-1">
              AZAK 인프라스트럭처 운영 상태 모니터링
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] px-2 py-1 bg-signal-buy/20 text-signal-buy font-bold flex items-center gap-1">
              <Activity className="w-3 h-3" /> LIVE
            </span>
            <span className="text-[9px] px-2 py-1 bg-secondary text-muted-foreground font-mono">
              ADMIN PROTECTED
            </span>
          </div>
        </div>
      </motion.div>

      {/* Primary KPIs */}
      <motion.div variants={item} className="terminal-grid grid-cols-3">
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-3.5 h-3.5 text-model-a" />
            <span className="data-label">오늘의 예측</span>
          </div>
          <p className="text-2xl font-bold font-mono text-model-a">
            {summary?.today_predictions || 0}
          </p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-3.5 h-3.5 text-signal-buy" />
            <span className="data-label">평균 신뢰도</span>
          </div>
          <p className="text-2xl font-bold font-mono text-signal-buy">
            {summary?.average_confidence || 0}%
          </p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Database className="w-3.5 h-3.5 text-model-b" />
            <span className="data-label">총 예측 건수</span>
          </div>
          <p className="text-2xl font-bold font-mono text-model-b">
            {(summary?.total_predictions || 0).toLocaleString()}
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Prediction Distribution */}
        <motion.div variants={item} className="terminal-card">
          <div className="terminal-header flex items-center gap-2">
            <BarChart3 className="w-3.5 h-3.5 text-primary" />
            <span>방향 분포</span>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-signal-buy/10 border border-signal-buy/30 text-center">
                <TrendingUp className="w-5 h-5 text-signal-buy mx-auto mb-2" />
                <p className="text-xl font-bold font-mono text-signal-buy">
                  {summary?.direction_distribution?.up || 0}%
                </p>
                <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">BULLISH</p>
              </div>
              <div className="p-3 bg-signal-sell/10 border border-signal-sell/30 text-center">
                <TrendingDown className="w-5 h-5 text-signal-sell mx-auto mb-2" />
                <p className="text-xl font-bold font-mono text-signal-sell">
                  {summary?.direction_distribution?.down || 0}%
                </p>
                <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">BEARISH</p>
              </div>
              <div className="p-3 bg-signal-hold/10 border border-signal-hold/30 text-center">
                <Minus className="w-5 h-5 text-signal-hold mx-auto mb-2" />
                <p className="text-xl font-bold font-mono text-signal-hold">
                  {summary?.direction_distribution?.hold || 0}%
                </p>
                <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">NEUTRAL</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* System Status */}
        <motion.div variants={item} className="terminal-card">
          <div className="terminal-header flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-primary" />
            <span>시스템 상태</span>
            <span className="ml-auto text-[9px] px-1.5 py-0.5 bg-signal-buy/20 text-signal-buy">
              STABLE
            </span>
          </div>
          <div className="p-3 space-y-2">
            <div className="flex justify-between items-center p-2 bg-secondary/50">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Total Market Signals</span>
              <span className="text-sm font-mono text-foreground font-bold">
                {(summary?.total_news || 0).toLocaleString()} <span className="text-muted-foreground font-normal">NODES</span>
              </span>
            </div>
            <div className="flex justify-between items-center p-2 bg-secondary/50">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Realtime Sync (1h)</span>
              <span className="text-sm font-mono text-signal-buy font-bold">
                {summary?.recent_news || 0} <span className="text-muted-foreground font-normal">SIGNALS</span>
              </span>
            </div>
            <div className="flex justify-between items-center p-2 bg-secondary/50">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Uptime</span>
              <span className="text-sm font-mono text-foreground font-bold opacity-60">99.98%</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Force Update */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 text-primary" />
          <span>리포트 강제 업데이트</span>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground mb-4">
            TTL 기반으로 노후화된 분석 데이터를 일괄 갱신합니다.
          </p>
          <div className="flex flex-col md:flex-row items-start md:items-end gap-4">
            <div className="space-y-1">
              <label className="data-label flex items-center gap-1">
                <Clock className="w-3 h-3" /> TTL (Hours)
              </label>
              <input
                type="number"
                value={ttlHours}
                onChange={(e) => setTtlHours(parseFloat(e.target.value))}
                className="w-32 px-3 py-2 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
              />
            </div>
            <button
              onClick={handleForceUpdate}
              disabled={updating}
              className={cn(
                "px-6 py-2 text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2",
                updating
                  ? "bg-secondary text-muted-foreground cursor-not-allowed"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            >
              {updating ? (
                <><RefreshCw className="w-4 h-4 animate-spin" /> RUNNING...</>
              ) : (
                "FLUSH & UPDATE ALL"
              )}
            </button>
          </div>

          {updateResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 bg-secondary/30 border border-border"
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Total Target</p>
                  <p className="text-xl font-bold font-mono text-foreground">{updateResult.total_stocks}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Stale Items</p>
                  <p className="text-xl font-bold font-mono text-signal-hold">{updateResult.stale_stocks}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Success</p>
                  <p className="text-xl font-bold font-mono text-signal-buy">{updateResult.updated}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Failed</p>
                  <p className="text-xl font-bold font-mono text-signal-sell">{updateResult.failed}</p>
                </div>
              </div>
              <div className="pt-3 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
                <AlertCircle className="w-4 h-4 text-primary" />
                {updateResult.message}
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
