"use client";

import React, { useEffect, useRef } from "react";
import { useMotionValue, useSpring, animate } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  precision?: number;
  prefix?: string;
  suffix?: string;
  format?: boolean;
}

/**
 * AnimatedNumber Component
 * Animates a number count using Framer Motion springs for high performance.
 */
export function AnimatedNumber({
  value,
  precision = 0,
  prefix = "",
  suffix = "",
  format = false,
}: AnimatedNumberProps) {
  const safeValue = typeof value === "number"
    ? (isNaN(value) ? 0 : value)
    : (Number(value) || 0);

  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(safeValue); // Initialize at current value to prevent jump on load
  const springValue = useSpring(motionValue, {
    damping: 28,
    stiffness: 110,
    mass: 0.8,
  });

  useEffect(() => {
    animate(motionValue, safeValue, { duration: 0.8, ease: "easeOut" });
  }, [safeValue, motionValue]);

  useEffect(() => {
    return springValue.on("change", (latest) => {
      if (ref.current) {
        let displayStr = "";
        
        // Ensure latest is a number to prevent crashes
        const latestNum = typeof latest === "number" ? (isNaN(latest) ? 0 : latest) : 0;
        
        if (format) {
          displayStr = Number(latestNum.toFixed(precision)).toLocaleString(undefined, {
            minimumFractionDigits: precision,
            maximumFractionDigits: precision,
          });
        } else {
          displayStr = latestNum.toFixed(precision);
        }
        
        ref.current.textContent = `${prefix}${displayStr}${suffix}`;
      }
    });
  }, [springValue, precision, prefix, suffix, format]);

  // SSR Initial Render support
  const initialDisplay = format
    ? safeValue.toLocaleString(undefined, {
        minimumFractionDigits: precision,
        maximumFractionDigits: precision,
      })
    : safeValue.toFixed(precision);

  return (
    <span ref={ref} className="font-grotesk">
      {prefix}
      {initialDisplay}
      {suffix}
    </span>
  );
}

export default AnimatedNumber;
