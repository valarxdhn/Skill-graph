# CSE platform implementation and verification

This work follows the five phases in the CSE platform brief. The numbered milestones in [PROGRESS.md](PROGRESS.md) describe the original SkillGraph project.

| Phase | Delivered | Acceptance gaps |
| --- | --- | --- |
| 1. Curriculum and sources | Searchable VTU 2025 course browser, validated curriculum metadata, official reference links, and tutor retrieval for selected JavaScript, Python, Java, and PostgreSQL topics | Full module and elective coverage, additional universities, textbook verification, and connectors for subjects beyond those listed below |
| 2. Sessions and history | Explicit new session and history choices, independent IDs, automatic generation from setup, saved lesson and recent chat on successful generation, explicit resumption, and deletion | A live provider run is still needed to verify generating and reopening a real completed lesson in the browser |
| 3. Teaching | Fresh lesson and quiz requests, learner objectives in prompts, server-side source retrieval for follow-ups, and allowlisted citations | Full progressive lesson sequence and live learning checks for the ten subject areas in the brief |
| 4. Interactive learning | History access from the responsive workspace, language-aware mode navigation, optional practice hints, and a revision action tied to feedback | Broader subject-specific simulations, an academic roadmap based on verified curriculum prerequisites, and comprehensive exam, lab, and interview flows |
| 5. Readiness | Build, lint, data validation, automated coverage, route smoke checks, responsive checks, and live documentation retrieval | Production deployment, live provider credentials, and complete cross-subject and browser regression coverage |

## Curriculum coverage

The browser at `/learn/curriculum` lists 35 course or activity entries across eight semesters. Thirteen entries have links to syllabus documents. Three courses have 13 selectively reviewed modules with 27 topic labels. Five reviewed Java topics link to a prefilled tutor session. The tutor resolves an official source at request time.

The source verification date is 2026-12-10. The [VTU engineering syllabus index](https://vtu.ac.in/en/b-e-scheme-syllabus/) links the first-year material, the [2025 CSE scheme](https://vtu.ac.in/pdf/2025syll3to8/34csesch.pdf) and detailed [semester 3](https://vtu.ac.in/pdf/2025syll3to8/34cscommsyll.pdf) and [semester 4](https://vtu.ac.in/pdf/2025syll3to8/4csesyll.pdf) syllabi. The final-year entries use Scheme A's published semester labels. VTU allows semesters 7 and 8 to be swapped in Scheme A, and Scheme B is not catalogued. Unreviewed module details and course options remain open. The [CS2023 knowledge areas](https://csed.acm.org/knowledge-areas/) are a separate coverage reference and do not establish VTU semester positions.

The schema supports separate scheme records and fields for subtopics, objectives, and prerequisites. The reviewed VTU syllabus files do not state formal prerequisites for the imported course records, so those mappings remain open.

### Bibliographic reference catalogue

These entries are verified as references for coverage review. Tutor retrieval uses official documentation independently of the books.

| Subject | Verified reference |
| --- | --- |
| Java | Herbert Schildt and Danny Coward, *Java: The Complete Reference*, 13th ed., McGraw Hill, ISBN 9781265058432. [Publisher](https://www.mheducation.com/highered/mhp/product/java-complete-reference-thirteenth-edition.html) |
| Operating systems | Abraham Silberschatz, Peter B. Galvin, and Greg Gagne, *Operating System Concepts*, 10th ed., Wiley, ISBN 9781119800361 for the listed Wiley format. [Publisher](https://www.wiley.com/en-us/operating-system-concepts-10th-edition-p-9781119800361) |
| Data structures and algorithms | Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, and Clifford Stein, *Introduction to Algorithms*, 4th ed., MIT Press, ISBN 9780262046305. [Publisher](https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/) |
| Databases | Avi Silberschatz, Henry F. Korth, and S. Sudarshan, *Database System Concepts*, 7th ed., McGraw-Hill, ISBN 9780078022159. [Authors’ site](https://www.db-book.com/) |

The phrase “Silver Bridge” may refer to Silberschatz. The intended reference is unconfirmed. Editions for networking, architecture, software engineering, theory of computation, compilers, AI, machine learning, discrete mathematics, and graphics still need review.

## Live source coverage

| Probe | Result |
| --- | --- |
| JavaScript arrays | Retrieved MDN documentation |
| Python data structures | Retrieved Python's official tutorial |
| Java fundamentals | Retrieved the Oracle Java Tutorials language basics page |
| Java classes and objects | Retrieved the Oracle Java Tutorials classes page |
| SQL joins | Retrieved the PostgreSQL tutorial |

The official-docs adapter searches curated topic terms. Java tutorial mappings use Oracle's JDK 8 tutorial for established fundamentals. The Java API mappings are separate and use Java SE 21 documentation. Operating systems, networking, computer architecture, AI, and software engineering do not have designated official teaching connectors in this pass. An unsupported or unlocated topic returns a source availability error.

## Storage and source handling

- The local version-one state accepts legacy session summaries. New sessions can store a validated generated lesson, up to four reference records without excerpts, and the last six conversation messages. At most twenty sessions are retained in the browser.
- Individual and bulk session deletion remove associated session check records. Topic mastery summaries are maintained separately. Corrupt session records are skipped when loading browser data.
- Lesson and generated quiz requests bypass the AI response cache. Official source retrieval still uses the bounded source cache.
- Follow-up requests use evidence retrieved by the server. Only titles or URLs that match the retrieved documents survive citation filtering. The HTTP client restricts source requests to configured HTTPS origins and paths and rejects redirects.
- Code Lab continues to use the bounded JavaScript interpreter. The workspace hides that control when another language is selected.

## Verification

Use `npm ci` and `npm run dev` for local setup. Configure a server-side provider using [.env.example](../.env.example) and the [README](../README.md) before running a real lesson and feedback check.

- `npm test`: 135 tests passed across 29 files.
- `npm run lint`, `npm run validate-data`, and `npm run build`: passed.
- Production HTTP smoke checks returned 200 for home, profile, skills, careers, analysis, arrays assessment, dashboard, roadmap, analytics, tutor, and curriculum.
- Browser checks covered course filtering at 390px, history layout at 1440px, missing-provider handling, return to tutor home after reload, explicit session resumption, and two separate records for the same topic.
- Official documentation was retrieved in a network-enabled Node.js run for all five probes above. No provider was configured for an end-to-end real AI generation run. Mocked routes cover source use and provider failure.
