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
| AI Provider | Google Gemini default via `src/lib/aiClient.js` | Provider-agnostic server wrapper supporting `gemini`, `openai`, or `ollama` via env vars, with deterministic fallbacks. |

## Pending Decisions (To Resolve Before/During Implementation)

1. **Problem Statement Source (Required by Rubric):**
   - *Options:* InPulse Portal problem statement OR a Product Hunt product (original implementation, not a copy).
   - *Status:* Pending user confirmation.
2. **Unit Test Runner (Phase 1):**
   - *Options:* Vitest (fast, ESM-native) vs. Jest vs. Node built-in `node:test`.
   - *Status:* Pending Phase 1 setup.
3. **Runtime Validation Library (Phase 1):**
   - *Options:* `zod` (recommended in `spec.md`) vs. custom validators.
   - *Status:* Pending Phase 1; `zod` will be needed if chosen for schema validation.
4. **Gemini Model Identifier (Phase 6):**
   - *Options:* Check current Google Gemini API docs at Phase 6 time and set `GEMINI_MODEL` in `.env.local`.
   - *Status:* Pending Phase 6.
5. **Python Tracer Line-Event Timing Convention (Phase 8):**
   - *Options:* Record variable state *before* line execution (Python `sys.settrace` `line` event default) vs. *after* line execution (capturing at the next `line`/`return` event).
   - *Status:* Pending Phase 8 (`scripts/tracer.py`).
6. **Career Skill Weights:**
   - *Note:* Initial weights in `src/data/careers.json` will be documented as assumptions pending real job-posting analysis.
