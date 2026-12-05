# SkillGraph Technical Spec

> **Current architecture override:** This document preserves historical Milestone 2 designs for
> existing profile, assessment, and roadmap features. Do not implement its static lesson JSON,
> hardcoded teaching questions, or offline trace-generation plan as the learning engine.
> Dynamic teaching must retrieve allowlisted authoritative sources and generate original,
> learner-adapted lessons/feedback via the configured AI provider. Current coverage is MDN
> JavaScript only. Keep source attribution and freshness; validate structured visualization
> instructions; label non-executed frames illustrative. Provider/source failure is explicit—
> there is no hardcoded lesson fallback. See `docs/AI_TEACHING_ARCHITECTURE.md`.

Contents
1. Folder structure
2. Data schemas
3. Scoring and status rules
4. Gap analysis algorithm
5. Prerequisite graph and roadmap ordering
6. Storage and Context shapes
7. API contracts
8. AI layer (prompts, validation, fallbacks, privacy)
9. Visual lesson and trace pipeline
10. Lesson UI contract (default elements only)
11. Test plan
12. README, environment, screenshots
13. Seed content guidance
14. Master CSE learning-platform vision and Stage A–I roadmap

---

## 1. Folder structure

```
skillgraph/
  src/
    app/
      layout.js                   nav + <AppProviders>
      page.js                     landing: what it is + start link
      profile/page.js             skills CRUD + resume extraction
      careers/page.js             choose career
      gap-analysis/page.js
      assessment/[skill]/page.js
      roadmap/page.js
      learn/[skill]/page.js
      dashboard/page.js
      api/
        skills/route.js           GET taxonomy
        careers/route.js          GET careers
        questions/[skill]/route.js   GET questions (no answers)
        assessment/score/route.js    POST score
        extract-skills/route.js   POST AI
        roadmap/route.js          POST AI + deterministic order
        explain-mistake/route.js  POST AI (optional)
        examples/route.js         POST AI (optional)
        lessons/[skill]/route.js  GET lesson json
    components/
      ui/        Button, Card, FormField, ProgressBar, LoadingState, ErrorState, EmptyState, SkillBadge
      profile/   SkillForm, SkillList, ResumeExtractor, ExtractedReview
      careers/   CareerList
      gap/       GapGroup
      quiz/      QuestionView, ResultView
      roadmap/   RoadmapStepItem
      learn/     StepVisualizer, CodePanel, VariableTable, ArrayView, CallStackView, PredictPrompt, LanguageTabs, RealLifePanel
    context/
      SkillContext.js
      RoadmapContext.js
      AppProviders.js
    data/
      skills.json
      careers.json
      questions.json
      lessons/binary-search.json  (and the rest)
    lib/
      types.js  schemas.js  storage.js  api.js
      gapAnalysis.js  scoring.js  graph.js  matchSkills.js  sanitize.js
      aiClient.js  prompts.js  fallbacks.js  cache.js
  scripts/
    validateData.js
    tracer.py
    build_lesson.py
  tests/
  docs/
    REQUIREMENTS.md  DECISIONS.md  PROGRESS.md  FUTURE_WORK.md  CONTENT_REVIEW.md  screenshots/
  .env.example
```

`package.json` scripts: `dev`, `build`, `start`, `lint`, `test`, `validate-data` (`node scripts/validateData.js`).

---

## 2. Data schemas

### 2.1 `src/data/skills.json`

```json
{
  "id": "binary-search",
  "name": "Binary Search",
  "category": "dsa",
  "aliases": ["binary searching", "bisect"],
  "prerequisites": ["arrays", "loops"],
  "quizzable": true,
  "visualLesson": true,
  "reviewed": false
}
```

Rules: `id` is lowercase kebab-case and unique. `category` is one of `programming-basics | dsa | web | database | ai-ml | tools | cs-fundamentals`. `aliases` are lowercase, used for resume matching (include common forms such as `js`, `javascript`, `node`, `nodejs`, `reactjs`, `postgres`, `postgresql`). `prerequisites` reference existing ids and must form a DAG.

