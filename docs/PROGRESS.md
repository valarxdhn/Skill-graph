# SkillGraph — Build Progress

## Current status (updated after dynamic teaching implementation)

The original numbered phases and prior phase reports below are historical records; they do
not describe the current full product status. Phases 0–6 remain implemented. A dynamic
AI-teaching vertical slice is also implemented at `/learn` and in `/api/knowledge`,
`/api/teach`, and `/api/teach/feedback`. It retrieves official MDN JavaScript documentation,
attributes and freshness-tracks sources, generates strict-schema lessons and feedback with
the configured provider, adapts requested depth using persisted mastery summaries, and
renders validated illustrative visualizations. No lesson is substituted when source/AI
generation fails.

The current connector is JavaScript/MDN only. Visual frames are not actual program execution.
Source caches and request limits are process-local. Final validation for this resumed task
must be recorded below after the current lint, test, build, data validation, and diff checks.

## Master product direction

SkillGraph is evolving from a skill-gap analyzer into an interactive visual CSE learning platform for first-year through final-year students. The long-term learning lifecycle is Discover, Understand, Visualize, Implement, Experiment, Practice, Assess, and Master.

Existing numbered phases and completed implementations remain intact. The expanded roadmap uses Stages A–I and is documented in `docs/FUTURE_WORK.md` and the skill specification. No Stage is authorized for implementation until a separate phase prompt is approved.

### Stage A–I mapping

| Stage | Scope | Existing numbered-phase relationship |
|---|---|---|
| A — Learning Platform Foundation | Subject, chapter, concept, reference and lesson schemas | Partial foundation from Phases 0–2; catalogue expansion is future |
| B — Learning Workspace | Concept pages, explanations, code walkthroughs and navigation | Future; profile/skills routing from Phases 3–4 provides supporting UX |
| C — Visual Learning Engine | Reusable visualizations and trace-based lessons | Structured illustrative visualization exists in the dynamic-teaching slice; actual execution traces remain future work |
| D — Programming Practice | Coding exercises, debugging and execution traces/playground | Phase 5 assessments provide only quiz practice; playground is deferred |
| E — Knowledge Assessment | Topic quizzes and progression assessments | Primarily Phase 5; implemented |
| F — Academic Learning | Chapter revision, viva, exam and verified syllabus support | Future; no verified syllabus mappings |
| G — Personalized Learning | Weak concepts, prerequisites, revision and recommendations | Partially represented by Phases 2, 5, 7 and 9 data; UI/logic future |
| H — Advanced CSE | OS, networks, compiler, AI/ML, distributed systems and system design | Future |
| I — Career Development | Placement, interviews, DSA, projects and career roadmaps | Phases 4, 6–7 and 9 |

## Phase 0: Project Setup & Foundation — Complete

