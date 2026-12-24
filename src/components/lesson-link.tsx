import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui";
import type { Lesson } from "@/lib/screens/lesson";

export function LessonLink({ lesson }: { lesson: Lesson }) {
  return (
    <Link href={`/lesson/${lesson.id}`} className="block rounded-2xl">
      <Card className="flex min-h-20 items-center justify-between gap-3 hover:bg-accent-wash">
        <span className="min-w-0">
          <span lang="te" className="wrap-anywhere block text-xl font-bold text-primary-dark">{lesson.title}</span>
          <span lang="en" className="font-latin text-sm text-muted">{lesson.book || "Made on this device"}</span>
        </span>
        <ArrowRight size={22} aria-hidden className="shrink-0 text-primary" />
      </Card>
    </Link>
  );
}