Seed list (about 40; adjust, keep ids stable once chosen):
- programming-basics: variables, data-types, conditionals, loops, functions, recursion, oop-basics, error-handling
- dsa: arrays, strings, linked-lists, stacks-queues, hashing, sorting, binary-search, trees, graphs, complexity-analysis
- languages: python, java, javascript, typescript, cpp
- web: html, css, responsive-design, react, nextjs, nodejs, rest-apis, tailwind
- database: sql, dbms-concepts, postgresql, mongodb
- ai-ml: numpy-pandas, ml-basics, data-visualization, llm-apis
- tools: git, linux-basics, testing

### 2.2 `src/data/careers.json`

```json
{
  "id": "full-stack-developer",
  "name": "Full Stack Developer",
  "description": "Builds both frontend and backend of web applications.",
  "required": [
    { "skill": "javascript", "weight": 0.9 },
    { "skill": "react", "weight": 0.9 },
    { "skill": "rest-apis", "weight": 0.8 },
    { "skill": "sql", "weight": 0.7 }
  ],
  "source": "assumption",
  "reviewed": false
}
```

Rules: `weight` in (0, 1]. Between 12 and 20 required skills per career. Record in `DECISIONS.md` that weights are assumptions pending job-posting analysis.

### 2.3 `src/data/questions.json`

```json
{
  "id": "loops-q1",
  "skill": "loops",
  "difficulty": "easy",
  "prompt": "How many times does this loop print?\n\nfor i in range(1, 4):\n    print(i)",
  "options": [
    { "text": "3 times", "misconception": null },
    { "text": "4 times", "misconception": "Treats the range end as inclusive" },
    { "text": "1 time", "misconception": "Thinks loop stops after first print" },
    { "text": "0 times", "misconception": "Thinks range(1, 4) is empty" }
  ],
  "answerIndex": 0,
  "explanation": "range(1, 4) yields 1, 2, 3, so the body runs 3 times.",
  "reviewed": false
}
```

Rules: 4 options, exactly one correct, `answerIndex` in range, every wrong option has a non-null `misconception`, `difficulty` in `easy|medium|hard`. Aim for at least 7 questions per quizzable skill (sample 5 per attempt, prefer a mix: 2 easy, 2 medium, 1 hard). Code in prompts goes inside the prompt string and is rendered in a `<pre>`.

### 2.4 Data Shapes and Schemas (`src/lib/types.js` & `src/lib/schemas.js`)

Use JSDoc `@typedef` annotations in `src/lib/types.js` for editor autocompletion and clarity, and validate every external input at runtime with Zod schemas in `src/lib/schemas.js` (API bodies, AI output, localStorage contents, JSON data files).

```js
/**
 * @typedef {"beginner" | "intermediate" | "advanced"} Level
 * @typedef {"missing" | "claimed" | "verified" | "needs-work"} SkillStatus
 *
 * @typedef {Object} UserSkill
 * @property {string} skillId
 * @property {Level} level
 * @property {"manual" | "resume"} source
 * @property {string} addedAt - ISO timestamp
 *
 * @typedef {Object} Attempt
 * @property {string} id
 * @property {string} skillId
 * @property {string} takenAt - ISO timestamp
 * @property {string[]} questionIds
 * @property {number} correct
 * @property {number} total
 * @property {number} percent - 0..100
 * @property {string[]} misconceptions - from wrong answers
 *
 * @typedef {Object} RoadmapStep
 * @property {string} id
 * @property {string} skillId
 * @property {number} order
 * @property {"todo" | "in-progress" | "done"} status
 * @property {string} why
 * @property {string} tip
 * @property {boolean} usedFallback
 * @property {string} [completedAt]
 *
 * @typedef {Object} ImprovementEvent
 * @property {string} skillId
 * @property {number} before
 * @property {number} after
 * @property {string} at
 *
 * @typedef {Object} PredictResult
 * @property {string} skillId
 * @property {boolean} correct
 * @property {string} at
 */
```

---

## 3. Scoring and status rules

Constants in `src/lib/scoring.js` (exported, tested, referenced in README):

```
PASS_PERCENT = 70
MIN_QUESTIONS = 5
LEVEL_VALUE = { beginner: 40, intermediate: 65, advanced: 85 }
UNVERIFIED_FACTOR = 0.5
```

- **Quiz percent** = `round(100 * correct / total)`.
- **Latest attempt wins** for status, but all attempts are kept. `bestPercent` and `latestPercent` are derived.
- **Status** for a skill:
  - not in user skills and no attempt: `missing`
  - in user skills, no valid attempt: `claimed`
  - latest valid attempt (`total >= MIN_QUESTIONS`) with `percent >= PASS_PERCENT`: `verified`
  - latest valid attempt with `percent < PASS_PERCENT`: `needs-work`
  - an attempt exists but the skill was never added by the user: still evaluate by the attempt (taking a quiz implies interest)
