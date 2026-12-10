# SkillGraph health audit · 10 December 2026

**Decision — READY WITH LIMITATIONS.** The local production application supports a complete student learning cycle. Two reproducible layout issues were found in the baseline. Live video and alternative providers remain outside the verified path. This assessment applies to the local application and browser storage, not a hosted deployment.

## Protection and baseline

Started on main at 53a49ff with clean index and working tree, no untracked files, one existing redesign stash and three ignored paths (.env.local, .next and node_modules). The audit left the stash, provider configuration and credentials untouched. No packages were installed. The manifest matched the lockfile root and npm reported all declared top-level dependencies installed. Next 16.5.0, React/React DOM 19.3.1, Zod 4.6.7, Tailwind 4.3.3, Motion 15.0.2, Lucide 1.89.0, ESLint 10.16.0 and Vitest 5.1.2 are in use.

| Check | Baseline | Final |
|---|---|---|
| Dependency tree and manifest/lock declarations | Matched | No dependency changes |
| ESLint | Passed | Passed |
| Unit and integration tests (one Vitest command) | 157/157 across 31 files | 157/157 |
| Data validator | 45 skills, 3 careers, 54 questions, 0 static lessons | Same |
| Production build | Passed, 30 generated pages | Passed, 30 generated pages |
| API validation | All 16 routes accepted documented methods or returned expected validation errors. PATCH returned 405 for every route | All 16 method/status checks passed again |
| Responsive browser matrix | 13 routes at 375, 390, 430, 768, 1024, 1280, 1440 and 1600px. Two routes overflowed | All 104 route/width combinations passed; focused regression passed |

## Student routes

| Route | Observed or tested | Problem and disposition |
|---|---|---|
| / | Home, search launch, resume link, drawer dismissal and focus restoration | Passed |
| /learn | Free topic entry, setup, generation, simulated outage, retry, history, resume | 1024px subject badge exceeded the viewport by 5px. Its flex row now wraps |
| /learn/curriculum | Opened syllabus listing from a matching search result | Passed |
| /explore | Domain and concept cards rendered | First grid used an implicit auto-sized column. A long single-line sample list extended the page by 139px at 375px, 124px at 390px and 84px at 430px. Added an explicit shrinkable single-column track |
| /search | Submitted a query from the shell and followed a curriculum result | Passed |
| /skills | Added a self-reported skill; automated state/catalog tests supplement the browser check | Rating changed to 4 and survived reload; confirmed removal and reloaded successfully |
| /careers | Selected a career goal, then opened its roadmap | Passed |
| /analysis | Rendered; skill-gap calculations covered in domain tests | No individual recommendation walkthrough |
| /assessment/sql | Loaded questions, flagged for review, answered five questions, reviewed and submitted, reached results | Passed for SQL; scoring and catalogue tests cover additional cases |
| /dashboard | Rendered; dashboard calculations covered by Vitest | No independent browser reconciliation of every number |
| /analytics | Rendered, including fresh browser state | Trend charts not individually audited with long-lived history |
| /roadmap | Generated, marked a step complete and filtered completed steps | Passed |
| /profile | Tested invalid academic combination, focus on invalid field, preferences, drafts, cancel, save and reload at 375px light and 1440px dark | Passed |

Browser route checks required HTTP 200, a visible main heading and a viewport-width measurement. The interaction run checked for uncaught page errors. Simulated outage requests intentionally produced HTTP 503 console messages. These checks do not constitute a full contrast, screen-reader, cross-browser or physical-device assessment.

## HTTP APIs

Every POST below rejected an empty JSON object with 400. All sixteen routes returned 405 to PATCH. Positive coverage is distinguished below from error-only coverage.

