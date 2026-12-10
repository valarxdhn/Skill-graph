import CurriculumBrowser from "../../../components/tutor/CurriculumBrowser.jsx";

export const metadata = { title: "CSE Curriculum | SkillGraph" };

export default async function CurriculumPage({ searchParams }) {
  const { scheme, course, semester } = await searchParams;
  return <CurriculumBrowser key={[scheme,course,semester].join(":")} initialScheme={scheme} initialCourse={course} initialSemester={Number(semester)} />;
}
