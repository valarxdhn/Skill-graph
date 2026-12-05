"use client";

export default function OopDiagramVisualizer({ nodes = [], edges = [], items = [], activeIndexes = [] }) {
  const displayNodes = nodes.length
    ? nodes
    : items.map((item, idx) => ({ id: String(idx), label: String(item) }));
  if (!displayNodes.length) return null;
  const activeSet = new Set(activeIndexes);

  return (
    <div className="space-y-3" aria-label="OOP class and object diagram">
      <div className="grid gap-3 sm:grid-cols-2">
        {displayNodes.map((node, idx) => (
          <div
            key={node.id}
            className={`rounded-lg border p-3 font-mono text-xs ${
              activeSet.has(idx)
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            <p className="font-semibold">{node.label}</p>
            {node.parentId ? (
              <p className="mt-1 text-[11px] opacity-75">extends / instance of: {node.parentId}</p>
            ) : null}
          </div>
        ))}
      </div>
      {edges.length > 0 ? (
        <div className="flex flex-wrap gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          {edges.map((edge, idx) => (
            <span
              key={`${edge.from}-${edge.to}-${idx}`}
              className="rounded border border-zinc-200 px-2 py-0.5 font-mono dark:border-zinc-800"
            >
              {edge.from} → {edge.to}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
