"use client";

function formatValue(value) {
  return Array.isArray(value) ? `[${value.join(", ")}]` : String(value);
}

export default function VariableInspector({ variables = {}, output = "" }) {
  const entries = Object.entries(variables);
  return (
    <div className="space-y-3">
      {entries.length > 0 ? (
        <dl className="grid gap-2 sm:grid-cols-2">
          {entries.map(([name, value]) => (
            <div
              key={name}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{name}</dt>
              <dd className="mt-0.5 font-mono text-xs">{formatValue(value)}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {output ? (
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900">
          Output: {output}
        </div>
      ) : null}
    </div>
  );
}
