---
name: skillgraph-builder
description: Build the SkillGraph web app (Milestone 2 - Full Stack Frontend and AI-Powered Application) end to end with Next.js, React Context, Tailwind, REST APIs and one Gemini/OpenAI/Ollama AI feature. Use this skill whenever the task involves SkillGraph, the Milestone 2 assessment, resume skill extraction, career gap analysis, skill quizzes, learning roadmaps, step-by-step code visualizer lessons, or building any part of this project. Also use it when asked to continue, review, debug or verify the project against the assessment rubric. Read it fully before writing any code, and re-read the relevant phase before starting each phase.
---

# SkillGraph Builder

You are building **SkillGraph** for a college assessment. Your job is to produce a correct, rubric-complete, deployable base. You are NOT designing the UI yet.

Detailed schemas, formulas, API contracts, prompts and scripts are in `references/spec.md`. Read it before Phase 1 and consult it whenever a phase says "see spec".

---

## 1. What the project is

**Problem:** Students do not know which skills they have, which skills their target career needs, whether they truly understand them, or what to learn next.

**Solution (Milestone 2 slice):** a web app that

1. takes a student's skills (resume text with AI extraction, or manual entry),
2. lets them pick a target career,
3. computes a skill gap (plain code, never AI),
4. verifies selected skills with a short quiz (claimed vs verified),
5. generates a personalized, prerequisite-ordered roadmap (order by code, explanations by AI),
6. teaches supported topics through source-grounded, dynamically generated lessons,
7. tracks progress on a dashboard.

**Central objective:** do not just tell students what to learn. Identify what they do not understand, help them improve, and measure whether they improved. Keep the loop **Diagnose -> Teach -> Practice -> Re-measure** visible in the data model (store score history per skill).

## Updated long-term product vision

The final product is an interactive, visual CSE learning platform for first-year through final-year students, not only a skill-gap analyzer. The educational lifecycle is **Discover -> Understand -> Visualize -> Implement -> Experiment -> Practice -> Assess -> Master**.

**Current teaching architecture (authoritative):** never build the learning engine around predefined lesson or teaching-question datasets. Retrieve relevant authoritative source material, preserve attribution/freshness, and use the configured server-side AI provider to generate personalized lessons and feedback at request time. Current coverage is JavaScript through MDN only. If the provider or source is unavailable, show an explicit error/retry path; do not provide a hardcoded lesson fallback. Existing fixed assessment questions are retained only for the legacy quiz workflow. AI-generated visualization instructions must validate against schemas and are illustrative unless produced by an approved controlled interpreter; never execute arbitrary generated code.

Future subject content must be structured around subjects, chapters, concepts, objectives, original explanations, visual demonstrations, code walkthroughs, practice questions, assessments, prerequisites, progress, and source references. The content must support beginner-friendly teaching without limiting advanced technical depth.

Milestone 2 remains a real full-stack submission with a mandatory meaningful AI feature for resume skill extraction and personalized roadmap guidance. Existing profile, skills CRUD, career selection, gap analysis, quizzes, and roadmap requirements remain mandatory and must not be deprioritized.

For future coverage expansion, prioritize first-year concepts using programming fundamentals and basic data structures, but generate their teaching content dynamically from reviewed sources. Full CSE catalogue expansion belongs to Stages A–I in the spec and must not create fake or empty subject pages.

---

## 2. The assessment (copy of the requirements, treat as the source of truth)

Milestone 2: build a real-world problem-solving web application.

