# SkillGraph API

All successful responses use `{ "success": true, "data": ..., "error": null }`. All error responses use `{ "success": false, "data": null, "error": { "code", "message" } }`.

## Catalogues

### `GET /api/skills`

Returns the validated skill catalogue.

- Success: `200`
- Invalid server data: `500`

### `GET /api/careers`

Returns the validated career catalogue.

- Success: `200`
- Invalid server data: `500`

## Assessment questions

### `GET /api/questions/[skillId]`

Returns public questions for a quizzable skill.

Query parameters:

- `count`: number of questions, default `5`
- `exclude`: comma-separated question IDs to avoid on retakes

Example:

`GET /api/questions/sql?count=5&exclude=sql-q1,sql-q2`

The response contains:

- `skillId`
- `questions[]`: `id`, `skillId`, `difficulty`, `prompt`, `options`

Public questions do not contain `answerIndex`, `explanation`, `misconception`, or `reviewed`.

Errors:

- `400 INVALID_SKILL_ID`
- `404 SKILL_NOT_FOUND`
- `422 SKILL_NOT_QUIZZABLE`
- `404 QUESTIONS_NOT_FOUND`
- `500 INVALID_SERVER_DATA` or `INTERNAL_ERROR`

## Assessment scoring

### `POST /api/assessment/score`

Scores submitted answers on the server.

Request:

```json
{
  "skillId": "sql",
  "answers": [
    { "questionId": "sql-q1", "selectedIndex": 2 }
  ]
}
```

Response:

```json
{
  "correct": 4,
  "total": 5,
  "percent": 80,
  "confidence": "Low confidence",
  "results": [
    {
      "questionId": "sql-q1",
      "correct": true,
      "correctIndex": 2,
      "explanation": "The query selects matching rows.",
      "misconception": null
    }
  ]
}
```

Scoring uses the spec constants:

- Passing percent: `70`
- Valid attempt minimum: `5` questions
- Confidence: under 5 `Not enough questions`, 5–9 `Low confidence`, 10+ `Medium confidence`

Errors:

- `400 INVALID_REQUEST`
- `404 SKILL_NOT_FOUND`
- `422 SKILL_NOT_QUIZZABLE`
- `404 QUESTION_NOT_FOUND`

## AI resume extraction

### `POST /api/extract-skills`

Sanitizes resume text, calls the configured provider, validates skill IDs and output shape,
and returns a review-only skill list. It always returns deterministic alias matches when no
provider key is configured or provider output is invalid.

```json
{
  "skills": [
    { "skillId": "sql", "level": "beginner", "evidence": "" }
  ],
  "droppedCount": 0,
  "usedFallback": true
}
```

## AI roadmap guidance

### `POST /api/roadmap`

Orders roadmap skills in code, caps the result at 15 steps, and asks the provider only to
generate short `why` and `tip` text. Unknown IDs and malformed requests are rejected.

## External knowledge discovery

### `GET /api/knowledge?topic=JavaScript%20arrays&language=javascript`

Looks up official documentation using a topic and the selected language. Supported values
are `javascript`, `python`, `java`, and `sql`. JavaScript uses MDN search. The other
languages use curated documentation mappings. A source
includes its title, canonical URL, short extracted excerpt, retrieval timestamp, SHA-256
content hash, relevance score, official-source reliability score, freshness state,
attribution, and license metadata.

The source cache is process-local, capped at 100 topic/language entries, fresh for one hour,
and may serve stale entries for at most 24 hours during source outages. Requests are
serialized per host with a conservative one-request-per-second interval. An upstream 429
returns a retryable error with `Retry-After`. This limit/cache is best-effort per process,
not global across deployment instances.

## Dynamic teaching

### `POST /api/teach`

Request:

```json
{
  "topic": "JavaScript arrays",
  "language": "javascript",
  "objective": "Explain how indices relate to length",
  "learnerLevel": "beginner",
  "knownConcepts": [],
  "history": []
}
```

The objective is optional. The server retrieves official documentation, adjusts requested depth from validated
same-topic assessment history, and generates a new structured lesson through the configured
Gemini, OpenAI, or Ollama provider. Lesson shape includes objectives, prerequisites,
explanation, analogy, worked examples, demonstrations, common mistakes, exercises, a
question, and strict visualization instructions. The response clearly marks its AI/source
origin and says visualization frames are illustrative, not executed.

### `POST /api/teach/feedback`

Accepts the generated lesson, the student's short-answer response, question, level, topic,
and bounded prior learning history. It retrieves source context again on the server and asks
the provider to evaluate demonstrated reasoning, identify misconceptions, and offer an
alternative explanation. A deterministic 80% threshold determines whether the student may
advance; lesson completion alone never grants mastery. Only a bounded summary is persisted
in the browser, not the raw answer.

Both teaching endpoints validate request and provider output. Missing keys, invalid
structured output, timeouts, source outages, and provider/source rate limits are explicit
errors. Unlike resume extraction and career-roadmap text, teaching does not return a
hardcoded lesson when AI is unavailable.

### `POST /api/teach/chat`

Accepts a topic, language, question, optional lesson context, and a bounded conversation.
The server retrieves documentation for the topic and language. Returned citations must
match its retrieved titles or URLs. Legacy client-supplied source excerpts do not enter
the prompt.

## Dynamic lesson quizzes

### `POST /api/teach/quiz`

Generates 2–5 lesson-aligned questions (`mcq`, `conceptual`, `output-prediction`, `code-reading`, `problem-solving`) via the configured AI provider, stores the answer key server-side under `quizId`, and returns only public question fields (`id`, `type`, `difficulty`, `prompt`, `codeSnippet`, `options`, `hint`, `concept`).

### `POST /api/teach/quiz/score`

Accepts `{ quizId, topic, difficulty, answers, history }`, evaluates objective questions deterministically and open-ended responses semantically, returns per-question feedback/explanations, and computes advancement recommendations.

## Controlled execution trace

### `POST /api/trace`

Executes a bounded JavaScript subset (variables, arithmetic/logical/comparison operators, `if/else`, `for`/`while`, arrays, basic functions, `console.log`) in a pure-JS controlled interpreter (`src/lib/trace/interpreter.js`) without `eval`, `new Function`, or arbitrary server execution.

Request:

```json
{
  "code": "let nums = [2, 4];\nconsole.log(nums.length);",
  "language": "javascript",
  "maxSteps": 100
}
```

Returns `{ language, traceKind: "controlled-interpreter", totalSteps, truncated, output, events }` where each event includes `step`, `line`, `operation`, `variables`, `dataStructures`, `output`, `explanation`, and `status`. Unsupported languages return `400 UNSUPPORTED_TRACE_LANGUAGE`; infinite loops exceeding `maxSteps` return `422 MAX_STEPS_EXCEEDED`.
