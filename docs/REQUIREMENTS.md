# SkillGraph — Assessment Requirements Checklist

Every rubric item from `.agent/skills/skillgraph-builder/SKILL.md` (Section 2) must have a file path and manual verification before final submission.

## Problem Source

- [ ] Problem source confirmed (InPulse Portal problem statement OR Product Hunt product) — documented in `docs/DECISIONS.md`

## A. React / Next.js

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| Functional components | [ ] | |
| JSX | [ ] | |
| Component architecture | [ ] | |
| Props with destructuring | [ ] | |
| Reusable components (used in 2+ places) | [ ] | |
| Conditional rendering | [ ] | |
| Dynamic list rendering (with stable `key`s) | [ ] | |
| Routing and navigation (App Router) | [ ] | |

## B. State and Communication

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| `useState` | [ ] | |
| `useEffect` | [ ] | |
| Event handling | [ ] | |
| Objects and arrays in state (immutable updates) | [ ] | |
| Component communication | [ ] | |
| Controlled form components | [ ] | |
| Form handling and validation | [ ] | |
| React Context API (`createContext`, Provider, `useContext`) | [ ] | |

## C. Tailwind CSS

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| Clean usable interface | [ ] | |
| Flexbox and Grid layouts | [ ] | |
| Reusable UI elements (cards, forms, buttons, navigation) | [ ] | |
| Responsive on desktop and mobile (375px+) | [ ] | |

## D. API Integration

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| REST APIs with Fetch | [ ] | |
| Display dynamic data | [ ] | |
| Loading and error handling | [ ] | |
| CRUD where applicable (skills, roadmap) | [ ] | |

## E. AI Integration

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| Meaningful AI feature solving a specific problem (OpenAI / Gemini / Ollama) | [ ] | |
| Deterministic fallback when AI key is missing or fails | [ ] | |
| Server-side only (API keys never exposed to client) | [ ] | |

## F. Submission Hygiene

| Requirement | Done | Where implemented (file path) |
|---|---|---|
| GitHub repository link | [ ] | |
| Live deployed link (Vercel) | [ ] | |
| Screenshots captured | [ ] | |
| No API keys committed (`.env.local` ignored, `.env.example` present) | [ ] | `.gitignore`, `.env.example` |
