"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft, RefreshCw, Star, Info, Target, Calendar,
  Lightbulb, ShieldAlert, CheckCircle2, XCircle, AlertCircle, Bot,
  TrendingUp, TrendingDown, Minus
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import StockChart from "./StockChart";
import NewsImpact from "./NewsImpact";
import MarkdownRenderer from "./ui/MarkdownRenderer";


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

  const renderModelReport = (summary: AnalysisSummary, title: string, color: string) => {
    const overall = parseReportData(summary.overall_summary || null);
    const shortTerm = parseReportData(summary.short_term_scenario || null);
    const mediumTerm = parseReportData(summary.medium_term_scenario || null);
    const longTerm = parseReportData(summary.long_term_scenario || null);

    const renderListItems = (items: string[] | string | null, type: 'opportunity' | 'risk') => {
      let list: string[] = [];
      if (Array.isArray(items)) {
        list = items;
      } else if (typeof items === 'string') {
        try {
          const parsed = JSON.parse(items);
          if (Array.isArray(parsed)) list = parsed;
          else list = [items];
        } catch (e) {
          list = [items];
        }
      }

      if (list.length === 0) return null;

      const colors = type === 'opportunity'
        ? { icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5" />, bg: "bg-emerald-500/10", border: "border-emerald-500/20", text: "text-white" }
        : { icon: <ShieldAlert className="w-5 h-5 text-rose-400 mt-0.5" />, bg: "bg-rose-500/10", border: "border-rose-500/20", text: "text-white" };

      return (
        <div className="space-y-4">
          {list.map((factor, i) => (
            <div key={i} className={cn("flex items-start gap-4 p-5 rounded-2xl border-l-4 shadow-lg backdrop-blur-md bg-white/[0.03]", colors.border)}>
              {colors.icon}
              <div className={cn("text-base font-bold leading-relaxed", colors.text)}>
                <MarkdownRenderer content={factor} />
              </div>
            </div>
          ))}
        </div>
      );
    };

    const SectionHeader = ({ title, icon: Icon, colorClass }: { title: string, icon: any, colorClass: string }) => (
      <div className="flex items-center gap-3 mb-6 px-1">
        <div className={cn("p-2 rounded-xl", colorClass.replace('text', 'bg').replace('400', '500/10'))}>
          <Icon className={cn("w-5 h-5", colorClass)} />
        </div>
        <h4 className={cn("text-xl font-black tracking-tight", colorClass)}>{title}</h4>
      </div>
    );

    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        {/* --- Model Info Header --- */}
        <div className="flex items-center justify-between border-l-4 border-primary pl-4 py-1">
          <div className="space-y-1">
            <h3 className={cn("text-2xl font-black tracking-tight", `text-${color}-400`)}>{title}</h3>
            <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em]">Model Analysis Instance</p>
          </div>
          <Badge className="h-8 px-4 text-xs font-black shadow-lg bg-primary/10 text-primary border-primary/20" variant="outline">
            CONFIDENCE: {summary.confidence_level?.toUpperCase()}
          </Badge>
        </div>

        {/* --- Swipeable Content Zone --- */}
        <div className="relative -mx-8 px-8">
          <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-6 pb-6 scroll-smooth">

            {/* SLIDE 1: Market Signal */}
            <div className="min-w-[85vw] md:min-w-[600px] snap-center">
              <Card className="border-white/10 bg-slate-900/80 relative overflow-hidden h-full ring-1 ring-white/5 shadow-2xl rounded-3xl">
                <CardHeader className="pb-4 border-b border-white/5 bg-white/[0.02]">
                  <CardTitle className="text-[10px] font-black text-primary flex items-center gap-2 uppercase tracking-[0.2em]">
                    <Bot className="w-4 h-4" /> 01 Insight Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-8 pb-10 space-y-8 h-full">
                  {overall.isJson ? (
                    <div className="space-y-8">
                      <div className="flex flex-col gap-6 pb-6 border-b border-white/5">
                        <h4 className="text-2xl md:text-4xl font-black text-white leading-[1.2] tracking-tight drop-shadow-sm break-keep">{overall.data.headline}</h4>
                        <div className="flex flex-wrap items-center gap-3">
                          <div className={cn("flex items-center gap-2 md:gap-3 bg-white/5 p-3 md:p-4 rounded-2xl border border-white/20 self-start")}>
                            <div className={cn("w-3 h-3 md:w-4 md:h-4 rounded-full relative",
                              overall.data.signal?.includes('매수') ? "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)]" :
                                overall.data.signal?.includes('매도') ? "bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.8)]" : "bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.8)]"
                            )}>
                              <div className="absolute inset-0 rounded-full animate-ping opacity-75 bg-inherit" />
                            </div>
                            <span className="text-lg md:text-2xl font-black text-white">
                              {overall.data.signal?.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')}
                            </span>
                          </div>

                          {summary.price_targets?.short_term_target && (
                            <div className="bg-primary/10 border border-primary/20 px-3 py-2 md:px-4 md:py-4 rounded-2xl flex flex-col justify-center min-w-[120px]">
                              <span className="text-[9px] md:text-[10px] font-black text-primary/60 uppercase tracking-widest mb-0.5">Target Price</span>
                              <span className="text-lg md:text-xl font-black text-primary">{summary.price_targets.short_term_target.toLocaleString()}원</span>
                            </div>
                          )}
                        </div>
                      </div>
                      {overall.data.key_points && (
                        <div className="space-y-4">
                          {overall.data.key_points.map((pt: string, i: number) => (
                            <div key={i} className="flex items-start gap-4">
                              <CheckCircle2 className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
                              <div className="text-white text-base font-bold leading-normal">
                                <MarkdownRenderer content={pt} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xl text-white font-bold leading-relaxed border-l-4 border-primary/20 pl-6 py-2">
                      <MarkdownRenderer content={summary.overall_summary || ""} />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* SLIDE 2: Tactics & Strategies */}
            <div className="min-w-[85vw] md:min-w-[600px] snap-center">
              <div className="space-y-4 h-full">
                <div className="bg-slate-900/60 p-6 rounded-3xl border border-white/5 h-full space-y-6">
                  <div className="text-[10px] font-black text-amber-400 flex items-center gap-2 uppercase tracking-[0.2em] mb-2 opacity-60">
                    <TrendingUp className="w-4 h-4" /> 02 Trading Tactics
                  </div>
                  {[
                    { name: "단기 전략", parseRef: shortTerm, color: "rose", accent: "text-rose-400" },
                    { name: "중기 전략", parseRef: mediumTerm, color: "amber", accent: "text-amber-400" },
                    { name: "장기 전략", parseRef: longTerm, color: "emerald", accent: "text-emerald-400" },
                  ].map((item, i) => item.parseRef.data && (
                    <div key={i} className="p-5 bg-white/[0.03] rounded-2xl border border-white/5 relative overflow-hidden group">
                      <div className={cn("absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b", `from-${item.color}-500/50 to-transparent`)} />
                      <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
                        <span className={cn("text-sm font-black", item.accent)}>{item.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{item.parseRef.data.outlook || "NEUTRAL"}</span>
                          {item.parseRef.data.confidence && (
                            <Badge variant="outline" className="text-[8px] h-4 px-1 opacity-50 border-white/10">{item.parseRef.data.confidence}</Badge>
                          )}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="text-white text-sm font-bold leading-relaxed">
                          <MarkdownRenderer content={item.parseRef.isJson ? item.parseRef.data.action : item.parseRef.data} />
                        </div>
                        {item.parseRef.isJson && item.parseRef.data.target && (
                          <div className="flex items-center gap-2 bg-white/5 self-start px-3 py-1.5 rounded-lg border border-white/5">
                            <Target className="w-3 h-3 text-primary/60" />
                            <span className="text-xs font-black text-primary/80">Target: <MarkdownRenderer className="inline-block" content={item.parseRef.data.target} /></span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SLIDE 3: Catalysts & Risks */}
            <div className="min-w-[85vw] md:min-w-[600px] snap-center">
              <div className="bg-slate-900/60 p-6 rounded-3xl border border-white/5 h-full space-y-8 overflow-y-auto max-h-[600px] no-scrollbar">
                <div className="text-[10px] font-black text-emerald-400 flex items-center gap-2 uppercase tracking-[0.2em] mb-2 opacity-60">
                  <Lightbulb className="w-4 h-4" /> 03 Deep Analysis
                </div>

                <div className="space-y-6">
                  <SectionHeader title="Upside Catalysts" icon={Lightbulb} colorClass="text-emerald-400" />
                  {renderListItems(summary.opportunity_factors || null, 'opportunity')}
                </div>

                <div className="space-y-6 pt-4 border-t border-white/5">
                  <SectionHeader title="Risk Exposure" icon={ShieldAlert} colorClass="text-rose-400" />
                  {renderListItems(summary.risk_factors || null, 'risk')}
                </div>
              </div>
            </div>

          </div>

          {/* Swipe Indicators */}
          <div className="flex justify-center gap-2 mt-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className={cn("w-1.5 h-1.5 rounded-full bg-white transition-opacity", i === 0 ? "opacity-100" : "opacity-20")} />
            ))}
          </div>
        </div>

        {/* --- Global Verdict (Always at the bottom) --- */}
        {summary.recommendation && (
          <div className="pt-6">
            <Card className="bg-slate-900/80 border-white/10 relative shadow-2xl overflow-hidden min-h-[140px] flex flex-col justify-center rounded-3xl backdrop-blur-xl border-l-4 border-l-primary">
              <CardHeader className="pb-3 pt-6">
                <CardTitle className="text-[10px] font-black text-primary flex items-center gap-2 uppercase tracking-[0.3em]">
                  <Target className="w-5 h-5" /> Executive Recommendation
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-8">
                <div className="text-xl md:text-2xl font-bold text-white leading-relaxed tracking-tight">
                  <MarkdownRenderer content={summary.recommendation} />
                </div>
              </CardContent>
              {/* Subtle accent in the corner */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl -translate-y-1/2 translate-x-1/2 rounded-full" />
            </Card>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative pb-20">
      {/* Sticky Price Header */}
      <AnimatePresence>
        {isHeaderSticky && (
          <motion.div
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            exit={{ y: -100 }}
            className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/10 px-6 py-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center font-bold text-primary">
                {stock.name[0]}
              </div>
              <div>
                <h2 className="font-bold text-sm">{stock.name}</h2>
                <p className="text-[10px] text-muted-foreground">{stock.code}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-bold">{current_price?.price.toLocaleString()}원</p>
              <p className={cn(
                "text-xs font-bold flex items-center justify-end",
                current_price && current_price.change_rate >= 0 ? "text-rose-500" : "text-blue-500"
              )}>
                {current_price && current_price.change_rate >= 0 ? "▲" : "▼"} {Math.abs(current_price?.change_rate || 0)}%
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Navigation & Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {showBackButton && (
              <Link href="/stocks">
                <Button variant="ghost" size="icon" className="rounded-full">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
            )}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="text-[10px] font-bold tracking-widest uppercase">Stock Detail</Badge>
                {analysis_summary?.meta?.last_updated && (
                  <Badge variant="secondary" className="text-[10px]">
                    Updated {new Date(analysis_summary.meta.last_updated).toLocaleTimeString()}
                  </Badge>
                )}
              </div>
              <h1 className="text-4xl font-extrabold font-heading text-white tracking-tight">
                {stock.name} <span className="text-slate-500 font-normal ml-2 text-2xl">{stock.code}</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {showForceUpdate && (
              <Button
                onClick={onForceUpdate}
                disabled={updating}
                className="gold-gradient text-slate-900 font-bold px-6 border-none shadow-lg shadow-primary/20"
              >
                <RefreshCw className={cn("w-4 h-4 mr-2", updating && "animate-spin")} />
                {updating ? "분석 중..." : "AI 분석 실행"}
              </Button>
            )}
          </div>
        </div>

        {/* Global Stats Overlay */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "현재가", value: `${current_price?.price.toLocaleString()}원`, sub: `${current_price?.change_rate}%`, highlight: true, pos: current_price && current_price.change_rate >= 0 },
            { label: "시가", value: `${current_price?.open?.toLocaleString()}원`, sub: "Open" },
            { label: "고가", value: `${current_price?.high?.toLocaleString()}원`, sub: "High", color: "text-rose-400" },
            { label: "저가", value: `${current_price?.low?.toLocaleString()}원`, sub: "Low", color: "text-blue-400" },
          ].map((stat, i) => (
            <Card key={i} className="bg-white/5 border-white/5 overflow-hidden relative">
              <div className="p-4 relative z-10">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{stat.label}</p>
                <p className={cn("text-xl font-bold font-mono", stat.color)}>{stat.value}</p>
                <p className={cn(
                  "text-[10px] font-bold mt-1",
                  stat.highlight ? (stat.pos ? "text-rose-500" : "text-blue-500") : "text-slate-500"
                )}>
                  {stat.sub}
                </p>
              </div>
              {stat.highlight && (
                <div className={cn(
                  "absolute inset-0 opacity-10 blur-xl translate-y-8",
                  stat.pos ? "bg-rose-500" : "bg-blue-500"
                )} />
              )}
            </Card>
          ))}
        </div>

        {updateMessage && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={cn(
              "p-4 rounded-xl border flex items-center gap-3",
              updateMessage.type === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"
            )}
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm font-medium">{updateMessage.text}</p>
          </motion.div>
        )}

        {/* Interaction Tabs */}
        <div className="w-full">
          <div className="flex w-full justify-start bg-transparent border-b border-white/10 rounded-none p-0 h-auto gap-4 md:gap-12 mb-8 overflow-x-auto no-scrollbar">
            {[
              { id: "overview", label: "Market Status" },
              { id: "analysis", label: "AI Insight Report", badge: "NEW" },
              { id: "news", label: "Social & News" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "bg-transparent border-b-2 border-transparent rounded-none px-1 py-4 text-sm md:text-base font-bold transition-all whitespace-nowrap relative min-w-[100px] text-slate-400",
                  activeTab === tab.id ? "text-primary border-primary" : "hover:text-slate-200"
                )}
              >
                {tab.label}
                {tab.badge && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] uppercase font-bold tracking-tighter animate-pulse">
                    {tab.badge}
                  </span>
                )}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTabUnderline"
                    className="absolute bottom-[-2px] left-0 right-0 h-[2px] bg-primary z-10"
                  />
                )}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <Card className="border-white/5 bg-slate-900/50 p-6">
                  <StockChart stockCode={stock.code} />
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="border-white/5 bg-white/5">
                    <CardHeader>
                      <CardTitle className="text-lg">분석 통계</CardTitle>
                      <CardDescription>최근 3개월 누적 데이터</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-white/5">
                        <p className="text-[10px] text-muted-foreground font-bold uppercase mb-2">총 뉴스 분석</p>
                        <p className="text-2xl font-bold font-mono text-emerald-400">{statistics.total_news}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-white/5">
                        <p className="text-[10px] text-muted-foreground font-bold uppercase mb-2">AI 시그널 알림</p>
                        <p className="text-2xl font-bold font-mono text-purple-400">{statistics.total_notifications}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            )}

            {activeTab === 'analysis' && (
              <motion.div
                key="analysis"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {!analysis_summary ? (
                  <Card className="p-12 text-center border-dashed border-white/10 bg-transparent">
                    <Bot className="w-12 h-12 text-white/10 mx-auto mb-4" />
                    <p className="text-slate-400 font-medium">아직 생성된 AI 리포트가 없습니다. <br /> 상단의 업데이트 버튼을 눌러주세요.</p>
                  </Card>
                ) : (
                  <Card className="p-8 border-white/5 bg-slate-900/50 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[100px] -translate-y-1/2 translate-x-1/2 rounded-full" />

                    {analysis_summary.ab_test_enabled && analysis_summary.model_a && analysis_summary.model_b ? (
                      <div className="space-y-12">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                          {renderModelReport(analysis_summary.model_a, abConfig?.model_a.name || "Model A", "cyan")}
                          <div className="hidden lg:block w-px bg-white/10 absolute left-1/2 top-40 bottom-40" />
                          {renderModelReport(analysis_summary.model_b, abConfig?.model_b.name || "Model B", "emerald")}
                        </div>
                      </div>
                    ) : (
                      renderModelReport(analysis_summary as AnalysisSummary, "AI Investment Consensus", "primary")
                    )}

                    {analysis_summary.limitations && analysis_summary.limitations.length > 0 && (
                      <div className="mt-12 p-4 rounded-xl bg-rose-500/5 border border-rose-500/20">
                        <h4 className="text-xs font-bold text-rose-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" /> 분석 제한 사항
                        </h4>
                        <ul className="grid md:grid-cols-2 gap-x-8 gap-y-2">
                          {analysis_summary.limitations.map((lim, i) => (
                            <li key={i} className="text-xs text-slate-400 flex items-start gap-2">
                              <span className="text-rose-500/50">•</span>
                              {lim}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </Card>
                )}
              </motion.div>
            )}

            {activeTab === 'news' && (
              <motion.div
                key="news"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    최근 시장 시그널 <Badge variant="secondary" className="ml-2">{recent_news.length}</Badge>
                  </h3>
                </div>

                {recent_news.length > 0 ? (
                  <div className="space-y-4">
                    {recent_news.map((news, i) => (
                      <motion.div
                        key={news.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <Card className="border-white/5 bg-white/5 hover:bg-white/10 transition-colors overflow-hidden">
                          <div className="p-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge variant="outline" className="text-[10px] opacity-70 border-white/20">{news.source}</Badge>
                                  <span className="text-[10px] text-slate-500 font-medium">
                                    {new Date(news.published_at).toLocaleString('ko-KR')}
                                  </span>
                                </div>
                                <h4 className="text-lg font-bold text-slate-200">{news.source === 'DART' ? '시스템 공시 발생' : '주요 시장 이슈 센서링'}</h4>
                              </div>
                              {news.prediction && (
                                <div className="flex items-center gap-4">
                                  <div className="text-right">
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Impact Score</p>
                                    <div className="flex items-center gap-1">
                                      {[...Array(5)].map((_, star) => (
                                        <div
                                          key={star}
                                          className={cn(
                                            "w-2 h-2 rounded-full",
                                            star < (news.prediction?.impact_score || 0) / 20 ? "bg-primary" : "bg-white/10"
                                          )}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                  <Badge className={cn(
                                    "h-10 px-4",
                                    news.prediction.sentiment_direction === 'positive' ? "bg-emerald-500/20 text-emerald-400" :
                                      news.prediction.sentiment_direction === 'negative' ? "bg-rose-500/20 text-rose-400" :
                                        "bg-white/10 text-slate-400"
                                  )}>
                                    {news.prediction.sentiment_direction?.toUpperCase()}
                                  </Badge>
                                </div>
                              )}
                            </div>
                            {news.prediction?.reasoning && (
                              <div className="mt-4 pt-4 border-t border-white/5 text-sm text-slate-400 italic">
                                &ldquo;{news.prediction.reasoning}&rdquo;
                              </div>
                            )}
                          </div>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 bg-white/5 rounded-2xl border border-dashed border-white/10">
                    <p className="text-slate-500 font-medium">최근 시그널이 존재하지 않습니다.</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
