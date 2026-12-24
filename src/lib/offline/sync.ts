import { localDb, localOwner, type LocalDb } from "./db";
import { demoClass, loadTeacherData, pushClassroom, type Pending } from "../supabase/classroom";
import { supabase } from "../supabase/client";

/** A mark on a sample stays local until its story has been approved. */
export async function pendingChanges(db: LocalDb): Promise<Pending> {
  const [classroom, stories, edits] = await Promise.all([
    db.classrooms.get(demoClass.id), db.stories.toArray(), db.marks.where("synced").equals(0).toArray(),
  ]);
  const approved = new Set(stories.map((story) => story.id));
  const marks = edits.filter((m) => approved.has(m.storyId));
  const referenced = new Set(marks.map((m) => m.storyId));
  return {
    classroom: classroom ?? demoClass,
    stories: stories.filter((s) => !s.synced || referenced.has(s.id)),
    marks,
  };
}

/** An edit made during upload must stay pending, even if the previous request succeeds. */
export async function acknowledge(db: LocalDb, sent: Pending) {
  await db.transaction("rw", db.stories, db.marks, async () => {
    for (const s of sent.stories) {
      if ((await db.stories.get(s.id))?.approvedAt === s.approvedAt)
        await db.stories.update(s.id, { synced: 1 });
    }
    for (const m of sent.marks) {
      if (m.id !== undefined && m.clientId && (await db.marks.get(m.id))?.clientId === m.clientId)
        await db.marks.update(m.id, { synced: 1 });
    }
  });
}

// Restore only the active class. Never replace local edits or link children by their display order.
async function restore(db: LocalDb, data: Awaited<ReturnType<typeof loadTeacherData>>) {
  const cls = data.classes.find((c) => c.client_ref === demoClass.id);
  if (!cls) return;
  const groups = data.groups.filter((g) => g.class_id === cls.id);
  const children = data.children.filter((c) => c.class_id === cls.id);
  const storyRefs = new Map<string, string>();
  await db.transaction("rw", db.stories, db.marks, db.classrooms, async () => {
    const roster = groups.flatMap((g) => g.client_ref
      ? [{ id: g.client_ref, name: g.name, parts: g.learned_parts }] : []);
    const codes = children.flatMap((c) => {
      const groupId = groups.find((g) => g.id === c.group_id)?.client_ref;
      return groupId && /^C[0-9]{2,3}$/.test(c.code_name) ? [{ code: c.code_name, groupId }] : [];
    });
    if (roster.length && codes.length && (cls.grade === 1 || cls.grade === 2 || cls.grade === 3))
      await db.classrooms.put({ id: demoClass.id, name: cls.name, grade: cls.grade, groups: roster, children: codes });
    for (const s of data.stories) {
      const group = groups.find((g) => g.id === s.group_id);
      if (!group?.client_ref || !s.client_ref || !s.approved_at || s.status !== "approved") continue;
      storyRefs.set(s.id, s.client_ref);
      const local = await db.stories.get(s.client_ref);
      const approvedAt = Date.parse(s.approved_at);
      if (local && (!local.synced || local.approvedAt >= approvedAt)) continue;
      await db.stories.put({
        id: s.client_ref, title: s.title, theme: s.theme, groupId: group.client_ref,
        sentences: s.sentences, questions: s.questions, approvedAt, synced: 1,
      });
    }
    for (const m of data.marks) {
      const storyId = storyRefs.get(m.story_id);
      const childCode = children.find((c) => c.id === m.child_id)?.code_name;
      if (!storyId || !childCode || m.question_index == null) continue;
      const qIndex = m.question_index;
      const local = await db.marks.where("[storyId+childCode+qIndex]").equals([storyId, childCode, qIndex]).first();
      const markedAt = Date.parse(m.marked_at);
      if (local && (!local.synced || (local.markedAt ?? 0) >= markedAt)) continue;
      await db.marks.put({
        ...local, storyId, childCode, qIndex, clientId: m.client_id, markedAt, result: m.result, synced: 1,
      });
    }
  });
}

/** Explicit sync can restore a class on a second device. Background retries only send pending edits. */
async function transfer(owner: string, manual: boolean) {
  if (owner !== localOwner()) return false;
  if (!owner || !navigator.onLine) return false;
  const db = localDb();
  try {
    const pending = await pendingChanges(db);
    if (!manual && !pending.stories.length) return true;
    const client = supabase();
    if (pending.stories.length) {
      await pushClassroom(client, owner, pending);
      await acknowledge(db, pending);
    }
    if (manual) {
      const { data, error } = await client.auth.getUser();
      if (error || data.user?.id !== owner) return false;
      const remote = await loadTeacherData(client, owner);
      if (owner !== localOwner()) return false;
      await restore(db, remote);
    }
    return true;
  } catch {
    // An unavailable schema or a lost connection must not block offline work.
    return false;
  }
}

let queue = Promise.resolve(true);

export function syncClassroom(manual = false) {
  const owner = localOwner();
  queue = queue.then(() => transfer(owner, manual));
  return queue;
}
