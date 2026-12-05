import Link from "next/link";
import ArchitectureDemo from "../components/common/ArchitectureDemo.jsx";
import {
  ArrowRightIcon,
  BarChartIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  LayersIcon,
  MapIcon,
  TargetIcon,
} from "../components/common/Icons.jsx";

const LEARNING_CYCLE = [
  { step: "01", title: "Discover", detail: "Retrieve official documentation with attribution and freshness metadata." },
  { step: "02", title: "Understand", detail: "Learn one concept at a time with analogies tailored to your level." },
  { step: "03", title: "Visualize", detail: "Inspect data structures and step through controlled execution traces." },
  { step: "04", title: "Practice", detail: "Answer conceptual checks and identify hidden misconceptions." },
  { step: "05", title: "Master", detail: "Build verified evidence across assessments before advancing." },
];

const CAPABILITIES = [
  {
    title: "Adaptive AI Tutor",
    description: "Source-grounded lessons generated at request time that adapt depth based on your demonstrated understanding.",
    icon: BookOpenIcon,
    href: "/learn",
  },
  {
    title: "Interactive Visual Learning",
    description: "Structured array, sorting, linked-list, tree, and graph visualizers paired with a controlled JS trace interpreter.",
    icon: LayersIcon,
    href: "/learn",
  },
  {
    title: "Intelligent Skill Assessment",
    description: "Server-scored quizzes with distractor misconception analysis and append-only attempt history.",
    icon: CheckCircleIcon,
    href: "/skills",
  },
  {
    title: "Personalized Roadmaps",
    description: "Prerequisite-ordered learning paths computed from your verified gaps and target career.",
    icon: MapIcon,
    href: "/roadmap",
  },
  {
    title: "Career Skill Analysis",
    description: "Deterministic comparison of your verified skills against target career requirements.",
    icon: TargetIcon,
    href: "/analysis",
  },
  {
    title: "Learning Analytics",
    description: "Track mastery states, repeated misconceptions, and assessment score improvements over time.",
    icon: BarChartIcon,
    href: "/analytics",
  },
];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Set your profile & target career",
    description: "Choose a career goal and record your current self-reported skills in local browser storage.",
  },
  {
    step: "2",
    title: "Verify what you actually know",
    description: "Take server-scored assessments to separate claimed skills from demonstrated understanding.",
  },
  {
    step: "3",
    title: "Learn & trace with the AI Tutor",
    description: "Study official-doc lessons, step through controlled code traces, and repair misconceptions.",
  },
  {
    step: "4",
    title: "Follow your prerequisite roadmap",
    description: "Focus on high-priority gaps in topological order and track your progress on the dashboard.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-12 sm:px-6 lg:py-20">
        {/* Hero */}
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <p className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              Learn it. See it. Interact with it. Code it. Practice it. Master it.
            </p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Stop Memorizing Code. Start Understanding It.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-zinc-700 dark:text-zinc-300 sm:text-lg">
              An intelligent learning platform that understands what you know, identifies what you
              don&apos;t, and teaches you through interactive explanations, visualizations, and
              personalized practice.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/learn"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Start Learning
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-11 items-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-900"
              >
                Explore SkillGraph
              </Link>
            </div>
          </div>

          {/* Learning Workspace Preview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
                <div>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Workspace Preview
                  </p>
                  <p className="text-sm font-semibold">Binary Search · Adaptive Session</p>
                </div>
                <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-900">
                  MDN Grounded
                </span>
              </div>
              <div className="mt-4 space-y-3">
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Controlled Trace · Step 2
                  </p>
                  <div className="mt-2 flex gap-1.5 font-mono text-xs">
                    {[2, 5, 8, 12, 16].map((val, idx) => (
                      <span
                        key={val}
                        className={`flex-1 rounded border py-1.5 text-center ${
                          idx === 2
                            ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                            : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
                        }`}
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                    low = 0, high = 4, mid = 2 (value 8)
                  </p>
                </div>
                <div className="rounded-lg border border-zinc-200 p-3 text-xs leading-5 dark:border-zinc-800">
                  <span className="font-semibold">Concept Check:</span> Why does binary search
                  require the array to be sorted before halving the search space?
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Product Workflow */}
        <section aria-labelledby="cycle-heading" className="space-y-6">
          <div>
            <h2 id="cycle-heading" className="text-2xl font-semibold tracking-tight">
              The SkillGraph Learning Cycle
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Every topic moves through a structured loop from discovery to verified mastery.
            </p>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {LEARNING_CYCLE.map((item) => (
              <li
                key={item.title}
                className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <span className="font-mono text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  {item.step}
                </span>
                <h3 className="mt-1 text-base font-semibold">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Core Capabilities */}
        <section aria-labelledby="capabilities-heading" className="space-y-6">
          <div>
            <h2 id="capabilities-heading" className="text-2xl font-semibold tracking-tight">
              Core Capabilities
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Built as an integrated learning system—connecting concept teaching, visualization, assessment, and career planning.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <Link
                  key={cap.title}
                  href={cap.href}
                  className="group flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold">{cap.title}</h3>
                  <p className="flex-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                    {cap.description}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-900 group-hover:underline dark:text-zinc-100">
                    Open module <ArrowRightIcon className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section aria-labelledby="how-heading" className="space-y-6">
          <div>
            <h2 id="how-heading" className="text-2xl font-semibold tracking-tight">
              How It Works
            </h2>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <li
                key={item.step}
                className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                  {item.step}
                </span>
                <h3 className="mt-3 text-base font-semibold">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Transparency & Final CTA */}
        <section className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight">
                Ready to build real programming understanding?
              </h2>
              <p className="max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                Your profile, skill claims, assessments, and adaptive learning state stay in this
                browser—no account required to start.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/learn"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Start Learning <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/profile"
                className="inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                Set Up Profile
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
            Ratings are self-reported unless verified by assessment history. Career weights are
            unreviewed assumptions and coverage is not a hiring prediction. AI teaching uses
            retrieved official documentation; mastery feedback is formative, not a credential.
          </div>
        </section>

        <details className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <summary className="cursor-pointer text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
            Architecture & storage verification panel
          </summary>
          <div className="mt-4">
            <ArchitectureDemo />
          </div>
        </details>
      </main>

      <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-2 lg:col-span-2">
            <p className="font-semibold">SkillGraph</p>
            <p className="max-w-md text-xs leading-5 text-zinc-600 dark:text-zinc-400">
              An AI-powered adaptive programming teacher and skill-gap platform for Computer Science
              and Engineering students.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Platform
            </p>
            <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
              <li><Link href="/dashboard" className="hover:underline">Dashboard</Link></li>
              <li><Link href="/learn" className="hover:underline">AI Tutor</Link></li>
              <li><Link href="/explore" className="hover:underline">Explore Concepts</Link></li>
              <li><Link href="/roadmap" className="hover:underline">Learning Roadmap</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Project
            </p>
            <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
              <li>
                <a
                  href="https://github.com/valarxdhn/Skill-graph"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline"
                >
                  GitHub Repository
                </a>
              </li>
              <li><Link href="/analytics" className="hover:underline">Progress & Analytics</Link></li>
              <li><Link href="/careers" className="hover:underline">Career Explorer</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-zinc-200 py-4 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          © 2026 SkillGraph · Local-first educational platform
        </div>
      </footer>
    </div>
  );
}
