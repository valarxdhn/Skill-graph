"use client";

import StudentAvatar from "../../components/common/StudentAvatar.jsx";
import Link from "next/link";
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProgressBar from "../../components/common/ProgressBar.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import { getSubjectEntry } from "../../lib/knowledge/subjectCatalog.js";
import useApp from "../../hooks/useApp.js";
import { buildDashboardViewModel } from "../../lib/dashboardViewModel.js";

export default function DashboardPage() {
  const { profile, studentSkills, progress, hydrated } = useApp();

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading dashboard..." />
      </main>
    );
  }

  const vm = buildDashboardViewModel({ profile, studentSkills, progress });
  const sessions = progress.learningSessions || [];
  const dates = [...sessions.map(s => s.createdAt), ...progress.assessments.map(a => a.takenAt || a.at), ...progress.learningHistory.map(h => h.at)];
  const days = Array.from({length: 7}, (_,i) => {
    const day = new Date();
    day.setDate(day.getDate() - 6 + i);
    return { label: day.toLocaleDateString(undefined,{weekday:"short"}), count: dates.filter(d => new Date(d).toDateString() === day.toDateString()).length };
  });
  const latestAttempts = new Map(progress.assessments.map(a => [a.skillId, a]));
  const needsPractice = [...latestAttempts.values()].filter(a => a.percent < 70);
  const subjects = Object.entries(sessions.reduce((counts,s) => ({...counts,[s.subject]:(counts[s.subject] || 0)+1}), {}));
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <PageHeader actions={<Link href="/profile" className="inline-flex w-fit items-center gap-2"><StudentAvatar id={profile.avatarId}/>{profile.name || "Student profile"}</Link>} title="Your learning dashboard" description="See what you have studied and where to focus next." />
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Saved sessions" value={sessions.length}/>
        <StatCard label="Topics studied" value={new Set([...sessions.filter(s => s.lesson), ...progress.learningHistory].map(s => s.topic.toLowerCase())).size}/>
        <StatCard label="Completed assessments" value={vm.assessmentsCount}/>
        <StatCard label="Demonstrated skills" value={vm.verifiedSkillsCount}/>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="study-panel"><h2>This week</h2><p className="text-sm">Sessions started, assessments and learning checks</p>
          <ol className="weekly-activity" aria-label="Study activity for the last seven days">{days.map(d => <li key={d.label}><span className="block">{d.count}</span><span className="activity-track"><span style={{height: (100*d.count / Math.max(1,...days.map(day => day.count)))+"%"}}/></span>{d.label}</li>)}</ol>
        </div>
        <div className="study-panel"><h2>Subjects studied</h2>{subjects.length ? <ul className="subject-activity">{subjects.map(([id,count]) => <li key={id}><Link href={{pathname:"/learn",query:{subject:id}}}>{getSubjectEntry(id).subject}</Link><span>{count} saved {count === 1 ? "session" : "sessions"}</span></li>)}</ul> : <p>Your first session will appear here. <Link className="underline" href="/learn?start=1">Start learning</Link></p>}
        </div>
      </section>
      {sessions.length > 0 && <section className="study-panel"><h2>Recent study sessions</h2><ul className="subject-activity">{[...sessions].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0,3).map(session => <li key={session.id}><Link href={"/learn?resume="+encodeURIComponent(session.id)}>{session.title}</Link><span>{new Date(session.updatedAt).toLocaleDateString()}</span></li>)}</ul></section>}
      {needsPractice.length > 0 && <section className="study-panel"><h2>Areas to improve</h2><ul className="space-y-2">{needsPractice.map(a => <li key={a.skillId}><Link className="underline" href={"/learn?start=1&topic="+encodeURIComponent(a.skillId)}>{a.skillId}</Link> · Latest assessment {a.percent}%{a.misconceptions[0] && " · " + a.misconceptions[0]}</li>)}</ul></section>}
      <section className="study-panel"><h2>Milestones</h2>{sessions.some(s => s.lesson) && <p>Generated your first lesson</p>}{vm.verifiedSkillsCount > 0 && <p>Demonstrated a skill by assessment</p>}{progress.improvements.some(i => i.after > i.before) && <p>Improved an assessment score</p>}{!sessions.some(s => s.lesson) && !vm.verifiedSkillsCount && !progress.improvements.some(i => i.after > i.before) && <p>Generate a lesson or pass an assessment to record your first milestone.</p>}</section>
      <section>
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Recommended Next Steps</h2>
            <Link href="/roadmap" className="text-xs font-medium underline underline-offset-4">
              View roadmap
            </Link>
          </div>
          {vm.recommendations.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {vm.recommendations.slice(0, 4).map((rec, idx) => (
                <li
                  key={`${rec.topic}-${rec.type}-${idx}`}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold">{rec.topic}</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{rec.reason}</p>
                  </div>
                  <Link
                    href={
                      rec.type === "career-gap"
                        ? `/skills`
                        : `/learn?topic=${encodeURIComponent(rec.topic)}`
                    }
                    className="shrink-0 rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                  >
                    {rec.type === "career-gap" ? "Review skill" : "Practice"}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No recommendations yet"
                description="Choose a target career or complete a learning check to receive personalized next steps."
                actionLabel="Choose a career"
                actionHref="/careers"
              />
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Assessment & Learning Activity</h2>
            <Link href="/analytics" className="text-xs font-medium underline underline-offset-4">
              Full analytics
            </Link>
          </div>
          {vm.activitySeries.length > 0 ? (
            <div className="mt-4 space-y-3">
              <div className="flex h-36 items-end gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                {vm.activitySeries.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                  >
                    <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                      {item.score}%
                    </span>
                    <div
                      style={{ height: `${Math.max(10, item.score)}%` }}
                      className="w-full max-w-8 rounded-t bg-zinc-900 dark:bg-zinc-100"
                      title={`${item.kind}: ${item.label} (${item.score}%)`}
                    />
                    <span className="w-full truncate text-center text-[10px] text-zinc-600 dark:text-zinc-400">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Shows up to 8 recent assessment and AI Tutor check scores from your local history.
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="Not enough activity yet"
                description="Complete a skill assessment or AI Tutor check to populate your activity chart."
                actionLabel="Browse skills"
                actionHref="/skills"
              />
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Roadmap Preview</h2>
            <Link href="/roadmap" className="text-xs font-medium underline underline-offset-4">
              Open roadmap
            </Link>
          </div>
          {vm.analysis && vm.career ? (
            <div className="mt-4 space-y-4">
              <ProgressBar label={`${vm.career.name} coverage verified`} value={vm.readiness} />
              {vm.prioritySkills.length > 0 ? (
                <ol className="space-y-2 text-sm">
                  {vm.prioritySkills.slice(0, 4).map((skill, idx) => (
                    <li
                      key={skill.skillId}
                      className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 px-3 py-2 dark:border-zinc-800"
                    >
                      <div className="min-w-0">
                        <span className="block truncate font-medium">
                          {idx + 1}. {skill.displayName}
                        </span>
                        <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                          {skill.status} · {skill.category}
                        </span>
                      </div>
                      <Link
                        href={
                          skill.quizzable
                            ? `/assessment/${skill.skillId}`
                            : `/learn?topic=${encodeURIComponent(skill.displayName)}`
                        }
                        className="shrink-0 text-xs underline underline-offset-4"
                      >
                        {skill.quizzable ? "Assess" : "Learn"}
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  All required skills for {vm.career.name} are currently demonstrated.
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No target career selected"
                description="Select a career to preview prerequisite-ordered priorities."
                actionLabel="Explore careers"
                actionHref="/careers"
              />
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Skill Category Verification</h2>
            <Link href="/skills" className="text-xs font-medium underline underline-offset-4">
              Manage skills
            </Link>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Progress bars reflect assessment-verified skills only, not self-reported claims.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {vm.skillByCategory.map((cat) => (
              <div
                key={cat.key}
                className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
              >
                <ProgressBar label={cat.label} value={cat.percent} />
                <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {cat.verified} verified · {cat.claimed} self-reported · {cat.total} total
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 lg:col-span-5">
          <h2 className="text-base font-semibold">Recent Activity</h2>
          {vm.recentEvents.length > 0 ? (
            <ul className="mt-4 space-y-2.5 text-sm">
              {vm.recentEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
                >
                  <p className="font-medium">{ev.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">{ev.detail}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No activity recorded"
                description="Your assessments, tutor checks, and skill updates will appear here."
              />
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
