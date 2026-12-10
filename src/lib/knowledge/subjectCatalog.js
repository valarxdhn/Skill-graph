export const SUBJECT_SOURCE_REGISTRY = [
  {
    id: "web-development",
    subject: "Web Development",
    description: "JavaScript fundamentals, DOM/browser APIs, async programming, and modern web architecture.",
    skillCategories: ["web", "languages"],
    liveRetrieval: true,
    defaultLanguage: "javascript",
    sources: [
      {
        sourceId: "mdn-web-docs",
        title: "MDN Web Docs (JavaScript & Web APIs)",
        author: "Mozilla & MDN Contributors",
        publisher: "Mozilla",
        url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
        accessType: "official-api",
        license: "CC BY-SA 2.5",
        retrievalMethod: "mdn-search-api",
        verified: true,
      },
    ],
  },
  {
    id: "dsa",
    subject: "Data Structures and Algorithms",
    description: "Arrays, linked structures, trees, graphs, sorting, searching, and algorithmic complexity.",
    skillCategories: ["dsa", "programming-basics"],
    liveRetrieval: true,
    defaultLanguage: "javascript",
    sources: [
      {
        sourceId: "opendsa",
        title: "OpenDSA Data Structures and Algorithms",
        author: "Cliff Shaffer et al.",
        publisher: "Virginia Tech",
        url: "https://opendsa-server.cs.vt.edu/",
        accessType: "open-educational-resource",
        license: "MIT / Open Educational Resource",
        retrievalMethod: "reference-link",
        verified: true,
      },
      {
        sourceId: "mdn-dsa-js",
        title: "MDN JavaScript Data Structures",
        author: "Mozilla & MDN Contributors",
        publisher: "Mozilla",
        url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures",
        accessType: "official-api",
        license: "CC BY-SA 2.5",
        retrievalMethod: "mdn-search-api",
        verified: true,
      },
    ],
  },
  {
    id: "python",
    subject: "Python Programming",
    description: "Python syntax, standard library data structures, functions, and problem solving.",
    skillCategories: [],
    liveRetrieval: true,
    defaultLanguage: "python",
    sources: [
      {
        sourceId: "python-official",
        title: "Python 3 Official Documentation",
        author: "Python Software Foundation",
        publisher: "PSF",
        url: "https://docs.python.org/3/",
        accessType: "official-docs",
        license: "PSF License / CC0",
        retrievalMethod: "official-docs-adapter",
        verified: true,
      },
      {
        sourceId: "think-python",
        title: "Think Python (2nd/3rd Edition)",
        author: "Allen B. Downey",
        publisher: "Green Tea Press",
        url: "https://greenteapress.com/wp/think-python-2e/",
        accessType: "open-textbook",
        license: "CC BY-NC 3.0",
        retrievalMethod: "reference-link",
        verified: true,
      },
    ],
  },
  {
    id: "java",
    subject: "Java Programming",
    description: "Java language basics, collections framework, and object-oriented design.",
    skillCategories: [],
    liveRetrieval: true,
    defaultLanguage: "java",
    sources: [
      {
        sourceId: "oracle-java-docs",
        title: "Oracle Java SE 21 Documentation",
        author: "Oracle and/or its affiliates",
        publisher: "Oracle",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/",
        accessType: "official-docs",
        license: "Oracle Documentation License",
        retrievalMethod: "official-docs-adapter",
        verified: true,
      },
    ],
  },
  {
    id: "dbms",
    subject: "Database Management Systems",
    description: "Relational modeling, SQL querying, indexing, and transaction fundamentals.",
    skillCategories: ["database"],
    liveRetrieval: true,
    defaultLanguage: "sql",
    sources: [
      {
        sourceId: "postgresql-docs",
        title: "PostgreSQL Official Documentation",
        author: "The PostgreSQL Global Development Group",
        publisher: "PostgreSQL",
        url: "https://www.postgresql.org/docs/current/",
        accessType: "official-docs",
        license: "PostgreSQL License",
        retrievalMethod: "reference-link",
        verified: true,
      },
    ],
  },
  {
    id: "c",
    subject: "C Programming",
    description: "Memory layout, pointers, structs, and procedural programming in C.",
    skillCategories: [],
    liveRetrieval: false,
    defaultLanguage: "javascript",
    sources: [
      {
        sourceId: "cppreference-c",
        title: "cppreference C Documentation",
        author: "cppreference contributors",
        publisher: "cppreference.com",
        url: "https://en.cppreference.com/w/c",
        accessType: "community-reference",
        license: "CC BY-SA 3.0",
        retrievalMethod: "reference-link",
        verified: true,
      },
    ],
  },
  {
    id: "cpp",
    subject: "C++ Programming",
    description: "C++ standard library containers, templates, and memory management.",
    skillCategories: [],
    liveRetrieval: false,
    defaultLanguage: "javascript",
    sources: [
      {
        sourceId: "cppreference-cpp",
        title: "cppreference C++ Documentation",
        author: "cppreference contributors",
        publisher: "cppreference.com",
        url: "https://en.cppreference.com/w/cpp",
        accessType: "community-reference",
        license: "CC BY-SA 3.0",
        retrievalMethod: "reference-link",
        verified: true,
      },
    ],
  },
  { id: "oop", subject: "Object-Oriented Programming", description: "Encapsulation, inheritance, polymorphism, and abstraction.", skillCategories: [], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "os", subject: "Operating Systems", description: "Processes, threads, scheduling, memory, and concurrency.", skillCategories: ["cs-fundamentals"], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "networks", subject: "Computer Networks", description: "TCP/IP, HTTP, DNS, routing, and network protocols.", skillCategories: [], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "digital-logic", subject: "Digital Logic Design", description: "Boolean algebra, combinational and sequential circuits.", skillCategories: [], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "coa", subject: "Computer Organization and Architecture", description: "Instruction sets, pipelining, and memory hierarchy.", skillCategories: [], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "discrete-math", subject: "Discrete Mathematics", description: "Logic, sets, relations, combinatorics, and graph theory.", skillCategories: [], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "engineering-math", subject: "Engineering Mathematics", description: "Linear algebra, calculus, and probability for computing.", skillCategories: [], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "software-engineering", subject: "Software Engineering", description: "Version control, testing, design patterns, and architecture.", skillCategories: ["tools"], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "ai", subject: "Artificial Intelligence", description: "Search, reasoning, and intelligent agent foundations.", skillCategories: ["ai-ml"], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
  { id: "general", subject: "Open topic", description: "Study a topic using attributed educational references.", skillCategories: [], liveRetrieval: true, defaultLanguage: "general", sources: [] },
  { id: "ml", subject: "Machine Learning", description: "Supervised, unsupervised learning, and model evaluation.", skillCategories: [], liveRetrieval: false, defaultLanguage: "javascript", sources: [] },
];

export function suggestTutorSubject(topic) {
  if (/\b(python|dict|tuple|pandas)\b/i.test(topic)) return "python";
  if (/\b(java|jvm|constructor[s]?)\b/i.test(topic)) return "java";
  if (/\b(sql|postgresql|join[s]?|relational database)\b/i.test(topic)) return "dbms";
  if (/\b(javascript|typescript|dom)\b/i.test(topic)) return "web-development";
  if (/\b(array[s]?|recursion|binary search)\b/i.test(topic)) return "dsa";
  return "general";
}

export function getSubjectEntry(subjectIdOrName) {
  const key = String(subjectIdOrName || "").toLocaleLowerCase().trim();
  return (
    SUBJECT_SOURCE_REGISTRY.find(
      (entry) => entry.id === key || entry.subject.toLocaleLowerCase() === key
    ) || SUBJECT_SOURCE_REGISTRY[0]
  );
}
