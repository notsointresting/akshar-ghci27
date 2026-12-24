/** Sign-in code helpers. Supabase sends 6 to 10 digit codes, depending on the project setting. */

/** Keep digits only, so pasted codes with spaces or dashes still work. */
export function cleanCode(input: string) {
  return input.replace(/\D/g, "");
}

export function isCodeReady(code: string) {
  return /^\d{6,10}$/.test(code);
}

type VerifyError = { code?: string; message: string } | null;
export type AfterVerify = { go: true } | { go: false; message: string };

/**
 * What to do after verifyOtp. A session means the teacher is signed in, even if this call failed
 * because the same code was already used by an earlier tap. Never show a token error then.
 */
export function afterVerify(error: VerifyError, hasSession: boolean): AfterVerify {
  if (!error || hasSession) return { go: true };
  if (error.code === "otp_expired" || /expired|invalid/i.test(error.message))
    return { go: false, message: "That code has expired or was already used. Send a new code." };
  return { go: false, message: error.message };
}
