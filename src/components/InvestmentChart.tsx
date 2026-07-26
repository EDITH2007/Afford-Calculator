"use client";

import React, { useMemo } from "react";
import { GlassCard } from "./ui/GlassCard";
import { AnimatedNumber } from "./AnimatedNumber";
import { getInvestmentProjection } from "@/lib/finance";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine
} from "recharts";
import { TrendingUp, Award } from "lucide-react";

interface InvestmentChartProps {
  itemPrice: number;
  currencySymbol: string;
  annualReturn?: number;
}

export const InvestmentChart = React.memo(function InvestmentChart({ itemPrice, currencySymbol, annualReturn = 0.08 }: InvestmentChartProps) {
  // Generate year-by-year projection from Year 0 to Year 30
  const chartData = useMemo(() => {
    const years = Array.from({ length: 31 }, (_, i) => i);
    const data = getInvestmentProjection(itemPrice, years, annualReturn);
    return data.map((d) => ({
      year: d.year,
      "Future Value": d.futureValue,
      "Initial Principal": d.totalInvested,
      "Interest Earned": d.interestEarned,
    }));
  }, [itemPrice, annualReturn]);

  const y10 = chartData[10]?.["Future Value"] || 0;
  const y20 = chartData[20]?.["Future Value"] || 0;
  const y30 = chartData[30]?.["Future Value"] || 0;

  if (itemPrice <= 0) return null;

  return (
    <GlassCard glowColor="purple" hoverEffect={false} className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-purple-400" />
          <h4 className="font-bold text-white text-md font-display">Investment Opportunity Cost</h4>
        </div>
        
        <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider font-grotesk">
          Projected Value at 8% Return
        </div>
      </div>

      {/* Grid of future value statistics */}
      <div className="grid grid-cols-3 gap-4 mb-6 border-b border-white/5 pb-4 font-grotesk">
        <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3 text-center">
          <span className="text-[10px] text-muted-foreground font-semibold block uppercase">10 Years</span>
          <span className="text-sm font-extrabold text-white font-mono">
            {currencySymbol}
            <AnimatedNumber value={y10} precision={0} format={true} />
          </span>
        </div>
        <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3 text-center">
          <span className="text-[10px] text-muted-foreground font-semibold block uppercase">20 Years</span>
          <span className="text-sm font-extrabold text-white font-mono">
            {currencySymbol}
            <AnimatedNumber value={y20} precision={0} format={true} />
          </span>
        </div>
        <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3 text-center animate-pulse-glow" style={{ "--glow": "rgba(139,92,246,0.15)" } as React.CSSProperties}>
          <span className="text-[10px] text-purple-400 font-semibold block uppercase flex items-center justify-center gap-1">
            <Award className="w-3 h-3" /> 30 Years
          </span>
          <span className="text-md font-black text-purple-300 font-mono">
            {currencySymbol}
            <AnimatedNumber value={y30} precision={0} format={true} />
          </span>
        </div>
      </div>

      <div className="w-full h-[220px] font-mono text-[9px] relative -left-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorFutureValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorPrincipal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#71717a" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#71717a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="year" stroke="#71717a" fontSize={9} strokeOpacity={0.3} tickLine={false} />
            <YAxis
              stroke="#71717a"
              fontSize={9}
              strokeOpacity={0.3}
              tickLine={false}
              tickFormatter={(v) => `${currencySymbol}${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
            />
            <Tooltip
              contentStyle={{ background: "#0b0d12", borderColor: "rgba(255,255,255,0.08)", borderRadius: "8px" }}
              labelStyle={{ color: "#71717a", fontWeight: "bold" }}
              itemStyle={{ color: "#ffffff" }}
              formatter={(value) => [`${currencySymbol}${Number(value).toLocaleString()}`]}
              labelFormatter={(label) => `Year ${label}`}
            />
            <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: "9px" }} />
            <Area
              type="monotone"
              name="Future Value (Invested)"
              dataKey="Future Value"
              stroke="#a78bfa"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorFutureValue)"
            />
            
            <Area
              type="monotone"
              name="Initial Principal"
              dataKey="Initial Principal"
              stroke="#52525b"
              strokeDasharray="4 4"
              fillOpacity={1}
              fill="url(#colorPrincipal)"
            />
            
            <ReferenceLine x={10} stroke="#ffffff" strokeOpacity={0.15} strokeDasharray="3 3" />
            <ReferenceLine x={20} stroke="#ffffff" strokeOpacity={0.15} strokeDasharray="3 3" />
            <ReferenceLine x={30} stroke="#ffffff" strokeOpacity={0.15} strokeDasharray="3 3" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
});

export default InvestmentChart;
