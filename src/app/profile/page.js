"use client";

import dynamic from "next/dynamic";
import StudentAvatar from "../../components/common/StudentAvatar.jsx";
import AvatarPicker from "./AvatarPicker.jsx";
import Link from "next/link";
import { useState } from "react";
import careers from "../../data/careers.json" with { type: "json" };
import { BookOpen, BriefcaseBusiness, ChevronRight, GraduationCap, HardDrive, SlidersHorizontal, UserRound } from "lucide-react";
import "./profile.css";
import FormField from "../../components/common/FormField.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import StatusMessage from "../../components/common/StatusMessage.jsx";
import useApp from "../../hooks/useApp.js";
import { extractResumeSkills } from "../../services/api.js";
import skills from "../../data/skills.json" with { type: "json" };
import {
  StudentProfileFormSchema,
  StudentProfileUpdateSchema,
} from "../../lib/schemas.js";

const ArchitectureDemo = dynamic(() => import("../../components/common/ArchitectureDemo.jsx"));


const sections = [
  { id: "personal", title: "Personal details", icon: UserRound, fields: [
    { key: "name", label: "Full name", id: "profile-name", max: 80, autoComplete: "name" },
    { key: "email", label: "Email address", id: "profile-email", type: "email", max: 254, autoComplete: "email" },
  ] },
  { id: "academic", title: "Academic information", icon: GraduationCap, fields: [
    { key: "education", label: "Qualification", id: "profile-education", max: 160 },
    { key: "university", label: "University", max: 120 },
    { key: "academicYear", label: "Academic year", options: ["1","2","3","4"] },
    { key: "semester", label: "Semester", options: ["1","2","3","4","5","6","7","8"] },
    { key: "scheme", label: "Academic scheme", max: 80 },
  ] },
  { id: "career", title: "Career goal", icon: BriefcaseBusiness, fields: [
    { key: "targetCareerId", label: "Target career", id: "profile-career", options: careers.map(c => c.id) },
  ] },
];
const preferences = { id: "preferences", title: "Learning preferences", icon: BookOpen, fields: [
  { key: "preferredLevel", label: "Explanation level", options: ["beginner","intermediate","advanced"] },
  { key: "preferredLanguage", label: "Preferred language", options: ["javascript","python","java","sql"] },
  { key: "learningObjective", label: "Learning objective", max: 160 },
] };
const fieldClassName = "profile-control";
const optionLabels = { javascript: "JavaScript", java: "Java", python: "Python", sql: "SQL", beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
function displayValue(key, value) {
  if (key === "targetCareerId") return careers.find(c => c.id === value)?.name;
  if (key === "academicYear") return "Year " + value;
  if (key === "semester") return "Semester " + value;
  return optionLabels[value] || value;
}

function DetailSection({ section, editing, values, errors, changeField, validateField }) {
  const Icon = section.icon;
  return <section className="profile-section" aria-labelledby={section.id}>
    <h2 id={section.id}><Icon size={19} aria-hidden="true"/>{section.title}</h2>
    {editing ? <div className="profile-fields">{section.fields.map(({ key, label, id = key, options, max, type = "text", autoComplete }) => {
      const props = { id, name: key, className: fieldClassName, value: values[key] || "",
        onBlur: () => validateField(key), onChange: event => changeField(key, event.target.value),
        "aria-invalid": Boolean(errors[key]), "aria-describedby": errors[key] ? id + "-error" : undefined };
      return <FormField key={key} id={id} label={label} error={errors[key]}>
        {options ? <select {...props}><option value="">Select {label.toLowerCase()}</option>
          {options.map(value => <option key={value} value={value}>{displayValue(key, value)}</option>)}</select> :
          <input {...props} required={key === "name"} type={type} maxLength={max} autoComplete={autoComplete}/>}
      </FormField>;
    })}</div> : <dl className="profile-fields">{section.fields.map(({key,label}) =>
      <div key={key}><dt>{label}</dt><dd>{values[key] ? displayValue(key, values[key]) : "—"}</dd></div>)}</dl>}
  </section>;
}

export default function ProfilePage() {
  const { profile, hydrated, updateProfile, setTargetCareer, addStudentSkill } = useApp();
  const [panel, setPanel] = useState("profile");
  const [showStorage, setShowStorage] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const [settingsDraft, setSettingsDraft] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeMessage, setResumeMessage] = useState(null);
  const [extractedSkills, setExtractedSkills] = useState([]);
  const [selectedExtracted, setSelectedExtracted] = useState([]);

  if (!hydrated) return <main className="profile-page"><LoadingState label="Loading your profile…"/></main>;
  const settings = panel === "settings";
  const isEditing = settings || editing || !profile.name;
  const values = { ...profile, ...(settings ? settingsDraft : draft) };
  const selectedSections = settings ? [preferences] : sections;

  function changeField(key, value) {
    const setter = settings ? setSettingsDraft : setDraft;
    setter(previous => ({ ...previous, [key]: key === "targetCareerId" && !value ? null : value }));
    setFieldErrors(previous => ({ ...previous, [key]: undefined }));
    setMessage(null);
  }
  function validateField(key) {
    if (key === "targetCareerId") return;
    const result = StudentProfileUpdateSchema.safeParse({ [key]: values[key] || "" });
    setFieldErrors(previous => ({ ...previous, [key]: result.success ? undefined : result.error.issues[0]?.message }));
  }
  function submitProfile(event) {
    event.preventDefault();
    const fields = selectedSections.flatMap(section => section.fields);
    const input = Object.fromEntries(fields.map(({key}) => [key, values[key] || (key === "targetCareerId" ? null : "")]));
    const result = (settings ? StudentProfileUpdateSchema : StudentProfileFormSchema).safeParse(input);
    const errors = {};
    if (!result.success) for (const issue of result.error.issues) errors[issue.path[0]] ||= issue.message;
    if (!settings && input.academicYear && input.semester && Number(input.academicYear) !== Math.ceil(Number(input.semester)/2)) errors.semester = "Choose a semester in your selected academic year.";
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      event.currentTarget.elements.namedItem(Object.keys(errors)[0])?.focus();
      return;
    }
    try {
      if (settings) {
        updateProfile(result.data);
        setSettingsDraft({});
      } else {
        const { targetCareerId, ...details } = result.data;
        updateProfile(details);
        setTargetCareer(targetCareerId);
        setEditing(false);
        setDraft({});
      }
      setFieldErrors({});
      setMessage({ type: "success", text: settings ? "Learning preferences saved." : "Your profile was saved on this device." });
    } catch (error) { setMessage({type:"error",text:error.message}); }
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
          ? "Skills were matched from the catalogue while AI was unavailable. Review the matches before saving."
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


  return <main className="profile-page">
    <header className="profile-heading"><h1>Profile &amp; settings</h1>
      <p>Manage your student details and how you like to learn.</p></header>
    <div className="profile-layout">
      <aside className="profile-rail">
        <div className="profile-identity"><div className="profile-banner" aria-hidden="true"></div>
          <div className="profile-avatar" aria-hidden="true"><StudentAvatar id={profile.avatarId} size={54}/></div>
          <div className="profile-id-text"><h2>{profile.name || "Student profile"}</h2>
            <p>{profile.university || profile.education || "SkillGraph student"}</p></div>
        </div>
        <nav aria-label="Profile sections">{[
          ["profile","My profile",UserRound],["settings","Settings",SlidersHorizontal]
        ].map(([id,label,Icon]) => <button type="button" key={id} aria-current={panel === id ? "page" : undefined}
          onClick={() => { setPanel(id); setMessage(null); setFieldErrors({}); }}>
          <Icon size={18} aria-hidden="true"/>{label}<ChevronRight size={15} aria-hidden="true"/></button>)}</nav>
        <p className="profile-local"><HardDrive size={16} aria-hidden="true"/> Saved in this browser</p>
      </aside>
      <div className="profile-content">
        {!settings && <AvatarPicker/>}
        <form onSubmit={submitProfile} noValidate className="profile-card">
          <div className="profile-card-heading"><div><h2>{settings ? "Settings" : "My profile"}</h2>
            <p>{settings ? "Choose defaults for new tutor sessions." : isEditing ? "Only your full name is required." : "Your personal, academic and career details."}</p></div>
            {!isEditing && <button type="button" className="study-secondary" onClick={() => {setEditing(true); setMessage(null);}}>Edit profile</button>}
          </div>
          {selectedSections.map(section => <DetailSection key={section.id} {...{section, editing:isEditing, values, errors:fieldErrors, changeField, validateField}}/>)}
          {message && <div className="profile-feedback"><StatusMessage variant={message.type}>{message.text}</StatusMessage></div>}
          {isEditing && <div className="profile-actions"><button type="submit" className="study-primary">{settings ? "Save preferences" : "Save profile"}</button>
            {!settings && profile.name && <button type="button" className="study-secondary" onClick={() => {setDraft({});setEditing(false);setFieldErrors({});setMessage(null);}}>Cancel</button>}</div>}
          {!settings && !isEditing && <div className="profile-actions"><Link href="/skills">Manage skills</Link><Link href="/careers">Explore careers</Link>
          {profile.updatedAt && <small>Updated {new Date(profile.updatedAt).toLocaleDateString()}</small>}</div>}
        </form>
        <div hidden={settings}>
      <details className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:p-7">
        <summary className="cursor-pointer text-lg font-semibold">Import skills from a resume</summary>
        <div>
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
      </details>


        </div>
        {settings && <details className="profile-card profile-diagnostics" onToggle={event => setShowStorage(event.currentTarget.open)}>
          <summary>Device storage and diagnostics</summary>
          {showStorage && <ArchitectureDemo/>}
        </details>}
      </div>
    </div>
  </main>;
}