- **Skill score** (0 to 100):
  - has valid attempt: `latestPercent`
  - claimed only: `LEVEL_VALUE[level] * UNVERIFIED_FACTOR`
  - missing: `0`
- **Confidence label** from `total`: under 5 = "Not enough questions", 5 to 9 = "Low confidence", 10 or more = "Medium confidence". Never display "high".
- **Coverage of Required Skills Verified** = existing weighted deterministic coverage calculation for implemented code, but the metric must display required, assessed, demonstrated, and not-yet-demonstrated counts. Do not label it as job readiness or placement readiness.
- **Improvement event**: created when a new valid attempt on a skill follows an earlier valid attempt, storing `before = previous latest`, `after = new`.

Edge cases to test: no skills, all verified, attempt with fewer than 5 questions, retake that lowers the score, duplicate skill ids, unknown skill id.

---

## 4. Gap analysis algorithm (`src/lib/gapAnalysis.js`)

Input: career, user skills, attempts. Output per required skill:

```js
{ skillId, weight, status, score, category: "have" | "partial" | "missing" }
```

Category mapping:
- `have`: status `verified`
- `partial`: status `claimed` or `needs-work`
- `missing`: status `missing`

Return `{ items, readiness, counts: { have, partial, missing } }`, sorted by category (missing, partial, have) then by weight descending. Pure function, no I/O.

---

## 5. Prerequisite graph and roadmap ordering

`src/lib/graph.js`:
- `hasCycle(skills)`: DFS with colours, used by `scripts/validateData.js`.
- `expandWithPrerequisites(targetIds, skills, knownVerifiedIds)`: collect all transitive prerequisites of the target skills that are not already verified.
- `topologicalOrder(ids, skills)`: Kahn's algorithm. Break ties by (career weight descending, then name) so output is deterministic.

Roadmap construction (`POST /api/roadmap`, deterministic part):
1. Targets = career skills with category `missing` or `partial`.
2. Add unverified prerequisites of the targets.
3. Order topologically with the tie-break above.
4. Cap at 15 steps for the MVP. Report `truncated: true` when capped.
5. Hand the ordered list to the AI for `why` and `tip` text only. The AI must not reorder, add or remove steps. After the response, merge by `skillId`. Steps the AI skipped get fallback text.

---

## 6. Storage and Context shapes

### 6.1 `src/lib/storage.js`

Single module that touches `localStorage`. Key prefix `skillgraph:v1:`. API: `load(key, schema, fallback)`, `save(key, value)`, `remove(key)`, `clearAll()`. Always wrapped in `try/catch`. Returns the fallback on corrupt data, missing key, disabled storage, or `typeof window === "undefined"`.

### 6.2 `SkillContext`

State: `userSkills` (array of `UserSkill`), `careerId` (`string | null`), `attempts` (array of `Attempt`), `improvements` (array of `ImprovementEvent`), `hydrated` (`boolean`).

Actions: `addSkill`, `addSkills(bulk)`, `updateSkillLevel`, `removeSkill`, `setCareer`, `recordAttempt`, `resetAll`.

Derived values exposed through selectors: `statusOf(skillId)`, `scoreOf(skillId)`, `gap` (memoized with `useMemo`).

### 6.3 `RoadmapContext`

State: `steps` (array of `RoadmapStep`), `lessonsCompleted` (`string[]`), `predictResults` (array of `PredictResult`), `hydrated` (`boolean`).

Actions: `setRoadmap(merge: keeps done steps)`, `updateStepStatus`, `removeStep`, `markLessonCompleted`, `recordPredict`.

Provider order in `AppProviders`: `SkillProvider` wraps `RoadmapProvider`.

---

## 7. API contracts

All responses are JSON. Errors use `{ "error": { "code": string, "message": string } }`.

