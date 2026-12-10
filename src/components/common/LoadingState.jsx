export default function LoadingState({ label = "Loading..." }) {
  return (
    <p role="status" aria-live="polite" className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
      <span aria-hidden="true" className="mb-3 block h-1 w-20 rounded bg-indigo-300" />
      {label}
    </p>
  );
}
