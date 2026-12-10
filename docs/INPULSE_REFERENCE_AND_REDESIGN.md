# SkillGraph academic workspace redesign

This document records the earlier InPulse reference pass. The current student interface uses a warm cream and apricot animated background, chocolate text, and turmeric primary actions. The interactive landing page at `/welcome` uses its own apricot action treatment. Measurements below refer to the reference pass.

## Reference and design decisions

An isolated Chrome visit to https://app.inpulse.education/ redirected to the public sign-in screen. No authenticated application access was available. The public UI showed Manrope, dark heading text, a pale canvas, violet actions and illustrated academic symbols. The dashboard, sidebar, charts, authenticated menus, transitions and their responsive behavior could not be verified. The decisions in the last column belong to SkillGraph.

| Design area | InPulse observation | SkillGraph adaptation |
|---|---|---|
| Navigation | Sign-in and recovery available publicly; internal hierarchy unavailable | Persistent grouped navy navigation on desktop, collapsible rail and existing keyboard-accessible drawer |
| Dashboard | Private | Separate the decision about what to study on Home from activity and assessment reporting on Dashboard |
| Typography | Manrope sans serif; prominent welcome heading | Local system sans, fluid display headings, readable lesson paragraphs and tabular numeric data |
| Colors | Sampled canvas #f7f8fa, text #020817, principal action #786cf9 | Navy chrome, muted blue surfaces and cyan selection. Reading surfaces follow system light/dark preference |
| Cards | Form fields and primary action visually grouped | Bordered surfaces with shared spacing and restrained depth |
| Data visualization | No public charts available | Seven activity tracks use the same scale and baseline, with visible counts; skill verification and roadmap bars use stored records |
| Page structure | One clear sign-in task | One prominent learning/resume action and contextual secondary destinations |
| Responsive layout | Authenticated breakpoints unavailable | Stacked phone layouts, wrapping controls, tablet drawer, bounded desktop reading width |
| Interactions | Labeled credentials, recovery and submit actions | Visible focus, pressed/active states, reduced-motion support, contextual workspace navigation |

## Route coverage

| Route | Presentation |
|---|---|
| Home | Welcome and resume/start action; adjacent live skill and career summary; recent sessions and recommendation |
| Dashboard | Learning counts, aligned weekly activity, subject progress, links back to recent sessions |
| Explore | Search, domain navigation and concept cards in the shared system; direct learning and assessment destinations |
| Search | Grouped results with counts; direct tutor launch for an open-ended search |
| AI Tutor | Icon-and-text workspace navigation, responsive outline, reading pane, chat, visual player and practice |
| Curriculum | Year navigation, scheme/semester filters, course-code rows, expandable modules and reference links |
| Skills | Categorized skill management with verification labels, self-rating controls and assessment entry points |
| Careers | Career cards and selected-goal actions use the same action hierarchy as Home |
| Analysis | Skill gaps and recommendations share the progress and reading surfaces |
| Assessment | Bounded single-question workspace, marked choices, review, submission and feedback |
| Analytics | Stored activity and skill statistics with aligned numeric typography and responsive indicators |
| Roadmap | Sequenced topics and prerequisite-aware progress with a consistent accent |
| Profile | Academic identity rail, navy banner, profile and settings forms, preferences and résumé entry |

The redesign reuses AppShell, Sidebar, Topbar, PageHeader, StatCard, ProgressBar, SearchInput and the existing workspace components. Home, Dashboard, Search and tutor navigation received direct composition changes. Other pages use the shared styling and retain their task-specific layouts. Motion for React continues to animate progress changes and visual-player objects. Existing lightweight transitions and reduced-motion support remain. No dependencies or schema migrations were required.

## Verification

Baseline and final checks passed ESLint, all 157 tests in 31 files and the Next.js production build. Data validation passed for 45 skills, three careers and 54 questions. Sixteen API routes passed HTTP method/status smoke checks. Browser checks covered 13 routes at 320, 375, 390, 430, 768, 1024, 1280, 1440, 1600 and 2560 pixels. The interaction sequence covered navigation, focus restoration, keyboard search, profile persistence, skills, careers, roadmap completion, SQL assessment, tutor outage/retry, history, resume and reduced motion. Screenshots cover all routes at 390, 768 and 1440 pixels.

Production emitted 38 JS/CSS chunks both times. Total gzip size across the entire build grew from 447,934 to 449,559 bytes, an increase of 1,625 bytes (0.36%). This is an aggregate asset comparison, not a measurement of per-route speed. No new external fonts, images or animation libraries load with the application.

Live video still requires a configured Gemini video service. Alternate AI provider availability and cross-browser accessibility certification were outside this redesign's verification.
Live Groq verification produced a three-section cited Binary Search lesson, a three-step visual and a contextual chat response. Repeated rate limits blocked practice grading; a second run was rejected by the lesson validator. Full live quiz and review were not reverified in this pass.
