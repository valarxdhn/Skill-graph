# SkillGraph

**Learn it. See it. Interact with it. Code it. Practice it. Master it.**

SkillGraph is evolving into an interactive, visual Computer Science and Engineering learning platform for first-year through final-year students. Its retained student workflow lets users manage a profile and skills, take assessments, compare demonstrated knowledge with career requirements, and receive prerequisite-aware priorities. The long-term platform will organize subjects, concepts, explanations, visualizations, practice, and verified learning references.

> **Status:** The tutor at `/learn` generates validated lessons and feedback using official documentation and a configured AI provider. Students can start a new session, reopen a saved lesson, or browse reviewed VTU course metadata at `/learn/curriculum`. See the [CSE platform phase report](docs/CSE_PLATFORM_PHASES.md) for coverage and verification.

---

## Problem

Students often do not know:

- which skills they actually have,
- which skills a target career requires,
- whether they truly understand the skills they claim, or
- what to learn next.

Resume keywords and course completion do not prove understanding. SkillGraph separates **claimed** skills from **verified** skills and measures whether practice improves the result.

## Solution

The product direction is a source-grounded, adaptive learning loop:

**Discover → Teach → Ask → Practice → Assess → Adapt**

1. Create a student profile and manage self-reported technical skills.
2. Pick a target career from the current catalogue.
3. Compare skill records and existing assessment history with requirements using deterministic code.
4. See missing, developing, unverified, and assessment-verified skills, with prerequisite-ordered priorities.
5. Search official documentation and generate a new, source-attributed lesson for the learner's topic and level. The AI asks a question before evaluating the student's reasoning; assessed outcomes influence later lesson depth.

The existing student workflow includes profile and skill management, career selection, gap analysis, server-scored assessments, roadmap guidance, and a progress dashboard. The dynamic teacher is an initial vertical slice, not broad CSE coverage or real code execution.

## Features

- [x] Local student profile with validation and browser persistence
- [x] Searchable, filterable skill catalogue with self-ratings and status management
- [x] Career selection using the existing three-career dataset
- [x] Deterministic weighted skill-gap analysis and prerequisite ordering
- [x] Server-scored quizzes with answer-safe question APIs and misconception review
- [x] Append-only attempt history, latest-attempt status, retakes, confidence labels, and improvement events
- [x] Dynamic JavaScript lessons grounded in retrieved official documentation
- [x] Structured AI feedback, misconception tracking, adaptive teaching depth, and validated illustrative visualizations
- [x] Source attribution, freshness/hash metadata, and a bounded process-local source cache
- [x] Responsive navigation and loading, error, and empty states

## Planned features

- [ ] Add further official documentation connectors after their APIs, terms, attribution, and rate limits are reviewed
- [ ] Expand supported languages and concept coverage
- [ ] Use a controlled interpreter or isolated execution service before presenting any trace as actual execution
- [ ] Shared durable source caching and production-wide rate limits (require separate infrastructure decisions)
- [ ] Broader CSE concepts, visualizations, practice, and academic hubs

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.5.0 (App Router) |
| UI | React 19.3.1, JavaScript (`.js`) |
| Styling | Tailwind CSS 4.3.3 |
| Backend | Next.js Route Handlers (`src/app/api/*`) |
| Persistence | Versioned browser `localStorage` behind `src/lib/storage.js` |
| State | React Context API (`src/context/AppContext.jsx`) |
| AI | Server-only Gemini, OpenAI, or Ollama adapter; dynamic teaching requires a configured provider |
| Knowledge sources | MDN search for JavaScript and curated official documentation mappings for Python, Java, and PostgreSQL |
| Validation | Zod schemas plus JSDoc types |
| Quality | ESLint, unit tests, data validation script |

No database, authentication, state library, or UI component library is used in the MVP. These are documented in [`docs/FUTURE_WORK.md`](docs/FUTURE_WORK.md).

## Getting started

Open **AI Tutor** to start a fresh session or explicitly resume one from **Learning history**. **Browse the CSE curriculum** opens the VTU 2025 course list. JavaScript, Python, Java, and SQL documentation retrieval is supported for selected topics. The [phase report](docs/CSE_PLATFORM_PHASES.md) records coverage, test evidence, and remaining gaps.

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Documentation search works without an AI key. Lesson generation and teacher feedback require one server-side provider configuration. Without it, the learning interface reports that generation is unavailable instead of substituting a hardcoded lesson.

The interface uses Lucide React for icons and Motion for React for progress transitions. See [Student workspace and verification](docs/UI_ARCHITECTURE.md) for navigation, search, responsive behavior and production measurements.

## Using the application

Use the primary navigation to visit:

