"use client";

function formatValue(value) {
  if (value === undefined) return "undefined";
  if (value === null) return "null";
  return Array.isArray(value) ? `[${value.join(", ")}]` : String(value);
}

function inferType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "string" && value.startsWith("[") && value.endsWith("]")) return "array";
  if (typeof value === "string" && value.startsWith("{") && value.endsWith("}")) return "object";
  return typeof value;
}

export default function VariableInspector({
  variables = {},
  previousVariables = null,
  callStack = [],
  output = "",
}) {
  const entries = Object.entries(variables);
  return (
    <div className="space-y-3">
      {entries.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Memory & Variables
          </p>
          <dl className="grid gap-2 sm:grid-cols-2">
            {entries.map(([name, value]) => {
              const formatted = formatValue(value);
              const hasPrev =
                previousVariables &&
                Object.prototype.hasOwnProperty.call(previousVariables, name);
              const prevFormatted = hasPrev ? formatValue(previousVariables[name]) : null;
              const changed = hasPrev && prevFormatted !== formatted;

              return (
                <div
                  key={name}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    changed
                      ? "border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-800"
                      : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      {name}
                    </dt>
                    <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                      {inferType(value)}
                    </span>
                  </div>
                  <dd className="mt-0.5 font-mono text-xs">
                    {changed ? (
                      <span>
                        <span className="text-zinc-500 line-through dark:text-zinc-400">
                          {prevFormatted}
                        </span>{" "}
                        → <span className="font-semibold">{formatted}</span>
                      </span>
                    ) : (
                      formatted
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      ) : null}

      {Array.isArray(callStack) && callStack.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Call Stack
          </p>
          <ul className="flex flex-col-reverse gap-1 font-mono text-xs">
            {callStack.map((frameLabel, idx) => (
              <li
                key={`${idx}-${frameLabel}`}
                className="rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {frameLabel}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {output ? (
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900">
          <span className="font-semibold">Output:</span> {output}
        </div>
      ) : null}
    </div>
  );
}
