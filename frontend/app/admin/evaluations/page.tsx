"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  Star,
  Check,
  X,
  Minus,
  ChevronLeft,
  ChevronRight,
  Target,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import AIAnalysisText from "@/app/components/ui/AIAnalysisText";

interface Evaluation {
  id: number;
  prediction_id: number;
  model_id: number;
  stock_code: string;
  stock_name?: string | null;
  model_name?: string | null;
  predicted_at: string;
  predicted_target_price: number | null;
  predicted_support_price: number | null;
  predicted_base_price: number;
  predicted_confidence: number | null;
  ai_reasoning?: string | null;
  overall_summary?: string | null;
  recommendation?: string | null;
  short_term_scenario?: string | null;
  risk_factors?: string[] | null;
  opportunity_factors?: string[] | null;
  actual_high_1d: number | null;
  actual_low_1d: number | null;
  actual_close_1d: number | null;
  actual_high_5d: number | null;
  actual_low_5d: number | null;
  actual_close_5d: number | null;
  target_achieved: boolean | null;
  target_achieved_days: number | null;
  support_breached: boolean | null;
  target_accuracy_score: number | null;
  timing_score: number | null;
  risk_management_score: number | null;
  final_score: number | null;
  human_rating_quality: number | null;
  human_rating_usefulness: number | null;
  human_rating_overall: number | null;
  human_evaluated_by: string | null;
  human_evaluated_at: string | null;
}

