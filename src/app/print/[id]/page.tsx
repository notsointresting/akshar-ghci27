import { Suspense } from "react";
import { SAMPLE_STORIES } from "@/lib/sample/data";
import { PrintScreen } from "@/components/screens/print";

export function generateStaticParams() {
  return SAMPLE_STORIES.map((s) => ({ id: s.id }));
}

async function Inner({ params }: PageProps<"/print/[id]">) {
  const { id } = await params;
  return <PrintScreen id={id} />;
}

export default function Page(props: PageProps<"/print/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
