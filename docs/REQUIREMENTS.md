# SkillGraph — Assessment Requirements Checklist

Every rubric item from `.agent/skills/skillgraph-builder/SKILL.md` (Section 2) must have a file path and manual verification before final submission.

## Problem Source

- [x] Problem source confirmed (Independent product concept: SkillGraph) — documented in `docs/DECISIONS.md`

## Phase 1: Data and Domain Foundation

| Requirement | Done | Where implemented |
|---|---|---|
| JavaScript-only domain modules and JSDoc model definitions | [x] | `src/lib/types.js`, `src/lib/` |
| Zod schemas for datasets and persisted/API contracts | [x] | `src/lib/schemas.js` |
| Interconnected skill, career, and quiz seed data | [x] | `src/data/skills.json`, `src/data/careers.json`, `src/data/questions.json` |
| Deterministic scoring, gap analysis, graph, sanitization, and skill matching | [x] | `src/lib/` |
| Cross-file dataset validation and unit tests | [x] | `scripts/validateData.js`, `tests/` |

## Phase 2: Application Architecture

| Requirement | Done | Where implemented |
|---|---|---|
| App Context for profile, student skills, career, and progress | [x] | `src/context/AppContext.jsx`, `src/hooks/useApp.js` |
| Hydration-safe, versioned localStorage persistence | [x] | `src/lib/storage.js`, `src/context/AppContext.jsx` |
| Standard API response helpers and read-only data routes | [x] | `src/lib/apiResponse.js`, `src/app/api/` |
| Questions API excludes answer and misconception metadata | [x] | `src/app/api/questions/[skillId]/route.js` |
| Centralized client API service with loading/error handling | [x] | `src/services/api.js`, `src/components/common/ArchitectureDemo.jsx` |
| Minimal architecture verification UI | [x] | `src/components/common/ArchitectureDemo.jsx` |
| Unit tests for state, storage, service, and route behavior | [x] | `tests/` |

## Phase 3: Student-facing Workflow

| Requirement | Done | Where implemented |
|---|---|---|
| Create, view, edit, validate, and persist the student profile | [x] | `src/app/profile/page.js`, `src/lib/schemas.js`, `src/context/AppContext.jsx`, `src/lib/storage.js` |
| Browse, search by name/alias, and filter the existing skill catalogue | [x] | `src/app/skills/page.js`, `src/lib/skillCatalog.js` |
| Add, rate, update, and remove student skills without changing master data | [x] | `src/components/common/SkillCatalogCard.jsx`, `src/context/AppContext.jsx` |
| Prevent duplicate student skill records and manual verification | [x] | `src/context/AppContext.jsx`, `src/lib/schemas.js` |
| Derive student skill statistics from actual records and assessment history | [x] | `src/lib/skillCatalog.js` |
| Browse career requirements and persist a validated target career | [x] | `src/app/careers/page.js`, `src/context/AppContext.jsx` |
| Reuse Phase 1 readiness, gap, and prerequisite ordering logic | [x] | `src/lib/studentSkillAnalysis.js`, `src/lib/scoring.js`, `src/lib/gapAnalysis.js`, `src/lib/graph.js` |
| Display readiness, skill classifications, and priority order with weight caveats | [x] | `src/app/analysis/page.js`, `docs/DECISIONS.md` |
| Shared active navigation and responsive routes | [x] | `src/components/layout/AppNavigation.jsx`, `src/app/layout.js` |
| Focused Phase 3 schema, persistence, search, and analysis tests | [x] | `tests/schemas.test.js`, `tests/storage.test.js`, `tests/skillCatalog.test.js`, `tests/studentSkillAnalysis.test.js` |
| Phase 3 manual browser verification | [x] | `/profile`, `/skills`, `/careers`, `/analysis` tested per `docs/PROGRESS.md` |

## Phase 5: Assessment

| Requirement | Done | Where implemented |
|---|---|---|
| Public questions omit answers and misconceptions | [x] | `src/app/api/questions/[skillId]/route.js`, `tests/apiRoutes.test.js` |
| Server-side assessment scoring | [x] | `src/app/api/assessment/score/route.js`, `src/lib/scoring.js` |
| 70% pass and five-question valid-attempt rules | [x] | `src/lib/scoring.js`, `src/app/api/assessment/score/route.js` |
| Controlled quiz, review, and result screens | [x] | `src/components/assessment/AssessmentPage.jsx`, `src/app/assessment/[skill]/page.js` |
| Stored attempt history and retake question exclusions | [x] | `src/context/AppContext.jsx`, `src/lib/storage.js`, `src/app/api/questions/[skillId]/route.js` |
| Misconception feedback from seed data | [x] | `src/app/api/assessment/score/route.js`, `src/components/assessment/AssessmentPage.jsx` |
| Verified and needs-work latest-attempt transitions | [x] | `src/lib/scoring.js`, `src/context/AppContext.jsx`, `tests/appState.test.js` |
| Second-valid-attempt improvement events | [x] | `src/lib/scoring.js`, `src/context/AppContext.jsx`, `tests/appState.test.js` |
| Real-browser assessment verification | [x] | `/assessment/sql` tested on desktop and at mobile size; browser console checked |

