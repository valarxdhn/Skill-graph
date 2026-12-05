# SkillGraph — Future Work

The numbered implementation roadmap remains 0–11. The expanded CSE learning-platform roadmap uses Stages A–I and does not renumber or replace existing phases.

## Milestone 2 requirements that remain mandatory

- Complete React/Next.js, Tailwind CSS, Context API, REST API, CRUD, and responsive behavior.
- Complete resume skill extraction with a meaningful AI feature.
- Complete deterministic, prerequisite-ordered personalized roadmap guidance with a usable fallback.
- Deploy the application and keep the GitHub repository public or otherwise accessible.
- Do not deprioritize profile, skills, careers, gap analysis, quizzes, or roadmap work.

## Stage A — Learning Platform Foundation

Reusable concept navigation and source-reference/visualization contracts. A first dynamic teaching slice is implemented (MDN JavaScript only); do not introduce a static lesson catalogue. Broader subject and concept coverage remains future work.

## Stage B — Learning Workspace

Broader subject/chapter/concept hierarchy and navigation remain planned. Dynamic objectives, explanations, examples, and exercises are generated for supported topics at `/learn`, not stored as fixed lessons.

## Stage C — Visual Learning Engine

Reusable structured visualization rendering is implemented for the current teaching slice. More visualization types remain future work; current AI-generated frames are illustrative, not actual execution. Phase numbers remain unchanged.

## Stage D — Programming Practice

Additional language-specific practice, debugging, and output prediction remain future work. Do not implement a code playground without a separate approved execution architecture; never execute arbitrary generated code.

## Stage E — Knowledge Assessment

The existing Phase 5 fixed-question skill assessment remains implemented. Dynamic lesson questions and feedback use retrieved source context; broader adaptive practice and robust mastery evaluation remain future work.

## Stage F — Academic Learning

Chapter revision, important definitions, worked examples, lab support, viva preparation, exam preparation, and verified university syllabus mappings.

## Stage G — Personalized Learning

Topic-level learning history already informs generated lesson depth and records bounded assessment summaries. Stronger prerequisite reasoning, revision scheduling, and validated evidence-based next-concept recommendations remain future work.

## Stage H — Advanced CSE

Operating systems, networks, compiler design, AI/ML, distributed systems, system design, security, and advanced professional topics.

## Stage I — Career Development

Placement and interview preparation, DSA practice, project recommendations, career roadmaps, and portfolio guidance.

## Existing deferred engineering work

- Database and authentication.
- Job-posting-based career weights.
- Adaptive testing and larger question pools.
- Code execution sandbox or Judge0 integration.
- Live Java and C++ execution tracing.
- Language-specific visualizers.
- Broader official knowledge-source connectors and supported programming languages.
- Shared durable retrieval cache and production-wide source/provider rate limiting.
- Evaluation of provider-generated feedback and mastery decisions with learners.
- Spaced repetition and skill decay reminders.
- A controlled learning-effectiveness pilot.
- UI redesign and component-library decisions.

## Pending selection: code execution

**Option A — In-browser execution:** JavaScript sandboxing or Python through Pyodide/WebAssembly.

**Option B — Hosted execution:** Judge0 or another hosted isolated service.

No option is selected. A future architecture review must cover security, cost, rate limits, language support, maintenance, and server isolation.
