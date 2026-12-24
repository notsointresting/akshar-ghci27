import { describe, expect, it, vi } from "vitest";
import { demoClass, loadTeacherData, pushClassroom, type Pending } from "./classroom";

function mockClient(missing = "", user = "teacher") {
  const requests: { table: string; rows: Record<string, unknown>[]; conflict: string }[] = [];
  const from = vi.fn((table: string) => {
    const error = missing === table ? { code: "42P01" } : null;
    const reply = { data: [] as Record<string, unknown>[], error, eq: () => reply };
    return {
      select: () => reply,
      upsert(input: Record<string, unknown> | Record<string, unknown>[], opts: { onConflict: string }) {
        const rows = Array.isArray(input) ? input : [input];
        requests.push({ table, rows, conflict: opts.onConflict });
        return { error, select: () => ({
          error, data: rows.map((row, i) => ({ ...row, id: table + i })),
        }) };
      },
    };
  });
  const client = { from, auth: { getUser: async () => ({ data: { user: { id: user } } }) } };
  return { requests, from, client: client as unknown as Parameters<typeof pushClassroom>[0] };
}

const pending: Pending = {
  classroom: demoClass,
  stories: [{ id: "demo", groupId: "B", title: "రవి డబ్బా", sentences: ["అమ్మ నవ్వింది."], questions: ["ఎవరు నవ్వారు?"], approvedAt: 1000 }],
  marks: [{ clientId: "local-id", childCode: "C04", storyId: "demo", qIndex: 0, result: "right", synced: 0 }],
};

describe("classroom data with Supabase mocked", () => {
  it("reads all five collections with an approved-story filter", async () => {
    const { client, from } = mockClient();
    expect(await loadTeacherData(client, "teacher")).toEqual({ classes: [], groups: [], children: [], stories: [], marks: [] });
    expect(from).toHaveBeenCalledTimes(5);
  });

  it("maps local references to teacher-owned rows and idempotent question marks", async () => {
    const { client, requests } = mockClient();
    await pushClassroom(client, "teacher", pending);
    expect(requests.map((r) => r.table)).toEqual(["classes", "reading_groups", "children", "stories", "marks"]);
    expect(requests.flatMap((r) => r.rows).every((r) => r.teacher_id === "teacher")).toBe(true);
    expect(requests[2].rows.every((r) => /^C\d{2}$/.test(String(r.code_name)))).toBe(true);
    expect(requests[3].rows[0]).toMatchObject({ status: "approved", group_id: "reading_groups1" });
    expect(requests[4].conflict).toBe("teacher_id,story_id,child_id,question_index");
    expect(requests[4].rows[0]).toMatchObject({ question_index: 0, client_id: "local-id", child_id: "children3", story_id: "stories0" });
    await pushClassroom(client, "teacher", pending);
    expect(requests[9].rows[0].client_id).toBe(requests[4].rows[0].client_id);
  });

  it("stops on missing tables and never treats failed writes as synced", async () => {
    const { client, requests } = mockClient("children");
    await expect(pushClassroom(client, "teacher", pending)).rejects.toThrow("unavailable");
    expect(requests.map((r) => r.table)).not.toContain("marks");
    await expect(pushClassroom(mockClient("marks").client, "teacher", pending)).rejects.toThrow("marks_unavailable");
    await expect(loadTeacherData(client, "teacher")).rejects.toThrow("unavailable");
  });

  it("blocks cross-account uploads and invalid codes before writing", async () => {
    const { client, from } = mockClient();
    await expect(pushClassroom(client, "other", pending)).rejects.toThrow("teacher_changed");
    const classroom = { ...demoClass, children: [{ code: "C1", groupId: "A" }] };
    await expect(pushClassroom(client, "teacher", { ...pending, classroom })).rejects.toThrow("invalid_child_code");
    expect(from).not.toHaveBeenCalled();
  });
});
