"use client";

import { useState, useEffect } from "react";
import {
  Trophy,
  Target,
  TrendingUp,
  Brain,
  FileText,
  Search,
  ChevronRight,
  Award,
  BarChart3,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface ModelScore {
  model_name: string;
  count: number;
  avg_total: number;
  avg_target_accuracy: number;
  avg_direction: number;
  avg_reasoning: number;
  avg_clarity: number;
}

interface RecentEvaluation {
  id: number;
  report_id: number;
  stock_code: string;
  stock_name: string;
  model_name: string;
  total_score: number;
  target_accuracy_score: number;
  direction_score: number;
  reasoning_score: number;
  clarity_score: number;
  eval_base_date: string;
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

const rankEmoji = (rank: number) => {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `${rank}`;
};

const scoreColor = (score: number) => {
  if (score >= 80) return "text-signal-buy";
  if (score >= 60) return "text-primary";
  if (score >= 40) return "text-yellow-500";
  return "text-signal-sell";
};

export default function EvaluationsPage() {
  const [modelScores, setModelScores] = useState<ModelScore[]>([]);
  const [recentEvals, setRecentEvals] = useState<RecentEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"leaderboard" | "detail" | "recent">("leaderboard");

  const fetchData = async () => {
    try {
      const [scoresRes, recentRes] = await Promise.all([
        fetch("/api/evaluations/model-scores"),
        fetch("/api/evaluations/recent?limit=20"),
      ]);

      if (scoresRes.ok) {
        const scores = await scoresRes.json();
        setModelScores(scores);
      }

      if (recentRes.ok) {
        const recent = await recentRes.json();
        setRecentEvals(recent);
      }
    } catch (error) {
      console.error("데이터 조회 실패:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredRecent = recentEvals.filter(
    (e) =>
      e.stock_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.stock_code?.includes(searchQuery)
  );

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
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
            <h1 className="text-xl font-bold text-primary flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              모델 평가 리더보드
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              AI 모델별 예측 성능 벤치마크 (100점 만점)
            </p>
          </div>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="종목 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-2 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors w-full sm:w-48"
            />
          </div>
        </div>
      </motion.div>

      {/* Stats Row */}
      <motion.div variants={item} className="terminal-grid grid-cols-2 sm:grid-cols-4">
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Award className="w-3.5 h-3.5 text-signal-buy" />
            <span className="data-label">1위 모델</span>
          </div>
          <p className="text-lg font-bold font-mono text-signal-buy truncate">
            {modelScores[0]?.model_name || "-"}
          </p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-3.5 h-3.5 text-model-a" />
            <span className="data-label">최고 점수</span>
          </div>
          <p className="text-lg font-bold font-mono text-model-a">
            {modelScores[0]?.avg_total?.toFixed(1) || "0"}점
          </p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-3.5 h-3.5 text-model-b" />
            <span className="data-label">평가 모델</span>
          </div>
          <p className="text-lg font-bold font-mono text-model-b">
            {modelScores.length}개
          </p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="w-3.5 h-3.5 text-primary" />
            <span className="data-label">총 평가</span>
          </div>
          <p className="text-lg font-bold font-mono text-primary">
            {modelScores.reduce((acc, m) => acc + m.count, 0)}건
          </p>
        </div>
      </motion.div>

      {/* Tabs (Mobile) */}
      <motion.div variants={item} className="sm:hidden flex border-b border-border">
        {[
          { key: "leaderboard", label: "리더보드", icon: Trophy },
          { key: "detail", label: "상세점수", icon: BarChart3 },
          { key: "recent", label: "최근평가", icon: FileText },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={cn(
              "flex-1 py-2 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition-colors",
              activeTab === tab.key
                ? "text-primary border-b-2 border-primary"
                : "text-muted-foreground"
            )}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </motion.div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Leaderboard */}
        <motion.div
          variants={item}
          className={cn(
            "terminal-card lg:col-span-1",
            activeTab !== "leaderboard" && "hidden sm:block"
          )}
        >
          <div className="terminal-header flex items-center gap-2">
            <Trophy className="w-3.5 h-3.5 text-primary" />
            <span>모델 순위</span>
          </div>

          <div className="divide-y divide-border">
            {modelScores.map((model, i) => (
              <div
                key={model.model_name}
                className="px-3 py-3 flex items-center gap-3 hover:bg-secondary/30 transition-colors"
              >
                <span className="text-xl w-8 text-center">{rankEmoji(i + 1)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{model.model_name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {model.count}개 평가
                  </p>
                </div>
                <div className="text-right">
                  <p className={cn("text-lg font-bold font-mono", scoreColor(model.avg_total))}>
                    {model.avg_total.toFixed(1)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">/ 100</p>
                </div>
              </div>
            ))}

            {modelScores.length === 0 && (
              <div className="p-8 text-center text-muted-foreground">
                <Trophy className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">평가 데이터 없음</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Detail Scores */}
        <motion.div
          variants={item}
          className={cn(
            "terminal-card lg:col-span-2",
            activeTab !== "detail" && "hidden sm:block"
          )}
        >
          <div className="terminal-header flex items-center gap-2">
            <BarChart3 className="w-3.5 h-3.5 text-primary" />
            <span>항목별 점수</span>
          </div>

          {/* Table Header */}
          <div className="grid grid-cols-6 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <div className="col-span-2">모델</div>
            <div className="text-center">목표가</div>
            <div className="text-center">방향</div>
            <div className="text-center">논리</div>
            <div className="text-center">가독</div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-border">
            {modelScores.map((model) => (
              <div
                key={model.model_name}
                className="grid grid-cols-6 gap-2 px-3 py-3 items-center hover:bg-secondary/30 transition-colors"
              >
                <div className="col-span-2">
                  <p className="text-sm font-medium truncate">{model.model_name}</p>
                </div>
                <div className="text-center">
                  <span className={cn("text-sm font-mono", scoreColor(model.avg_target_accuracy / 30 * 100))}>
                    {model.avg_target_accuracy.toFixed(0)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">/30</span>
                </div>
                <div className="text-center">
                  <span className={cn("text-sm font-mono", scoreColor(model.avg_direction / 30 * 100))}>
                    {model.avg_direction.toFixed(0)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">/30</span>
                </div>
                <div className="text-center">
                  <span className={cn("text-sm font-mono", scoreColor(model.avg_reasoning / 20 * 100))}>
                    {model.avg_reasoning.toFixed(0)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">/20</span>
                </div>
                <div className="text-center">
                  <span className={cn("text-sm font-mono", scoreColor(model.avg_clarity / 20 * 100))}>
                    {model.avg_clarity.toFixed(0)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">/20</span>
                </div>
              </div>
            ))}
          </div>

          {/* Score Legend */}
          <div className="px-3 py-2 border-t border-border flex items-center gap-4 text-[10px]">
            <span className="text-muted-foreground">점수 기준:</span>
            <span className="text-signal-buy">● 80+</span>
            <span className="text-primary">● 60+</span>
            <span className="text-yellow-500">● 40+</span>
            <span className="text-signal-sell">● 40-</span>
          </div>
        </motion.div>
      </div>

      {/* Recent Evaluations */}
      <motion.div
        variants={item}
        className={cn(
          "terminal-card",
          activeTab !== "recent" && "hidden sm:block"
        )}
      >
        <div className="terminal-header flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-primary" />
          <span>최근 평가</span>
          <span className="ml-auto text-[9px] opacity-60">{filteredRecent.length}건</span>
        </div>

        {/* Table Header - Desktop */}
        <div className="hidden sm:grid grid-cols-12 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <div className="col-span-2">날짜</div>
          <div className="col-span-3">종목</div>
          <div className="col-span-2">모델</div>
          <div className="col-span-1 text-center">목표가</div>
          <div className="col-span-1 text-center">방향</div>
          <div className="col-span-1 text-center">논리</div>
          <div className="col-span-1 text-center">총점</div>
          <div className="col-span-1"></div>
        </div>

        {/* Desktop Table */}
        <div className="hidden sm:block divide-y divide-border">
          {filteredRecent.map((evaluation) => (
            <Link
              key={evaluation.id}
              href={`/evaluations/stocks/${evaluation.stock_code}`}
              className="grid grid-cols-12 gap-2 px-3 py-3 items-center hover:bg-secondary/30 transition-colors"
            >
              <div className="col-span-2 text-xs text-muted-foreground font-mono">
                {new Date(evaluation.eval_base_date).toLocaleDateString("ko-KR", {
                  month: "2-digit",
                  day: "2-digit",
                })}
              </div>
              <div className="col-span-3">
                <p className="text-sm font-medium truncate">{evaluation.stock_name}</p>
                <p className="text-[10px] text-muted-foreground">{evaluation.stock_code}</p>
              </div>
              <div className="col-span-2">
                <span className="text-xs font-medium">{evaluation.model_name}</span>
              </div>
              <div className="col-span-1 text-center">
                <span className="text-xs font-mono">{evaluation.target_accuracy_score}</span>
              </div>
              <div className="col-span-1 text-center">
                <span className={cn(
                  "text-xs font-mono",
                  evaluation.direction_score === 30 ? "text-signal-buy" : "text-signal-sell"
                )}>
                  {evaluation.direction_score === 30 ? "✓" : "✗"}
                </span>
              </div>
              <div className="col-span-1 text-center">
                <span className="text-xs font-mono">{evaluation.reasoning_score}</span>
              </div>
              <div className="col-span-1 text-center">
                <span className={cn("text-sm font-bold font-mono", scoreColor(evaluation.total_score))}>
                  {evaluation.total_score}
                </span>
              </div>
              <div className="col-span-1 text-right">
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
          ))}
        </div>

        {/* Mobile Cards */}
        <div className="sm:hidden divide-y divide-border">
          {filteredRecent.map((evaluation) => (
            <Link
              key={evaluation.id}
              href={`/evaluations/stocks/${evaluation.stock_code}`}
              className="block p-3 hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-sm font-medium">{evaluation.stock_name}</p>
                  <p className="text-[10px] text-muted-foreground">{evaluation.model_name}</p>
                </div>
                <div className="text-right">
                  <p className={cn("text-xl font-bold font-mono", scoreColor(evaluation.total_score))}>
                    {evaluation.total_score}
                  </p>
                  <p className="text-[10px] text-muted-foreground">/ 100</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-muted-foreground">
                  {new Date(evaluation.eval_base_date).toLocaleDateString("ko-KR")}
                </span>
                <span className={cn(
                  evaluation.direction_score === 30 ? "text-signal-buy" : "text-signal-sell"
                )}>
                  {evaluation.direction_score === 30 ? "✅ 방향 적중" : "❌ 방향 미적중"}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {filteredRecent.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">평가 데이터 없음</p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
