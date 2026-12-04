# SkillGraph

**Diagnose, teach, practice, and re-measure your technical skills.**

SkillGraph is a self-assessment web app for students. It takes the skills you claim, compares them with the skills a target career needs, verifies what you actually understand with short quizzes, and builds a prerequisite-ordered roadmap for what to learn next.

> **Status:** Phase 0 of 11 complete. The app currently contains the project foundation, documentation, and a landing page. The profile, careers, gap analysis, assessments, roadmap, lessons, and dashboard are built in later phases. See [`docs/PROGRESS.md`](docs/PROGRESS.md).

---

## Problem

Students often do not know:

- which skills they actually have,
- which skills a target career requires,
- whether they truly understand the skills they claim, or
- what to learn next.

Resume keywords and course completion do not prove understanding. SkillGraph separates **claimed** skills from **verified** skills and measures whether practice improves the result.

## Solution

The app keeps one loop visible in its data model:

**Diagnose → Teach → Practice → Re-measure**

1. Add skills manually or extract them from resume text with AI and review the result.
2. Pick a target career.
3. Compute the skill gap with deterministic code (never AI).
4. Verify selected skills with a short quiz.
5. Generate a prerequisite-ordered roadmap.
6. Learn through step-by-step visual code lessons.
7. Track progress and score history on a dashboard.

## Planned features

- [ ] Manual skills CRUD with validation
- [ ] AI resume skill extraction with a user review step and deterministic fallback
- [ ] Career selection and weighted gap analysis
- [ ] Server-scored skill quizzes with misconception feedback
- [ ] AI-written roadmap explanations with a deterministic ordering algorithm
- [ ] Visual code lessons generated from real execution traces
- [ ] Dashboard with technical readiness, verified skills, and improvement events
- [ ] Responsive layout for desktop and mobile (375px+)
- [ ] Loading, error, empty, and fallback states throughout

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.5.0 (App Router) |
| UI | React 19.3.1, JavaScript (`.js`) |
| Styling | Tailwind CSS 4.3.3 |
| Backend | Next.js Route Handlers (`src/app/api/*`) |
| Persistence | Browser `localStorage` behind `src/lib/storage.js` (MVP) |
| AI | Provider-agnostic server layer: Gemini (default), OpenAI, or Ollama |
| Validation | Zod schemas plus JSDoc types |
| Quality | ESLint, unit tests, data validation script |

No database, authentication, state library, or UI component library is used in the MVP. These are documented in [`docs/FUTURE_WORK.md`](docs/FUTURE_WORK.md).

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
#    Windows (PowerShell)
Copy-Item .env.example .env.local
#    macOS / Linux
cp .env.example .env.local

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The app is designed to work without an AI key. When no key is configured, AI routes return labelled deterministic fallbacks instead of failing.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `AI_PROVIDER` | No | `gemini` (default), `openai`, or `ollama` |
| `GEMINI_API_KEY` | No | Google Gemini API key |
| `GEMINI_MODEL` | No | Gemini model identifier |
| `OPENAI_API_KEY` | No | OpenAI API key |
| `OLLAMA_BASE_URL` | No | Local Ollama endpoint (default `http://localhost:11434`) |

Copy `.env.example` to `.env.local` and fill in only the provider you plan to use. **Never commit `.env.local`.** It is ignored by Git. API keys are only read on the server.

## Scripts

| Command | Status | Purpose |
|---|---|---|
| `npm run dev` | Available | Start the development server |
| `npm run build` | Available | Create a production build |
| `npm run start` | Available | Serve the production build |
| `npm run lint` | Available | Run ESLint |
| `npm test` | Planned (Phase 1) | Run unit tests |
| `npm run validate-data` | Planned (Phase 1) | Validate domain data files |

## Project structure

```
src/
  app/            App Router pages, layout, and API route handlers
    api/          REST route handlers (added in later phases)
  components/     Reusable UI and feature components
  context/        SkillContext, RoadmapContext, AppProviders
  data/           Skills, careers, questions, and lesson JSON
  lib/            Storage, API client, AI client, and pure domain logic
scripts/          Data validation and lesson trace tooling
tests/            Unit tests for pure logic and API contracts
docs/             Requirements, decisions, progress, and future work
```

## Architecture

- **Pages** are React Server Components by default and become client components only when they need state, effects, context, or browser APIs.
- **Shared client state** lives in React Context (`SkillContext`, `RoadmapContext`) and is hydrated from `localStorage` after mount to avoid hydration mismatches.
- **REST API** is implemented with Next.js Route Handlers. The client uses one `src/lib/api.js` wrapper with timeouts and structured errors.
- **Deterministic logic** (gap analysis, scoring, quiz correctness, prerequisite ordering, lesson traces) is plain code or data.
- **AI** only extracts skills, writes explanations, and adds examples. Output is schema-validated and has a deterministic fallback.

## Scoring model

The scoring constants and rules are defined in `src/lib/scoring.js` during Phase 1:

- Pass mark: **70%** with at least **5** questions.
- Claimed skills are worth a discounted level value until verified.
- Career readiness is a weighted average across required skills, labelled **technical readiness** rather than "job ready".
- Score history is retained so improvement can be shown.

## AI usage and safeguards

- API keys stay on the server; the browser never receives them.
- Resume text is stripped of emails, phone numbers, and URLs before any provider call.
- AI output is constrained to the known skill taxonomy and validated before use.
- The AI never decides correctness, scores, gap categories, roadmap order, or lesson traces.
- Every AI route has a deterministic fallback that is clearly labelled in the UI.

## Limitations (current and planned MVP)

- Self-assessment is low-stakes; learners can use external tools while answering.
- There is no control group, so improvement events show association, not causation.
- Regex-based PII removal cannot reliably remove names.
- `localStorage` is per browser and device; there is no account sync in the MVP.
- Career skill weights are documented assumptions pending job-posting analysis.
- "Technical readiness" is not a claim of job readiness.

## Future work

Database and accounts, adaptive testing, a code execution sandbox, live debugger traces for Java and C++, language-specific visualizers, spaced repetition, job-posting weight analysis, a pilot study, and a full UI redesign. See [`docs/FUTURE_WORK.md`](docs/FUTURE_WORK.md).

## Documentation

- [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) — rubric checklist and file paths
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — architectural decisions and assumptions
- [`docs/PROGRESS.md`](docs/PROGRESS.md) — phase-by-phase build progress
- [`docs/CONTENT_REVIEW.md`](docs/CONTENT_REVIEW.md) — generated content awaiting review
- [`docs/FUTURE_WORK.md`](docs/FUTURE_WORK.md) — intentionally deferred scope

## Source of the problem statement

The assessment requires either an InPulse Portal problem statement or an original build inspired by a Product Hunt product. **This choice is still pending confirmation** and is tracked in [`docs/DECISIONS.md`](docs/DECISIONS.md). The implementation is original and does not copy an existing product.
