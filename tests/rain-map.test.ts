import { it, expect } from "vitest";
import { Garden } from "../src/lib/rain-garden";
it("reconstructs the terrain and rocks by seed", () => {
  const a = new Garden(123),
    b = new Garden(123),
    other = new Garden(456);
  expect(a.bed).toEqual(b.bed);
  expect(a.stones).toEqual(b.stones);
  expect(a.bed).not.toEqual(other.bed);
  expect(a.stones).not.toEqual(other.stones);
  expect(Math.abs(a.bed[5030] - a.bed[5070])).toBeGreaterThan(0.05);
});
for (const seed of [0, 1, 7, 42, 67890, 4294967295]) {
  it("keeps a wet path to the pond on seed " + seed, () => {
    const g = new Garden(seed);
    for (let i = 0; i < 800; i++) g.step();
    const frontier = new Set([100 * g.spring.y + g.spring.x]);
    for (const i of frontier)
      for (const d of [1, -1, 100, -100]) if (g.water[i + d] > 0.003) frontier.add(i + d);
    expect(frontier.has(g.pond.y * 100 + g.pond.x)).toBe(true);
    expect(frontier.size).toBeLessThan(2600);
    expect(Math.max(...g.water)).toBeLessThan(5);
  });
}
