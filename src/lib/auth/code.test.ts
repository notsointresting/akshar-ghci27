import { describe, expect, it } from "vitest";
import { afterVerify, cleanCode, isCodeReady } from "./code";

describe("sign-in code", () => {
  it("keeps digits only and accepts 6 to 10 digits", () => {
    expect(cleanCode(" 9978-5292 ")).toBe("99785292");
    expect(isCodeReady("99785292")).toBe(true);
    expect(isCodeReady("123456")).toBe(true);
    expect(isCodeReady("1234567890")).toBe(true);
    expect(isCodeReady("12345")).toBe(false);
    expect(isCodeReady("12345678901")).toBe(false);
  });

  it("goes to Today after a successful verify", () => {
    expect(afterVerify(null, false)).toEqual({ go: true });
  });

  it("goes to Today when a second tap reuses the code but the session already exists", () => {
    const used = { code: "otp_expired", message: "Token has expired or is invalid" };
    expect(afterVerify(used, true)).toEqual({ go: true });
  });

  it("asks for a new code when the code expired and there is no session", () => {
    const used = { code: "otp_expired", message: "Token has expired or is invalid" };
    expect(afterVerify(used, false)).toEqual({
      go: false,
      message: "That code has expired or was already used. Send a new code.",
    });
    expect(afterVerify({ message: "Network error" }, false)).toEqual({ go: false, message: "Network error" });
  });
});
