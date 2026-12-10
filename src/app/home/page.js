"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, History, Layers, ListChecks, Map as MapIcon, Plus } from "lucide-react";
import useApp from "../../hooks/useApp.js";
import LoadingState from "../../components/common/LoadingState.jsx";
import careers from "../../data/careers.json" with { type: "json" };
import { getSubjectEntry } from "../../lib/knowledge/subjectCatalog.js";

const shortcuts = [
  ["My Subjects", "/learn/curriculum", BookOpen], ["My Skills", "/skills", Layers],
  ["Learning roadmap", "/roadmap", MapIcon], ["Assessments", "/explore?assess=1", ListChecks],
];

export default function Home() {
  const { profile, progress, studentSkills, hydrated } = useApp();
  if (!hydrated) return <main className="p-8"><LoadingState label="Opening your study space…" /></main>;
  const sessions = [...(progress.learningSessions || [])].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
  const checks = progress.learningHistory;
  const latestByTopic = new Map(checks.map(check => [check.language + ":" + check.topic.toLowerCase(), check]));
  const weak = [...latestByTopic.values()].reverse().find(check => check.masteryScore < 70);
  const goal = careers.find(career => career.id === profile.targetCareerId);
  return <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-8 lg:py-12">
    <header className="home-welcome"><div className="space-y-3">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{profile.name ? `Welcome back, ${profile.name.split(" ")[0]}` : "Welcome to SkillGraph"}</h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-300">What would you like to learn today?</p>
      {(profile.education || profile.academicYear) && <p>{[profile.education, profile.academicYear && "Year " + profile.academicYear].filter(Boolean).join(" · ")}</p>}
      <Link className="inline-flex items-center gap-1 underline underline-offset-4" href="/">Explore the concept atlas <ArrowRight size={15}/></Link>
      <div className="flex flex-wrap gap-3 pt-2">{sessions[0] ? <Link href={`/learn?resume=${encodeURIComponent(sessions[0].id)}`} className="study-primary"><BookOpen size={17}/> Resume {sessions[0].topic}</Link> : <Link href="/learn?start=1" className="study-primary"><Plus size={17}/> Start learning</Link>}
      <Link href="/learn?history=1" className="study-secondary"><History size={17}/> Learning history</Link>
      {sessions.length > 0 && <Link href="/learn?start=1" className="study-secondary"><Plus size={17}/> Start learning</Link>}</div></div>
      <aside className="study-record" aria-label="Your learning profile">
        <Link href="/skills"><Layers aria-hidden="true"/><span>My skills<strong>{studentSkills.length} tracked · {studentSkills.filter(skill => skill.status === "verified").length} verified</strong></span><ArrowRight size={16}/></Link>
        <Link href="/careers"><GraduationCap aria-hidden="true"/><span>Career goal<strong>{goal?.name || "Choose a career path"}</strong></span><ArrowRight size={16}/></Link>
      </aside>
    </header>
    <div className="home-columns">
    <section className="study-panel"><h2>Continue learning</h2>
      {sessions.length ? <ul className="divide-y divide-zinc-200">{sessions.slice(0,3).map(s => <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
        <div><strong>{s.title}</strong><p className="text-sm">{getSubjectEntry(s.subject).subject} · {new Date(s.updatedAt).toLocaleDateString()} · {checks.filter(c => c.sessionId === s.id).length} checks completed</p></div>
        <Link className="study-secondary" href={`/learn?resume=${encodeURIComponent(s.id)}`}>Resume <ArrowRight size={15}/></Link></li>)}</ul> :
        <p>Your sessions will appear here once you start studying. You can return to a lesson at any time.</p>}
    </section>
    <section className="study-panel"><h2>{weak ? "Recommended review" : "Find a starting point"}</h2>
      <p className="mb-3">{weak ? `Your latest check on ${weak.topic} scored ${weak.masteryScore}%. Revisit the topic before your next check.` : "Choose your semester to see the subjects and topics in your curriculum."}</p>
      <Link className="font-semibold underline underline-offset-4" href={weak ? `/learn?start=1&subject=${weak.language === "javascript" ? "web-development" : weak.language === "sql" ? "dbms" : weak.language}&topic=${encodeURIComponent(weak.topic)}` : "/learn/curriculum"}>{weak ? "Review this topic" : "Browse my curriculum"}</Link>
    </section>
    </div>
    <section><h2 className="mb-3 text-lg font-semibold">Quick access</h2><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{shortcuts.map(([label,href,Icon]) => <Link className="shortcut" key={href} href={href}><Icon size={20}/><span>{label}</span><ArrowRight size={15}/></Link>)}</div></section>
  </main>;
}
