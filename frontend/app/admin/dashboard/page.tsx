"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Target,
  Users,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle,
  Database,
  BarChart3,
  Clock,
  Terminal,
  Zap
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
    transition: { staggerChildren: 0.1 }
  }
};

const item = {
  hidden: { y: 20, opacity: 0 },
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
      <div className="space-y-8">
        <Skeleton className="h-20 w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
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
      {/* Header */}
      <motion.div variants={item} className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold font-heading text-white tracking-tight">
            시스템 <span className="gold-gradient bg-clip-text text-transparent">커맨드 센터</span>
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">AZAK 인프라스트럭처의 운영 상태 및 지표를 모니터링합니다.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" className="px-3 py-1 animate-pulse">
            <Activity className="w-3 h-3 mr-2" /> Live Node
          </Badge>
          <Badge variant="outline" className="text-slate-500 font-mono text-[10px] uppercase">
            Admin Protected
          </Badge>
        </div>
      </motion.div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "오늘의 예측", value: summary?.today_predictions || 0, sub: "Today", icon: Zap, color: "text-blue-400" },
          { label: "평균 신뢰도", value: `${summary?.average_confidence || 0}%`, sub: "Confidence", icon: Target, color: "text-emerald-400" },
          { label: "총 예측 건수", value: (summary?.total_predictions || 0).toLocaleString(), sub: "Total History", icon: Database, color: "text-purple-400" },
        ].map((kpi, i) => (
          <motion.div key={i} variants={item}>
            <Card className="bg-white/5 border-white/5 relative overflow-hidden group">
              <div className="p-6 relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{kpi.label}</p>
                  <p className={cn("text-3xl font-extrabold font-mono", kpi.color)}>{kpi.value}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                  <kpi.icon className={cn("w-6 h-6", kpi.color)} />
                </div>
              </div>
              <div className="absolute right-0 bottom-0 opacity-5 text-8xl font-black translate-y-8 translate-x-8">{kpi.sub[0]}</div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Prediction Distribution */}
        <motion.div variants={item}>
          <Card className="border-white/5 bg-slate-900/50 h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" /> 분석 알고리즘 방향 분포
              </CardTitle>
              <CardDescription>AI 모델이 판단한 최근 시장 센티먼트 비율</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 pt-4">
                {[
                  { label: "BULLISH", val: summary?.direction_distribution?.up || 0, icon: TrendingUp, color: "text-rose-500", bg: "bg-rose-500/10" },
                  { label: "BEARISH", val: summary?.direction_distribution?.down || 0, icon: TrendingDown, color: "text-blue-500", bg: "bg-blue-500/10" },
                  { label: "NEUTRAL", val: summary?.direction_distribution?.hold || 0, icon: Minus, color: "text-slate-400", bg: "bg-slate-400/10" }
                ].map((dist, i) => (
                  <div key={i} className={cn("p-4 rounded-xl flex flex-col items-center justify-center", dist.bg)}>
                    <dist.icon className={cn("w-6 h-6 mb-2", dist.color)} />
                    <p className={cn("text-2xl font-black font-mono", dist.color)}>{dist.val}%</p>
                    <p className="text-[10px] font-bold text-slate-500 uppercase mt-1">{dist.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* System Status */}
        <motion.div variants={item}>
          <Card className="border-white/5 bg-slate-900/50 h-full">
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-primary" /> 시스템 브로드캐스트
                </CardTitle>
                <Badge variant="success" className="text-[10px]">CRAWLER STABLE</Badge>
              </div>
              <CardDescription>전체 노드 데이터 동기화 상태</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center p-3 rounded-lg border border-white/5 bg-white/5">
                <span className="text-xs text-slate-400 font-bold uppercase">Total Market Signals</span>
                <span className="text-sm font-mono text-white font-extrabold">{(summary?.total_news || 0).toLocaleString()} <span className="text-slate-500 font-normal">NODES</span></span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg border border-white/5 bg-white/5">
                <span className="text-xs text-slate-400 font-bold uppercase">Realtime Sync (1h)</span>
                <span className="text-sm font-mono text-emerald-400 font-extrabold">{summary?.recent_news || 0} <span className="text-slate-500 font-normal">SIGNALS</span></span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg border border-white/5 bg-white/5">
                <span className="text-xs text-slate-400 font-bold uppercase">Uptime</span>
                <span className="text-sm font-mono text-white font-extrabold opacity-60">99.98%</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Force Runtime Update */}
      <motion.div variants={item}>
        <Card className="border-primary/20 bg-primary/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <RefreshCw className="w-32 h-32" />
          </div>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" /> 리포트 리밸런싱 및 강제 업데이트
            </CardTitle>
            <CardDescription>TTL 기반으로 노후화된 분석 데이터를 일괄 갱신합니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="w-full md:w-64 space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Refresh Interval (TTL)
                </label>
                <div className="relative">
                  <Input
                    type="number"
                    value={ttlHours}
                    onChange={(e) => setTtlHours(parseFloat(e.target.value))}
                    className="bg-white/5 border-white/10 pr-12 font-mono"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-500">HOURS</span>
                </div>
              </div>
              <Button
                onClick={handleForceUpdate}
                disabled={updating}
                className="w-full md:w-auto mt-auto gold-gradient text-slate-900 font-bold h-10 px-8 disabled:opacity-50"
              >
                {updating ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> RUNNING...</> : "FLUSH & UPDATE ALL"}
              </Button>
            </div>

            {updateResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-8 p-6 rounded-xl border border-primary/20 bg-white/5 grid grid-cols-2 md:grid-cols-4 gap-6"
              >
                {[
                  { label: "Total Target", val: updateResult.total_stocks, color: "text-slate-300" },
                  { label: "Stale Items", val: updateResult.stale_stocks, color: "text-amber-500" },
                  { label: "Success", val: updateResult.updated, color: "text-emerald-500" },
                  { label: "Failed", val: updateResult.failed, color: "text-rose-500" }
                ].map((res, i) => (
                  <div key={i} className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">{res.label}</p>
                    <p className={cn("text-2xl font-black font-mono", res.color)}>{res.val}</p>
                  </div>
                ))}
                <div className="col-span-full pt-4 border-t border-white/5 flex items-center gap-3 text-sm text-slate-400">
                  <AlertCircle className="w-4 h-4 text-primary" />
                  {updateResult.message}
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
