# SkillGraph project report
**10 December 2026 · Local development and production-preview status**

SkillGraph is a browser-based CSE learning platform. Students can choose a curriculum topic or enter their own question, generate a source-backed lesson, ask follow-ups, practise, take assessments and return to saved work. The main application runs locally. Public deployment, shared accounts and cloud storage have not been verified.

## Revision and scope

The Documents checkout was one commit behind GitHub. It now includes the dynamic visual learning engine from GitHub main at **b10536a**, the existing local redesign and tutor-provider changes, and the saved curriculum-page edit from the Desktop VS Code checkout. That edit adds a Suspense boundary while curriculum search parameters load. The Documents branch tip and fetched GitHub main are zero commits apart. Local working files contain additional unpublished work. A Git stash preserves the pre-sync work. The comparison covers files saved to disk. Unsaved editor buffers are outside its scope.

## What runs where

| Layer | Implementation and current use |
|---|---|
| App server | Next.js 16.5.0 App Router on Node.js. Production preview on port 3118. A separate listener was detected on port 3000, whose build and behavior were not used as evidence for this report. |
| Interface | React and React DOM 19.3.1, JavaScript/JSX, Tailwind CSS 4.3.3, custom CSS, Lucide React 1.89.0 and Motion 15.0.2. Shared navigation, focus handling, responsive panels and reduced-motion rules span the student routes. |
| State and persistence | React Context and hooks manage student state. A versioned localStorage adapter persists profile, career, skills, assessments and learning sessions in the browser. Origin matters: ports 3000 and 3118 have separate browser storage. |
| Backend | Next route handlers perform validation, retrieval, AI calls, scoring and tracing. Zod 4.6.7 validates input and model output. Rate limits, source caches and video job tracking live in server memory. |
| Active AI | The Documents preview uses Groq with the model openai/gpt-oss-120b. Server-side configuration lives in a Git-ignored environment file. Java and Data Types generated successfully, and Python rendered a cited lesson in Chrome before the Git sync. |
| Other AI integrations | Gemini, OpenAI, OpenRouter and Ollama have adapters. Gemini returned 503, OpenRouter answered a small probe but timed out on lessons, and OpenAI returned 429 during earlier checks. Ollama was not selected. Mistral was probed externally and returned 402; SkillGraph has no Mistral adapter. |
| Quality tooling | Vitest 5.1.2, ESLint 10.16.0 with eslint-config-next, npm lockfile and a repository data validator. Browser checks used external Playwright/Chrome tooling; the application does not depend on Playwright at runtime. |

## Repository map

| Location | Responsibilities |
|---|---|
| src/app | Page entry points, root layout, styles, 13 student route types and server API handlers. |
| src/components/layout and common | AppShell, sidebar, top bar, profile menu, search, forms, progress, feedback and device diagnostics. |
| src/components/tutor, assessment, learn and visualization | Tutor setup/history, workspace, curriculum, chat, practice, assessment flow, visual controls and rendering. |
| src/context, src/hooks and src/services | Shared student state, React access hooks and the browser client for backend APIs, including streamed lesson preparation. |
| src/data and src/lib/curriculum.js | Skill catalogue, career requirements, assessment questions and reviewed curriculum records. |
| src/lib/knowledge and src/lib/teaching | Topic-to-source matching, restricted outbound requests, excerpts, attribution, ranking and caching; lesson planning, feedback, quizzes and learning history. |
| src/lib/aiClient.js, schemas.js, trace, visualization and video | Server-side provider selection, validation, bounded JavaScript interpretation, deterministic visualizations, generated visual specifications and optional video jobs. |
| src/lib/persistence, storage and analysis modules | Browser repository, profile migrations, skill-gap scoring, progress calculations and prerequisite ordering. postgresSchema.sql is a design artifact. |
| tests, scripts, docs and root config | Automated tests, data-integrity checks, architecture and decision records, Next.js configuration, package versions and environment-variable template. |

## Student pages and capabilities

