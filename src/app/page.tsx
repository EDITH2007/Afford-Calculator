"use client";

import { useConvexAuth } from "convex/react";
import { Loader2, ArrowRight, ShieldCheck, Heart, Clock, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { GlassCard } from "@/components/ui/GlassCard";

export default function Home() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white relative overflow-hidden flex flex-col justify-between">
      {/* Decorative Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-900/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-amber-900/10 blur-[120px] pointer-events-none" />

      {/* Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-amber-500 flex items-center justify-center font-bold text-lg shadow-[0_0_15px_rgba(139,92,246,0.3)]">
            $
          </div>
          <span className="font-extrabold text-xl tracking-tight text-white">
            Can I Afford This?
          </span>
        </div>
        <div className="text-xs text-muted-foreground font-mono">v1.0.0-beta</div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto w-full px-6 py-12 md:py-24 grid md:grid-cols-12 gap-12 items-center z-10 flex-grow">
        <div className="md:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 py-1 text-xs font-semibold text-purple-300">
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
            Immersive Financial Trade-offs
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] text-white">
            Stop measuring costs in <span className="text-gradient-purple font-black">money</span>.<br />
            Measure them in <span className="text-gradient-gold font-black">life</span>.
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl">
            A premium tool that translates purchase prices into the hours of life worked, savings depletion rate, and compound investment opportunity cost.
          </p>

          {/* Key Value Cards */}
          <div className="grid sm:grid-cols-3 gap-4 pt-4">
            <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-2">
              <Clock className="w-5 h-5 text-purple-400" />
              <h3 className="font-bold text-white text-sm">Sweat Equity</h3>
              <p className="text-xs text-muted-foreground">See the exact hours of your finite life required to earn the purchase price.</p>
            </div>
            <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-2">
              <TrendingUp className="w-5 h-5 text-amber-400" />
              <h3 className="font-bold text-white text-sm">Opportunity Cost</h3>
              <p className="text-xs text-muted-foreground">Discover what that cash would become if left to compound in investments.</p>
            </div>
            <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-2">
              <Heart className="w-5 h-5 text-rose-400" />
              <h3 className="font-bold text-white text-sm">Cooling-Off Vault</h3>
              <p className="text-xs text-muted-foreground">Lock impulse items in a cooling-off vault to reset your spending dopamine.</p>
            </div>
          </div>
        </div>

        {/* CTA Card Container */}
        <div className="md:col-span-5 flex justify-center">
          <GlassCard className="w-full max-w-md mx-auto text-center p-8 flex flex-col justify-between items-center gap-6" glowColor="purple" hoverEffect={false}>
            <div className="space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-amber-500 flex items-center justify-center font-bold text-3xl mx-auto shadow-[0_0_20px_rgba(139,92,246,0.4)]">
                $
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">
                Unlock Emotional Clarity
              </h2>
              <p className="text-sm text-muted-foreground">
                Stop impulse buying, calculate compound opportunity costs, and start making decisions using worked hours instead of money.
              </p>
            </div>
            
            <Link
              href="/dashboard"
              className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-[0_4px_20px_0_rgba(139,92,246,0.3)] hover:shadow-[0_4px_20px_0_rgba(139,92,246,0.5)] group"
            >
              Launch Application
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </GlassCard>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto w-full px-6 py-6 border-t border-white/5 text-center text-xs text-muted-foreground z-10">
        <p>© {new Date().getFullYear()} Can I Afford This? — Build with emotional clarity. All rights reserved.</p>
      </footer>
    </main>
  );
}
