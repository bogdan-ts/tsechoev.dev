import { it, expect } from "vitest";
import { shoreField, sample } from "../src/lib/rain-shore";
it("keeps a three-cell stream connected without flooding the bank", () => {
  const wet = new Float32Array(10000);
  for (let y = 10; y < 90; y++) wet.fill(1, y * 100 + 49, y * 100 + 52);
  const field = shoreField(wet);
  expect(field[5050]).toBeGreaterThan(0.6);
  expect(field[5053]).toBeLessThan(0.2);
  expect(wet[5053]).toBe(0);
});
it("joins adjacent cells without a kink at the seam", () => {
  const left = sample(0, 0.1, 0.7, 0.9, 0.999);
  const right = sample(0.1, 0.7, 0.9, 1, 0.001);
  expect((0.7 - left) * 1000).toBeCloseTo((right - 0.7) * 1000, 2);
  expect(sample(0, 0.1, 0.7, 0.9, 1)).toBeCloseTo(0.7);
});
