"use client";

import { AlertTriangle, Database } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-white/5 bg-slate-950/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-10">
          {/* Disclaimer Card */}
          <Card className="border-amber-500/20 bg-amber-500/5 p-6 md:p-8">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
                  <AlertTriangle className="w-7 h-7 text-amber-500" />
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-amber-500 uppercase tracking-tight">Investment Disclaimer</h3>
                <div className="grid md:grid-cols-2 gap-6 text-sm text-slate-400 leading-relaxed">
                  <p>
                    아작이 제공하는 모든 정보는 <strong className="text-slate-200">투자 참고용으로만 제공</strong>되며
                    특정 주식 매매를 추천하거나 투자 결정의 유일한 근거로 사용되어서는 안 됩니다.
                  </p>
                  <p>
                    모든 투자에는 <strong className="text-slate-200">원금 손실 위험</strong>이 따르므로 투자 전 개인의
                    투자목표와 위험성향을 신중히 고려하시기 바라며,
                    당사는 제공된 정보로 인한 투자 결과에 대해 <strong className="text-slate-200">법적 책임을 지지 않습니다</strong>.
                  </p>
                </div>
                <p className="text-xs text-slate-500 pt-4 border-t border-white/5 opacity-80 italic">
                  AI 분석은 과거 데이터와 패턴을 기반으로 하며, 미래 성과를 보장하지 않습니다.
                  투자의 최종 결정은 반드시 투자자 본인의 판단과 책임하에 이루어져야 합니다.
                </p>
              </div>
            </div>
          </Card>

          {/* Bottom Section */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-8 border-t border-white/5 pt-10">
            <div className="flex items-center gap-3 opacity-60 grayscale hover:grayscale-0 transition-all cursor-default">
              <Database className="w-5 h-5" />
              <div className="text-xs">
                <p className="font-bold mb-0.5">DATA POWERED BY</p>
                <p>KRX, DART, KOREA INVESTMENT CORP.</p>
              </div>
            </div>

            <div className="text-center md:text-right space-y-2">
              <p className="text-sm text-slate-400">
                © {new Date().getFullYear()} <span className="text-primary font-bold">AZAK (아작)</span>. All rights reserved.
              </p>
              <p className="text-[10px] text-slate-600">
                본 서비스는 정보 제공 목적으로만 운영되며, 금융투자업 라이선스를 요구하는 영업 행위를 하지 않습니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
