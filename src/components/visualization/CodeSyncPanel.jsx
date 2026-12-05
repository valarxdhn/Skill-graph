"use client";

export default function CodeSyncPanel({ sourceCode = "", activeLine = null }) {
  if (!sourceCode) return null;
  const lines = sourceCode.split("\n");

  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        Synchronized Code
      </p>
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50 p-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900">
        {lines.map((lineText, idx) => {
          const lineNumber = idx + 1;
          const isActive = activeLine === lineNumber;
          return (
            <div
              key={lineNumber}
              className={`flex items-start gap-2 rounded px-2 py-0.5 transition-colors ${
                isActive
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "text-zinc-700 dark:text-zinc-300"
              }`}
            >
              <span className="w-5 shrink-0 select-none text-right opacity-60">{lineNumber}</span>
              <span className="w-3 shrink-0 select-none">{isActive ? "▶" : " "}</span>
              <span className="whitespace-pre">{lineText || " "}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
