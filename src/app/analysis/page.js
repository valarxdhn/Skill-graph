"use client";

import Link from "next/link";
import { useMemo } from "react";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import SkillStatusBadge from "../../components/common/SkillStatusBadge.jsx";
import StatusMessage from "../../components/common/StatusMessage.jsx";
import useApp from "../../hooks/useApp.js";
import useCatalog from "../../hooks/useCatalog.js";
import careers from "../../data/careers.json" with { type: "json" };
import skills from "../../data/skills.json" with { type: "json" };
import { analyzeStudentCareerGap } from "../../lib/studentSkillAnalysis.js";
import { SKILL_CATEGORY_LABELS } from "../../lib/skillCatalog.js";
import { getCareers } from "../../services/api.js";

const categoryDetails = {
  strong: {
    title: "Demonstrated skills",
    description: "Your latest valid assessment meets the existing pass requirement for these skills.",
  },
  developing: {
    title: "Developing skills",
    description: "A latest valid assessment is below the pass mark, or you marked the skill as needing work.",
  },
  missing: {
    title: "Missing skills",
    description: "These career requirements have no skill record or valid assessment in your profile.",
  },
  unverified: {
    title: "Not yet assessed",
    description: "You reported these skills, but a self-rating is not an assessment result.",
  },
};

