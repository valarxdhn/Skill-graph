import Link from "next/link";
import ArchitectureDemo from "../components/common/ArchitectureDemo.jsx";

const workflow = [
  {
    title: "Create your profile",
    description: "Save a name and optional education details in this browser.",
    href: "/profile",
    action: "Open profile",
  },
  {
    title: "Manage your skills",
    description: "Browse the catalogue, search aliases, and track self-reported ratings.",
    href: "/skills",
    action: "Manage skills",
  },
  {
    title: "Choose a career",
    description: "Explore current career requirements and save a target career.",
    href: "/careers",
    action: "Explore careers",
  },
  {
    title: "Review your skill gap",
    description: "Compare your profile and assessment history with career requirements.",
    href: "/analysis",
    action: "View analysis",
  },
  {
    title: "Learn with an AI teacher",
    description: "Generate source-attributed lessons and get feedback adapted to your demonstrated understanding.",
    href: "/learn",
    action: "Start learning",
  },
  {
    title: "Generate a roadmap",
    description: "Build a prerequisite-aware plan with a deterministic fallback.",
    href: "/roadmap",
    action: "Open roadmap",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-10 sm:px-6 lg:py-16">
      <section className="space-y-5">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
          Phase 3 · Student skill development
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Know what you know. Find what to learn next.
        </h1>
        <p className="max-w-3xl text-lg leading-8 text-zinc-700 dark:text-zinc-300">
          Build a student profile, track your technical skills, choose a career, and review a
          deterministic skill-gap report. Your information stays in this browser.
        </p>
      </section>

      <section aria-labelledby="workflow-title" className="space-y-5">
        <div>
          <h2 id="workflow-title" className="text-2xl font-semibold tracking-tight">
            Your workflow
          </h2>
          <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
            Start anywhere; your profile and skills are saved locally as you go.
          </p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2">
          {workflow.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                Step {index + 1}
              </span>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="flex-1 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                {step.description}
              </p>
              <Link
                href={step.href}
                className="w-fit rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                {step.action}
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
        Ratings are self-reported unless a skill has enough valid assessment history. Career
        weights are unreviewed assumptions and coverage is not a hiring prediction. AI teaching
        uses retrieved official documentation; mastery feedback is formative, not a credential.
      </section>

      <details className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <summary className="cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
          Phase 2 architecture check
        </summary>
        <div className="mt-5">
          <ArchitectureDemo />
        </div>
      </details>

      <footer className="border-t border-zinc-200 pt-5 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        SkillGraph · diagnose, compare, and grow your technical skills.
      </footer>
    </main>
  );
}
