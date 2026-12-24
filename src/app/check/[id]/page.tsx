import { Suspense } from "react";
import { SAMPLE_STORIES } from "@/lib/sample/data";
import { ReadingCheckScreen } from "@/components/screens/reading-check";

export function generateStaticParams() {
  return SAMPLE_STORIES.map((s) => ({ id: s.id }));
}

async function Inner({ params }: PageProps<"/check/[id]">) {
  const { id } = await params;
  return <ReadingCheckScreen id={id} />;
}

export default function Page(props: PageProps<"/check/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
