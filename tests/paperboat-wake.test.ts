import { expect, it, vi } from "vitest";
import { River } from "../src/lib/paperboat/river";
import { writeWake } from "../src/lib/paperboat/wake";
it("preserves the original wake vertices with 25 instead of 96 river samples", () => {
  const scratch = new Float64Array(75),
    actual = new Float32Array(288);
  for (const seed of [0, 42, 4294967295])
    for (const distance of [-3, 0, 22, 44, 500]) {
      const river = new River(seed),
        expected = new Float32Array(288);
      let vertex = 0;
      for (const side of [-1, 1])
        for (let i = 0; i < 24; i++)
          for (const edge of [0, 1]) {
            const behind = 0.75 + (i + edge) * 0.17,
              p = river.sample(distance - behind);
            expected[vertex++] = p.x + 0.3 - 2 + side * (0.18 + behind * 0.16);
            expected[vertex++] = p.y + 1 + 0.017;
            expected[vertex++] = distance + 4 - distance + behind;
          }
      const sample = vi.spyOn(river, "sample");
      writeWake(river, distance, 0.3, 2, -1, distance + 4, actual, scratch);
      expect(actual).toEqual(expected);
      expect(sample).toHaveBeenCalledTimes(25);
    }
});
