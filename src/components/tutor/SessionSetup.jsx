"use client";

import Link from "next/link";
import { useState } from "react";
import { curricula, filterCurriculum } from "../../lib/curriculum.js";
import { SUBJECT_SOURCE_REGISTRY } from "../../lib/knowledge/subjectCatalog.js";

const field = "min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 dark:border-zinc-700 dark:bg-zinc-950";

export default function SessionSetup({ onStart, onBack, initialTopic = "", initialSubject = "" }) {
  const defaultSubject = SUBJECT_SOURCE_REGISTRY.find(({ id, liveRetrieval }) => id === initialSubject && liveRetrieval)
    || SUBJECT_SOURCE_REGISTRY[0];
  const [year, setYear] = useState(0);
  const [semester, setSemester] = useState(0);
  const [subject, setSubject] = useState(defaultSubject.id);
  const [language, setLanguage] = useState(defaultSubject.defaultLanguage);
  const [topic, setTopic] = useState(initialTopic.slice(0, 80));
  const [subtopic, setSubtopic] = useState("");
  const [level, setLevel] = useState("beginner");
  const [objective, setObjective] = useState("");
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
          const selectedTopic = [topic.trim(), subtopic.trim()].filter(Boolean).join(" — ");
          if (selectedTopic.length >= 3 && selectedTopic.length <= 120) {
            onStart({ topic: selectedTopic, subjectId: subject, language, level, objective: objective.trim() || undefined });
          }
        }}>
        <label className="grid gap-1 text-sm sm:col-span-2">Topic
          <input className={field} list="tutor-topic-suggestions" value={topic} onChange={(event) => setTopic(event.target.value)} minLength={3} maxLength={80} required placeholder="Search the curriculum or enter your own topic" />
          <datalist id="tutor-topic-suggestions">
            {suggestions.map((course) => <option key={course.code} value={course.title} />)}
          </datalist>
        </label>
        <label className="grid gap-1 text-sm">Subtopic (optional)
          <input className={field} value={subtopic} onChange={(event) => setSubtopic(event.target.value)} maxLength={35} />
        </label>
        <label className="grid gap-1 text-sm">Current level
          <select className={field} value={level} onChange={(event) => setLevel(event.target.value)}>
            <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
          </select>
        </label>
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
        </label>
        <label className="grid gap-1 text-sm">Programming language or documentation
          <select className={field} value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="javascript">JavaScript / MDN</option><option value="python">Python</option><option value="java">Java</option><option value="sql">SQL / PostgreSQL</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm sm:col-span-2">Learning objective (optional)
          <input className={field} value={objective} onChange={(event) => setObjective(event.target.value)} minLength={3} maxLength={240} placeholder="For example, prepare for a lab or explain it from first principles" />
        </label>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <button className="min-h-11 rounded-lg bg-indigo-700 px-4 text-sm font-medium text-white disabled:opacity-50" disabled={topic.trim().length < 3}>Generate my lesson</button>
          <Link href="/learn/curriculum" className="text-sm underline underline-offset-4">Browse curriculum</Link>
        </div>
      </form>
    </section>
  );
}
