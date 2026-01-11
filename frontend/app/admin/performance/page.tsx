"use client";

import { useEffect, useState } from "react";
import {
  Trophy,
  Clock,
  CheckCircle2,
  TrendingUp,
  Cpu,
  Calendar,
  Activity,
  Target,
  Medal,
  BarChart3,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface DashboardData {
  today_queue_count: number;
  today_evaluated_count: number;
  models: Array<{
    model_id: number;
    model_name: string;
    avg_score: number;
    avg_achieved_rate: number;
    total_predictions: number;
  }>;
  recent_trend: Array<{
    date: string;
    model_id: number;
    model_name: string;
    avg_score: number;
  }>;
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

export default function PerformanceDashboard() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await fetch("/api/evaluations/dashboard");
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setDashboard({
        today_queue_count: data.today_queue_count || 0,
        today_evaluated_count: data.today_evaluated_count || 0,
        models: Array.isArray(data.models) ? data.models : [],
        recent_trend: Array.isArray(data.recent_trend) ? data.recent_trend : [],
      });
    } catch (error) {
      console.error("Failed to load dashboard:", error);
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-2 gap-3">
          {[...Array(2)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="terminal-card p-12 text-center">
        <BarChart3 className="w-12 h-12 text-signal-sell/30 mx-auto mb-4" />
        <p className="text-signal-sell font-medium">데이터를 불러올 수 없습니다</p>
      </div>
    );
  }

  // 트렌드 데이터를 날짜별로 그룹화
  const trendByDate = (dashboard.recent_trend || []).reduce((acc, item) => {
    if (!acc[item.date]) {
      acc[item.date] = [];
    }
    acc[item.date].push(item);
    return acc;
  }, {} as Record<string, Array<{date: string; model_id: number; model_name: string; avg_score: number}>>);

  const sortedDates = Object.keys(trendByDate).sort().reverse().slice(0, 10);

  const getRankIcon = (index: number) => {
    if (index === 0) return <Medal className="w-5 h-5 text-yellow-500" />;
    if (index === 1) return <Medal className="w-5 h-5 text-gray-400" />;
    if (index === 2) return <Medal className="w-5 h-5 text-amber-600" />;
    return <span className="w-5 h-5 flex items-center justify-center text-xs text-muted-foreground font-mono">{index + 1}</span>;
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-3"
    >
      {/* Header */}
      <motion.div variants={item} className="terminal-card">
        <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-primary flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              모델 성능 대시보드
            </h1>
            <p className="text-xs text-muted-foreground mt-1">최근 30일 모델 평가 성능 분석</p>
          </div>
          <div className="text-[10px] font-mono text-muted-foreground">
            Last Updated: {new Date().toLocaleString('ko-KR')}
          </div>
        </div>
      </motion.div>

      {/* Summary Cards */}
      <motion.div variants={item} className="terminal-grid grid-cols-2">
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-3.5 h-3.5 text-model-a" />
            <span className="data-label">오늘의 평가 대기</span>
          </div>
          <p className="text-3xl font-bold font-mono text-model-a">
            {dashboard.today_queue_count}
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">처리 대기 중인 예측</p>
        </div>

        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-signal-buy" />
            <span className="data-label">오늘 평가 완료</span>
          </div>
          <p className="text-3xl font-bold font-mono text-signal-buy">
            {dashboard.today_evaluated_count}
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">금일 처리 완료</p>
        </div>
      </motion.div>

      {/* Model Leaderboard */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Trophy className="w-3.5 h-3.5 text-primary" />
          <span>모델 리더보드 (최근 30일)</span>
          <span className="ml-auto text-[9px] opacity-60">{dashboard.models.length}개 모델</span>
        </div>

        {dashboard.models.length === 0 ? (
          <div className="p-12 text-center">
            <Cpu className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">평가 데이터가 없습니다</p>
          </div>
        ) : (
          <>
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <div className="col-span-1">순위</div>
              <div className="col-span-4">모델</div>
              <div className="col-span-2 text-right">평균 점수</div>
              <div className="col-span-3 text-right">목표가 달성률</div>
              <div className="col-span-2 text-right">총 예측</div>
            </div>

            {/* Table Body */}
            <div className="divide-y divide-border">
              {dashboard.models.map((model, index) => (
                <motion.div
                  key={model.model_id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.03 }}
                  className={cn(
                    "grid grid-cols-12 gap-2 px-3 py-3 items-center transition-colors hover:bg-secondary/30",
                    index === 0 && "bg-yellow-500/5"
                  )}
                >
                  {/* Rank */}
                  <div className="col-span-1 flex items-center justify-center">
                    {getRankIcon(index)}
                  </div>

                  {/* Model Name */}
                  <div className="col-span-4">
                    <p className="text-sm font-medium">{model.model_name}</p>
                  </div>

                  {/* Avg Score */}
                  <div className="col-span-2 text-right">
                    <span className="font-mono font-bold text-model-a">
                      {model.avg_score.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-muted-foreground ml-1">/100</span>
                  </div>

                  {/* Achievement Rate */}
                  <div className="col-span-3 text-right">
                    <span className={cn(
                      "font-mono font-bold",
                      model.avg_achieved_rate >= 50 ? "text-signal-buy" : "text-signal-sell"
                    )}>
                      {model.avg_achieved_rate.toFixed(1)}%
                    </span>
                  </div>

                  {/* Total Predictions */}
                  <div className="col-span-2 text-right">
                    <span className="font-mono text-muted-foreground">
                      {model.total_predictions.toLocaleString()}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}
      </motion.div>

      {/* Recent Trend */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <TrendingUp className="w-3.5 h-3.5 text-primary" />
          <span>최근 성능 트렌드 (최근 10일)</span>
          <span className="ml-auto text-[9px] opacity-60">{sortedDates.length}일</span>
        </div>

        {sortedDates.length === 0 ? (
          <div className="p-12 text-center">
            <Activity className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">트렌드 데이터가 없습니다</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {sortedDates.map((date, dateIndex) => (
              <motion.div
                key={date}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: dateIndex * 0.05 }}
                className="p-3"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Calendar className="w-3.5 h-3.5 text-primary" />
                  <span className="text-sm font-mono font-medium">{date}</span>
                  <span className="text-[10px] text-muted-foreground">
                    ({trendByDate[date].length} 모델)
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {trendByDate[date].map((trendItem) => (
                    <div
                      key={trendItem.model_id}
                      className="flex items-center justify-between p-2 bg-secondary/30 hover:bg-secondary/50 transition-colors"
                    >
                      <span className="text-xs text-muted-foreground truncate">
                        {trendItem.model_name}
                      </span>
                      <span className={cn(
                        "text-sm font-mono font-bold",
                        trendItem.avg_score >= 70 ? "text-signal-buy" :
                        trendItem.avg_score >= 50 ? "text-signal-hold" : "text-signal-sell"
                      )}>
                        {trendItem.avg_score.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