- Problem source: InPulse Portal problem statement OR a Product Hunt product (build your own version, do not copy). The user will tell you which one. If they have not, ask once and write the answer to `docs/DECISIONS.md`.
- **A. React/Next.js:** functional components, JSX, component architecture, props with destructuring, reusable components, conditional rendering, dynamic list rendering, routing and navigation.
- **B. State and communication:** `useState`, `useEffect`, event handling, objects and arrays in state, component communication, controlled form components, form handling and validation, React Context API (`createContext`, Provider, `useContext`) to avoid prop drilling.
- **C. Tailwind CSS:** clean usable interface, Flexbox and Grid layouts, reusable UI elements (cards, forms, buttons, navigation), works on desktop and mobile.
- **D. API integration:** REST APIs with Fetch or Axios, display dynamic data, loading and error handling, CRUD where applicable.
- **E. AI integration:** at least one meaningful AI feature using OpenAI, Google Gemini or Ollama. A bare chatbot is not enough. The feature must solve a specific problem.
- **Submission:** GitHub repo link, live deployed link, screenshots. **Never commit API keys.** Use environment variables.

Create `docs/REQUIREMENTS.md` in Phase 0 containing every bullet above as a checkbox with a column "Where implemented (file path)". Update it at the end of every phase. A requirement without a file path is not done.

---

## 3. Locked decisions (do not change without asking the user)

| Topic | Decision |
|---|---|
| Framework | Next.js (App Router) + JavaScript + React + Tailwind CSS |
| Backend | Next.js Route Handlers under `src/app/api/*`. No FastAPI, no separate server |
| Database | **None.** Persistence through `src/lib/storage.js` wrapping `localStorage`. The wrapper is the only file that touches `localStorage`, so a DB can replace it later |
| AI provider | Google Gemini by default (key in `GEMINI_API_KEY`). Keep `src/lib/aiClient.js` provider-agnostic so OpenAI or Ollama can be swapped by env var |
| UI | **Default Next.js and plain Tailwind only.** No design system, no component library, no animations, no custom fonts, no colour theming. Semantic HTML (`<main>`, `<nav>`, `<table>`, `<button>`, `<pre>`, `<ul>`). Layout with Flex/Grid and responsive classes only. A later phase will restyle |
| Correctness | Gap analysis, scoring, quiz correctness, roadmap ORDER and lesson traces are deterministic code or data. The LLM never decides them |
| LLM role | Extract skills and roadmap guidance with documented deterministic fallbacks; generate source-grounded lessons and feedback dynamically with no hardcoded teaching fallback |
| Scope | Existing careers, skills, and quiz remain; dynamic teaching coverage expands only with reviewed authoritative connectors |

If you feel tempted to add styling, animation, a database, auth, or extra features, stop and add it to `docs/FUTURE_WORK.md` instead.

---

## 4. Operating rules (how you work, so no detail is lost)

1. **Read before write.** Read this file, then `references/spec.md`, then inspect the repo state (`git status`, file tree, `docs/PROGRESS.md`).
2. **Keep three living docs** in `docs/` and update them as you go:
   - `REQUIREMENTS.md`: rubric checklist with file paths (section 2).
   - `DECISIONS.md`: every choice you made that the user did not specify, with a one-line reason.
   - `PROGRESS.md`: per phase, status, what was built, what was verified, open issues. A new agent session must be able to resume from this file alone.
3. **Work phase by phase** (section 6). Do not start a phase until the previous phase's exit criteria pass.
4. **Verify, do not assume.** After each phase run `npm run lint` and `npm run build`, then run the dev server and exercise the feature in the browser or with `curl`. Report real results. Never claim something works without running it.
5. **Never invent data silently.** Preserve source attribution for dynamic teaching. Skills, career weights and the legacy quiz remain documented data; do not add static lesson or teaching-question datasets.
6. **Small commits.** One commit per meaningful unit, message format `phase-N: what changed`. Never commit `.env*` (except `.env.example`).
7. **Ask only when blocked.** Prefer a documented assumption in `DECISIONS.md` over a question. Ask when the choice changes the architecture, the cost, or the user's submission (for example which problem statement).
8. **No scope creep.** Anything not in section 1 goes to `FUTURE_WORK.md`.
9. **Fail visibly and safely.** Every AI call and fetch needs loading/error/retry handling. Resume extraction and roadmap text may use their established deterministic fallbacks; source-grounded lesson generation must return an explicit error rather than a hardcoded answer.
10. **Explain as you build.** The student must be able to explain every file in a viva. Keep code simple, well-structured (with JSDoc comments for shapes where helpful), and commented where the logic is not obvious. Prefer clarity over cleverness.

