"use client";

export default function TreeVisualizer({ nodes = [], items = [], activeIndexes = [] }) {
  const displayNodes = nodes.length
    ? nodes
    : items.map((item, idx) => ({ id: String(idx), label: String(item), parentId: idx === 0 ? null : String(Math.floor((idx - 1) / 2)) }));

  if (!displayNodes.length) return null;
  const activeSet = new Set(activeIndexes);

  return (
    <div className="space-y-2" aria-label="Tree visualization">
      <div className="flex flex-wrap gap-2">
        {displayNodes.map((node, index) => (
          <div
            key={node.id}
            className={`rounded-lg border px-3 py-2 font-mono text-xs ${
              activeSet.has(index)
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            <span className="font-semibold">{node.label}</span>
            {node.parentId ? <span className="ml-1.5 opacity-70">(parent: {node.parentId})</span> : <span className="ml-1.5 opacity-70">(root)</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
