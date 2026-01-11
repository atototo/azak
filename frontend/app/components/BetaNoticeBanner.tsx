"use client";

import { useState, useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";

/**
 * 베타 서비스 안내 배너
 *
 * 개인 프로젝트로 서버가 불안정할 수 있다는 양해를 구하는 배너입니다.
 * 닫기 버튼으로 숨길 수 있으며, 세션 동안 유지됩니다.
 */
export default function BetaNoticeBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // sessionStorage에서 닫기 상태 확인 (새로고침해도 유지, 탭 닫으면 초기화)
    const isDismissed = sessionStorage.getItem("betaNoticeDismissed");
    if (isDismissed === "true") {
      setDismissed(true);
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem("betaNoticeDismissed", "true");
  };

  // SSR에서는 렌더링하지 않음
  if (!mounted || dismissed) return null;

  return (
    <div className="bg-signal-hold/10 border-b border-signal-hold/20">
      <div className="max-w-5xl mx-auto px-4 py-2 md:pl-4 pl-14">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-signal-hold">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span className="text-xs sm:text-sm">
              <strong className="font-bold">실험적 프로젝트</strong>
              <span className="text-muted-foreground"> · 개인이 운영하는 사이드 프로젝트입니다. 서버가 불안정할 수 있으니 양해 부탁드립니다 🙏</span>
            </span>
          </div>
          <button
            onClick={handleDismiss}
            className="text-muted-foreground hover:text-foreground p-1 flex-shrink-0 transition-colors"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
