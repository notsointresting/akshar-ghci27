import { Suspense } from "react";
import { SAMPLE_STORIES } from "@/lib/sample/data";
import { WarmupScreen } from "@/components/screens/warmup";

export function generateStaticParams() {
  return SAMPLE_STORIES.map((s) => ({ id: s.id }));
}

async function Inner({ params }: PageProps<"/warmup/[id]">) {
  const { id } = await params;
  return <WarmupScreen id={id} />;
}

export default function Page(props: PageProps<"/warmup/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