---

## 5. Skills you must apply (competency checklist)

Use these as the standards for your own output.

**Next.js and React**
- App Router: `src/app/` pages, nested and dynamic routes (`[skill]`), `layout.js` with a shared nav, `loading.js` and `error.js` where useful.
- Mark components `"use client"` only when they use state, effects, context, or browser APIs. Keep the rest as server components.
- Props are destructured in the function signature (with JSDoc comments or schema checks where helpful).
- Lists use stable `key`s (ids, never array index when items can reorder).
- Reusable components in `src/components/` (Button, Card, FormField, SkillBadge, ProgressBar, LoadingState, ErrorState, EmptyState). They must be used in at least two places each, otherwise they are not "reusable".

**State and Context**
- `SkillContext` and `RoadmapContext` created with `createContext`, a Provider component, and a custom hook (`useSkills`, `useRoadmap`) that wraps `useContext` and throws if used outside the provider.
- Reducers are optional. If used, still expose simple action functions.
- **Hydration rule:** never read `localStorage` during render. Read it in `useEffect` after mount, keep a `hydrated` boolean in context, and render a loading state until `hydrated` is true. Write back in an effect or in the action function.
- Objects and arrays in state are updated immutably (spread, `map`, `filter`).

**Forms**
- Controlled inputs (`value` + `onChange`), validation on submit and on blur, visible error text tied to the field, disabled submit while invalid or submitting.
- Required validations: empty, duplicate, length limits, allowed enum values, resume text minimum length.

**API and data**
- Route Handlers return structured JSON and correct status codes (200, 400, 422, 429, 500, 502).
- Client uses a single `src/lib/api.js` with `fetch` wrappers that throw structured `ApiError` errors. Components never call `fetch` inline.
- Validate request bodies on the server. Validate AI output on the server with the same schemas (see spec). Never trust model JSON.

**AI engineering**
- Prompts live in `src/lib/prompts.js`. Output is requested as JSON and parsed defensively (strip code fences, `try/catch`, schema check).
- Constrain to taxonomy ids: the model may only return skill ids present in `src/data/skills.json`. Drop and log anything else.
- Keys stay on the server. The browser never sees `GEMINI_API_KEY`.
- Add a timeout, bounded cache, and explicit rate-limit/error handling. Keep existing deterministic fallbacks only for resume extraction and roadmap text; dynamic teaching must not silently substitute static content.
- Strip emails, phone numbers and URLs from resume text before sending it to a provider.

**Security and hygiene**
- `.gitignore` includes `.env*` except `.env.example`. After creating the repo, scan history: `git log -p | grep -i "api_key"` must find nothing real.
- Do not render AI or user text with `dangerouslySetInnerHTML`.
- Do not execute user-submitted or AI-generated code anywhere. Current visualization frames are illustrative, not actual execution; a future controlled interpreter requires a separate architecture approval.

**Content and pedagogy**
- Quiz distractors represent real misconceptions, each tagged with the misconception it tests (see spec).
- Dynamic lessons and teaching questions are generated from retrieved source material. Do not use the historical static-trace recipe below as the teaching engine; actual traces require a controlled interpreter and must not be fabricated.

---

## 6. Build phases and exit criteria

Do the phases in order. Each phase ends with: lint and build pass, feature exercised manually, `PROGRESS.md` and `REQUIREMENTS.md` updated, commit made.

