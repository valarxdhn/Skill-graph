# SkillGraph Application Architecture

## Scope

Phases 3–6 add the student-facing profile, skill catalogue management, career selection,
deterministic gap analysis, assessments, AI-assisted resume extraction and roadmap guidance,
and progress dashboard on top of the Phase 1–2 foundations. A dynamic teaching slice is
described below. Authentication and database synchronization remain out of scope.

## Application structure

```text
src/
  app/
    assessment/[skill]/page.js
    analysis/page.js
    api/
      skills/route.js
      careers/route.js
      questions/[skillId]/route.js
      assessment/score/route.js
    careers/page.js
    layout.js
    page.js
    profile/page.js
    skills/page.js
  components/
    common/
      ArchitectureDemo.jsx
      EmptyState.jsx
      FormField.jsx
      LoadingState.jsx
      PageHeader.jsx
      SkillCatalogCard.jsx
      SkillStatusBadge.jsx
      StatCard.jsx
      StatusMessage.jsx
    assessment/AssessmentPage.jsx
    layout/AppNavigation.jsx
  context/AppContext.jsx
  hooks/
    useApp.js
    useCatalog.js
  lib/
    skillCatalog.js
    studentSkillAnalysis.js
  lib/
    apiResponse.js
    schemas.js
    storage.js
  services/api.js
```

Phase 1 datasets and deterministic domain modules remain in `src/data/` and `src/lib/`.

## State management

`AppProvider` wraps the application body from the server-rendered root layout. The provider owns profile, student skill claims, assessment history, and roadmap-task completion state through a reducer. `useApp()` exposes the state and validated actions and throws when used outside the provider.

Student skill records remain separate from the master skill catalogue. A student can add a catalogue skill with a 1–5 self-rating and `claimed` or `needs-work` status; a claim is not treated as verified knowledge. The Context validates skill IDs, rating bounds, career IDs, and updates, prevents duplicate student records, and does not allow manual promotion to `verified`. Skill assessments update the skill record and append an assessment, while progress selectors derive skill scores and roadmap completion rather than persisting duplicate totals.

## Persistence and hydration

`src/lib/storage.js` is the only module that accesses `localStorage`. It stores one versioned value at `skillgraph:v1`, validates it with `AppStateSchema`, and migrates version-zero values. Storage access occurs after mount, not while rendering, so the server and first client render use the same empty state. A malformed or unavailable store produces an explicit error and a safe in-memory default; invalid saved bytes are not deleted or overwritten during hydration.

User changes are saved after state updates. Save, load, and clear failures are surfaced to the UI. `localStorage` is per browser and is not suitable for secrets or sensitive personal information.

## API flow

The Next.js Route Handlers read the existing JSON catalogues. Responses use the common `{ success, data, error }` shape. Dynamic question IDs are validated before lookup. Public questions contain prompt and option text only; answer indexes, explanations, review flags, and misconception metadata stay out of the browser response.

Client components use `src/services/api.js` rather than calling `fetch` directly. The service uses relative paths, parses the response envelope, and throws an `ApiError` for HTTP, response-format, and network failures. The career and skill routes load the existing catalogues through `useCatalog`, which exposes loading, retry, and error states.

## Phase 3 routes and components

- `/profile` validates full name, optional email and education, and an optional target career with existing Zod contracts. Profile edits and career selection use `AppContext`; creation/update timestamps are retained in the existing profile shape.
- `/skills` renders the existing skill catalogue with dynamic name/alias search and category/status filters. Student records remain separate from catalogue data; rating changes and removals call Context actions. `skillCatalog.js` builds display rows and derives summary counts from actual records and assessment history.
- `/careers` loads the existing career and skill catalogues, shows requirement names/categories, and stores the selected career through Context. It explains that seed weights are unreviewed assumptions.
- `/analysis` passes the selected catalogue career, student skill records, and assessment history to `analyzeStudentCareerGap()` in `studentSkillAnalysis.js`. That adapter translates the existing 1–5 self-rating model to Phase 1 levels, delegates readiness and gap calculation to `scoring.js` and `gapAnalysis.js`, and reuses `expandWithPrerequisites()` and `topologicalOrder()` for priorities.
- `AppNavigation` supplies the shared responsive navigation and active-route state. Reusable common components provide headers, empty/loading states, badges, cards, and status messages.

