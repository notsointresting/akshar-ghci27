import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonScreen } from "@/components/screens/lesson";
import { getLesson, isOwnId, LESSONS } from "@/lib/screens/lesson";

export function generateStaticParams() {
  return LESSONS.map(({ id }) => ({ id }));
}

async function Inner({ params }: PageProps<"/lesson/[id]">) {
  const { id } = await params;
  if (!getLesson(id) && !isOwnId(id)) notFound();
  return <LessonScreen id={id} />;
}

export default function Page(props: PageProps<"/lesson/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
