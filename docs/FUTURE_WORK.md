# SkillGraph — Future Work

Items intentionally excluded from the Milestone 2 MVP to keep scope focused and prevent premature complexity:

- **UI Redesign & Theming:** Custom typography, color palettes, animations, icon libraries, and component library polish (deferred until after functional MVP).
- **Database & Authentication:** Replace `src/lib/storage.js` (`localStorage`) with a persistent database (e.g., PostgreSQL / Supabase) and user accounts so progress syncs across devices.
- **Job-Posting Weight Analysis:** Derive career skill weights in `src/data/careers.json` from real job-posting data instead of manual assumptions.
- **Adaptive Testing & Larger Question Pools:** Dynamically adjust question difficulty and expand pools beyond 5-7 questions per skill.
- **Code Execution Sandbox (Judge0):** Allow students to write and run code in assessments rather than multiple-choice only.
- **Live Debugger Tracing for Java & C++:** Replace hand-mapped line numbers with real execution traces for compiled languages.
- **Language-Specific Interactive Visualizers:** Dedicated visualizers for OOP/inheritance, JS closures/event loop, and C++ pointers/memory.
- **Spaced Repetition / Skill Decay Reminders:** Prompt users to re-verify skills based on `lastVerifiedAt`.
- **Pilot Study:** Controlled evaluation to measure causal learning gains.
