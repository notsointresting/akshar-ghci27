/** Server only. Daily cap on AI calls that spend the app's own keys. */
export type QuotaKind = "story" | "voice";

/** Per teacher and per day. The database enforces these and an app-wide total (migration 0006). */
export const DAILY_LIMIT: Record<QuotaKind, number> = { story: 30, voice: 100 };

interface RpcClient {
  rpc(fn: "take_ai_quota", args: { kind: string }): PromiseLike<{ data: unknown; error: unknown }>;
}

const memory = new Map<string, number>();

/** Counts one call. False when the teacher (or the app) has none left today. */
export async function takeQuota(client: RpcClient, teacher: string, kind: QuotaKind, now = Date.now()): Promise<boolean> {
  const { data, error } = await client.rpc("take_ai_quota", { kind });
  if (!error) return data === true;
  // Until migration 0006 is applied: count on this server instance, so there is still a cap.
  const day = new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
  const key = `${day}:${kind}:${teacher}`;
  const used = memory.get(key) ?? 0;
  if (used >= DAILY_LIMIT[kind]) return false;
  memory.set(key, used + 1);
  return true;
}
