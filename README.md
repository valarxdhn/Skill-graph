# SkillGraph

**[Open the live SkillGraph website](https://skillgraph-gilt.vercel.app/)** · [AI Tutor](https://skillgraph-gilt.vercel.app/learn) · [Student Home](https://skillgraph-gilt.vercel.app/home)

SkillGraph is a JavaScript-only Next.js educational platform for computer science students. A student can start with a question such as “How does binary search narrow the search interval?”, generate a source-grounded lesson with citations, explore an interactive visualization or bounded JavaScript execution trace, ask follow-up questions, test understanding with dynamic quizzes, and return to saved sessions later.

## Try it

1. **Find a topic.** The public landing page (The Concept Atlas) opens at `/`. Explore the interactive concept network, try the guided tutor preview, or enter your own topic. **Start learning** carries that topic into the AI Tutor setup.
2. **Study and practise.** Choose a learning level and objective. The tutor retrieves official documentation and generates a structured lesson. Open the visual workspace, try a supported JavaScript trace, or check your understanding with questions and quizzes. The landing-page preview is an authored example; live generation happens in the tutor.
3. **Continue later.** Open **Student Home** (`/home`) to resume a session. Use the dashboard and analytics to review activity and assessment results. Your profile, avatar, skills, and learning history are saved in the current browser.

## Student workspaces

| Area | Routes | What students can do |
| --- | --- | --- |
| Landing and home | `/`, `/welcome`, `/home` | Explore connected concepts on The Concept Atlas (`/`, `/welcome`). Open Student Home (`/home`) for saved sessions, weak-topic review, and quick shortcuts. |
| AI Tutor and curriculum | `/learn`, `/learn/curriculum` | Start an open-ended lesson, ask follow-up questions, inspect sources, visualize concepts, run bounded JS traces, take dynamic quizzes, or browse VTU subjects and module topics. |
| Discovery | `/explore`, `/search` | Search the catalogue (45 skills, 3 career paths, 54 assessment questions) and saved sessions, inspect prerequisites, or pass unmatched queries to the tutor. |
| Skills and assessments | `/skills`, `/assessment/[skill]` | Track self-rated skills, take server-scored assessments, and review explanations. Verification requires at least five questions and a score of 70% or higher. |
| Careers and planning | `/careers`, `/analysis`, `/roadmap` | Choose a career goal (Full Stack Developer, AI & Data Engineer, or Backend Developer), compare skills against its requirements, and follow a prerequisite-aware sequence. Career weights are planning estimates. |
| Progress | `/dashboard`, `/analytics` | Review saved activity, subject progress, completed assessments, milestones, weak concepts, and score history. |
| Profile | `/profile` | Edit personal and academic details, set learning preferences, import and review résumé skill suggestions, and choose from ten avatars in four categories. |

## Run locally

Requires **Node.js 24+** (tested with Node.js 24/26 and npm 11). From a terminal:

```sh
git clone https://github.com/valarxdhn/Skill-graph.git
cd Skill-graph
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/) for the landing page or [localhost:3000/home](http://localhost:3000/home) for the student workspace. Catalogue browsing, profile editing, assessments, and stored progress work without an AI key.

### Enable live AI lessons

Copy [the environment template](.env.example) to `.env.local` in the project root, select one provider, and supply its server-side credentials. For example, the deployed tutor uses Groq:

```dotenv
AI_PROVIDER=groq
GROQ_API_KEY=your-own-key
GROQ_MODEL=openai/gpt-oss-120b
```

`.env.example` defaults `AI_PROVIDER` to `gemini` (`gemini-3.5-flash-lite`) and includes configuration keys for all supported adapters:

- **Gemini**: `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`
- **Groq**: `GROQ_API_KEY`, `GROQ_MODEL`
- **OpenAI**: `OPENAI_API_KEY`, `OPENAI_MODEL`
- **OpenRouter**: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_FALLBACK_MODEL`
- **Ollama (local)**: `OLLAMA_BASE_URL` (default `http://localhost:11434`), `OLLAMA_MODEL`
- **Concept video (optional)**: `GEMINI_VIDEO_MODEL` (default `gemini-omni-1.2-flash`, requires `GEMINI_API_KEY` and model access)

Restart the development server after editing `.env.local`. Keep secrets in `.env.local` or your hosting provider’s secret store—never commit them.

Lesson generation depends on relevant retrieved sources and an available provider. The tutor surfaces retrieval and generation failures explicitly and supports retrying rate-limited lessons and visuals instead of substituting hardcoded lessons.

## Architecture and project structure

| Layer | Implementation |
| --- | --- |
| Application | Next.js 16.5 App Router, React 19.3, JavaScript and JSX |
| Interface | Tailwind CSS 4, CSS Modules, Motion for React, Lucide icons, and lightweight SVG / 2D & 3D-style canvases |
| State and persistence | React Context (`AppProvider`) with versioned, Zod-validated browser `localStorage` under `skillgraph:v1` |
| Server | 16 Next.js Route Handlers for knowledge retrieval, AI teaching, chat, quizzes, visualization, tracing, video jobs, assessments, and roadmap guidance |
| Validation and tests | Zod 4 schemas, Vitest 5, ESLint 10 (`eslint-config-next`), and catalogue validation |
| Hosting | Vercel project `skillgraph`, connected to this repository’s `main` branch |

```text
src/
  app/            Pages (13 student route types) and 16 API Route Handlers
  components/     Shared layout, tutor workspace, assessment UI, and 2D/3D visualizers
  context/        AppContext state and reducer
  hooks/          useApp, useCatalog, and client state helpers
  services/       Browser API client (src/services/api.js)
  data/           Skill, career, and assessment question catalogues (JSON)
  lib/            Knowledge retrieval, AI client, teaching engine, tracer, scoring, storage, schemas
scripts/          Data integrity validator and browser layout check scripts
tests/            Vitest unit and integration test suites (31 files)
docs/             Architecture, API contracts, audits, and design decision records
```

### API routes

| Endpoint group | Purpose |
| --- | --- |
| `GET /api/skills`, `GET /api/careers`, `GET /api/questions/[skillId]`, `POST /api/assessment/score` | Catalogue reads, public question delivery (without answer keys), and deterministic server-side scoring |
| `POST /api/extract-skills`, `POST /api/roadmap` | Résumé skill suggestions and prerequisite-ordered roadmap guidance (with deterministic fallbacks) |
| `GET /api/knowledge`, `POST /api/teach`, `POST /api/teach/chat`, `POST /api/teach/feedback` | Official documentation retrieval (MDN for JS; curated docs for Python, Java, SQL), streamed lesson generation, contextual follow-ups, and formative feedback |
| `POST /api/teach/quiz`, `POST /api/teach/quiz/score` | Dynamic lesson-aligned quiz generation (in-memory 30-minute answer store) and scoring |
| `POST /api/teach/visualize`, `POST /api/trace` | Dynamic scene-based concept visualizations and bounded JavaScript execution tracing (pure-JS interpreter without `eval`) |
| `POST /api/teach/video`, `GET /api/teach/video/[jobId]` | Optional Gemini concept video job creation and status polling |

**Data and execution boundaries.** Student records stay in the browser (`localStorage`) and do not sync between devices; clearing site storage removes them. Generated visual walkthroughs illustrate concepts, while `/api/trace` evaluates a bounded JavaScript subset. Curriculum detail and documentation coverage vary by subject. The server uses process-local caches and rate limits.

## Verification and deployment

```sh
npm run lint
npm test
npm run validate-data
npm run build
npm start
```

Additional helper scripts in `scripts/`:
- `scripts/checkStudentLayouts.mjs`: Focused responsive browser layout check across student routes (requires Chrome and `playwright-core`).
- `scripts/checkRecursionPrediction.mjs`: Checks recursion prediction tutor flows.

Verified baseline: `npm test` passes all **157 tests across 31 test files**, and `npm run validate-data` passes catalogue integrity checks (**45 skills, 3 careers, 54 questions, 0 static lessons**). See [the project health audit](docs/PROJECT_HEALTH_AUDIT.md) and [project status report](docs/PROJECT_STATUS_REPORT.md) for full browser and API verification details.

Vercel builds production from pushes to `main`. The public entry opens The Concept Atlas landing page, and **Student home** opens the personal workspace. [Production website](https://skillgraph-gilt.vercel.app/) · [GitHub repository](https://github.com/valarxdhn/Skill-graph)

## Further documentation

- [Architecture](docs/ARCHITECTURE.md) and [API contracts](docs/API.md)
- [AI teaching architecture](docs/AI_TEACHING_ARCHITECTURE.md) and [curriculum coverage](docs/CSE_PLATFORM_PHASES.md)
- [UI architecture](docs/UI_ARCHITECTURE.md) and [content review](docs/CONTENT_REVIEW.md)
- [Project health audit](docs/PROJECT_HEALTH_AUDIT.md) and [project status report](docs/PROJECT_STATUS_REPORT.md)
- [Requirements](docs/REQUIREMENTS.md), [design decisions](docs/DECISIONS.md), and [future work](docs/FUTURE_WORK.md)
