# SkillGraph — Content Review Log

Existing domain data (`skills.json`, `careers.json`, and `questions.json`) remains marked `"reviewed": false` until reviewed by the project author or a subject-matter reviewer. The dynamic teaching engine must not add a static lesson/question catalogue: it retrieves current source material and generates learner-specific lessons at request time.

## Review categories

Educational content must be checked for:

- technical and programming correctness
- beginner-level clarity
- source reliability
- exact bibliographic metadata
- copyright compliance
- visualization accuracy
- code correctness
- prerequisites and progression
- misconceptions and quiz distractors
- difficulty labeling
- licensing of links and externally referenced material

No content is considered verified until the relevant source or subject-matter evidence has actually been checked.

## Pending existing content

- **Skills Taxonomy:** 45 skills across 8 categories, aliases and prerequisite relationships (`reviewed: false`).
- **Careers:** 3 careers with assumed weights (`source: "assumption"`, `reviewed: false`).
- **Questions:** 54 seed questions across 9 quizzable skills, with misconception-tagged distractors (`reviewed: false`).
- **Dynamic teaching:** Initial JavaScript-only slice retrieves official MDN documentation and generates lessons, questions, examples, exercises, feedback, and visualization instructions via the configured provider. Each response identifies source attribution and retrieval metadata.
- **Visualizations:** Current model-generated frames are schema-validated illustrations, not traces of real execution. Never report them as actual program output.
- **Legacy assessments:** Fixed questions remain in the existing skill-assessment workflow only; they are not the dynamic teaching engine's question bank.

## Proposed Milestone 2 vertical slice

Before building new content, audit and improve existing data. A proposed first-year CSE slice is approximately 10 concepts:

1. variables and data types
2. conditions
3. loops
4. functions
5. arrays/lists
6. strings
7. error handling
8. complexity basics
9. sorting fundamentals
10. binary search

This list remains a possible expansion guide, not a static-content backlog. Current teaching supports JavaScript topics retrieved from MDN; additional topics and sources must be generated dynamically and source-grounded.

## Textbook verification status

The following are starting references only. Every entry currently needs verification of title, edition, authorship, chapter/section, and legally accessible source:

- Java: Herbert Schildt or official Java documentation
- C: Kernighan and Ritchie or official C standards/compiler documentation
- C++: Bjarne Stroustrup or official C++ documentation
- Python: official Python documentation and a confirmed programming textbook
- DSA: Cormen et al.; Weiss
- Operating systems: Silberschatz et al.; Tanenbaum and Bos
- Networks: Kurose and Ross; Tanenbaum and Wetherall
- DBMS: Silberschatz, Korth and Sudarshan
- Computer organization: Patterson and Hennessy
- AI: Russell and Norvig

Do not record page numbers or chapter numbers until they are verified by the project owner against a specific edition. Do not reproduce copyrighted content.
