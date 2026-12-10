"use client";

import useApp from "../../hooks/useApp.js";
import Link from "next/link";
import { useState } from "react";
import { curricula, curriculumCoverage, filterCurriculum } from "../../lib/curriculum.js";
import SearchInput from "../common/SearchInput.jsx";

export default function CurriculumBrowser({ initialScheme, initialCourse, initialSemester, initialTopic }) {
  const { progress, profile } = useApp();
  const [curriculumId, setCurriculumId] = useState(curricula.find(c => c.id === initialScheme)?.id || curricula[0].id);
  const [semester, setSemester] = useState(initialSemester || 0);
  const [year, setYear] = useState(initialSemester ? Math.ceil(initialSemester / 2) : Number(profile.academicYear) || 1);
  const [query, setQuery] = useState(initialTopic || initialCourse || "");
  const curriculum = curricula.find(({ id }) => id === curriculumId);
  const coverage = curriculumCoverage(curriculum);
  const courses = filterCurriculum(curriculum, { semester, query }).filter(c => !year || Math.ceil(c.semester / 2) === year);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8 sm:px-6">
      <Link href="/learn" className="text-sm underline underline-offset-4">Back to AI Tutor</Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">My Subjects</h1>
        <p className="max-w-2xl text-sm text-zinc-600 dark:text-zinc-300">
          Browse verified course entries and reviewed module topics. Curriculum coverage and tutor source coverage are tracked separately.
        </p>
      </header>
      <nav aria-label="Academic year" className="flex flex-wrap gap-2">{[1,2,3,4,0].map(y =>
        <button className={year === y ? "study-primary" : "study-secondary"} key={y} aria-pressed={year === y} onClick={() => { setYear(y); setSemester(0); setQuery(""); }}>{y ? "Year " + y : "All years"}</button>)}</nav>
      <section aria-label="Curriculum filters" className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-[2fr_1fr_2fr]">
        <label className="grid gap-1 text-sm font-medium">
          University and scheme
          <select className="min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-2 dark:border-zinc-700 dark:bg-zinc-950" value={curriculumId} onChange={(event) => { setCurriculumId(event.target.value); setSemester(0); }}>
            {curricula.map((entry) => <option key={entry.id} value={entry.id}>{entry.university} · {entry.scheme}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Semester
          <select className="min-h-10 rounded-lg border border-zinc-300 bg-white px-2 dark:border-zinc-700 dark:bg-zinc-950" value={semester} onChange={(event) => setSemester(Number(event.target.value))}>
            <option value={0}>All semesters</option>
            {Array.from({ length: 8 }, (_, index) => (!year || Math.ceil((index+1)/2) === year) && <option key={index + 1} value={index + 1}>Semester {index + 1}</option>)}
          </select>
        </label>
        <div className="grid gap-1 text-sm font-medium">
          <span>Find a course or topic</span>
          <SearchInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Course title, code, or reviewed topic" ariaLabel="Find a course or topic" />
        </div>
      </section>
      <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
        {courses.length} shown · {coverage.courses} catalogued across {coverage.semesters} semesters · {coverage.topics} reviewed topics
      </p>
      {curriculum.id === "vtu-cse-2025" && <p className="text-sm text-zinc-600 dark:text-zinc-300">Final year entries reflect Scheme A. VTU allows swapping semesters 7 and 8 under that scheme.</p>}
      {courses.length === 0 && <p>No courses match your filters.</p>}
      <ul className="grid items-start gap-3 lg:grid-cols-2">
        {courses.map((course) => {
          const normalizedQuery = query.trim().toLocaleLowerCase();
          const showAllTopics = !normalizedQuery || course.code.toLocaleLowerCase().includes(normalizedQuery) || course.title.toLocaleLowerCase().includes(normalizedQuery);
          return (
          <li key={`${course.semester}:${course.code}`} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Semester {course.semester} · {course.code} · {course.classification}</p>
            <h2 className="mt-1 font-semibold">{course.title}</h2>
            {course.modules.length > 0 && <p className="mt-1 text-sm">
              {course.modules.flatMap(m => m.topics).filter(t => progress.learningHistory.some(h => h.topic.toLowerCase() === t.title.toLowerCase())).length} reviewed topics with a completed learning check
            </p>}
            <div className="mt-2 flex flex-wrap gap-4 text-sm">
              <a href={course.source.url} className="underline underline-offset-4">Official course listing</a>
              {course.syllabus && course.syllabus.url !== course.source.url && <a href={course.syllabus.url} className="underline underline-offset-4">Official syllabus</a>}
            </div>
            {course.modules.length > 0 ? (
              <details open={initialCourse === course.code || undefined} className="mt-3 text-sm">
                <summary className="cursor-pointer font-medium">{course.modules.reduce((sum,m) => sum + m.topics.length, 0)} reviewed topics</summary>
                <ul className="mt-2 space-y-2">
                  {course.modules.map((module) => {
                    const visibleTopics = module.topics.filter(({ title, subtopics = [] }) =>
                      showAllTopics || title.toLocaleLowerCase().includes(normalizedQuery) || subtopics.some((subtopic) => subtopic.toLocaleLowerCase().includes(normalizedQuery))
                    );
                    if (!visibleTopics.length) return null;
                    return (
                    <li key={module.number}>
                      <strong>Module {module.number}.</strong>{" "}
                      {visibleTopics.map(({ title, tutorSubject }, index) => (
                        <span key={title}>
                          {index > 0 && ", "}
                          {tutorSubject ? (
                            <Link className="underline underline-offset-4" href={{ pathname: "/learn", query: { start: 1, subject: tutorSubject, topic: title } }}>{title}</Link>
                          ) : title}
                        </span>
                      ))}
                    </li>
                    );
                  })}
                </ul>
              </details>
            ) : <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">Module topics are pending review.</p>}
          </li>
          );
        })}
      </ul>
    </main>
  );
}
