"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatusMessage from "../../components/common/StatusMessage.jsx";
import useApp from "../../hooks/useApp.js";
import useCatalog from "../../hooks/useCatalog.js";
import { getCareers, getSkills } from "../../services/api.js";
import { SKILL_CATEGORY_LABELS } from "../../lib/skillCatalog.js";

const actionClassName =
  "min-h-10 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-zinc-700 dark:hover:bg-zinc-900";

function CareerCard({ career, skillsById, isSelected, onSelect }) {
  const { studentSkills } = useApp();
  const missingSkillInfo = career.required.filter(({ skill }) => !skillsById.has(skill));

  return (
    <article
      className={`flex h-full flex-col gap-5 rounded-xl border bg-white p-5 dark:bg-zinc-950 sm:p-6 ${
        isSelected
          ? "border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
          : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-xl font-semibold">{career.name}</h2>
          {isSelected ? (
            <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-900">
              Your target
            </span>
          ) : null}
        </div>
        <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">{career.description}</p>
        <p className="text-sm font-medium">
          {career.required.length} required {career.required.length === 1 ? "skill" : "skills"}
        </p>
      </div>

      <details className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <summary className="cursor-pointer text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2">
          Explore this career
        </summary>
        {career.required.length ? (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {career.required.map(({ skill }) => {
              const details = skillsById.get(skill);
              return (
                <li
                  key={skill}
                  className="rounded-md bg-zinc-50 px-3 py-2 text-sm dark:bg-zinc-900"
                >
                  <span className="font-medium">{details?.name || skill}</span>
                  <span className="block text-xs">{studentSkills.find(s => s.skillId === skill)?.status || "To develop"}</span>
                  {details ? (
                    <span className="mt-0.5 block text-xs text-zinc-600 dark:text-zinc-400">
                      {SKILL_CATEGORY_LABELS[details.category] || details.category}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
            This career currently has no listed skill requirements.
          </p>
        )}
        {missingSkillInfo.length ? (
          <p className="mt-3 text-xs text-amber-900 dark:text-amber-200">
            Catalogue details are unavailable for {missingSkillInfo.length} requirement
            {missingSkillInfo.length === 1 ? "" : "s"}; their dataset identifiers are shown.
          </p>
        ) : null}
      </details>

      {isSelected && <Link className="study-secondary" href="/analysis">View my learning priorities</Link>}
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={() => onSelect(career.id)}
        className={`mt-auto min-h-10 rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${
          isSelected
            ? "border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            : "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        }`}
      >
        {isSelected ? "Selected career" : "Choose this career"}
      </button>
    </article>
  );
}

export default function CareersPage() {
  const { profile, hydrated, setTargetCareer } = useApp();
  const careerCatalog = useCatalog(getCareers);
  const skillCatalog = useCatalog(getSkills);
  const [message, setMessage] = useState(null);
  const skillsById = useMemo(
    () => new Map(skillCatalog.data.map((skill) => [skill.id, skill])),
    [skillCatalog.data]
  );
  const selectedCareerExists = careerCatalog.data.some(
    (career) => career.id === profile.targetCareerId
  );

  function selectCareer(careerId) {
    try {
      setTargetCareer(careerId);
      setMessage({ type: "success", text: "Your target career was saved on this device." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  function clearCareer() {
    try {
      setTargetCareer(null);
      setMessage({ type: "success", text: "Your target career selection was cleared." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  if (!hydrated || careerCatalog.status === "loading") {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        <LoadingState label="Loading career catalogue..." />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:py-12">
      <PageHeader
        eyebrow="Career explorer"
        title="Career goals"
        description="Explore the careers in the current catalogue and select one to compare against your skills."
      />

      {message ? <StatusMessage variant={message.type}>{message.text}</StatusMessage> : null}
      {careerCatalog.status === "error" ? (
        <div className="space-y-3">
          <StatusMessage variant="error">{careerCatalog.error}</StatusMessage>
          <button type="button" className={actionClassName} onClick={careerCatalog.retry}>
            Retry career catalogue
          </button>
        </div>
      ) : null}
      {skillCatalog.status === "error" ? (
        <div className="space-y-3">
          <StatusMessage variant="warning">
            Skill names and categories could not be loaded. Career requirements remain available by
            their dataset identifiers.
          </StatusMessage>
          <button type="button" className={actionClassName} onClick={skillCatalog.retry}>
            Retry skill catalogue
          </button>
        </div>
      ) : null}
      {profile.targetCareerId && !selectedCareerExists ? (
        <StatusMessage variant="warning">
          The saved career selection is not in the current catalogue. Choose an available career to
          replace it.
        </StatusMessage>
      ) : null}

      {careerCatalog.status === "success" ? (
        <>
          <aside className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            Career skill weights are unreviewed assumptions in the seed dataset. They are used by
            the deterministic readiness calculation but are not industry-certified or scientifically
            validated.
          </aside>
          {profile.targetCareerId && selectedCareerExists ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
              <p className="text-sm">
                Current target:{" "}
                <strong>
                  {careerCatalog.data.find((career) => career.id === profile.targetCareerId)?.name}
                </strong>
              </p>
              <button type="button" onClick={clearCareer} className={actionClassName}>
                Clear selection
              </button>
            </div>
          ) : null}
          {careerCatalog.data.length === 0 ? (
            <EmptyState
              title="No careers are available"
              description="The career catalogue is empty. Try reloading it later."
            />
          ) : (
            <section aria-label="Available careers" className="grid gap-4 lg:grid-cols-2">
              {careerCatalog.data.map((career) => (
                <CareerCard
                  key={career.id}
                  career={career}
                  skillsById={skillsById}
                  isSelected={career.id === profile.targetCareerId}
                  onSelect={selectCareer}
                />
              ))}
            </section>
          )}
        </>
      ) : null}
    </main>
  );
}
