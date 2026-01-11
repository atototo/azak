"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Globe,
  Building2,
  Bot,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  History,
  LineChart,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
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
      staggerChildren: 0.05
    }
  }
};

const item = {
  hidden: { y: 10, opacity: 0 },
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
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-72 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[...Array(2)].map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 gap-3">
          <div>
            <h1 className="text-xl font-bold text-primary">마켓 실시간 모멘텀</h1>
            <p className="text-xs text-muted-foreground mt-1">AI 모델이 분석한 오늘의 핵심 시장 데이터</p>
          </div>
          <div className="flex gap-2">
            <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-signal-buy/10 text-signal-buy border border-signal-buy/20">
              KOSPI 긍정
            </span>
            <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-signal-hold/10 text-signal-hold border border-signal-hold/20">
              KOSDAQ 혼조
            </span>
          </div>
        </div>
      </motion.div>

      {/* Main Stats Grid - 3 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Top Gainers */}
        <motion.div variants={item} className="terminal-card">
          <div className="terminal-header flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-signal-buy" />
            <span>급등 종목</span>
            <span className="ml-auto text-[9px] opacity-60">등락률 TOP</span>
          </div>
          <div className="divide-y divide-border">
            {momentum?.top_gainers.map((stock, i) => (
              <Link key={stock.stock_code} href={`/stocks/${stock.stock_code}`} className="block hover:bg-secondary/50 transition-colors">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-muted-foreground w-4">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <p className="text-sm font-medium">{stock.stock_name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{stock.current_price.toLocaleString()}원</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold font-mono text-signal-buy flex items-center gap-0.5">
                      <ArrowUpRight className="w-3 h-3" />+{stock.change_rate}%
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Top Losers */}
        <motion.div variants={item} className="terminal-card">
          <div className="terminal-header flex items-center gap-2">
            <TrendingDown className="w-3.5 h-3.5 text-signal-sell" />
            <span>급락 종목</span>
            <span className="ml-auto text-[9px] opacity-60">낙폭 TOP</span>
          </div>
          <div className="divide-y divide-border">
            {momentum?.top_losers.map((stock, i) => (
              <Link key={stock.stock_code} href={`/stocks/${stock.stock_code}`} className="block hover:bg-secondary/50 transition-colors">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-muted-foreground w-4">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <p className="text-sm font-medium">{stock.stock_name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{stock.current_price.toLocaleString()}원</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold font-mono text-signal-sell flex items-center gap-0.5">
                      <ArrowDownRight className="w-3 h-3" />{stock.change_rate}%
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* AI Focus Sectors */}
        <motion.div variants={item} className="terminal-card">
          <div className="terminal-header flex items-center gap-2">
            <Bot className="w-3.5 h-3.5 text-primary" />
            <span>AI 주목 섹터</span>
            <span className="ml-auto text-[9px] opacity-60">시그널 밀집</span>
          </div>
          <div className="p-3 space-y-3">
            {momentum?.sector_trends.slice(0, 5).map((sector) => (
              <div key={sector.sector}>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-sm font-medium">{sector.sector}</p>
                  <span className={cn(
                    "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5",
                    sector.sentiment === 'positive'
                      ? "bg-signal-buy/10 text-signal-buy"
                      : "bg-signal-sell/10 text-signal-sell"
                  )}>
                    {sector.sentiment === 'positive' ? 'BULLISH' : 'BEARISH'}
                  </span>
                </div>
                <div className="w-full bg-secondary h-1 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(sector.positive_signals / (sector.total_signals || 1)) * 100}%` }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="h-full bg-signal-buy"
                  />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[10px] text-signal-buy font-mono">+{sector.positive_signals}</span>
                  <span className="text-[10px] text-signal-sell font-mono">-{sector.negative_signals}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Second Row: Investor Trends - 2 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Foreign Buying */}
        <motion.div variants={item} className="terminal-card">
          <div className="terminal-header flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-model-a" />
            <span>외국인 순매수</span>
          </div>
          <div className="divide-y divide-border">
            {momentum?.foreign_buying.map((stock, i) => (
              <Link key={stock.stock_code} href={`/stocks/${stock.stock_code}`} className="block hover:bg-secondary/50 transition-colors">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-muted-foreground w-4">{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-sm font-medium">{stock.stock_name}</span>
                  </div>
                  <span className="font-mono text-sm font-bold text-model-a">{formatAmount(stock.amount)}</span>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Institution Buying */}
        <motion.div variants={item} className="terminal-card">
          <div className="terminal-header flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-model-b" />
            <span>기관 순매수</span>
          </div>
          <div className="divide-y divide-border">
            {momentum?.institution_buying.map((stock, i) => (
              <Link key={stock.stock_code} href={`/stocks/${stock.stock_code}`} className="block hover:bg-secondary/50 transition-colors">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-muted-foreground w-4">{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-sm font-medium">{stock.stock_name}</span>
                  </div>
                  <span className="font-mono text-sm font-bold text-model-b">{formatAmount(stock.amount)}</span>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Quick Links - 3 columns */}
      <motion.div variants={item} className="terminal-grid grid-cols-1 md:grid-cols-3">
        {[
          { href: "/predictions", title: "예측 이력", desc: "AI 분석 기록 및 신뢰도", icon: History },
          { href: "/stocks", title: "종목 전체보기", desc: "전 종목 리스트 및 상세", icon: LineChart },
          { href: "/models", title: "모델 성능 리포트", desc: "모델별 수익률 확인", icon: Bot }
        ].map((link, i) => (
          <Link key={i} href={link.href} className="terminal-cell hover:bg-secondary/50 transition-colors group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-secondary flex items-center justify-center">
                  <link.icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-bold group-hover:text-primary transition-colors">{link.title}</p>
                  <p className="text-xs text-muted-foreground">{link.desc}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
            </div>
          </Link>
        ))}
      </motion.div>
    </motion.div>
  );
}
