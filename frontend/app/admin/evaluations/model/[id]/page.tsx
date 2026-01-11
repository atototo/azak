'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Target,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  BarChart3,
  LineChart,
  Lightbulb,
  Calendar,
  Cpu,
  Activity,
  CheckCircle2,
  XCircle,
  Users,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import MetricBreakdownChart from '@/app/components/evaluations/MetricBreakdownChart';
import StockPerformanceTable from '@/app/components/evaluations/StockPerformanceTable';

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

export default function ModelDetailPage() {
  const params = useParams();
  const router = useRouter();
  const modelId = Array.isArray(params.id) ? params.id[0] : (params.id || '');

  const [period, setPeriod] = useState('30');
  const [activeTab, setActiveTab] = useState('metrics');
  const [modelData, setModelData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (modelId) {
      fetchModelDetail();
    }
  }, [modelId, period]);

  const fetchModelDetail = async () => {
    try {
      const res = await fetch(
        `/api/evaluations/model/${modelId}?days=${period}`
      );
      const data = await res.json();
      setModelData(data);
    } catch (error) {
      console.error('모델 상세 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!modelId) {
    return (
      <div className="terminal-card p-8 text-center">
        <AlertTriangle className="w-8 h-8 text-signal-sell mx-auto mb-3" />
        <p className="text-signal-sell">잘못된 모델 ID</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!modelData) {
    return (
      <div className="terminal-card p-8 text-center">
        <BarChart3 className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-muted-foreground">데이터 없음</p>
      </div>
    );
  }

  const tabs = [
    { id: 'metrics', label: '메트릭 분석', icon: BarChart3 },
    { id: 'stocks', label: '종목별 성능', icon: LineChart },
    { id: 'insights', label: '인사이트', icon: Lightbulb },
  ];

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
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="w-8 h-8 flex items-center justify-center bg-secondary hover:bg-secondary/80 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-primary flex items-center gap-2">
                <Cpu className="w-5 h-5" />
                Model {modelId} 상세 분석
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                최근 {period}일 성능 분석
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3 py-1.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
            >
              <option value="7">최근 7일</option>
              <option value="30">최근 30일</option>
              <option value="90">최근 90일</option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={item} className="terminal-grid grid-cols-2 md:grid-cols-4">
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-3.5 h-3.5 text-model-a" />
            <span className="data-label">평균 최종 점수</span>
          </div>
          <p className="text-2xl font-bold font-mono text-model-a">
            {modelData.avg_final_score?.toFixed(1) || 0}
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">/100점</p>
        </div>

        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-signal-buy" />
            <span className="data-label">목표가 달성률</span>
          </div>
          <p className="text-2xl font-bold font-mono text-signal-buy">
            {modelData.target_achieved_rate?.toFixed(1) || 0}%
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">
            <CheckCircle2 className="w-2.5 h-2.5 inline mr-0.5" />
            {modelData.target_achieved_count || 0}건 달성
          </p>
        </div>

        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="w-3.5 h-3.5 text-signal-sell" />
            <span className="data-label">손절가 이탈률</span>
          </div>
          <p className="text-2xl font-bold font-mono text-signal-sell">
            {modelData.support_breach_rate?.toFixed(1) || 0}%
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">
            <XCircle className="w-2.5 h-2.5 inline mr-0.5" />
            {modelData.support_breach_count || 0}건 이탈
          </p>
        </div>

        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-3.5 h-3.5 text-model-b" />
            <span className="data-label">총 예측 건수</span>
          </div>
          <p className="text-2xl font-bold font-mono text-model-b">
            {modelData.total_predictions || 0}
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">
            <Users className="w-2.5 h-2.5 inline mr-0.5" />
            사람 평가 {modelData.human_evaluated_count || 0}건
          </p>
        </div>
      </motion.div>

      {/* Tabs Card */}
      <motion.div variants={item} className="terminal-card">
        {/* Tab Navigation */}
        <div className="terminal-header flex items-center gap-1 p-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "px-4 py-2.5 text-xs font-medium flex items-center gap-2 transition-colors border-b-2",
                  activeTab === tab.id
                    ? "border-primary text-primary bg-secondary/30"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/20"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-4">
          {activeTab === 'metrics' && (
            <div className="space-y-6">
              {/* Metric Breakdown Chart */}
              <div>
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  세부 메트릭 브레이크다운
                </h3>
                <div className="bg-secondary/20 p-4">
                  <MetricBreakdownChart
                    targetAccuracy={modelData.avg_target_accuracy || 0}
                    timing={modelData.avg_timing_score || 0}
                    riskManagement={modelData.avg_risk_management || 0}
                  />
                </div>
              </div>

              {/* Detail Stats Table */}
              <div>
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  상세 통계
                </h3>

                {/* Table Header */}
                <div className="grid grid-cols-4 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <div>메트릭</div>
                  <div className="text-right">평균</div>
                  <div className="text-right">중앙값</div>
                  <div className="text-right">표준편차</div>
                </div>

                {/* Table Body */}
                <div className="divide-y divide-border">
                  <div className="grid grid-cols-4 gap-2 px-3 py-3 items-center hover:bg-secondary/30 transition-colors">
                    <div className="text-sm">목표가 정확도</div>
                    <div className="text-right font-mono text-sm text-model-a">
                      {modelData.avg_target_accuracy?.toFixed(1) || 0}
                    </div>
                    <div className="text-right font-mono text-sm text-muted-foreground">
                      {modelData.median_target_accuracy?.toFixed(1) || 0}
                    </div>
                    <div className="text-right font-mono text-sm text-muted-foreground">
                      {modelData.std_target_accuracy?.toFixed(1) || 0}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 px-3 py-3 items-center hover:bg-secondary/30 transition-colors">
                    <div className="text-sm">타이밍 점수</div>
                    <div className="text-right font-mono text-sm text-model-a">
                      {modelData.avg_timing_score?.toFixed(1) || 0}
                    </div>
                    <div className="text-right font-mono text-sm text-muted-foreground">
                      {modelData.median_timing_score?.toFixed(1) || 0}
                    </div>
                    <div className="text-right font-mono text-sm text-muted-foreground">
                      {modelData.std_timing_score?.toFixed(1) || 0}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 px-3 py-3 items-center hover:bg-secondary/30 transition-colors">
                    <div className="text-sm">리스크 관리</div>
                    <div className="text-right font-mono text-sm text-model-a">
                      {modelData.avg_risk_management?.toFixed(1) || 0}
                    </div>
                    <div className="text-right font-mono text-sm text-muted-foreground">
                      {modelData.median_risk_management?.toFixed(1) || 0}
                    </div>
                    <div className="text-right font-mono text-sm text-muted-foreground">
                      {modelData.std_risk_management?.toFixed(1) || 0}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'stocks' && (
            <div>
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <LineChart className="w-4 h-4 text-primary" />
                종목별 성능 분석
              </h3>
              <StockPerformanceTable modelId={modelId} period={period} />
            </div>
          )}

          {activeTab === 'insights' && (
            <div className="py-8 text-center">
              <Lightbulb className="w-12 h-12 text-signal-hold/30 mx-auto mb-4" />
              <h3 className="text-sm font-bold mb-2">AI 인사이트 (향후 구현)</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                모델의 강점, 약점, 개선 기회를 AI가 분석하여 제공합니다.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
