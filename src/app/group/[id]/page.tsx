import { Suspense } from "react";
import { notFound } from "next/navigation";
import { GROUPS, getGroup } from "@/lib/sample/data";
import { GroupScreen } from "@/components/screens/group";

export function generateStaticParams() {
  return GROUPS.map((group) => ({ id: group.id }));
}

async function Inner({ params }: PageProps<"/group/[id]">) {
  const { id } = await params;
  const group = getGroup(id);
  if (group.id !== id) notFound();
  return <GroupScreen group={group} />;
}

export default function Page(props: PageProps<"/group/[id]">) {
  return (
    <Suspense>
      <Inner {...props} />
    </Suspense>
  );
}