function SkillItem({ item, skillById }) {
  const skill = skillById.get(item.skillId);
  return (
    <li className="flex flex-col gap-2 rounded-md border border-zinc-200 p-3 dark:border-zinc-800 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h4 className="font-medium">{skill?.name || item.skillId}</h4>
        {skill ? (
          <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
            {SKILL_CATEGORY_LABELS[skill.category] || skill.category}
          </p>
        ) : (
          <p className="mt-0.5 text-xs text-amber-900 dark:text-amber-200">
            Skill details are unavailable in the current catalogue.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SkillStatusBadge status={item.status} />
        {Number.isFinite(item.score) ? (
          <span className="text-xs text-zinc-600 dark:text-zinc-400">Score {item.score}</span>
        ) : null}
        {item.weight !== null && item.weight !== undefined ? (
          <span className="text-xs text-zinc-600 dark:text-zinc-400">
            Weight {Math.round(item.weight * 100)}%
          </span>
        ) : null}
      </div>
    </li>
  );
}

function SkillSection({ category, items, skillById }) {
  const details = categoryDetails[category];
  return (
    <section
      aria-labelledby={`analysis-${category}`}
      className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id={`analysis-${category}`} className="text-xl font-semibold">
            {details.title}
          </h2>
          <span className="text-sm text-zinc-600 dark:text-zinc-400">{items.length}</span>
        </div>
        <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {details.description}
        </p>
      </div>
      {items.length ? (
        <ul className="grid gap-2">
          {items.map((item) => (
            <SkillItem key={item.skillId} item={item} skillById={skillById} />
          ))}
        </ul>
      ) : (
        <p className="rounded-md bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          No career skills are in this category.
        </p>
      )}
    </section>
  );
}

export default function AnalysisPage() {
  const { profile, studentSkills, progress, hydrated, storageError } = useApp();
  const careerCatalog = useCatalog(getCareers);
  const targetCareer = careerCatalog.data.find((career) => career.id === profile.targetCareerId);
  const analysis = useMemo(() => {
    if (!targetCareer) return null;
    return analyzeStudentCareerGap(
      targetCareer,
      studentSkills,
      progress.assessments,
      skills
    );
  }, [targetCareer, studentSkills, progress.assessments]);
  const skillById = useMemo(() => new Map(skills.map((skill) => [skill.id, skill])), []);

  if (!hydrated || careerCatalog.status === "loading") {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        <LoadingState label="Preparing your skill-gap analysis..." />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:py-12">
      <PageHeader
        eyebrow="Career report"
        title="Your skill progress"
        description="See which skills you have demonstrated and what to study for your career goal."
      >
        <div className="flex flex-wrap gap-3">
          <Link className="text-sm font-medium underline underline-offset-4" href="/skills">
            Update skills
          </Link>
          <Link className="text-sm font-medium underline underline-offset-4" href="/careers">
            Change career
          </Link>
        </div>
      </PageHeader>

      {storageError ? (
        <StatusMessage variant="warning">
          Saved browser data could not be fully loaded or stored. Review your profile and skill
          records before relying on this report.
        </StatusMessage>
      ) : null}
      {careerCatalog.status === "error" ? (
        <div className="space-y-3">
          <StatusMessage variant="error">{careerCatalog.error}</StatusMessage>
          <button
            type="button"
            onClick={careerCatalog.retry}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700"
          >
            Retry career catalogue
          </button>
        </div>
      ) : null}

      {!profile.name ? (
        <EmptyState
          title="Create your student profile first"
          description="Add a name to start your profile, then choose a target career and add your skills."
        >
          <Link className="text-sm font-medium underline underline-offset-4" href="/profile">
            Create profile
          </Link>
        </EmptyState>
      ) : !profile.targetCareerId ? (
        <EmptyState
          title="Choose a target career"
          description="Select one of the available careers so SkillGraph can compare its requirements with your skill records."
        >
          <Link className="text-sm font-medium underline underline-offset-4" href="/careers">
            Explore careers
          </Link>
        </EmptyState>
      ) : careerCatalog.status === "error" ? null : !targetCareer ? (
        <EmptyState
          title="The saved career is unavailable"
          description="This career ID does not match the current catalogue. Choose an available career to continue."
        >
          <Link className="text-sm font-medium underline underline-offset-4" href="/careers">
            Choose a career
          </Link>
        </EmptyState>
      ) : targetCareer.required.length === 0 ? (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">{targetCareer.name}</h2>
          <EmptyState
            title="This career has no requirements yet"
            description="There are no required skills in the current career dataset, so a readiness score cannot be calculated."
          />
        </div>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,0.7fr)]">
            <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:p-6">
              <p className="text-sm font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Target career
              </p>
              <h2 className="text-2xl font-semibold">{targetCareer.name}</h2>
              <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                {targetCareer.description}
              </p>
              <p className="pt-1 text-xs text-zinc-600 dark:text-zinc-400">
                The career weights are estimates. Use this score to choose skills to practise.
              </p>
            </div>
            <div className="flex flex-col justify-center rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:p-6">
              <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                Weighted skill coverage
              </p>
              <p className="mt-1 text-3xl font-semibold tabular-nums" aria-label={`${analysis.readiness} percent`}>
                {analysis.readiness}%
              </p>
              <div
                role="progressbar"
                aria-label="Weighted skill coverage"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={analysis.readiness}
                className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
              >
                <div
                  className="h-full bg-zinc-900 dark:bg-zinc-100"
                  style={{ width: `${analysis.readiness}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                Weighted score from 0 to 100. Self-reported skill ratings are discounted by the
                existing scoring model.
              </p>
            </div>
          </section>

          {!studentSkills.length ? (
            <StatusMessage variant="info">
              You have no skills in your profile yet. Add and rate skills to replace missing
              requirements with your current records.
            </StatusMessage>
          ) : null}

          <section aria-label="Skill distribution" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Object.keys(categoryDetails).map((category) => (
              <div
                key={category}
                className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {categoryDetails[category].title}
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {analysis.counts[category]}
                </p>
              </div>
            ))}
          </section>

          <aside className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            The career requirement weights remain unreviewed seed-data assumptions. A “strong”
            skill means its latest valid assessment meets the existing pass threshold; a self-rating
            alone is never verified.
          </aside>

          <section className="grid gap-4 xl:grid-cols-2">
            {Object.keys(categoryDetails).map((category) => (
              <SkillSection
                key={category}
                category={category}
                items={analysis.items.filter((item) => item.category === category)}
                skillById={skillById}
              />
            ))}
          </section>

          <section
            aria-labelledby="analysis-priorities"
            className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:p-6"
          >
            <div>
              <h2 id="analysis-priorities" className="text-xl font-semibold">
                What should I learn next?
              </h2>
              <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                Existing prerequisite relationships are ordered first; career requirement weights
                break ties where applicable. These are deterministic priorities, not AI-generated
                recommendations.
              </p>
            </div>
            {analysis.prioritySkills.length ? (
              <ol className="grid gap-2">
                {analysis.prioritySkills.map((item, index) => (
                  <li
                    key={item.skillId}
                    className="flex flex-wrap items-center gap-3 rounded-md border border-zinc-200 p-3 dark:border-zinc-800"
                  >
                    <span
                      aria-label={`Priority ${index + 1}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold dark:bg-zinc-800"
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-32 flex-1 font-medium">
                      {skillById.get(item.skillId)?.name || item.skillId}
                    </span>
                    <SkillStatusBadge status={item.status} />
                    <span className="text-xs text-zinc-600 dark:text-zinc-400">
                      {item.isCareerRequirement ? "Career requirement" : "Prerequisite"}
                    </span>
                    <Link className="study-secondary" href={"/learn?start=1&topic=" + encodeURIComponent(skillById.get(item.skillId)?.name || item.skillId)}>Start learning</Link>
                    {item.weight !== null ? (
                      <span className="text-xs text-zinc-600 dark:text-zinc-400">
                        Weight {Math.round(item.weight * 100)}%
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                title="No priority skills"
                description="All required skills currently meet the existing assessment threshold."
              />
            )}
          </section>
        </>
      )}
    </main>
  );
}
