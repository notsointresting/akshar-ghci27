import { expect, it } from "vitest";
import { patientAdapter, ProviderHttpError } from "./adapters";

const failing = (status: number, times: number) => {
  let calls = 0;
  return { name: "x", calls: () => calls, complete: async () => {
    if (++calls <= times) throw new ProviderHttpError("gemini", status);
    return "ok";
  } };
};

it("waits for a busy provider, but not for a bad key", async () => {
  expect(await patientAdapter(failing(503, 2), [0, 0]).complete({ system: "", user: "" })).toBe("ok");
  await expect(patientAdapter(failing(503, 3), [0, 0]).complete({ system: "", user: "" })).rejects.toThrow("503");
  const badKey = failing(401, 1);
  await expect(patientAdapter(badKey, [0, 0]).complete({ system: "", user: "" })).rejects.toThrow("401");
  expect(badKey.calls()).toBe(1);
});
