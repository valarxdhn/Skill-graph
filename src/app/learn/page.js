"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import careers from "../../data/careers.json" with { type: "json" };
import skills from "../../data/skills.json" with { type: "json" };
import LoadingState from "../../components/common/LoadingState.jsx";
import dynamic from "next/dynamic";
const LearningWorkspace = dynamic(() => import("../../components/tutor/LearningWorkspace.jsx"), { loading: () => <LoadingState label="Opening workspace…" /> });
import SubjectExplorer from "../../components/tutor/SubjectExplorer.jsx";
import SessionHistory from "../../components/tutor/SessionHistory.jsx";
import SessionSetup from "../../components/tutor/SessionSetup.jsx";
import TutorHome from "../../components/tutor/TutorHome.jsx";
import useApp from "../../hooks/useApp.js";
import { getSubjectEntry, suggestTutorSubject } from "../../lib/knowledge/subjectCatalog.js";
import { analyzeStudentCareerGap } from "../../lib/studentSkillAnalysis.js";
import { generateAdaptiveRecommendations } from "../../lib/teaching/learningState.js";
import { getTopicCodePresets } from "../../lib/trace/topicPresets.js";
import {
  askLessonFollowUp,
  generateDynamicQuiz,
  generateDynamicVisualization,
  generateTeachingLesson,
  runControlledTrace,
  scoreDynamicQuiz,
  searchLearningSources,
  submitTeachingAnswer,
} from "../../services/api.js";

function LearnRoute() {
  const searchParams = useSearchParams();
  const { hydrated, progress } = useApp();
  if (!hydrated) return <main className="p-8"><LoadingState label="Opening tutor…" /></main>;
  const saved = (progress.learningSessions || []).find(s => s.id === searchParams.get("resume"));
  return <LearnTutorContent saved={saved} key={searchParams.toString()} searchParams={searchParams} />;
}

