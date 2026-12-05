# SkillGraph — Architectural Decisions

This file records the existing project architecture, configuration choices made during Phase 0, and pending decisions to resolve in upcoming phases.

## Existing Architecture & Phase 0 Decisions

| Topic | Decision | Reason |
|---|---|---|
| Language | JavaScript exclusively (`.js`, no `.ts`/`.tsx`) | Project requirement; JSDoc comments + Zod runtime schemas provide structure and validation without TypeScript compilation overhead. |
| Framework | Next.js `16.5.0` (App Router) with React `19.3.1` | Existing repository setup under `src/app/` with `@/*` mapped to `./src/*` in `jsconfig.json`. |
| Styling | Tailwind CSS `4.3.3` via `@tailwindcss/turbopack` | Existing setup in `package.json`, `next.config.mjs`, and `src/app/globals.css`. Plain layout utilities only for MVP. |
| Fonts | System fonts instead of `next/font/google` (`Geist`) | `next/font/google` requires network access to `fonts.googleapis.com` at build time (failing offline/sandboxed builds) and `SKILL.md` specifies no custom fonts. |
| Next.js Config | Keep `cacheComponents: true` and `partialPrefetching: true` | Default Next.js 16.5.0 configuration in `next.config.mjs`; removing `partialPrefetching` triggers a Next.js warning. |
| Environment Files | `.env*` ignored in `.gitignore` with `!.env.example` exception | Ensures `.env.local` and secrets are never committed while `.env.example` template is tracked in Git. |
| Backend | Next.js Route Handlers under `src/app/api/*` | Single full-stack Next.js deployment without a separate backend server. |
| Persistence | Browser `localStorage` wrapped in `src/lib/storage.js` | No database for MVP; isolating `localStorage` in one module allows swapping to a DB later. |
| AI Provider | Server-only Gemini, OpenAI, and Ollama adapter in `src/lib/aiClient.js` | Credentials stay server-side; provider output is schema-validated and failures are explicit. |
| Teaching Content | Generate at request time from retrieved authoritative sources; do not use static lesson/question datasets as the learning engine | Student-specific teaching must adapt to level and mastery; no fabricated content is returned when a provider/source is unavailable. Existing fixed assessment questions remain limited to the legacy quiz workflow. |
| Initial Knowledge Connector | MDN Web Docs search and JavaScript documentation pages only | Official source paths are allowlisted; retrieval is bounded, relevance-ranked, attributed, hash/freshness tracked, cached, and rate-limited. Additional connectors require API/terms review. |
| Visualization/Trace | Render strict structured visualization instructions; identify current output as illustrative, not executed | Never execute arbitrary model-generated code. Actual traces require a separately approved controlled interpreter or isolated execution service. |
| Learning Progress | Append bounded assessment summaries in existing versioned browser storage | Later teaching uses validated topic, level, mastery, misconceptions, and timestamp; raw answers and retrieved excerpts are not persisted. |

## Phase 1 Decisions (Resolved)

| Topic | Decision | Reason |
|---|---|---|
| Problem Statement Source | SkillGraph is an independent product concept | User confirmed independent product concept rather than InPulse Portal or Product Hunt clone. |
| Unit Test Runner | Vitest (`vitest@^5.1.2`) | Fast, native ESM support, `@/*` alias configured in `vitest.config.mjs`. |
| Runtime Validation | Zod (`zod@^4.6.7`) | Declarative runtime schema validation for JSON datasets, API inputs, AI outputs, and `localStorage` data in `src/lib/schemas.js`. |
| Skill Categories | Added `"languages"` to `SKILL_CATEGORIES` | Matches the seed taxonomy (`python`, `java`, `javascript`, `typescript`, `cpp`) in `spec.md` without forcing them into `programming-basics`. |
| Career Weights | Initial weights in `src/data/careers.json` are assumptions | Tagged `"source": "assumption"` and `"reviewed": false` pending job-posting analysis. |

## Phase 2 Decisions (Resolved)

| Topic | Decision | Reason |
|---|---|---|
| App State | One `AppContext` owns the requested profile, student skill records, assessments, and roadmap task progress | The current scope needs one centralized application state; future domain contexts can be split when workflows justify it. |
| Persistence | A single `skillgraph:v1` localStorage key stores schema-versioned application state | Keeps persistence isolated and replaceable while supporting safe validation and future migration. |
| Hydration | Load storage after mount and show a hydration-ready state | Keeps the server render deterministic and avoids server/client markup mismatches. |
| API Responses | Use `{ success, data, error }` envelopes and a shared client service | Gives the demo UI consistent handling of HTTP, malformed response, and network failures. |
| Quiz Public Data | Return prompt and option text only; keep answer indexes, explanations, and misconception tags server-side | Prevents the read-only questions endpoint from revealing scoring metadata. |
| Personal Data | Profile email and education are optional and remain only in local browser storage | This phase has no account backend; browser storage is not suitable for sensitive data. |

