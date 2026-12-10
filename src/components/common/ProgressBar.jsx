"use client";

import { useEffect, useRef } from "react";
import { useAnimate } from "motion/react-mini";

export default function ProgressBar({ value = 0, label, showPercent = true }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const [fill, animate] = useAnimate();
  const previous = useRef(clamped);
  useEffect(() => {
    const from = previous.current;
    previous.current = clamped;
    if (from === clamped || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = animate(fill.current, { transform: [`scaleX(${from/100})`, `scaleX(${clamped/100})`] }, { duration: .18 });
    return () => animation.stop();
  }, [animate, clamped, fill]);
  return (
    <div className="space-y-1.5">
      {label || showPercent ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label ? <span className="font-medium text-zinc-700 dark:text-zinc-300">{label}</span> : <span />}
          {showPercent ? <span className="font-mono text-zinc-600 dark:text-zinc-400">{clamped}%</span> : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || "Progress"}
        className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
      >
        <div ref={fill} style={{ transform: `scaleX(${clamped/100})` }}
          className="h-full origin-left rounded-full bg-indigo-700 dark:bg-indigo-300"
        />
      </div>
    </div>
  );
}
