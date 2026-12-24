import type { SupabaseClient } from "@supabase/supabase-js";
import type { Mark, SavedStory } from "../offline/db";
import { CHILDREN, GROUPS, learnedKeys } from "../sample/data";
import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

export interface Classroom {
  id: string;
  name: string;
  grade: 1 | 2 | 3;
  groups: { id: string; name: string; parts: string[] }[];
  children: { code: string; groupId: string }[];
}

export const demoClass: Classroom = {
  id: "class-1-demo",
  name: "Class 1 demo",
  grade: 1,
  groups: GROUPS.map((g) => ({ id: g.id, name: g.en, parts: [...learnedKeys(g)] })),
  children: CHILDREN.map(({ code, groupId }) => ({ code, groupId })),
};

function rows<T>(result: { data: T[] | null; error: unknown }): T[] {
  if (result.error || !result.data) throw new Error("classroom_unavailable");
  return result.data;
}

/** Scope reads explicitly as well as relying on the teacher's RLS session. */
export async function loadTeacherData(client: Client, owner: string) {
  const [classes, groups, children, stories, marks] = await Promise.all([
    client.from("classes").select("*").eq("teacher_id", owner),
    client.from("reading_groups").select("*").eq("teacher_id", owner),
    client.from("children").select("*").eq("teacher_id", owner),
    client.from("stories").select("*").eq("teacher_id", owner).eq("status", "approved"),
    client.from("marks").select("*").eq("teacher_id", owner),
  ]);
  return {
    classes: rows(classes), groups: rows(groups), children: rows(children),
    stories: rows(stories), marks: rows(marks),
  };
}

export type Pending = { classroom: Classroom; stories: SavedStory[]; marks: Mark[] };

function required(id?: string) {
  if (!id) throw new Error("missing_reference");
  return id;
}

/** Send parents first. Every retry addresses the same teacher-local references. */
export async function pushClassroom(client: Client, owner: string, pending: Pending) {
  const { classroom, stories, marks } = pending;
  if (classroom.children.some((c) => !/^C[0-9]{2,3}$/.test(c.code)))
    throw new Error("invalid_child_code");
  const { data, error } = await client.auth.getUser();
  if (error || !owner || data.user?.id !== owner) throw new Error("teacher_changed");

  const classRow = rows(await client.from("classes").upsert({
    teacher_id: owner, client_ref: classroom.id, name: classroom.name, grade: classroom.grade,
  }, { onConflict: "teacher_id,client_ref" }).select("id"))[0];
  const class_id = required(classRow?.id);
  const groups = rows(await client.from("reading_groups").upsert(classroom.groups.map((g) => ({
    teacher_id: owner, class_id, client_ref: g.id, name: g.name, learned_parts: g.parts,
  })), { onConflict: "teacher_id,class_id,client_ref" }).select("id,client_ref"));
  const groupId = (ref: string) => required(groups.find((g) => g.client_ref === ref)?.id);

  const children = rows(await client.from("children").upsert(classroom.children.map((c) => ({
    teacher_id: owner, class_id, code_name: c.code, group_id: groupId(c.groupId),
  })), { onConflict: "class_id,code_name" }).select("id,code_name"));
  if (!stories.length && !marks.length) return;
  const saved = rows(await client.from("stories").upsert(stories.map((s) => ({
    teacher_id: owner, group_id: groupId(s.groupId ?? "A"), client_ref: s.id, title: s.title,
    theme: s.theme, sentences: s.sentences, questions: s.questions, status: "approved" as const,
    approved_at: new Date(s.approvedAt).toISOString(),
  })), { onConflict: "teacher_id,client_ref" }).select("id,client_ref"));
  if (!marks.length) return;
  const answers = marks.map((m) => ({
    teacher_id: owner, client_id: required(m.clientId),
    child_id: required(children.find((c) => c.code_name === m.childCode)?.id),
    story_id: required(saved.find((s) => s.client_ref === m.storyId)?.id),
    question_index: m.qIndex, result: m.result, marked_at: new Date(m.markedAt ?? Date.now()).toISOString(),
  }));
  const written = await client.from("marks").upsert(answers, {
    onConflict: "teacher_id,story_id,child_id,question_index",
  });
  if (written.error) throw new Error("marks_unavailable");
}
