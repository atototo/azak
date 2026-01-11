"use client";

import { useViewLimit } from "../contexts/ViewLimitContext";
import { useAuth } from "../contexts/AuthContext";
import { Coffee, Eye, Lock, ArrowRight } from "lucide-react";
import Link from "next/link";

/**
 * 조회 제한 안내 배너
 *
 * 비로그인 사용자에게 남은 무료 조회 횟수를 표시합니다.
 */
export default function ViewLimitBanner() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { remainingViews, viewedCount, dailyLimit, isLimitReached } = useViewLimit();

  // 로딩 중이거나 로그인한 사용자는 배너 표시 안 함
  if (authLoading || isAuthenticated) return null;

  // 제한에 도달한 경우
  if (isLimitReached) {
    return (
      <div className="bg-signal-sell/10 border-b border-signal-sell/20">
        <div className="max-w-5xl mx-auto px-4 py-2 md:pl-4 pl-14">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-signal-sell">
              <Lock className="w-3.5 h-3.5" />
              <span className="text-xs font-medium">
                오늘의 무료 조회를 모두 사용했습니다
              </span>
              <span className="text-[10px] font-mono text-signal-sell/70">
                [{viewedCount}/{dailyLimit}]
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="https://buymeacoffee.com/atototo"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-model-b text-white hover:bg-model-b/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1"
              >
                <Coffee className="w-3 h-3" />
                후원하기
              </a>
              <Link
                href="/login"
                className="text-muted-foreground hover:text-foreground text-[10px] transition-colors"
              >
                로그인
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 남은 조회 횟수 표시
  return (
    <div className="bg-model-b/10 border-b border-model-b/20">
      <div className="max-w-5xl mx-auto px-4 py-2 md:pl-4 pl-14">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-model-b">
            <Eye className="w-3.5 h-3.5" />
            <span className="text-xs">
              무료 조회{" "}
              <strong className="font-bold font-mono">{remainingViews}</strong>건 남음
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">
              [{viewedCount}/{dailyLimit}]
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="https://buymeacoffee.com/atototo"
              target="_blank"
              rel="noopener noreferrer"
              className="text-model-b hover:text-model-b/80 text-[10px] font-medium flex items-center gap-1 transition-colors"
            >
              <Coffee className="w-3 h-3" />
              후원하면 무제한
              <ArrowRight className="w-2.5 h-2.5" />
            </a>
            <Link
              href="/login"
              className="text-muted-foreground hover:text-foreground text-[10px] transition-colors"
            >
              로그인
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
