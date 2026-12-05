"use client";

export default function HashTableVisualizer({ items = [], activeIndexes = [] }) {
  if (!items.length) return null;
  const activeSet = new Set(activeIndexes);

  return (
    <div className="space-y-2" aria-label="Hash table buckets">
      {items.map((bucket, idx) => (
        <div
          key={`${idx}-${String(bucket)}`}
          className={`flex items-center gap-3 rounded-lg border px-3 py-2 font-mono text-xs ${
            activeSet.has(idx)
              ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
              : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
          }`}
        >
          <span className="w-16 shrink-0 font-semibold opacity-75">Bucket [{idx}]</span>
          <span>{String(bucket)}</span>
        </div>
      ))}
    </div>
  );
}
