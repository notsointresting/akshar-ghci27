import { Suspense } from "react";
import { SAMPLE_STORIES } from "@/lib/sample/data";
import { ReviewScreen } from "@/components/screens/review";

export function generateStaticParams() {
  return SAMPLE_STORIES.map((s) => ({ id: s.id }));
}

async function Inner({ params }: PageProps<"/review/[id]">) {
  const { id } = await params;
  return <ReviewScreen id={id} />;
}

export default function Page(props: PageProps<"/review/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
