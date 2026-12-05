"use client";

export default function SystemFlowVisualizer({ items = [], activeIndexes = [] }) {
  if (!items.length) return null;
  const activeSet = new Set(activeIndexes);

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="System execution flow">
      {items.map((stage, idx) => (
        <div key={`${idx}-${String(stage)}`} className="flex items-center gap-2">
          <div
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              activeSet.has(idx)
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            {String(stage)}
          </div>
          {idx < items.length - 1 ? <span className="text-zinc-400">→</span> : null}
        </div>
      ))}
    </div>
  );
}
