export default function PageHeader({ eyebrow, title, description, actions, children }) {
  return (
    <header className="page-heading flex flex-col gap-2">
      {eyebrow ? (
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {description ? (
        <p className="max-w-3xl text-base leading-7 text-zinc-700 dark:text-zinc-300">
          {description}
        </p>
      ) : null}
      {actions}
      {children}
    </header>
  );
}
