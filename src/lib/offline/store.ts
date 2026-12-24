import type { Lesson } from "../screens/lesson";
import type { ReadingProfile } from "../screens/assessment";
import { localDb, type LastRead, type Mark, type SavedStory } from "./db";
import { getSample, type DraftStory } from "@/lib/sample/data";
import { demoPreview, missingDemoStories } from "../screens/demo";
import { demoClass } from "../supabase/classroom";

export const listApproved = () => localDb().stories.orderBy("approvedAt").reverse().toArray();

export const saveDraft = (story: DraftStory) => localDb().drafts.put(story);

function approvedCopy(s: DraftStory): SavedStory {
  return {
    id: s.id,
    title: s.title,
    sentences: s.sentences,
    questions: s.questions,
    groupId: s.groupId,
    theme: s.theme,
    approvedAt: Date.now(),
    synced: 0,
  };
}

export async function approveStory(s: DraftStory): Promise<void> {
  const db = localDb();
  await db.transaction("rw", db.stories, db.drafts, async () => {
    await db.stories.put(approvedCopy(s));
    await db.drafts.delete(s.id);
  });
  window.dispatchEvent(new Event("akshar-saved"));
}

/** Approved copy first (works offline), then the built-in samples. */
export async function loadStory(id: string, includeDraft = false): Promise<(DraftStory & { approved: boolean }) | undefined> {
  const db = localDb();
  const saved = await db.stories.get(id);
  if (saved) {
    const base = getSample(id);
    return {
      id: saved.id,
      groupId: saved.groupId ?? base?.groupId ?? "A",
      theme: saved.theme ?? base?.theme ?? "",
      title: saved.title,
      sentences: saved.sentences,
      questions: saved.questions,
      approved: true,
    };
  }
  if (includeDraft) {
    const draft = await db.drafts.get(id);
    if (draft) return { ...draft, approved: false };
  }
  const sample = demoPreview(id, includeDraft);
  return sample ? { ...sample, approved: false } : undefined;
}

export async function loadDemoStories(): Promise<void> {
  const db = localDb();
  await db.transaction("rw", db.classrooms, db.stories, db.drafts, async () => {
    if (!await db.classrooms.get(demoClass.id)) await db.classrooms.add(demoClass);
    const [saved, drafts] = await Promise.all([
      db.stories.toCollection().primaryKeys(), db.drafts.toCollection().primaryKeys(),
    ]);
    const missing = missingDemoStories([...saved, ...drafts]);
    if (missing.length) await db.stories.bulkAdd(missing.map(approvedCopy));
  });
  window.dispatchEvent(new Event("akshar-saved"));
}

export async function setMark(m: Pick<Mark, "storyId" | "childCode" | "qIndex" | "result">): Promise<void> {
  if (!/^C[0-9]{2,3}$/.test(m.childCode) || !Number.isInteger(m.qIndex) || m.qIndex < 0 || m.qIndex > 4)
    throw new Error("invalid_mark");
  const db = localDb();
  await db.transaction("rw", db.marks, async () => {
    const existing = await db.marks.where("[storyId+childCode+qIndex]").equals([m.storyId, m.childCode, m.qIndex]).first();
    const edit = { ...m, clientId: crypto.randomUUID(), markedAt: Date.now(), synced: 0 as const };
    if (existing?.id !== undefined) await db.marks.update(existing.id, edit);
    else await db.marks.add(edit);
  });
  window.dispatchEvent(new Event("akshar-saved"));
}

/** Saves approved lines, keeping the lesson itself when the teacher made it. */
export async function saveLesson(id: string, lines: string[][]): Promise<void> {
  const db = localDb();
  await db.transaction("rw", db.lessons, async () => {
    await db.lessons.put({ ...await db.lessons.get(id), id, lines, approvedAt: Date.now() });
  });
}

export const saveOwnLesson = (own: Lesson) => localDb().lessons.put({ id: own.id, own });

export const ownLessons = async () => (await localDb().lessons.toArray()).flatMap((l) => l.own ?? []);

export const loadLesson = (id: string) => localDb().lessons.get(id);

export const saveLastRead = (record: LastRead) => localDb().lastReads.put(record);

export const lastReads = () => localDb().lastReads.toArray();

export const saveProfile = (profile: ReadingProfile) => localDb().profiles.put(profile);

export const latestProfiles = () => localDb().profiles.orderBy("checkedAt").reverse().toArray();

export const marksFor = (storyId: string, childCode: string) =>
  localDb().marks.where("storyId").equals(storyId).and((m) => m.childCode === childCode).toArray();

export async function counts() {
  const db = localDb();
  const [stories, marks] = await Promise.all([db.stories.count(), db.marks.count()]);
  return { stories, marks };
}

export async function clearAll(): Promise<void> {
  const db = localDb();
  await Promise.all([
    db.lastReads.clear(), db.profiles.clear(), db.audio.clear(), db.classrooms.clear(),
    db.stories.clear(), db.drafts.clear(), db.marks.clear(), db.lessons.clear(),
  ]);
}

export type { SavedStory };
