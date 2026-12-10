"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { curricula } from "../../lib/curriculum.js";
import skills from "../../data/skills.json";
import useApp from "../../hooks/useApp.js";
import SearchInput from "../../components/common/SearchInput.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";

const catalog = [];
for (const curriculum of curricula) {
  for (const course of curriculum.courses) {
    const courseUrl = new URLSearchParams({ scheme: curriculum.id, course: course.code, semester: course.semester });
    const href = "/learn/curriculum?" + courseUrl;
    catalog.push(["Subjects", course.title, course.code, href]);
    for (const unit of course.modules) {
      catalog.push(["Modules", `${course.title} · Module ${unit.number}`, course.code, href]);
      for (const topic of unit.topics) {
        const topicUrl = new URLSearchParams({ ...Object.fromEntries(courseUrl), topic: topic.title });
        catalog.push(["Topics", topic.title, course.title, "/learn/curriculum?" + topicUrl]);
        for (const subtopic of topic.subtopics) {
          const subtopicUrl = new URLSearchParams({ ...Object.fromEntries(courseUrl), topic: subtopic });
          catalog.push(["Subtopics", subtopic, topic.title, "/learn/curriculum?" + subtopicUrl]);
        }
      }
    }
  }
}
for (const skill of skills) catalog.push(["Skills", skill.name, skill.aliases.join(", "), "/explore?q=" + encodeURIComponent(skill.name)]);

export default function SearchResults({ initialQuery }) {
  const [query, setQuery] = useState(initialQuery);
  const needle = useDeferredValue(query.trim().toLowerCase());
  const { progress } = useApp();
  const groups = useMemo(() => {
    if (!needle) return {};
    const sessions = (progress.learningSessions || []).map(s => ["Sessions", s.title, s.subject + " " + s.topic, "/learn?resume=" + encodeURIComponent(s.id)]);
    const result = {};
    for (const [group,title,detail,href] of [...catalog,...sessions]) {
      if ((title + " " + detail).toLowerCase().includes(needle)) (result[group] ||= []).push({ title, detail, href });
    }
    return result;
  }, [needle, progress.learningSessions]);
  return <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8">
    <PageHeader title="Search" description="Find a subject, module, topic, skill or saved session."/>
    <SearchInput value={query} onChange={e => setQuery(e.target.value)} ariaLabel="Search all learning" placeholder="What are you looking for?"/>
    <p role="status">{!needle ? "Enter a search term." : Object.keys(groups).length ? `${Object.values(groups).flat().length} results` : "No matches. Try a course code or a shorter topic name."}</p>
    {needle.length >= 3 && <Link className="study-secondary" href={{pathname:"/learn",query:{start:"1",topic:query.trim().slice(0,120)}}}>Study this topic with AI Tutor</Link>}
    {Object.entries(groups).map(([group,items]) => <section className="study-panel search-group" key={group}><h2>{group} <small>{items.length}</small></h2><ul className="divide-y divide-zinc-200">{items.map((item,i) => <li key={i}><Link className="block py-3 hover:underline" href={item.href}><strong>{item.title}</strong><span className="block text-sm">{item.detail}</span></Link></li>)}</ul></section>)}
  </main>;
}
