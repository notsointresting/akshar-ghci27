"use client";

import { useEffect, useState } from "react";
import { loadLesson } from "@/lib/offline/store";
import { getLesson, validLines, type Lesson, type LessonLines } from "@/lib/screens/lesson";

export interface LoadedLesson {
  lesson: Lesson;
  /** The lines the teacher approved, or null when there are none yet. */
  approved: LessonLines | null;
}

/** A built-in lesson or one made on this device: undefined while loading, null when it is not here. */
export function useLesson(id: string): LoadedLesson | null | undefined {
  const [loaded, setLoaded] = useState<LoadedLesson | null>();
  useEffect(() => {
    let live = true;
    const show = (saved?: { own?: Lesson; lines?: LessonLines }) => {
      const lesson = getLesson(id) ?? saved?.own;
      const lines = saved?.lines;
      if (live) setLoaded(lesson ? { lesson, approved: validLines(lesson, lines) ? lines : null } : null);
    };
    loadLesson(id).then(show, () => show());
    return () => { live = false; };
  }, [id]);
  return loaded;
}
