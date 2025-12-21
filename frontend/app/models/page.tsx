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
  AlertCircle,
  Database,
  Cloud,
  ChevronRight
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
      <div className="space-y-8">
        <div className="flex justify-between items-end">
          <Skeleton className="h-20 w-1/3" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold font-heading text-white tracking-tight">
            AI 엔진 <span className="gold-gradient bg-clip-text text-transparent">매니지먼트</span>
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">분석 아키텍처를 구성하는 LLM 모델 라인업입니다.</p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className={cn(
            "h-12 px-6 font-bold shadow-lg transition-all",
            showAddForm ? "bg-slate-800 text-slate-400" : "gold-gradient text-slate-900"
          )}
        >
          {showAddForm ? "취소" : <><Plus className="w-5 h-5 mr-2" /> 모델 등록</>}
        </Button>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary" /> 새 인사이트 엔진 등록
                </CardTitle>
                <CardDescription>연동할 LLM 프로바이더와 식별자를 입력하세요.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddModel} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Model Name</label>
                    <Input
                      placeholder="e.g. GPT-4o"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Provider</label>
                    <select
                      value={formData.provider}
                      onChange={e => setFormData({ ...formData, provider: e.target.value })}
                      className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-md text-sm focus:ring-1 focus:ring-primary outline-none"
                    >
                      <option value="openrouter">OpenRouter</option>
                      <option value="openai">OpenAI</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Identifier</label>
                    <Input
                      placeholder="e.g. gpt-4o-2024-05-13"
                      value={formData.model_identifier}
                      onChange={e => setFormData({ ...formData, model_identifier: e.target.value })}
                      required
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button type="submit" className="w-full h-10 gold-gradient text-slate-900 font-bold">등록 실행</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Active Models", value: models.filter(m => m.is_active).length, icon: Power, color: "text-emerald-400" },
          { label: "Providers", value: new Set(models.map(m => m.provider)).size, icon: Cloud, color: "text-blue-400" },
          { label: "Model Architecture", value: "Mixed", icon: Cpu, color: "text-purple-400" }
        ].map((stat, i) => (
          <Card key={i} className="bg-white/5 border-white/5">
            <div className="p-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{stat.label}</p>
                <p className={cn("text-3xl font-extrabold font-mono mt-1", stat.color)}>{stat.value}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                <stat.icon className={cn("w-6 h-6", stat.color)} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Models Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {models.map((model) => (
          <motion.div
            key={model.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className={cn(
              "h-full flex flex-col transition-all group overflow-hidden",
              model.is_active ? "bg-slate-900/50 hover:border-primary/50" : "bg-black/40 grayscale opacity-60"
            )}>
              <div className="absolute top-0 left-0 w-1 h-full transition-all group-hover:w-2" style={{ backgroundColor: model.is_active ? '#eab308' : '#334155' }} />

              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-xl">{model.name}</CardTitle>
                      <Badge variant={model.provider === 'openai' ? 'info' : 'secondary'} className="text-[9px] uppercase tracking-tighter">
                        {model.provider}
                      </Badge>
                    </div>
                    <CardDescription className="font-mono text-[10px] break-all opacity-60">ID: {model.model_identifier}</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleToggleActive(model.id)}
                    className={cn(
                      "rounded-full h-8 w-8",
                      model.is_active ? "text-emerald-400 bg-emerald-400/10 hover:bg-emerald-400/20" : "text-slate-500 bg-slate-500/10"
                    )}
                  >
                    {model.is_active ? <Power className="w-4 h-4" /> : <PowerOff className="w-4 h-4" />}
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="flex-1">
                <p className="text-sm text-slate-400 line-clamp-3">
                  {model.description || "해당 모델에 대한 설명이 등록되지 않았습니다. 분석 로직에서 이 모델을 사용하여 주식 동향을 파악합니다."}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant="outline" className="text-[10px] border-white/5 hover:bg-white/5 font-normal">NLP Analysis</Badge>
                  <Badge variant="outline" className="text-[10px] border-white/5 hover:bg-white/5 font-normal">Impact Scoring</Badge>
                  {model.is_active && <Badge variant="outline" className="text-[10px] border-primary/20 bg-primary/5 text-primary">Active Run</Badge>}
                </div>
              </CardContent>

              <CardFooter className="bg-white/5 px-6 py-4 flex justify-between items-center">
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-2">
                  <Settings2 className="w-3 h-3" /> System Node
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteModel(model.id, model.name)}
                  className="text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        ))}
      </div>

      {models.length === 0 && (
        <div className="p-20 text-center rounded-3xl border border-dashed border-white/10 bg-white/5">
          <Bot className="w-12 h-12 text-slate-700 mx-auto mb-4" />
          <p className="text-slate-400 text-lg font-medium">구성된 모델이 존재하지 않습니다.</p>
          <Button variant="link" onClick={() => setShowAddForm(true)} className="mt-2">엔진 등록 시작하기</Button>
        </div>
      )}
    </div>
  );
}