### What was done
- **Instructions aligned to JavaScript & `src/`:** Updated `.agent/skills/skillgraph-builder/SKILL.md` and `.agent/skills/skillgraph-builder/references/spec.md` to use JavaScript (`.js`), `node scripts/validateData.js`, JSDoc + Zod schemas, and the `src/` directory layout.
- **Configuration inspected & corrected:**
  - Updated `.gitignore` to add `!.env.example` so `.env.local` stays ignored while `.env.example` can be committed.
  - Created `.env.example` with placeholder environment variables (`AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `OPENAI_API_KEY`, `OLLAMA_BASE_URL`).
  - Removed `next/font/google` (`Geist` / `Geist_Mono`) from `src/app/layout.js` and cleaned up `src/app/globals.css` so builds succeed offline and follow the no-custom-fonts rule.
- **Project structure established:**
  - Created `src/components/{ui,profile,careers,gap,quiz,roadmap,learn}`, `src/context/`, `src/data/lessons/`, `src/lib/`, `scripts/`, and `tests/`.
  - Added `.gitkeep` files so the empty scaffold directories survive a clone.
  - Created `docs/` with `REQUIREMENTS.md`, `DECISIONS.md`, `PROGRESS.md`, `FUTURE_WORK.md`, and `CONTENT_REVIEW.md`.
- **Branding and documentation cleanup:**
  - Replaced the default create-next-app landing page in `src/app/page.js` with a static SkillGraph introduction, learning-loop overview, planned features, and build status. It links only to on-page sections so there are no dead routes.
  - Rewrote `README.md` with the problem, solution, stack, setup, environment variables, architecture, limitations, and future work.
  - Removed unused default assets (`public/next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`).
  - Committed the Phase 0 files (`.env.example`, `docs/`, and scaffold changes) so a fresh clone contains them.

### Verification
- `npm run lint`: Passed
- `npm run build`: Passed
- `npm run dev`: Verified serving on `http://localhost:3000`
- Landing page renders with no external template links and no dead routes.

### Open Issues / Blockers
- None for Phase 1.

---

## Phase 1: Data and Domain Logic (No UI) — Complete

### What was done
- **Dependencies & test config:** Installed `zod` and `vitest`, added `test` and `validate-data` scripts to `package.json`, and created `vitest.config.mjs` with `@/*` alias mapping.
- **Datasets (`src/data/`):**
  - `src/data/skills.json`: 45 skills across 8 categories with aliases, DAG prerequisites, `quizzable` (9 skills), and `visualLesson` (5 skills) flags (`reviewed: false`).
  - `src/data/careers.json`: 3 careers (`full-stack-developer`, `ai-data-engineer`, `backend-developer`) with 16–18 weighted required skills each (`source: "assumption"`, `reviewed: false`).
  - `src/data/questions.json`: 54 multiple-choice questions (6 per quizzable skill) with 4 options, misconception tags on every distractor, difficulty mix, and explanations (`reviewed: false`).
- **Domain modules (`src/lib/`):**
  - `types.js`, `schemas.js`, `scoring.js`, `gapAnalysis.js`, `graph.js`, `sanitize.js`, `matchSkills.js` (all pure JavaScript, UI-independent).
- **Validation & tests:**
  - `scripts/validateData.js` validates schemas, prerequisite integrity, cycle detection, career references, question counts/misconceptions, and lesson contracts.
  - `tests/*.test.js` (7 files) covering domain calculations, schema contracts, data integrity, and matching/sanitization boundaries.

### Verification
- `npm run validate-data`: Passed (`45 skills, 3 careers, 54 questions, 0 lessons`)
- `npm test`: Passed (`7` test files, `26` tests)
- `npm run lint`: Passed (exit code `0`)
- `npm run build`: Passed (exit code `0`)

---

## Phase 2: Application Architecture — Complete

### Implemented
- Centralized `AppContext` state and `useApp()` hook, with profile, claimed/verified student skills, assessment records, roadmap task progress, and validated actions.
- Versioned `skillgraph:v1` localStorage layer with schema validation, version-zero migration, safe defaults, and explicit load/save/clear errors.
- Standard API response helpers, client API service, and read-only skills, careers, and answer-safe questions Route Handlers.
- Minimal home-page architecture panel for profile edits, career selection, skill add/remove, API loading/retry, and progress visibility.
- Added unit coverage for storage, state transitions, API helpers, API routes, and client request behavior.

### Verification
- `npm run lint`: Passed.
- `npm test`: Passed (`12` test files, `47` tests).
- `npm run validate-data`: Passed (`45 skills, 3 careers, 54 questions, 0 lessons`).
- `npm run build`: Passed; Next.js generated the home page and all three API routes.
- `git diff --check`: Passed (Git reported only LF-to-CRLF conversion notices).
- Manual browser checks: Home page loaded; profile, career selection, and student skill add/remove persisted after refresh; skills and careers APIs returned data; questions API omitted answer metadata; invalid question IDs returned an error; no hydration warnings or unexpected browser console errors were observed. A simulated skills-request failure displayed the error state, and retry succeeded; the intentionally aborted request produced the expected browser network-error event.

### Remaining
- At the end of Phase 2, the complete student workflow, AI integrations, resume parsing, assessment UI, roadmap generation, and dashboard remained out of scope. The student workflow is implemented in Phase 3; AI and later learning features remain deferred.

### Next Phase
- The Phase 3 recommendation to add profile/skill management, career selection, and deterministic analysis was implemented below.

---

## Skill Phases 3 and 4: Profile, Skills, Careers & Gap Analysis — Completed Together

### Implemented
- `/profile`: create, view, edit, validate, and persist the existing profile fields; includes career choice and existing creation/update timestamps.
- `/skills`: browse all existing catalogue skills, search names and aliases, filter categories/statuses, add a self-rated student record, update ratings and allowed self-reported statuses, and confirm skill removal.
- Skill summary counts derive from actual student records and assessment history. Duplicate skill records are rejected, and users cannot manually promote a record to verified.
- `/careers`: browse existing careers and their requirement names/categories, select or clear a target career, and retain the selection via `AppContext`.
- `/analysis`: use the existing Phase 1 readiness and gap logic to show a weighted readiness score, strong/developing/missing/unverified requirements, and prerequisite-ordered priorities.
- Shared responsive navigation and reusable headers, status messages, empty/loading states, badges, statistics, and skill cards.
- No new dependencies, storage version, dataset records, or AI behavior were introduced.

### Decisions and limitations
- Self-ratings 1–2 map to beginner, 3 to intermediate, and 4–5 to advanced solely to adapt the Phase 2 model to Phase 1 scoring. Self-ratings do not verify skills.
- Valid assessment history requires at least five questions; 70% is the existing pass threshold.
- Career weights remain unreviewed assumptions. No college/institution field or fabricated skill descriptions were added.
- Profile and skill data remain in unencrypted, browser-local `localStorage`; students should not store sensitive information.

### Verification
- `npm run lint`: Passed.
- `npm test`: Passed (14 test files, 59 tests).
- `npm run validate-data`: Passed (`45 skills, 3 careers, 54 questions, 0 lessons`).
- `npm run build`: Passed in a clean isolated copy outside OneDrive due a Windows EPERM issue deleting read-only/junction-like `.next` route output in the active OneDrive directory.
- `git diff --check`: Passed.
- Manual browser workflow: Profile create/edit/cancel/persistence, career selection/persistence, skill add/update/remove/search/alias-filter/empty-filter states, and gap analysis classifications passed with no console errors.
- Manual responsive checks: Desktop/tablet/mobile navigation was checked. The 375px skills form had intrinsic width overflow and was corrected to use `w-full min-w-0` on skill and rating controls. Final production retest passed at 375px: the page and skill form both matched the 360px content viewport with no horizontal overflow, search/empty states worked, and no console errors were observed.

### Remaining
- AI integrations, resume parsing, roadmap generation, visual lessons, authentication, synchronization, and dashboard are not implemented. Assessment UI was subsequently implemented in Skill Phase 5.

---

## Skill Phase 5: Assessment — Complete

### Scope
- Add the answer-safe questions API, server-side assessment scoring, controlled quiz UI, attempt history, retake question selection, status transitions, and improvement events.

The next completed skill phase after this work is **Skill Phase 6**. No future phase will be started before approval.

### Verification
- `npm run lint`: Passed.
- `npm test`: Passed (14 test files, 62 tests).
- `npm run validate-data`: Passed (`45 skills, 3 careers, 54 questions, 0 lessons`).
- `npm run build`: Passed; Next.js generated the assessment route and `/api/assessment/score`.
- `git diff --check`: Passed.
- Real browser: `/assessment/sql` loaded five controlled radio questions; review, failed submission, needs-work result, retake, passing result, verified status, attempt history, and improvement events were observed.
- A second passing attempt was persisted and updated the SQL status to `verified`; no unexpected console errors remained after the route Suspense and service fixes.

### Completed in Phase 5
- `GET /api/questions/[skillId]` now supports `count` and `exclude`, validates quizzable skills, and never exposes answer or misconception metadata.
- `POST /api/assessment/score` validates submissions and scores answers on the server using `PASS_PERCENT = 70` and `MIN_QUESTIONS = 5`.
- `/assessment/[skill]` provides questions, review, result, misconception feedback, retake, confidence, and status presentation.
- Attempts append to progress history and never replace it.
- Retakes prefer questions not used by the latest attempt where available.
- Latest valid attempts set `verified` or `needs-work`; second valid attempts create improvement events.

### Next skill phase
- **Skill Phase 6: AI features** is next only after approval.

## Skill Phase 6 and Roadmap: Complete

Implemented resume skill extraction, provider-agnostic server-side AI calls, deterministic
resume fallback matching, a reviewed extraction workflow on `/profile`, deterministic
prerequisite-aware roadmap generation, persistent roadmap task completion, and the
derived `/dashboard` progress summary.

### Verification
- `npm run lint`: Passed.
- `npm test`: AI and roadmap route coverage added and passing.
- `npm run validate-data`: Passed.
- `npm run build`: Pending final production verification.

## Dynamic AI teaching vertical slice

Implemented following the AI-native teaching architecture in
[`AI_TEACHING_ARCHITECTURE.md`](AI_TEACHING_ARCHITECTURE.md). It is incremental and does not
replace existing assessments, roadmap, resume extraction, or numbered phases.

- MDN-only official source search/retrieval, URL allowlisting, relevance evaluation,
  bounded extraction, deduplication, attribution, freshness/hash metadata, and process-local
  caching.
- Runtime-generated lessons and source-grounded feedback through the existing Gemini,
  OpenAI, or Ollama adapter; strict schemas, bounded requests, provider/source errors, and
  no hardcoded lesson fallback.
- Question-first workflow; bounded learner history informs next lesson depth; mastery
  advancement applies a deterministic threshold to structured formative feedback.
- Structured visualization instructions are schema-validated and rendered by reusable
  components. They are labeled illustrative; arbitrary generated code is never run.
- Tests cover retrieval, schemas, provider handling, routes, app state, and storage.

Scope still outstanding: more official sources and languages, production-shared cache and
rate limits, actual traces via an approved isolated interpreter, live-provider/browser
verification, deployment, and broader CSE coverage.

### Verification

- `npm run lint`: passed.
- `npm test`: passed (18 files, 83 tests).
- `npm run validate-data`: passed (45 skills, 3 careers, 54 legacy assessment questions).
- `npm run build`: passed; `/learn` and all teaching/source API routes are in the production build.
- Production smoke test: `/learn` returned 200; `/api/knowledge?topic=JavaScript%20arrays`
  retrieved and attributed MDN's “Arrays” page; `/api/teach` without configured credentials
  returned the explicit `503 AI_NOT_CONFIGURED` response.
- `git diff --check`: passed.
- Live configured-provider generation and real code execution were not tested or claimed.