| Method and path | Request | Success response | Errors |
|---|---|---|---|
| GET `/api/skills` | none | `{ skills: Skill[] }` | 500 |
| GET `/api/careers` | none | `{ careers: Career[] }` | 500 |
| GET `/api/questions/[skill]?count=5&exclude=id1,id2` | none | `{ skillId, questions: [{id, prompt, options: string[], difficulty}] }` (no answers, no misconceptions) | 404 unknown skill, 422 not quizzable |
| POST `/api/assessment/score` | `{ skillId, answers: [{questionId, selectedIndex}] }` | `{ correct, total, percent, confidence, results: [{questionId, correct, correctIndex, explanation, misconception|null}] }` | 400 invalid body, 404 |
| POST `/api/extract-skills` | `{ text: string }` (50 to 8000 chars) | `{ skills: [{skillId, level, evidence}], droppedCount, usedFallback }` | 400, 429, 502 |
| POST `/api/roadmap` | `{ careerId, verified: string[], partial: string[], missing: string[] }` | `{ steps: [{skillId, order, why, tip, usedFallback}], truncated }` | 400, 502 |
| POST `/api/explain-mistake` (optional) | `{ questionId, selectedIndex }` | `{ explanation, usedFallback }` | 400, 404 |
| POST `/api/examples` (optional) | `{ skillId, careerId }` | `{ examples: [{title, description}], usedFallback }` | 400 |
| GET `/api/lessons/[skill]` | none | lesson JSON (section 9) | 404 |

Client wrapper `src/lib/api.js`: one function per endpoint, `AbortController` timeout of 20 s, throws `ApiError` (`{ status, code, message }`). Components catch and render `ErrorState` with a Retry button.

Server rules: validate with Zod, never log resume text, rate-limit AI routes with a simple in-memory limiter (for example 10 requests per minute per IP, documented as best effort on serverless).

---

## 8. AI layer

The generic fallback examples below apply only to the existing resume extraction and
roadmap-guidance workflows. `/api/teach` and `/api/teach/feedback` must surface provider or
retrieval failure and must never substitute hardcoded educational content.

### 8.1 `src/lib/aiClient.js`

```js
/**
 * @param {Object} opts
 * @param {string} opts.system
 * @param {string} opts.prompt
 * @param {import("zod").ZodType} opts.schema
 * @param {string} [opts.cacheKey]
 * @param {number} [opts.timeoutMs=15000]
 * @returns {Promise<{ data: any, usedFallback: false } | { data: null, usedFallback: true, reason: string }>}
 */
export async function generateJSON({ system, prompt, schema, cacheKey, timeoutMs = 15000 })
```

Behavior: read `AI_PROVIDER` (`gemini` default, `openai`, `ollama`). If the key is missing, return `usedFallback: true, reason: "no-key"`. Call the provider with a JSON-only instruction. Strip code fences. `JSON.parse` in `try/catch`. `schema.safeParse`. On parse or schema failure retry once, then fall back. Cache successful results in a `Map` by hash of the input. Before implementing the provider call, **check the provider's current official docs** for the SDK or REST shape and current model names. Do not rely on memory for model identifiers. Put the model name in an env var (`GEMINI_MODEL`).

### 8.2 Privacy: `src/lib/sanitize.js`

Remove before any provider call: email addresses, phone numbers (international and local formats), URLs (including LinkedIn and GitHub links), and street-address-like lines. Collapse whitespace and truncate to 8000 characters. State in the README that names cannot be reliably removed by regex and that users are told not to paste sensitive data. Show a notice above the resume textarea. Unit-test with sample resumes.

### 8.3 Skill extraction

System prompt:

```
You extract technical skills from resume text for a student skills tool.
Return ONLY JSON, no prose, no markdown.
You may only use skill ids from the ALLOWED list. Never invent ids.
For each skill found, give: skillId, level (beginner|intermediate|advanced), evidence (a short quote under 12 words from the resume).
Infer level only from evidence such as project depth, years, or role; default to beginner.
If a skill is not clearly present, omit it.
```

User prompt includes `ALLOWED: <id: name, aliases ...>` for all skills (about 40, small enough) and the sanitized resume text. Expected JSON: `{ "skills": [ { "skillId": "...", "level": "...", "evidence": "..." } ] }`.

Post-processing: drop ids not in taxonomy (count in `droppedCount`), dedupe, cap at 30, cap evidence at 100 chars, drop evidence not found (case-insensitive) in the original text and replace with an empty string rather than showing invented quotes.

Fallback: `matchSkills(text)` scans for aliases with word-boundary regex and returns `level: "beginner"`, `evidence: ""`.

### 8.4 Roadmap text

System prompt:

