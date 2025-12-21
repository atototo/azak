"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Info,
  Calendar,
  CheckCircle2,
  XCircle,
  Lightbulb,
  ShieldAlert,
  Target,
  Bot
} from "lucide-react";
import StockChart from "./StockChart";
import NewsImpact from "./NewsImpact";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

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
  const [activeTab, setActiveTab] = useState("overview");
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

  const renderModelReport = (summary: AnalysisSummary, title: string, color: string) => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className={cn("text-xl font-bold", `text-${color}-400`)}>{title}</h3>
        <Badge variant={summary.confidence_level === 'high' ? 'success' : summary.confidence_level === 'medium' ? 'warning' : 'destructive'}>
          신뢰도: {summary.confidence_level?.toUpperCase()}
        </Badge>
      </div>

      {summary.overall_summary && (
        <Card className="border-white/5 bg-white/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Info className="w-4 h-4" /> 종합 의견
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-200 leading-relaxed font-medium">{summary.overall_summary}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: "단기 전략", text: summary.short_term_scenario, icon: Calendar, color: "text-rose-400", bg: "bg-rose-500/10" },
          { label: "중기 전략", text: summary.medium_term_scenario, icon: Calendar, color: "text-amber-400", bg: "bg-amber-500/10" },
          { label: "장기 전략", text: summary.long_term_scenario, icon: Calendar, color: "text-emerald-400", bg: "bg-emerald-500/10" },
        ].map((item, i) => item.text && (
          <Card key={i} className={cn("border-none", item.bg)}>
            <CardHeader className="pb-2">
              <CardTitle className={cn("text-xs font-bold uppercase tracking-wider flex items-center gap-2", item.color)}>
                <item.icon className="w-3 h-3" /> {item.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-slate-300 leading-relaxed">{item.text}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {summary.opportunity_factors && summary.opportunity_factors.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2 px-1">
              <Lightbulb className="w-4 h-4" /> 기회 요인
            </h4>
            <div className="space-y-2">
              {summary.opportunity_factors.map((factor, i) => (
                <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5" />
                  <span className="text-sm text-slate-300">{factor}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {summary.risk_factors && summary.risk_factors.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-rose-400 flex items-center gap-2 px-1">
              <ShieldAlert className="w-4 h-4" /> 리스크 요인
            </h4>
            <div className="space-y-2">
              {summary.risk_factors.map((factor, i) => (
                <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-rose-500/5 border border-rose-500/10">
                  <XCircle className="w-4 h-4 text-rose-500 mt-0.5" />
                  <span className="text-sm text-slate-300">{factor}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {summary.recommendation && (
        <Card className="gold-gradient border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Target className="w-4 h-4" /> 최종 투자 추천
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-extrabold text-slate-950">{summary.recommendation}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );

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
        <Tabs defaultValue="overview" className="w-full" onValueChange={setActiveTab}>
          <TabsList className="w-full justify-start bg-transparent border-b border-white/10 rounded-none p-0 h-auto gap-8 mb-8">
            {["overview", "analysis", "news"].map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className="bg-transparent border-b-2 border-transparent rounded-none data-[state=active]:bg-transparent data-[state=active]:border-primary data-[state=active]:text-primary text-slate-400 px-1 py-4 text-base font-bold transition-all gold-gradient-hover"
              >
                {tab === 'overview' && 'Market Status'}
                {tab === 'analysis' && 'AI Insight Report'}
                {tab === 'news' && 'Social & News'}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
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
          </TabsContent>

          <TabsContent value="analysis">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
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
          </TabsContent>

          <TabsContent value="news">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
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
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