No separate gap formula or AI recommendation is introduced. Strong means a latest valid assessment meets the existing 70% threshold with at least five questions; developing means a valid assessment is below that threshold or a student marks the skill as needing work; unverified means a claim has no valid assessment; missing means there is no usable record. Readiness remains the existing weighted calculation, and the 1–5-to-level mapping is an explicit assumption recorded in `docs/DECISIONS.md`.

## Phase 5 assessment flow

- `/assessment/[skill]` first resolves the skill through the server route wrapper and loads public questions through `GET /api/questions/[skillId]`.
- The question route validates the skill, requires `quizzable: true`, supports `count` and `exclude`, and removes answer indexes, explanations, misconceptions, and review fields from its response.
- The client uses controlled radio inputs, allows a review/edit step, and submits answers through `POST /api/assessment/score`.
- The server verifies question ownership and option indexes, calculates whole-percent correctness, and returns per-question feedback plus the existing confidence label.
- `AppContext.updateSkillProgress()` appends an attempt, never overwriting previous attempts, and derives `verified` or `needs-work` from the latest valid attempt.
- `buildImprovementEvent()` creates an improvement only when a valid attempt follows an earlier valid attempt for the same skill.
- Attempts and improvement events persist in `skillgraph:v1` under `progress.assessments` and `progress.improvements`.

## Validation and errors

Zod schemas validate app state, profile edits, student skills, career selection, progress changes, and API route data. Route errors use safe messages and appropriate 400, 404, or 500 status codes; stack traces and internal exceptions are not returned. UI actions display validation errors, API requests show loading and retry states, and storage failures are reported without crashing the page.

## Security considerations

- AI credentials are server-side; generated teaching uses strict schemas, bounded inputs, and explicit provider/source errors.
- The question API never returns correct-answer or misconception metadata.
- Profile email and education are optional and stored only in browser storage; users should not store sensitive information there.
- Environment files remain ignored except for the placeholder `.env.example`.
- Local browser storage is not encrypted, synced, or protected by authentication.

## AI-native dynamic teaching

The teaching route does not read lesson JSON or a predefined question bank. `GET
/api/knowledge` discovers JavaScript documentation through MDN's documented search API and
retrieves only MDN documentation paths. `src/lib/knowledgeSources.js` evaluates relevance,
extracts bounded text, deduplicates results by URL and SHA-256 hash, and maintains a bounded
one-hour process cache with a 24-hour stale window. Returned source metadata includes
attribution, license, reliability, relevance, retrieval timestamp, freshness, and hash.

`POST /api/teach` combines retrieved excerpts with level, verified known concepts, and recent
same-topic mastery summaries. It produces an original, strict-schema lesson. `POST
/api/teach/feedback` retrieves the authoritative source context again and evaluates a
student's explanation with a structured provider response. A deterministic 80% rule gates
advancement; the provider's score is formative feedback rather than a credential.

The current UI renders generated instructions and controlled traces through `src/components/visualization/VisualizationRenderer.jsx`; it never
executes provider-generated code. Illustrative AI frames are explicitly labeled `illustrative-not-executed`, while `POST /api/trace` runs a bounded JavaScript subset in `src/lib/trace/interpreter.js` (`controlled-interpreter`). A bounded `learningHistory` summary and `studentModel` in AppContext/localStorage
lets subsequent teaching adapt without storing raw answers or source excerpts.

The knowledge engine (`src/lib/knowledge/`) supports extensible source adapters (`mdn`, `official-docs`, `github`, `educational-resources`) behind `src/lib/knowledgeSources.js`, while `/learn` defaults to JavaScript/MDN. Persistence uses `localStoragePersistenceAdapter` (`src/lib/persistence/`) with a documented PostgreSQL/Supabase migration path. Per-process caches and
rate limits are not shared across production instances.
