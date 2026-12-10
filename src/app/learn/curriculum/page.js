import { Suspense } from "react";
import LoadingState from "../../../components/common/LoadingState.jsx";
import CurriculumBrowser from "../../../components/tutor/CurriculumBrowser.jsx";

export const metadata = { title: "CSE Curriculum | SkillGraph" };

async function CurriculumContent({ searchParams }) {
  const { scheme, course, semester, topic } = await searchParams;
  return (
    <CurriculumBrowser
      key={[scheme, course, semester, topic].join(":")}
      initialScheme={scheme}
      initialCourse={course}
      initialSemester={Number(semester)}
      initialTopic={topic}
    />
  );
}

export default function CurriculumPage({ searchParams }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <LoadingState label="Loading curriculum..." />
        </main>
      }
    >
      <CurriculumContent searchParams={searchParams} />
    </Suspense>
  );
}
