"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import skills from "../../data/skills.json" with { type: "json" };
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import SearchInput from "../../components/common/SearchInput.jsx";
import SkillStatusBadge from "../../components/common/SkillStatusBadge.jsx";
import useApp from "../../hooks/useApp.js";
import { SKILL_CATEGORY_LABELS } from "../../lib/skillCatalog.js";

function ExploreConceptsContent() {
  const searchParams = useSearchParams();
  const assessOnly = searchParams.get("assess") === "1";
  const initialQuery = searchParams.get("q") || "";
  const { studentSkills, progress, hydrated } = useApp();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("all");

  const skillMap = useMemo(() => new Map(skills.map((s) => [s.id, s])), []);
  const studentSkillMap = useMemo(
    () => new Map(studentSkills.map((s) => [s.skillId, s])),
    [studentSkills]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return skills.filter((skill) => {
      if (assessOnly && !skill.quizzable) return false;
      if (category !== "all" && skill.category !== category) return false;
      if (!q) return true;
      return (
        skill.name.toLocaleLowerCase().includes(q) ||
        skill.id.toLocaleLowerCase().includes(q) ||
        (skill.aliases || []).some((a) => a.toLocaleLowerCase().includes(q))
      );
    });
  }, [query, category, assessOnly]);

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading concept catalogue..." />
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Concept discovery"
        title={assessOnly ? "Assessments" : "Explore concepts"}
        description="Find a concept to study or check what you know with an assessment."
      />

      <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search concepts, languages, or aliases (e.g. arrays, sql, recursion)..."
          ariaLabel="Search concepts"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              category === "all"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            }`}
          >
            All ({skills.length})
          </button>
          {Object.entries(SKILL_CATEGORY_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                category === key
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching concepts"
          description="Try another search term or reset the category filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((skill) => {
            const record = studentSkillMap.get(skill.id);
            const status = record?.status || "missing";
            const modelTopic = progress.studentModel?.topics?.[skill.name.toLocaleLowerCase()];

            return (
              <article
                key={skill.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        {SKILL_CATEGORY_LABELS[skill.category] || skill.category}
                      </p>
                      <h2 className="mt-0.5 text-base font-semibold">{skill.name}</h2>
                    </div>
                    <SkillStatusBadge status={status} />
                  </div>

                  {modelTopic ? (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      Tutor state: <span className="font-medium">{modelTopic.masteryState}</span>
                    </p>
                  ) : null}

                  {skill.prerequisites?.length ? (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      Prerequisites:{" "}
                      {skill.prerequisites
                        .map((id) => skillMap.get(id)?.name || id)
                        .join(", ")}
                    </p>
                  ) : (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">No prerequisites</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                  <Link
                    href={`/learn?topic=${encodeURIComponent(skill.name)}`}
                    className="inline-flex min-h-9 items-center rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                  >
                    Open in AI Tutor
                  </Link>
                  {skill.quizzable ? (
                    <Link
                      href={`/assessment/${skill.id}`}
                      className="inline-flex min-h-9 items-center rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                    >
                      Take assessment
                    </Link>
                  ) : (
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Quiz not yet available
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <LoadingState label="Loading concept catalogue..." />
        </main>
      }
    >
      <ExploreConceptsContent />
    </Suspense>
  );
}
