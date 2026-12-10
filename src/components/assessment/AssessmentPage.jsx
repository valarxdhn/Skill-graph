"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import EmptyState from "../common/EmptyState.jsx";
import LoadingState from "../common/LoadingState.jsx";
import ProgressBar from "../common/ProgressBar.jsx";
import PageHeader from "../common/PageHeader.jsx";
import StatusMessage from "../common/StatusMessage.jsx";
import useApp from "../../hooks/useApp.js";
import skills from "../../data/skills.json";
import { getQuestions, scoreAssessment } from "../../services/api.js";
import { PASS_PERCENT } from "../../lib/scoring.js";

export default function AssessmentPage({ skillParam }) {
  const skill = skills.find((item) => item.id === skillParam);
  const { hydrated, updateSkillProgress, progress } = useApp();
  const [stage, setStage] = useState("loading");
  const [index, setIndex] = useState(0);
  const [marked, setMarked] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [retryVersion, setRetryVersion] = useState(0);

  useEffect(() => {
    let active = true;
    if (!hydrated) return undefined;
    if (stage !== "loading") return undefined;
    if (!skill?.quizzable) return undefined;

    const previousQuestionIds = progress.assessments
      .filter((attempt) => attempt.skillId === skill.id)
      .at(-1)?.questionIds || [];
    getQuestions(skill.id, { count: 5, exclude: previousQuestionIds })
      .then((data) => {
        if (!active) return;
        setQuestions(data.questions);
        setAnswers({});
        setResult(null);
        setIndex(0);
        setMarked([]);
        setStage("intro");
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message || "The quiz could not be loaded.");
        setStage("error");
      });
    return () => {
      active = false;
    };
  }, [hydrated, retryVersion, stage, skill?.id, skill?.quizzable, progress.assessments]);

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <LoadingState label="Loading assessment..." />
      </main>
    );
  }

  if (!skill) {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <EmptyState title="Skill not found" description="Choose a quizzable skill from My Skills." />
      </main>
    );
  }

  if (!skill.quizzable) {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-8 sm:px-6 lg:py-12">
        <PageHeader title={`${skill.name} assessment`} />
        <EmptyState
          title="This skill is not quizzable"
          description="The current catalogue marks this skill as not available for assessment."
        >
          <Link className="text-sm font-medium underline underline-offset-4" href="/skills">
            Back to My Skills
          </Link>
        </EmptyState>
      </main>
    );
  }

  async function submitAnswers() {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const submission = questions.map((question) => ({
        questionId: question.id,
        selectedIndex: answers[question.id],
      }));
      const scored = await scoreAssessment(skill.id, submission);
      const takenAt = new Date().toISOString();
      const attempt = {
        id: `assessment-${skill.id}-${Date.now()}`,
        skillId: skill.id,
        takenAt,
        questionIds: questions.map((question) => question.id),
        correct: scored.correct,
        total: scored.total,
        percent: scored.percent,
        misconceptions: scored.results
          .map((item) => item.misconception)
          .filter((misconception) => Boolean(misconception)),
      };
      updateSkillProgress({
        skillId: skill.id,
        status: scored.percent >= PASS_PERCENT ? "verified" : "needs-work",
        verifiedScore: scored.percent,
        lastAssessedAt: takenAt,
        assessment: attempt,
      });
      setResult(scored);
      setStage("result");
    } catch (requestError) {
      setError(requestError.message || "The assessment could not be scored.");
    } finally {
      setSubmitting(false);
    }
  }

  function retake() {
    setError("");
    setResult(null);
    setAnswers({});
    setStage("loading");
    setRetryVersion((version) => version + 1);
  }

  if (stage === "loading") {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <LoadingState label={result ? "Scoring assessment..." : "Loading assessment..."} />
      </main>
    );
  }

  if (stage === "error") {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-8 sm:px-6 lg:py-12">
        <PageHeader title={`${skill.name} assessment`} />
        <StatusMessage variant="error">{error}</StatusMessage>
        <button
          type="button"
          onClick={retake}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium"
        >
          Retry
        </button>
      </main>
    );
  }

  if (stage === "intro") return <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-10">
    <PageHeader title={skill.name + " assessment"} description={`Answer ${questions.length} questions. You can change your choices before submitting.`} />
    <button className="study-primary" onClick={() => setStage("questions")}>Start assessment</button>
  </main>;

  if (stage === "result") {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        <PageHeader
          eyebrow="Assessment result"
          title={`${skill.name}: ${result.percent}%`}
          description={`${result.correct} correct out of ${result.total}. ${result.confidence}. ${
            result.percent >= PASS_PERCENT
              ? "This latest valid attempt passes the existing 70% threshold."
              : "This latest valid attempt is below the existing 70% threshold."
          }`}
        />
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Status</p>
            <p className="mt-1 font-semibold">
              {result.percent >= PASS_PERCENT ? "Verified by assessment" : "Needs work"}
            </p>
          </div>
          <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Confidence</p>
            <p className="mt-1 font-semibold">{result.confidence}</p>
          </div>
          <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Attempt</p>
            <p className="mt-1 font-semibold">
              {progress.assessments.filter((attempt) => attempt.skillId === skill.id).length} saved
            </p>
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Question review</h2>
          {result.results.map((item, index) => (
            <article
              key={item.questionId}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <p className="font-medium">
                Question {index + 1}: {item.correct ? "Correct" : "Needs review"}
              </p>
              <p className="mt-2 text-sm leading-6">{item.explanation}</p>
              {!item.correct && item.misconception ? (
                <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-950">
                  Misconception: {item.misconception}
                </p>
              ) : null}
            </article>
          ))}
        </section>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={retake}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
          >
            Retake assessment
          </button>
          {result.correct < result.total && <Link className="study-secondary" href={"/learn?start=1&topic=" + encodeURIComponent(skill.name)}>Study weak areas</Link>}
          <Link
            href="/skills"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium"
          >
            Back to My Skills
          </Link>
        </div>
      </main>
    );
  }

  const unanswered = questions.filter((question) => answers[question.id] === undefined).length;
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-12">
      <PageHeader
        eyebrow="Skill assessment"
        title={skill.name}
        description="Answer at your own pace. Review your choices before submitting."
      />
      {stage === "questions" ? (
        <>
          <div className="study-panel"><p role="status" className="mb-3 font-semibold">Question {index+1} of {questions.length}</p>
            <ProgressBar value={(questions.length-unanswered)*100/questions.length} label={questions.length-unanswered+" of "+questions.length+" answered"} showPercent={false}/>
          </div>
          <div className="space-y-5">
            {questions.slice(index, index + 1).map((question) => (
              <fieldset
                key={question.id}
                className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <legend className="px-1 text-base font-semibold">
                  {index + 1}. {question.prompt}
                </legend>
                <div className="mt-4 grid gap-2">
                  {question.options.map((option, optionIndex) => (
                    <label
                      key={`${question.id}-${optionIndex}`}
                      className="assessment-option flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
                    >
                      <input
                        type="radio"
                        name={question.id}
                        value={optionIndex}
                        checked={answers[question.id] === optionIndex}
                        onChange={() =>
                          setAnswers((current) => ({
                            ...current,
                            [question.id]: optionIndex,
                          }))
                        }
                        className="mt-0.5"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className="study-secondary" disabled={!index} onClick={() => setIndex(index-1)}>Previous</button>
            <button className="study-secondary" aria-pressed={marked.includes(index)} onClick={() => setMarked(marked.includes(index) ? marked.filter(i => i !== index) : [...marked,index])}>{marked.includes(index) ? "Marked for review" : "Mark for review"}</button>
            {index < questions.length-1 && <button className="study-primary" onClick={() => setIndex(index+1)}>Next question</button>}
            <button
              type="button"
              onClick={() => setStage("review")}
              disabled={unanswered > 0}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Review answers
            </button>
            {unanswered > 0 ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {unanswered} {unanswered === 1 ? "question" : "questions"} unanswered
              </p>
            ) : null}
          </div>
        </>
      ) : (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Review before submitting</h2>
          {error && <StatusMessage variant="error">{error}</StatusMessage>}
          {questions.map((question, index) => (
            <div
              key={question.id}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <p className="font-medium">
                {index + 1}. {question.prompt}
              </p>
              <p className="mt-2 text-sm">
                {marked.includes(index) && "Marked for review · "}Selected: {question.options[answers[question.id]]}
              </p>
            </div>
          ))}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStage("questions")}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium"
            >
              Edit answers
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={submitAnswers}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
            >
              {submitting ? "Submitting…" : "Submit assessment"}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
