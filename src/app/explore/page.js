"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  Globe,
  Layers,
  Search,
  Sparkles,
  Terminal,
  Wrench,
  X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import careers from "../../data/careers.json" with { type: "json" };
import skills from "../../data/skills.json" with { type: "json" };
import EmptyState from "../../components/common/EmptyState.jsx";
import LoadingState from "../../components/common/LoadingState.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import SkillStatusBadge from "../../components/common/SkillStatusBadge.jsx";
import useApp from "../../hooks/useApp.js";
import { curricula } from "../../lib/curriculum.js";
import {
  DOMAIN_METADATA,
  buildExploreDomainCards,
  buildExploreRecommendations,
  computeConceptLearningStatus,
  filterExploreConcepts,
  getAssessmentStats,
  getConceptRelationships,
  getExploreSuggestions,
  getRecentlyExploredConcepts,
} from "../../lib/exploreDiscovery.js";
import { SKILL_CATEGORY_LABELS } from "../../lib/skillCatalog.js";
import { analyzeStudentCareerGap } from "../../lib/studentSkillAnalysis.js";

const DOMAIN_ICONS = {
  "programming-basics": Terminal,
  dsa: Layers,
  languages: BookOpen,
  web: Globe,
  database: Database,
  "ai-ml": Sparkles,
  tools: Wrench,
  "cs-fundamentals": Cpu,
};

function ExploreConceptsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const assessOnly = searchParams.get("assess") === "1";
  const initialQuery = searchParams.get("q") || "";
  const initialCategory = searchParams.get("domain") || "all";

  const { profile, studentSkills, progress, hydrated } = useApp();

  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [category, setCategory] = useState(
    SKILL_CATEGORY_LABELS[initialCategory] ? initialCategory : "all"
  );
  const [statusFilter, setStatusFilter] = useState("all");
  const [quizOnlyFilter, setQuizOnlyFilter] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const conceptsRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        if (query.trim()) {
          params.set("q", query.trim());
        } else {
          params.delete("q");
        }
        if (category !== "all") {
          params.set("domain", category);
        } else {
          params.delete("domain");
        }
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`;
        window.history.replaceState(null, "", nextUrl);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, category]);

  const skillMap = useMemo(() => new Map(skills.map((s) => [s.id, s])), []);
  const studentSkillMap = useMemo(
    () => new Map(studentSkills.map((s) => [s.skillId, s])),
    [studentSkills]
  );
  const domainCards = useMemo(() => buildExploreDomainCards(skills), []);
  const suggestions = useMemo(
    () => getExploreSuggestions(query, skills, curricula, 8),
    [query]
  );

  const filtered = useMemo(
    () =>
      filterExploreConcepts(skills, {
        query: debouncedQuery,
        category,
        statusFilter,
        assessOnly: assessOnly || quizOnlyFilter,
        studentSkillMap,
        studentModel: progress?.studentModel,
      }),
    [
      debouncedQuery,
      category,
      statusFilter,
      assessOnly,
      quizOnlyFilter,
      studentSkillMap,
      progress?.studentModel,
    ]
  );

  const selectedSkill = selectedSkillId ? skillMap.get(selectedSkillId) || null : null;
  const selectedRelationships = useMemo(
    () => getConceptRelationships(selectedSkill, skills),
    [selectedSkill]
  );

  const career = careers.find((item) => item.id === profile?.targetCareerId) || null;
  const gapAnalysis = useMemo(
    () => (career ? analyzeStudentCareerGap(career, studentSkills, progress?.assessments || []) : null),
    [career, studentSkills, progress?.assessments]
  );

  const recommendations = useMemo(
    () =>
      buildExploreRecommendations({
        skills,
        studentSkills,
        assessments: progress?.assessments || [],
        studentModel: progress?.studentModel,
        gapAnalysis,
      }),
    [studentSkills, progress?.assessments, progress?.studentModel, gapAnalysis]
  );

  const recentConcepts = useMemo(
    () => getRecentlyExploredConcepts(progress?.learningSessions || [], 6),
    [progress?.learningSessions]
  );

  if (!hydrated) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LoadingState label="Loading concept catalogue..." />
      </main>
    );
  }

  function handleClearFilters() {
    setQuery("");
    setDebouncedQuery("");
    setCategory("all");
    setStatusFilter("all");
    setQuizOnlyFilter(false);
    setSelectedSkillId(null);
  }

  function handleLaunchAiTopic(topicName, subjectId = "web-development") {
    const clean = String(topicName || "").trim();
    if (clean.length < 2) return;
    router.push(
      `/learn?topic=${encodeURIComponent(clean)}&subject=${encodeURIComponent(subjectId)}&auto=1`
    );
  }

  function handleSearchKeyDown(event) {
    if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setShowSuggestions(true);
      setActiveSuggestionIdx((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setShowSuggestions(true);
      setActiveSuggestionIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (event.key === "Escape") {
      setShowSuggestions(false);
      setActiveSuggestionIdx(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (showSuggestions && activeSuggestionIdx >= 0 && suggestions[activeSuggestionIdx]) {
        const chosen = suggestions[activeSuggestionIdx];
        setQuery(chosen.topicName);
        setDebouncedQuery(chosen.topicName);
        setShowSuggestions(false);
        if (chosen.skillId) {
          setSelectedSkillId(chosen.skillId);
        } else {
          handleLaunchAiTopic(chosen.topicName, chosen.subjectId);
        }
      } else {
        setDebouncedQuery(query);
        setShowSuggestions(false);
      }
    }
  }

  const hasActiveFilters =
    Boolean(query.trim()) || category !== "all" || statusFilter !== "all" || quizOnlyFilter;

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
        {/* SECTION 1 — PAGE HEADER */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <PageHeader
            eyebrow={assessOnly ? "Assessment discovery" : "Learning discovery"}
            title={assessOnly ? "Test Your Understanding" : "Explore Computer Science"}
            description={
              assessOnly
                ? "Find concepts you can assess and measure what you know."
                : "Discover concepts, explore technologies, and find your next learning goal."
            }
          />
          <div className="flex flex-wrap items-center gap-2">
            {profile?.academicYear ? (
              <span className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                Year {profile.academicYear}
                {profile.semester ? ` · Sem ${profile.semester}` : ""}
              </span>
            ) : null}
            {assessOnly ? (
              <Link
                href="/explore"
                className="inline-flex min-h-9 items-center rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                Back to Explore
              </Link>
            ) : (
              <Link
                href="/explore?assess=1"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Assessment mode
              </Link>
            )}
          </div>
        </div>

        {/* SECTION 2 — GLOBAL TOPIC DISCOVERY */}
        <section
          aria-label="Global topic discovery"
          className="relative space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                  setActiveSuggestionIdx(-1);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onKeyDown={handleSearchKeyDown}
                placeholder="What would you like to learn today?"
                role="combobox"
                aria-label="What would you like to learn today?"
                aria-autocomplete="list"
                aria-controls="explore-suggestions"
                aria-expanded={showSuggestions && suggestions.length > 0}
                className="min-h-11 w-full rounded-xl border border-zinc-300 bg-white pl-10 pr-10 text-sm text-zinc-900 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-400"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setDebouncedQuery("");
                    setShowSuggestions(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}

              {/* Keyboard-navigable search suggestions */}
              {showSuggestions && suggestions.length > 0 ? (
                <ul
                  id="explore-suggestions"
                  role="listbox"
                  aria-label="Topic suggestions"
                  className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1.5 shadow-md dark:border-zinc-800 dark:bg-zinc-950"
                >
                  {suggestions.map((item, idx) => (
                    <li key={item.id} role="option" aria-selected={idx === activeSuggestionIdx}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setQuery(item.topicName);
                          setDebouncedQuery(item.topicName);
                          setShowSuggestions(false);
                          if (item.skillId) {
                            setSelectedSkillId(item.skillId);
                          } else {
                            handleLaunchAiTopic(item.topicName, item.subjectId);
                          }
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs ${
                          idx === activeSuggestionIdx
                            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                            : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                        }`}
                      >
                        <span className="font-medium">{item.topicName}</span>
                        <span className="text-[11px] opacity-70">
                          {item.kind === "curriculum" ? "Curriculum" : "Catalogue"} · {item.subtitle}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {query.trim().length >= 3 ? (
              <button
                type="button"
                onClick={() => handleLaunchAiTopic(query)}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Learn with AI Tutor
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              Search local catalogue concepts, curriculum topics, or enter any CS/technical topic to learn with AI Tutor.
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="font-medium text-zinc-800 underline underline-offset-4 dark:text-zinc-200"
              >
                Clear all filters
              </button>
            ) : null}
          </div>

          {/* Open-ended AI discovery banner when local catalogue has no match */}
          {debouncedQuery.trim().length >= 2 && filtered.length === 0 ? (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <p className="text-sm font-medium">
                  We couldn&apos;t find this in your current catalogue. You can still learn it using AI Tutor.
                </p>
                <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                  Start a fresh AI Tutor session for &ldquo;{debouncedQuery.trim()}&rdquo; with source discovery and visual explanations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleLaunchAiTopic(debouncedQuery)}
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Explore this topic with AI
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </section>

        {/* General Discovery Sections (hidden in focused Assessment Mode) */}
        {!assessOnly ? (
          <>
            {/* SECTION 3 — BROWSE BY LEARNING DOMAIN */}
            <section aria-label="Browse by learning domain" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">Browse by Learning Domain</h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Filter concepts by domain or jump directly into a subject area.
                  </p>
                </div>
                {category !== "all" ? (
                  <button
                    type="button"
                    onClick={() => setCategory("all")}
                    className="text-xs font-medium underline underline-offset-4"
                  >
                    Show all domains
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {domainCards.map((domain) => {
                  const Icon = DOMAIN_ICONS[domain.id] || Boxes;
                  const isActive = category === domain.id;
                  return (
                    <div
                      key={domain.id}
                      className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
                        isActive
                          ? "border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-900"
                          : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                            {domain.conceptCount} concepts
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold">{domain.name}</h3>
                        <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                          {domain.description}
                        </p>
                      </div>

                      <div className="space-y-2 border-t border-zinc-200 pt-2.5 dark:border-zinc-800">
                        <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {domain.sampleTopics.join(" · ")}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setCategory(isActive ? "all" : domain.id);
                            conceptsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium underline underline-offset-4"
                        >
                          {isActive ? "Clear domain filter" : "Browse domain"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* SECTION 6 & 7 — RECOMMENDED FOR YOU & RECENTLY EXPLORED */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section
                aria-label="Recommended for you"
                className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                  <h2 className="text-base font-semibold">Recommended For You</h2>
                </div>
                {recommendations.length > 0 ? (
                  <ul className="space-y-2.5">
                    {recommendations.map((rec) => (
                      <li
                        key={rec.topic}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            {rec.category}
                          </p>
                          <p className="text-sm font-semibold">{rec.topic}</p>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400">{rec.reason}</p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <Link
                            href={`/learn?topic=${encodeURIComponent(rec.topic)}&subject=${encodeURIComponent(rec.subjectId)}&auto=1`}
                            className="inline-flex min-h-9 items-center rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                          >
                            Start learning
                          </Link>
                          {rec.quizzable && rec.skillId ? (
                            <Link
                              href={`/assessment/${rec.skillId}`}
                              className="inline-flex min-h-9 items-center rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                            >
                              Assess
                            </Link>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                    Personalized recommendations appear here once you complete an assessment, select a target career, or study topics in AI Tutor.
                  </p>
                )}
              </section>

              <section
                aria-label="Recently explored"
                className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold">Recently Explored</h2>
                  {recentConcepts.length > 0 ? (
                    <Link
                      href="/learn?history=1"
                      className="text-xs font-medium underline underline-offset-4"
                    >
                      All sessions
                    </Link>
                  ) : null}
                </div>
                {recentConcepts.length > 0 ? (
                  <ul className="space-y-2.5">
                    {recentConcepts.map((item) => (
                      <li
                        key={item.sessionId}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold">{item.topic}</p>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400">
                            {item.level} · {item.hasLesson ? "Lesson saved" : "Session started"} ·{" "}
                            {item.updatedAt
                              ? new Date(item.updatedAt).toLocaleDateString()
                              : "Recent"}
                          </p>
                        </div>
                        <Link
                          href={`/learn?resume=${encodeURIComponent(item.sessionId)}`}
                          className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          Resume
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                    No saved AI Tutor sessions yet. Pick any concept below or search a new topic to start learning.
                  </p>
                )}
              </section>
            </div>
          </>
        ) : null}

        {/* SECTION 5 — SELECTED CONCEPT RELATIONSHIPS & PREREQUISITES */}
        {selectedSkill ? (
          <motion.section
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            aria-label={`Concept details for ${selectedSkill.name}`}
            className="space-y-4 rounded-2xl border border-zinc-300 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-950"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {SKILL_CATEGORY_LABELS[selectedSkill.category] || selectedSkill.category}
                </p>
                <h2 className="text-lg font-semibold">{selectedSkill.name}</h2>
                {selectedSkill.aliases?.length ? (
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    Aliases: {selectedSkill.aliases.join(", ")}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setSelectedSkillId(null)}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                Close details
              </button>
            </div>

            <div className="grid gap-4 text-xs sm:grid-cols-3">
              <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="font-semibold">Prerequisites</p>
                {selectedRelationships.prerequisites.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRelationships.prerequisites.map((pre) => (
                      <button
                        key={pre.id}
                        type="button"
                        onClick={() => setSelectedSkillId(pre.id)}
                        className="rounded-md border border-zinc-300 bg-white px-2 py-1 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800"
                      >
                        {pre.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-zinc-500 dark:text-zinc-400">No prerequisites required.</p>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="font-semibold">Builds Upon This</p>
                {selectedRelationships.unlocks.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRelationships.unlocks.map((next) => (
                      <button
                        key={next.id}
                        type="button"
                        onClick={() => setSelectedSkillId(next.id)}
                        className="rounded-md border border-zinc-300 bg-white px-2 py-1 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800"
                      >
                        {next.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-zinc-500 dark:text-zinc-400">No dependent concepts listed.</p>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="font-semibold">Related Concepts</p>
                {selectedRelationships.related.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRelationships.related.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => setSelectedSkillId(rel.id)}
                        className="rounded-md border border-zinc-300 bg-white px-2 py-1 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800"
                      >
                        {rel.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-zinc-500 dark:text-zinc-400">No other concepts in this domain.</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <Link
                href={`/learn?topic=${encodeURIComponent(selectedSkill.name)}&subject=${encodeURIComponent(
                  DOMAIN_METADATA[selectedSkill.category]?.subjectId || "web-development"
                )}&auto=1`}
                className="inline-flex min-h-9 items-center rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
              >
                Start learning
              </Link>
              {selectedSkill.quizzable ? (
                <Link
                  href={`/assessment/${selectedSkill.id}`}
                  className="inline-flex min-h-9 items-center rounded-lg border border-zinc-300 px-3.5 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  Take assessment
                </Link>
              ) : null}
            </div>
          </motion.section>
        ) : null}

        {/* SECTION 4 & 8 — DISCOVER CONCEPTS / ASSESSMENT GRID + FILTERS */}
        <section ref={conceptsRef} aria-label="Concept catalogue" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                {assessOnly ? "Available Assessments" : "Discover concepts"}
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Showing {filtered.length} of {skills.length} catalogue concepts
              </p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by domain"
                className="min-h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="all">All domains ({skills.length})</option>
                {Object.entries(SKILL_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by learning status"
                className="min-h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="all">All statuses</option>
                <option value="not-started">Not started</option>
                <option value="learning">Learning</option>
                <option value="needs-revision">Needs revision</option>
                <option value="demonstrated">Demonstrated</option>
              </select>

              {!assessOnly ? (
                <button
                  type="button"
                  onClick={() => setQuizOnlyFilter((prev) => !prev)}
                  className={`min-h-9 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    quizOnlyFilter
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                  }`}
                >
                  Has assessment
                </button>
              ) : null}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              actionHref={query.trim().length >= 3 ? "/learn?start=1&topic="+encodeURIComponent(query.trim().slice(0,120)) : undefined}
              actionLabel="Study this topic with AI Tutor"
              title="No matching catalogue concepts"
              description="Adjust your filters or explore this topic directly with AI Tutor."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((skill) => {
                const statusInfo = computeConceptLearningStatus(
                  skill,
                  studentSkillMap,
                  progress?.studentModel
                );
                const assessStats = skill.quizzable
                  ? getAssessmentStats(skill.id, progress?.assessments)
                  : null;
                const subjectId =
                  DOMAIN_METADATA[skill.category]?.subjectId || "web-development";

                return (
                  <article
                    key={skill.id}
                    className={`flex flex-col justify-between gap-4 rounded-xl border bg-white p-5 transition-colors dark:bg-zinc-950 ${
                      selectedSkillId === skill.id
                        ? "border-zinc-900 dark:border-zinc-100"
                        : "border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            {SKILL_CATEGORY_LABELS[skill.category] || skill.category}
                          </p>
                          <h3 className="mt-0.5 text-base font-semibold">{skill.name}</h3>
                        </div>
                        <SkillStatusBadge status={statusInfo.badgeStatus} />
                      </div>

                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        Status: <span className="font-medium">{statusInfo.label}</span>
                      </p>

                      {skill.prerequisites?.length ? (
                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                          Prerequisites:{" "}
                          {skill.prerequisites
                            .map((id) => skillMap.get(id)?.name || id)
                            .join(", ")}
                        </p>
                      ) : (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          No prerequisites
                        </p>
                      )}

                      {assessStats && assessStats.attemptCount > 0 ? (
                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                          Attempts: {assessStats.attemptCount} · Latest score:{" "}
                          <span className="font-medium">{assessStats.latestScore}%</span>
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                      <Link
                        href={`/learn?topic=${encodeURIComponent(skill.name)}&subject=${encodeURIComponent(subjectId)}&auto=1`}
                        className="inline-flex min-h-9 items-center rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                      >
                        Start learning
                      </Link>
                      {skill.quizzable ? (
                        <Link
                          href={`/assessment/${skill.id}`}
                          className="inline-flex min-h-9 items-center rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                        >
                          {assessStats?.attemptCount > 0 ? "Retake assessment" : "Take assessment"}
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedSkillId((prev) => (prev === skill.id ? null : skill.id))
                        }
                        className="ml-auto text-xs font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                      >
                        {selectedSkillId === skill.id ? "Hide map" : "Relationships"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </MotionConfig>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <LoadingState label="Loading concept catalogue..." />
        </main>
      }
    >
      <ExploreConceptsContent />
    </Suspense>
  );
}
