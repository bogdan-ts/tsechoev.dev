import { expect, it } from "vitest";
import { Garden, inside } from "../src/lib/rain-garden";
import { plot, groundCover } from "../src/lib/rain-land";
it("maps all visible corners to editable terrain", () => {
  const g = new Garden(42);
  for (const u of [0, 1])
    for (const v of [0, 1]) {
      const x = plot(u),
        y = plot(v);
      expect(inside(x, y)).toBe(true);
      const i = x + y * 100,
        before = g.bed[i];
      g.dig(x, y);
      expect(g.bed[i]).toBeLessThan(before);
    }
});
it("clears plants in a cut and restores them on undo", () => {
  const g = new Garden(42);
  const cover = groundCover(g);
  const i = cover.findIndex((v) => v > 0.7);
  expect(i).toBeGreaterThan(0);
  g.save();
  g.dig(i % 100, Math.floor(i / 100));
  expect(groundCover(g)[i]).toBe(0);
  g.undo();
  expect(groundCover(g)[i]).toBe(cover[i]);
});
