# Student workspace redesign

## Navigation and layout

The audit found two competing home screens, a skill-only top-bar search, shared components that silently dropped their action links, and an assessment retry button that stayed on the error screen. Home now owns the next study action. The dashboard summarizes completed activity. Every student route uses the same shell.

| Page | Student workflow |
| --- | --- |
| Home | Start a session, open history, resume a saved lesson, or follow a review recommendation based on the latest topic check. |
| Learn | Enter a topic directly or expand optional study preferences. Review lesson sections one at a time. Use the workspace modes for examples, code, questions and practice. |
| My Subjects | Browse by year, semester, scheme, course code or reviewed topic. Open the official listing or a linked tutor topic. Course cards identify partial coverage. |
| Skills | Search, filter and group skills. Adjust self-ratings, open a lesson or take an available assessment. Assessment results determine verification. |
| Career goals | Compare the seeded careers, expand their skill requirements and choose a target. |
| Skill progress | Review demonstrated, developing, missing and unassessed skills. Follow a career requirement or prerequisite into a lesson. |
| Concepts and assessments | Browse concepts and prerequisites. The assessment shortcut on Home filters the catalogue to assessed skills. |
| Assessment | Start, answer one question at a time, flag questions, review choices and submit. Scoring stays on the server. If scoring fails, choices remain available. |
| Dashboard and activity history | Review the last seven days of recorded events, subjects studied, assessment results, milestones, weak skills and changes over time. |
| Roadmap | Generate a career-oriented sequence, filter by study status, review prerequisites and open lessons and mark steps complete. Saved step IDs remain available on reload. |
| Profile | Edit personal and academic details, study preferences and career goal. Resume extraction and device diagnostics remain available. |
| Search | Search subjects, modules, reviewed topics and subtopics, skills and saved sessions locally. Course results open the matching semester and course. Session results resume the specific saved record. |

## Components and interaction

- `AppShell`, `Sidebar` and `Topbar` share route navigation, a skip link, a persistent desktop collapse preference, a modal mobile drawer and global search. The profile disclosure and drawer support the keyboard.
- `globals.css` defines shared surfaces, borders, text, action, focus and semantic status colors. Shared button styles use native links and buttons. `PageHeader`, `EmptyState`, `ProgressBar`, `StatCard`, `SearchInput` and `LoadingState` serve the page-level workflows.
- Lucide React supplies the interface icons. The existing SkillGraph logo stays in place. Motion for React's small animation hook animates changes to progress bars. CSS handles page entry, pressed states, drawer and disclosure transitions. Reduced-motion preferences disable decorative movement.
- The workspace and visualization renderer are loaded on demand. Storage diagnostics load when opened. Global search builds its curriculum index once per loaded search module and defers filtering while typing. Sidebar links fetch their destination on navigation.
- Profile additions are optional bounded fields in the existing Zod schemas. Existing profiles and saved sessions keep their storage format. The app continues to store learning data in the current browser.

## Previous redesign measurements

The production browser checks used an isolated Chrome profile and local Next.js production servers. The comparison build used commit `cb52831`. Screenshots covered the 13 page types at 375, 768 and 1440 pixels. Viewport checks covered 375, 430, 768, 1280 and 1600 pixels.

| Cold route | Script bytes before | Script bytes after | DOMContentLoaded before | DOMContentLoaded after |
| --- | ---: | ---: | ---: | ---: |
| Home | 246,322 | 225,923 | 318 ms | 127 ms |
| Learn | 272,875 | 210,259 | 131 ms | 237 ms |
| Dashboard | 269,377 | 237,441 | 153 ms | 158 ms |

Figures are medians of three fresh browser contexts per route on localhost. Script bytes are the sum of encoded response sizes of script-initiated resources recorded when the main heading became visible. DOMContentLoaded is measured from navigation start. Background load and prefetch timing varied. Total emitted JavaScript across all routes grew from 1,082,855 to 1,130,994 bytes, including the new search route and deferred chunks.

Functional checks covered keyboard dismissal and focus return, curriculum search, profile persistence, career selection, roadmap completion, skill addition, one-question assessments and scoring, assessment-load failure and retry, session history, direct resume, and tutor outage messaging. A saved lesson fixture exercised the outline, previous/next controls and tutor input on small and large screens. The actual unconfigured tutor returned its unavailable state. Live generated lesson quality requires a configured provider.

Run `npm install`, `npm run lint`, `npm test`, `npm run validate-data` and `npm run build` to reproduce the project checks. Use `npm run start` to serve the build. npm reported existing ESLint 10 peer-range warnings from plugins included by eslint-config-next.

## Data limits

The curriculum displays reviewed data from the course catalogue. Missing module details, textbook mappings, academic prerequisite links and completion records require additional evidence. Roadmaps use the existing career skill graph. The weekly chart counts saved session starts, assessment attempts and tutor checks. Clearing history or exceeding the retained session limit changes what can be shown. Session counts and checked topics are distinct from syllabus completion.

## Current production comparison

Baseline is main at 494cd24. Each pair shows baseline → redesigned, using the median of three fresh local Chrome contexts at 1440px. Script size is encoded bytes. Heading time is elapsed navigation time until the main heading was visible. Click time includes browser-automation overhead for collapsing the sidebar and observing its updated control.

| Route | DOMContentLoaded (ms) | Largest contentful paint (ms) | Heading (ms) | Sidebar click (ms) | Resource requests | Script bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 45 → 66 | 296 → 376 | 310 → 376 | 66 → 65 | 31 → 31 | 225,923 → 227,667 |
| AI Tutor | 49 → 71 | 536 → 364 | 521 → 339 | 45 → 49 | 18 → 16 | 210,259 → 211,152 |
| Curriculum | 127 → 127 | 148 → 172 | 314 → 375 | 59 → 58 | 19 → 19 | 214,085 → 215,027 |

Total emitted JavaScript across 29 chunks increased from 1,130,994 to 1,150,540 bytes. Tutor paint and heading visibility improved in this sample. Home and curriculum paint regressed. Three localhost samples do not characterize student network or device performance.

The final clean install retained 378 packages. Lint, 138 tests across 29 files, data validation and the Next.js production build passed. See the follow-up in UI_REDESIGN_AUDIT.md for responsive and functional coverage.
