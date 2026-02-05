"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft, RefreshCw, AlertCircle,
  TrendingUp, TrendingDown, ChevronDown, BarChart3
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import StockChart from "./StockChart";
import MarkdownRenderer from "./ui/MarkdownRenderer";
import AIAnalysisText from "./ui/AIAnalysisText";

// 거래량 포맷팅 (1000 -> 1K, 1000000 -> 1M)
function formatVolume(volume: number | undefined): string {
  if (!volume) return '-';
  if (volume >= 1_000_000_000) return `${(volume / 1_000_000_000).toFixed(1)}B`;
  if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(1)}M`;
  if (volume >= 1_000) return `${(volume / 1_000).toFixed(1)}K`;
  return volume.toLocaleString();
}

// Types
interface StockDetailData {
  stock: {
    code: string;
    name: string;
  };
  current_price: {
    price: number;
    change_amount: number;
    change_rate: number;
    open?: number;
    high?: number;
    low?: number;
    volume?: number;
    date?: string;
  } | null;
  analysis_summary: {
    ab_test_enabled?: boolean;
    model_a?: AnalysisSummary;
    model_b?: AnalysisSummary;
    confidence_level?: 'high' | 'medium' | 'low';
    data_sources_used?: string[];
    limitations?: string[];
    overall_summary?: string;
    short_term_scenario?: string;
    medium_term_scenario?: string;
    long_term_scenario?: string;
    risk_factors?: string[];
    opportunity_factors?: string[];
    recommendation?: string;
    meta?: {
      based_on_prediction_count: number;
      last_updated: string;
    };
  } | null;
  statistics: {
    total_news: number;
    total_notifications: number;
  };
  recent_news: RecentNews[];
}

interface AnalysisSummary {
  model_id?: number;
  model_name?: string;
  confidence_level?: 'high' | 'medium' | 'low';
  data_sources_used?: string[];
  limitations?: string[];
  overall_summary?: string;
  short_term_scenario?: string;
  medium_term_scenario?: string;
  long_term_scenario?: string;
  risk_factors?: string[];
  opportunity_factors?: string[];
  recommendation?: string;
  price_targets?: {
    base_price: number | null;
    short_term_target: number | null;
    short_term_support: number | null;
    medium_term_target: number | null;
    medium_term_support: number | null;
    long_term_target: number | null;
  };
  statistics?: {
    total_predictions: number;
    up_count: number;
    down_count: number;
    hold_count: number;
    avg_confidence: number | null;
  };
}

interface RecentNews {
  id: number;
  source: string;
  published_at: string;
  notified_at?: string;
  prediction?: {
    sentiment_direction?: 'positive' | 'negative' | 'neutral';
    impact_score?: number;
    reasoning?: string;
  };
}

interface ABTestConfig {
  model_a: { name: string };
  model_b: { name: string };
}

interface StockDetailViewProps {
  data: StockDetailData;
  abConfig?: ABTestConfig | null;
  showBackButton?: boolean;
  showForceUpdate?: boolean;
  onForceUpdate?: () => void;
  updating?: boolean;
  updateMessage?: { type: 'success' | 'error'; text: string } | null;
}

export default function StockDetailView({
  data,
  abConfig,
  showBackButton = false,
  showForceUpdate = false,
  onForceUpdate,
  updating = false,
  updateMessage = null,
}: StockDetailViewProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState("analysis");
  const [activeModel, setActiveModel] = useState<'a' | 'b'>('a');
  const [isHeaderSticky, setIsHeaderSticky] = useState(false);

  const { stock, current_price, analysis_summary, statistics, recent_news } = data;

  useEffect(() => {
    setIsMounted(true);
    const handleScroll = () => {
      setIsHeaderSticky(window.scrollY > 150);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // --- Helper for Hybrid Parsing ---
  const parseReportData = (text: string | null) => {
    if (!text) return { isJson: false, data: null };
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed === 'object' && parsed !== null) {
        return { isJson: true, data: parsed };
      }
    } catch (e) {
      // Not a JSON string - fallback to legacy text
    }
    return { isJson: false, data: text };
  };

  // Get signal text and color from overall summary
  const getSignalInfo = (summary: AnalysisSummary) => {
    const overall = parseReportData(summary.overall_summary || null);
    if (overall.isJson && overall.data?.signal) {
      const signal = overall.data.signal.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim();
      if (signal.includes('매수')) return { text: signal, type: 'buy' as const };
      if (signal.includes('매도')) return { text: signal, type: 'sell' as const };
      return { text: signal, type: 'hold' as const };
    }
    return { text: '분석 중', type: 'hold' as const };
  };

  const renderModelDetail = (summary: AnalysisSummary, modelType: 'a' | 'b') => {
    const overall = parseReportData(summary.overall_summary || null);
    const shortTerm = parseReportData(summary.short_term_scenario || null);
    const mediumTerm = parseReportData(summary.medium_term_scenario || null);
    const longTerm = parseReportData(summary.long_term_scenario || null);

    const parseList = (items: string[] | string | null): string[] => {
      if (!items) return [];
      if (Array.isArray(items)) return items;
      try {
        const parsed = JSON.parse(items);
        if (Array.isArray(parsed)) return parsed;
        return [items];
      } catch {
        return [items];
      }
    };

    const opportunities = parseList(summary.opportunity_factors || null);
    const risks = parseList(summary.risk_factors || null);

    return (
      <div className={cn(
        "terminal-card border-t-[3px]",
        modelType === 'a' ? "border-t-model-a" : "border-t-model-b"
      )}>
        {/* Section 01: 투자 요약 */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2 mb-3">
            <span className="section-tag">01</span>
            <span className="section-title">투자 요약</span>
          </div>
          <p className="text-sm leading-relaxed text-foreground">
            {overall.isJson && overall.data?.headline ? (
              <MarkdownRenderer content={overall.data.headline} />
            ) : (
              <MarkdownRenderer content={summary.overall_summary || "분석 데이터가 없습니다."} />
            )}
          </p>
          {overall.isJson && overall.data?.key_points && (
            <div className="mt-3 space-y-2">
              {overall.data.key_points.map((pt: string, i: number) => (
                <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-primary">•</span>
                  <MarkdownRenderer content={pt} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 02: 매매 전략 */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2 mb-3">
            <span className="section-tag">02</span>
            <span className="section-title">매매 전략</span>
          </div>
          <div className="space-y-2">
            {[
              { label: '단기 1M', data: shortTerm, colorClass: 'period-short' },
              { label: '중기 3M', data: mediumTerm, colorClass: 'period-mid' },
              { label: '장기 6M+', data: longTerm, colorClass: 'period-long' },
            ].map((item, i) => item.data.data && (
              <div key={i} className="flex items-center gap-3 p-3 bg-secondary rounded">
                <span className={cn("text-[10px] font-bold uppercase min-w-[60px]", item.colorClass)}>
                  {item.label}
                </span>
                <div className="flex-1">
                  <div className="text-sm font-medium">
                    {item.data.isJson
                      ? <MarkdownRenderer content={item.data.data.action || ''} />
                      : <MarkdownRenderer content={item.data.data} />
                    }
                  </div>
                  {item.data.isJson && item.data.data.target && (
                    <div className="text-xs text-muted-foreground font-mono">
                      → <MarkdownRenderer content={item.data.data.target} className="inline" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 03: 핵심 요인 */}
        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="section-tag">03</span>
            <span className="section-title">핵심 요인</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {/* 상승 요인 */}
            <div>
              <h4 className="text-[11px] font-bold text-signal-buy uppercase tracking-wide mb-2 pb-2 border-b border-border">
                상승 요인
              </h4>
              <div className="space-y-2">
                {opportunities.length > 0 ? opportunities.map((item, i) => (
                  <div key={i} className="factor-opportunity text-xs text-muted-foreground py-1">
                    <MarkdownRenderer content={item} />
                  </div>
                )) : (
                  <p className="text-xs text-muted-foreground">데이터 없음</p>
                )}
              </div>
            </div>
            {/* 리스크 */}
            <div>
              <h4 className="text-[11px] font-bold text-price-up uppercase tracking-wide mb-2 pb-2 border-b border-border">
                리스크
              </h4>
              <div className="space-y-2">
                {risks.length > 0 ? risks.map((item, i) => (
                  <div key={i} className="factor-risk text-xs text-muted-foreground py-1">
                    <MarkdownRenderer content={item} />
                  </div>
                )) : (
                  <p className="text-xs text-muted-foreground">데이터 없음</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const modelA = analysis_summary?.model_a;
  const modelB = analysis_summary?.model_b;
  const signalA = modelA ? getSignalInfo(modelA) : null;
  const signalB = modelB ? getSignalInfo(modelB) : null;

  return (
    <div className="relative pb-20">
      {/* Sticky Price Header */}
      <AnimatePresence>
        {isHeaderSticky && (
          <motion.div
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            exit={{ y: -100 }}
            className="fixed top-0 left-0 right-0 z-50 bg-card border-b border-border px-4 py-2 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <span className="font-bold text-foreground">{stock.name}</span>
              <span className="font-mono text-sm text-muted-foreground">{stock.code}</span>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold">{current_price?.price.toLocaleString()}원</span>
              <span className={cn(
                "ml-2 text-sm font-mono",
                current_price && current_price.change_rate >= 0 ? "price-up" : "price-down"
              )}>
                {current_price && current_price.change_rate >= 0 ? "+" : ""}{current_price?.change_rate}%
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {/* Header Bar */}
        <div className="terminal-card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 gap-2">
            <div className="flex items-center gap-3">
              {showBackButton && (
                <Link href="/stocks">
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                </Link>
              )}
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-bold text-foreground">{stock.name}</span>
                <span className="font-mono text-sm text-muted-foreground">{stock.code}</span>
              </div>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-4">
              <div className="text-left sm:text-right">
                <div className="font-mono text-xl sm:text-2xl font-bold">{current_price?.price.toLocaleString()}</div>
                <div className={cn(
                  "text-xs sm:text-sm font-mono font-semibold",
                  current_price && current_price.change_rate >= 0 ? "price-up" : "price-down"
                )}>
                  {current_price && current_price.change_rate >= 0 ? "+" : ""}{current_price?.change_amount?.toLocaleString()} ({current_price?.change_rate}%)
                </div>
              </div>
              <Link href={`/evaluations/stocks/${stock.code}`}>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-primary/50 hover:border-primary hover:bg-primary/10"
                >
                  <BarChart3 className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">평가 보기</span>
                  <span className="sm:hidden">평가</span>
                </Button>
              </Link>
              {showForceUpdate && (
                <Button
                  onClick={onForceUpdate}
                  disabled={updating}
                  size="sm"
                  className="gold-gradient text-background font-bold"
                >
                  <RefreshCw className={cn("w-4 h-4 mr-1", updating && "animate-spin")} />
                  <span className="hidden sm:inline">{updating ? "분석 중..." : "AI 분석"}</span>
                  <span className="sm:hidden">{updating ? "..." : "AI 분석"}</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="terminal-grid grid-cols-4">
          {[
            { label: '시가', value: current_price?.open?.toLocaleString() },
            { label: '고가', value: current_price?.high?.toLocaleString(), className: 'price-up' },
            { label: '저가', value: current_price?.low?.toLocaleString(), className: 'price-down' },
            { label: '거래량', value: formatVolume(current_price?.volume) },
          ].map((stat, i) => (
            <div key={i} className="terminal-cell text-center">
              <div className="data-label">{stat.label}</div>
              <div className={cn("data-value", stat.className)}>{stat.value || '-'}</div>
            </div>
          ))}
        </div>

        {/* Main Tab Navigation */}
        <div className="terminal-card">
          <div className="grid grid-cols-3">
            {[
              { id: 'overview', label: '시장 현황' },
              { id: 'analysis', label: 'AI 분석' },
              { id: 'news', label: '뉴스' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "py-3 text-sm font-bold uppercase tracking-wide border-b-2 transition-all",
                  activeTab === tab.id
                    ? "bg-primary text-background border-primary"
                    : "bg-card text-muted-foreground border-transparent hover:bg-secondary"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {updateMessage && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={cn(
              "p-3 rounded border flex items-center gap-2 text-sm",
              updateMessage.type === 'success'
                ? "bg-signal-buy/10 border-signal-buy/20 text-signal-buy"
                : "bg-price-up/10 border-price-up/20 text-price-up"
            )}
          >
            <AlertCircle className="w-4 h-4" />
            {updateMessage.text}
          </motion.div>
        )}

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-3"
            >
              <div className="terminal-card p-4">
                <StockChart stockCode={stock.code} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="terminal-card">
                  <div className="terminal-header">분석 통계</div>
                  <div className="p-4 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="data-label">총 뉴스 분석</span>
                      <span className="data-value text-signal-buy">{statistics.total_news}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="data-label">AI 시그널</span>
                      <span className="data-value text-primary">{statistics.total_notifications}</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'analysis' && (
            <motion.div
              key="analysis"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-3"
            >
              {!analysis_summary ? (
                <div className="terminal-card p-12 text-center">
                  <p className="text-muted-foreground">
                    아직 생성된 AI 리포트가 없습니다.<br />
                    상단의 AI 분석 버튼을 눌러주세요.
                  </p>
                </div>
              ) : analysis_summary.ab_test_enabled && modelA && modelB ? (
                <>
                  {/* Model Comparison Summary */}
                  <div className="terminal-card">
                    <div className="terminal-header">모델 비교</div>
                    <div className="grid grid-cols-2">
                      {/* Model A Summary */}
                      <div className="p-4 border-r border-border border-t-[3px] border-t-model-a text-center">
                        <div className="text-xs font-mono font-bold text-model-a mb-2">
                          {abConfig?.model_a.name || 'MODEL A'}
                        </div>
                        <div className="flex items-center justify-center gap-2 mb-1">
                          <span className={cn(
                            "w-2 h-2 rounded-full animate-pulse",
                            signalA?.type === 'buy' ? "bg-signal-buy shadow-[0_0_8px] shadow-signal-buy" :
                            signalA?.type === 'sell' ? "bg-signal-sell shadow-[0_0_8px] shadow-signal-sell" :
                            "bg-signal-hold shadow-[0_0_8px] shadow-signal-hold"
                          )} />
                          <span className={cn(
                            "text-lg font-bold",
                            signalA?.type === 'buy' ? "signal-buy" :
                            signalA?.type === 'sell' ? "signal-sell" : "signal-hold"
                          )}>
                            {signalA?.text}
                          </span>
                        </div>
                        <div className={cn(
                          "font-mono text-xl font-bold",
                          signalA?.type === 'buy' ? "signal-buy" : "signal-hold"
                        )}>
                          {modelA.price_targets?.short_term_target?.toLocaleString() || '-'}원
                        </div>
                        <div className="data-label mt-1">목표가</div>
                        {/* Confidence Bar */}
                        <div className="mt-3">
                          <div className="h-1 bg-background rounded overflow-hidden">
                            <div
                              className="h-full bg-model-a rounded"
                              style={{ width: `${modelA.statistics?.avg_confidence || 0}%` }}
                            />
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            신뢰도 {modelA.statistics?.avg_confidence?.toFixed(0) || 0}%
                          </div>
                        </div>
                      </div>

                      {/* Model B Summary */}
                      <div className="p-4 border-t-[3px] border-t-model-b text-center">
                        <div className="text-xs font-mono font-bold text-model-b mb-2">
                          {abConfig?.model_b.name || 'MODEL B'}
                        </div>
                        <div className="flex items-center justify-center gap-2 mb-1">
                          <span className={cn(
                            "w-2 h-2 rounded-full animate-pulse",
                            signalB?.type === 'buy' ? "bg-signal-buy shadow-[0_0_8px] shadow-signal-buy" :
                            signalB?.type === 'sell' ? "bg-signal-sell shadow-[0_0_8px] shadow-signal-sell" :
                            "bg-signal-hold shadow-[0_0_8px] shadow-signal-hold"
                          )} />
                          <span className={cn(
                            "text-lg font-bold",
                            signalB?.type === 'buy' ? "signal-buy" :
                            signalB?.type === 'sell' ? "signal-sell" : "signal-hold"
                          )}>
                            {signalB?.text}
                          </span>
                        </div>
                        <div className={cn(
                          "font-mono text-xl font-bold",
                          signalB?.type === 'buy' ? "signal-buy" : "signal-hold"
                        )}>
                          {modelB.price_targets?.short_term_target?.toLocaleString() || '-'}원
                        </div>
                        <div className="data-label mt-1">목표가</div>
                        {/* Confidence Bar */}
                        <div className="mt-3">
                          <div className="h-1 bg-background rounded overflow-hidden">
                            <div
                              className="h-full bg-model-b rounded"
                              style={{ width: `${modelB.statistics?.avg_confidence || 0}%` }}
                            />
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            신뢰도 {modelB.statistics?.avg_confidence?.toFixed(0) || 0}%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Model Tab Selector */}
                  <div className="terminal-card">
                    <div className="terminal-header flex items-center gap-1">
                      <ChevronDown className="w-3 h-3" />
                      상세 분석 선택
                    </div>
                    <div className="grid grid-cols-2">
                      <button
                        onClick={() => setActiveModel('a')}
                        className={cn(
                          "p-3 text-center border-r border-border transition-all",
                          activeModel === 'a'
                            ? "bg-model-a/10 border-b-[3px] border-b-model-a"
                            : "bg-background opacity-50 hover:opacity-70"
                        )}
                      >
                        <div className="text-xs font-mono font-bold text-model-a">
                          {abConfig?.model_a.name || 'MODEL A'}
                        </div>
                        <div className={cn(
                          "text-sm font-bold mt-1",
                          signalA?.type === 'buy' ? "signal-buy" : "signal-hold"
                        )}>
                          {signalA?.text}
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveModel('b')}
                        className={cn(
                          "p-3 text-center transition-all",
                          activeModel === 'b'
                            ? "bg-model-b/10 border-b-[3px] border-b-model-b"
                            : "bg-background opacity-50 hover:opacity-70"
                        )}
                      >
                        <div className="text-xs font-mono font-bold text-model-b">
                          {abConfig?.model_b.name || 'MODEL B'}
                        </div>
                        <div className={cn(
                          "text-sm font-bold mt-1",
                          signalB?.type === 'buy' ? "signal-buy" : "signal-hold"
                        )}>
                          {signalB?.text}
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Model Detail Panel */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeModel}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      {activeModel === 'a' && modelA && renderModelDetail(modelA, 'a')}
                      {activeModel === 'b' && modelB && renderModelDetail(modelB, 'b')}
                    </motion.div>
                  </AnimatePresence>

                  {/* Limitations */}
                  {analysis_summary.limitations && analysis_summary.limitations.length > 0 && (
                    <div className="terminal-card">
                      <div className="terminal-header text-price-up">
                        <AlertCircle className="w-3 h-3 inline mr-1" />
                        분석 제한 사항
                      </div>
                      <div className="p-4">
                        <ul className="grid md:grid-cols-2 gap-2">
                          {analysis_summary.limitations.map((lim, i) => (
                            <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                              <span className="text-price-up">•</span>
                              <AIAnalysisText content={lim} inline />
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                // Single model mode
                renderModelDetail(analysis_summary as AnalysisSummary, 'a')
              )}
            </motion.div>
          )}

          {activeTab === 'news' && (
            <motion.div
              key="news"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-3"
            >
              <div className="terminal-card">
                <div className="terminal-header flex items-center justify-between">
                  <span>최근 시장 시그널</span>
                  <span className="text-[10px] font-mono text-primary">{recent_news.length}</span>
                </div>

                {recent_news.length > 0 ? (
                  <div className="divide-y divide-border">
                    {recent_news.map((news, i) => (
                      <motion.div
                        key={news.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.02 }}
                        className="p-3 hover:bg-secondary/30 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-[10px] px-1.5 py-0.5 bg-secondary text-muted-foreground font-medium">
                                {news.source}
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {new Date(news.published_at).toLocaleString('ko-KR')}
                              </span>
                            </div>
                            <h4 className="text-sm font-medium text-foreground">
                              {news.source === 'DART' ? '시스템 공시 발생' : '주요 시장 이슈'}
                            </h4>
                          </div>
                          {news.prediction && (
                            <span className={cn(
                              "text-[10px] font-bold uppercase tracking-wider px-2 py-1 flex-shrink-0",
                              news.prediction.sentiment_direction === 'positive'
                                ? "bg-signal-buy/10 text-signal-buy border border-signal-buy/20"
                                : news.prediction.sentiment_direction === 'negative'
                                ? "bg-signal-sell/10 text-signal-sell border border-signal-sell/20"
                                : "bg-signal-hold/10 text-signal-hold border border-signal-hold/20"
                            )}>
                              {news.prediction.sentiment_direction === 'positive' ? 'BULLISH' :
                               news.prediction.sentiment_direction === 'negative' ? 'BEARISH' : 'NEUTRAL'}
                            </span>
                          )}
                        </div>
                        {news.prediction?.reasoning && (
                          <div className="mt-2 text-[11px] text-muted-foreground border-l-2 border-primary/30 pl-3 leading-relaxed">
                            <AIAnalysisText content={news.prediction.reasoning} />
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="p-12 text-center">
                    <p className="text-sm text-muted-foreground font-mono">최근 시그널이 없습니다</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <div className="terminal-card">
          <div className="p-3 text-center text-[10px] text-muted-foreground">
            Last Updated: {analysis_summary?.meta?.last_updated
              ? new Date(analysis_summary.meta.last_updated).toLocaleString('ko-KR')
              : '-'
            } | DART, Naver Finance
          </div>
        </div>
      </div>
    </div>
  );
}
