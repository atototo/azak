"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface NewsImpactProps {
  prediction?: {
    sentiment_direction?: string | null;
    sentiment_score?: number | null;
    impact_level?: string | null;
    relevance_score?: number | null;
    urgency_level?: string | null;
    impact_analysis?: string | {
      business_impact?: string;
      market_sentiment?: string;
      market_sentiment_impact?: string;
      competitive_impact?: string;
      regulatory_impact?: string;
    } | null;
  } | null;
}

export default function NewsImpact({ prediction }: NewsImpactProps) {
  if (!prediction) return null;

  const {
    sentiment_direction,
    sentiment_score,
    impact_level,
    relevance_score,
    urgency_level,
    impact_analysis,
  } = prediction;

  const getSentimentVariant = (dir?: string | null) => {
    if (dir === 'positive') return 'success';
    if (dir === 'negative') return 'destructive';
    return 'secondary';
  };

  const getImpactColor = (level?: string | null) => {
    if (level === 'high') return 'text-rose-400';
    if (level === 'medium') return 'text-amber-400';
    return 'text-emerald-400';
  };

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-5 space-y-6 overflow-hidden relative">
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <Badge variant={getSentimentVariant(sentiment_direction)} className="px-3 py-1 font-bold">
            {sentiment_direction === 'positive' && "📈 BULLISH"}
            {sentiment_direction === 'negative' && "📉 BEARISH"}
            {sentiment_direction === 'neutral' && "➡️ NEUTRAL"}
          </Badge>
          {sentiment_score !== null && sentiment_score !== undefined && (
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              Confidence: {(sentiment_score * 100).toFixed(0)}%
            </span>
          )}
        </div>
        <div className="text-[10px] font-bold text-muted-foreground uppercase opacity-40">Impact Logic v2.1</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
        {/* Left Side: Score & Levels */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Impact Level</span>
            <span className={cn("text-xs font-extrabold uppercase", getImpactColor(impact_level))}>
              {impact_level || 'N/A'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Urgency</span>
            <span className="text-xs font-extrabold text-slate-300 uppercase">
              {urgency_level || 'Normal'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
              <span>Relevance Score</span>
              <span>{((relevance_score || 0) * 100).toFixed(0)}%</span>
            </div>
            <div className="h-1 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-1000"
                style={{ width: `${(relevance_score || 0) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right Side: Quick Text Analysis */}
        <div className="space-y-2">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Summary</p>
          <p className="text-xs text-slate-300 leading-relaxed line-clamp-4 italic">
            {typeof impact_analysis === 'string' ? impact_analysis : "No summary available."}
          </p>
        </div>
      </div>

      {/* Background Accent */}
      <div className={cn(
        "absolute -right-20 -bottom-20 w-40 h-40 blur-[80px] opacity-20 transition-all",
        sentiment_direction === 'positive' ? "bg-emerald-500" :
          sentiment_direction === 'negative' ? "bg-rose-500" : "bg-primary"
      )} />
    </div>
  );
}
