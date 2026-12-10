"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import careers from "../../data/careers.json" with { type: "json" };
import EmptyState from "../../components/common/EmptyState.jsx";
import FormField from "../../components/common/FormField.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatusMessage from "../../components/common/StatusMessage.jsx";
import useApp from "../../hooks/useApp.js";
import { extractResumeSkills } from "../../services/api.js";
import skills from "../../data/skills.json" with { type: "json" };
import {
  StudentProfileFormSchema,
  StudentProfileUpdateSchema,
} from "../../lib/schemas.js";

const ArchitectureDemo = dynamic(() => import("../../components/common/ArchitectureDemo.jsx"));

const studyFields = [
  ["university","University"], ["academicYear","Academic year",["1","2","3","4"]],
  ["semester","Semester",["1","2","3","4","5","6","7","8"]], ["scheme","Academic scheme"],
  ["preferredLevel","Explanation level",["beginner","intermediate","advanced"]],
  ["preferredLanguage","Preferred language",["javascript","python","java","sql"]], ["learningObjective","Learning objective"],
];
const fieldClassName =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-700";

function formatDate(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function ProfilePage() {
  const {
    profile,
    hydrated,
    updateProfile,
    setTargetCareer,
    addStudentSkill,
  } = useApp();
  const [showStorage, setShowStorage] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeMessage, setResumeMessage] = useState(null);
  const [extractedSkills, setExtractedSkills] = useState([]);
  const [selectedExtracted, setSelectedExtracted] = useState([]);

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        <LoadingState label="Loading your profile..." />
      </main>
    );
  }

  const formValues = draft || {
    ...Object.fromEntries(studyFields.map(([key]) => [key, profile[key] || ""])),
    name: profile.name,
    email: profile.email,
    education: profile.education,
    targetCareerId: profile.targetCareerId,
  };
  const isEditing = !profile.name || editing;
  const selectedCareer = careers.find((career) => career.id === profile.targetCareerId);

  function changeField(field, value) {
    setDraft((current) => ({
      ...(current || formValues),
      [field]: value,
    }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setMessage(null);
  }

  function validateField(field) {
    if (field === "targetCareerId") return;
    const result = StudentProfileUpdateSchema.safeParse({ [field]: formValues[field] });
    const error = result.success ? undefined : result.error.issues[0]?.message;
    setFieldErrors((current) => ({ ...current, [field]: error }));
  }

  function submitProfile(event) {
    event.preventDefault();
    if (formValues.academicYear && formValues.semester && Number(formValues.academicYear) !== Math.ceil(Number(formValues.semester)/2)) {
      setFieldErrors({ semester: "Choose a semester in your selected academic year." });
      return;
    }
    const result = StudentProfileFormSchema.safeParse(formValues);
    if (!result.success) {
      const errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !errors[field]) errors[field] = issue.message;
      }
      setFieldErrors(errors);
      setMessage({ type: "error", text: "Review the highlighted fields before saving." });
      return;
    }

    try {
      updateProfile({
        ...Object.fromEntries(studyFields.map(([key]) => [key,result.data[key]])),
        name: result.data.name,
        email: result.data.email,
        education: result.data.education,
      });
      setTargetCareer(result.data.targetCareerId);
      setDraft(null);
      setEditing(false);
      setFieldErrors({});
      setMessage({ type: "success", text: "Your profile was saved on this device." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  function cancelEditing() {
    setDraft(null);
    setEditing(false);
    setFieldErrors({});
    setMessage(null);
  }

  async function extractResume(event) {
    event.preventDefault();
    setResumeLoading(true);
    setResumeMessage(null);
    setExtractedSkills([]);
    setSelectedExtracted([]);
    try {
      const result = await extractResumeSkills(resumeText);
      setExtractedSkills(result.skills);
      setSelectedExtracted(result.skills.map((skill) => skill.skillId));
      setResumeMessage({
        type: "success",
        text: result.usedFallback
          ? "A deterministic fallback was used because AI was unavailable."
          : "AI extracted possible skills. Review them before saving.",
      });
    } catch (error) {
      setResumeMessage({ type: "error", text: error.message });
    } finally {
      setResumeLoading(false);
    }
  }

  function toggleExtractedSkill(skillId) {
    setSelectedExtracted((current) =>
      current.includes(skillId)
        ? current.filter((id) => id !== skillId)
        : [...current, skillId]
    );
  }

  function saveExtractedSkills() {
    const levelToRating = { beginner: 2, intermediate: 3, advanced: 4 };
    let saved = 0;
    for (const skill of extractedSkills) {
      if (!selectedExtracted.includes(skill.skillId)) continue;
      try {
        addStudentSkill(skill.skillId, {
          status: "claimed",
          selfRating: levelToRating[skill.level] || 2,
        });
        saved += 1;
      } catch (error) {
        if (!error.message.includes("already")) {
          setResumeMessage({ type: "error", text: error.message });
          return;
        }
      }
    }
    setResumeMessage({
      type: "success",
      text: saved
        ? `${saved} reviewed skill${saved === 1 ? "" : "s"} saved to your profile.`
        : "No new skills were added. Existing skills remain unchanged.",
    });
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
      <PageHeader
        eyebrow="Student profile"
        title={profile.name ? "Your profile" : "Create your profile"}
        description="Keep the details that personalize your skill analysis. Your profile is saved only in this browser."
      />

      {message ? <StatusMessage variant={message.type}>{message.text}</StatusMessage> : null}

      {isEditing ? (
        <form
          onSubmit={submitProfile}
          noValidate
          className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:p-7"
        >
          <h2 className="text-lg font-semibold">Personal information</h2>
          <FormField id="profile-name" label="Full name" error={fieldErrors.name}>
            <input
              id="profile-name"
              name="name"
              autoComplete="name"
              maxLength={80}
              required
              value={formValues.name}
              onBlur={() => validateField("name")}
              onChange={(event) => changeField("name", event.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "profile-name-error" : undefined}
              className={fieldClassName}
            />
          </FormField>
          <FormField
            id="profile-email"
            label="Email address (optional)"
            error={fieldErrors.email}
          >
            <input
              id="profile-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={254}
              value={formValues.email}
              onBlur={() => validateField("email")}
              onChange={(event) => changeField("email", event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "profile-email-error" : undefined}
              className={fieldClassName}
            />
          </FormField>
          <h2 className="text-lg font-semibold">Academic information</h2>
          <FormField id="profile-education" label="Education or qualification (optional)" error={fieldErrors.education}>
            <input
              id="profile-education"
              name="education"
              maxLength={160}
              value={formValues.education}
              onBlur={() => validateField("education")}
              onChange={(event) => changeField("education", event.target.value)}
              aria-invalid={Boolean(fieldErrors.education)}
              aria-describedby={fieldErrors.education ? "profile-education-error" : undefined}
              className={fieldClassName}
            />
          </FormField>
          {studyFields.map(([key,label,options]) => <div key={key}>
            {key === "preferredLevel" && <h2 className="mb-4 text-lg font-semibold">Learning preferences</h2>}
            <FormField id={key} label={label + " (optional)"} error={fieldErrors[key]}>
              {options ? <select id={key} className={fieldClassName} value={formValues[key]} onChange={e => changeField(key,e.target.value)}>
                <option value="">Choose…</option>{options.map(o => <option key={o}>{o}</option>)}</select> :
                <input id={key} className={fieldClassName} maxLength={key === "scheme" ? 80 : key === "university" ? 120 : 160} value={formValues[key]} onChange={e => changeField(key,e.target.value)}/>}
            </FormField></div>)}
          <h2 className="text-lg font-semibold">Career goal</h2>
          <FormField id="profile-career" label="Target career (optional)">
            <select
              id="profile-career"
              name="targetCareerId"
              value={formValues.targetCareerId || ""}
              onChange={(event) =>
                changeField("targetCareerId", event.target.value || null)
              }
              className={fieldClassName}
            >
              <option value="">Choose a career</option>
              {careers.map((career) => (
                <option key={career.id} value={career.id}>
                  {career.name}
                </option>
              ))}
            </select>
          </FormField>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              className="min-h-10 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Save profile
            </button>
            {profile.name ? (
              <button
                type="button"
                onClick={cancelEditing}
                className="min-h-10 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                Cancel
              </button>
            ) : null}
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Email and education are optional. Do not store sensitive information here.
          </p>
        </form>
      ) : (
        <section className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">{profile.name}</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {profile.email || "No email address provided"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="min-h-10 w-fit rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Edit profile
            </button>
          </div>
          <dl className="grid gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2 dark:border-zinc-800">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Education
              </dt>
              <dd className="mt-1 text-sm">{profile.education || "Not provided"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Target career
              </dt>
              <dd className="mt-1 text-sm">{selectedCareer?.name || "Not selected"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Profile created
              </dt>
              <dd className="mt-1 text-sm">{formatDate(profile.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Last updated
              </dt>
              <dd className="mt-1 text-sm">{formatDate(profile.updatedAt)}</dd>
            </div>
            {studyFields.filter(([key]) => profile[key]).map(([key,label]) => <div key={key}><dt className="text-xs">{label}</dt><dd>{profile[key]}</dd></div>)}
          </dl>
          <div className="flex flex-wrap gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <Link className="text-sm font-medium underline underline-offset-4" href="/skills">
              Manage skills
            </Link>
            <Link className="text-sm font-medium underline underline-offset-4" href="/careers">
              Explore careers
            </Link>
          </div>
        </section>
      )}

      <section className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:p-7">
        <div>
          <h2 className="text-xl font-semibold">Resume skill extraction</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Paste resume text or choose a .txt file. Email addresses, phones, URLs, and common
            street-address lines are filtered before AI processing. Names cannot be reliably removed.
            Nothing is saved until you review and confirm.
          </p>
        </div>
        {resumeMessage ? <StatusMessage variant={resumeMessage.type}>{resumeMessage.text}</StatusMessage> : null}
        <form onSubmit={extractResume} className="space-y-4">
          <FormField id="resume-file" label=".txt resume file (optional)">
            <input
              id="resume-file"
              type="file"
              accept=".txt,text/plain"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                try {
                  setResumeText(await file.text());
                  setResumeMessage(null);
                } catch {
                  setResumeMessage({ type: "error", text: "The text file could not be read." });
                }
              }}
              className={fieldClassName}
            />
          </FormField>
          <FormField id="resume-text" label="Resume text" error={resumeText.trim().length > 8000 ? "Resume text must be 8000 characters or fewer." : undefined}>
            <textarea
              id="resume-text"
              rows={8}
              minLength={50}
              maxLength={8000}
              value={resumeText}
              onChange={(event) => setResumeText(event.target.value)}
              className={`${fieldClassName} w-full resize-y`}
              placeholder="Paste or load resume text..."
            />
          </FormField>
          <button
            type="submit"
            disabled={resumeLoading || resumeText.trim().length < 50}
            className="min-h-10 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {resumeLoading ? "Extracting..." : "Extract skills"}
          </button>
        </form>

        {extractedSkills.length ? (
          <div className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <h3 className="font-semibold">Review extracted skills</h3>
            <ul className="space-y-2">
              {extractedSkills.map((item) => {
                const skill = skills.find((entry) => entry.id === item.skillId);
                return (
                  <li key={item.skillId} className="flex items-start gap-3 rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
                    <input
                      id={`extract-${item.skillId}`}
                      type="checkbox"
                      checked={selectedExtracted.includes(item.skillId)}
                      onChange={() => toggleExtractedSkill(item.skillId)}
                      className="mt-1"
                    />
                    <label htmlFor={`extract-${item.skillId}`} className="text-sm">
                      <strong>{skill?.name || item.skillId}</strong>
                      <span className="ml-2 text-zinc-600 dark:text-zinc-400">{item.level}</span>
                      {item.evidence ? (
                        <span className="block mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                          Evidence: “{item.evidence}”
                        </span>
                      ) : null}
                    </label>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={saveExtractedSkills}
              disabled={!selectedExtracted.length}
              className="min-h-10 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700"
            >
              Save selected skills
            </button>
          </div>
        ) : null}
      </section>

      {!profile.name && !isEditing ? (
        <EmptyState title="Profile incomplete" description="Add your full name to create a profile." />
      ) : null}
      <details className="study-panel" onToggle={e => setShowStorage(e.currentTarget.open)}>
        <summary className="cursor-pointer font-medium">Device storage and diagnostics</summary>
        {showStorage && <ArchitectureDemo />}
      </details>
    </main>
  );
}
