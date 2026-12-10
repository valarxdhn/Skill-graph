"use client";

import useApp from "../../hooks/useApp.js";
import Link from "next/link";
import { useState } from "react";
import { curricula, filterCurriculum } from "../../lib/curriculum.js";
import { SUBJECT_SOURCE_REGISTRY } from "../../lib/knowledge/subjectCatalog.js";

const field = "min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 dark:border-zinc-700 dark:bg-zinc-950";

export default function SessionSetup({ onStart, onBack, initialTopic = "", initialSubject = "" }) {
  const { profile } = useApp();
  const [step, setStep] = useState(1);
  const defaultSubject = SUBJECT_SOURCE_REGISTRY.find(({ id, liveRetrieval }) => (initialSubject ? id === initialSubject : id === ({ javascript:"web-development",sql:"dbms" }[profile.preferredLanguage] || profile.preferredLanguage)) && liveRetrieval)
    || SUBJECT_SOURCE_REGISTRY[0];
  const [year, setYear] = useState(Number(profile.academicYear) || 0);
  const [semester, setSemester] = useState(Number(profile.semester) || 0);
  const [subject, setSubject] = useState(defaultSubject.id);
  const [language, setLanguage] = useState(defaultSubject.defaultLanguage);
  const [topic, setTopic] = useState(initialTopic.slice(0, 80));
  const [subtopic, setSubtopic] = useState("");
  const [level, setLevel] = useState(profile.preferredLevel || "beginner");
  const [objective, setObjective] = useState(profile.learningObjective || "");
  const termOptions = year ? [year * 2 - 1, year * 2] : [1, 2, 3, 4, 5, 6, 7, 8];
  const suggestions = topic.trim().length < 2 ? [] : filterCurriculum(curricula[0], { semester, query: topic })
    .filter((course) => !year || Math.ceil(course.semester / 2) === year).slice(0, 5);

  return (
    <section className="max-w-3xl space-y-4">
      <button type="button" onClick={onBack} className="text-sm underline underline-offset-4">Back to AI Tutor</button>
      <h1 className="text-3xl font-semibold">Start a new learning session</h1>
      <form className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 sm:grid-cols-2 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (step < 3) { setStep(step+1); return; }
          const selectedTopic = [topic.trim(), subtopic.trim()].filter(Boolean).join(" — ");
          if (selectedTopic.length >= 3 && selectedTopic.length <= 120) {
            onStart({ topic: selectedTopic, subjectId: subject, language, level, objective: objective.trim() || undefined });
          }
        }}>
        <h2 className="text-lg font-semibold sm:col-span-2" aria-live="polite">Step {step} of 3 · {["Study context","Choose a topic","Learning preferences"][step-1]}</h2>
        {step === 1 && <>
        <label className="grid gap-1 text-sm">Academic year (optional)
          <select className={field} value={year} onChange={(event) => { setYear(Number(event.target.value)); setSemester(0); }}>
            <option value={0}>Any year</option>{[1, 2, 3, 4].map((value) => <option value={value} key={value}>Year {value}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">Semester (optional)
          <select className={field} value={semester} onChange={(event) => setSemester(Number(event.target.value))}>
            <option value={0}>Any semester</option>{termOptions.map((value) => <option value={value} key={value}>Semester {value}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">Subject
          <select className={field} value={subject} onChange={(event) => {
            const selected = SUBJECT_SOURCE_REGISTRY.find(({ id }) => id === event.target.value);
            setSubject(selected.id);
            setLanguage(selected.defaultLanguage);
          }}>
            {SUBJECT_SOURCE_REGISTRY.filter(({ liveRetrieval }) => liveRetrieval).map(({ id, subject }) => <option key={id} value={id}>{subject}</option>)}
          </select>
        </label></>}
        {step === 2 && <>
        <label className="grid gap-1 text-sm sm:col-span-2">Topic
          <input className={field} list="tutor-topic-suggestions" value={topic} onChange={(event) => setTopic(event.target.value)} minLength={3} maxLength={80} required placeholder="Search the curriculum or enter your own topic" />
          <datalist id="tutor-topic-suggestions">
            {suggestions.map((course) => <option key={course.code} value={course.title} />)}
          </datalist>
        </label>
        <label className="grid gap-1 text-sm">Subtopic (optional)
          <input className={field} value={subtopic} onChange={(event) => setSubtopic(event.target.value)} maxLength={35} />
        </label></>}
        {step === 3 && <>
        <label className="grid gap-1 text-sm">Current level
          <select className={field} value={level} onChange={(event) => setLevel(event.target.value)}>
            <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">Programming language or documentation
          <select className={field} value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="javascript">JavaScript / MDN</option><option value="python">Python</option><option value="java">Java</option><option value="sql">SQL / PostgreSQL</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm sm:col-span-2">Learning objective (optional)
          <datalist id="learning-objectives">{["Learn from basics","Understand a difficult concept","Prepare for an examination","Practice programming","Revise a topic","Prepare for an interview"].map(o => <option key={o} value={o}/>)}</datalist>
          <input list="learning-objectives" className={field} value={objective} onChange={(event) => setObjective(event.target.value)} minLength={3} maxLength={240} placeholder="For example, prepare for a lab or explain it from first principles" />
        </label></>}
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          {step > 1 && <button type="button" className="study-secondary" onClick={() => setStep(step-1)}>Previous</button>}
          <button className="study-primary" disabled={step >= 2 && topic.trim().length < 3}>{step === 3 ? "Generate my lesson" : "Continue"}</button>
          <Link href="/learn/curriculum" className="text-sm underline underline-offset-4">Browse curriculum</Link>
        </div>
      </form>
    </section>
  );
}
