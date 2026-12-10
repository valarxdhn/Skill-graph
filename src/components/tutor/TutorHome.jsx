"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import skills from "../../data/skills.json" with { type: "json" };
import { SUBJECT_SOURCE_REGISTRY } from "../../lib/knowledge/subjectCatalog.js";
import EmptyState from "../common/EmptyState.jsx";
import SearchInput from "../common/SearchInput.jsx";
import { ArrowRightIcon } from "../common/Icons.jsx";

export default function TutorHome({
  studentName,
  sessionCount = 0,
  onStartSession,
  onViewHistory,
  recommendations = [],
  studentSkills = [],
  onSelectSubject,
  onOpenTopic,
}) {
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const query = search.trim().toLocaleLowerCase();

  const matchingTopics = useMemo(() => {
    if (query.length < 2) return [];
    return skills
      .filter(
        (s) =>
          s.name.toLocaleLowerCase().includes(query) ||
          (s.aliases || []).some((a) => a.toLocaleLowerCase().includes(query))
      )
      .slice(0, 6);
  }, [query]);

  const enrichedSubjects = useMemo(() => {
    return SUBJECT_SOURCE_REGISTRY.map((sub) => {
      const subSkills = skills.filter((s) => sub.skillCategories.includes(s.category));
      const verifiedCount = subSkills.filter((s) =>
        studentSkills.some((ss) => ss.skillId === s.id && ss.status === "verified")
      ).length;
      return {
        ...sub,
        topicCount: subSkills.length,
        verifiedCount,
      };
    }).filter((sub) => {
      if (subjectFilter === "available" && !sub.liveRetrieval && sub.topicCount === 0) return false;
      if (!query) return true;
      return (
        sub.subject.toLocaleLowerCase().includes(query) ||
        sub.description.toLocaleLowerCase().includes(query)
      );
    });
  }, [query, subjectFilter, studentSkills]);

  return (
    <div className="space-y-10">
      {/* Welcome & Prominent Search */}
      <section className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950 sm:p-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {studentName ? `Welcome back, ${studentName}` : "SkillGraph AI Tutor"}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Ready to learn something?
          </h1>
          <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Explore subjects, study source-grounded explanations, step through visualizations, and
            practice with adaptive feedback.
          </p>
          <Link href="/learn/curriculum" className="inline-block text-sm font-medium underline underline-offset-4">Browse the CSE curriculum</Link>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onStartSession} className="min-h-11 rounded-lg bg-indigo-700 px-4 text-sm font-medium text-white">Start new learning session</button>
          <button type="button" onClick={onViewHistory} className="min-h-11 rounded-lg border border-zinc-300 px-4 text-sm font-medium dark:border-zinc-700">Learning history ({sessionCount})</button>
        </div>
        <div className="max-w-xl space-y-2">
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects or concepts (e.g. arrays, binary search, recursion)..."
            ariaLabel="Search subjects or concepts"
          />
          {matchingTopics.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Jump to concept:</span>
              {matchingTopics.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenTopic({ topic: item.name, subjectId: "dsa" })}
                  className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                >
                  {item.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onOpenTopic({ topic: search.trim(), subjectId: "web-development" })}
                className="rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                Learn &ldquo;{search.trim()}&rdquo;
              </button>
            </div>
          ) : query.length >= 3 ? (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onOpenTopic({ topic: search.trim(), subjectId: "web-development" })}
                className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                Start AI lesson on &ldquo;{search.trim()}&rdquo;
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </div>
      </section>

      {!query && <section>
        <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950 ">
          <h2 className="text-base font-semibold">Recommended For You</h2>
          {recommendations.length > 0 ? (
            <ul className="space-y-3">
              {recommendations.slice(0, 3).map((rec, idx) => (
                <li
                  key={`${rec.topic}-${idx}`}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">{rec.topic}</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{rec.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTopic({ topic: rec.topic, subjectId: "dsa" })}
                    className="shrink-0 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                  >
                    Start Learning
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Personalized recommendations will appear here"
              description="Complete a skill assessment, choose a target career, or finish a topic check so SkillGraph can tailor your next steps."
            />
          )}
        </div>
      </section>}

      {/* Explore Subjects */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Explore Subjects</h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Active subjects can look up official documentation. Source coverage varies by topic.
            </p>
          </div>
          <div className="flex gap-2">
            {[
              { id: "all", label: "All Subjects" },
              { id: "available", label: "Active & Catalogued" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSubjectFilter(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  subjectFilter === f.id
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "border border-zinc-200 dark:border-zinc-800"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {enrichedSubjects.map((sub) => {
            const hasContent = sub.liveRetrieval || sub.topicCount > 0;
            return (
              <article
                key={sub.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold">{sub.subject}</h3>
                    <span className="shrink-0 rounded-full border border-zinc-200 px-2 py-0.5 text-[10px] font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                      {sub.liveRetrieval
                        ? "Source-backed tutor"
                        : sub.sources.length > 0
                          ? "Reference Links"
                          : "Not yet available"}
                    </span>
                  </div>
                  <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                    {sub.description}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {sub.topicCount > 0
                      ? `${sub.topicCount} catalogued topics · ${sub.verifiedCount} verified`
                      : sub.liveRetrieval
                        ? "Enter a topic to search official sources"
                        : "Curriculum topics not yet available"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSubject(sub.id)}
                  className={`inline-flex min-h-9 w-fit items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                    hasContent
                      ? "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                      : "border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                  }`}
                >
                  Explore <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
