"use client";

import { BookOpen, Shapes, Terminal, PencilLine, ListChecks, MessagesSquare, Library, ChartNoAxesColumn } from "lucide-react";
import RecursionPrediction from "./RecursionPrediction.jsx";
import TutorChatPanel from "./TutorChatPanel.jsx";
import { useState } from "react";
import { getTopicCodePresets } from "../../lib/trace/topicPresets.js";
import {
  buildDeterministicDemo,
  getTopicVisualPresets,
} from "../../lib/visualization/deterministicSteppers.js";
import { getConceptVisualisation } from "../../lib/visualization/conceptRegistry.js";
import EmptyState from "../common/EmptyState.jsx";
import StatusMessage from "../common/StatusMessage.jsx";
import dynamic from "next/dynamic";
const VisualizationRenderer = dynamic(() => import("../visualization/VisualizationRenderer.jsx"), { loading: () => <p role="status">Opening visualization…</p> });
import { ChevronLeftIcon } from "../common/Icons.jsx";
import ConceptVideoPanel from "./ConceptVideoPanel.jsx";

const TABS = [
  { id: "learn", icon: BookOpen, label: "Learn" },
  { id: "visualise", icon: Shapes, label: "Visualise" },
  { id: "trace", icon: Terminal, label: "Code Lab & Trace" },
  { id: "practice", icon: PencilLine, label: "Practice" },
  { id: "quiz", icon: ListChecks, label: "Quiz" },
  { id: "chat", icon: MessagesSquare, label: "Ask AI" },
  { id: "sources", icon: Library, label: "Sources" },
  { id: "progress", icon: ChartNoAxesColumn, label: "Progress" },
];

const REQUESTS = {
  lesson: { pending: "Finding official sources and preparing your lesson…", retry: "Retry lesson" },
  sources: { pending: "Searching references…", retry: "Retry source search" },
  feedback: { pending: "Reviewing your explanation…", retry: "Retry feedback" },
  "quiz-gen": { pending: "Preparing your quiz…", retry: "Retry quiz generation" },
  "quiz-score": { pending: "Checking your quiz answers…", retry: "Retry quiz submission" },
  chat: { pending: "Preparing an answer to your question…", retry: "Retry question" },
  trace: { pending: "Preparing the code trace…", retry: "Retry trace" },
  visualize: { pending: "Generating dynamic visual explanation…", retry: "Retry visualization" },
};

const CONFIGURATION_ERRORS = new Set([
  "AI_NOT_CONFIGURED", "AI_MODEL_NOT_CONFIGURED", "invalid-provider", "AI_AUTH_FAILED",
]);

const LEVELS = ["beginner", "intermediate", "advanced"];

const ADAPT_ACTIONS = [
  { mode: "beginner", label: "Explain more simply" },
  { mode: "conceptual", label: "Give another example" },
  { mode: "visual", label: "Show visually" },
  { mode: "code", label: "Explain line by line" },
  { mode: "revision", label: "Revise this topic" },
];

const LESSON_STAGES = {
  request: "Sending your topic…", context: "Understanding your topic…",
  resources: "Finding educational resources…", relevance: "Checking source relevance…",
  lesson: "Preparing your lesson…", opening: "Opening your lesson…",
};

