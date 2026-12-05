"use client";

export default function LinkedListVisualizer({ items = [], nodes = [], activeIndexes = [] }) {
  const list = nodes.length ? nodes.map((n) => n.label) : items;
  if (!list.length) return null;
  const activeSet = new Set(activeIndexes);

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Linked list visualization">
      {list.map((value, index) => (
        <div key={`${index}-${String(value)}`} className="flex items-center gap-2">
          <div
            className={`rounded-lg border px-3 py-2 font-mono text-sm ${
              activeSet.has(index)
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            {String(value)}
          </div>
          {index < list.length - 1 ? <span className="text-zinc-400">→</span> : <span className="text-xs text-zinc-400">→ null</span>}
        </div>
      ))}
    </div>
  );
}
