"use client";

import React, { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { theme } from "@/lib/theme";
import { VerdictState } from "@/lib/finance";

interface ThreeVisualProps {
  verdict: VerdictState;
  price: number;
  hoursRequired: number;
  hoursWorked: number;
  isDragging?: boolean;
}

// Dynamically import the heavy 3D R3F Canvas components, isolated from standard bundle
const ThreeCanvasVisual = dynamic(() => import("./ThreeCanvasVisual"), {
  ssr: false,
  loading: () => <ThreeVisualLoading />,
});

// Loading fallback spinner matching design themes
function ThreeVisualLoading() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3">
      <div className="w-9 h-9 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
      <span className="text-xs text-muted-foreground font-semibold font-grotesk tracking-wide">
        Warming engine...
      </span>
    </div>
  );
}

// Media query hook to detect prefers-reduced-motion
const usePrefersReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const listener = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, []);

  return prefersReducedMotion;
};

// WebGL support and mobile/low-end screen width detection hook
const useWebGLAndMobileDetect = () => {
  const [isMobileOrLowEnd, setIsMobileOrLowEnd] = useState(false);

  useEffect(() => {
    // 1. Check screen width or mobile agent
    const isMobileDevice =
      window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent);

    // 2. Check WebGL rendering capability
    let hasWebGL = false;
    try {
      const canvas = document.createElement("canvas");
      hasWebGL = !!(
        window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
      );
    } catch (e) {
      hasWebGL = false;
    }

    setIsMobileOrLowEnd(isMobileDevice || !hasWebGL);
  }, []);

  return isMobileOrLowEnd;
};

export const ThreeVisual = React.memo(function ThreeVisual({
  verdict,
  price,
  hoursRequired,
  hoursWorked,
  isDragging = false,
}: ThreeVisualProps) {
  const isMobileOrLowEnd = useWebGLAndMobileDetect();
  const prefersReducedMotion = usePrefersReducedMotion();

  // Color mappings
  const strokeColor = useMemo(() => {
    return verdict.color;
  }, [verdict.color]);

  // Compute fill ratio capped between 0 and 1
  const fillRatio = useMemo(() => {
    if (hoursRequired <= 0) return 1.0;
    return Math.min(1.0, hoursWorked / hoursRequired);
  }, [hoursRequired, hoursWorked]);

  const percentage = Math.round(fillRatio * 100);

  return (
    <div className="w-full h-[320px] md:h-[400px] rounded-2xl overflow-hidden relative border border-white/8 bg-gradient-to-b from-[#0B0D12] via-[#111420]/40 to-[#0B0D12]">
      {isMobileOrLowEnd ? (
        // 2D Fallback Container for mobile/low-end devices
        <div className="w-full h-full relative flex items-center justify-center">
          {/* Fallback HUD overlay */}
          <div className="absolute top-4 left-4 z-10 pointer-events-none bg-black/60 border border-white/5 px-3 py-1.5 rounded-lg backdrop-blur-md">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold block">
              2D Performance Ring
            </span>
            <span
              className="text-sm font-bold capitalize"
              style={{ color: verdict.color }}
            >
              {verdict.status === "save-up" ? "caution" : verdict.status}
            </span>
          </div>

          <div className="absolute bottom-4 right-4 z-10 pointer-events-none bg-black/60 border border-white/5 px-3 py-1.5 rounded-lg backdrop-blur-md">
            <span className="text-xs text-muted-foreground block font-mono">Weight Index</span>
            <span className="text-sm font-bold font-mono">{(price / 100).toFixed(0)} kg</span>
          </div>

          {/* SVG Progress Ring */}
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
              {/* Backing track circle */}
              <circle
                cx="60"
                cy="60"
                r="50"
                className="stroke-white/5 fill-none"
                strokeWidth="6"
              />
              {/* Sweeping progress circle */}
              <motion.circle
                cx="60"
                cy="60"
                r="50"
                className="fill-none"
                strokeWidth="7"
                stroke={strokeColor}
                strokeLinecap="round"
                strokeDasharray="314.159"
                initial={{ strokeDashoffset: 314.159 }}
                animate={{ strokeDashoffset: 314.159 * (1 - fillRatio) }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.85,
                  ease: "easeOut",
                }}
              />
            </svg>
            {/* Center HUD statistics */}
            <div className="absolute text-center flex flex-col items-center">
              <span className="text-3xl font-black font-grotesk tracking-tighter text-white">
                {percentage}%
              </span>
              <span className="text-[9px] uppercase tracking-widest text-muted-foreground font-semibold">
                Hours Covered
              </span>
            </div>
          </div>
        </div>
      ) : (
        // High-end 3D WebGL Canvas
        <>
          {/* HUD overlay inside 3D viewer */}
          <div className="absolute top-4 left-4 z-10 pointer-events-none bg-black/60 border border-white/5 px-3 py-1.5 rounded-lg backdrop-blur-md">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold block">
              3D Verdict Engine
            </span>
            <span
              className="text-sm font-bold capitalize"
              style={{ color: verdict.color }}
            >
              {verdict.status === "save-up" ? "caution" : verdict.status}
            </span>
          </div>

          <div className="absolute bottom-4 right-4 z-10 pointer-events-none bg-black/60 border border-white/5 px-3 py-1.5 rounded-lg backdrop-blur-md">
            <span className="text-xs text-muted-foreground block font-mono">Weight Index</span>
            <span className="text-sm font-bold font-mono">{(price / 100).toFixed(0)} kg</span>
          </div>

          <ThreeCanvasVisual
            verdict={verdict}
            price={price}
            hoursRequired={hoursRequired}
            hoursWorked={hoursWorked}
            prefersReducedMotion={prefersReducedMotion}
            isDragging={isDragging}
          />
        </>
      )}
    </div>
  );
});

export default ThreeVisual;