| API | Method | Evidence |
|---|---|---|
| /api/skills | GET | 200 catalogue |
| /api/careers | GET | 200 catalogue, career selection |
| /api/questions/[skillId] | GET | SQL 200, public questions rendered |
| /api/assessment/score | POST | Completed SQL assessment and rendered results; server scoring tests |
| /api/extract-skills | POST | Sample résumé text returned 200 with skills, droppedCount and fallback indicator |
| /api/roadmap | POST | Generated plan for selected career |
| /api/knowledge | GET | Missing topic 400; Python returned 200 and Python Official Documentation |
| /api/teach | POST | Live cited Binary Search lesson; validator tests cover missing sections and invalid source indexes |
| /api/teach/chat | POST | Live follow-up on the current visual after rate-limit recovery |
| /api/teach/feedback | POST | Written practice graded and saved after retry |
| /api/teach/quiz | POST | Generated a live quiz after retry |
| /api/teach/quiz/score | POST | Submitted objective/written answers; score returned after retry |
| /api/trace | POST | JavaScript assignment and console output returned 200. Tests cover loops, functions, invalid requests, step limits and unsupported languages |
| /api/teach/visualize | POST | Live three-step Binary Search illustration, saved and reopened |
| /api/teach/video | POST | Valid request returned 503 AI_NOT_CONFIGURED; no Gemini key configured |
| /api/teach/video/[jobId] | GET | Unknown job returned 404 VIDEO_JOB_NOT_FOUND; completed external video unverified |

## Learning tools, providers and persistence

| Feature | Status | Evidence and boundary |
|---|---|---|
| Lessons and source grounding | Working on sampled topics | Three cited Binary Search sections. A valid citation index links a section to a retrieved document; it cannot guarantee the correctness of all generated prose, prerequisites or code |
| Visualise and chat | Working on sampled topics | Follow-up carried the selected visual context. Deterministic illustrations and controlled JS traces have distinct rendering paths. No live 3D/WebGL compatibility certification |
| Practice, quiz, review | Working | Live browser run recorded both grades, reopened the session and found lesson, visual, question, practice and quiz activity. Rate limiting delayed multiple steps |
| Trace | Working for supported JS subset | Suite exercises deterministic output, loop limits, invalid code and unsupported language handling |
| Video | Blocked | Gemini key and model access needed; route/job logic covered locally |
| Skills, careers and roadmap | Working on sampled flow | Self-rating is distinct from assessment verification; graph, gaps, scoring and student model have automated coverage |
| Profile and saved work | Working locally | React Context plus versioned browser localStorage. Store tests cover empty, malformed, disabled, version-zero migration, unsupported versions and isolation of activity between sessions |

Groq was the only live teaching provider verified in this audit. Gemini, OpenAI and OpenRouter have adapters but no configured keys in the tested environment. The local Ollama tags endpoint was unreachable. Unit tests exercise authentication failure, rate limits, malformed responses, timeout reporting, Gemini fallback and OpenRouter request construction. Simulated adapter results do not establish live availability. No provider selection was changed.

Student profiles, skills, assessments, roadmap state and saved tutor sessions are origin- and browser-specific. Clearing storage removes them. History has retention limits; a saved lesson keeps up to 30 activity entries. Server-side dynamic quiz answers are held in a bounded in-memory store for 30 minutes. Restarting the server can invalidate an open quiz. There is no cross-device sync or durable server-side video/quiz job store.

## Remaining evidence limits

Content quality was sampled; not every topic, prerequisite, source URL, generated code snippet or level was independently fact-checked. Authorization, production load, multi-tab write contention, exhaustive keyboard behavior and visual contrast have not been certified. Alternative live providers and video require separate external verification. No application-startup or data-loss failure was observed in the tested paths.

The focused browser regression is scripts/checkStudentLayouts.mjs. Run it using Chrome and playwright-core from a browser-test environment, passing the local production origin. The wider interaction harness used a separate temporary browser tooling directory and isolated student profiles.


## Final verification

The rebuilt preview passed the complete route matrix and interaction sequence, including reduced motion, keyboard focus restoration, search navigation, assessment submission and session history. The final recursion run produced three cited lesson sections and a three-step interactive visual. Its first visual request hit a live rate limit and the tutor recovered automatically. Object inspection, prediction, step selection and comparison worked at 390px and 1280px. An earlier recursion run timed out against the pre-rebuild preview; the original preview address was restarted with the final build. No critical or high-severity product failure was reproduced.
