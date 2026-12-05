"use client";

import { useMemo, useState } from "react";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatusMessage from "../../components/common/StatusMessage.jsx";
import VisualizationRenderer from "../../components/learn/VisualizationRenderer.jsx";
import useApp from "../../hooks/useApp.js";
import skills from "../../data/skills.json" with { type: "json" };
import {
  generateTeachingLesson,
  runControlledTrace,
  searchLearningSources,
  submitTeachingAnswer,
} from "../../services/api.js";

const LEVELS = ["beginner", "intermediate", "advanced"];

function SourceList({ sources }) {
  if (!sources.length) return null;
  return (
    <section className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="font-semibold">Retrieved official sources</h2>
      <ul className="space-y-3">
        {sources.map((source) => (
          <li key={source.contentHash} className="space-y-1 border-t border-zinc-200 pt-3 first:border-0 first:pt-0 dark:border-zinc-800">
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="font-medium underline underline-offset-4"
            >
              {source.title}
            </a>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {source.attribution} · {source.license} · Reliability: official ({source.reliabilityScore})
              · Relevance: {Math.round(source.relevanceScore * 100)}%
              · Retrieved {new Date(source.retrievedAt).toLocaleString()}
              · {source.freshness} · SHA-256 {source.contentHash.slice(0, 12)}…
            </p>
            <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">{source.excerpt.slice(0, 500)}{source.excerpt.length > 500 ? "…" : ""}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function LearnPage() {
  const { studentSkills, progress, hydrated, recordLearningAssessment } = useApp();
  const [topic, setTopic] = useState("");
  const [learnerLevel, setLearnerLevel] = useState("beginner");
  const [lesson, setLesson] = useState(null);
  const [sources, setSources] = useState([]);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [action, setAction] = useState("");
  const [traceCode, setTraceCode] = useState(
    "let nums = [2, 4, 6];\nlet sum = 0;\nfor (let i = 0; i < nums.length; i++) {\n  sum += nums[i];\n}\nconsole.log(sum);"
  );
  const [traceVisualization, setTraceVisualization] = useState(null);

  const history = useMemo(
    () =>
      progress.learningHistory
        .filter((record) => record.topic.toLocaleLowerCase() === topic.trim().toLocaleLowerCase())
        .slice(-5),
    [progress.learningHistory, topic]
  );

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading learning context..." />
      </main>
    );
  }

  async function searchSources(event) {
    event.preventDefault();
    setAction("sources");
    setLoading(true);
    setError(null);
    try {
      const result = await searchLearningSources(topic.trim());
      setSources(result.sources);
      setNotice(
        result.cache === "stale"
          ? "Showing a stale cached source because live documentation is temporarily unavailable."
          : `Official sources retrieved (${result.cache === "hit" ? "cache hit" : "fresh retrieval"}).`
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setAction("");
    }
  }

  async function prepareLesson(event) {
    event?.preventDefault?.();
    setAction("lesson");
    setLoading(true);
    setError(null);
    setFeedback(null);
    setAnswer("");
    try {
      const knownConcepts = studentSkills
        .filter((studentSkill) => studentSkill.status === "verified")
        .slice(0, 12)
        .map((studentSkill) => skills.find((skill) => skill.id === studentSkill.skillId)?.name)
        .filter(Boolean);
      const result = await generateTeachingLesson({
        topic: topic.trim(),
        language: "javascript",
        learnerLevel,
        knownConcepts,
        history,
      });
      setLesson(result.lesson);
      setSources(result.sources);
      setLearnerLevel(result.teachingLevel);
      setNotice(
        `Lesson generated from retrieved documentation at ${result.teachingLevel} depth. ${
          result.cache.sources === "hit" ? "Sources came from cache." : "Sources were freshly retrieved."
        }`
      );
      if (result.retrievalWarning) setNotice(`${result.retrievalWarning} A stale source cache was used.`);
    } catch (requestError) {
      setLesson(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
      setAction("");
    }
  }

  async function submitAnswer(event) {
    event.preventDefault();
    if (!lesson || !answer.trim()) return;
    setAction("feedback");
    setLoading(true);
    setError(null);
    try {
      const result = await submitTeachingAnswer({
        topic: topic.trim(),
        language: "javascript",
        learnerLevel,
        answer: answer.trim(),
        question: lesson.checkQuestion,
        lesson,
        history,
      });
      setSources(result.sources);
      setFeedback(result);
      recordLearningAssessment({
        topic: topic.trim(),
        language: "javascript",
        level: learnerLevel,
        masteryScore: result.masteryScore,
        misconceptions: result.misconceptions,
        at: new Date().toISOString(),
      });
      setNotice(
        result.masteryStatus === "demonstrated"
          ? "Understanding demonstrated. You may request the next level when ready."
          : "More practice is recommended. Your next lesson will revisit this topic with simpler depth."
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setAction("");
    }
  }

  const lastResult = history.at(-1);
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
      <PageHeader
        eyebrow="AI programming teacher"
        title="Learn from current official documentation"
        description="A lesson is generated for your topic and learning history. Start by explaining your reasoning; feedback follows your attempt."
      />

      {error ? <StatusMessage variant="error">{error}</StatusMessage> : null}
      {notice ? <StatusMessage variant="info">{notice}</StatusMessage> : null}
      {lastResult ? (
        <StatusMessage variant="warning">
          Previous assessed mastery for this topic: {lastResult.masteryScore}%.{" "}
          {lastResult.misconceptions.length
            ? `Review focus: ${lastResult.misconceptions.join(", ")}.`
            : "No recurring misconception was recorded."}
        </StatusMessage>
      ) : null}

      <form onSubmit={prepareLesson} className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div className="space-y-2">
            <label htmlFor="learning-topic" className="block text-sm font-medium">Topic</label>
            <input
              id="learning-topic"
              value={topic}
              onChange={(event) => {
                setTopic(event.target.value);
                setLesson(null);
                setFeedback(null);
                setSources([]);
              }}
              maxLength={120}
              minLength={3}
              required
              placeholder="For example: JavaScript arrays"
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-zinc-700"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="learning-level" className="block text-sm font-medium">Starting depth</label>
            <select
              id="learning-level"
              value={learnerLevel}
              onChange={(event) => setLearnerLevel(event.target.value)}
              className="min-h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700"
            >
              {LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
            </select>
          </div>
        </div>
        <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
          JavaScript topics are supported in this initial connector. Topic searches go only to MDN Web Docs. Student answer text is sent to the configured server-side AI provider for feedback and is not saved in progress.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={searchSources}
            disabled={loading || topic.trim().length < 3}
            className="min-h-10 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-zinc-700"
          >
            {loading && action === "sources" ? "Searching..." : "Find official sources"}
          </button>
          <button
            type="submit"
            disabled={loading || topic.trim().length < 3}
            className="min-h-10 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {loading && action === "lesson" ? "Preparing..." : "Generate lesson"}
          </button>
        </div>
      </form>

      {lesson ? (
        <div className="space-y-5">
          <section className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:p-7">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-blue-700 dark:text-blue-400">
                Dynamically AI-generated from retrieved sources · {learnerLevel}
              </p>
              <h2 className="mt-1 text-2xl font-semibold">{lesson.title}</h2>
            </div>
            <div>
              <h3 className="font-semibold">Learning objectives</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6">{lesson.objectives.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div>
              <h3 className="font-semibold">Prerequisites</h3>
              <p className="mt-2 text-sm leading-6">{lesson.prerequisites.length ? lesson.prerequisites.join(", ") : "No prior concepts required."}</p>
            </div>
            <div>
              <h3 className="font-semibold">Explanation</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-zinc-700 dark:text-zinc-300">{lesson.explanation}</p>
            </div>
            <div>
              <h3 className="font-semibold">Analogy</h3>
              <p className="mt-2 text-sm leading-6">{lesson.analogy}</p>
            </div>
            <div>
              <h3 className="font-semibold">Worked example</h3>
              <ul className="mt-2 space-y-3">
                {lesson.examples.map((example, index) => (
                  <li key={`${index}-${example.scenario}`} className="rounded-md border border-zinc-200 p-3 text-sm leading-6 dark:border-zinc-800">
                    <p className="font-medium">{example.scenario}</p>
                    <p className="mt-1">{example.walkthrough}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold">Step-by-step demonstration</h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-6">
                {lesson.demonstration.map((step, index) => <li key={`${index}-${step.step}`}><strong>{step.step}</strong> {step.observation}</li>)}
              </ol>
            </div>
            <div>
              <h3 className="font-semibold">Common mistakes</h3>
              <ul className="mt-2 space-y-2 text-sm leading-6">
                {lesson.commonMistakes.map((item, index) => <li key={`${index}-${item.misconception}`}><strong>{item.misconception}</strong> {item.correction}</li>)}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold">Practice exercises</h3>
              <ol className="mt-2 list-decimal space-y-3 pl-5 text-sm leading-6">
                {lesson.exercises.map((exercise, index) => <li key={`${index}-${exercise.prompt}`}>{exercise.prompt}<details className="mt-1"><summary className="cursor-pointer">Show hint</summary><p>{exercise.hint}</p></details></li>)}
              </ol>
            </div>
          </section>

          <VisualizationRenderer visualization={lesson.visualization} />

          <form onSubmit={submitAnswer} className="space-y-4 rounded-xl border border-blue-300 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/30">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-800 dark:text-blue-300">Try before feedback</p>
              <h2 className="mt-1 font-semibold">{lesson.checkQuestion}</h2>
              <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{lesson.assessmentPrompt}</p>
            </div>
            <label htmlFor="learning-answer" className="block text-sm font-medium">Explain your reasoning</label>
            <textarea
              id="learning-answer"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              maxLength={2000}
              minLength={3}
              required
              rows={5}
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-zinc-700"
            />
            <button
              type="submit"
              disabled={loading || answer.trim().length < 3}
              className="min-h-10 rounded-md bg-blue-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-blue-200 dark:text-blue-950"
            >
              {loading && action === "feedback" ? "Evaluating..." : "Submit reasoning for feedback"}
            </button>
          </form>

          {feedback ? (
            <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">Teacher feedback</h2>
                <p className="text-sm font-medium">
                  AI-estimated mastery: {feedback.masteryScore}% · {feedback.masteryStatus}
                </p>
              </div>
              <p className="text-sm leading-6">{feedback.feedback}</p>
              {feedback.misconceptions.length ? (
                <div>
                  <h3 className="font-semibold">Concepts to revisit</h3>
                  <ul className="mt-1 list-disc pl-5 text-sm leading-6">{feedback.misconceptions.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
              ) : null}
              {feedback.masteryStatus !== "demonstrated" ? (
                <div className="rounded-md bg-amber-50 p-3 text-sm leading-6 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                  <h3 className="font-semibold">Try another explanation</h3>
                  <p className="mt-1">{feedback.alternativeExplanation}</p>
                  <p className="mt-2">Your next generated lesson will use simpler depth and revisit this topic.</p>
                  <button
                    type="button"
                    onClick={prepareLesson}
                    disabled={loading}
                    className="mt-3 min-h-10 rounded-md border border-amber-700 px-3 py-2 font-medium disabled:opacity-50 dark:border-amber-300"
                  >
                    {loading && action === "lesson" ? "Preparing..." : "Generate another explanation"}
                  </button>
                </div>
              ) : (
                <p className="text-sm text-green-800 dark:text-green-300">
                  Demonstrated understanding meets the {feedback.masteryThreshold}% advance threshold. Next suggested depth: {feedback.nextLevel}.
                </p>
              )}
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Mastery is provider-estimated and should be treated as formative guidance, not a credential.
              </p>
            </section>
          ) : null}
        </div>
      ) : null}

      <SourceList sources={sources} />

      <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <div>
          <h2 className="text-lg font-semibold">Controlled JavaScript execution trace</h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Step through a bounded JavaScript subset (variables, loops, arrays, functions, console.log) without arbitrary server code execution.
          </p>
        </div>
        <textarea
          value={traceCode}
          onChange={(event) => setTraceCode(event.target.value)}
          rows={5}
          aria-label="JavaScript trace code"
          className="w-full rounded-lg border border-zinc-300 bg-zinc-50 p-3 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="button"
          disabled={loading}
          onClick={async () => {
            setAction("trace");
            setLoading(true);
            setError(null);
            try {
              const trace = await runControlledTrace({ code: traceCode, language: "javascript", maxSteps: 80 });
              setTraceVisualization({
                type: "trace",
                frames: trace.events.map((ev) => ({
                  label: `Line ${ev.line}: ${ev.operation}`,
                  variables: ev.variables,
                  items: Object.values(ev.dataStructures)[0] || [],
                  activeIndexes: [],
                  explanation: ev.explanation,
                  output: ev.output,
                })),
              });
            } catch (traceErr) {
              setError(traceErr.message || "Could not trace this code snippet.");
            } finally {
              setLoading(false);
            }
          }}
          className="min-h-10 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-zinc-700"
        >
          {loading && action === "trace" ? "Tracing..." : "Run controlled trace"}
        </button>
        {traceVisualization ? (
          <VisualizationRenderer
            visualization={traceVisualization}
            traceKind="controlled-interpreter"
          />
        ) : null}
      </section>
    </main>
  );
}