## A. React / Next.js

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| Functional components | [x] | `src/app/*/page.js`, `src/components/` |
| JSX | [x] | `src/app/`, `src/components/` |
| Component architecture | [x] | `src/app/`, `src/components/` |
| Props with destructuring | [x] | `src/components/common/` |
| Reusable components (used in 2+ places) | [x] | `src/components/common/PageHeader.jsx`, `StatusMessage.jsx`, `EmptyState.jsx` |
| Conditional rendering | [x] | `src/app/profile/page.js`, `src/app/skills/page.js`, `src/app/careers/page.js`, `src/app/analysis/page.js` |
| Dynamic list rendering (with stable `key`s) | [x] | `src/app/skills/page.js`, `src/app/careers/page.js`, `src/app/analysis/page.js` |
| Routing and navigation (App Router) | [x] | `src/app/`, `src/components/layout/AppNavigation.jsx` |

## B. State and Communication

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| `useState` | [x] | `src/app/profile/page.js`, `src/app/skills/page.js`, `src/app/careers/page.js` |
| `useEffect` | [x] | `src/hooks/useCatalog.js`, `src/context/AppContext.jsx` |
| Event handling | [x] | `src/app/profile/page.js`, `src/app/skills/page.js` |
| Objects and arrays in state (immutable updates) | [x] | `src/context/AppContext.jsx` |
| Component communication | [x] | `src/app/skills/page.js`, `src/components/common/SkillCatalogCard.jsx` |
| Controlled form components | [x] | `src/app/profile/page.js`, `src/app/skills/page.js` |
| Form handling and validation | [x] | `src/app/profile/page.js`, `src/lib/schemas.js` |
| React Context API (`createContext`, Provider, `useContext`) | [x] | `src/context/AppContext.jsx`, `src/hooks/useApp.js` |

## C. Tailwind CSS

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| Clean usable interface | [x] | `src/app/`, `src/components/` |
| Flexbox and Grid layouts | [x] | `src/app/`, `src/components/` |
| Reusable UI elements (cards, forms, buttons, navigation) | [x] | `src/components/` |
| Responsive on desktop and mobile (375px+) | [x] | `src/app/`, `src/components/layout/AppNavigation.jsx` |

## D. API Integration

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| REST APIs with Fetch | [x] | `src/services/api.js`, `src/app/api/` |
| Display dynamic data | [x] | `src/app/skills/page.js`, `src/app/careers/page.js` |
| Loading and error handling | [x] | `src/hooks/useCatalog.js`, `src/components/common/LoadingState.jsx`, `StatusMessage.jsx` |
| CRUD where applicable (student skills; roadmap UI is deferred) | [x] | `src/app/skills/page.js`, `src/context/AppContext.jsx` |

## E. AI Integration

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| Meaningful AI features for skill extraction, roadmap guidance, and source-grounded dynamic teaching | [x] | `src/app/api/extract-skills/route.js`, `src/app/api/roadmap/route.js`, `src/app/api/teach/route.js`, `src/app/api/teach/feedback/route.js`, `src/lib/aiClient.js` |
| Deterministic fallback for resume extraction and roadmap text; explicit unavailable error for dynamic teaching | [x] | `src/lib/matchSkills.js`, `src/lib/fallbacks.js`, `src/app/api/roadmap/route.js`, `src/lib/teachingResponses.js` |
| Server-side only (API keys never exposed to client) | [x] | `src/lib/aiClient.js`, server route handlers |
| Retrieve attributed official documentation before generating supported lessons | [x] | `src/lib/knowledgeSources.js`, `src/app/api/knowledge/route.js` (MDN JavaScript only) |
| Strictly validate structured lesson, feedback, and visualization output | [x] | `src/lib/schemas.js`, `src/app/api/teach/route.js`, `src/app/api/teach/feedback/route.js` |
| Persist bounded mastery summaries and use them to adapt subsequent lessons | [x] | `src/context/AppContext.jsx`, `src/lib/storage.js`, `src/app/api/teach/route.js` |

## F. Submission Hygiene

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| GitHub repository link | [ ] | |
| Live deployed link (Vercel) | [ ] | |
| Screenshots captured | [ ] | |
| No API keys committed (`.env.local` ignored, `.env.example` present) | [ ] | `.gitignore`, `.env.example` |