### Phase 0: Project setup
- Existing Next.js App Router project using JavaScript, Tailwind CSS, ESLint, `src/` directory, and import alias `@/*` -> `./src/*`.
- Create folders from the structure in spec section 1 (`src/components/`, `src/context/`, `src/data/`, `src/lib/`, `scripts/`, `tests/`). Create `.env.example` (placeholders only), confirm `.gitignore` ignores `.env.local` while allowing `.env.example`.
- Create `docs/` with the three living docs plus `FUTURE_WORK.md` and `CONTENT_REVIEW.md`.
- Add a root `README.md` skeleton (see spec section 12).
- **Exit:** `npm run dev` serves the default page, `npm run lint` and `npm run build` pass, `docs/REQUIREMENTS.md` lists every rubric item unchecked.

### Phase 1: Data and domain logic (no UI)
- Write `src/data/skills.json` (about 40 skills with `id`, `name`, `category`, `aliases`, `prerequisites`), `src/data/careers.json` (2 or 3 careers with weighted required skills), `src/data/questions.json` (5 questions for each of 8 to 10 skills).
- Write `src/lib/types.js` (JSDoc typedefs/constants) and `src/lib/schemas.js` (runtime validation, Zod recommended).
- Write pure functions with unit tests (Vitest or Jest): `src/lib/gapAnalysis.js`, `src/lib/scoring.js`, `src/lib/graph.js` (cycle check, topological ordering), `src/lib/sanitize.js` (strip PII), `src/lib/matchSkills.js` (alias and fuzzy matching).
- Write `scripts/validateData.js` (run with `node scripts/validateData.js`) that fails on: unknown prerequisite ids, cycles, careers referencing missing skills, weights outside 0 to 1, questions whose answer index is out of range, fewer than 5 questions for a quizzable skill, lessons referencing missing skills.
- **Exit:** `npm run validate-data` and `npm test` pass. The tests cover each gap category, scoring edge cases, cycle detection, and PII stripping.

### Phase 2: Storage, Context, layout
- `src/lib/storage.js` (safe get/set/remove with try/catch, a schema `version` key, safe fallback on corrupt JSON).
- `SkillContext`, `RoadmapContext`, `AppProviders` under `src/context/`, wired into `src/app/layout.js`.
- Shared layout with a `<nav>` linking all routes and a visible link to each page.
- **Exit:** state survives a page refresh, no hydration warnings in the console, corrupt localStorage does not crash the app.

### Phase 3: Profile and skills CRUD
- Route `/profile`: list skills (Read), add skill form (Create), edit level (Update), delete (Delete), each with validation and empty state.
- Each skill has `source` (`manual` or `resume`), `level` (`beginner|intermediate|advanced`), and `verified` data (filled later by quizzes).
- **Exit:** all four CRUD operations work, duplicate and empty input are rejected with messages, mobile width shows no horizontal scroll.

### Phase 4: Careers and gap analysis
- `GET /api/careers`, `GET /api/skills` read from the JSON files. Client pages fetch them with loading and error states (this is the REST/dynamic-data requirement).
- Route `/careers` (select a career, stored in `SkillContext`), route `/gap-analysis` (grouped lists: have, partial, missing, with weights and readiness percentage).
- **Exit:** the numbers match hand calculations for at least two test profiles (record them in tests).

### Phase 5: Assessment (quiz)
- `GET /api/questions/[skill]` returns questions **without** the answer or misconception fields. `POST /api/assessment/score` accepts answers, scores on the server, and returns per-question correctness, the score, and the confidence label.
- Route `/assessment/[skill]`: one question per screen or a simple list, controlled radio inputs, review screen, result screen. Store the attempt in `SkillContext` (append to `history`, never overwrite).
- Misconception feedback comes from data, not from AI (AI explanation is Phase 6, optional).
- **Exit:** a score of 70 percent or higher with 5 or more questions marks the skill **verified**, a lower score marks it **needs work**, history accumulates, retaking creates a new attempt using a different question set when available.