```
You write short learning guidance for a student. Return ONLY JSON.
For each skill in the given ordered list, write:
  why: one sentence (max 25 words) on why it matters for the chosen career
  tip: one sentence (max 25 words) with a practical way to start
Do not add, remove or reorder skills. Use the exact skillId given.
```

Expected: `{ "steps": [ { "skillId": "...", "why": "...", "tip": "..." } ] }`.

Fallback templates in `src/lib/fallbacks.js`: `why = "<Skill> is required for <Career> and builds on <prerequisites>."`, `tip = "Start with the visual lesson, then retake the quiz."`.

### 8.5 Optional features

- **Explain my mistake:** inputs are the question prompt, the correct option text, the chosen option text, and the stored misconception. The model writes at most 3 sentences. Fallback: show the stored `explanation` and `misconception`.
- **Career-specific examples:** 2 or 3 real-world uses of the skill in the chosen career, each with a title and a one-sentence description. Fallback: the lesson's static `realLife.usedIn`.

---

## 9. Visual lessons and trace pipeline

> Historical design only: the static `src/data/lessons/*.json` pipeline and hand-authored
> lesson definitions below are not the current teaching architecture. Do not expand them as
> a lesson catalogue. Dynamic visualizations use validated model-generated instructions and
> the reusable renderer; until a separately approved controlled interpreter exists, they are
> illustrative and must not be called actual execution traces.

### 9.1 Principle

Run the lesson code once, offline, and record a snapshot at every meaningful moment. The UI replays snapshots. Next and Back are `stepIndex + 1` and `stepIndex - 1`. All languages share one step list. Each language only supplies its own code and a map from named checkpoints to line numbers.

```
Python lesson code -> tracer.py -> raw steps -> checkpoint filter -> src/data/lessons/<skill>.json -> React replay
```

### 9.2 Lesson JSON schema

```json
{
  "skillId": "binary-search",
  "title": "Binary Search",
  "traceSource": "python",
  "input": { "arr": [2, 5, 8, 12, 16, 23, 38], "target": 23 },
  "visual": { "type": "array", "arrayVar": "arr", "pointerVars": ["low", "mid", "high"] },
  "steps": [
    {
      "id": 0,
      "checkpoint": "init",
      "depth": 1,
      "func": "binary_search",
      "vars": { "arr": [2,5,8,12,16,23,38], "low": 0, "high": 6 },
      "returned": null
    }
  ],
  "languages": {
    "python": { "label": "Python", "code": "def binary_search(arr, target): ...", "lineMap": { "init": 2, "calcMid": 4, "found": 6, "goRight": 8, "goLeft": 10 } },
    "javascript": { "label": "JavaScript", "code": "...", "lineMap": { } },
    "java": { "label": "Java", "code": "...", "lineMap": { } },
    "cpp": { "label": "C++", "code": "...", "lineMap": { } }
  },
  "checkpointNotes": {
    "init": "Start with the whole list: low at the first index, high at the last.",
    "calcMid": "Find the middle position.",
    "found": "The middle element equals the target, so we are done.",
    "goRight": "Target is bigger, so discard the left half.",
    "goLeft": "Target is smaller, so discard the right half."
  },
  "predict": {
    "atStep": 4,
    "question": "What will mid be in the next iteration?",
    "options": ["3", "4", "5", "6"],
    "answerIndex": 2,
    "explanation": "low becomes 4 and high stays 6, so mid = (4 + 6) // 2 = 5."
  },
  "realLife": {
    "analogy": "Looking up a name in a phone book by opening to the middle.",
    "usedIn": ["Search over sorted contacts", "Database indexes", "Finding the commit that broke a build (git bisect)"],
    "miniProject": "Build a price lookup over 100000 sorted prices and count comparisons.",
    "links": [ { "title": "...", "url": "https://..." } ]
  },
  "reviewed": false
}
```

Notes: use named `checkpoint`s, not raw line numbers, in `steps`. Notes are per checkpoint, written once. `visual.type` is one of `array`, `variables`, `callstack`, `bars` (sorting). Keep inputs small (5 to 8 elements, factorial of 4 or 5) so a lesson has 15 to 40 steps and fits a phone.

### 9.3 Python tracer (`scripts/tracer.py`)

