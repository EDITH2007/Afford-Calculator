"use client";

import React from "react";
import { Clock, Scissors, Briefcase } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

interface SweatEquitySliderProps {
  value: number; // ranges from -100 to +100
  onChange: (val: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  fixedExpenses: number;
  hoursWorkedPerWeek: number;
  netHourlyWage: number;
  currencySymbol: string;
}

export function SweatEquitySlider({
  value,
  onChange,
  onDragStart,
  onDragEnd,
  fixedExpenses,
  hoursWorkedPerWeek,
  netHourlyWage,
  currencySymbol,
}: SweatEquitySliderProps) {
  // Compute adjustments based on slider value
  const cutAmount = value < 0 ? (Math.abs(value) / 100) * 0.5 * fixedExpenses : 0;
  const sideHustleHours = value > 0 ? (value / 100) * 20 : 0;

  return (
    <div className="space-y-4 bg-white/[0.01] border border-white/5 rounded-xl p-5 relative overflow-hidden">
      <div className="flex items-center gap-2 mb-1">
        <Clock className="w-5 h-5 text-purple-400" />
        <h4 className="font-bold text-white text-md font-display">Sweat Equity Adjustment</h4>
      </div>
      
      <p className="text-xs text-muted-foreground font-grotesk leading-relaxed">
        Simulate budget adjustments to see how they reduce the time or savings impact. Slide left to cut flexible expenses; slide right to add side-hustle work hours.
      </p>

      {/* Slider input element */}
      <div className="space-y-2 pt-2">
        <label htmlFor="sweat-equity-slider" className="sr-only">
          Sweat Equity Adjustment
        </label>
        <input
          id="sweat-equity-slider"
          type="range"
          min="-100"
          max="100"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          onMouseDown={onDragStart}
          onTouchStart={onDragStart}
          onMouseUp={onDragEnd}
          onTouchEnd={onDragEnd}
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key)) {
              onDragStart?.();
            }
          }}
          onKeyUp={(e) => {
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key)) {
              onDragEnd?.();
            }
          }}
          aria-valuemin={-100}
          aria-valuemax={100}
          aria-valuenow={value}
          aria-label="Sweat Equity Adjustment"
          className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
        />
        
        <div className="flex justify-between text-[10px] uppercase font-bold text-muted-foreground tracking-wider font-grotesk">
          <span className="flex items-center gap-1 text-rose-400">
            <Scissors className="w-3.5 h-3.5" /> Cut Expenses (-50%)
          </span>
          <span className="text-white">Baseline</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <Briefcase className="w-3.5 h-3.5" /> Side-Hustle (+20 hrs)
          </span>
        </div>
      </div>

      {/* Visual Result Details */}
      <div className="border-t border-white/5 pt-3 mt-2 text-xs font-grotesk">
        {value < 0 && (
          <div className="flex justify-between items-center bg-[#FF4D5E]/5 border border-[#FF4D5E]/10 p-2.5 rounded-lg">
            <span className="text-[#FF4D5E] font-semibold">Simulated Expense Cut:</span>
            <span className="text-white font-bold">
              -{currencySymbol}
              <AnimatedNumber value={cutAmount} precision={0} /> / mo
            </span>
          </div>
        )}
        
        {value === 0 && (
          <div className="text-center text-muted-foreground bg-white/[0.02] border border-white/5 p-2 rounded-lg italic">
            Currently using default baseline financials.
          </div>
        )}
        
        {value > 0 && (
          <div className="flex justify-between items-center bg-[#22E5A0]/5 border border-[#22E5A0]/10 p-2.5 rounded-lg">
            <span className="text-[#22E5A0] font-semibold">Extra Work Load:</span>
            <span className="text-white font-bold">
              +<AnimatedNumber value={sideHustleHours} precision={1} /> hrs / week
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default SweatEquitySlider;
