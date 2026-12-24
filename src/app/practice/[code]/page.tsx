import { Suspense } from "react";
import { PracticeScreen } from "@/components/screens/practice";
import { CHILDREN } from "@/lib/sample/data";

export function generateStaticParams() {
  return CHILDREN.map(({ code }) => ({ code }));
}

async function Inner({ params }: PageProps<"/practice/[code]">) {
  const { code } = await params;
  return <PracticeScreen code={code} />;
}

export default function Page(props: PageProps<"/practice/[code]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