```python
import sys, json

def safe(v):
    if isinstance(v, (int, float, str, bool, type(None))):
        return v
    if isinstance(v, (list, tuple, set, dict)):
        return json.loads(json.dumps(v, default=str))
    return repr(v)

def trace(source, call, max_steps=300):
    steps = []

    def depth(frame):
        d = 0
        while frame:
            if frame.f_code.co_filename == "<lesson>":
                d += 1
            frame = frame.f_back
        return d

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "<lesson>":
            return None
        if event in ("call", "line", "return") and len(steps) < max_steps:
            steps.append({
                "event": event,
                "line": frame.f_lineno,
                "func": frame.f_code.co_name,
                "depth": depth(frame),
                "vars": {k: safe(v) for k, v in frame.f_locals.items() if not k.startswith("__")},
                "returned": safe(arg) if event == "return" else None,
            })
        return tracer

    ns = {}
    exec(compile(source, "<lesson>", "exec"), ns)
    sys.settrace(tracer)
    try:
        eval(call, ns)
    finally:
        sys.settrace(None)
    return steps
```

Important detail: the `line` event fires BEFORE the line executes, so the variables shown are the state before that line. To show the effect of a line, associate the checkpoint with the next snapshot, or record the state at the next `line`/`return` event. Decide one convention, record it in `DECISIONS.md`, and keep it for every lesson.

### 9.4 Checkpoint conversion (`scripts/build_lesson.py`)

Per lesson, define a dict mapping Python line numbers to checkpoint names:

```python
CHECKPOINTS = {2: "init", 4: "calcMid", 6: "found", 8: "goRight", 10: "goLeft"}
steps = [dict(s, checkpoint=CHECKPOINTS[s["line"]]) for s in raw if s["line"] in CHECKPOINTS]
for i, s in enumerate(steps):
    s["id"] = i
    s.pop("line"); s.pop("event")
```

This drops noise such as `else:` and loop headers. The script then assembles the lesson JSON (code, line maps, notes, predict, realLife) from a per-lesson Python or YAML definition file under `scripts/lessons/`, so a lesson can be regenerated by one command. Add an npm script `build-lessons`.

### 9.5 Other languages

- **Python:** real trace.
- **JavaScript, Java, C++:** write the same algorithm by hand with the same logical structure and fill `lineMap` for each checkpoint. Verify by running each version on the same input and comparing the result with the Python result (add this check to `build_lesson.py` where the toolchain is available, otherwise record a manual check in `PROGRESS.md`).
- **Optional stretch:** JavaScript real trace with a Babel plugin that inserts a recording call before each statement. Only run it on lesson code you wrote. Do not do this until all required phases are finished.
- **Not applicable to line mapping:** Java OOP and inheritance, JS closures and event loop, C++ pointers and memory. Use analogy, real-life section, a static diagram and a link only.

### 9.6 Validation (`scripts/validateData.js`)

For every lesson check:
- every `steps[].checkpoint` exists in every language's `lineMap`
- every `lineMap` value is between 1 and the number of lines of that language's code
- every checkpoint has a `checkpointNotes` entry
- `predict.atStep` is a valid step index and `answerIndex` is in range
- `steps.length` is between 5 and 60
- variable names listed in `visual.pointerVars` appear in at least one step
- `skillId` exists in `skills.json` and `visualLesson` is true there
- step `vars` contain only JSON-serializable values

---

## 10. Lesson UI contract (default elements only)

`StepVisualizer({ lesson })` is a client component. State: `stepIndex`, `language`, `predictAnswered`, `isPlaying`.

- `LanguageTabs`: a row of `<button>`s. The active one has `aria-pressed`.
- `CodePanel({ code, activeLine })`: `<pre>` with one line per row, the active line prefixed with `> ` and others with spaces. No syntax highlighting library.
- `VariableTable({ vars, prevVars })`: `<table>` with name and value columns, and a "changed" marker (plain text such as `(changed)`) when a value differs from `prevVars`.
- `ArrayView({ arr, pointers })`: a flex row of bordered `<div>` cells showing value, with index under each and pointer names listed under the indexes they point at. A pointer is a variable named in `visual.pointerVars` whose integer value is within range.
- `CallStackView({ frames })`: `<ol>` of frames, top of stack first, showing function name and arguments. Frames are rebuilt from steps using `depth` and `func`.
- Controls: `<button>` Back, Next, Reset, Play or Pause, and a text "Step X of N". Buttons are disabled at the ends. Play uses `useEffect` with `setInterval` and returns a cleanup function.
- `PredictPrompt`: when `stepIndex === predict.atStep` and not answered, hide Next and show the question with radio inputs and a Check button. Reveal explanation after answering, record the result via `recordPredict`, then re-enable Next.
- `RealLifePanel`: headings and lists for analogy, used in, mini project, links.
- Below the visual: a "Test yourself" link to `/assessment/[skill]` and a "Mark lesson complete" button.

