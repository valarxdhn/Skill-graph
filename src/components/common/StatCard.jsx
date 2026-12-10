export default function StatCard({ label, value, detail, description = detail }) {
  return (
    <article className="metric rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {description ? (
        <p className="mt-1 text-xs leading-5 text-zinc-600 dark:text-zinc-400">{description}</p>
      ) : null}
    </article>
  );
}
