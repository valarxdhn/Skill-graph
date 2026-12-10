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
  const [openCourse, setOpenCourse] = useState(initialCourse || null);
  const [query, setQuery] = useState(initialTopic || initialCourse || "");
  const curriculum = curricula.find(({ id }) => id === curriculumId);
  const coverage = curriculumCoverage(curriculum);
  const courses = filterCurriculum(curriculum, { semester, query }).filter(c => !year || Math.ceil(c.semester / 2) === year);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8 sm:px-6">
      <Link href="/learn" className="text-sm underline underline-offset-4">Back to AI Tutor</Link>
      <header className="page-heading space-y-2">
        <h1 className="text-3xl font-semibold">My Subjects</h1>
        <p className="max-w-2xl text-sm text-zinc-600 dark:text-zinc-300">
          Choose a semester, then open a subject to see reviewed topics and its official syllabus.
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
      {[...new Set(courses.map(c => c.semester))].map(term => (
        <section key={term} className="course-section">
          <h2>Semester {term}</h2>
          <ul>{courses.filter(c => c.semester === term).map(course => {
            const topics = course.modules.flatMap(m => m.topics);
            const checked = topics.filter(t => progress.learningHistory.some(h => h.topic.toLowerCase() === t.title.toLowerCase())).length;
            const key = term + "-" + course.code;
            const needle = query.trim().toLowerCase();
            const matchCourse = !needle || [course.code, course.title].some(value => value.toLowerCase().includes(needle));
            const modules = course.modules.map(unit => ({ ...unit, topics: unit.topics.filter(t => matchCourse || [t.title, ...(t.subtopics || [])].some(value => value.toLowerCase().includes(needle))) })).filter(unit => unit.topics.length);
            const expanded = openCourse === key || openCourse === course.code;
            return <li key={key}>
              <button className="course-row" aria-expanded={expanded} aria-controls={"course-"+key} onClick={() => setOpenCourse(expanded ? null : key)}>
                <span className="course-code">{course.code}</span>
                <span><strong>{course.title}</strong><small>{topics.length ? topics.length+" reviewed topics · "+checked+" checked" : "Module details pending review"}</small></span>
                <span aria-hidden="true">{expanded ? "−" : "+"}</span>
              </button>
              <div id={"course-"+key} hidden={!expanded}>{expanded && <div className="course-body">
                <div className="flex flex-wrap gap-4"><a href={course.source.url}>Official course listing</a>
                {course.syllabus && course.syllabus.url !== course.source.url && <a href={course.syllabus.url}>Official syllabus</a>}</div>
                {modules.map(unit => <section key={unit.number}><h3>Module {unit.number}</h3><ul className="flex flex-wrap gap-2">{unit.topics.map(t =>
                  <li key={t.title}><Link className="topic-chip" href={{pathname:"/learn",query:{start:"1",subject:t.tutorSubject || "general",topic:t.title}}}>{t.title}</Link></li>)}</ul></section>)}
                <Link className="study-secondary" href={{pathname:"/learn",query:{start:"1",topic:course.title}}}>Study this subject</Link>
              </div>}</div>
            </li>;
          })}</ul>
        </section>
      ))}
    </main>
  );
}
