import { Suspense } from "react";
import { SAMPLE_STORIES } from "@/lib/sample/data";
import { ReadScreen } from "@/components/screens/read";

export function generateStaticParams() {
  return SAMPLE_STORIES.map((s) => ({ id: s.id }));
}

async function Inner({ params }: PageProps<"/read/[id]">) {
  const { id } = await params;
  return <ReadScreen id={id} />;
}

export default function Page(props: PageProps<"/read/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
