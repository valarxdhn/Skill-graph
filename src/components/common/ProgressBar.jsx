"use client";

export default function ProgressBar({ value = 0, label, showPercent = true }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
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
        <div
          className="h-full rounded-full bg-zinc-900 transition-all duration-300 dark:bg-zinc-100"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
