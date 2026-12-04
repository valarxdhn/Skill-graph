import Link from "next/link";

const loopSteps = [
  {
    title: "Diagnose",
    description:
      "Add your skills manually or extract them from resume text, then choose the career you are aiming for.",
  },
  {
    title: "Compare",
    description:
      "See exactly which required skills you have, which are partial, and which are missing, weighted by career importance.",
  },
  {
    title: "Practice",
    description:
      "Verify claimed skills with short quizzes and learn through step-by-step visual code lessons.",
  },
  {
    title: "Re-measure",
    description:
      "Retake quizzes, track score history, and see whether your technical readiness is improving.",
  },
];

const plannedFeatures = [
  "Manual skills CRUD with validation",
  "AI resume extraction with a review step and fallback",
  "Weighted career gap analysis",
  "Server-scored quizzes with misconception feedback",
  "Prerequisite-ordered learning roadmap",
  "Visual code lessons built from real execution traces",
  "Progress dashboard with improvement events",
  "Responsive layout for desktop and mobile",
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <nav
          aria-label="Primary"
          className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <Link className="text-lg font-semibold tracking-tight" href="/">
            SkillGraph
          </Link>
          <span className="text-sm text-zinc-600 dark:text-zinc-400">
            Local-first technical skill assessment
          </span>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 px-6 py-16 sm:py-24">
        <section className="flex flex-col gap-6">
          <p className="text-sm font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
            Milestone 2 &middot; Phase 0 foundation
          </p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Know what you know. Learn what you do not.
          </h1>
          <p className="max-w-2xl text-lg leading-8 text-zinc-700 dark:text-zinc-300">
            SkillGraph turns claimed skills into verified skills. Compare yourself
            with a target career, find the real gaps, and follow a roadmap that
            teaches the prerequisite first.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              className="flex h-12 items-center justify-center rounded-full bg-zinc-900 px-6 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
              href="#how-it-works"
            >
              See how it works
            </a>
            <a
              className="flex h-12 items-center justify-center rounded-full border border-zinc-300 px-6 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              href="#features"
            >
              Planned features
            </a>
          </div>
        </section>

        <section id="how-it-works" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">
              The learning loop
            </h2>
            <p className="max-w-2xl text-zinc-700 dark:text-zinc-300">
              The app is built around four steps. Every step is stored so the
              next one can use real data instead of guesses.
            </p>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {loopSteps.map((step, index) => (
              <li
                key={step.title}
                className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Step {index + 1}
                </span>
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section id="features" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">
              Planned features
            </h2>
            <p className="max-w-2xl text-zinc-700 dark:text-zinc-300">
              Phase 0 provides the foundation only. These features are built and
              verified in the phases documented in the project progress file.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {plannedFeatures.map((feature) => (
              <li
                key={feature}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                {feature}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-xl font-semibold tracking-tight">Build status</h2>
          <p className="max-w-2xl text-sm leading-6 text-zinc-700 dark:text-zinc-300">
            <strong>Phase 0 of 11 complete.</strong> The project scaffold, tooling,
            environment template, documentation, and this landing page are in
            place. Profile, careers, gap analysis, assessments, roadmap, lessons,
            and the dashboard are next.
          </p>
        </section>
      </main>

      <footer className="border-t border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-6 py-6 text-sm text-zinc-600 sm:flex-row sm:items-center sm:justify-between dark:text-zinc-400">
          <p>SkillGraph &mdash; diagnose, teach, practice, re-measure.</p>
          <p>Built with Next.js, React, and Tailwind CSS.</p>
        </div>
      </footer>
    </div>
  );
}
