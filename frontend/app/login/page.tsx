"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/contexts/AuthContext";
import {
  Cookie,
  TrendingUp,
  ShieldCheck,
  Zap,
  Lock,
  Mail,
  ArrowRight,
  Activity,
  BarChart3,
  Cpu,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const item = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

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
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left Side: Brand & Benefits */}
      <div className="hidden lg:flex flex-col justify-center p-12 relative overflow-hidden bg-secondary/30">
        {/* Grid Background */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(to right, hsl(var(--primary)) 1px, transparent 1px),
              linear-gradient(to bottom, hsl(var(--primary)) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px'
          }} />
        </div>

        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-model-a/10 rounded-full blur-3xl" />

        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="relative z-10"
        >
          {/* Logo */}
          <motion.div variants={item} className="flex items-center gap-3 mb-10">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Cookie className="w-8 h-8 text-slate-900" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent tracking-tight">
                아작 AZAK
              </h1>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
                AI Stock Analysis Terminal
              </p>
            </div>
          </motion.div>

          {/* Main Headline */}
          <motion.div variants={item}>
            <h2 className="text-4xl font-bold text-foreground mb-4 leading-tight font-mono">
              <span className="text-primary">&gt;</span> AI와 함께 시장을
              <br />
              <span className="text-model-a">아작아작</span> 씹어먹자!
            </h2>
            <p className="text-muted-foreground text-sm mb-10 font-mono">
              // Real-time AI-powered stock analysis platform
            </p>
          </motion.div>

          {/* Features */}
          <div className="space-y-4">
            {[
              { icon: TrendingUp, text: "실시간 AI 기반 주식 상승률 예측", color: "text-signal-buy" },
              { icon: ShieldCheck, text: "데이터 기반의 안정적인 포트폴리오 제안", color: "text-model-a" },
              { icon: Zap, text: "초보자도 알기 쉬운 마켓 인사이트", color: "text-model-b" }
            ].map((feature, i) => (
              <motion.div
                key={i}
                variants={item}
                className="flex items-center gap-4 p-3 bg-background/50 border border-border hover:border-primary/50 transition-colors"
              >
                <div className={cn(
                  "w-10 h-10 flex items-center justify-center bg-secondary",
                  feature.color
                )}>
                  <feature.icon className="w-5 h-5" />
                </div>
                <span className="text-sm text-foreground">{feature.text}</span>
              </motion.div>
            ))}
          </div>

          {/* Stats Preview */}
          <motion.div variants={item} className="mt-10 grid grid-cols-3 gap-3">
            <div className="p-3 bg-background/30 border border-border">
              <div className="flex items-center gap-1.5 mb-1">
                <Activity className="w-3 h-3 text-signal-buy" />
                <span className="text-[9px] text-muted-foreground uppercase">Accuracy</span>
              </div>
              <p className="text-lg font-mono font-bold text-signal-buy">87.3%</p>
            </div>
            <div className="p-3 bg-background/30 border border-border">
              <div className="flex items-center gap-1.5 mb-1">
                <BarChart3 className="w-3 h-3 text-model-a" />
                <span className="text-[9px] text-muted-foreground uppercase">Stocks</span>
              </div>
              <p className="text-lg font-mono font-bold text-model-a">500+</p>
            </div>
            <div className="p-3 bg-background/30 border border-border">
              <div className="flex items-center gap-1.5 mb-1">
                <Cpu className="w-3 h-3 text-model-b" />
                <span className="text-[9px] text-muted-foreground uppercase">AI Models</span>
              </div>
              <p className="text-lg font-mono font-bold text-model-b">Multi</p>
            </div>
          </motion.div>
        </motion.div>

        {/* Decorative Terminal Lines */}
        <div className="absolute bottom-8 left-12 right-12 font-mono text-[10px] text-muted-foreground/30 space-y-1">
          <p>$ initializing market_analysis_engine...</p>
          <p>$ loading ai_models: [gpt-4o, claude-3.5, gemini-2.0]</p>
          <p className="text-signal-buy/50">$ system ready. awaiting authentication...</p>
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-12 relative bg-background">
        {/* Subtle Grid */}
        <div className="absolute inset-0 opacity-[0.02]">
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(to right, hsl(var(--foreground)) 1px, transparent 1px),
              linear-gradient(to bottom, hsl(var(--foreground)) 1px, transparent 1px)
            `,
            backgroundSize: '20px 20px'
          }} />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md relative z-10"
        >
          {/* Mobile Logo */}
          <div className="mb-8 lg:hidden flex flex-col items-center">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center mb-3 shadow-lg shadow-amber-500/20">
              <Cookie className="w-8 h-8 text-slate-900" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">아작 AZAK</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
              AI Stock Analysis Terminal
            </p>
          </div>

          {/* Login Card */}
          <div className="terminal-card">
            <div className="terminal-header flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-primary" />
              <span>Authentication</span>
              <span className="ml-auto text-[9px] opacity-60">secure_login.sh</span>
            </div>

            <div className="p-6">
              {/* Welcome Text */}
              <div className="mb-6">
                <h3 className="text-xl font-bold text-foreground mb-1">반갑습니다!</h3>
                <p className="text-sm text-muted-foreground">계정에 로그인하여 시작하세요.</p>
              </div>

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Email Field */}
                <div className="space-y-1.5">
                  <label className="data-label flex items-center gap-1.5">
                    <Mail className="w-3 h-3" />
                    이메일
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="w-full px-3 py-2.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors placeholder:text-muted-foreground/50 disabled:opacity-50"
                  />
                </div>

                {/* Password Field */}
                <div className="space-y-1.5">
                  <label className="data-label flex items-center gap-1.5">
                    <Lock className="w-3 h-3" />
                    비밀번호
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="w-full px-3 py-2.5 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors placeholder:text-muted-foreground/50 disabled:opacity-50"
                  />
                </div>

                {/* Error Message */}
                {error && (
                  <div className="p-3 bg-signal-sell/10 border border-signal-sell/30 text-signal-sell text-sm font-medium">
                    {error}
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className={cn(
                    "w-full py-3 text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all",
                    loading
                      ? "bg-secondary text-muted-foreground cursor-wait"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  )}
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      연결 중...
                    </>
                  ) : (
                    <>
                      로그인
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Footer */}
              <div className="mt-6 pt-6 border-t border-border text-center">
                <p className="text-xs text-muted-foreground">계정이 없으신가요?</p>
                <p className="mt-1 text-xs text-foreground">관리자에게 승인 요청을 보내세요.</p>
              </div>
            </div>
          </div>

          {/* Version Info */}
          <div className="mt-4 text-center">
            <p className="text-[10px] font-mono text-muted-foreground/50">
              AZAK Terminal v2.0 | Powered by Multi-AI Engine
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