- **Home** — start a lesson, resume a saved session or review a weak topic. Device diagnostics are available in Profile.
- **Profile** — create or edit your name, optional email/education, and target career.
- **My Skills** — search by skill name or alias, filter the existing catalogue, and add, rate, update, or remove skills.
- **Careers** — review the three seeded career requirement lists and choose a target.
- **Skill Gap** — view deterministic readiness, requirement classifications, and prerequisite-based priorities.
- **Learn** — enter a topic directly or open learning history. Customize the level, subject and objective when needed. The tutor retrieves references, reports each active preparation stage, and opens the lesson when generation succeeds. On wide screens the outline and tutor can be collapsed independently. On mobile, switch between reading, practice and questions.

Profiles and skill records are stored in this browser through the existing versioned `localStorage` layer. Self-ratings are not assessment results. Career weights are unreviewed assumptions and are not an industry-certified measure.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `AI_PROVIDER` | For generation | `gemini` (default), `openrouter`, `openai`, `groq`, or `ollama` |
| `GEMINI_API_KEY` | If using Gemini | Server-side Google Gemini API key (`x-goog-api-key`) |
| `GEMINI_MODEL` | Optional | Gemini model identifier (default `gemini-3.5-flash-lite`) |
| `GEMINI_FALLBACK_MODEL` | Optional | Secondary Gemini model used if primary hits rate limit/outage |
| `OPENROUTER_API_KEY` | If using OpenRouter | Server-side OpenRouter API key |
| `OPENROUTER_MODEL` | If using OpenRouter | OpenRouter model ID |
| `OPENROUTER_FALLBACK_MODEL` | Optional | Secondary OpenRouter model used if primary hits rate limit/outage |
| `OPENAI_API_KEY` | If using OpenAI | Server-side OpenAI key |
| `GROQ_API_KEY` | If using Groq | Server-side key for the Groq chat API |
| `GROQ_MODEL` | Optional | Groq model ID, default `openai/gpt-oss-120b` |
| `OPENAI_MODEL` | Optional | OpenAI model identifier |
| `OLLAMA_BASE_URL` | If using Ollama | Local Ollama endpoint |
| `OLLAMA_MODEL` | Optional | Ollama model identifier |

Set the provider key in `.env.local` for lesson generation. Source retrieval itself does not require credentials. **Never commit `.env.local` or real credentials.** Environment files are ignored by Git.

## Scripts

| Command | Status | Purpose |
|---|---|---|
| `npm run dev` | Available | Start the development server |
| `npm run build` | Available | Create a production build |
| `npm run start` | Available | Serve the production build |
| `npm run lint` | Available | Run ESLint |
| `npm test` | Available | Run unit tests |
| `npm run validate-data` | Available | Validate domain data files |

## API endpoints

| Method and path | Purpose |
|---|---|
| `GET /api/skills` | Return the Phase 1 skill catalogue |
| `GET /api/careers` | Return the Phase 1 career catalogue |
| `GET /api/questions/[skillId]` | Return question prompts and option text without answers or misconception metadata |
| `POST /api/assessment/score` | Score submitted answers on the server and return correctness, confidence, explanations, and misconception feedback |
| `GET /api/knowledge?topic=...` | Search and retrieve allowlisted official documentation with attribution and cache metadata |
| `POST /api/teach` | Generate a schema-validated lesson via the teaching orchestrator (`src/lib/teaching/`) |
| `POST /api/teach/feedback` | Hybrid AI semantic + deterministic evaluation with repeated-misconception detection |
| `POST /api/teach/quiz` | Generate lesson-aligned dynamic quiz questions (answers stripped on server) |
| `POST /api/teach/quiz/score` | Evaluate submitted dynamic quiz answers (deterministic + AI semantic) |
| `POST /api/trace` | Execute a bounded JavaScript subset in the controlled trace interpreter (`src/lib/trace/`) |

Responses use `{ success, data, error }`. The client request wrapper is in `src/services/api.js`.

## Project structure

```
src/
  app/            Home, layout, student pages, and API route handlers
    api/          Skills, careers, questions, assessment, knowledge, teach, and trace endpoints
  components/     Shared forms, status, catalogue cards, navigation, and visualization primitives
    layout/       Application navigation
    common/       Shared form, loading, status, and catalogue components
    visualization/ Reusable data-structure visualizers, variable inspector, and execution controls
  context/        AppContext provider, state reducer, and adaptive student model updates
  hooks/          useApp and read-only catalogue loading hooks
  services/       Centralized client API request functions
  data/           Existing skill, career, and assessment data; teaching lessons are generated at runtime
  lib/            Storage, persistence interfaces, AI provider router, knowledge engine, teaching engine, trace interpreter, schemas, and domain logic
scripts/          Data validation
tests/            Unit and route tests for domain logic, storage, state, knowledge, teaching, and trace engines
docs/             Requirements, decisions, architecture, API contracts, progress, and future work
```