export default function LearningWorkspace({
  subject,
  topic,
  language,
  objective,
  lessonStage,
  onViewHistory,
  onEndSession,
  onNewSession,
  onSaveSession,
  learnerLevel,
  onChangeLevel,
  lesson,
  lessonMeta,
  sources = [],
  activeSession,
  modelTopic,
  loading,
  action,
  error,
  retryCountdowns,
  notice,
  onBackToSubject,
  onGenerateLesson,
  onSearchSources,
  onToggleBookmark,
  answer,
  onAnswerChange,
  onSubmitExplanation,
  feedback,
  quiz,
  quizAnswers,
  onQuizAnswerChange,
  onGenerateQuiz,
  onSubmitQuiz,
  quizResult,
  chatHistory,
  chatInput,
  onChatInputChange,
  onSubmitChat,
  traceCode,
  onTraceCodeChange,
  onRunTrace,
  traceVisualization,
  dynamicVisualization,
  onGenerateDynamicVisualization,
  onAskAboutVisualization,
}) {
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);
  const [activeTab, setActiveTab] = useState("learn");
  const [sectionIndex, setSectionIndex] = useState(0);
  const [selectedAlgoPreset, setSelectedAlgoPreset] = useState(null);

  const retryCountdown = retryCountdowns[error?.request] || 0;
  const needsConfiguration = CONFIGURATION_ERRORS.has(error?.code);
  const conceptViz = activeTab === "visualise" ? getConceptVisualisation(topic) : null;
  const visualPresets = getTopicVisualPresets(topic);
  const activeAlgoPreset =
    selectedAlgoPreset && visualPresets.presets.some((p) => p.id === selectedAlgoPreset)
      ? selectedAlgoPreset
      : null;
  const deterministicViz = activeTab === "visualise" && activeAlgoPreset ? buildDeterministicDemo(activeAlgoPreset) : null;
  const codePresets = getTopicCodePresets(topic);

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Workspace Header */}
      <header className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToSubject}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            {subject.subject}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onViewHistory} disabled={loading} className="min-h-10 px-2 text-sm underline underline-offset-4">Learning history</button>
            <details className="relative"><summary className="study-secondary">Session options</summary>
              <div className="absolute right-0 z-10 grid w-44 gap-1 rounded-lg border bg-white p-2 dark:bg-zinc-950">
                <button type="button" disabled={loading} onClick={onSaveSession}>Save session</button>
                <button type="button" disabled={loading} onClick={onNewSession}>Start new session</button>
                <button type="button" disabled={loading} onClick={onEndSession}>End session</button>
              </div></details>
            {modelTopic ? (
              <span className="rounded-full border border-zinc-200 px-2.5 py-1 text-xs font-medium dark:border-zinc-800">
                {modelTopic.masteryState}
              </span>
            ) : null}
            {activeSession ? (
              <button
                type="button"
                onClick={() => onToggleBookmark(activeSession.id)}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                {activeSession.bookmarked ? "Bookmarked" : "Bookmark"}
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">{topic}</h1>
            {objective && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{objective}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="tutor-level" className="text-sm font-medium">Difficulty</label>
            <select
              id="tutor-level"
              disabled={loading}
              value={learnerLevel}
              onChange={(e) => onChangeLevel(e.target.value)}
              aria-label="Difficulty level"
              className="min-h-9 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
            >
              {LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv[0].toUpperCase() + lv.slice(1)}
                </option>
              ))}
            </select>
            {lesson && activeTab === "learn" && (
              <button
                type="button"
                disabled={loading || Boolean(retryCountdowns.lesson)}
                onClick={() => onGenerateLesson()}
                className="min-h-9 rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                {loading && action === "lesson" ? "Generating lesson…" : "Regenerate lesson"}
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="workspace-tools">
        <button type="button" aria-controls="workspace-navigation" aria-expanded={outlineOpen} onClick={() => setOutlineOpen(!outlineOpen)}>{outlineOpen ? "Hide" : "Show"} navigation</button>
        {activeTab !== "chat" && <button type="button" className="companion-toggle" aria-expanded={chatOpen} aria-controls="tutor-chat-panel" onClick={() => setChatOpen(!chatOpen)}>{chatOpen ? "Hide" : "Show"} tutor panel</button>}
      </div>
      <div className="learning-desk" data-outline={outlineOpen} data-chat={chatOpen && activeTab !== "chat"}>
        <nav
          id="workspace-navigation" hidden={!outlineOpen}
          aria-label="Learning workspace modes"
          className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-white p-2 sm:grid-cols-4 lg:sticky lg:top-20 lg:grid-cols-1 dark:border-zinc-800 dark:bg-zinc-950"
        >
          {lesson?.sections?.length > 0 && <label className="desk-outline">Lesson outline
            <select value={Math.min(sectionIndex,lesson.sections.length-1)} onChange={e => {setSectionIndex(Number(e.target.value));setActiveTab("learn");}}>
              {lesson.sections.map((part,i) => <option key={i} value={i}>{i+1}. {part.title}</option>)}</select>
          </label>}
          {TABS.filter(({ id }) => id !== "trace" || language === "javascript").map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`min-h-11 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
                }`}
              >
                <tab.icon size={16} aria-hidden="true"/> {tab.label}
              </button>
            );
          })}
        </nav>
      <div className={`min-w-0 space-y-4 sm:space-y-6 ${activeTab === "chat" && !loading && !error && !notice ? "hidden" : ""}`}>
        <div role="status" aria-atomic="true">
          {loading && (
            <div className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-100">
              <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
              {action === "lesson" ? LESSON_STAGES[lessonStage] || REQUESTS.lesson.pending : REQUESTS[action]?.pending}
            </div>
          )}
        </div>
        {error && (
          <section className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-950 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
            <div role="alert">
              <p className="font-semibold">{error.automatic ? "Waiting to retry" : needsConfiguration ? "AI Tutor is unavailable" : "Couldn’t complete this request"}</p>
              <p className="mt-1">{needsConfiguration
                ? "The tutor is temporarily unavailable. You can still explore visualizations and read the references."
                : error.message}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {error.automatic ? <>
                <span role="timer" className="self-center">Retrying automatically in {retryCountdown}s</span>
                <button type="button" onClick={error.cancel} className="min-h-11 rounded-lg border border-current px-3">Cancel automatic retry</button>
              </> : <button type="button" disabled={loading || retryCountdown > 0} onClick={error.retry}
                className="min-h-11 rounded-lg border border-current px-3 font-medium disabled:opacity-50">
                {retryCountdown > 0 ? `Retry in ${retryCountdown}s` : REQUESTS[error.request]?.retry}
              </button>}
              {error.request !== "sources" && (
                <button type="button" onClick={() => setActiveTab("sources")} className="min-h-11 rounded-lg px-3 font-medium underline underline-offset-4">
                  Browse sources
                </button>
              )}
              <button type="button" onClick={() => setActiveTab("visualise")} className="min-h-11 rounded-lg px-3 font-medium underline underline-offset-4">
                Open visualisations
              </button>
            </div>
          </section>
        )}
        {notice ? <StatusMessage variant="info">{notice}</StatusMessage> : null}

      {/* TAB 1: LEARN */}
      {activeTab === "learn" ? (
        lesson ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Adapt explanation:
              </span>
              {ADAPT_ACTIONS.map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  disabled={loading || Boolean(retryCountdowns.lesson)}
                  onClick={() => onGenerateLesson(item.mode)}
                  className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <article className="lesson-reader mx-auto max-w-4xl space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950 sm:p-8">
              <div className="border-b border-zinc-200 pb-4 dark:border-zinc-800">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Source-Grounded Lesson · {learnerLevel}
                  {lessonMeta?.mode ? ` · ${lessonMeta.mode}` : ""}
                </p>
                <h2 className="mt-1 text-2xl font-semibold">{lesson.title}</h2>
              </div>

              {lessonMeta?.prerequisiteBridge?.length ? (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                  <span className="font-semibold">Prerequisite bridge:</span>{" "}
                  {lessonMeta.prerequisiteBridge.join(", ")}
                </div>
              ) : null}

              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Learning Objectives</h3>
                <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                  {lesson.objectives.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Concept Explanation</h3>
                <p className="text-sm leading-7 text-zinc-800 dark:text-zinc-200">
                  {lesson.explanation}
                </p>
                <ConceptVideoPanel
                  subject={subject.subject}
                  lessonTitle={lesson.title}
                  conceptTitle={lesson.title}
                  conceptExplanation={lesson.explanation}
                  learnerLevel={learnerLevel}
                  example={lesson.analogy}
                  onAskAboutConcept={(conceptName) => {
                    onChatInputChange(`Explain "${conceptName}" in more detail.`);
                    setActiveTab("chat");
                  }}
                />
              </section>

              <section className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-sm font-semibold">Real-World Analogy</h3>
                <p className="mt-1 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                  {lesson.analogy}
                </p>
              </section>

              {lesson.sections?.length ? (
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold">Code Examples & Line Walkthrough</h3>
                  <label className="block text-sm">Current concept
                    <select className="mt-1 block w-full rounded-lg border p-2 dark:bg-zinc-950" value={Math.min(sectionIndex,lesson.sections.length-1)} onChange={e => setSectionIndex(Number(e.target.value))}>
                      {lesson.sections.map((s,i) => <option key={i} value={i}>{i+1}. {s.title}</option>)}
                    </select></label>
                  {lesson.sections.slice(Math.min(sectionIndex,lesson.sections.length-1), Math.min(sectionIndex,lesson.sections.length-1)+1).map((section) => (
                    <div
                      key={section.title}
                      className="space-y-2.5 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
                    >
                      <h4 className="text-sm font-semibold">{section.title}</h4>
                      <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                        {section.explanation}
                      </p>
                      {activeSession?.references?.[section.sourceIndex] && <a className="text-sm underline" href={activeSession.references[section.sourceIndex].url} target="_blank" rel="noreferrer">{activeSession.references[section.sourceIndex].title}</a>}
                      {section.codeExample ? (
                        <pre className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900">
                          <code>{section.codeExample}</code>
                        </pre>
                      ) : null}
                      {section.lineExplanations?.length ? (
                        <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                          {section.lineExplanations.map((le) => (
                            <li key={`${section.title}-L${le.line}`}>
                              <span className="font-mono font-semibold">Line {le.line}:</span>{" "}
                              {le.explanation}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <ConceptVideoPanel
                        subject={subject.subject}
                        lessonTitle={lesson.title}
                        conceptTitle={section.title}
                        conceptExplanation={section.explanation}
                        learnerLevel={learnerLevel}
                        onAskAboutConcept={(conceptName) => {
                          onChatInputChange(`Explain "${conceptName}" in more detail.`);
                          setActiveTab("chat");
                        }}
                      />
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2"><button className="study-secondary" disabled={sectionIndex <= 0} onClick={() => setSectionIndex(Math.min(sectionIndex,lesson.sections.length-1)-1)}>Previous concept</button>
                    <button className="study-secondary" disabled={sectionIndex >= lesson.sections.length-1} onClick={() => setSectionIndex(sectionIndex+1)}>Next concept</button></div>
                </section>
              ) : null}

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Worked Examples</h3>
                {lesson.examples.map((ex) => (
                  <div
                    key={ex.scenario}
                    className="rounded-xl border border-zinc-200 p-4 text-sm dark:border-zinc-800"
                  >
                    <p className="font-medium">{ex.scenario}</p>
                    <p className="mt-1 leading-6 text-zinc-600 dark:text-zinc-400">
                      {ex.walkthrough}
                    </p>
                    <ConceptVideoPanel
                      subject={subject.subject}
                      lessonTitle={lesson.title}
                      conceptTitle={ex.scenario}
                      conceptExplanation={ex.walkthrough}
                      learnerLevel={learnerLevel}
                      example={ex.scenario}
                      onAskAboutConcept={(conceptName) => {
                        onChatInputChange(`Explain "${conceptName}" in more detail.`);
                        setActiveTab("chat");
                      }}
                    />
                  </div>
                ))}
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Common Mistakes to Avoid</h3>
                <ul className="space-y-2 text-sm">
                  {lesson.commonMistakes.map((item) => (
                    <li
                      key={item.misconception}
                      className="rounded-lg border border-zinc-200 p-3.5 dark:border-zinc-800"
                    >
                      <p className="font-medium">{item.misconception}</p>
                      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                        {item.correction}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              <div className="flex flex-wrap gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                <button
                  type="button"
                  disabled={loading || Boolean(retryCountdowns.visualize)}
                  onClick={() => {
                    setActiveTab("visualise");
                    onGenerateDynamicVisualization?.(lesson?.title || topic);
                  }}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  Visualize this concept
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("visualise")}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  Open Visualisation
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("practice")}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  Continue to Practice
                </button>
              </div>
            </article>
          </div>
        ) : action === "lesson" || error?.request === "lesson" ? null : (
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-8 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="text-lg font-semibold">Ready to learn {topic}?</h2>
            <p className="mt-2 max-w-lg text-sm text-zinc-600 dark:text-zinc-400">
              {subject.liveRetrieval ? "Generate a lesson grounded in official documentation, with examples and a question to check your understanding." : "Tutor lessons are not yet available for this subject. You can explore the visualisations and references."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {subject.liveRetrieval && <button
                type="button"
                disabled={loading || Boolean(retryCountdowns.lesson)}
                onClick={() => onGenerateLesson()}
                className="min-h-10 rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {loading && action === "lesson" ? "Generating lesson..." : "Generate Lesson"}
              </button>}
              <button
                type="button"
                onClick={() => setActiveTab("visualise")}
                className="min-h-10 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700"
              >
                Explore visualisations
              </button>
            </div>
          </div>
        )
      ) : null}

      {/* TAB 2: VISUALISE */}
      {activeTab === "visualise" ? (
        <div className="space-y-6">
          {(/recurs|factorial/i.test(topic)) && <RecursionPrediction key={topic} />}
          <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">AI Dynamic Visual Explanation</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Generated on demand for &ldquo;{topic}&rdquo; — the AI chooses the clearest visual model, layout, and step transitions automatically.
                </p>
              </div>
              <button
                type="button"
                disabled={loading || Boolean(retryCountdowns.visualize)}
                onClick={() => onGenerateDynamicVisualization?.(lesson?.title || topic)}
                className="min-h-10 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {loading && action === "visualize"
                  ? "Generating visual..."
                  : dynamicVisualization
                    ? "Regenerate visual"
                    : "Visualize this concept"}
              </button>
            </div>

            {dynamicVisualization && activeSession?.sceneReferences?.length > 0 && <ul aria-label="Visual references" className="text-sm">{activeSession.sceneReferences.map(ref => <li key={ref.url}><a className="underline" href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a></li>)}</ul>}
            {dynamicVisualization ? (
              <VisualizationRenderer
                key={`dynamic-${dynamicVisualization.title}`}
                visualization={dynamicVisualization}
                traceKind="ai-dynamic-illustration"
                onAskAboutVisualization={(q, ctx) => {
                  setActiveTab("chat");
                  onAskAboutVisualization?.(q, ctx);
                }}
              />
            ) : (
              <EmptyState
                title={`No dynamic visual generated yet for ${topic}`}
                description='Click "Visualize this concept" to have the AI Tutor design an interactive step-by-step visual explanation tailored to this topic.'
              />
            )}
          </section>

          {lesson?.visualization ? (
            <VisualizationRenderer
              visualization={lesson.visualization}
              traceKind="illustrative-not-executed"
            />
          ) : null}

          <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">
                  {activeAlgoPreset ? "Deterministic Algorithm Visualiser" : conceptViz.title}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  State transitions are computed deterministically with synchronized code and memory diffs.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAlgoPreset(null)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    activeAlgoPreset === null
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "border border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  Topic Concept
                </button>
                {visualPresets.presets.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedAlgoPreset(opt.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      activeAlgoPreset === opt.id
                        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                        : "border border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            {activeAlgoPreset ? (
              <VisualizationRenderer
                key={`${topic}-${activeAlgoPreset}`}
                visualization={deterministicViz}
                traceKind="controlled-interpreter"
              />
            ) : conceptViz.supported ? (
              <VisualizationRenderer
                key={`${topic}-concept-${conceptViz.conceptId}`}
                visualization={conceptViz.visualization}
                traceKind={conceptViz.traceKind}
              />
            ) : (
              <StatusMessage
                variant="info"
                title={`Visualization not yet available for ${conceptViz.title}`}
                message={conceptViz.reason}
              />
            )}
          </section>
        </div>
      ) : null}

      {/* TAB 3: CODE LAB & TRACE */}
      {activeTab === "trace" ? (
        <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Code lab</h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Runs a bounded JavaScript subset (variables, loops, arrays, objects, functions, console.log)
                without arbitrary server code execution.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {codePresets.presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onTraceCodeChange(preset.code)}
                  className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={traceCode}
            onChange={(e) => onTraceCodeChange(e.target.value)}
            rows={7}
            aria-label="JavaScript code editor"
            className="w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3.5 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900"
          />

          <div className="flex gap-2">
            <button
              type="button"
              disabled={loading || Boolean(retryCountdowns.trace)}
              onClick={onRunTrace}
              className="min-h-10 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {loading && action === "trace" ? "Tracing..." : "Run & Step Trace"}
            </button>
          </div>

          {traceVisualization ? (
            <VisualizationRenderer
              visualization={traceVisualization}
              traceKind="controlled-interpreter"
            />
          ) : null}
        </div>
      ) : null}

      {/* TAB 4: PRACTICE */}
      {activeTab === "practice" ? (
        lesson ? (
          <div className="space-y-6">
            <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
              <h2 className="text-base font-semibold">Guided Exercises</h2>
              <ul className="space-y-3 text-sm">
                {lesson.exercises.map((ex) => (
                  <li
                    key={ex.prompt}
                    className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
                  >
                    <p>{ex.prompt}</p>
                    <details className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
                      <summary className="cursor-pointer">Show hint</summary>
                      <p className="mt-1">{ex.hint}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </section>

            <form
              onSubmit={onSubmitExplanation}
              className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <h2 className="text-base font-semibold">Check your understanding</h2>
              <p className="text-sm leading-6">{lesson.checkQuestion}</p>
              <textarea
                value={answer}
                onChange={(e) => onAnswerChange(e.target.value)}
                rows={4}
                placeholder="Explain your reasoning in your own words..."
                className="w-full rounded-lg border border-zinc-300 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                required
                minLength={3}
              />
              <button
                type="submit"
                disabled={loading || Boolean(feedback) || Boolean(retryCountdowns.feedback) || answer.trim().length < 3}
                className="min-h-10 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {loading && action === "feedback" ? "Evaluating..." : "Submit Explanation"}
              </button>
            </form>

            {feedback ? (
              <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="text-base font-semibold">Teacher Feedback</h2>
                  <span className="text-xs font-medium">
                    Understanding: {feedback.understanding || feedback.masteryStatus} ·{" "}
                    {feedback.masteryScore}%
                  </span>
                </div>
                <p className="text-sm leading-6">{feedback.feedback}</p>
                <button className="study-secondary" onClick={() => setActiveTab("quiz")}>Continue to quiz</button>
                {feedback.misconceptions?.length > 0 && (
                  <ul aria-label="Misconceptions to review" className="list-disc space-y-1 pl-5 text-sm">
                    {feedback.misconceptions.map((item, index) => <li key={index}>{item}</li>)}
                  </ul>
                )}
                {feedback.masteryStatus !== "demonstrated" ? (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                    <p className="font-semibold">Alternative explanation</p>
                    <p className="mt-1">{feedback.alternativeExplanation}</p>
                    <button type="button" disabled={loading || Boolean(retryCountdowns.lesson)} onClick={() => {
                      setActiveTab("learn");
                      onGenerateLesson("revision");
                    }} className="mt-2 min-h-10 font-medium underline">Review this topic with a new explanation</button>
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>
        ) : (
          <EmptyState
            title="Generate a lesson first"
            description="Open the Learn tab and generate a lesson to unlock topic-aligned exercises and conceptual checks."
          />
        )
      ) : null}

      {/* TAB 5: QUIZ */}
      {activeTab === "quiz" ? (
        lesson ? (
          <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">Dynamic Lesson Quiz</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Generated from your current lesson; answers are validated on the server.
                </p>
              </div>
              <button
                type="button"
                disabled={loading || Boolean(retryCountdowns["quiz-gen"])}
                onClick={onGenerateQuiz}
                className="min-h-9 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {loading && action === "quiz-gen"
                  ? "Generating quiz..."
                  : quiz
                    ? "Regenerate Quiz"
                    : "Generate Quiz"}
              </button>
            </div>

            {quiz?.questions?.length ? (
              <form onSubmit={onSubmitQuiz} className="space-y-4">
                {quiz.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="space-y-2 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
                  >
                    <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Question {idx + 1} · {q.type} · {q.concept}
                    </p>
                    <p className="text-sm font-medium">{q.prompt}</p>
                    {q.codeSnippet ? (
                      <pre className="overflow-x-auto rounded border border-zinc-200 bg-zinc-50 p-2.5 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900">
                        <code>{q.codeSnippet}</code>
                      </pre>
                    ) : null}
                    {q.options?.length ? (
                      <div className="space-y-1.5 pt-1">
                        {q.options.map((opt) => (
                          <label key={opt} className="flex items-center gap-2 text-sm">
                            <input
                              type="radio"
                              name={`quiz-${q.id}`}
                              value={opt}
                              checked={quizAnswers[q.id] === opt}
                              onChange={() => onQuizAnswerChange(q.id, opt)}
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <textarea
                        rows={2}
                        value={quizAnswers[q.id] || ""}
                        onChange={(e) => onQuizAnswerChange(q.id, e.target.value)}
                        placeholder="Type your answer..."
                        className="w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    )}
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Hint: {q.hint}</p>
                  </div>
                ))}
                <button
                  type="submit"
                  disabled={loading || Boolean(quizResult) || Boolean(retryCountdowns["quiz-score"])}
                  className="min-h-10 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
                >
                  {loading && action === "quiz-score" ? "Evaluating..." : "Submit Quiz"}
                </button>
              </form>
            ) : null}

            {quizResult ? (
              <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-sm font-semibold">
                  Score: {quizResult.correct}/{quizResult.total} ({quizResult.scorePercent}%) ·
                  Understanding: {quizResult.understanding}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Recommended action: {quizResult.recommendedAction} · Next level:{" "}
                  {quizResult.nextLevel}
                </p>
                <button className="study-secondary" onClick={() => setActiveTab("progress")}>Review this session</button>
                <ul className="space-y-2 text-xs">
                  {quizResult.results.map((r) => (
                    <li
                      key={r.questionId}
                      className="rounded border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950"
                    >
                      <p className="font-semibold">
                        {r.concept}: {r.correct ? "Correct" : "Needs review"}
                      </p>
                      <p className="mt-1">{r.feedback}</p>
                      <p className="mt-1 text-zinc-500 dark:text-zinc-400">
                        Explanation: {r.explanation}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        ) : (
          <EmptyState
            title="Generate a lesson first"
            description="Open the Learn tab and generate a lesson to unlock a dynamically generated quiz."
          />
        )
      ) : null}

      {/* TAB 7: SOURCES */}
      {activeTab === "sources" ? (
        <div className="space-y-5">
          <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Lesson references</h2>
              <button
                type="button"
                disabled={loading || Boolean(retryCountdowns.sources)}
                onClick={onSearchSources}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                {loading && action === "sources" ? "Searching sources…" : "Refresh sources"}
              </button>
            </div>
            {sources.length > 0 ? (
              <ul className="space-y-3">
                {sources.map((src) => (
                  <li
                    key={src.contentHash}
                    className="space-y-1 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
                  >
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-semibold underline underline-offset-4"
                    >
                      {src.title}
                    </a>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {src.attribution} · {src.license} · {src.freshness}
                    </p>
                    <p className="text-xs leading-6 text-zinc-700 dark:text-zinc-300">
                      {src.excerpt}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No live sources retrieved yet"
                description="Refresh sources or generate a lesson to load attributed documentation."
              />
            )}
          </section>

          {subject.sources.length > 0 ? (
            <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
              <h2 className="text-base font-semibold">Suggested Subject References</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {subject.sources.map((src) => (
                  <li
                    key={src.sourceId}
                    className="rounded-lg border border-zinc-200 p-3.5 text-xs dark:border-zinc-800"
                  >
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline underline-offset-4"
                    >
                      {src.title}
                    </a>
                    <p className="mt-1 text-zinc-500 dark:text-zinc-400">
                      {src.publisher} · {src.license}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* TAB 8: PROGRESS */}
      {activeTab === "progress" ? (
        <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-base font-semibold">Session review</h2>
          {activeSession?.activity?.length > 0 && <ol className="space-y-2">{activeSession.activity.map((item,i) =>
            <li key={i} className="rounded-lg border p-3"><strong>{item.kind}</strong><p className="whitespace-pre-line text-sm">{item.note}</p></li>)}</ol>}
          <h3 className="font-semibold">Topic learning evidence</h3>
          {modelTopic ? (
            <div className="space-y-4 text-sm">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-zinc-200 p-3.5 dark:border-zinc-800">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Mastery State</p>
                  <p className="mt-1 font-semibold">{modelTopic.masteryState}</p>
                </div>
                <div className="rounded-lg border border-zinc-200 p-3.5 dark:border-zinc-800">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Evaluated Attempts</p>
                  <p className="mt-1 font-semibold">{modelTopic.attempts}</p>
                </div>
                <div className="rounded-lg border border-zinc-200 p-3.5 dark:border-zinc-800">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Revisions</p>
                  <p className="mt-1 font-semibold">{modelTopic.revisionCount}</p>
                </div>
              </div>
              {modelTopic.repeatedMisconceptions?.length ? (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                  <p className="font-semibold">Repeated misconceptions to review:</p>
                  <ul className="mt-1 list-disc pl-4">
                    {modelTopic.repeatedMisconceptions.map((m) => (
                      <li key={m.key}>
                        {m.label} ({m.occurrences}x)
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : (
            <EmptyState
              title="No learning evidence recorded for this topic yet"
              description="Complete a quiz or conceptual check in the Practice or Quiz tabs to record mastery evidence."
            />
          )}
        </section>
      ) : null}
      </div>
      <div className={activeTab === "chat" ? "chat-selected" : "chat-companion"}>
        {activeTab === "chat" && lesson && <button className="study-secondary mb-3" onClick={() => setActiveTab("practice")}>Continue to practice</button>}
        <TutorChatPanel {...{ topic, chatHistory, chatInput, onChatInputChange, onSubmitChat, loading, action, retryCountdowns }} />
      </div>
      </div>
    </div>
  );
}
