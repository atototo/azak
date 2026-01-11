"use client";

import { useState, useEffect } from "react";
import {
  GitCompare,
  Cpu,
  History,
  Zap,
  Check,
  X,
  ChevronDown,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface Model {
  id: number;
  name: string;
  provider: string;
  model_identifier: string;
}

interface ABConfig {
  id: number;
  model_a: Model;
  model_b: Model;
  is_active: boolean;
  created_at: string;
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

export default function ABConfigPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [currentConfig, setCurrentConfig] = useState<ABConfig | null>(null);
  const [selectedModelA, setSelectedModelA] = useState<number | null>(null);
  const [selectedModelB, setSelectedModelB] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<ABConfig[]>([]);

  const fetchModels = async () => {
    try {
      const response = await fetch("/api/models?active_only=true");
      if (!response.ok) throw new Error(`API 오류: ${response.status}`);
      const data = await response.json();
      setModels(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("모델 조회 실패:", error);
      setModels([]);
    }
  };

  const fetchABConfig = async () => {
    try {
      const response = await fetch("/api/ab-test/config");
      const data = await response.json();
      if (data.id) {
        setCurrentConfig(data);
        setSelectedModelA(data.model_a.id);
        setSelectedModelB(data.model_b.id);
      }
    } catch (error) {
      console.error("A/B 설정 조회 실패:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await fetch("/api/ab-test/history");
      const data = await response.json();
      setHistory(data.history || []);
    } catch (error) {
      console.error("이력 조회 실패:", error);
    }
  };

  useEffect(() => {
    fetchModels();
    fetchABConfig();
    fetchHistory();
  }, []);

  const handleUpdateConfig = async () => {
    if (!selectedModelA || !selectedModelB) {
      alert("Model A와 Model B를 모두 선택해주세요.");
      return;
    }
    if (selectedModelA === selectedModelB) {
      alert("Model A와 Model B는 서로 다른 모델이어야 합니다.");
      return;
    }

    try {
      const response = await fetch("/api/ab-test/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model_a_id: selectedModelA,
          model_b_id: selectedModelB,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        alert(data.message);
        fetchABConfig();
        fetchHistory();
      } else {
        const error = await response.json();
        alert(`설정 변경 실패: ${error.detail}`);
      }
    } catch (error) {
      console.error("설정 변경 실패:", error);
      alert("설정 변경에 실패했습니다.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-48 w-full" />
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
            <h1 className="text-xl font-bold text-primary">A/B 테스트 설정</h1>
            <p className="text-xs text-muted-foreground mt-1">
              비교 분석할 두 모델을 선택하여 예측 성능을 비교합니다
            </p>
          </div>
          <div className="text-[10px] font-mono text-muted-foreground">
            Active Models <span className="text-signal-buy font-bold">{models.length}</span>
          </div>
        </div>
      </motion.div>

      {/* Current Config */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <GitCompare className="w-3.5 h-3.5 text-primary" />
          <span>현재 A/B 설정</span>
          {currentConfig && (
            <span className="ml-auto text-[9px] px-1.5 py-0.5 bg-signal-buy/20 text-signal-buy">
              ACTIVE
            </span>
          )}
        </div>

        {currentConfig ? (
          <div className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
              {/* Model A */}
              <div className="md:col-span-5 p-4 bg-model-a/5 border border-model-a/30">
                <div className="flex items-center gap-2 mb-2">
                  <Cpu className="w-4 h-4 text-model-a" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-model-a">
                    Model A
                  </span>
                </div>
                <p className="text-lg font-bold text-foreground">
                  {currentConfig.model_a.name}
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  {currentConfig.model_a.model_identifier}
                </p>
              </div>

              {/* VS Divider */}
              <div className="md:col-span-1 flex items-center justify-center">
                <span className="text-2xl font-bold text-muted-foreground/50">VS</span>
              </div>

              {/* Model B */}
              <div className="md:col-span-5 p-4 bg-model-b/5 border border-model-b/30">
                <div className="flex items-center gap-2 mb-2">
                  <Cpu className="w-4 h-4 text-model-b" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-model-b">
                    Model B
                  </span>
                </div>
                <p className="text-lg font-bold text-foreground">
                  {currentConfig.model_b.name}
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  {currentConfig.model_b.model_identifier}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center">
            <GitCompare className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">현재 활성화된 A/B 설정이 없습니다</p>
            <p className="text-xs text-muted-foreground/60 mt-1">아래에서 두 모델을 선택하세요</p>
          </div>
        )}
      </motion.div>

      {/* New Config Selection */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-primary" />
          <span>설정 변경</span>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Model A Selection */}
            <div className="space-y-2">
              <label className="data-label flex items-center gap-2">
                <span className="w-2 h-2 bg-model-a"></span>
                Model A 선택
              </label>
              <div className="relative">
                <select
                  value={selectedModelA || ""}
                  onChange={(e) => setSelectedModelA(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-model-a transition-colors appearance-none cursor-pointer"
                >
                  <option value="">-- Model A 선택 --</option>
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} ({model.provider})
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
              {selectedModelA && (
                <p className="text-[10px] font-mono text-muted-foreground">
                  {models.find(m => m.id === selectedModelA)?.model_identifier}
                </p>
              )}
            </div>

            {/* Model B Selection */}
            <div className="space-y-2">
              <label className="data-label flex items-center gap-2">
                <span className="w-2 h-2 bg-model-b"></span>
                Model B 선택
              </label>
              <div className="relative">
                <select
                  value={selectedModelB || ""}
                  onChange={(e) => setSelectedModelB(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-model-b transition-colors appearance-none cursor-pointer"
                >
                  <option value="">-- Model B 선택 --</option>
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} ({model.provider})
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
              {selectedModelB && (
                <p className="text-[10px] font-mono text-muted-foreground">
                  {models.find(m => m.id === selectedModelB)?.model_identifier}
                </p>
              )}
            </div>
          </div>

          {/* Validation Messages */}
          {selectedModelA && selectedModelB && selectedModelA === selectedModelB && (
            <div className="flex items-center gap-2 text-signal-sell text-xs">
              <X className="w-3.5 h-3.5" />
              <span>Model A와 Model B는 서로 다른 모델이어야 합니다</span>
            </div>
          )}

          <button
            onClick={handleUpdateConfig}
            disabled={!selectedModelA || !selectedModelB || selectedModelA === selectedModelB}
            className={cn(
              "w-full py-3 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2",
              selectedModelA && selectedModelB && selectedModelA !== selectedModelB
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-secondary text-muted-foreground cursor-not-allowed"
            )}
          >
            <Check className="w-4 h-4" />
            A/B 설정 적용
          </button>
        </div>
      </motion.div>

      {/* History */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <History className="w-3.5 h-3.5 text-primary" />
          <span>설정 변경 이력</span>
          <span className="ml-auto text-[9px] opacity-60">{history.length}개 기록</span>
        </div>

        {history.length > 0 ? (
          <div className="divide-y divide-border">
            {history.map((config, i) => (
              <motion.div
                key={config.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                className={cn(
                  "p-3 flex items-center gap-4 transition-colors",
                  config.is_active ? "bg-primary/5" : "hover:bg-secondary/30"
                )}
              >
                {/* Status */}
                <div className="flex-shrink-0">
                  {config.is_active ? (
                    <span className="w-8 h-8 flex items-center justify-center bg-signal-buy/10 text-signal-buy">
                      <Check className="w-4 h-4" />
                    </span>
                  ) : (
                    <span className="w-8 h-8 flex items-center justify-center bg-secondary text-muted-foreground">
                      <History className="w-4 h-4" />
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-model-a">{config.model_a.name}</span>
                    <span className="text-xs text-muted-foreground">vs</span>
                    <span className="text-sm font-medium text-model-b">{config.model_b.name}</span>
                    {config.is_active && (
                      <span className="text-[9px] px-1.5 py-0.5 bg-signal-buy/20 text-signal-buy font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
                    {format(new Date(config.created_at), "yyyy.MM.dd HH:mm:ss")}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center">
            <History className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">설정 변경 이력이 없습니다</p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