### Phase 6: AI features
- `src/lib/aiClient.js` with a single `generateJSON({ system, prompt, schema, cacheKey, timeoutMs })` function, provider switch by env var, timeout, retry, cache.
- `POST /api/extract-skills` (primary AI feature): sanitize, call model, validate against taxonomy, return `{ skills, droppedCount, usedFallback }`. Fallback: deterministic alias matching with `matchSkills.js`.
- Resume step on `/profile`: textarea (and `.txt` upload), "Extract" button, a **review list** where the user ticks or unticks extracted skills before they are saved. Never auto-save AI output.
- `POST /api/roadmap`: input is career id, verified, partial, and missing skill ids. **Order is computed in code** (topological order with weight priority). The AI only adds `why` and `tip` strings per step. If AI fails, use templates from `src/lib/fallbacks.js`.
- Optional: `POST /api/explain-mistake` and `POST /api/examples` (career-specific real-world uses for a lesson).
- **Exit:** with no API key set, every AI route still returns a usable fallback response and the UI says that a fallback was used. With a key, outputs validate against schema. Tests mock the provider.

### Phase 7: Roadmap and progress
- Route `/roadmap`: ordered steps with status (`todo`, `in-progress`, `done`), mark complete, remove, reorder not required. Each step links to its lesson and its quiz.
- Persist in `RoadmapContext`. Completing a lesson plus a passing re-quiz is recorded as an **improvement event** (before score, after score).
- **Exit:** CRUD on roadmap items works, refresh persists, regenerating the roadmap does not delete completed steps.

### Phase 8: Visual lessons
- Build the trace pipeline first (spec section 9): `scripts/tracer.py`, checkpoint mapping, output to `src/data/lessons/<skill>.json`, validation in `validateData.js`.
- Five lessons: loops, arrays, bubble sort, binary search, recursion. Languages: Python (real trace), JavaScript, Java, C++ (line mapping, same checkpoints).
- Route `/learn/[skill]`: language tabs, `CodePanel` (`<pre>` with the current line marked using a prefix like `>`), `VariableTable` (`<table>`), `ArrayView` (a flex row of bordered `<div>`s with index labels and pointer labels), `CallStackView` (an ordered list), Next/Back/Reset buttons driven by `stepIndex` in `useState`, optional auto-play via `useEffect` with `setInterval` and cleanup.
- Predict-then-watch: playback pauses at `predict.atStep`, the student answers, then the answer is revealed. Store correct or incorrect in `RoadmapContext`.
- Real-life section from `realLife` data: analogy, used-in list, mini project.
- Skills without a custom visual show the real-life section and links only.
- **Exit:** every checkpoint in every language maps to an existing line, stepping forward and backward never crashes at the ends, the validator proves each trace is consistent (see spec section 9.6).

### Phase 9: Dashboard
- Route `/dashboard`: career readiness percentage (labelled "technical readiness", never "job ready"), counts of claimed, verified and needs-work skills, roadmap progress, lessons completed, predict accuracy, and improvement events (before and after scores).
- **Exit:** every number is derived from context state and matches a hand check.

### Phase 10: Hardening
- Walk through the whole flow on a clean browser profile, then on a 375 px wide viewport.
- Test failure paths: API key missing, network offline, AI returns invalid JSON, AI returns unknown skill ids, localStorage full or disabled, empty resume text, very long resume text (truncate at a documented limit).
- Accessibility basics: every input has a `<label>`, buttons are real buttons, headings are in order, focus is visible (browser default), errors use `role="alert"`.
- Remove unused code, run lint, tests, `npm run validate-data`, build.
- **Exit:** zero console errors on all routes, `docs/REQUIREMENTS.md` fully checked with file paths.