Phase 2 verification is complete. `localStorage` remains a temporary, browser-local persistence choice; it is not encrypted, synced, or suitable for secrets or sensitive personal information.

## Phase 3 Decisions (Resolved)

| Topic | Decision | Reason |
|---|---|---|
| Self-Rating Adapter | Map ratings 1–2 to `beginner`, 3 to `intermediate`, and 4–5 to `advanced` when adapting student records to the Phase 1 scoring API | Phase 2 stores a 1–5 rating while Phase 1 scoring accepts three levels. This explicit mapping preserves the existing readiness formula and its unverified discount; a self-rating never verifies a skill. |
| Skill Verification | A skill is `verified` only when the existing scoring logic finds a valid assessment of at least five questions and at least 70%; a failed valid assessment is `needs-work` | Reuses the Phase 1 rules and keeps self-reported ratings distinct from assessed knowledge. |
| Priority Ordering | Order unverified career requirements and their unverified prerequisites with `expandWithPrerequisites()` and `topologicalOrder()`, using existing career weights as tie-break priorities | Reuses deterministic graph logic without adding recommendation thresholds or AI. |
| Profile Fields | Require a non-empty full name on profile submission; keep email and education optional as in the current state model. Do not add a college field | The existing schema has no institution field, and this phase does not justify collecting extra personal information. |
| Career Weights | Continue to display a clear caveat that all current weights are assumptions and are not industry-validated | The catalogue marks careers as `source: "assumption"` and `reviewed: false`; implementation must not imply certification. |
| Skill Categories | Use `strong` only for valid passing assessment history; use `developing` for a valid failed assessment or explicit self-reported `needs-work`; use `unverified` for a claim without a valid assessment; otherwise use `missing` | Reuses the Phase 1 pass and minimum-question rules, while distinguishing self-report from assessment. |

Phase 3 uses the existing `skillgraph:v1` storage format; no migration or new storage fields were needed.

## Skill Status Names and UI Labels

| Spec/internal name | UI label |
|---|---|
| `missing` | Missing |
| `claimed` | Claimed · unverified |
| `verified` | Verified by assessment |
| `needs-work` | Needs work |

The status names above match spec section 3 exactly. UI labels are presentation text only and do not alter stored or calculated state.

## Catalogue Data Fetching

`/skills` and `/careers` fetch master catalogue data through `GET /api/skills` and `GET /api/careers`, using `useCatalog` for loading, retry, and error states. The catalogues are not duplicated in the client except for build-time imports where they support deterministic domain functions.

## Architecture Verification

The “Architecture check” is a compact Phase 2 diagnostics panel that demonstrates Context state, localStorage actions, career/skill state, reset behavior, and a live skills API request. It is intentionally collapsed on the home page and should remain as a developer smoke-test surface. It is not part of the student profile, skill-gap report, or assessment workflow and may be removed only after a dedicated end-to-end test replaces it.

## Pending Decisions (To Resolve Before/During Implementation)

1. **Additional Knowledge Connectors:**
   - *Status:* Pending. Review each official source's API, terms, rate limits, license, attribution, extraction strategy, and freshness needs before implementation.
2. **Python Tracer Line-Event Timing Convention (Phase 8):**
   - *Options:* Record variable state *before* line execution (Python `sys.settrace` `line` event default) vs. *after* line execution (capturing at the next `line`/`return` event).
   - *Status:* Pending Phase 8 (`scripts/tracer.py`).
3. **Product Vision Expansion:** SkillGraph is now a long-term CSE learning platform for first-year through final-year students. The existing skill-gap, quiz, career, and roadmap workflow remains mandatory and supporting; it is not replaced.
4. **Coverage Terminology:** The existing readiness number must be renamed/documented as "Coverage of Required Skills Verified." It must show required skills identified, assessed, demonstrated, and not yet demonstrated. This is an evidence/coverage metric, not a placement or job-readiness guarantee.
5. **Code Execution:** In-browser JavaScript/Python sandbox and hosted Judge0 execution remain pending architecture options. No selection or implementation is approved.
6. **Milestone 2 Vertical Slice:** Initial dynamic JavaScript teaching is implemented using MDN. Broader first-year CSE concept coverage remains future work; do not create a static lesson dataset.
7. **Textbook References:** No currently listed reference is confirmed to a specific edition, chapter, section, or page. All such metadata must remain "Needs verification."
8. **University Syllabus Mapping:** Not approved or implemented. Future mappings require verified university/syllabus sources.
