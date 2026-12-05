"use client";

export default function SortingVisualizer({ items = [], activeIndexes = [] }) {
  if (!items.length) return null;
  const activeSet = new Set(activeIndexes);
  const numericValues = items.map((v) => (typeof v === "number" && Number.isFinite(v) ? v : 1));
  const maxVal = Math.max(...numericValues.map((v) => Math.abs(v)), 1);

  return (
    <div className="flex h-36 items-end gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
      {items.map((item, index) => {
        const num = typeof item === "number" && Number.isFinite(item) ? Math.abs(item) : 1;
        const heightPct = Math.max(15, Math.round((num / maxVal) * 100));
        const active = activeSet.has(index);
        return (
          <div key={`${index}-${String(item)}`} className="flex flex-1 flex-col items-center gap-1">
            <div
              style={{ height: `${heightPct}%` }}
              className={`w-full rounded-t transition-all ${
                active ? "bg-zinc-900 dark:bg-zinc-100" : "bg-zinc-400 dark:bg-zinc-600"
              }`}
            />
            <span className="font-mono text-xs">{String(item)}</span>
          </div>
        );
      })}
    </div>
  );
}
