<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# SkillGraph product and engineering direction

SkillGraph is a JavaScript-only Next.js educational platform for CSE students, not only a skill-gap analyzer.

## Vision

The long-term goal is a visual, interactive learning platform that helps students discover concepts, understand them, visualize execution, modify and run appropriate examples, practice, assess understanding, and master prerequisites. The first-year CSE experience is the proposed Milestone 2 vertical slice.

## Existing application and phases

- Preserve the Next.js App Router, React, JavaScript, Tailwind CSS, Context API, Route Handlers, Zod, Vitest, and localStorage architecture.
- Preserve implemented numbered Phases 0–5.
- Do not renumber existing phases. Future learning-platform stages use Stage A through Stage I.
- Do not start a future implementation phase unless explicitly authorized.
- Milestone 2 still requires a deployed React/Next.js app, Context state, Tailwind, REST APIs, working CRUD, a public GitHub repository, and a meaningful AI feature for resume skill extraction and personalized roadmap guidance.

## Educational rules

- Prefer technical accuracy over visual polish.
- Write original beginner-friendly explanations.
- Mark unconfirmed textbooks and editions as “Needs verification.”
- Never invent edition, chapter, section, page, or syllabus mappings.
- Do not copy copyrighted textbook chapters, diagrams, exercises, or solutions.
- Test every code example and verify every algorithm visualization.
- Do not build the learning engine around predefined lesson or question datasets. Generate lessons and teaching questions at request time from retrieved, attributed, authoritative sources and a configured AI provider. The initial connector is MDN JavaScript only.
- If an AI provider or source is unavailable, show an explicit error/retry path; never substitute a hardcoded lesson or fabricated source. Existing deterministic fallbacks for resume extraction and roadmap text are separate legacy workflows.
- Clearly distinguish retrieved source excerpts, original AI-generated teaching, deterministic application logic, and illustrative visualizations. Never label an illustrative trace as actual execution.
- Subjects without implemented content must say “Not yet available” and must not link to empty or fake pages.

## Engineering boundaries

- JavaScript and JSX only; no TypeScript.
- No database or authentication until a separate architecture decision approves it.
- Do not implement a code playground or execute untrusted code on the application server.
- Keep code correctness, scoring, roadmap ordering, and quiz correctness deterministic.
- AI output must pass deterministic schema and policy validation; credentials remain server-side. Do not silently fall back to hardcoded teaching content.
- The existing architecture-verification panel may remain until replaced by explicit end-to-end verification.
