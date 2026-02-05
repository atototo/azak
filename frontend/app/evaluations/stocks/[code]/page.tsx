"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Target,
  Brain,
  FileText,
  Calendar,
  BarChart3,
  Lock,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useViewLimit } from "@/app/contexts/ViewLimitContext";
import DonationModal from "@/app/components/DonationModal";

interface StockEvaluation {
  id: number;
  report_id: number;
  model_name: string;
  total_score: number;
  target_accuracy_score: number;
  direction_score: number;
  reasoning_score: number;
  clarity_score: number;
  base_price: number;
  target_price: number;
  actual_price: number;
  eval_base_date: string;
  eval_target_date: string;
}

interface StockInfo {
  code: string;
  name: string;
  evaluations: StockEvaluation[];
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

const scoreColor = (score: number) => {
  if (score >= 80) return "text-signal-buy";
  if (score >= 60) return "text-primary";
  if (score >= 40) return "text-yellow-500";
  return "text-signal-sell";
};

export default function StockEvaluationPage() {
  const params = useParams();
  const code = params.code as string;

  const { canViewStock, recordView, openDonationModal } = useViewLimit();

  const [stockInfo, setStockInfo] = useState<StockInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewRecordedFor, setViewRecordedFor] = useState<string | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);

  // 조회 제한 체크 및 기록
  useEffect(() => {
    if (!code) return;
    if (viewRecordedFor === code) return;

    // 조회 가능 여부 체크
    if (!canViewStock(code)) {
      setIsBlocked(true);
      openDonationModal();
      setViewRecordedFor(code);
      return;
    }

    // 조회 기록
    recordView(code);
    setViewRecordedFor(code);
  }, [code, canViewStock, recordView, openDonationModal, viewRecordedFor]);

  const fetchData = async () => {
    try {
      const response = await fetch(`/api/evaluations/stocks/${code}`);
      if (response.ok) {
        const data = await response.json();
        setStockInfo(data);
      }
    } catch (error) {
      console.error("데이터 조회 실패:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (code) {
      fetchData();
    }
  }, [code]);

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // 조회 제한에 걸렸을 때
  if (isBlocked) {
    return (
      <>
        <div className="terminal-card p-8 text-center">
          <Lock className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-lg font-medium mb-2">오늘의 무료 조회 완료</p>
          <p className="text-sm text-muted-foreground mb-4">
            하루 3회 무료 조회를 모두 사용했습니다
          </p>
          <Link 
            href="/evaluations" 
            className="inline-flex items-center gap-1 text-primary text-sm hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            리더보드로 돌아가기
          </Link>
        </div>
        <DonationModal />
      </>
    );
  }

  if (!stockInfo) {
    return (
      <div className="terminal-card p-8 text-center">
        <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
        <p className="text-muted-foreground">평가 데이터를 찾을 수 없습니다</p>
        <Link href="/evaluations" className="text-primary text-sm hover:underline mt-2 inline-block">
          ← 리더보드로 돌아가기
        </Link>
      </div>
    );
  }

  // 모델별 평균 점수 계산
  const modelAverages = stockInfo.evaluations.reduce((acc, e) => {
    if (!acc[e.model_name]) {
      acc[e.model_name] = { total: 0, count: 0 };
    }
    acc[e.model_name].total += e.total_score;
    acc[e.model_name].count += 1;
    return acc;
  }, {} as Record<string, { total: number; count: number }>);

  const modelRanking = Object.entries(modelAverages)
    .map(([name, data]) => ({
      name,
      avg: data.total / data.count,
      count: data.count,
    }))
    .sort((a, b) => b.avg - a.avg);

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
          <Link
            href="/evaluations"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            리더보드로 돌아가기
          </Link>
          <h1 className="text-xl font-bold text-primary flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            {stockInfo.name}
            <span className="text-sm font-normal text-muted-foreground">({stockInfo.code})</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            총 {stockInfo.evaluations.length}개 평가 · {modelRanking.length}개 모델 비교
          </p>
        </div>
      </motion.div>

      {/* Model Comparison */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Target className="w-3.5 h-3.5 text-primary" />
          <span>모델별 평균 점수</span>
        </div>

        <div className="divide-y divide-border">
          {modelRanking.map((model, i) => (
            <div
              key={model.name}
              className="px-3 py-3 flex items-center gap-3 hover:bg-secondary/30 transition-colors"
            >
              <span className="text-lg w-8 text-center font-bold text-muted-foreground">
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{model.name}</p>
                <p className="text-[10px] text-muted-foreground">{model.count}개 평가</p>
              </div>
              <div className="flex-1">
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      model.avg >= 80 ? "bg-signal-buy" :
                      model.avg >= 60 ? "bg-primary" :
                      model.avg >= 40 ? "bg-yellow-500" : "bg-signal-sell"
                    )}
                    style={{ width: `${model.avg}%` }}
                  />
                </div>
              </div>
              <div className="text-right w-16">
                <p className={cn("text-lg font-bold font-mono", scoreColor(model.avg))}>
                  {model.avg.toFixed(1)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Evaluation History */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-primary" />
          <span>평가 히스토리</span>
        </div>

        {/* Table Header */}
        <div className="hidden sm:grid grid-cols-10 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <div className="col-span-2">날짜</div>
          <div className="col-span-2">모델</div>
          <div className="col-span-1 text-center">목표가</div>
          <div className="col-span-1 text-center">방향</div>
          <div className="col-span-1 text-center">논리</div>
          <div className="col-span-1 text-center">가독</div>
          <div className="col-span-1 text-center">총점</div>
          <div className="col-span-1 text-center">결과</div>
        </div>

        {/* Desktop Table */}
        <div className="hidden sm:block divide-y divide-border">
          {stockInfo.evaluations.map((evaluation) => (
            <div
              key={evaluation.id}
              className="grid grid-cols-10 gap-2 px-3 py-3 items-center hover:bg-secondary/30 transition-colors"
            >
              <div className="col-span-2 text-xs text-muted-foreground font-mono">
                {new Date(evaluation.eval_base_date).toLocaleDateString("ko-KR")}
              </div>
              <div className="col-span-2">
                <span className="text-xs font-medium">{evaluation.model_name}</span>
              </div>
              <div className="col-span-1 text-center">
                <span className="text-xs font-mono">{evaluation.target_accuracy_score}/30</span>
              </div>
              <div className="col-span-1 text-center">
                <span className={cn(
                  "text-xs font-mono",
                  evaluation.direction_score === 30 ? "text-signal-buy" : "text-signal-sell"
                )}>
                  {evaluation.direction_score}/30
                </span>
              </div>
              <div className="col-span-1 text-center">
                <span className="text-xs font-mono">{evaluation.reasoning_score}/20</span>
              </div>
              <div className="col-span-1 text-center">
                <span className="text-xs font-mono">{evaluation.clarity_score}/20</span>
              </div>
              <div className="col-span-1 text-center">
                <span className={cn("text-sm font-bold font-mono", scoreColor(evaluation.total_score))}>
                  {evaluation.total_score}
                </span>
              </div>
              <div className="col-span-1 text-center">
                {evaluation.direction_score === 30 ? (
                  <TrendingUp className="w-4 h-4 text-signal-buy inline" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-signal-sell inline" />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Cards */}
        <div className="sm:hidden divide-y divide-border">
          {stockInfo.evaluations.map((evaluation) => (
            <div key={evaluation.id} className="p-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-sm font-medium">{evaluation.model_name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(evaluation.eval_base_date).toLocaleDateString("ko-KR")}
                  </p>
                </div>
                <div className="text-right">
                  <p className={cn("text-xl font-bold font-mono", scoreColor(evaluation.total_score))}>
                    {evaluation.total_score}
                  </p>
                  <p className="text-[10px] text-muted-foreground">/ 100</p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
                <div>
                  <p className="text-muted-foreground">목표가</p>
                  <p className="font-mono">{evaluation.target_accuracy_score}/30</p>
                </div>
                <div>
                  <p className="text-muted-foreground">방향</p>
                  <p className={cn(
                    "font-mono",
                    evaluation.direction_score === 30 ? "text-signal-buy" : "text-signal-sell"
                  )}>
                    {evaluation.direction_score === 30 ? "✓" : "✗"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">논리</p>
                  <p className="font-mono">{evaluation.reasoning_score}/20</p>
                </div>
                <div>
                  <p className="text-muted-foreground">가독</p>
                  <p className="font-mono">{evaluation.clarity_score}/20</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {stockInfo.evaluations.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">평가 데이터 없음</p>
          </div>
        )}
      </motion.div>

      {/* 후원 모달 */}
      <DonationModal />
    </motion.div>
  );
}
