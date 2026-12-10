import Link from "next/link";

export default function EmptyState({ title, description, actionHref, actionLabel, children }) {
  return (
    <section className="empty-state rounded-lg border border-dashed border-zinc-300 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-950">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-zinc-700 dark:text-zinc-300">{description}</p>
      {actionHref && actionLabel && <Link className="study-secondary mt-3" href={actionHref}>{actionLabel}</Link>}
      {children ? <div className="mt-4">{children}</div> : null}
    </section>
  );
}
