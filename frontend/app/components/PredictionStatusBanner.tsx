"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

interface PredictionStatus {
  has_active_tasks: boolean;
  active_tasks: {
    [key: string]: {
      status: string;
      total: number;
      completed: number;
      failed: number;
      description: string;
    };
  };
}

export default function PredictionStatusBanner() {
  const [status, setStatus] = useState<PredictionStatus | null>(null);

  useEffect(() => {
    // 초기 로드
    fetchStatus();

    // 5초마다 폴링
    const interval = setInterval(fetchStatus, 5000);

    return () => clearInterval(interval);
  }, []);

  async function fetchStatus() {
    try {
      const res = await fetch("/api/ab-test/prediction-status");
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch (error) {
      console.error("Failed to fetch prediction status:", error);
    }
  }

  if (!status || !status.has_active_tasks) {
    return null;
  }

  const activeTasks = Object.values(status.active_tasks);
  if (activeTasks.length === 0) {
    return null;
  }

  const task = activeTasks[0];
  const progress = task.total > 0 ? Math.round(((task.completed + task.failed) / task.total) * 100) : 0;

  return (
    <div className="bg-model-a/10 border-b border-model-a/20">
      <div className="max-w-5xl mx-auto px-4 py-2.5 md:pl-4 pl-14">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Loader2 className="w-4 h-4 text-model-a animate-spin" />
            <div>
              <div className="text-sm font-medium text-model-a">{task.description}</div>
              <div className="text-xs text-muted-foreground">
                {task.completed + task.failed} / {task.total} 완료
                <span className="ml-1 font-mono">({progress}%)</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-32 sm:w-48 bg-secondary h-1.5 overflow-hidden">
              <div
                className="bg-model-a h-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs font-mono text-model-a">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
