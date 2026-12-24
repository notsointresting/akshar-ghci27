import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BoardScreen } from "@/components/screens/board";
import { getLesson, isOwnId, LESSONS } from "@/lib/screens/lesson";

export function generateStaticParams() {
  return LESSONS.map(({ id }) => ({ id }));
}

async function Inner({ params }: PageProps<"/board/[id]">) {
  const { id } = await params;
  if (!getLesson(id) && !isOwnId(id)) notFound();
  return <BoardScreen id={id} />;
}

export default function Page(props: PageProps<"/board/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