No CSS animations, no libraries, no colour theme. Layout only: `flex`, `grid`, `gap`, `overflow-x-auto`, `max-w-*`, responsive `md:` prefixes.

---

## 11. Test plan

Unit tests (Vitest or Jest) in `tests/`:
- `scoring`: statuses, scores, confidence labels, readiness, improvement events, edge cases from section 3.
- `gapAnalysis`: category mapping and sorting with fixture profiles, including two hand-calculated readiness values.
- `graph`: cycle detection (positive and negative), transitive prerequisites, deterministic topological order.
- `sanitize`: emails, phones, URLs removed, length cap, idempotence.
- `matchSkills`: aliases, word boundaries (`java` must not match `javascript`, `c` must not match `react`), case-insensitivity.
- `aiClient` with a mocked provider: valid JSON, fenced JSON, invalid JSON, unknown ids, timeout, missing key.
- API routes: validation errors, a question response never leaks `answerIndex` or `misconception`, scoring route result correctness.
- `validateData`: runs against the real data and against deliberately broken fixtures.

Manual test script (record results in `PROGRESS.md`):
1. Fresh browser, landing page, start.
2. Add 3 skills manually, 1 invalid (empty), 1 duplicate.
3. Paste a sample resume, extract, untick one skill, save.
4. Pick a career, view gap.
5. Take a quiz and fail, retake and pass, confirm status and improvement event.
6. Generate roadmap, mark one done, regenerate, confirm done step kept.
7. Open a lesson in each language tab, step to the end and back, answer the prediction.
8. Dashboard numbers match.
9. Refresh on every route.
10. Remove the AI key, repeat steps 3 and 6.
11. 375 px width pass on all routes.

---

## 12. README, environment, screenshots

`.env.example`:

```
AI_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=
OPENAI_API_KEY=
OLLAMA_BASE_URL=http://localhost:11434
```

README sections: Title and one-line pitch, Problem, Solution, Feature list, Rubric-to-file mapping table, Tech stack, Architecture (route and data flow), How scoring works (constants and formulas), AI usage and safeguards, Setup (clone, `npm install`, copy `.env.example`, run), Environment variables, Scripts, Testing, Deployment, Limitations (self-assessment, no control group, regex cannot remove names, localStorage is per browser, career weights are assumptions), Future work (database and accounts, adaptive testing, Judge0 coding assessment, live debugger tracing for Java and C++, job-posting analysis, spaced repetition, pilot study, UI redesign), Source of the problem statement and how this differs from it.

Screenshots (desktop and one mobile for key screens): landing, profile with skills list, resume extraction review, careers, gap analysis, quiz question, quiz result, roadmap, lesson with code and variable table, lesson prediction prompt, dashboard, a loading state, an error or fallback state, mobile view of gap analysis and lesson.

---

## 13. Seed content guidance

Generate first drafts yourself, but flag as `reviewed: false` and list in `CONTENT_REVIEW.md`:
- Careers: Full Stack Developer, AI/Data Engineer (add a third only if time allows, for example Backend Developer).
- Quizzable skills (pick 8 to 10): variables, loops, functions, recursion, arrays, sorting, binary-search, sql, dbms-concepts, python or javascript fundamentals.
- Question quality bar: no trick questions, one clearly correct answer, distractors reflect real mistakes (off-by-one, confusing `=` and `==`, mutating a list while iterating, forgetting the base case, mixing up WHERE and HAVING), code samples under 10 lines, no ambiguity across languages (state the language).
- Lesson topics: loops, arrays, bubble-sort (`visual.type: "bars"`), binary-search, recursion (factorial or fibonacci of a small n, use `callstack`).
- Never copy questions or text verbatim from textbooks, courses or other sites.

---

## 14. Master CSE learning-platform vision and Stage A–I roadmap

SkillGraph is evolving beyond a skill-gap analyzer into an interactive visual CSE learning platform for first-year through final-year students. The learning lifecycle is:

