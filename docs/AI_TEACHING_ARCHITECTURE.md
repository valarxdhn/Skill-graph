# AI-Native Teaching Architecture

The [CSE phase report](CSE_PLATFORM_PHASES.md) records the current connector matrix, browser session behavior, and verification. Lesson and quiz generation bypass the AI response cache, and the tutor uses the document cache for source retrieval.

## Architecture decision

SkillGraph will generate teaching material at request time from retrieved external
documentation and a configured AI provider. The existing skill, career, and quiz seed files
remain for the earlier profile, career-analysis, and assessment workflows; they are not the
content source for the learning engine. Generated teaching content is not stored as a static
lesson catalogue.

No database or authentication has been approved. The current learner profile and progress
remain in validated, versioned browser `localStorage`. Server caches are bounded and
process-local; production deployments with multiple/ephemeral instances will need an
approved shared cache before claiming cross-instance persistence.

## Request and trust boundaries

1. The browser sends a topic, supported language, and bounded learner context to a Route
   Handler. It never submits an arbitrary source URL.
2. The retrieval layer uses MDN search or curated official mappings for Python, Java,
   and SQL topics. It validates URLs, retrieves bounded text, scores relevance, and
   deduplicates by canonical URL and content hash.
3. Each source carries its URL, title, retrieval timestamp, SHA-256 content hash, source
   reliability classification, freshness, and attribution/license metadata.
4. The provider layer receives source excerpts and learner context, returns JSON validated
   against strict Zod schemas, and cannot return executable UI code. Provider credentials
   stay on the server.
5. The UI displays generated teaching separately from retrieved sources and labels
   visual traces as illustrative, not executed.
6. Only learning assessment summaries (topic, level, score, misconceptions, timestamp) are
   persisted. Raw answer text and retrieved excerpts are not added to browser progress.

External retrieval uses the documented MDN search API and documentation pages. Requests
have timeouts and bounded results. The engine does not scrape user-supplied sites or bypass
access controls. An unavailable source is a visible retrieval error unless a recent,
explicitly marked stale cache entry is available. Source excerpts are short, transformed
into original explanations, and accompanied by attribution.

## Teaching workflow

- **Prepare:** combine topic/language, self-reported level, previous mastery, and previous
  misconceptions; retrieve source excerpts; generate objectives, prerequisites, explanation,
  analogy, practical worked example, staged demonstration, common mistakes, a question,
  exercises, an assessment prompt, and structured visualization instructions.
- **Question first:** show the generated check question before the answer or feedback.
- **Respond:** send the student's answer and the lesson's source-backed context to the
  provider for misconception diagnosis, constructive feedback, an alternative explanation,
  a mastery score, and a suggested next action.
- **Adapt:** deterministic policy maps previous and current mastery to the next requested
  depth. A score below 80% requests a simpler alternative explanation and another practice
  step; scores at or above 80% permit the next difficulty. Completion alone never grants
  mastery.
- **Persist:** append a validated learning assessment summary to existing app progress.

AI assessment is an estimate, not a credential. The threshold is deterministic, but the
quality of a provider's evaluation remains subject to model limitations and should be
reviewed with external evaluation before high-stakes use.

## Visualization and trace contract

The model may return only a structured visualization type and bounded frames containing
labels, variable values, array items, active indexes, and output text. The renderer uses
ordinary React components; it never evaluates model-generated HTML, JavaScript, or code.

These are illustrative AI-generated state changes, not actual program execution. A future
trace-engine stage must use a controlled interpreter or isolated execution service and keep
execution events separate from their renderers before representing a trace as executed.

## Provider behavior and failure handling

- Gemini, OpenAI, and Ollama remain supported behind `src/lib/aiClient.js`.
- Provider output is parsed and Zod-validated; provider failures, missing keys, invalid
  structured output, timeouts, and rate limits are surfaced with explicit codes.
- Resume extraction and career-roadmap guidance may keep their documented deterministic
  fallbacks. Dynamic teaching does not substitute a hardcoded lesson when retrieval or AI
  is unavailable; the UI explains the failure and offers a retry.
- Rate limiting in a single process is best-effort. A production deployment must use a
  trusted edge/API gateway limit for globally effective controls.

## Cache policy

