import { Suspense } from "react";
import LoadingState from "../../../components/common/LoadingState.jsx";
import AssessmentPage from "../../../components/assessment/AssessmentPage.jsx";

async function AssessmentRouteContent({ params }) {
  const { skill } = await params;
  return <AssessmentPage skillParam={skill} />;
}

export default function AssessmentRoute({ params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
          <LoadingState label="Loading assessment..." />
        </main>
      }
    >
      <AssessmentRouteContent params={params} />
    </Suspense>
  );
}
