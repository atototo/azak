"use client";

import { useState, useEffect } from "react";
import {
  Bot,
  Cpu,
  Plus,
  Trash2,
  Power,
  PowerOff,
  Zap,
  Settings2,
  Cloud,
  X,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Model {
  id: number;
  name: string;
  provider: string;
  model_identifier: string;
  is_active: boolean;
  description: string | null;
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

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    provider: "openrouter",
    model_identifier: "",
    description: "",
  });

  const fetchModels = async () => {
    try {
      const response = await fetch("/api/models");
      if (!response.ok) throw new Error(`API 오류: ${response.status}`);
      const data = await response.json();
      setModels(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("모델 조회 실패:", error);
      setModels([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const handleAddModel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setShowAddForm(false);
        setFormData({ name: "", provider: "openrouter", model_identifier: "", description: "" });
        fetchModels();
      }
    } catch (error) {
      console.error("모델 추가 실패:", error);
    }
  };

  const handleToggleActive = async (modelId: number) => {
    try {
      const response = await fetch(`/api/models/${modelId}/toggle`, { method: "PATCH" });
      if (response.ok) fetchModels();
    } catch (error) {
      console.error("상태 변경 실패:", error);
    }
  };

  const handleDeleteModel = async (modelId: number, modelName: string) => {
    if (!confirm(`정말로 '${modelName}' 모델을 삭제하시겠습니까?`)) return;
    try {
      const response = await fetch(`/api/models/${modelId}`, { method: "DELETE" });
      if (response.ok) fetchModels();
    } catch (error) {
      console.error("모델 삭제 실패:", error);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-3 gap-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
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
            <h1 className="text-xl font-bold text-primary">AI 모델 관리</h1>
            <p className="text-xs text-muted-foreground mt-1">분석 아키텍처를 구성하는 LLM 모델 라인업</p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className={cn(
              "px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2",
              showAddForm
                ? "bg-secondary text-muted-foreground"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            )}
          >
            {showAddForm ? (
              <><X className="w-3.5 h-3.5" /> 취소</>
            ) : (
              <><Plus className="w-3.5 h-3.5" /> 모델 등록</>
            )}
          </button>
        </div>
      </motion.div>

      {/* Add Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="terminal-card">
              <div className="terminal-header flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-primary" />
                <span>새 모델 등록</span>
              </div>
              <form onSubmit={handleAddModel} className="p-3">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="data-label">Model Name</label>
                    <input
                      placeholder="e.g. GPT-4o"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="w-full px-2 py-1.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">Provider</label>
                    <select
                      value={formData.provider}
                      onChange={e => setFormData({ ...formData, provider: e.target.value })}
                      className="w-full px-2 py-1.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
                    >
                      <option value="openrouter">OpenRouter</option>
                      <option value="openai">OpenAI</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">Identifier</label>
                    <input
                      placeholder="e.g. gpt-4o-2024-05-13"
                      value={formData.model_identifier}
                      onChange={e => setFormData({ ...formData, model_identifier: e.target.value })}
                      required
                      className="w-full px-2 py-1.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full px-4 py-1.5 bg-signal-buy text-white text-xs font-bold uppercase tracking-wider hover:bg-signal-buy/90 transition-colors"
                    >
                      등록 실행
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Row */}
      <motion.div variants={item} className="terminal-grid grid-cols-3">
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Power className="w-3.5 h-3.5 text-signal-buy" />
            <span className="data-label">활성 모델</span>
          </div>
          <p className="text-2xl font-bold font-mono text-signal-buy">
            {models.filter(m => m.is_active).length}
          </p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Cloud className="w-3.5 h-3.5 text-model-a" />
            <span className="data-label">프로바이더</span>
          </div>
          <p className="text-2xl font-bold font-mono text-model-a">
            {new Set(models.map(m => m.provider)).size}
          </p>
        </div>
        <div className="terminal-cell">
          <div className="flex items-center gap-2 mb-1">
            <Cpu className="w-3.5 h-3.5 text-model-b" />
            <span className="data-label">총 모델</span>
          </div>
          <p className="text-2xl font-bold font-mono text-model-b">
            {models.length}
          </p>
        </div>
      </motion.div>

      {/* Models Table */}
      <motion.div variants={item} className="terminal-card">
        <div className="terminal-header flex items-center gap-2">
          <Bot className="w-3.5 h-3.5 text-primary" />
          <span>모델 목록</span>
          <span className="ml-auto text-[9px] opacity-60">{models.length}개 등록</span>
        </div>

        {/* Table Header */}
        <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <div className="col-span-1">상태</div>
          <div className="col-span-3">모델명</div>
          <div className="col-span-2">프로바이더</div>
          <div className="col-span-4">식별자</div>
          <div className="col-span-2 text-right">액션</div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-border">
          {models.map((model, i) => (
            <motion.div
              key={model.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.02 }}
              className={cn(
                "grid grid-cols-12 gap-2 px-3 py-3 items-center transition-colors",
                model.is_active ? "hover:bg-secondary/30" : "opacity-50"
              )}
            >
              {/* Status */}
              <div className="col-span-1">
                <button
                  onClick={() => handleToggleActive(model.id)}
                  className={cn(
                    "w-8 h-8 flex items-center justify-center transition-colors",
                    model.is_active
                      ? "text-signal-buy bg-signal-buy/10 hover:bg-signal-buy/20"
                      : "text-muted-foreground bg-secondary hover:bg-secondary/80"
                  )}
                >
                  {model.is_active ? (
                    <Power className="w-4 h-4" />
                  ) : (
                    <PowerOff className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Model Name */}
              <div className="col-span-3">
                <p className="text-sm font-medium text-foreground">{model.name}</p>
                <p className="text-[10px] text-muted-foreground">
                  {model.is_active ? (
                    <span className="text-signal-buy">● ACTIVE</span>
                  ) : (
                    <span className="text-muted-foreground">○ INACTIVE</span>
                  )}
                </p>
              </div>

              {/* Provider */}
              <div className="col-span-2">
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 font-bold uppercase tracking-wider",
                  model.provider === 'openai'
                    ? "bg-model-a/20 text-model-a"
                    : "bg-model-b/20 text-model-b"
                )}>
                  {model.provider}
                </span>
              </div>

              {/* Identifier */}
              <div className="col-span-4">
                <p className="text-xs font-mono text-muted-foreground truncate">
                  {model.model_identifier}
                </p>
              </div>

              {/* Actions */}
              <div className="col-span-2 flex items-center justify-end gap-1">
                <button
                  onClick={() => handleDeleteModel(model.id, model.name)}
                  className="w-8 h-8 flex items-center justify-center text-signal-sell/60 hover:text-signal-sell hover:bg-signal-sell/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {models.length === 0 && (
          <div className="p-12 text-center">
            <Bot className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">등록된 모델이 없습니다</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-3 text-xs text-primary hover:underline"
            >
              모델 등록하기
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
