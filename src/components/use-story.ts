"use client";

import { useEffect, useState } from "react";
import { loadStory } from "@/lib/offline/store";
import type { DraftStory } from "@/lib/sample/data";

export type LoadedStory = DraftStory & { approved: boolean };

/** undefined while loading, null when no such story. */
export function useStory(id: string, includeDraft = false): LoadedStory | null | undefined {
  const [story, setStory] = useState<LoadedStory | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    loadStory(id, includeDraft).then((s) => live && setStory(s ?? null), () => live && setStory(null));
    return () => {
      live = false;
    };
  }, [id, includeDraft]);
  return story;
}
