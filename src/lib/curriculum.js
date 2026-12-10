import { z } from "zod";

const schemeUrl = "https://vtu.ac.in/pdf/2025syll3to8/34csesch.pdf";
const sem3Url = "https://vtu.ac.in/pdf/2025syll3to8/34cscommsyll.pdf";
const sem4Url = "https://vtu.ac.in/pdf/2025syll3to8/4csesyll.pdf";
const verifiedOn = "2026-12-10";

const evidence = z.object({ url: z.url().refine((url) => url.startsWith("https://")), verifiedOn: z.iso.date() });
const topic = z.object({
  title: z.string().min(1),
  tutorSubject: z.string().min(1).optional(),
  subtopics: z.array(z.string()).default([]),
  objectives: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()).default([]),
});

export const CurriculumSchema = z.object({
  id: z.string().min(1),
  university: z.string().min(1),
  degree: z.string().min(1),
  scheme: z.string().min(1),
  academicYear: z.string().min(1),
  courses: z.array(z.object({
    code: z.string().min(1),
    semester: z.number().int().min(1).max(8),
    title: z.string().min(1),
    classification: z.enum(["course", "elective", "laboratory", "project", "internship"]),
    source: evidence,
    syllabus: evidence.optional(),
    modules: z.array(z.object({ number: z.number().int().positive(), topics: z.array(topic).min(1) })),
  })).min(1),
});

function course(semester, code, title, page, options = {}) {
  const { classification = "course", syllabus, topics = [], tutorSubjects = {} } = options;
  return {
    semester, code, title, classification,
    source: { url: page ? `${schemeUrl}#page=${page}` : syllabus, verifiedOn },
    syllabus: syllabus ? { url: syllabus, verifiedOn } : undefined,
    modules: topics.map(([number, ...concepts]) => ({
      number,
      topics: concepts.map((title) => ({ title, tutorSubject: tutorSubjects[title] })),
    })),
  };
}

export const curricula = [CurriculumSchema.parse({
  id: "vtu-cse-2025",
  university: "Visvesvaraya Technological University",
  degree: "B.E. Computer Science and Engineering",
  scheme: "2025",
  academicYear: "2025–26",
  courses: [
    course(1, "1BMATS101", "Calculus and Linear Algebra", null, {
      syllabus: "https://vtu.ac.in/pdf/UG2024/1BMATS101.pdf",
      topics: [[3, "Gaussian elimination", "Eigenvalues and eigenvectors"], [4, "Vector spaces", "Basis and dimension"], [5, "Linear maps", "Rank and nullity"]],
    }),
    course(2, "1BMATS201", "Numerical Methods", null, {
      syllabus: "https://vtu.ac.in/pdf/UG2024/1BMATS201.pdf",
      topics: [[1, "Bisection and Newton’s method"], [2, "Matrix norms", "LU decomposition"], [3, "Polynomial interpolation"], [4, "First-order differential equations"], [5, "Numerical integration", "Runge–Kutta methods"]],
    }),
    course(3, "1BMATCS301", "Probability, Distributions and Statistics", 2, { syllabus: sem3Url }),
    course(3, "1BCS302", "Object-Oriented Programming with Java", 2, {
      syllabus: `${sem3Url}#page=6`,
      topics: [[1, "Java primitive types", "Control flow", "Arrays"], [2, "Classes and objects", "Constructors", "Overloading"], [3, "Inheritance", "Interfaces", "Packages"], [4, "Exceptions", "Threads"], [5, "Enumerations", "Generics", "Autoboxing"]],
      tutorSubjects: {
        "Java primitive types": "java",
        "Control flow": "java",
        Arrays: "java",
        "Classes and objects": "java",
        Inheritance: "java",
      },
    }),
    course(3, "1BCS303", "Digital Design and Computer Organization", 2, { syllabus: sem3Url }),
    course(3, "1BCS304", "Operating Systems", 2, { syllabus: sem3Url }),
    course(3, "1BCS305", "Data Structures and Applications", 2, { syllabus: sem3Url }),
    course(3, "1BCSL306", "Data Structures Laboratory", 2, { classification: "laboratory", syllabus: sem3Url }),
    course(3, "1BCSL307A", "Project Management with Git", 2, { classification: "laboratory" }),
    course(4, "1BCS401", "Discrete Mathematics and Graph Theory", 4, { syllabus: sem4Url }),
    course(4, "1BCS402", "Database Management Systems", 4, { syllabus: sem4Url }),
    course(4, "1BCS403", "Computer Networks", 4, { syllabus: sem4Url }),
    course(4, "1BCS404", "Design and Analysis of Algorithms", 4, { syllabus: sem4Url }),
    course(4, "1BCSL405", "Algorithms Laboratory", 4, { classification: "laboratory", syllabus: sem4Url }),
    course(5, "1BCS501", "Software Engineering and Project Management", 5),
    course(5, "1BCS502", "Machine Learning", 5),
    course(5, "1BCS503", "Theory of Computation", 5),
    course(5, "1BCS504", "Computer Vision", 5),
    course(5, "1BRM506", "Research Methodology and Intellectual Property", 5),
    course(5, "1BCSL507", "Web Technology Laboratory", 5, { classification: "laboratory" }),
    course(6, "1BCS601", "Advanced Java Programming", 7),
    course(6, "1BCS602", "Cryptography and Network Security", 7),
    course(6, "1BCS603", "High Performance Computing", 7),
    course(6, "1BCS604", "Internet of Things", 7),
    course(6, "1BCSL606", "IoT Laboratory", 7, { classification: "laboratory" }),
    course(6, "1BCS608", "Capstone Project, Part I", 7, { classification: "project" }),
    course(6, "1BCB605A", "Artificial Intelligence", 7, { classification: "elective" }),
    course(6, "1BCE605C", "Compiler Design", 7, { classification: "elective" }),
    course(7, "1BCS701", "Big Data Analytics", 8),
    course(7, "1BCS705", "Capstone Project, Part II", 8, { classification: "project" }),
    course(7, "1BCS702A", "Deep Learning", 8, { classification: "elective" }),
    course(7, "1BCN703D", "Cloud Computing", 9, { classification: "elective" }),
    course(8, "1Bxx801x", "Professional Elective V", 10, { classification: "elective" }),
    course(8, "1Bxx802x", "Open Elective II", 10, { classification: "elective" }),
    course(8, "1Bxx803x", "Internship", 10, { classification: "internship" }),
  ],
})];

export function filterCurriculum(curriculum, { semester, query = "" } = {}) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return curriculum.courses.filter((course) => {
    if (semester && course.semester !== semester) return false;
    const topics = course.modules.flatMap((module) => module.topics.flatMap((topic) => [topic.title, ...topic.subtopics]));
    const content = [course.code, course.title, ...topics].join(" ").toLowerCase();
    return words.every((word) => content.includes(word));
  });
}

export function curriculumCoverage(curriculum) {
  const modules = curriculum.courses.flatMap((course) => course.modules);
  return {
    courses: curriculum.courses.length,
    semesters: new Set(curriculum.courses.map((course) => course.semester)).size,
    syllabusLinks: curriculum.courses.filter((course) => course.syllabus).length,
    modules: modules.length,
    topics: modules.reduce((total, module) => total + module.topics.length, 0),
  };
}