**Discover -> Understand -> Visualize -> Implement -> Experiment -> Practice -> Assess -> Master**

### Target academic stages

- **First year:** programming fundamentals, C/Python fundamentals, problem-solving, basic data structures, computer fundamentals, and introductory web concepts.
- **Second year:** OOP, Java/C++, DSA, DBMS, digital logic, computer organization, operating-systems fundamentals, discrete mathematics, and web development.
- **Third year:** advanced DSA, operating systems, networks, software engineering, theory of computation, compiler design, AI/ML, full-stack development, databases, cloud, and cybersecurity fundamentals.
- **Final year:** advanced algorithms, distributed systems, system design, advanced AI/ML, agentic AI, cloud/DevOps, security, interviews, competitive programming, and projects.

These are flexible curriculum categories, not verified university syllabi.

### Learning content structure

Every major concept should use original educational content and, where appropriate:

- beginner and technical explanations
- clear learning objectives
- prerequisites and related concepts
- a visual explanation or accurate interactive visualization
- complete code examples and line-by-line walkthrough
- input, output, memory or execution state
- beginner, intermediate, and advanced practice
- output prediction and debugging exercises
- quiz or concept assessment
- legally accessible source references
- real-world applications and next concepts

### Subject hierarchy

Use an expandable hierarchy such as:

`Subject -> Chapter -> Topic -> Concept -> Lesson/Visualization -> Practice -> Assessment`

Subjects without implemented content must be plain text marked "Not yet available." They must not lead to empty pages or fake progress.

### Milestone 2 vertical slice

The immediate Milestone 2 target remains a complete first-year slice, preferably approximately 10 concepts:

- variables and data types
- conditions
- loops
- functions
- arrays/lists
- strings
- error handling
- complexity basics
- sorting fundamentals
- binary search

These are proposed names, not authorization to create content or claim completed lessons. The existing planned visual-lesson topics and quiz bank must be audited and reused before any new content is created.

### Textbook and source policy

- Textbooks and official documentation may guide original explanations.
- Every currently unconfirmed reference is "Needs verification."
- Do not assume editions or invent chapter, section, or page numbers.
- Do not copy or reproduce copyrighted textbook chapters, diagrams, solutions, or exercises.
- Create original diagrams, examples, exercises, and source attributions.

### Code playground boundary

Do not implement code execution in Milestone 2. Pending architecture options are:

- **Option A:** in-browser JavaScript sandbox or Python through Pyodide/WebAssembly.
- **Option B:** hosted execution through a service such as Judge0.

Before selection, an architecture review must evaluate security, cost, rate limits, language support, trust boundaries, and maintenance. Never execute untrusted student code on the application server.

### Stage A–I roadmap

| Stage | Long-term scope | Relationship to existing numbered phases |
|---|---|---|
| A — Learning Platform Foundation | Subject, chapter, concept, source-reference, lesson-content and visualization schemas | Phase 0–2 data/state foundations; major catalogue additions are future work |
| B — Learning Workspace | Subject navigation, concept pages, explanations, code walkthroughs, lesson navigation | Phase 3 profile/skills entry; extends toward future concept UI; relationship to the future learning UI is not complete |
| C — Visual Learning Engine | Reusable visualizers, algorithm, data structure, memory, OS, and network visualizations | Primarily Phase 8; existing trace infrastructure is pending |
| D — Programming Practice | Playground decision, language examples, coding exercises, debugging and execution traces | Phase 5 provides assessments; execution playground is deferred |
| E — Knowledge Assessment | Topic quizzes, difficulty levels, concept checks and performance tracking | Primarily Phase 5; future topic and adaptive assessment extensions are later |
| F — Academic Learning | Subject prep, revision, viva preparation and optional syllabus mappings | Future work; no verified syllabus mappings exist |
| G — Personalized Learning | Prerequisites, weak concepts, revision and next-concept recommendations | Partially supported by Phases 2, 5, 7 and 9 data; substantial UI/logic remains future |
| H — Advanced CSE | OS, networks, compiler design, AI/ML, distributed systems and system design | Future content; not implemented |
| I — Career Development | Placement, DSA practice, interview preparation, projects and career roadmaps | Phase 4 career/gap work; Phases 6–7 roadmap and guidance; Phase 9 dashboard |

No Stage authorizes implementation by itself. Future stages require separate implementation prompts and approval.
