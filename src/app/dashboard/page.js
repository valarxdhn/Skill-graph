"use client";

import Link from "next/link";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProgressBar from "../../components/common/ProgressBar.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import { ArrowRightIcon } from "../../components/common/Icons.jsx";
import useApp from "../../hooks/useApp.js";
import { buildDashboardViewModel } from "../../lib/dashboardViewModel.js";

const GETTING_STARTED_STEPS = [
  { href: "/profile", label: "Set up your profile", description: "Add your name to create a learner profile on this device." },
  { href: "/careers", label: "Choose a target career", description: "Pick a role to see which skills matter for it." },
  { href: "/skills", label: "Add your first skill", description: "Record a skill you already know so you have a starting point." },
  { href: "/analysis", label: "Review your skill gaps", description: "See which skills to practise first and what to learn before them." },
];

export default function DashboardPage() {
  const { profile, studentSkills, progress, hydrated } = useApp();

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading dashboard..." />
      </main>
    );
  }

  const vm = buildDashboardViewModel({ profile, studentSkills, progress });
  const gettingStarted = !vm.recentEvents.length && !vm.continueTopic && !vm.completedRoadmapTasks;
  const completedSteps = [Boolean(profile.name), Boolean(vm.career), studentSkills.length > 0, false];
  const nextStepIndex = completedSteps.indexOf(false);
  const nextStep = GETTING_STARTED_STEPS[nextStepIndex];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Learning overview"
        title={profile.name ? `Welcome back, ${vm.studentName}` : "Welcome to SkillGraph"}
        description={gettingStarted ? undefined : "See your learning, assessments, and career progress in one place."}
        actions={
          !gettingStarted && <Link
            href="/learn"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Open AI Tutor <ArrowRightIcon className="h-4 w-4" />
          </Link>
        }
      />

      {gettingStarted && (
        <section aria-labelledby="getting-started-title" className="grid gap-5 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 sm:p-6 dark:border-indigo-800 dark:bg-indigo-950/50 lg:grid-cols-2">
          <div>
            <h2 id="getting-started-title" className="text-xl font-semibold">Get started</h2>
            <p className="mt-2 max-w-md text-sm text-zinc-700 dark:text-zinc-300">{nextStep.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link href={nextStep.href} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800">
                {nextStep.label} <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link href="/explore" className="text-sm font-medium underline underline-offset-4">Browse concepts</Link>
            </div>
          </div>
          <ol className="list-decimal space-y-2 pl-6 text-sm marker:tabular-nums">
            {GETTING_STARTED_STEPS.map((step, index) => (
              <li key={step.href} aria-current={index === nextStepIndex ? "step" : undefined} className="rounded-md px-2 py-1 aria-[current=step]:bg-white aria-[current=step]:font-semibold dark:aria-[current=step]:bg-zinc-900">
                <span>{step.label}</span>
                {completedSteps[index] && <span className="ml-2 text-xs text-zinc-600 dark:text-zinc-400">Done</span>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Roadmap progress"
          value={`${vm.overallLearningProgress}%`}
          detail={`${vm.completedRoadmapTasks} of ${vm.roadmapTaskCount} tasks`}
        />
        <StatCard
          label="Skills verified"
          value={vm.verifiedSkillsCount}
          detail={`${vm.masteredTopicsCount} tutor topics mastered`}
        />
        <StatCard label="In progress" value={vm.inProgressCount} detail="Claimed or practicing" />
        <StatCard
          label="Assessments"
          value={vm.assessmentsCount}
          detail="Server-scored attempts"
        />
        <StatCard
          label="Learning checks"
          value={vm.learningChecksCount}
          detail={`${vm.improvementsCount} improvements`}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-5">
          <h2 className="text-base font-semibold">Continue Learning</h2>
          {vm.continueTopic ? (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Last active topic · {vm.continueLevel}
                </p>
                <p className="mt-1 text-lg font-semibold">{vm.continueTopic}</p>
                {vm.continueState ? (
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    Mastery state: <span className="font-medium">{vm.continueState}</span>
                  </p>
                ) : null}
              </div>
              <Link
                href={`/learn?topic=${encodeURIComponent(vm.continueTopic)}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Continue session <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                You have not started an AI Tutor session yet. Pick a JavaScript topic to begin.
              </p>
              <Link
                href="/learn"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Start your first lesson <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Recommended Next Steps</h2>
            <Link href="/roadmap" className="text-xs font-medium underline underline-offset-4">
              View roadmap
            </Link>
          </div>
          {vm.recommendations.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {vm.recommendations.slice(0, 4).map((rec, idx) => (
                <li
                  key={`${rec.topic}-${rec.type}-${idx}`}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold">{rec.topic}</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{rec.reason}</p>
                  </div>
                  <Link
                    href={
                      rec.type === "career-gap"
                        ? `/skills`
                        : `/learn?topic=${encodeURIComponent(rec.topic)}`
                    }
                    className="shrink-0 rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                  >
                    {rec.type === "career-gap" ? "Review skill" : "Practice"}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No recommendations yet"
                description="Choose a target career or complete a learning check to receive personalized next steps."
                actionLabel="Choose a career"
                actionHref="/careers"
              />
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Assessment & Learning Activity</h2>
            <Link href="/analytics" className="text-xs font-medium underline underline-offset-4">
              Full analytics
            </Link>
          </div>
          {vm.activitySeries.length > 0 ? (
            <div className="mt-4 space-y-3">
              <div className="flex h-36 items-end gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                {vm.activitySeries.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="flex min-w-0 flex-1 flex-col items-center gap-1"
                  >
                    <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                      {item.score}%
                    </span>
                    <div
                      style={{ height: `${Math.max(10, item.score)}%` }}
                      className="w-full max-w-8 rounded-t bg-zinc-900 dark:bg-zinc-100"
                      title={`${item.kind}: ${item.label} (${item.score}%)`}
                    />
                    <span className="w-full truncate text-center text-[10px] text-zinc-600 dark:text-zinc-400">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Shows up to 8 recent assessment and AI Tutor check scores from your local history.
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="Not enough activity yet"
                description="Complete a skill assessment or AI Tutor check to populate your activity chart."
                actionLabel="Browse skills"
                actionHref="/skills"
              />
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Roadmap Preview</h2>
            <Link href="/roadmap" className="text-xs font-medium underline underline-offset-4">
              Open roadmap
            </Link>
          </div>
          {vm.analysis && vm.career ? (
            <div className="mt-4 space-y-4">
              <ProgressBar label={`${vm.career.name} coverage verified`} value={vm.readiness} />
              {vm.prioritySkills.length > 0 ? (
                <ol className="space-y-2 text-sm">
                  {vm.prioritySkills.slice(0, 4).map((skill, idx) => (
                    <li
                      key={skill.skillId}
                      className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 px-3 py-2 dark:border-zinc-800"
                    >
                      <div className="min-w-0">
                        <span className="block truncate font-medium">
                          {idx + 1}. {skill.displayName}
                        </span>
                        <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                          {skill.status} · {skill.category}
                        </span>
                      </div>
                      <Link
                        href={
                          skill.quizzable
                            ? `/assessment/${skill.skillId}`
                            : `/learn?topic=${encodeURIComponent(skill.displayName)}`
                        }
                        className="shrink-0 text-xs underline underline-offset-4"
                      >
                        {skill.quizzable ? "Assess" : "Learn"}
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  All required skills for {vm.career.name} are currently demonstrated.
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No target career selected"
                description="Select a career to preview prerequisite-ordered priorities."
                actionLabel="Explore careers"
                actionHref="/careers"
              />
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Skill Category Verification</h2>
            <Link href="/skills" className="text-xs font-medium underline underline-offset-4">
              Manage skills
            </Link>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Progress bars reflect assessment-verified skills only, not self-reported claims.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {vm.skillByCategory.map((cat) => (
              <div
                key={cat.key}
                className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
              >
                <ProgressBar label={cat.label} value={cat.percent} />
                <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {cat.verified} verified · {cat.claimed} self-reported · {cat.total} total
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-5">
          <h2 className="text-base font-semibold">Recent Activity</h2>
          {vm.recentEvents.length > 0 ? (
            <ul className="mt-4 space-y-2.5 text-sm">
              {vm.recentEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
                >
                  <p className="font-medium">{ev.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">{ev.detail}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No activity recorded"
                description="Your assessments, tutor checks, and skill updates will appear here."
              />
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
