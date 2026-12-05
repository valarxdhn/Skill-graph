"use client";

import Link from "next/link";
import careers from "../../data/careers.json" with { type: "json" };
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import useApp from "../../hooks/useApp.js";
import { analyzeStudentCareerGap } from "../../lib/studentSkillAnalysis.js";
import { generateAdaptiveRecommendations } from "../../lib/teaching/learningState.js";

export default function DashboardPage() {
  const { profile, studentSkills, progress, hydrated } = useApp();

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading dashboard..." />
      </main>
    );
  }

  const career = careers.find((item) => item.id === profile.targetCareerId);
  const analysis = career
    ? analyzeStudentCareerGap(career, studentSkills, progress.assessments)
    : null;
  const recommendations = generateAdaptiveRecommendations({
    studentModel: progress.studentModel,
    gapAnalysis: analysis,
  });
  const claimed = studentSkills.filter((skill) => skill.status === "claimed").length;
  const verified = studentSkills.filter((skill) => skill.status === "verified").length;
  const needsWork = studentSkills.filter((skill) => skill.status === "needs-work").length;

  const predictionCount = progress.predictResults?.length || 0;
  const predictionCorrect = (progress.predictResults || []).filter((item) => item.correct).length;
  const predictAccuracy = predictionCount
    ? Math.round((predictionCorrect / predictionCount) * 100)
    : 0;
  const learningMastery = progress.learningHistory.length
    ? Math.round(
        progress.learningHistory.reduce((total, record) => total + record.masteryScore, 0) /
          progress.learningHistory.length
      )
    : null;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
      <PageHeader
        eyebrow="Learning dashboard"
        title="Your progress"
        description="All values are derived from saved profile, assessment, and roadmap state."
      />

      {!career ? (
        <EmptyState
          title="Choose a career to calculate coverage"
          description="A target career is required for a career-skill coverage summary."
          actionHref="/careers"
          actionLabel="Choose career"
        />
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Coverage of required skills verified"
          value={analysis ? `${analysis.readiness}%` : "N/A"}
        />
        <StatCard label="Claimed skills" value={claimed} />
        <StatCard label="Verified skills" value={verified} />
        <StatCard label="Needs work" value={needsWork} />
        <StatCard label="Roadmap progress" value={`${progress.overallLearningProgress}%`} />
        <StatCard label="Assessments completed" value={progress.completedAssessments} />
        <StatCard label="Learning checks" value={progress.learningHistory.length} />
        <StatCard label="Average AI-estimated mastery" value={learningMastery === null ? "N/A" : `${learningMastery}%`} />
        <StatCard label="Prediction accuracy" value={`${predictAccuracy}%`} />
        <StatCard label="Improvement events" value={progress.improvements.length} />
      </section>

      {analysis ? (
        <section className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:grid-cols-2">
          <div>
            <h2 className="font-semibold">Career coverage evidence</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-zinc-600 dark:text-zinc-400">Required</dt><dd className="font-semibold">{analysis.requiredCount}</dd></div>
              <div><dt className="text-zinc-600 dark:text-zinc-400">Assessed</dt><dd className="font-semibold">{analysis.assessedCount}</dd></div>
              <div><dt className="text-zinc-600 dark:text-zinc-400">Demonstrated</dt><dd className="font-semibold">{analysis.demonstratedCount}</dd></div>
              <div><dt className="text-zinc-600 dark:text-zinc-400">Not yet demonstrated</dt><dd className="font-semibold">{analysis.notDemonstratedCount}</dd></div>
            </dl>
          </div>
          <div>
            <h2 className="font-semibold">Improve coverage</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
              This is evidence of assessed coverage, not job readiness or a hiring prediction.
            </p>
            <Link className="mt-3 inline-block text-sm font-medium underline underline-offset-4" href="/roadmap">
              Open roadmap
            </Link>
          </div>
        </section>
      ) : null}

      {recommendations.length ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="font-semibold">Adaptive learning recommendations</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {recommendations.slice(0, 5).map((rec, index) => (
              <li key={`${rec.topic}-${rec.type}-${index}`} className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
                <strong>{rec.topic}</strong> — {rec.reason}
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{rec.action}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {progress.improvements.length ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="font-semibold">Recent improvement events</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[...progress.improvements].reverse().slice(0, 5).map((event, index) => (
              <li key={`${event.skillId}-${event.at}-${index}`} className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
                <strong>{event.skillId}</strong>: {event.before}% to {event.after}%
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
