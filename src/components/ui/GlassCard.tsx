import React from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  glowColor?: "purple" | "gold" | "rose" | "emerald" | "none";
  hoverEffect?: boolean;
}

export function GlassCard({
  children,
  className,
  glowColor = "none",
  hoverEffect = true,
  ...props
}: GlassCardProps) {
  const glowStyles = {
    purple: "border-[rgba(108,92,231,0.2)] shadow-[0_8px_32px_0_rgba(108,92,231,0.08)] hover:border-[rgba(108,92,231,0.35)] hover:shadow-[0_8px_32px_0_rgba(108,92,231,0.18)]",
    gold: "border-[rgba(255,176,32,0.18)] shadow-[0_8px_32px_0_rgba(255,176,32,0.06)] hover:border-[rgba(255,176,32,0.3)] hover:shadow-[0_8px_32px_0_rgba(255,176,32,0.12)]",
    rose: "border-[rgba(255,77,94,0.18)] shadow-[0_8px_32px_0_rgba(255,77,94,0.06)] hover:border-[rgba(255,77,94,0.3)] hover:shadow-[0_8px_32px_0_rgba(255,77,94,0.12)]",
    emerald: "border-[rgba(34,229,160,0.18)] shadow-[0_8px_32px_0_rgba(34,229,160,0.06)] hover:border-[rgba(34,229,160,0.3)] hover:shadow-[0_8px_32px_0_rgba(34,229,160,0.12)]",
    none: "border-white/8 shadow-[0_8px_32px_0_rgba(0,0,0,0.45)]",
  };

  return (
    <div
      className={cn(
        "glass-panel rounded-2xl p-6 transition-all duration-300 ease-out",
        hoverEffect && "hover:-translate-y-1 hover:bg-white/[0.04]",
        glowStyles[glowColor],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
