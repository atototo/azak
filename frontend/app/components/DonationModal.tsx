"use client";

import { useViewLimit } from "../contexts/ViewLimitContext";
import { X, Coffee, Lock, Cookie, Zap, Heart, ArrowRight, Shield } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Buy Me a Coffee 링크
 */
const BUYMEACOFFEE_URL = "https://buymeacoffee.com/atototo";

/**
 * 후원 안내 모달 컴포넌트
 *
 * 비로그인 사용자가 하루 무료 조회 제한에 도달했을 때 표시됩니다.
 * 친근한 톤으로 서비스를 소개하고 후원을 유도합니다.
 */
export default function DonationModal() {
  const { showDonationModal, closeDonationModal, viewedCount, dailyLimit } = useViewLimit();

  if (!showDonationModal) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* 배경 오버레이 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-background/80 backdrop-blur-sm"
          onClick={closeDonationModal}
        />

        {/* 모달 컨텐츠 */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          className="relative terminal-card max-w-md w-full overflow-hidden"
        >
          {/* 헤더 */}
          <div className="bg-gradient-to-r from-signal-sell/20 to-model-b/20 border-b border-border px-6 py-6 text-center relative">
            <div className="flex justify-center mb-3">
              <div className="w-14 h-14 bg-signal-sell/20 border border-signal-sell/30 flex items-center justify-center">
                <Lock className="w-7 h-7 text-signal-sell" />
              </div>
            </div>
            <h2 className="text-lg font-bold text-foreground mb-1">
              오늘의 무료 조회를 모두 사용했습니다
            </h2>
            <p className="text-xs font-mono text-muted-foreground">
              {viewedCount}/{dailyLimit}건 조회 완료
            </p>

            {/* 닫기 버튼 */}
            <button
              onClick={closeDonationModal}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 본문 */}
          <div className="p-6">
            {/* 서비스 소개 */}
            <div className="mb-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 bg-gradient-to-br from-amber-400 to-yellow-500 rounded flex items-center justify-center">
                  <Cookie className="w-4 h-4 text-slate-900" />
                </div>
                <h3 className="font-bold text-foreground text-sm">아작(Azak) 소개</h3>
              </div>
              <p className="text-muted-foreground text-xs leading-relaxed">
                10분마다 시장 동향을 파악하고, 여러 AI 모델이 종목을 분석합니다.
                같은 데이터를 보고도 AI마다 다른 판단을 내리는 게 흥미롭습니다.
              </p>
              <p className="text-muted-foreground/70 text-xs mt-2">
                거창한 스타트업이 아니라 실험용 프로젝트입니다.
                회사 일 끝나고 짬날 때마다 붙여보는 사이드 실험 수준입니다.
              </p>
            </div>

            {/* 후원 안내 */}
            <div className="bg-model-b/10 border border-model-b/20 p-4 mb-5">
              <div className="flex items-center gap-2 mb-2">
                <Coffee className="w-4 h-4 text-model-b" />
                <h3 className="font-bold text-model-b text-sm">커피 한 잔의 응원</h3>
              </div>
              <p className="text-foreground/80 text-xs leading-relaxed mb-2">
                이 서비스가 도움이 됐다면 커피 한 잔 사주시면 감사하겠습니다.
                진짜 엄청난 동기부여가 됩니다.
              </p>
              <p className="text-model-b text-xs flex items-start gap-1">
                <Zap className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span>
                  감사의 의미로 <strong className="text-foreground">체험용 계정 코드</strong>를 이메일로 제공해드립니다.
                </span>
              </p>
            </div>

            {/* 버튼들 */}
            <div className="space-y-2">
              <a
                href={BUYMEACOFFEE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full bg-model-b hover:bg-model-b/90 text-white font-bold py-3 px-4 text-sm uppercase tracking-wider transition-colors"
              >
                <Coffee className="w-4 h-4" />
                Buy Me a Coffee
                <ArrowRight className="w-4 h-4" />
              </a>

              <div className="flex gap-2">
                <Link
                  href="/login"
                  className="flex-1 text-center bg-secondary hover:bg-secondary/80 text-foreground font-medium py-2.5 px-4 text-xs transition-colors"
                >
                  로그인
                </Link>
                <button
                  onClick={closeDonationModal}
                  className="flex-1 text-center bg-secondary hover:bg-secondary/80 text-muted-foreground font-medium py-2.5 px-4 text-xs transition-colors"
                >
                  나중에
                </button>
              </div>
            </div>
          </div>

          {/* 푸터 */}
          <div className="border-t border-border px-6 py-3 text-center">
            <p className="text-[10px] text-muted-foreground font-mono">
              내일이 되면 무료 조회가 다시 충전됩니다
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
