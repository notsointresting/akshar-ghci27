import { expect, it } from "vitest";
import { fitWithin } from "./photo";

it("shrinks a large photo, keeps its shape, and leaves a small one alone", () => {
  expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
  expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
});
