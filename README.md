# SkillGraph

**[Open the live SkillGraph website](https://skillgraph-gilt.vercel.app/)** · [AI Tutor](https://skillgraph-gilt.vercel.app/learn) · [Student Home](https://skillgraph-gilt.vercel.app/home)

SkillGraph helps computer science students learn a concept, see how it works, and check their understanding. A student can start with a question such as “How does binary search narrow the search interval?”, generate a lesson with cited sources, explore a visualization, ask follow-up questions, and return to the saved session later.

## Try it

1. **Find a topic.** The public landing page opens at `/`. Explore the interactive concept network, try the guided tutor preview, or enter your own topic. **Start learning** carries that topic into the AI Tutor setup.
2. **Study and practise.** Choose a learning level and objective. The tutor retrieves sources and generates a structured lesson. Open the visual workspace, try a supported JavaScript trace, or check your understanding with questions. The landing-page preview is an authored example. Live generation happens in the tutor.
3. **Continue later.** Open **Student Home** to resume a session. Use the dashboard and analytics to review activity and assessment results. Your profile, avatar, skills, and learning history are saved in the current browser.

## Student workspaces

| Area | Routes | What students can do |
| --- | --- | --- |
| Landing and home | `/`, `/welcome`, `/home` | Explore connected concepts on the landing page. Open Student Home for saved sessions and recommendations. |
| AI Tutor and curriculum | `/learn`, `/learn/curriculum` | Start an open-ended lesson, ask follow-up questions, inspect sources, or browse VTU subjects and available module information. |
| Discovery | `/explore`, `/search` | Search the catalogue, inspect prerequisites, and open learning or assessment activities. |
| Skills and assessments | `/skills`, `/assessment/[skill]` | Track self-rated skills, take server-scored assessments, and review explanations. Assessment verification requires at least five questions and a score of 70% or higher. |
| Careers and planning | `/careers`, `/analysis`, `/roadmap` | Choose a career goal, compare skills against its requirements, and follow a prerequisite-aware sequence. Career coverage is a planning estimate. |
| Progress | `/dashboard`, `/analytics` | Review saved activity, assessment history, and areas for further practice. |
| Profile | `/profile` | Edit personal and academic details, set learning preferences, review résumé skill suggestions, and choose from ten avatars in four categories. |

## Run locally

The release was tested with Node.js 26 and npm 11. From a terminal:

```sh
git clone https://github.com/valarxdhn/Skill-graph.git
cd Skill-graph
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/) for the landing page or [localhost:3000/home](http://localhost:3000/home) for the student workspace. Catalogue browsing, profile editing, and stored progress work without an AI key.

### Enable live AI lessons

Copy [the environment template](.env.example) to `.env.local` in the project root. Select one provider and supply its server-side credentials. For example, the deployed tutor uses Groq:

```dotenv
AI_PROVIDER=groq
GROQ_API_KEY=your-own-key
```

Restart the development server after editing the file. The project also includes adapters for Gemini, OpenAI, OpenRouter, and Ollama. The template lists model overrides and local Ollama settings. Keep secrets in the local environment or your hosting provider’s secret store.

Lesson generation depends on relevant retrieved sources and an available provider. The tutor displays retrieval and generation failures and supports retrying rate-limited lessons and visuals. Concept video uses a separately configured Gemini video service.

## Architecture

| Layer | Implementation |
| --- | --- |
| Application | Next.js 16.5 App Router, React 19.3, JavaScript and JSX |
| Interface | Tailwind CSS 4, CSS Modules, Motion for React, Lucide icons, and lightweight SVG illustrations |
| State and persistence | React Context with versioned, validated browser `localStorage` under `skillgraph:v1` |
| Server | Next.js Route Handlers for knowledge retrieval, AI teaching, chat, quizzes, visualization, tracing, assessments, and roadmap guidance |
| Validation and tests | Zod schemas, Vitest, ESLint, and catalogue validation |
| Hosting | Vercel project `skillgraph`, connected to this repository’s `main` branch |

Pages and API routes live in [src/app](src/app). Reusable UI lives in [src/components](src/components). The [application context](src/context/AppContext.jsx) and [storage adapter](src/lib/storage.js) manage student records. The [domain libraries](src/lib) implement retrieval, teaching, visualization, controlled tracing, scoring, and prerequisite ordering.

**Data and execution boundaries.** Student records stay in the browser and do not sync between devices. Clearing site storage removes them. Generated visual walkthroughs illustrate concepts; the separate trace interpreter evaluates a bounded JavaScript subset. Curriculum detail and documentation coverage vary by subject. The application uses process-local caches and rate limits.

## Verification and deployment

```sh
npm run lint
npm test
npm run validate-data
npm run build
npm start
```

The December 2026 release passed lint, all 157 tests, catalogue validation (45 skills, 3 careers, 54 assessment questions), and the production build. Production browser checks covered desktop and mobile navigation, landing-page interactions, avatar selection and persistence. A live tutor request generated a JavaScript arrays lesson with two sources.

Vercel builds production from pushes to `main`. The public entry opens the interactive landing page, and **Student home** opens the personal workspace. [Production website](https://skillgraph-gilt.vercel.app/) · [GitHub repository](https://github.com/valarxdhn/Skill-graph)

## Further documentation

- [Architecture](docs/ARCHITECTURE.md) and [API contracts](docs/API.md)
- [AI teaching architecture](docs/AI_TEACHING_ARCHITECTURE.md) and [curriculum coverage](docs/CSE_PLATFORM_PHASES.md)
- [UI architecture](docs/UI_ARCHITECTURE.md) and [project health audit](docs/PROJECT_HEALTH_AUDIT.md)
- [Requirements](docs/REQUIREMENTS.md), [design decisions](docs/DECISIONS.md), and [future work](docs/FUTURE_WORK.md)
