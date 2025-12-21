"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/contexts/AuthContext";
import { Cookie, TrendingUp, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인에 실패했습니다");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-950 font-sans">
      {/* Left Side: Brand & Benefits */}
      <div className="hidden lg:flex flex-col justify-center p-12 relative overflow-hidden bg-slate-900">
        <div className="absolute inset-0 gold-gradient opacity-10 blur-3xl rounded-full -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px]" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl gold-gradient flex items-center justify-center shadow-2xl">
              <Cookie className="w-7 h-7 text-slate-900" />
            </div>
            <h1 className="text-4xl font-bold font-heading gold-gradient bg-clip-text text-transparent">
              아작 AZAK
            </h1>
          </div>

          <h2 className="text-5xl font-bold text-white mb-6 leading-tight">
            AI와 함께 시장을 <br />
            <span className="text-primary italic">아작아작</span> 씹어먹자!
          </h2>

          <div className="space-y-6 mt-12">
            {[
              { icon: TrendingUp, text: "실시간 AI 기반 주식 상승률 예측" },
              { icon: ShieldCheck, text: "데이터 기반의 안정적인 포트폴리오 제안" },
              { icon: Zap, text: "초보자도 알기 쉬운 마켓 인사이트" }
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="flex items-center gap-4 text-slate-300"
              >
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                  <item.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="text-lg font-medium">{item.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Decorative elements */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute right-[-100px] top-[10%] w-[300px] h-[300px] border border-white/5 rounded-full"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute right-[-50px] bottom-[10%] w-[200px] h-[200px] border border-white/5 rounded-full"
        />
      </div>

      {/* Right Side: Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-12 relative">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          <Card className="p-8 border-white/10 bg-slate-900/50 backdrop-blur-2xl shadow-2xl">
            <div className="mb-8 lg:hidden flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl gold-gradient flex items-center justify-center mb-4">
                <Cookie className="w-7 h-7 text-slate-900" />
              </div>
              <h1 className="text-2xl font-bold font-heading text-white">아작 AZAK</h1>
            </div>

            <div className="mb-8">
              <h3 className="text-2xl font-bold text-white mb-2">반갑습니다!</h3>
              <p className="text-slate-400">계정에 로그인하여 시작하세요.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 ml-1">이메일</label>
                <Input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/5 border-white/10 text-white h-12 px-4 focus:border-primary/50"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-sm font-medium text-slate-300">비밀번호</label>
                </div>
                <Input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/5 border-white/10 text-white h-12 px-4 focus:border-primary/50"
                  disabled={loading}
                />
              </div>

              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm font-medium">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-12 text-lg font-bold shadow-xl"
                disabled={loading}
              >
                {loading ? "연결 중..." : "로그인"}
              </Button>
            </form>

            <div className="mt-8 pt-8 border-t border-white/5 text-center text-sm text-slate-500">
              <p>계정이 없으신가요?</p>
              <p className="mt-1 text-slate-300 font-medium">관리자에게 승인 요청을 보내세요.</p>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
