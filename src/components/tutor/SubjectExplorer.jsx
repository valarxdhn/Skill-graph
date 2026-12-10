"use client";

import { useMemo, useState } from "react";
import skills from "../../data/skills.json" with { type: "json" };
import EmptyState from "../common/EmptyState.jsx";
import { suggestTutorSubject } from "../../lib/knowledge/subjectCatalog.js";
import SearchInput from "../common/SearchInput.jsx";
import SkillStatusBadge from "../common/SkillStatusBadge.jsx";
import { ArrowRightIcon, ChevronLeftIcon } from "../common/Icons.jsx";

export default function SubjectExplorer({
  subject,
  studentSkills = [],
  studentModel = null,
  onBackHome,
  onOpenTopic,
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [customTopic, setCustomTopic] = useState("");

  const skillMap = useMemo(() => new Map(skills.map((s) => [s.id, s])), []);
  const studentSkillMap = useMemo(
    () => new Map(studentSkills.map((s) => [s.skillId, s])),
    [studentSkills]
  );

  const subjectTopics = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return skills
      .filter((s) => subject.skillCategories.includes(s.category))
      .filter((s) => {
        const record = studentSkillMap.get(s.id);
        const status = record?.status || "missing";
        if (statusFilter !== "all" && status !== statusFilter) return false;
        if (!q) return true;
        return (
          s.name.toLocaleLowerCase().includes(q) ||
          (s.aliases || []).some((a) => a.toLocaleLowerCase().includes(q))
        );
      });
  }, [subject.skillCategories, query, statusFilter, studentSkillMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to Tutor Home
        </button>
        <span className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium dark:border-zinc-800">
          {subject.liveRetrieval ? "Source-backed tutor" : "General educational references"}
        </span>
      </div>

      <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Subject Explorer
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">{subject.subject}</h1>
        <p className="max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {subject.description}
        </p>

        {(
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (customTopic.trim().length >= 3) {
                onOpenTopic({ topic: customTopic.trim(), subjectId: subject.id });
              }
            }}
            className="flex flex-wrap gap-2 pt-2"
          >
            <input
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Enter a topic to look up"
              aria-label="Enter a custom topic"
              className="min-h-10 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              minLength={3}
              maxLength={120}
            />
            <button
              type="submit"
              disabled={customTopic.trim().length < 3}
              className="min-h-10 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              Open Topic
            </button>
          </form>
        )}
      </section>

      {subject.sources.length > 0 ? (
        <section className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-sm font-semibold">Verified Subject References</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {subject.sources.map((src) => (
              <a
                key={src.sourceId}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-zinc-200 p-3.5 text-xs hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <p className="font-semibold underline underline-offset-4">{src.title}</p>
                <p className="mt-1 text-zinc-500 dark:text-zinc-400">
                  {src.publisher} · {src.license}
                </p>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {subjectTopics.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter topics..."
              ariaLabel="Filter subject topics"
              className="max-w-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {["all", "missing", "claimed", "needs-work", "verified"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                    statusFilter === st
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "border border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  {st === "all" ? "All" : st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subjectTopics.map((topicItem) => {
              const status = studentSkillMap.get(topicItem.id)?.status || "missing";
              const modelTopic = studentModel?.topics?.[topicItem.name.toLocaleLowerCase()];
              return (
                <article
                  key={topicItem.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold">{topicItem.name}</h3>
                      <SkillStatusBadge status={status} />
                    </div>
                    {modelTopic ? (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Tutor state: {modelTopic.masteryState}
                      </p>
                    ) : null}
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {topicItem.prerequisites?.length
                        ? `Prerequisites: ${topicItem.prerequisites
                            .map((id) => skillMap.get(id)?.name || id)
                            .join(", ")}`
                        : "No prerequisites"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const suggested = suggestTutorSubject(topicItem.name);
                      onOpenTopic({ topic: topicItem.name, subjectId: suggested === "general" ? subject.id : suggested });
                    }}
                    className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                  >
                    Open Topic <ArrowRightIcon className="h-3.5 w-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <EmptyState
          title="No catalogued topics yet"
          description="Enter a topic above to search for learning references."
        />
      )}
    </div>
  );
}
