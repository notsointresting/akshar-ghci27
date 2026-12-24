"use client";

import { useEffect, useState } from "react";
import { LessonLink } from "@/components/lesson-link";
import { ownLessons } from "@/lib/offline/store";
import type { Lesson } from "@/lib/screens/lesson";

/** Lessons made on this device, shown above the built-in ones. */
export function OwnLessons() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  useEffect(() => {
    let live = true;
    ownLessons().then((l) => { if (live) setLessons(l); }, () => undefined);
    return () => { live = false; };
  }, []);
  return lessons.map((l) => <li key={l.id}><LessonLink lesson={l} /></li>);
}