## Architecture

- **Pages** are React Server Components by default; the profile, skill, career, and analysis routes are client components because they use Context, controlled forms, and API loading state.
- **Shared client state** lives in `AppContext` and hydrates from `localStorage` after mount to avoid hydration mismatches.
- **Persistence** is isolated in `src/lib/storage.js`, validates saved data, and keeps unreadable data intact for recovery.
- **REST API** is implemented with Next.js Route Handlers. The client uses `src/services/api.js` and structured errors.
- **Skill management** combines the read-only master catalogue with separate student records in Context; Zod validates profile and skill actions before state updates.
- **Career analysis** adapts 1–5 self-ratings to the existing Phase 1 scoring levels, uses valid assessment history for verification, and reuses the Phase 1 gap and prerequisite graph logic.
- **Deterministic logic** handles assessment scoring, prerequisite ordering, source URL allowlists, relevance thresholds, schemas, and mastery progression thresholds.
- **AI teaching** is generated from retrieved source excerpts at request time. Lesson feedback is provider-estimated and formative; generated teaching is not a fixed lesson catalogue.
- **Visualizations** are strict structured instructions rendered by React. Current frames are explicitly illustrative; generated code is never executed.
- **External tutor retrieval** uses approved documentation origins and paths. Source excerpts carry attribution, relevance scores, hashes, and freshness metadata. The bounded cache stores retrieved sources.

## Scoring model

The scoring constants and rules are defined in `src/lib/scoring.js` during Phase 1:

- Pass mark: **70%** with at least **5** questions.
- Self-ratings 1–2 map to beginner, 3 to intermediate, and 4–5 to advanced before existing scoring discounts unverified skills.
- Claimed skills are worth a discounted level value until verified by valid assessment history.
- The existing calculated value must be presented as **Coverage of Required Skills Verified**, with required, assessed, demonstrated, and not-yet-demonstrated counts shown alongside it.
- The coverage metric is not yet renamed in application UI. Until that documentation/UI update is implemented in a later coding phase, avoid treating the current label or number as placement or job readiness.
- Seed career weights remain unreviewed assumptions; the metric is not a hiring prediction.
- Score history is retained so improvement can be shown.

## AI safeguards

Credentials remain server-side and every provider response is schema-validated. Resume text is sanitized. Dynamic teaching has no hardcoded lesson fallback. The MDN connector does not accept arbitrary URLs; provider and source rate limits produce explicit retryable errors. Only concise learning assessment summaries are persisted; submitted answer text and retrieved excerpts are not added to browser progress.

## Limitations (current and planned MVP)

- Self-assessment is low-stakes; learners can use external tools while answering.
- There is no control group, so improvement events show association, not causation.
- Regex-based PII removal cannot reliably remove names.
- `localStorage` is per browser and device; there is no account sync in the MVP.
- Browser `localStorage` is not encrypted and must not contain secrets or sensitive personal information.
- Career skill weights are documented assumptions pending job-posting analysis.
- Official documentation coverage varies by topic. The tutor reports when suitable sources are unavailable.
- The first visualization frames are AI-generated illustrations, not actual execution traces. No arbitrary code is run.
- In-memory caches and rate limits are per-process and are not globally effective on serverless deployments.
- "Coverage of Required Skills Verified" is not a claim of job readiness.

## Future work

More official sources and languages, broader concepts, real execution traces using an approved isolated engine, shared cache/rate-limit infrastructure, accounts/database architecture, a learning-effectiveness pilot, and UI redesign. See [`docs/FUTURE_WORK.md`](docs/FUTURE_WORK.md).

## Documentation

- [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) — rubric checklist and file paths
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — architectural decisions and assumptions
- [`docs/PROGRESS.md`](docs/PROGRESS.md) — phase-by-phase build progress
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — state, persistence, API, and security flow
- [`docs/AI_TEACHING_ARCHITECTURE.md`](docs/AI_TEACHING_ARCHITECTURE.md) — source retrieval, dynamic teaching, adaptation, and visualization design
- [`docs/CONTENT_REVIEW.md`](docs/CONTENT_REVIEW.md) — generated content awaiting review
- [`docs/FUTURE_WORK.md`](docs/FUTURE_WORK.md) — intentionally deferred scope

## Source of the problem statement

SkillGraph is being developed as an independent product concept, as recorded in [`docs/DECISIONS.md`](docs/DECISIONS.md). The implementation is original and does not copy an existing product.
