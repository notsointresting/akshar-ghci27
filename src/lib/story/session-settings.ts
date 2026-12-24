/** Server only: temporary user-owned configuration, encrypted with the verified auth session. */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { effectiveSettings, validateSettingsPatch, type AdapterEnv } from "./settings";

export const AI_TEST_COOKIE = "akshar-ai-test";
export type AiSession = { userId: string; accessToken: string };
const MAX_COOKIE_LENGTH = 3800;
const key = (session: AiSession) =>
  createHash("sha256").update("akshar-ai-test-v1\0").update(session.accessToken).digest();

export function sealSettings(session: AiSession, settings: AdapterEnv): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(session), iv);
  cipher.setAAD(Buffer.from(session.userId));
  const payload = Buffer.concat([cipher.update(JSON.stringify(settings), "utf8"), cipher.final()]);
  const sealed = Buffer.concat([iv, cipher.getAuthTag(), payload]).toString("base64url");
  if (sealed.length > MAX_COOKIE_LENGTH) throw new Error("settings_too_large");
  return sealed;
}

/** Decrypt only for the currently verified user and current session. Tampering/expiry resets it. */
export function unsealSettings(session: AiSession, sealed: string | undefined): AdapterEnv {
  if (!sealed || sealed.length > MAX_COOKIE_LENGTH || !/^[A-Za-z0-9_-]+$/.test(sealed)) return {};
  try {
    const bytes = Buffer.from(sealed, "base64url");
    if (bytes.length < 29) return {};
    const cipher = createDecipheriv("aes-256-gcm", key(session), bytes.subarray(0, 12));
    cipher.setAAD(Buffer.from(session.userId));
    cipher.setAuthTag(bytes.subarray(12, 28));
    const value = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString("utf8"));
    return validateSettingsPatch(value) ?? {};
  } catch {
    return {};
  }
}

export function readSessionSettings(request: Request, session: AiSession): AdapterEnv {
  const cookie = request.headers.get("cookie")?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(AI_TEST_COOKIE + "="))?.slice(AI_TEST_COOKIE.length + 1);
  return unsealSettings(session, cookie);
}

export function sessionCookie(value: string, clear = false): string {
  return AI_TEST_COOKIE + "=" + value + "; Path=/api; HttpOnly; SameSite=Strict" +
    (process.env.NODE_ENV === "production" ? "; Secure" : "") + (clear ? "; Max-Age=0" : "");
}

export function storyEnvironment(request: Request, session: AiSession): AdapterEnv {
  return effectiveSettings(process.env as AdapterEnv, readSessionSettings(request, session));
}
