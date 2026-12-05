"use client";

export default function TableSqlVisualizer({ items = [], activeIndexes = [] }) {
  if (!items.length) return null;
  const activeSet = new Set(activeIndexes);

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800" aria-label="SQL table rows">
      <table className="w-full text-left font-mono text-xs">
        <tbody>
          {items.map((row, idx) => (
            <tr
              key={`${idx}-${String(row)}`}
              className={`border-b border-zinc-200 last:border-0 dark:border-zinc-800 ${
                activeSet.has(idx)
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "bg-zinc-50 dark:bg-zinc-900"
              }`}
            >
              <td className="px-3 py-2 font-semibold opacity-70">Row {idx + 1}</td>
              <td className="px-3 py-2">{String(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
