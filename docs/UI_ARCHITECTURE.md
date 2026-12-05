# SkillGraph UI Architecture

## Application Shell & Layout

All routes share `AppShell` ([src/components/layout/AppShell.jsx](file:///src/components/layout/AppShell.jsx)), which preserves the existing zinc/white/dark color palette (`globals.css`) without modifying color tokens.

- **Landing Page (`/`):** Renders a compact top header, hero with workspace preview, 5-stage learning cycle, 6 core capability cards, 4-step workflow, transparency notice, architecture check, and footer.
- **Application Routes (`/dashboard`, `/learn`, `/explore`, `/skills`, `/assessment/[skill]`, `/analysis`, `/roadmap`, `/careers`, `/analytics`, `/profile`):**
  - **Left Sidebar** ([Sidebar.jsx](file:///c:/Users/valar/OneDrive/Desktop/projects/skillgraph/src/components/layout/Sidebar.jsx)): Collapsible on desktop (`w-64` / `w-16`) and slide-over drawer on mobile, organized into `Learning`, `Skills`, `Career`, and `Personal` sections with active-route highlighting.
  - **Topbar** ([Topbar.jsx](file:///c:/Users/valar/OneDrive/Desktop/projects/skillgraph/src/components/layout/Topbar.jsx)): Displays current page title, mobile menu toggle, concept search bar routing to `/explore?q=...`, and learner profile dropdown.

## Pages & Data Sources

| Route | Purpose | Data Source |
|---|---|---|
| `/` | Product landing page & workflow overview | Static copy + `ArchitectureDemo` |
| `/dashboard` | Welcome, KPI overview, Continue Learning, Recommendations, Activity chart, Roadmap preview, Category verification, Recent activity | `AppContext`, `skills.json`, `careers.json`, `learningState.js`, `studentSkillAnalysis.js` |
| `/learn` | 2-column AI Tutor workspace + Controlled JS Execution Trace + Learning sidebar | `/api/knowledge`, `/api/teach`, `/api/teach/feedback`, `/api/trace`, `AppContext` |
| `/explore` | Searchable, category-filtered concept discovery with prerequisite and quiz availability | `skills.json`, `AppContext` |
| `/skills` | Master catalogue search/filter and student skill CRUD | `/api/skills`, `AppContext`, `skillCatalog.js` |
| `/assessment/[skill]` | Server-scored quizzes with review and misconception feedback | `/api/questions/[skillId]`, `/api/assessment/score`, `AppContext` |
| `/analysis` | Deterministic career coverage and gap breakdown | `careers.json`, `skills.json`, `studentSkillAnalysis.js` |
| `/roadmap` | Prerequisite-ordered learning roadmap and task completion | `/api/roadmap`, `AppContext` |
| `/careers` | Career requirement explorer and target selection | `/api/careers`, `/api/skills`, `AppContext` |
| `/analytics` | Assessment score trajectory, verification distribution, repeated misconceptions, improvement history | `AppContext` (`progress`, `studentModel`) |
| `/profile` | Local profile, education, target career, and AI resume extraction | `AppContext`, `/api/extract-skills` |

## Reusable Components

- **Layout:** `AppShell.jsx`, `Sidebar.jsx`, `Topbar.jsx`
- **Common:** `Icons.jsx`, `ProgressBar.jsx`, `SearchInput.jsx`, `PageHeader.jsx`, `StatCard.jsx`, `EmptyState.jsx`, `LoadingState.jsx`, `StatusMessage.jsx`, `SkillStatusBadge.jsx`, `SkillCatalogCard.jsx`, `FormField.jsx`
- **Visualization:** `VisualizationRenderer.jsx`, `ArrayVisualizer.jsx`, `SortingVisualizer.jsx`, `LinkedListVisualizer.jsx`, `TreeVisualizer.jsx`, `GraphVisualizer.jsx`, `VariableInspector.jsx`, `ExecutionControls.jsx`
