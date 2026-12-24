import { Suspense } from "react";
import { SAMPLE_STORIES } from "@/lib/sample/data";
import { QuestionsScreen } from "@/components/screens/questions";

export function generateStaticParams() {
  return SAMPLE_STORIES.map((s) => ({ id: s.id }));
}

async function Inner({ params }: PageProps<"/questions/[id]">) {
  const { id } = await params;
  return <QuestionsScreen id={id} />;
}

export default function Page(props: PageProps<"/questions/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
