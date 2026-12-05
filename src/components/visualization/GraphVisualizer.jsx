"use client";

export default function GraphVisualizer({ nodes = [], edges = [], items = [], activeIndexes = [] }) {
  const displayNodes = nodes.length
    ? nodes
    : items.map((item, idx) => ({ id: String(idx), label: String(item) }));
  if (!displayNodes.length) return null;
  const activeSet = new Set(activeIndexes);

  return (
    <div className="space-y-3" aria-label="Graph visualization">
      <div className="flex flex-wrap gap-2">
        {displayNodes.map((node, index) => (
          <span
            key={node.id}
            className={`rounded-full border px-3 py-1.5 font-mono text-xs ${
              activeSet.has(index)
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            {node.label}
          </span>
        ))}
      </div>
      {edges.length > 0 ? (
        <div className="flex flex-wrap gap-2 text-xs text-zinc-600 dark:text-zinc-400">
          {edges.map((edge, idx) => (
            <span key={`${edge.from}-${edge.to}-${idx}`} className="rounded border border-zinc-200 px-2 py-0.5 font-mono dark:border-zinc-800">
              {edge.from} → {edge.to}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
