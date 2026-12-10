"use client";

import Link from "next/link";
import { useState } from "react";
import careers from "../../data/careers.json" with { type: "json" };
import skills from "../../data/skills.json" with { type: "json" };
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatusMessage from "../../components/common/StatusMessage.jsx";
import useApp from "../../hooks/useApp.js";
import { analyzeStudentCareerGap } from "../../lib/studentSkillAnalysis.js";
import { generateRoadmap } from "../../services/api.js";

export default function RoadmapPage() {
  const {
    profile,
    studentSkills,
    progress,
    hydrated,
    setRoadmapTasks,
    completeRoadmapTask,
  } = useApp();
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [generated, setRoadmap] = useState(null);

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <LoadingState label="Loading your roadmap..." />
      </main>
    );
  }

  const career = careers.find((item) => item.id === profile.targetCareerId);

  const roadmap = generated || (progress.roadmapTaskIds.length ? {
    steps: progress.roadmapTaskIds.map(skillId => ({
      skillId, why: "Saved in your learning roadmap.", tip: "Study the concept, then check your understanding.",
    })),
  } : null);

  function statusOf(step) {
    if (progress.completedRoadmapTaskIds.includes(step.skillId)) return "Completed";
    const name = skills.find(s => s.id === step.skillId)?.name.toLowerCase();
    const started = studentSkills.some(s => s.skillId === step.skillId) || progress.learningSessions?.some(s => s.topic.toLowerCase() === name);
    return started ? "In progress" : "Not started";
  }

  async function createRoadmap() {
    if (!career) return;
    setLoading(true);
    setError(null);
    try {
      const analysis = analyzeStudentCareerGap(
        career,
        studentSkills,
        progress.assessments
      );
      const result = await generateRoadmap({
        careerId: career.id,
        verified: analysis.items
          .filter((item) => item.status === "verified")
          .map((item) => item.skillId),
        partial: analysis.items
          .filter((item) => item.status === "needs-work")
          .map((item) => item.skillId),
        missing: analysis.items
          .filter((item) => item.status === "missing" || item.status === "claimed")
          .map((item) => item.skillId),
      });
      setRoadmap(result);
      setRoadmapTasks(result.steps.map((step) => step.skillId));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function removeStep(skillId) {
    const remaining = (roadmap?.steps || [])
      .filter((step) => step.skillId !== skillId)
      .map((step) => step.skillId);
    setRoadmap((current) =>
      current
        ? {
            ...current,
            steps: current.steps.filter((step) => step.skillId !== skillId),
          }
        : current
    );
    setRoadmapTasks(remaining);
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
      <PageHeader
        eyebrow="Personalized roadmap"
        title="Your learning roadmap"
        description="Follow the recommended skills for your career goal. You can study any step at any time."
      />

      {!career ? (
        <EmptyState
          title="Choose a target career"
          description="Select a career before generating a roadmap."
          actionHref="/careers"
          actionLabel="Choose career"
        />
      ) : (
        <>
          {error ? <StatusMessage variant="error">{error}</StatusMessage> : null}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Target career</p>
              <p className="mt-1 font-semibold">{career.name}</p>
            </div>
            <button
              type="button"
              onClick={createRoadmap}
              disabled={loading}
              className="min-h-10 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {loading ? "Generating..." : roadmap ? "Regenerate roadmap" : "Generate roadmap"}
            </button>
          </div>

          {roadmap ? (
            <div className="space-y-4">
              {roadmap.truncated ? (
                <StatusMessage variant="warning">
                  The roadmap is capped at 15 steps for this MVP.
                </StatusMessage>
              ) : null}
              <label className="block text-sm">Show steps <select className="study-secondary" value={filter} onChange={e => setFilter(e.target.value)}>{["All","Not started","In progress","Completed"].map(s => <option key={s}>{s}</option>)}</select></label>
              {!roadmap.steps.some(step => filter === "All" || statusOf(step) === filter) && <p role="status">No steps match this filter.</p>}
              <ol className="roadmap-sequence space-y-3">
                {roadmap.steps.map((step, index) => {
                  const skill = skills.find((item) => item.id === step.skillId);
                  const completed = progress.completedRoadmapTaskIds?.includes(step.skillId);
                  const status = statusOf(step);
                  if (filter !== "All" && status !== filter) return null;
                  return (
                    <li
                      key={step.skillId}
                      className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                            Step {index + 1} · {status}
                          </p>
                          <h2 className="mt-1 text-lg font-semibold">{skill?.name || step.skillId}</h2>
                          <p className="mt-2 text-sm leading-6 text-zinc-700 dark:text-zinc-300">{step.why}</p>
                          <p className="mt-1 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                            <strong>Practice:</strong> {step.tip}
                          </p>
                          <p className="mt-2 text-sm">Prerequisites: {skill?.prerequisites.map(id => skills.find(s => s.id === id)?.name || id).join(", ") || "None listed"}</p>
                          <Link className="mt-2 inline-block text-sm font-semibold underline" href={"/learn?start=1&topic=" + encodeURIComponent(skill?.name || step.skillId)}>Start learning</Link>
                          {step.usedFallback ? (
                            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                              AI unavailable; deterministic fallback guidance is shown.
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => completeRoadmapTask(step.skillId, !completed)}
                            className="min-h-10 rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium dark:border-zinc-700"
                          >
                            {completed ? "Mark incomplete" : "Mark complete"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeStep(step.skillId)}
                            className="min-h-10 rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-800 dark:text-red-400"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : null}
        </>
      )}
    </main>
  );
}
