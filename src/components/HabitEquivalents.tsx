"use client";

import React from "react";
import { GlassCard } from "./ui/GlassCard";
import { AnimatedNumber } from "./AnimatedNumber";
import { Coffee, Tv, Dumbbell, Utensils, Laptop } from "lucide-react";

interface HabitEquivalentsProps {
  itemPrice: number;
}

interface HabitCostItem {
  name: string;
  cost: number;
  frequency: "daily" | "weekly" | "monthly" | "yearly";
}

const HABIT_DEFINITIONS: {
  name: string;
  cost: number;
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  glowColor: "none" | "purple" | "gold" | "rose" | "emerald";
}[] = [
  { name: "coffees", cost: 5, frequency: "daily", label: "Cups of Coffee", icon: Coffee, glowColor: "gold" },
  { name: "streaming subscriptions", cost: 15, frequency: "monthly", label: "Streaming Months", icon: Tv, glowColor: "purple" },
  { name: "gym memberships", cost: 50, frequency: "monthly", label: "Gym Membership Months", icon: Dumbbell, glowColor: "emerald" },
  { name: "weekly takeout meals", cost: 60, frequency: "weekly", label: "Takeout Meals", icon: Utensils, glowColor: "rose" },
  { name: "annual tech upgrades", cost: 1000, frequency: "yearly", label: "Annual Laptop Upgrades", icon: Laptop, glowColor: "purple" },
];

export const HabitEquivalents = React.memo(function HabitEquivalents({ itemPrice }: HabitEquivalentsProps) {
  if (itemPrice <= 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Coffee className="w-5 h-5 text-purple-400" />
        <h4 className="font-bold text-white text-md font-display">Habit & Lifestyle Equivalents</h4>
      </div>
      <p className="text-xs text-muted-foreground font-grotesk">
        What you could purchase instead for the price of this item:
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {HABIT_DEFINITIONS.map((habit) => {
          const rawCount = itemPrice / habit.cost;
          const count = rawCount % 1 === 0 ? rawCount : Number(rawCount.toFixed(1));
          const Icon = habit.icon;

          return (
            <GlassCard
              key={habit.name}
              glowColor={habit.glowColor}
              hoverEffect={true}
              className="p-4 flex flex-col justify-between items-center text-center group transition-all duration-300 hover:-translate-y-1 bg-white/[0.01] border-white/5"
            >
              <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Icon className="w-5 h-5 text-white/70 group-hover:text-white transition-colors" />
              </div>
              
              <div className="space-y-1">
                <div className="text-2xl font-black font-grotesk text-white">
                  ≈ <AnimatedNumber value={count} precision={count % 1 === 0 ? 0 : 1} />
                </div>
                <div className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider font-grotesk">
                  {habit.label}
                </div>
              </div>
              
              <div className="text-[9px] text-muted-foreground/60 font-mono mt-3">
                at ${habit.cost}/{habit.frequency === "daily" ? "day" : habit.frequency === "weekly" ? "wk" : habit.frequency === "monthly" ? "mo" : "yr"}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
});

export default HabitEquivalents;
