"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import careers from "../../data/careers.json" with { type: "json" };
import skills from "../../data/skills.json" with { type: "json" };
import LoadingState from "../../components/common/LoadingState.jsx";
import LearningWorkspace from "../../components/tutor/LearningWorkspace.jsx";
import SubjectExplorer from "../../components/tutor/SubjectExplorer.jsx";
import TutorHome from "../../components/tutor/TutorHome.jsx";
import useApp from "../../hooks/useApp.js";
import { getSubjectEntry } from "../../lib/knowledge/subjectCatalog.js";
import { analyzeStudentCareerGap } from "../../lib/studentSkillAnalysis.js";
import { generateAdaptiveRecommendations } from "../../lib/teaching/learningState.js";
import { getTopicCodePresets } from "../../lib/trace/topicPresets.js";
import {
  askLessonFollowUp,
  generateDynamicQuiz,
  generateTeachingLesson,
  runControlledTrace,
  scoreDynamicQuiz,
  searchLearningSources,
  submitTeachingAnswer,
} from "../../services/api.js";

function LearnTutorContent() {
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get("topic") || "";
  const initialSubject = searchParams.get("subject") || "";

  const {
    profile,
    studentSkills,
    progress,
    hydrated,
    recordLearningAssessment,
    saveLearningSession,
    toggleSessionBookmark,
  } = useApp();

  const [view, setView] = useState(
    initialTopic ? "workspace" : initialSubject ? "subject" : "home"
  );
  const [subjectId, setSubjectId] = useState(initialSubject || "web-development");
  const [topic, setTopic] = useState(initialTopic);
  const [learnerLevel, setLearnerLevel] = useState("beginner");
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [lessonMeta, setLessonMeta] = useState(null);
  const [sources, setSources] = useState([]);
  const [usedAnalogies, setUsedAnalogies] = useState([]);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryCountdown, setRetryCountdown] = useState(0);
  const [notice, setNotice] = useState(null);
  const [action, setAction] = useState("");
  const inFlightRef = useRef(false);

  const [traceCode, setTraceCode] = useState(
    () => getTopicCodePresets(initialTopic).defaultCode
  );
  const [traceVisualization, setTraceVisualization] = useState(null);

  const [quiz, setQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);

  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = setInterval(() => {
      setRetryCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [retryCountdown]);

  const subjectEntry = getSubjectEntry(subjectId);
  const sessions = useMemo(
    () => (Array.isArray(progress?.learningSessions) ? progress.learningSessions : []),
    [progress?.learningSessions]
  );

  const history = useMemo(
    () =>
      (progress?.learningHistory || [])
        .filter((record) => record.topic.toLocaleLowerCase() === topic.trim().toLocaleLowerCase())
        .slice(-5),
    [progress?.learningHistory, topic]
  );

  const career = careers.find((item) => item.id === profile?.targetCareerId) || null;
  const gapAnalysis = useMemo(
    () => (career ? analyzeStudentCareerGap(career, studentSkills, progress?.assessments || []) : null),
    [career, studentSkills, progress?.assessments]
  );
  const recommendations = useMemo(
    () =>
      generateAdaptiveRecommendations({
        studentModel: progress?.studentModel,
        gapAnalysis,
      }),
    [progress?.studentModel, gapAnalysis]
  );

  const modelTopic = progress?.studentModel?.topics?.[topic.trim().toLocaleLowerCase()] || null;
  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading AI Tutor..." />
      </main>
    );
  }

  function handleRequestError(err) {
    setError(err?.message || "The request could not be completed.");
    if (Number.isFinite(err?.retryAfterSeconds) && err.retryAfterSeconds > 0) {
      setRetryCountdown(Math.ceil(err.retryAfterSeconds));
    }
  }

  function handleOpenTopic({ topic: nextTopic, subjectId: nextSubId, level, session }) {
    if (nextSubId) setSubjectId(nextSubId);
    setTopic(nextTopic);
    if (level) setLearnerLevel(level);
    setActiveSessionId(session?.id || null);
    setUsedAnalogies(session?.usedAnalogies || []);
    setLesson(null);
    setLessonMeta(null);
    setFeedback(null);
    setQuiz(null);
    setQuizAnswers({});
    setQuizResult(null);
    setChatHistory([]);
    setTraceCode(getTopicCodePresets(nextTopic).defaultCode);
    setTraceVisualization(null);
    setError(null);
    setNotice(null);
    setView("workspace");
  }

  async function handleGenerateLesson(overrideMode = null) {
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 3 || inFlightRef.current) return;
    inFlightRef.current = true;
    const chosenMode = overrideMode || "beginner";
    setAction("lesson");
    setLoading(true);
    setError(null);
    setRetryCountdown(0);
    setFeedback(null);
    setAnswer("");

    try {
      const knownConcepts = studentSkills
        .filter((s) => s.status === "verified")
        .slice(0, 12)
        .map((s) => skills.find((sk) => sk.id === s.skillId)?.name)
        .filter(Boolean);

      const result = await generateTeachingLesson({
        topic: cleanTopic,
        subject: subjectEntry.subject,
        mode: chosenMode,
        avoidAnalogies: usedAnalogies.slice(-4),
        language: "javascript",
        learnerLevel,
        knownConcepts,
        history,
      });

      setLesson(result.lesson);
      setQuiz(null);
      setQuizAnswers({});
      setQuizResult(null);
      setLessonMeta({
        strategy: result.strategy,
        adaptation: result.adaptation,
        prerequisiteBridge: result.prerequisiteBridge || [],
        mode: chosenMode,
      });
      setSources(result.sources);
      setLearnerLevel(result.teachingLevel);
      const nextAnalogies = [...usedAnalogies, result.lesson.analogy.slice(0, 100)].slice(-6);
      setUsedAnalogies(nextAnalogies);

      const now = new Date().toISOString();
      const sid = activeSessionId || `session-${Date.now()}`;
      setActiveSessionId(sid);
      saveLearningSession({
        id: sid,
        subject: subjectEntry.id,
        topic: cleanTopic,
        title: result.lesson.title || cleanTopic,
        level: result.teachingLevel,
        bookmarked: activeSession?.bookmarked || false,
        usedAnalogies: nextAnalogies.slice(-5),
        savedExplanations: [result.lesson.explanation.slice(0, 500)],
        createdAt: activeSession?.createdAt || now,
        updatedAt: now,
      });

      setNotice(`Lesson generated from retrieved MDN sources at ${result.teachingLevel} depth.`);
      if (result.retrievalWarning) setNotice(`${result.retrievalWarning} A stale source cache was used.`);
    } catch (err) {
      setLesson(null);
      handleRequestError(err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleSearchSources() {
    if (!topic.trim() || inFlightRef.current) return;
    inFlightRef.current = true;
    setAction("sources");
    setLoading(true);
    setError(null);
    try {
      const result = await searchLearningSources(topic.trim());
      setSources(result.sources);
      setNotice(`Official MDN sources retrieved (${result.cache}).`);
    } catch (err) {
      handleRequestError(err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleSubmitExplanation(event) {
    event.preventDefault();
    if (!lesson || !answer.trim() || inFlightRef.current) return;
    inFlightRef.current = true;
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
    } catch (err) {
      handleRequestError(err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleGenerateQuiz() {
    if (!lesson || inFlightRef.current) return;
    inFlightRef.current = true;
    setAction("quiz-gen");
    setLoading(true);
    setError(null);
    setQuizResult(null);
    try {
      const generated = await generateDynamicQuiz({
        topic: topic.trim(),
        language: "javascript",
        difficulty: learnerLevel,
        lesson,
      });
      setQuiz(generated);
      setQuizAnswers({});
    } catch (err) {
      handleRequestError(err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleSubmitQuiz(event) {
    event.preventDefault();
    if (!quiz || inFlightRef.current) return;
    inFlightRef.current = true;
    setAction("quiz-score");
    setLoading(true);
    setError(null);
    try {
      const answers = quiz.questions.map((q) => ({
        questionId: q.id,
        answer: quizAnswers[q.id] || "",
      }));
      const scored = await scoreDynamicQuiz({
        quizId: quiz.quizId,
        topic: topic.trim(),
        difficulty: learnerLevel,
        answers,
        history,
      });
      setQuizResult(scored);
      recordLearningAssessment({
        topic: topic.trim(),
        language: "javascript",
        level: learnerLevel,
        masteryScore: scored.scorePercent,
        misconceptions: scored.misconceptions || [],
        at: new Date().toISOString(),
      });
    } catch (err) {
      handleRequestError(err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleSubmitChat(event) {
    event.preventDefault();
    if (!chatInput.trim() || !topic.trim() || inFlightRef.current) return;
    inFlightRef.current = true;
    const questionText = chatInput.trim();
    setChatInput("");
    setAction("chat");
    setLoading(true);
    setError(null);
    try {
      const response = await askLessonFollowUp({
        topic: topic.trim(),
        subject: subjectEntry.subject,
        question: questionText,
        lessonTitle: lesson?.title,
        lessonExplanation: lesson?.explanation,
        sources: sources.map((s) => ({ title: s.title, url: s.url, excerpt: s.excerpt })),
        conversation: chatHistory.map((m) => ({ role: m.role, text: m.text })).slice(-6),
      });
      setChatHistory((prev) => [
        ...prev,
        { role: "student", text: questionText },
        {
          role: "tutor",
          text: response.answer,
          groundedInSources: response.groundedInSources,
          citations: response.citations,
          sourceNote: response.sourceNote,
        },
      ]);
    } catch (err) {
      handleRequestError(err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleRunTrace() {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setAction("trace");
    setLoading(true);
    setError(null);
    try {
      const trace = await runControlledTrace({
        code: traceCode,
        language: "javascript",
        maxSteps: 80,
      });
      setTraceVisualization({
        type: "trace",
        sourceCode: traceCode,
        frames: trace.events.map((ev) => ({
          label: `Line ${ev.line}: ${ev.operation}`,
          line: ev.line,
          variables: ev.variables,
          items: Object.values(ev.dataStructures)[0] || [],
          activeIndexes: [],
          explanation: ev.explanation,
          output: ev.output,
        })),
      });
    } catch (err) {
      handleRequestError(err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      {view === "home" ? (
        <TutorHome
          studentName={profile?.name}
          sessions={sessions}
          recommendations={recommendations}
          studentSkills={studentSkills}
          onSelectSubject={(id) => {
            setSubjectId(id);
            setView("subject");
          }}
          onOpenTopic={handleOpenTopic}
        />
      ) : null}

      {view === "subject" ? (
        <SubjectExplorer
          subject={subjectEntry}
          studentSkills={studentSkills}
          studentModel={progress?.studentModel}
          onBackHome={() => setView("home")}
          onOpenTopic={handleOpenTopic}
        />
      ) : null}

      {view === "workspace" ? (
        <LearningWorkspace
          subject={subjectEntry}
          topic={topic}
          learnerLevel={learnerLevel}
          onChangeLevel={setLearnerLevel}
          lesson={lesson}
          lessonMeta={lessonMeta}
          sources={sources}
          activeSession={activeSession}
          modelTopic={modelTopic}
          loading={loading}
          action={action}
          error={error}
          retryCountdown={retryCountdown}
          notice={notice}
          onBackToSubject={() => setView("subject")}
          onGenerateLesson={handleGenerateLesson}
          onSearchSources={handleSearchSources}
          onToggleBookmark={toggleSessionBookmark}
          answer={answer}
          onAnswerChange={setAnswer}
          onSubmitExplanation={handleSubmitExplanation}
          feedback={feedback}
          quiz={quiz}
          quizAnswers={quizAnswers}
          onQuizAnswerChange={(qid, val) => setQuizAnswers((prev) => ({ ...prev, [qid]: val }))}
          onGenerateQuiz={handleGenerateQuiz}
          onSubmitQuiz={handleSubmitQuiz}
          quizResult={quizResult}
          chatHistory={chatHistory}
          chatInput={chatInput}
          onChatInputChange={setChatInput}
          onSubmitChat={handleSubmitChat}
          traceCode={traceCode}
          onTraceCodeChange={setTraceCode}
          onRunTrace={handleRunTrace}
          traceVisualization={traceVisualization}
        />
      ) : null}
    </main>
  );
}

export default function LearnPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <LoadingState label="Loading AI Tutor..." />
        </main>
      }
    >
      <LearnTutorContent />
    </Suspense>
  );
}
