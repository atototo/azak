"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Globe,
  Building2,
  Bot,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Cookie,
  History,
  LineChart,
  Zap
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface Mover {
  stock_code: string;
  stock_name: string;
  change_rate: number;
  current_price: number;
  ai_signals: number;
  positive_signals: number;
  negative_signals: number;
  confidence: number | null;
}

interface InvestorBuying {
  stock_code: string;
  stock_name: string;
  amount: number;
}

interface SectorTrend {
  sector: string;
  positive_signals: number;
  negative_signals: number;
  total_signals: number;
  sentiment: string;
}

interface MarketMomentum {
  top_gainers: Mover[];
  top_losers: Mover[];
  foreign_buying: InvestorBuying[];
  institution_buying: InvestorBuying[];
  sector_trends: SectorTrend[];
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

export default function Home() {
  const [momentum, setMomentum] = useState<MarketMomentum | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/market-momentum")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setMomentum(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch market momentum:", err);
        setLoading(false);
      });
  }, []);

  const formatAmount = (amount: number) => {
    const billion = amount / 100000000;
    const million = amount / 10000;

    if (Math.abs(billion) >= 1) {
      return billion >= 0 ? `+${billion.toFixed(1)}억` : `${billion.toFixed(1)}억`;
    } else if (Math.abs(million) >= 1) {
      return million >= 0 ? `+${million.toFixed(0)}만` : `${million.toFixed(0)}만`;
    }
    return `${amount.toLocaleString()}원`;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-64 w-full rounded-xl" />
        ))}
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
      {/* Hero / Summary Section */}
      <motion.div variants={item} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold font-heading gold-gradient bg-clip-text text-transparent inline-block">
            마켓 실시간 모멘텀
          </h1>
          <p className="text-muted-foreground text-lg mt-2">AI 모델이 분석한 오늘의 핵심 시장 데이터입니다.</p>
        </div>
        <div className="flex gap-2">
          <Badge variant="info" className="px-3 py-1">KOSPI 긍정</Badge>
          <Badge variant="warning" className="px-3 py-1">KOSDAQ 혼조</Badge>
        </div>
      </motion.div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Gainers */}
        <motion.div variants={item}>
          <Card className="h-full border-emerald-500/20 bg-emerald-500/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-emerald-400 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" /> 급등 종목
                </CardTitle>
                <CardDescription>실시간 등락률 상위 5선</CardDescription>
              </div>
              <Activity className="w-5 h-5 text-emerald-500/30" />
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-4">
                {momentum?.top_gainers.map((stock, i) => (
                  <Link key={stock.stock_code} href={`/stocks/${stock.stock_code}`} className="group block">
                    <div className="flex items-center justify-between group-hover:translate-x-1 transition-transform">
                      <div className="flex items-center gap-3">
                        <span className="text-emerald-500/50 font-mono text-sm">0{i + 1}</span>
                        <div>
                          <p className="font-semibold text-foreground group-hover:text-emerald-400 transition-colors">{stock.stock_name}</p>
                          <p className="text-xs text-muted-foreground">{stock.current_price.toLocaleString()}원</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-emerald-400 font-bold flex items-center gap-1">
                          <ArrowUpRight className="w-3 h-3" />+{stock.change_rate}%
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Top Losers */}
        <motion.div variants={item}>
          <Card className="h-full border-rose-500/20 bg-rose-500/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-rose-400 flex items-center gap-2">
                  <TrendingDown className="w-5 h-5" /> 급락 종목
                </CardTitle>
                <CardDescription>실시간 낙폭 과대 5선</CardDescription>
              </div>
              <Activity className="w-5 h-5 text-rose-500/30" />
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-4">
                {momentum?.top_losers.map((stock, i) => (
                  <Link key={stock.stock_code} href={`/stocks/${stock.stock_code}`} className="group block">
                    <div className="flex items-center justify-between group-hover:translate-x-1 transition-transform">
                      <div className="flex items-center gap-3">
                        <span className="text-rose-500/50 font-mono text-sm">0{i + 1}</span>
                        <div>
                          <p className="font-semibold text-foreground group-hover:text-rose-400 transition-colors">{stock.stock_name}</p>
                          <p className="text-xs text-muted-foreground">{stock.current_price.toLocaleString()}원</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-rose-400 font-bold flex items-center gap-1">
                          <ArrowDownRight className="w-3 h-3" />{stock.change_rate}%
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* AI Focus Sectors */}
        <motion.div variants={item}>
          <Card className="h-full border-primary/20 bg-primary/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-primary flex items-center gap-2">
                  <Bot className="w-5 h-5" /> AI 주목 섹터
                </CardTitle>
                <CardDescription>시그널 밀집도 기반 분석</CardDescription>
              </div>
              <Zap className="w-5 h-5 text-primary/30" />
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-5">
                {momentum?.sector_trends.slice(0, 5).map((sector) => (
                  <div key={sector.sector} className="group relative">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold text-foreground">{sector.sector}</p>
                      <Badge variant={sector.sentiment === 'positive' ? 'success' : 'destructive'} className="text-[10px]">
                        {sector.sentiment === 'positive' ? 'BULLISH' : 'BEARISH'}
                      </Badge>
                    </div>
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(sector.positive_signals / (sector.total_signals || 1)) * 100}%` }}
                        className="h-full bg-emerald-500"
                      />
                    </div>
                    <div className="flex justify-between mt-1 pt-1 opacity-60">
                      <span className="text-[10px] text-emerald-400">POS {sector.positive_signals}</span>
                      <span className="text-[10px] text-rose-400">NEG {sector.negative_signals}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Second Row: Investor Trends */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-cyan-400">
                <Globe className="w-5 h-5" /> 외국인 순매수 TOP 5
              </CardTitle>
              <CardDescription>글로벌 자본이 유입되는 핵심 종목</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {momentum?.foreign_buying.map((stock) => (
                  <Link key={stock.stock_code} href={`/stocks/${stock.stock_code}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors group">
                    <span className="font-medium text-slate-300 group-hover:text-white">{stock.stock_name}</span>
                    <span className="font-mono text-cyan-400 font-bold">{formatAmount(stock.amount)}</span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-400">
                <Building2 className="w-5 h-5" /> 기관 순매수 TOP 5
              </CardTitle>
              <CardDescription>기관 투자자의 집중 매집 포착</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {momentum?.institution_buying.map((stock) => (
                  <Link key={stock.stock_code} href={`/stocks/${stock.stock_code}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors group">
                    <span className="font-medium text-slate-300 group-hover:text-white">{stock.stock_name}</span>
                    <span className="font-mono text-amber-400 font-bold">{formatAmount(stock.amount)}</span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Links / CTA */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { href: "/predictions", title: "예측 이력", desc: "AI가 분석한 과거 기록과 신뢰도", icon: History },
          { href: "/stocks", title: "종목 전체보기", desc: "전 종목 리스트 및 상세 데이터", icon: LineChart },
          { href: "/models", title: "모델 성능 리포트", desc: "AI 모델별 수익률 및 가중치 확인", icon: Bot }
        ].map((link, i) => (
          <Link key={i} href={link.href}>
            <Card className="hover:border-primary/50 transition-all group overflow-hidden relative">
              <div className="absolute -right-4 -top-4 w-20 h-20 bg-primary/5 rounded-full group-hover:scale-150 transition-transform" />
              <CardHeader>
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center mb-2">
                  <link.icon className="w-6 h-6 text-primary" />
                </div>
                <CardTitle className="text-xl group-hover:text-primary transition-colors">{link.title}</CardTitle>
                <CardDescription>{link.desc}</CardDescription>
              </CardHeader>
              <div className="px-6 pb-6 text-right">
                <Button variant="ghost" size="sm" className="group-hover:translate-x-1 transition-transform p-0 text-primary">
                  바로가기 <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </Card>
          </Link>
        ))}
      </motion.div>
    </motion.div>
  );
}
