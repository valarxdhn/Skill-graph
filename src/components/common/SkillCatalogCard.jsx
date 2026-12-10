"use client";

import { useState } from "react";
import Link from "next/link";
import FormField from "./FormField.jsx";
import SkillStatusBadge from "./SkillStatusBadge.jsx";
import { SKILL_CATEGORY_LABELS } from "../../lib/skillCatalog.js";

const ratingLabels = {
  1: "Beginner",
  2: "Basic",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
};

const fieldClassName =
  "w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2";

export default function SkillCatalogCard({ row, onUpdate, onRemove }) {
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);
  const { skill, studentSkill } = row;
  const isVerified = row.status === "verified";
  const selfReportedStatus = studentSkill?.status === "needs-work" ? "needs-work" : "claimed";

  function updateRating(value) {
    onUpdate(skill.id, {
      selfRating: Number(value),
      ...(isVerified ? {} : { status: selfReportedStatus }),
    });
  }

  return (
    <article className="flex h-full flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-semibold">{skill.name}</h3>
          <SkillStatusBadge status={row.status} />
        </div>
        <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          {SKILL_CATEGORY_LABELS[skill.category] || skill.category}
        </p>
        {skill.aliases?.length ? (
          <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
            Also known as: {skill.aliases.join(", ")}
          </p>
        ) : null}
      </div>

      <Link className="text-sm underline underline-offset-4" href={"/learn?start=1&topic=" + encodeURIComponent(skill.name)}>Study this skill</Link>
      {studentSkill ? (
        <div className="grid gap-3 border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <FormField id={`rating-${skill.id}`} label="Self-rating">
            <select
              id={`rating-${skill.id}`}
              value={studentSkill.selfRating}
              onChange={(event) => updateRating(event.target.value)}
              className={fieldClassName}
              aria-label={`Self-rating for ${skill.name}`}
            >
              {Object.entries(ratingLabels).map(([rating, label]) => (
                <option key={rating} value={rating}>
                  {rating} · {label}
                </option>
              ))}
            </select>
          </FormField>
          {isVerified ? (
            <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
              Verified status comes from assessment history and cannot be set manually.
            </p>
          ) : (
            <FormField id={`status-${skill.id}`} label="Self-reported status">
              <select
                id={`status-${skill.id}`}
                value={selfReportedStatus}
                onChange={(event) =>
                  onUpdate(skill.id, {
                    status: event.target.value,
                    selfRating: studentSkill.selfRating,
                  })
                }
                className={fieldClassName}
                aria-label={`Self-reported status for ${skill.name}`}
              >
                <option value="claimed">Claimed · unverified</option>
                <option value="needs-work">Needs work</option>
              </select>
            </FormField>
          )}
          {skill.quizzable ? (
            <Link
              href={`/assessment/${skill.id}`}
              className="w-fit rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Take quiz
            </Link>
          ) : null}
          {confirmingRemoval ? (
            <div
              role="group"
              aria-label={`Confirm removing ${skill.name}`}
              className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800"
            >
              <span className="mr-auto text-xs">Remove this skill from your profile?</span>
              <button
                type="button"
                onClick={() => setConfirmingRemoval(false)}
                className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs font-medium dark:border-zinc-700"
              >
                Keep
              </button>
              <button
                type="button"
                onClick={() => onRemove(skill.id)}
                className="rounded-md bg-red-800 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
              >
                Confirm remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingRemoval(true)}
              className="w-fit rounded-md border border-red-300 px-3 py-1.5 text-xs font-medium text-red-900 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Remove skill
            </button>
          )}
        </div>
      ) : (
        <div className="mt-auto border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Not in your skill list. Use the form above to add and rate it.
          </p>
          <p className="mt-2 text-xs">
            Self-ratings are self-reported and do not verify knowledge.
          </p>
          {skill.quizzable ? (
            <Link
              href={`/assessment/${skill.id}`}
              className="mt-3 inline-flex rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Take quiz
            </Link>
          ) : null}
        </div>
      )}
    </article>
  );
}
