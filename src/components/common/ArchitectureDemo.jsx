"use client";

import { useState } from "react";
import careers from "../../data/careers.json";
import skills from "../../data/skills.json";
import FormField from "./FormField.jsx";
import StatusMessage from "./StatusMessage.jsx";
import useApp from "../../hooks/useApp.js";
import { getSkills } from "../../services/api.js";

const inputClassName =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900";

export default function ArchitectureDemo() {
  const {
    profile,
    studentSkills,
    progress,
    hydrated,
    storageError,
    updateProfile,
    setTargetCareer,
    addStudentSkill,
    removeStudentSkill,
    resetAppData,
  } = useApp();

  const [profileForm, setProfileForm] = useState(null);
  const [selectedSkillId, setSelectedSkillId] = useState(skills[0]?.id || "");
  const [actionMessage, setActionMessage] = useState(null);
  const [apiState, setApiState] = useState({ status: "idle", skills: [], message: "" });

  const formValues = profileForm || {
    name: profile.name,
    email: profile.email,
    education: profile.education,
  };

  function updateFormField(field, value) {
    setProfileForm((current) => ({
      ...(current || {
        name: profile.name,
        email: profile.email,
        education: profile.education,
      }),
      [field]: value,
    }));
  }

  function saveProfile(event) {
    event.preventDefault();
    try {
      updateProfile(formValues);
      setActionMessage({ type: "success", text: "Profile saved on this device." });
    } catch (error) {
      setActionMessage({ type: "error", text: error.message });
    }
  }

  function changeCareer(event) {
    try {
      setTargetCareer(event.target.value || null);
      setActionMessage({ type: "success", text: "Target career saved." });
    } catch (error) {
      setActionMessage({ type: "error", text: error.message });
    }
  }

  function addSkill(event) {
    event.preventDefault();
    try {
      addStudentSkill(selectedSkillId);
      setActionMessage({ type: "success", text: "Skill added as a claimed skill." });
    } catch (error) {
      setActionMessage({ type: "error", text: error.message });
    }
  }

  function removeSkill(skillId) {
    try {
      removeStudentSkill(skillId);
      setActionMessage({ type: "success", text: "Skill removed from your profile." });
    } catch (error) {
      setActionMessage({ type: "error", text: error.message });
    }
  }

  async function loadSkills() {
    setApiState({ status: "loading", skills: [], message: "" });
    try {
      const result = await getSkills();
      setApiState({ status: "success", skills: result, message: "" });
    } catch (error) {
      setApiState({ status: "error", skills: [], message: error.message });
    }
  }

  function resetData() {
    if (!window.confirm("Delete your profile, skills, sessions and progress from this device?")) return;
    resetAppData();
    setProfileForm(null);
    setActionMessage({ type: "info", text: "Profile and progress reset for this browser session." });
  }

  if (!hydrated) {
    return (
      <section
        aria-labelledby="architecture-title"
        className="rounded-xl border border-zinc-200 bg-white p-6"
      >
        <h2 id="architecture-title" className="text-2xl font-semibold">
          Architecture check
        </h2>
        <p className="mt-3 text-sm text-zinc-700">Loading your local profile...</p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="architecture-title"
      className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-2">
        <h2 id="architecture-title" className="text-2xl font-semibold">
          Architecture check
        </h2>
        <p className="text-sm leading-6 text-zinc-700">
          Try profile edits, skill management, career selection, and a live request to the
          skills API. This small panel verifies the Phase 2 foundations; it is not the full
          product interface.
        </p>
      </div>

      {storageError ? (
        <div className="mt-4">
          <StatusMessage variant="warning">
            {storageError.message} Changes may not persist until browser storage is available.
          </StatusMessage>
        </div>
      ) : null}
      {actionMessage ? (
        <div className="mt-4">
          <StatusMessage variant={actionMessage.type}>{actionMessage.text}</StatusMessage>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="flex flex-col gap-4">
          <h3 className="text-lg font-semibold">Student profile</h3>
          <FormField id="profile-name" label="Name">
            <input
              id="profile-name"
              className={inputClassName}
              autoComplete="name"
              maxLength={80}
              value={formValues.name}
              onChange={(event) => updateFormField("name", event.target.value)}
            />
          </FormField>
          <FormField id="profile-email" label="Email (optional)">
            <input
              id="profile-email"
              className={inputClassName}
              type="email"
              autoComplete="email"
              maxLength={254}
              value={formValues.email}
              onChange={(event) => updateFormField("email", event.target.value)}
            />
          </FormField>
          <FormField id="profile-education" label="Education (optional)">
            <input
              id="profile-education"
              className={inputClassName}
              maxLength={160}
              value={formValues.education}
              onChange={(event) => updateFormField("education", event.target.value)}
            />
          </FormField>
          <button
            type="submit"
            className="w-fit rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            Save profile
          </button>

          <FormField id="target-career" label="Target career">
            <select
              id="target-career"
              className={inputClassName}
              value={profile.targetCareerId || ""}
              onChange={changeCareer}
            >
              <option value="">Choose a career</option>
              {careers.map((career) => (
                <option key={career.id} value={career.id}>
                  {career.name}
                </option>
              ))}
            </select>
          </FormField>

          <div className="border-t border-zinc-200 pt-4">
            <h4 className="font-semibold">Local progress</h4>
            <p className="mt-1 text-sm text-zinc-700">
              Assessments: {progress.completedAssessments} | Roadmap tasks:{" "}
              {progress.completedRoadmapTasks}/{progress.roadmapTaskIds.length} complete (
              {progress.overallLearningProgress}%)
            </p>
          </div>
        </form>

        <div className="flex flex-col gap-4">
          <form onSubmit={addSkill} className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold">Student skills</h3>
            <FormField id="student-skill" label="Add a claimed skill">
              <select
                id="student-skill"
                className={inputClassName}
                value={selectedSkillId}
                onChange={(event) => setSelectedSkillId(event.target.value)}
              >
                {skills.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name}
                  </option>
                ))}
              </select>
            </FormField>
            <button
              type="submit"
              className="w-fit rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100"
            >
              Add skill
            </button>
          </form>

          {studentSkills.length ? (
            <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
              {studentSkills.map((skill) => {
                const definition = skills.find((item) => item.id === skill.skillId);
                return (
                  <li
                    key={skill.skillId}
                    className="flex items-center justify-between gap-3 px-3 py-3"
                  >
                    <span className="text-sm">
                      <strong>{definition?.name || skill.skillId}</strong>
                      <span className="ml-2 text-zinc-600">{skill.status}</span>
                    </span>
                    <button
                      type="button"
                      className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                      onClick={() => removeSkill(skill.skillId)}
                      aria-label={`Remove ${definition?.name || skill.skillId}`}
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-md border border-dashed border-zinc-300 px-3 py-4 text-sm text-zinc-600">
              No student skills yet. Added skills start as claims and are not verified.
            </p>
          )}

          <div className="border-t border-zinc-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold">Skills API</h3>
                <p className="text-sm text-zinc-600">Fetch the master skill catalogue.</p>
              </div>
              <button
                type="button"
                onClick={loadSkills}
                disabled={apiState.status === "loading"}
                className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:cursor-wait disabled:opacity-60"
              >
                {apiState.status === "loading"
                  ? "Loading..."
                  : apiState.status === "error"
                    ? "Retry request"
                    : "Load skills"}
              </button>
            </div>
            {apiState.status === "error" ? (
              <div className="mt-3">
                <StatusMessage variant="error">{apiState.message}</StatusMessage>
              </div>
            ) : null}
            {apiState.status === "success" ? (
              <div className="mt-3">
                <StatusMessage variant="success">
                  Loaded {apiState.skills.length} skills from the API.
                </StatusMessage>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={resetData}
            className="w-fit rounded-md border border-red-300 px-3 py-2 text-sm text-red-900 hover:bg-red-50"
          >
            Reset local data
          </button>
        </div>
      </div>
    </section>
  );
}
