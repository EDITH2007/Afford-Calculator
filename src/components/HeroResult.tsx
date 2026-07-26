"use client";

import React from "react";
import { GlassCard } from "./ui/GlassCard";
import { AnimatedNumber } from "./AnimatedNumber";
import { Sparkles, Clock, Flame } from "lucide-react";
import { VerdictState } from "@/lib/finance";

interface HeroResultProps {
  hoursRequired: number;
  daysRequired: number;
  verdict: VerdictState;
  currencySymbol: string;
}

export const HeroResult = React.memo(function HeroResult({
  hoursRequired,
  daysRequired,
  verdict,
  currencySymbol,
}: HeroResultProps) {
  const getGlowColor = () => {
    if (verdict.status === "guilt-free") return "emerald";
    if (verdict.status === "save-up") return "gold";
    return "rose";
  };

  const getVerdictLabel = () => {
    if (verdict.status === "guilt-free") return "Guilt-Free Splurge";
    if (verdict.status === "save-up") return "Plan & Save Up";
    return "High Financial Danger";
  };

  const getVerdictIcon = () => {
    if (verdict.status === "guilt-free") return <Sparkles className="w-6 h-6 text-emerald-400 animate-pulse" />;
    if (verdict.status === "save-up") return <Clock className="w-6 h-6 text-amber-400 animate-bounce-slow" />;
    return <Flame className="w-6 h-6 text-rose-400 animate-pulse" />;
  };

  const getGradientTextClass = () => {
    if (verdict.status === "guilt-free") return "text-gradient-emerald";
    if (verdict.status === "save-up") return "text-gradient-gold";
    return "text-gradient-rose";
  };

  const displayHours = isFinite(hoursRequired) ? hoursRequired : 9999;
  const displayDays = isFinite(daysRequired) ? daysRequired : 9999;

  return (
    <div className="space-y-6">
      {/* Primary Hour Result Display */}
      <GlassCard glowColor={getGlowColor()} className="text-center py-10 relative overflow-hidden" hoverEffect={false}>
        {/* Soft background ambient gradient glow mapping to health */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{ backgroundColor: verdict.color }}
        />
        
        <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground block mb-2 font-grotesk">
          Time Exchange Value
        </span>
        
        <div className="flex items-baseline justify-center gap-1 mb-2">
          <h1 className={`text-6xl sm:text-8xl font-black tracking-tighter font-grotesk ${getGradientTextClass()}`}>
            <AnimatedNumber value={displayHours} precision={1} />
          </h1>
          <span className="text-xl sm:text-2xl font-bold font-display text-muted-foreground ml-1">
            hours
          </span>
        </div>
        
        <p className="text-xs sm:text-sm font-medium text-white/80 max-w-sm mx-auto font-grotesk px-4">
          of focused life-energy traded away to own this item.
        </p>

        {isFinite(daysRequired) && daysRequired > 0 && (
          <div className="mt-4 pt-4 border-t border-white/5 text-xs text-muted-foreground font-grotesk flex justify-center items-center gap-2">
            <span>Equivalent to:</span>
            <span className="text-white font-bold">
              <AnimatedNumber value={displayDays} precision={1} /> calendar days
            </span>
            <span>of disposable saving.</span>
          </div>
        )}
      </GlassCard>

      {/* Verdict Detail Card */}
      <GlassCard glowColor={getGlowColor()} hoverEffect={false}>
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[10px] uppercase font-semibold text-muted-foreground block font-grotesk">Affordability Index</span>
            <h3 className={`text-2xl font-extrabold capitalize font-display ${getGradientTextClass()}`}>
              {getVerdictLabel()}
            </h3>
          </div>
          <div className={`p-2.5 rounded-xl ${verdict.badgeClass}`}>
            {getVerdictIcon()}
          </div>
        </div>

        <p className="text-sm text-muted-foreground mt-3 leading-relaxed font-grotesk">
          {verdict.recommendation}
        </p>
      </GlassCard>
    </div>
  );
});

export default HeroResult;