| Route | What students can do |
|---|---|
| / | Start a lesson, resume saved work, review recommendations and open study shortcuts. |
| /learn | Enter an open topic, set level/objectives, generate a lesson, navigate concepts, view examples and sources, chat, practise, run a bounded code trace, generate a quiz and save or resume a session. |
| /learn/curriculum | Browse academic years, semesters, schemes, courses and reviewed module topics. Filter, open syllabus references and launch a topic in the tutor. Some courses have only a listing. |
| /explore and /search | Browse concepts, prerequisites and available assessments, search curriculum or saved sessions, and pass an unmatched query to the tutor. |
| /skills | Add and edit claimed skills, self-rate, filter the catalogue and start a related lesson or assessment. Assessment results supply verification. |
| /careers and /analysis | Select a target role, compare demonstrated, developing and missing skills, and follow a learning priority. Career weights are estimates. |
| /assessment/[skill] | Answer questions one at a time, flag and review answers, submit for server-side scoring and inspect results. |
| /dashboard and /analytics | Review stored activity, subject progress, completed assessments, milestones, weak concepts and score history. New profiles have limited evidence. |
| /roadmap | Generate a prerequisite-aware learning sequence, open lessons and track completion. |
| /profile | Manage personal, academic and career details, save learning preferences, import and review résumé skill suggestions, and inspect local storage. |

## API and learning pipeline

The browser submits the topic and learning context to POST /api/teach. The server retrieves attributed material, ranks it, calls the configured provider, validates the lesson and returns the result. Streaming clients receive real preparation stages. The browser records the successful session locally. A source failure, provider outage, rate limit or invalid response can interrupt generation.

| API group | Functions |
|---|---|
| /api/skills, /api/careers, /api/questions/[skillId], /api/assessment/score | Catalogue reads, public question delivery and protected scoring. |
| /api/extract-skills, /api/roadmap | Résumé skill suggestions and career guidance. These workflows have deterministic fallbacks. |
| /api/knowledge, /api/teach, /api/teach/chat, /api/teach/feedback | Source retrieval, lesson generation, contextual follow-ups and formative feedback. |
| /api/teach/quiz, /api/teach/quiz/score, /api/trace | Generate and score lesson quizzes; run a bounded JavaScript subset. Other programming languages can be taught but do not have equivalent execution environments here. |
| /api/teach/visualize | Newly synced engine generates validated visual scenes with objects, relationships and explanatory steps. Includes a 2D renderer and an optional 3D-style canvas view. Automated coverage exists; live visual generation with Groq has not been confirmed. |
| /api/teach/video and /api/teach/video/[jobId] | Optional Gemini video creation and polling. Requires a separate Gemini key and model access. The Groq-only local configuration does not enable this feature. |

## Evidence and limits

- The synchronized tree passed **150 tests in 30 files**. Data validation passed for **45 skills, 3 careers, 54 assessment questions and 0 stored lessons**. Tutor lessons are generated on demand. Career records cover Full Stack Developer, AI & Data Engineer and Backend Developer.
- Earlier live source checks covered all **45 catalogue skills and 27 curriculum module topics**. The earlier full-catalogue generation run produced 22 lessons with the previous provider. The other attempts encountered unavailability, a timeout or invalid output. Groq subsequently produced the three lessons named above. Source coverage alone cannot establish full generation reliability.
- Earlier Chrome checks covered 13 route types across eight widths from 375 to 1600 pixels. Profile/settings persistence, keyboard flows, assessment scoring, retries and session resumption were exercised. The newly synced visual engine has not undergone that complete browser matrix.
- No authentication, multi-device synchronization or active database service. Clearing site storage can remove student work. Process-local caching and rate limiting do not coordinate multiple server instances. Curriculum coverage and career data are limited to the records reviewed and shipped.
- Production hosting, production traffic, accessibility certification, exhaustive AI answer accuracy and live video rendering remain unverified.

## Running and reproducing checks

Use npm ci for a clean installation, npm run dev for development, or npm run build followed by npm start for a production preview. Configure the selected provider server-side using .env.example as a guide. Run npm run lint, npm test and npm run validate-data for the project checks. Keep actual API keys out of source control.

**Post-sync runtime check.** Lint and the production build passed. The rebuilt server started on port 3118 and returned HTTP 200 for all 13 student route types. These HTTP checks verify route delivery; the browser interaction and AI evidence above come from the specified earlier runs.
