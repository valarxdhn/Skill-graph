# SkillGraph UI, Architecture, and Functionality Audit

**Audit date:** 2026-12-10  
**Repository:** `valarxdhn/Skill-graph`, branch `main`  
**Scope:** Existing routes, app shell, architecture, dependencies, setup, and the requested improvement plan.

## Current state

SkillGraph is an existing Next.js App Router application, not a static prototype. It has 183 tracked files and these user-facing workflows:

- Profile and local student data management
- Searchable skill catalogue and career selection
- Deterministic skill-gap analysis and prerequisite-ordered roadmap
- Server-scored assessments and attempt history
- Dashboard and progress analytics
- Resume skill extraction with provider-assisted and deterministic matching paths
- A dynamic JavaScript teaching slice grounded in retrieved MDN documentation
- A bounded JavaScript trace interpreter and structured visualizations

The shared shell uses responsive navigation, a desktop collapsible sidebar, a mobile drawer, page titles, concept search, and a learner menu. The page surfaces use shared headers, loading/error/empty states, statistics, and progress controls. The visual system is consistent and responsive in its core layout; the main opportunity is improving navigation access on narrow screens and making the learner journey clearer across the existing features.

## Architecture and dependencies

| Area | Current implementation | Audit notes |
|---|---|---|
| Web app | Next.js 16.5.0 App Router, React 19.3.1, JavaScript | Keep this architecture; no TypeScript or replacement framework is needed for the immediate redesign. |
| Styling | Tailwind CSS 4.3.3 | Shared zinc palette and utility styling; no component library. |
| App state | React Context API | Centralized profile, skills, assessments, roadmap, and learning history state. |
| Persistence | Versioned, schema-validated browser `localStorage` | Works per browser/device; no account or cross-device sync. |
| Server functions | Next.js Route Handlers | Catalog, assessment scoring, resume extraction, roadmaps, source retrieval, and teaching APIs. |
| Validation | Zod 4 | Used for state and API contracts. |
| AI | Server-side provider adapter | Generation requires a configured Gemini, OpenAI, OpenRouter, or Ollama provider; secrets stay server-side. |
| Tests | Vitest 5 and ESLint 10 | Unit and route coverage exists. Install emitted peer-dependency warnings because some `eslint-config-next` transitive plugins list support through ESLint 9. |

No database or authentication is configured. Career requirement weights are documented assumptions, not labor-market evidence. Source retrieval and dynamic teaching currently cover JavaScript/MDN. Generated visual frames are illustrative; only the bounded supported subset is interpreted by the controlled trace engine. The app does not execute arbitrary generated code.

## Findings and redesign plan

### P0 — Responsive navigation and accessibility

- **Found:** Concept search was only visible at the `sm` breakpoint and above. Mobile users had no direct search entry from the shared shell.
- **Implemented:** Added a mobile search toggle and expandable search row in the top bar. It shares the existing query state and routes to `/explore?q=...`; desktop search behavior remains intact.
- **Implemented:** The mobile drawer now uses a native modal dialog with keyboard dismissal and focus restoration. The learner menu uses regular links in Tab order and returns focus to its button on Escape. Verified keyboard behavior in Chrome at a 400px phone viewport and in the desktop layout. Screen reader testing remains open.

### P1 — Make the existing learning journey legible

- **Implemented:** The dashboard highlights the next setup step based on the learner's saved profile, target career, and skills. New learners can go directly to concept discovery from the same panel.
- Keep the dashboard focused on one clear next action and explain how each recommendation was derived.
- Make empty, loading, unavailable-provider, and retry states consistent across all feature routes.
- Continue to distinguish self-reported skills, assessed skills, AI-generated teaching, deterministic app calculations, and illustrative visualizations.

### P2 — Audit dense and repeated surfaces

- Review `/learn` and the dashboard at mobile, tablet, and desktop sizes. Prioritize readable task order, persistent context, and reduced visual competition.
- Consolidate repeated card and action styling into a small set of existing shared components before adding a component-library dependency.
- Add explicit focus-visible and contrast review to important controls, charts, and status badges.

### P3 — Close production-readiness gaps through separate decisions

- Decide whether cross-device persistence and accounts are in scope before selecting a database/auth provider; retain the current local-storage path until then.
- Review career requirement weights against named, dated sources before presenting them as evidence-based.
- Expand authoritative documentation connectors only after source terms, attribution, and rate limits are reviewed.
- Plan a deployed smoke check and browser-level end-to-end suite. No deployment target or credentials were supplied for this audit.

The future items above are a plan only. Existing routes, data contracts, and phases are preserved; this work does not begin a new product stage.

## Setup

Requirements: Node.js compatible with the locked Next.js version and npm.

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`. Profile and skill information is saved in that browser. Documentation search can work without an AI key. Lesson generation and teacher feedback need one server-side provider configured in `.env.local`; see `.env.example` and the environment variable table in `README.md`. Do not commit `.env.local` or real credentials.

Useful checks:

```powershell
npm run lint
npm test
npm run validate-data
npm run build
```

## Verification on 2026-12-10

- `npm ci`: installed 373 packages; npm reported 0 vulnerabilities. npm emitted peer compatibility warnings for ESLint 10 versus transitive plugins whose declared peer range ends at ESLint 9.
- `npm run lint`: passed.
- `npm test`: passed, 27 files and 125 tests.
- `npm run validate-data`: passed, 45 skills, 3 careers, 54 questions, 0 lessons.
- `npm run build`: passed; static pages and dynamic API routes compiled.
- No live provider lesson generation, cross-device persistence, or deployed browser workflow was verified because provider secrets, a database/auth service, and a deployment target are not configured.

## Follow-up against main at 494cd24

The previous redesign supplied a working shell, assessment scoring, local history and keyboard focus restoration. Remaining friction included mandatory setup steps, free-text routing to Web Development, hidden curriculum content mounted on first render, and lesson preparation with little feedback.

This revision brings topic entry onto the tutor landing page, makes setup optional, adds attributed open-topic retrieval and streams real work stages. The workspace separates the reader from the tutor conversation. Course details mount on expansion. Search and Explore carry unmatched queries into the tutor. Home prioritizes starting and resuming. Career goals link to learning priorities, analysis explains recommendations, and roadmap filters explain an empty result. Dashboard shows recorded study by subject and Analytics exposes attempt history. Skills and Profile keep secondary forms behind disclosures. Assessments show answered progress and preserve server scoring.

Production browser checks covered 13 route types at 375, 390, 430, 768, 1024, 1280, 1440 and 1600 CSS pixels. All 104 route/width checks rendered and fit the viewport. Interaction checks covered navigation focus, search, profile persistence, career selection, skill addition, roadmap, assessment, explicit session resume, history, reduced motion and lesson retry after an outage. A configured live request retrieved educational sources for virtual memory and reached generation. The first attempt returned an unavailable error. A second live attempt generated Introduction to Virtual Memory with two cited sources. Follow-up chat, practice feedback, quiz generation and resuming that generated lesson succeeded. Separate saved-lesson checks exercised the outline and chat at 375, 768 and 1600 pixels, the code trace, quiz submission and server-side scoring. The assessment request failure/recovery check found no stale error after retry.
