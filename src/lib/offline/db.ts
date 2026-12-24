import type { DraftStory } from "../sample/data";
import type { Lesson } from "../screens/lesson";
import type { ReadingProfile } from "../screens/assessment";
import type { Classroom } from "../supabase/classroom";
import Dexie, { type EntityTable } from "dexie";

export interface SavedStory {
  id: string;
  title: string;
  sentences: string[];
  questions: string[];
  approvedAt: number;
  groupId?: string;
  theme?: string;
  synced?: 0 | 1;
}
export interface LastRead {
  childCode: string;
  storyId: string;
}

/** A textbook lesson on this device: the lines the teacher approved, and the lesson itself if they made it. */
export interface SavedLesson {
  id: string;
  /** lines[part][group]; an empty string is a gap. Missing until approved. */
  lines?: string[][];
  approvedAt?: number;
  own?: Lesson;
}

export interface Mark {
  id?: number;
  storyId: string;
  /** Code name only (C01, C02). Never a real name. */
  childCode: string;
  /** Which of the story's questions (0-based). */
  qIndex: number;
  result: "right" | "partly" | "notyet";
  synced: 0 | 1;
  clientId?: string;
  markedAt?: number;
}

function openStore(owner: string) {
  // Unattributed legacy records stay local. Never attach them to the next teacher to sign in.
  const db = new Dexie(owner ? `akshara-${owner}` : "akshara") as Dexie & {
    lastReads: EntityTable<LastRead, "childCode">;
    profiles: EntityTable<ReadingProfile, "childCode">;
    audio: EntityTable<{ key: string; blob: Blob }, "key">;
    classrooms: EntityTable<Classroom, "id">;
    drafts: EntityTable<DraftStory, "id">;
    stories: EntityTable<SavedStory, "id">;
    marks: EntityTable<Mark, "id">;
    lessons: EntityTable<SavedLesson, "id">;
  };
  db.version(1).stores({ stories: "id, approvedAt", marks: "++id, storyId, childCode, synced" });
  db.version(2).stores({
    stories: "id, approvedAt",
    marks: "++id, storyId, childCode, synced, [storyId+childCode+qIndex]",
  });
  db.version(3).stores({ drafts: "id" });
  db.version(4).stores({ classrooms: "id" });
  db.version(5).stores({ audio: "key" });
  db.version(6).stores({ profiles: "childCode, checkedAt" });
  db.version(7).stores({ lastReads: "childCode" });
  db.version(8).stores({ lessons: "id" });
  return db;
}

export type LocalDb = ReturnType<typeof openStore>;
const stores = new Map<string, LocalDb>();

export function localOwner() {
  return document.cookie.match(/(?:^|;\s*)akshar-owner=([\w-]+)(?:;|$)/)?.[1] ?? "";
}

export function localDb() {
  const owner = localOwner();
  if (!stores.has(owner)) stores.set(owner, openStore(owner));
  return stores.get(owner)!;
}