interface HumanRating {
  quality: number;
  usefulness: number;
  overall: number;
  evaluator: string;
  reason?: string;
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

export default function EvaluationsPage() {
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEval, setSelectedEval] = useState<Evaluation | null>(null);
  const [rating, setRating] = useState<HumanRating>({
    quality: 3,
    usefulness: 3,
    overall: 3,
    evaluator: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize] = useState(20);

  useEffect(() => {
    loadEvaluations();
  }, [page]);

  const loadEvaluations = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/evaluations/all?limit=${pageSize}&offset=${(page - 1) * pageSize}`);
      const data = await response.json();
      setEvaluations(Array.isArray(data) ? data : []);

      const countResponse = await fetch("/api/evaluations/all?limit=1000");
      const allData = await countResponse.json();
      const total = Array.isArray(allData) ? allData.length : 0;
      setTotalPages(Math.ceil(total / pageSize));
    } catch (error) {
      console.error("Failed to load evaluations:", error);
      setEvaluations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRating = async () => {
    if (!selectedEval) return;
    if (!rating.evaluator.trim()) {
      alert("평가자 이름을 입력해주세요");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/evaluations/${selectedEval.id}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rating),
      });

      if (!response.ok) throw new Error("Failed to submit rating");

      alert("평가가 저장되었습니다");
      setSelectedEval(null);
      loadEvaluations();
    } catch (error) {
      console.error("Failed to submit rating:", error);
      alert("평가 저장에 실패했습니다");
    } finally {
      setSubmitting(false);
    }
  };

  const StarRating = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className={cn(
              "text-xl transition-colors",
              star <= value ? "text-primary" : "text-muted-foreground/30"
            )}
          >
            <Star className={cn("w-5 h-5", star <= value && "fill-primary")} />
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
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
            <h1 className="text-xl font-bold text-primary">모델 평가</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Priority 1-2 종목에 대한 사람 평가
            </p>
          </div>
          <div className="text-[10px] font-mono text-muted-foreground">
            Total <span className="text-primary font-bold">{evaluations.length}</span> Items
          </div>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <ClipboardCheck className="w-3.5 h-3.5 text-primary" />
          <span>평가 목록</span>
        </div>

        {/* Table Header */}
        <div className="hidden md:grid grid-cols-12 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <div className="col-span-1">ID</div>
          <div className="col-span-2">종목</div>
          <div className="col-span-2">모델</div>
          <div className="col-span-2">예측일</div>
          <div className="col-span-2">목표가</div>
          <div className="col-span-1">달성</div>
          <div className="col-span-1">점수</div>
          <div className="col-span-1 text-right">액션</div>
        </div>

        <div className="divide-y divide-border">
          {evaluations.length === 0 ? (
            <div className="p-12 text-center">
              <ClipboardCheck className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">평가 대기 중인 항목이 없습니다</p>
            </div>
          ) : (
            evaluations.map((evaluation, i) => (
              <motion.div
                key={evaluation.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                className="p-3 hover:bg-secondary/30 transition-colors"
              >
                {/* Desktop */}
                <div className="hidden md:grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-1 text-xs font-mono text-muted-foreground">
                    {evaluation.id}
                  </div>
                  <div className="col-span-2">
                    <span className="text-sm font-medium text-foreground">
                      {evaluation.stock_name || "알 수 없음"}
                    </span>
                    <span className="text-[10px] text-muted-foreground ml-1">
                      ({evaluation.stock_code})
                    </span>
                  </div>
                  <div className="col-span-2">
                    <Link
                      href={`/admin/evaluations/model/${evaluation.model_id}`}
                      className="text-sm text-model-a hover:underline"
                    >
                      {evaluation.model_name || `Model ${evaluation.model_id}`}
                    </Link>
                  </div>
                  <div className="col-span-2 text-xs font-mono text-muted-foreground">
                    {format(new Date(evaluation.predicted_at), "MM.dd")}
                  </div>
                  <div className="col-span-2 text-sm font-mono">
                    {evaluation.predicted_target_price?.toLocaleString() ?? "N/A"}
                  </div>
                  <div className="col-span-1">
                    {evaluation.target_achieved === true && (
                      <span className="text-signal-buy flex items-center gap-1 text-xs">
                        <Check className="w-3 h-3" /> 달성
                      </span>
                    )}
                    {evaluation.target_achieved === false && (
                      <span className="text-signal-sell flex items-center gap-1 text-xs">
                        <X className="w-3 h-3" /> 미달
                      </span>
                    )}
                    {evaluation.target_achieved === null && (
                      <span className="text-muted-foreground flex items-center gap-1 text-xs">
                        <Minus className="w-3 h-3" /> -
                      </span>
                    )}
                  </div>
                  <div className="col-span-1 text-sm font-mono font-bold">
                    {evaluation.final_score?.toFixed(1) ?? "-"}
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      onClick={() => setSelectedEval(evaluation)}
                      className="px-2 py-1 text-[10px] bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                    >
                      평가
                    </button>
                  </div>
                </div>

                {/* Mobile */}
                <div className="md:hidden space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium">{evaluation.stock_name || "알 수 없음"}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {evaluation.model_name} · {format(new Date(evaluation.predicted_at), "MM.dd")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {evaluation.target_achieved !== null && (
                        <span className={cn(
                          "text-[9px] px-1 py-0.5",
                          evaluation.target_achieved ? "bg-signal-buy/20 text-signal-buy" : "bg-signal-sell/20 text-signal-sell"
                        )}>
                          {evaluation.target_achieved ? "달성" : "미달"}
                        </span>
                      )}
                      <button
                        onClick={() => setSelectedEval(evaluation)}
                        className="px-2 py-1 text-[10px] bg-primary text-primary-foreground"
                      >
                        평가
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>

      {/* Pagination */}
      {totalPages > 1 && (
        <motion.div variants={item} className="terminal-card">
          <div className="p-3 flex items-center justify-between">
            <p className="text-[10px] font-mono text-muted-foreground">
              Page {page} / {totalPages}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-2 py-1 text-xs bg-secondary hover:bg-secondary/80 disabled:opacity-30 flex items-center gap-1"
              >
                <ChevronLeft className="w-3 h-3" /> 이전
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-2 py-1 text-xs bg-secondary hover:bg-secondary/80 disabled:opacity-30 flex items-center gap-1"
              >
                다음 <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Rating Modal */}
      <AnimatePresence>
        {selectedEval && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="terminal-card w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="terminal-header flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Target className="w-3.5 h-3.5 text-primary" /> 사람 평가
                </span>
                <button onClick={() => setSelectedEval(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                {/* Info */}
                <div className="p-3 bg-secondary/30 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">종목:</span>
                    <span className="font-medium">{selectedEval.stock_name} ({selectedEval.stock_code})</span>
                    <span className="text-muted-foreground mx-2">|</span>
                    <span className="text-muted-foreground">모델:</span>
                    <span className="font-medium text-model-a">{selectedEval.model_name}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-2 border-t border-border">
                    <div>
                      <p className="text-[10px] text-muted-foreground">기준가</p>
                      <p className="text-sm font-mono">{selectedEval.predicted_base_price.toLocaleString()}원</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground">목표가</p>
                      <p className="text-sm font-mono text-model-a">{selectedEval.predicted_target_price?.toLocaleString() ?? "N/A"}원</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground">손절가</p>
                      <p className="text-sm font-mono text-model-b">{selectedEval.predicted_support_price?.toLocaleString() ?? "N/A"}원</p>
                    </div>
                  </div>

                  {selectedEval.actual_high_1d && (
                    <div className="grid grid-cols-3 gap-3 pt-2 border-t border-border">
                      <div>
                        <p className="text-[10px] text-muted-foreground">1일 고가</p>
                        <p className="text-sm font-mono text-signal-buy">{selectedEval.actual_high_1d.toLocaleString()}원</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground">1일 저가</p>
                        <p className="text-sm font-mono text-signal-sell">{selectedEval.actual_low_1d?.toLocaleString() ?? "N/A"}원</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground">1일 종가</p>
                        <p className="text-sm font-mono">{selectedEval.actual_close_1d?.toLocaleString() ?? "N/A"}원</p>
                      </div>
                    </div>
                  )}

                  {selectedEval.target_achieved !== null && (
                    <div className="pt-2 border-t border-border">
                      <span className={cn(
                        "text-sm font-bold",
                        selectedEval.target_achieved ? "text-signal-buy" : "text-signal-sell"
                      )}>
                        {selectedEval.target_achieved
                          ? `목표가 달성 (${selectedEval.target_achieved_days}일)`
                          : "목표가 미달성"}
                      </span>
                    </div>
                  )}
                </div>

                {/* AI Analysis */}
                {selectedEval.overall_summary && (
                  <div className="p-3 bg-model-a/5 border border-model-a/30">
                    <p className="text-[10px] font-bold text-model-a uppercase mb-2">종합 의견</p>
                    <div className="text-sm text-foreground">
                      <AIAnalysisText content={selectedEval.overall_summary} />
                    </div>
                  </div>
                )}

                {/* Rating Form */}
                <div className="space-y-4 pt-4 border-t border-border">
                  <div className="space-y-2">
                    <label className="data-label">가격 정확도</label>
                    <p className="text-[10px] text-muted-foreground">예측 주가가 실제 주가와 얼마나 가까운가요?</p>
                    <StarRating value={rating.quality} onChange={(v) => setRating({...rating, quality: v})} />
                  </div>

                  <div className="space-y-2">
                    <label className="data-label">추천 신뢰도</label>
                    <p className="text-[10px] text-muted-foreground">실제 투자 결정에 활용할 만한가요?</p>
                    <StarRating value={rating.usefulness} onChange={(v) => setRating({...rating, usefulness: v})} />
                  </div>

                  <div className="space-y-2">
                    <label className="data-label">종합 만족도</label>
                    <p className="text-[10px] text-muted-foreground">전반적으로 이 예측에 만족하시나요?</p>
                    <StarRating value={rating.overall} onChange={(v) => setRating({...rating, overall: v})} />
                  </div>

                  <div className="space-y-1">
                    <label className="data-label">평가자 이름 *</label>
                    <input
                      type="text"
                      value={rating.evaluator}
                      onChange={(e) => setRating({...rating, evaluator: e.target.value})}
                      placeholder="평가자 이름"
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="data-label">비고 (선택)</label>
                    <textarea
                      value={rating.reason || ""}
                      onChange={(e) => setRating({...rating, reason: e.target.value})}
                      placeholder="추가 의견"
                      rows={2}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary resize-none"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setSelectedEval(null)}
                    disabled={submitting}
                    className="flex-1 py-2 text-xs font-bold uppercase bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                  >
                    취소
                  </button>
                  <button
                    onClick={handleSubmitRating}
                    disabled={submitting}
                    className="flex-1 py-2 text-xs font-bold uppercase bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    {submitting ? "저장 중..." : "평가 저장"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
