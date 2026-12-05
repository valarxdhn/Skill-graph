"use client";

export default function ArrayVisualizer({ items = [], activeIndexes = [], mode = "array" }) {
  if (!items.length) return null;
  const activeSet = new Set(activeIndexes);
  const isVertical = mode === "stack";

  return (
    <ol
      className={isVertical ? "flex flex-col-reverse items-start gap-2" : "flex flex-wrap gap-2"}
      aria-label={`Illustrative ${mode} values`}
    >
      {items.map((item, index) => {
        const active = activeSet.has(index);
        return (
          <li
            key={`${index}-${String(item)}`}
            className={`min-w-12 rounded-lg border px-3 py-2 text-center font-mono text-sm ${
              active
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            <span className="block text-[10px] opacity-70">[{index}]</span>
            <span>{String(item)}</span>
          </li>
        );
      })}
    </ol>
  );
}