The external-source cache is keyed by normalized topic and language, bounded to 100 entries,
fresh for one hour, and may serve stale entries for up to 24 hours when retrieval fails.
Entries record source URL, title, retrieved-at time, content hash, reliability, freshness,
and attribution. AI-generated lessons are not reused across different learner context;
their cache key includes lesson inputs. Caches are optimizations, not durable student state.

## Implementation stages

1. **Knowledge retrieval and schemas:** allowlisted official-source discovery, safe content
   extraction, source metadata, deduplication, bounded caching, and retrieval tests.
2. **Dynamic teaching workflow:** source-grounded lesson generation, question-first
   assessment, feedback, provider error handling, and a retryable learning UI.
3. **Adaptive learner state:** persist bounded mastery history; alter requested depth and
   teaching strategy from assessed performance and misconceptions.
4. **Visualization framework:** validate AI visualization instructions and render the
   supported array/variable/trace primitives without executing generated code.
5. **Hardening and expansion:** test provider/source failures, privacy and rate limits;
   add more authoritative source connectors only after their APIs, terms, attribution, and
   extraction methods are reviewed.
6. **Real execution (separate decision):** evaluate interpreter/sandbox choices, isolation,
   resource limits, language coverage, cost, and operational risk. No untrusted code is run
   by this implementation.

## Current implementation boundary

The workspace supports JavaScript and selected Python, Java, and PostgreSQL topics.
The controlled interpreter handles a bounded JavaScript subset. Curriculum breadth,
live provider verification, durable shared caching, and deployment-wide limits are
tracked in the [phase report](CSE_PLATFORM_PHASES.md).

## Dynamic AI Visual Learning Engine

- **Declarative Visual Contract (`src/lib/visualization/universalSpec.js`)**: `UniversalVisualSpecSchema` defines Zod-validated declarative JSON scenes (`containers`, `objects`, `relationships`, `parameters`, `initialState`, `steps` with `whatChanged`/`whyItChanged`/`whatToNotice`/`conceptLink`/`whatHappensNext`, and `finalState`). Rejects executable markup, dangling references, and out-of-bounds object counts.
- **Dynamic Generation API (`POST /api/teach/visualize`, `src/lib/visualization/dynamicVisualizer.js`)**: Generates on-demand visual specifications for open-ended topics without predefined topic limits, returning explicit errors when the AI provider is unavailable.
- **Generic Renderer (`src/components/visualization/UniversalVisualCanvas.jsx` & lazy-loaded `Universal3DCanvas.jsx`)**: Renders 2D container/flow/network/grid/timeline scenes and optional interactive 3D scenes (with 2D fallback and `prefers-reduced-motion` support) inside `VisualizationRenderer.jsx`.
- **Tutor Integration (`POST /api/teach/chat`)**: Accepts `visualizationContext` so follow-up questions reference the active visual step and selected object.

## Open-topic discovery and lesson preparation

Catalogue labels with ambiguous search results have reviewed publisher URLs in `catalogueReferences.js`. The adapter fetches bounded excerpts at request time and includes the original links. Combined topics such as NumPy and pandas can cite both projects. Java curriculum concepts retain their subject when opened from a module.

Other topics use subject-specific connectors or English Wikipedia discovery. When a specialized lookup finds no matching page, lesson and source requests can search educational references with the language included. Source outages and rate limits remain visible. Generation validates the provider response and can retry with concise validation feedback.

The teaching endpoint accepts optional `Accept: application/x-ndjson`. After validation and provider configuration checks, each newline-delimited object identifies an active stage or carries the terminal result, application status and retry delay. Ranking emits its stage when fresh sources are evaluated. A cache hit can skip it. Existing JSON clients receive the original response format. The UI only opens a lesson after successful generation.

New lessons require two to four teaching sections. Each section links to a source from the retrieved set. The index check establishes where a citation points. It does not independently verify every statement. Previously saved lessons can still open without these indexes.

The workspace connects a generated visual to contextual questions, written practice, a quiz and session review. The session saves its visual, source links and up to 30 recent activity entries. Successful practice and quiz grading also update learning history. When written quiz answers cannot be graded, the workspace retains the form for retry and records no score. Quiz drafts depend on the open workspace and the server's 30-minute quiz lifetime.
