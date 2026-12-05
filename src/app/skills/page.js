"use client";

import { useMemo, useState } from "react";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormField from "../../components/common/FormField.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import SkillCatalogCard from "../../components/common/SkillCatalogCard.jsx";
import StatusMessage from "../../components/common/StatusMessage.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import useApp from "../../hooks/useApp.js";
import useCatalog from "../../hooks/useCatalog.js";
import { getSkills } from "../../services/api.js";
import { StudentSkillAddSchema } from "../../lib/schemas.js";
import {
  buildSkillRows,
  filterSkillRows,
  SKILL_CATEGORY_LABELS,
  summarizeStudentSkills,
} from "../../lib/skillCatalog.js";

const fieldClassName =
  "min-h-10 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2";
const ratingLabels = ["Beginner", "Basic", "Intermediate", "Advanced", "Expert"];

export default function SkillsPage() {
  const { studentSkills, progress, hydrated, addStudentSkill, updateStudentSkill, removeStudentSkill } =
    useApp();
  const catalog = useCatalog(getSkills);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [selectedSkillId, setSelectedSkillId] = useState("");
  const [selfRating, setSelfRating] = useState(3);
  const [initialStatus, setInitialStatus] = useState("claimed");
  const [message, setMessage] = useState(null);

  const rows = useMemo(
    () => buildSkillRows(catalog.data, studentSkills, progress.assessments),
    [catalog.data, studentSkills, progress.assessments]
  );
  const filteredRows = useMemo(
    () => filterSkillRows(rows, { query, category, status }),
    [rows, query, category, status]
  );
  const summary = useMemo(() => summarizeStudentSkills(rows), [rows]);
  const categories = useMemo(
    () => Array.from(new Set(catalog.data.map((skill) => skill.category))),
    [catalog.data]
  );
  const availableSkills = rows.filter(({ studentSkill }) => !studentSkill);
  const hasFilters = Boolean(query || category !== "all" || status !== "all");

  function clearFilters() {
    setQuery("");
    setCategory("all");
    setStatus("all");
  }

  function addSkill(event) {
    event.preventDefault();
    const result = StudentSkillAddSchema.safeParse({
      skillId: selectedSkillId,
      status: initialStatus,
      selfRating: Number(selfRating),
    });
    if (!result.success) {
      setMessage({ type: "error", text: result.error.issues[0]?.message || "Select a valid skill." });
      return;
    }

    try {
      addStudentSkill(result.data.skillId, {
        status: result.data.status,
        selfRating: result.data.selfRating,
      });
      setMessage({ type: "success", text: "Skill added as a self-reported record." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  function updateSkill(skillId, updates) {
    try {
      updateStudentSkill(skillId, updates);
      setMessage({ type: "success", text: "Skill details updated." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  function removeSkill(skillId) {
    try {
      removeStudentSkill(skillId);
      setMessage({ type: "success", text: "Skill removed from your profile." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        <LoadingState label="Loading your skills..." />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:py-12">
      <PageHeader
        eyebrow="My skills"
        title="Build your skill profile"
        description="Browse the existing SkillGraph catalogue, search names and aliases, and track your own ratings separately from verified assessment results."
      />

      <section aria-label="Skill summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Selected skills" value={summary.total} />
        <StatCard label="Claimed" value={summary.claimed} description="Self-reported, not verified." />
        <StatCard label="Verified" value={summary.verified} description="Based on valid assessment history." />
        <StatCard label="Needs improvement" value={summary.needsWork} />
      </section>

      {message ? <StatusMessage variant={message.type}>{message.text}</StatusMessage> : null}

      <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:p-6">
        <div>
          <h2 className="text-xl font-semibold">Add a skill</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            New skills are self-reported. A rating never marks a skill as verified.
          </p>
        </div>
        {catalog.status === "loading" ? (
          <LoadingState label="Loading the skill catalogue..." />
        ) : catalog.status === "error" ? (
          <div className="space-y-3">
            <StatusMessage variant="error">{catalog.error}</StatusMessage>
            <button
              type="button"
              onClick={catalog.retry}
              className="min-h-10 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Retry catalogue request
            </button>
          </div>
        ) : availableSkills.length === 0 ? (
          <EmptyState title="All catalogue skills are selected" description="There are no additional skills to add." />
        ) : (
          <form onSubmit={addSkill} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <FormField id="add-skill-id" label="Technical skill">
              <select
                id="add-skill-id"
                value={selectedSkillId}
                onChange={(event) => setSelectedSkillId(event.target.value)}
                className={fieldClassName}
              >
                <option value="">Choose a skill</option>
                {availableSkills.map(({ skill }) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name} · {SKILL_CATEGORY_LABELS[skill.category] || skill.category}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="add-skill-rating" label="Self-rating">
              <select
                id="add-skill-rating"
                value={selfRating}
                onChange={(event) => setSelfRating(Number(event.target.value))}
                className={fieldClassName}
              >
                {ratingLabels.map((label, index) => (
                  <option key={label} value={index + 1}>
                    {index + 1} · {label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="add-skill-status" label="Initial status">
              <select
                id="add-skill-status"
                value={initialStatus}
                onChange={(event) => setInitialStatus(event.target.value)}
                className={fieldClassName}
              >
                <option value="claimed">Claimed · unverified</option>
                <option value="needs-work">Needs work</option>
              </select>
            </FormField>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={!selectedSkillId}
                className="min-h-10 w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                Add skill
              </button>
            </div>
          </form>
        )}
      </section>

      {catalog.status === "success" ? (
        <>
          <section aria-label="Skill filters" className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-3">
            <FormField id="skill-search" label="Search by name or alias">
              <input
                id="skill-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try JavaScript or js"
                className={fieldClassName}
              />
            </FormField>
            <FormField id="skill-category-filter" label="Filter by category">
              <select
                id="skill-category-filter"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className={fieldClassName}
              >
                <option value="all">All categories</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {SKILL_CATEGORY_LABELS[item] || item}
                  </option>
                ))}
              </select>
            </FormField>
            <div className="flex items-end gap-3">
              <FormField id="skill-status-filter" label="Filter by status" className="flex-1">
                <select
                  id="skill-status-filter"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className={fieldClassName}
                >
                  <option value="all">All statuses</option>
                  <option value="claimed">Claimed · unverified</option>
                  <option value="verified">Verified</option>
                  <option value="needs-work">Needs work</option>
                  <option value="missing">Not selected</option>
                </select>
              </FormField>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mb-0.5 min-h-10 rounded-md border border-zinc-300 px-3 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </section>

          <section aria-label="Technical skills" className="space-y-7">
            {filteredRows.length === 0 ? (
              <EmptyState
                title="No skills match these filters"
                description="Try a different search or clear the selected filters."
              >
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  Clear filters
                </button>
              </EmptyState>
            ) : (
              categories.map((item) => {
                const categoryRows = filteredRows.filter(({ skill }) => skill.category === item);
                if (!categoryRows.length) return null;
                return (
                  <section key={item} className="space-y-3" aria-labelledby={`category-${item}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 id={`category-${item}`} className="text-xl font-semibold">
                        {SKILL_CATEGORY_LABELS[item] || item}
                      </h2>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {categoryRows.length} {categoryRows.length === 1 ? "skill" : "skills"}
                      </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {categoryRows.map((row) => (
                        <SkillCatalogCard
                          key={row.skill.id}
                          row={row}
                          onUpdate={updateSkill}
                          onRemove={removeSkill}
                        />
                      ))}
                    </div>
                  </section>
                );
              })
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
