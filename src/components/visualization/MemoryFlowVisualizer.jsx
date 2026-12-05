"use client";

export default function MemoryFlowVisualizer({ items = [], activeIndexes = [], variables = {} }) {
  const entries = Object.entries(variables);
  const activeSet = new Set(activeIndexes);

  return (
    <div className="space-y-3" aria-label="Memory and execution flow">
      {items.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {items.map((stepLabel, idx) => (
            <div key={`${idx}-${String(stepLabel)}`} className="flex items-center gap-2">
              <span
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  activeSet.has(idx)
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
                }`}
              >
                {String(stepLabel)}
              </span>
              {idx < items.length - 1 ? <span className="text-zinc-400">→</span> : null}
            </div>
          ))}
        </div>
      ) : null}

      {entries.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-3">
          {entries.map(([name, value]) => (
            <div
              key={name}
              className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-center dark:border-zinc-800 dark:bg-zinc-900"
            >
              <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {name}
              </span>
              <span className="mt-1 block font-mono text-sm font-semibold">{String(value)}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
