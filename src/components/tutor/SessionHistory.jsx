"use client";

import { useState } from "react";
import { getSubjectEntry } from "../../lib/knowledge/subjectCatalog.js";

export default function SessionHistory({ sessions, records, onOpen, onDelete, onBack }) {
  const [pending, setPending] = useState(null);
  const date = (value) => new Date(value).toLocaleDateString();

  return (
    <section className="space-y-5">
      <button type="button" onClick={onBack} className="text-sm underline underline-offset-4">Back to AI Tutor</button>
      <h1 className="text-3xl font-semibold">Learning history</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">This browser keeps up to 20 sessions. Topic mastery summaries are kept separately.</p>
      {pending && (
        <div className="space-y-2 rounded-xl border border-red-300 p-4">
          <p>Delete {pending === "all" ? "all saved sessions" : "this saved session"} along with the associated lesson, conversation, and check history?</p>
          <button type="button" className="mr-4 min-h-11 text-red-700 underline dark:text-red-300" onClick={() => { onDelete(pending === "all" ? null : pending); setPending(null); }}>Confirm deletion</button>
          <button type="button" className="min-h-11 underline" onClick={() => setPending(null)}>Cancel</button>
        </div>
      )}
      {sessions.length === 0 ? <p>No saved sessions yet.</p> : (
        <>
          <ul className="space-y-3">
            {[...sessions].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).map((session) => {
              const checks = records.filter((record) => record.sessionId === session.id);
              const latest = checks.at(-1);
              return (
                <li key={session.id} className="space-y-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
                  <h2 className="font-semibold">{session.title}</h2>
                  <p className="text-sm">{getSubjectEntry(session.subject).subject} · {session.topic} · {session.level}</p>
                  <p className="text-sm">Started {date(session.createdAt)} · Last opened {date(session.updatedAt)}</p>
                  <p className="text-sm">{latest ? `${checks.length} checks · Latest score: ${latest.masteryScore}%` : "No completed checks"}{latest?.misconceptions.length ? ` · Review: ${latest.misconceptions.join(", ")}` : ""}</p>
                  <div className="flex flex-wrap gap-x-4">
                    <button type="button" className="min-h-11 text-sm font-medium underline" onClick={() => onOpen({ topic: session.topic, subjectId: session.subject, session })}>Resume session</button>
                    <button type="button" className="min-h-11 text-sm underline" onClick={() => onOpen({ topic: session.topic, subjectId: session.subject, language: session.language, objective: session.objective, level: session.level })}>Start again</button>
                    <button type="button" className="min-h-11 text-sm underline" onClick={() => setPending(session.id)}>Delete session</button>
                  </div>
                </li>
              );
            })}
          </ul>
          <button type="button" className="min-h-11 text-sm underline" onClick={() => setPending("all")}>Clear learning history</button>
        </>
      )}
    </section>
  );
}
