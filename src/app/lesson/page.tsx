import { PlusCircle } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { LessonLink } from "@/components/lesson-link";
import { OwnLessons } from "@/components/screens/own-lessons";
import { LinkBtn, PageHead, Screen } from "@/components/ui";
import { T } from "@/lib/i18n";
import { LESSONS } from "@/lib/screens/lesson";

export const metadata = { title: "Today’s lesson" };

/** Pick the textbook lesson the class is on. Opens without sign-in: it holds no class or child data. */
export default function LessonList() {
  return (
    <Screen className="max-w-3xl">
      <PageHead te={T.todaysLesson.te} en={T.todaysLesson.en} back="/" />
      <p className="rounded-xl bg-accent-wash p-4"><BiLabel label={T.lessonHow} /></p>
      <LinkBtn href="/lesson/new" className="min-h-14"><PlusCircle size={22} aria-hidden /><BiLabel label={T.newLesson} /></LinkBtn>
      <ul className="flex flex-col gap-3">
        <OwnLessons />
        {LESSONS.map((l) => <li key={l.id}><LessonLink lesson={l} /></li>)}
      </ul>
    </Screen>
  );
}
