export default function LoadingState({ label = "Loading..." }) {
  return (
    <p role="status" aria-live="polite" className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
      {label}
    </p>
  );
}
