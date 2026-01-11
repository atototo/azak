"use client";

import { AlertTriangle, Database } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-12 border-t border-border bg-card">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Disclaimer Card */}
        <div className="terminal-card mb-8">
          <div className="terminal-header flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-signal-hold" />
            <span>Investment Disclaimer</span>
          </div>
          <div className="p-4 md:p-6">
            <div className="grid md:grid-cols-2 gap-4 text-sm text-muted-foreground leading-relaxed">
              <p>
                아작이 제공하는 모든 정보는 <strong className="text-foreground">투자 참고용으로만 제공</strong>되며
                특정 주식 매매를 추천하거나 투자 결정의 유일한 근거로 사용되어서는 안 됩니다.
              </p>
              <p>
                모든 투자에는 <strong className="text-foreground">원금 손실 위험</strong>이 따르므로 투자 전 개인의
                투자목표와 위험성향을 신중히 고려하시기 바라며,
                당사는 제공된 정보로 인한 투자 결과에 대해 <strong className="text-foreground">법적 책임을 지지 않습니다</strong>.
              </p>
            </div>
            <p className="text-xs text-muted-foreground/70 pt-4 mt-4 border-t border-border italic">
              AI 분석은 과거 데이터와 패턴을 기반으로 하며, 미래 성과를 보장하지 않습니다.
              투자의 최종 결정은 반드시 투자자 본인의 판단과 책임하에 이루어져야 합니다.
            </p>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 pt-6 border-t border-border">
          <div className="flex items-center gap-3 text-muted-foreground">
            <Database className="w-4 h-4" />
            <div className="text-xs">
              <p className="data-label mb-0.5">DATA POWERED BY</p>
              <p className="font-mono text-foreground/80">KRX, DART, KOREA INVESTMENT CORP.</p>
            </div>
          </div>

          <div className="text-center md:text-right space-y-1">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} <span className="text-primary font-bold">AZAK (아작)</span>. All rights reserved.
            </p>
            <p className="text-[10px] text-muted-foreground/60">
              본 서비스는 정보 제공 목적으로만 운영되며, 금융투자업 라이선스를 요구하는 영업 행위를 하지 않습니다.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
