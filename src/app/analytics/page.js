"use client";

import Link from "next/link";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProgressBar from "../../components/common/ProgressBar.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import useApp from "../../hooks/useApp.js";

export default function AnalyticsPage() {
  const { studentSkills, progress, hydrated } = useApp();

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading analytics..." />
      </main>
    );
  }

  const verifiedSkills = studentSkills.filter((s) => s.status === "verified");
  const needsWorkSkills = studentSkills.filter((s) => s.status === "needs-work");
  const claimedSkills = studentSkills.filter((s) => s.status === "claimed");

  const modelTopics = Object.values(progress.studentModel?.topics || {});
  const repeatedMisconceptions = modelTopics.flatMap((t) =>
    (t.repeatedMisconceptions || []).map((m) => ({ ...m, topic: t.topic }))
  );

  const avgAssessment = progress.assessments.length
    ? Math.round(
        progress.assessments.reduce((sum, a) => sum + a.percent, 0) /
          progress.assessments.length
      )
    : null;

  const avgTutorScore = progress.learningHistory.length
    ? Math.round(
        progress.learningHistory.reduce((sum, h) => sum + h.masteryScore, 0) /
          progress.learningHistory.length
      )
    : null;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Evidence & mastery"
        title="Your activity history"
        description="Compare your assessment attempts and see which concepts need another look."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Avg assessment score"
          value={avgAssessment === null ? "N/A" : `${avgAssessment}%`}
          detail={`${progress.assessments.length} server-scored attempts`}
        />
        <StatCard
          label="Avg AI tutor check"
          value={avgTutorScore === null ? "N/A" : `${avgTutorScore}%`}
          detail={`${progress.learningHistory.length} tutor evaluations`}
        />
        <StatCard
          label="Verified skills"
          value={verifiedSkills.length}
          detail={`${claimedSkills.length} claimed · ${needsWorkSkills.length} needs work`}
        />
        <StatCard
          label="Roadmap progress"
          value={`${progress.overallLearningProgress}%`}
          detail={`${progress.completedRoadmapTasks} of ${progress.roadmapTaskIds.length} tasks`}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        {/* Assessment Performance Over Time */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-7">
          <h2 className="text-base font-semibold">Assessment Performance Over Time</h2>
          {progress.assessments.length > 0 ? (
            <div className="mt-4 space-y-3">
              <div className="flex h-44 items-end gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                {progress.assessments.slice(-10).map((item, idx) => (
                  <div key={`${item.skillId}-${(item.takenAt || item.at)}-${idx}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1 min-w-0">
                    <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                      {item.percent}%
                    </span>
                    <div
                      style={{ height: `${item.percent}%` }}
                      className="w-full max-w-8 rounded-t bg-zinc-900 dark:bg-zinc-100"
                    />
                    <span className="w-full truncate text-center text-[10px] text-zinc-600 dark:text-zinc-400">
                      {item.skillId}
                    </span>
                  </div>
                ))}
              </div>
              <details><summary className="cursor-pointer text-sm font-semibold">View attempt dates and scores</summary>
                <ul className="mt-2 divide-y">{progress.assessments.slice(-10).map(a => <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span>{new Date(a.takenAt || a.at).toLocaleDateString()} · {a.skillId}</span><strong>{a.percent}%</strong></li>)}</ul>
              </details>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Latest ten attempts, oldest to newest.
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No assessment history yet"
                description="Complete at least one skill assessment to view your score trajectory."
                actionLabel="Take an assessment"
                actionHref="/explore?assess=1"
              />
            </div>
          )}
        </div>

        {/* Skill Mastery Distribution */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-5">
          <h2 className="text-base font-semibold">Skill Verification Distribution</h2>
          {studentSkills.length > 0 ? (
            <div className="mt-4 space-y-4">
              <ProgressBar
                label={`Verified (${verifiedSkills.length})`}
                value={Math.round((verifiedSkills.length / studentSkills.length) * 100)}
              />
              <ProgressBar
                label={`Self-reported / Claimed (${claimedSkills.length})`}
                value={Math.round((claimedSkills.length / studentSkills.length) * 100)}
              />
              <ProgressBar
                label={`Needs work (${needsWorkSkills.length})`}
                value={Math.round((needsWorkSkills.length / studentSkills.length) * 100)}
              />
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No skills recorded"
                description="Add skills in My Skills to see your verification distribution."
                actionLabel="Manage skills"
                actionHref="/skills"
              />
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        {/* Repeated Misconceptions */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-base font-semibold">Repeated Misconceptions</h2>
          {repeatedMisconceptions.length > 0 ? (
            <ul className="mt-4 space-y-2 text-sm">
              {repeatedMisconceptions.map((item, idx) => (
                <li
                  key={`${item.topic}-${item.key}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-950"
                >
                  <div>
                    <p className="font-medium">{item.label}</p>
                    <p className="text-xs">Topic: {item.topic} · Seen {item.occurrences} times</p>
                  </div>
                  <Link
                    href={`/learn?topic=${encodeURIComponent(item.topic)}`}
                    className="shrink-0 rounded-md border border-amber-700 px-2.5 py-1 text-xs font-medium"
                  >
                    Revisit
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              No repeated misconceptions detected in your AI Tutor history.
            </p>
          )}
        </div>

        {/* Improvement History */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-base font-semibold">Improvement History</h2>
          {progress.improvements.length > 0 ? (
            <ul className="mt-4 space-y-2 text-sm">
              {[...progress.improvements].reverse().map((ev, idx) => (
                <li
                  key={`${ev.skillId}-${ev.at}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
                >
                  <span className="font-medium">{ev.skillId}</span>
                  <span className="font-mono text-xs text-green-800 dark:text-green-300">
                    {ev.before}% → {ev.after}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              Retake an assessment on a skill you previously attempted to record improvement events.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