function LearnTutorContent({ searchParams, saved }) {
  const initialTopic = saved?.topic || searchParams.get("topic") || "";
  const initialSubject = saved?.subject || searchParams.get("subject") || (initialTopic ? suggestTutorSubject(initialTopic) : "");
  const startInSetup = searchParams.get("start") === "1";

  const {
    profile,
    studentSkills,
    progress,
    hydrated,
    recordLearningAssessment,
    saveLearningSession,
    deleteLearningSessions,
    toggleSessionBookmark,
  } = useApp();

  const initialResume = useRef(saved);
  const autoLaunchedRef = useRef(false);
  useEffect(() => {
    if (initialResume.current) {
      saveLearningSession({ ...initialResume.current, updatedAt: new Date().toISOString() });
      initialResume.current = null;
    }
  }, [saveLearningSession]);
  const [view, setView] = useState(
    saved ? "workspace" : searchParams.get("history") || searchParams.get("resume") ? "history" : startInSetup ? "setup" : initialTopic ? "workspace" : initialSubject ? "subject" : "home"
  );
  const [subjectId, setSubjectId] = useState(initialSubject || "web-development");
  const [language, setLanguage] = useState(saved?.language || (getSubjectEntry(initialSubject).liveRetrieval ? getSubjectEntry(initialSubject).defaultLanguage : "general"));
  const [objective, setObjective] = useState(saved?.objective);
  const [topic, setTopic] = useState(initialTopic);
  const [learnerLevel, setLearnerLevel] = useState(saved?.level || "beginner");
  const [activeSessionId, setActiveSessionId] = useState(saved?.id || null);
  const [lesson, setLesson] = useState(saved?.lesson || null);
  const [lessonMeta, setLessonMeta] = useState(null);
  const [sources, setSources] = useState(saved?.references || []);
  const [usedAnalogies, setUsedAnalogies] = useState(saved?.usedAnalogies || []);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryCountdowns, setRetryCountdowns] = useState({});
  const [notice, setNotice] = useState(null);
  const [lessonStage, setLessonStage] = useState("");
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
  const [chatHistory, setChatHistory] = useState(saved?.conversation || []);
  const [dynamicVisualization, setDynamicVisualization] = useState(saved?.scene || null);
  const [visualizationContext, setVisualizationContext] = useState(null);

  useEffect(() => {
    if (!error?.automatic || view !== "workspace") return;
    const timer = setTimeout(error.retry, Math.max(0, error.retryAt - Date.now()));
    return () => clearTimeout(timer);
  }, [error, view]);

  const hasCooldown = Object.keys(retryCountdowns).length > 0;
  useEffect(() => {
    if (!hasCooldown) return;
    const timer = setInterval(() => {
      setRetryCountdowns((previous) =>
        Object.fromEntries(
          Object.entries(previous).filter(([, seconds]) => seconds > 1)
            .map(([request, seconds]) => [request, seconds - 1])
        )
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [hasCooldown]);

  const subjectEntry = getSubjectEntry(subjectId);
  const sessions = useMemo(
    () => (Array.isArray(progress?.learningSessions) ? progress.learningSessions : []),
    [progress?.learningSessions]
  );

  const history = useMemo(
    () =>
      (progress?.learningHistory || [])
        .filter((record) => record.language === language && record.topic.toLocaleLowerCase() === topic.trim().toLocaleLowerCase())
        .slice(-5),
    [progress?.learningHistory, language, topic]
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

  useEffect(() => {
    if (autoLaunchedRef.current || saved || lesson || searchParams.get("auto") !== "1" || initialTopic.trim().length < 3) return;
    autoLaunchedRef.current = true;
    const suggested = suggestTutorSubject(initialTopic);
    handleOpenTopic({ topic: initialTopic.trim(), subjectId: suggested === "general" ? initialSubject : suggested });
    // The route key remounts this workspace for each new launch URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading AI Tutor..." />
      </main>
    );
  }

  function leaveWorkspace(destination) {
    const hasDraft = chatInput.trim() || (answer.trim() && !feedback) || (!quizResult && Object.keys(quizAnswers).length);
    if (hasDraft && !window.confirm("Leave this session? Unsubmitted answers and messages will be lost.")) return;
    setError(null);
    setView(destination);
  }

  function startRequest(request) {
    if (inFlightRef.current || retryCountdowns[request]) return false;
    inFlightRef.current = true;
    setAction(request);
    setLoading(true);
    setError(null);
    setNotice(null);
    return true;
  }

  function handleRequestError(err, request, retry, attempt = 0) {
    const providerLimit = err?.code === "AI_RATE_LIMITED" && ["lesson", "visualize"].includes(request);
    const seconds = Math.ceil(err?.retryAfterSeconds || (providerLimit ? 30 : 0));
    const automatic = providerLimit && attempt < 3;
    setError({
      automatic,
      retryAt: Date.now() + seconds * 1000,
      cancel: () => setError(current => current && ({ ...current, automatic: false })),
      message: providerLimit ? "The tutor is receiving too many requests. Your request can be retried here."
        : err?.code === "NO_RELEVANT_SOURCES" ? err.message
        : err?.code?.startsWith("SOURCE_") ? "The references could not be retrieved. Try again or search for a more specific topic."
        : err?.status === 429 ? "Too many requests. Give the tutor a moment and retry."
        : "The tutor could not finish this request. Your work is still here.",
      code: err?.code,
      request,
      retry,
    });
    if (Number.isFinite(seconds) && seconds > 0) {
      setRetryCountdowns((previous) => ({
        ...previous,
        [request]: seconds,
      }));
    }
  }

  function handleOpenTopic({ topic: nextTopic, subjectId: nextSubId, level, language, objective, session }) {
    if (inFlightRef.current) return;
    const nextSubject = getSubjectEntry(nextSubId || subjectId);
    const nextLevel = session?.level || level || profile.preferredLevel || "beginner";
    const nextLanguage = session?.language || language || (nextSubject.liveRetrieval ? nextSubject.defaultLanguage : "general");
    const now = new Date().toISOString();
    const nextSession = session ? { ...session, updatedAt: now } : {
      id: crypto.randomUUID(),
      subject: nextSubject.id,
      topic: nextTopic,
      title: nextTopic,
      language: nextLanguage,
      level: nextLevel,
      objective,
      createdAt: now,
      updatedAt: now,
    };

    saveLearningSession(nextSession);
    setSubjectId(nextSubject.id);
    setTopic(nextTopic);
    setLearnerLevel(nextLevel);
    setLanguage(nextLanguage);
    setObjective(nextSession.objective);
    setActiveSessionId(nextSession.id);
    setUsedAnalogies(session?.usedAnalogies || []);
    setDynamicVisualization(session?.scene || null);
    setVisualizationContext(null);
    setLesson(session?.lesson || null);
    setLessonMeta(null);
    setFeedback(null);
    setQuiz(null);
    setQuizAnswers({});
    setQuizResult(null);
    setChatHistory(session?.conversation || []);
    setChatInput("");
    setAnswer("");
    setSources(session?.references || []);
    setTraceCode(getTopicCodePresets(nextTopic).defaultCode);
    setTraceVisualization(null);
    setError(null);
    setNotice(null);
    setView("workspace");
    if (!session) handleGenerateLesson(null, nextSession);
  }

  function sessionActivity(session, kind, note) {
    return [...(session?.activity || []), { kind, note: note.slice(0, 1800), at: new Date().toISOString() }].slice(-30);
  }

  function recordActivity(kind, note, updates = {}) {
    if (activeSession) saveLearningSession({ ...activeSession, ...updates, activity: sessionActivity(activeSession, kind, note), updatedAt: new Date().toISOString() });
  }

  async function handleGenerateLesson(overrideMode = null, setup = null, attempt = 0) {
    const cleanTopic = (setup?.topic || topic).trim();
    const requestSubject = setup ? getSubjectEntry(setup.subject) : subjectEntry;
    const requestLanguage = setup?.language || language;
    const previousAnalogies = setup ? [] : usedAnalogies;
    const requestHistory = setup
      ? (progress.learningHistory || []).filter((record) =>
          record.language === requestLanguage && record.topic.toLowerCase() === cleanTopic.toLowerCase()
        ).slice(-5)
      : history;
    if (cleanTopic.length < 3 || !startRequest("lesson")) return;
    setLessonStage("request");
    const chosenMode = overrideMode || "beginner";

    try {
      const knownConcepts = studentSkills
        .filter((s) => s.status === "verified")
        .slice(0, 12)
        .map((s) => skills.find((sk) => sk.id === s.skillId)?.name)
        .filter(Boolean);

      const result = await generateTeachingLesson({
        topic: cleanTopic,
        subject: requestSubject.subject,
        objective: setup ? setup.objective : objective,
        mode: chosenMode,
        avoidAnalogies: previousAnalogies.slice(-4),
        language: requestLanguage,
        learnerLevel: setup?.level || learnerLevel,
        knownConcepts,
        history: requestHistory,
      }, setLessonStage);

      setLessonStage("opening");
      setDynamicVisualization(null);
      setVisualizationContext(null);
      setLesson(result.lesson);
      setFeedback(null);
      setAnswer("");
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
      const nextAnalogies = [...previousAnalogies, result.lesson.analogy.slice(0, 100)].slice(-6);
      setUsedAnalogies(nextAnalogies);

      const now = new Date().toISOString();
      const sid = setup?.id || activeSessionId || crypto.randomUUID();
      setActiveSessionId(sid);
      saveLearningSession({
        ...(setup || activeSession),
        id: sid,
        subject: requestSubject.id,
        language: requestLanguage,
        objective: setup ? setup.objective : objective,
        lesson: result.lesson,
        scene: undefined,
        sceneReferences: undefined,
        activity: sessionActivity(setup || activeSession, "Lesson", result.lesson.title),
        references: result.sources.slice(0, 4).map(({ excerpt: _excerpt, ...reference }) => reference),
        topic: cleanTopic,
        title: result.lesson.title || cleanTopic,
        level: result.teachingLevel,
        bookmarked: (setup || activeSession)?.bookmarked || false,
        usedAnalogies: nextAnalogies.slice(-5),
        savedExplanations: [result.lesson.explanation.slice(0, 500)],
        createdAt: (setup || activeSession)?.createdAt || now,
        updatedAt: now,
      });

      setNotice(`Lesson generated from retrieved sources at ${result.teachingLevel} depth.`);
      if (result.retrievalWarning) setNotice(`${result.retrievalWarning} A stale source cache was used.`);
    } catch (err) {
      handleRequestError(err, "lesson", () => handleGenerateLesson(overrideMode, setup, attempt + 1), attempt);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleSearchSources() {
    if (!topic.trim() || !startRequest("sources")) return;
    try {
      const result = await searchLearningSources(topic.trim(), language);
      setSources(result.sources);
      setNotice(`Learning references retrieved (${result.cache}).`);
    } catch (err) {
      handleRequestError(err, "sources", handleSearchSources);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleSubmitExplanation(event) {
    event?.preventDefault();
    if (feedback || !lesson || !answer.trim() || !startRequest("feedback")) return;
    try {
      const result = await submitTeachingAnswer({
        topic: topic.trim(),
        language,
        learnerLevel,
        answer: answer.trim(),
        question: lesson.checkQuestion,
        lesson,
        history,
      });
      setFeedback(result);
      recordActivity("Practice", result.masteryScore + "% · " + result.feedback);
      recordLearningAssessment({
        sessionId: activeSessionId || undefined,
        topic: topic.trim(),
        language,
        level: learnerLevel,
        masteryScore: result.masteryScore,
        misconceptions: result.misconceptions,
        at: new Date().toISOString(),
      });
    } catch (err) {
      handleRequestError(err, "feedback", handleSubmitExplanation);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleGenerateQuiz() {
    if (!lesson || !startRequest("quiz-gen")) return;
    try {
      const generated = await generateDynamicQuiz({
        topic: topic.trim(),
        language,
        difficulty: learnerLevel,
        lesson,
      });
      setQuiz(generated);
      setQuizAnswers({});
      setQuizResult(null);
    } catch (err) {
      handleRequestError(err, "quiz-gen", handleGenerateQuiz);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleSubmitQuiz(event) {
    event?.preventDefault();
    if (!quiz || quizResult || !startRequest("quiz-score")) return;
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
      recordActivity("Quiz", scored.scorePercent + "% · " + scored.results.map(r => r.concept + ": " + r.feedback).join("\n"));
      recordLearningAssessment({
        sessionId: activeSessionId || undefined,
        topic: topic.trim(),
        language,
        level: learnerLevel,
        masteryScore: scored.scorePercent,
        misconceptions: scored.misconceptions || [],
        at: new Date().toISOString(),
      });
    } catch (err) {
      handleRequestError(err, "quiz-score", handleSubmitQuiz);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleGenerateDynamicVisualization(focusConcept = null, attempt = 0) {
    if (!topic.trim() || !startRequest("visualize")) return;
    try {
      const result = await generateDynamicVisualization({
        topic: topic.trim(),
        subject: subjectEntry.subject,
        learnerLevel,
        language,
        learningObjective: objective?.trim() || undefined,
        lessonTitle: lesson?.title,
        lessonExplanation: lesson?.explanation,
        focusConcept: focusConcept || undefined,
      });
      setDynamicVisualization(result.visualization);
      recordActivity("Visual explanation", result.visualization.title, { scene: result.visualization, sceneReferences: result.sources.slice(0, 4).map(({ title, url }) => ({ title, url })) });
      setVisualizationContext({
        title: result.visualization.title,
        approach: result.visualization.approach,
        stepIndex: 0,
        stepTitle: result.visualization.steps?.[0]?.title,
        whatChanged: result.visualization.steps?.[0]?.whatChanged,
        whyItChanged: result.visualization.steps?.[0]?.whyItChanged,
      });
      setNotice("Dynamic AI visual explanation generated.");
    } catch (err) {
      handleRequestError(err, "visualize", () => handleGenerateDynamicVisualization(focusConcept, attempt + 1), attempt);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleSubmitChat(event, questionOverride = null, vizContextOverride = null) {
    event?.preventDefault();
    const rawQuestion = typeof questionOverride === "string" ? questionOverride : chatInput;
    if (!rawQuestion.trim() || !topic.trim() || !startRequest("chat")) return;
    const questionText = rawQuestion.trim();
    const activeVizCtx = vizContextOverride || visualizationContext || undefined;
    if (vizContextOverride) {
      setVisualizationContext(vizContextOverride);
    }
    try {
      const response = await askLessonFollowUp({
        topic: topic.trim(),
        subject: subjectEntry.subject,
        language,
        question: questionText,
        lessonTitle: lesson?.title,
        lessonExplanation: lesson?.explanation,
        conversation: chatHistory.map((m) => ({ role: m.role, text: m.text.slice(0, 1200) })).slice(-6),
        visualizationContext: activeVizCtx,
      });
      if (!questionOverride) {
        setChatInput((draft) => (draft.trim() === questionText ? "" : draft));
      }
      const nextConversation = [
        ...chatHistory,
        { role: "student", text: questionText },
        {
          role: "tutor",
          text: response.answer,
          groundedInSources: response.groundedInSources,
          citations: response.citations,
          sourceNote: response.sourceNote,
        },
      ].slice(-6);
      setChatHistory(nextConversation);
      recordActivity("Tutor question", questionText, { conversation: nextConversation });
    } catch (err) {
      handleRequestError(err, "chat", () => handleSubmitChat(null, questionText, activeVizCtx));
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setAction("");
    }
  }

  async function handleRunTrace() {
    if (!startRequest("trace")) return;
    try {
      const trace = await runControlledTrace({
        code: traceCode,
        language: "javascript",
        maxSteps: 80,
      });
      recordActivity("Code trace", trace.events.length + " execution steps");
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
      handleRequestError(err, "trace", handleRunTrace);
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
          sessionCount={sessions.length}
          onStartSession={() => setView("setup")}
          onViewHistory={() => setView("history")}
          recommendations={recommendations}
          studentSkills={studentSkills}
          onSelectSubject={(id) => {
            setSubjectId(id);
            setView("subject");
          }}
          onOpenTopic={handleOpenTopic}
        />
      ) : null}

      {view === "setup" && <SessionSetup initialTopic={startInSetup ? initialTopic : ""} initialSubject={startInSetup ? initialSubject : ""} onStart={handleOpenTopic} onBack={() => setView("home")} />}
      {view === "history" && (
        <SessionHistory sessions={sessions} records={progress.learningHistory || []} onOpen={handleOpenTopic}
          onDelete={deleteLearningSessions} onBack={() => setView("home")} />
      )}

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
          key={activeSessionId || topic}
          language={language}
          objective={objective}
          onViewHistory={() => leaveWorkspace("history")}
          onEndSession={() => leaveWorkspace("home")}
          onNewSession={() => leaveWorkspace("setup")}
          onSaveSession={() => {
            const now = new Date().toISOString();
            const id = activeSessionId || crypto.randomUUID();
            saveLearningSession({ ...activeSession, id, subject: subjectId, title: lesson?.title || topic, topic, level: learnerLevel, language, objective, ...(lesson && {lesson}), conversation: chatHistory, createdAt: activeSession?.createdAt || now, updatedAt: now });
            setActiveSessionId(id);
            setNotice("Session saved on this device.");
          }}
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
          lessonStage={lessonStage}
          action={action}
          error={error}
          retryCountdowns={retryCountdowns}
          notice={notice}
          onBackToSubject={() => leaveWorkspace("subject")}
          onGenerateLesson={handleGenerateLesson}
          onSearchSources={handleSearchSources}
          onToggleBookmark={toggleSessionBookmark}
          answer={answer}
          onAnswerChange={value => { setAnswer(value); setFeedback(null); }}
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
          dynamicVisualization={dynamicVisualization}
          onGenerateDynamicVisualization={handleGenerateDynamicVisualization}
          onAskAboutVisualization={(questionText, vizCtx) => {
            setChatInput(questionText);
            handleSubmitChat(null, questionText, vizCtx);
          }}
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
      <LearnRoute />
    </Suspense>
  );
}
