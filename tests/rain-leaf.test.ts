import { it, expect } from "vitest";
import { turnLeaf } from "../src/lib/rain-leaf";
it("keeps a resting leaf still", () => expect(turnLeaf(2, 0, 0, 0.1)).toBe(2));
it("takes the short turn at the angle seam", () => {
  const a = turnLeaf(Math.PI - 0.05, -1, -0.05, 0.1);
  expect(a).toBeGreaterThan(Math.PI - 0.05);
  expect(a).toBeLessThan(Math.PI + 0.05);
});
it("turns consistently at different frame rates", () => {
  const half = turnLeaf(0, 0, 1, 0.05);
  expect(turnLeaf(half, 0, 1, 0.05)).toBeCloseTo(turnLeaf(0, 0, 1, 0.1));
});