### Phase 11: Deployment and submission
- Push to GitHub (public or as instructed). Confirm no secrets in history.
- Deploy to Vercel, add `GEMINI_API_KEY` (and provider vars) in Vercel environment settings, redeploy, and test the live URL on a phone-sized viewport.
- Finish `README.md`: problem, solution, features, rubric mapping, tech stack, setup steps, environment variables, architecture notes, limitations, future work, how SkillGraph differs from the chosen InPulse or Product Hunt source.
- Produce the screenshot list (spec section 12) and tell the user which pages to capture. If you can run a headless browser, capture them into `docs/screenshots/`.
- **Exit:** the user has the repo link, the live link, and the screenshot set.

---

## 7. Definition of done (final gate)

All must be true. Report each with evidence.

- [ ] Every rubric bullet in `REQUIREMENTS.md` has a file path and a manual check.
- [ ] The full user flow works: add skills (manual and resume), pick career, view gap, take quiz, view roadmap, open a lesson, complete a step, see dashboard.
- [ ] The app works with the AI key removed (fallbacks visible and labelled).
- [ ] `npm run lint`, `npm test`, `npm run validate-data`, `npm run build` all pass.
- [ ] No secret in the repo or its history. `.env.example` is present.
- [ ] Context API is used for shared state and there is no prop drilling deeper than two levels.
- [ ] All data fetches have loading and error states.
- [ ] CRUD exists for skills and roadmap items.
- [ ] The live deployment loads, and AI works there.
- [ ] `FUTURE_WORK.md`, `DECISIONS.md`, `CONTENT_REVIEW.md` and `PROGRESS.md` are current.
- [ ] No styling beyond default Next.js and functional Tailwind layout classes.

---

## 8. Known gaps and how this plan closes them

| Gap | Required handling in code or docs |
|---|---|
| Too few questions give false precision | Show a confidence label. Minimum 5 questions per verified score |
| Students memorize the quiz | Keep a pool of more than 5 questions for each skill where possible and sample 5 per attempt, store attempt history |
| Resume claims are unreliable | Two states, **claimed** and **verified**, always shown separately |
| LLM hallucination | Taxonomy-constrained, schema-validated output, user review step, fallbacks |
| LLM judging correctness | Forbidden. Tests and data decide correctness |
| Learner cheating with an external AI | Document as a limitation. Position the tool as low-stakes self-assessment |
| "Job ready" or career-ready overclaim | Use "Coverage of Required Skills Verified" and show underlying counts; state limits in the README |
| Career weights are invented | Mark them as assumptions in `DECISIONS.md`. Future work: derive them from job postings |
| Prerequisite graph correctness | Validate acyclic in code, list as needing faculty or senior review in `CONTENT_REVIEW.md` |
| No control group, so no causal claim | State plainly in the README that improvement events show association only |
| Skill decay | Store `lastVerifiedAt`. Show it. Re-check prompts are future work |
| Visual lessons must not mislead | Traces come from real execution. Wrong line maps are caught by the validator |
| Language-specific topics (OOP, closures, pointers) cannot reuse the algorithm trace | Show analogy, real-life section and an external link only. List as future work |

---

## 9. Communication format with the user

At the end of each phase, report in this shape:

1. **Done:** what was built (file paths).
2. **Verified:** commands run and what you observed.
3. **Assumptions:** anything added to `DECISIONS.md`.
4. **Needs review:** content flagged in `CONTENT_REVIEW.md`.
5. **Next:** the next phase and anything you need from the user.

Keep it short. Do not paste whole files unless asked.

---

## 10. Things you must not do

- Do not use a database, auth library, or state library (Redux, Zustand). Context is required by the rubric.
- Do not add UI libraries, icons, fonts, animation libraries or theming.
- Do not let the model generate quiz answers, gap results, scores, roadmap order or lesson traces at runtime.
- Do not call an AI provider from client code.
- Do not skip tests for the pure logic in `src/lib/`.
- Do not hand-write step traces.
- Do not mark a phase complete without running it.
- Do not leave TODOs without a matching entry in `PROGRESS.md`.
