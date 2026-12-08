import type { River } from "./river";

// One shared centerline sample for each unique wake station, on both sides.
export function writeWake(
  river: Pick<River, "sample">,
  distance: number,
  lateral: number,
  originX: number,
  originY: number,
  viewDistance: number,
  positions: Float32Array,
  samples: Float64Array,
) {
  for (let i = 0; i <= 24; i++) {
    const behind = 0.75 + i * 0.17;
    const p = river.sample(distance - behind);
    samples[i * 3] = p.x;
    samples[i * 3 + 1] = p.y;
    samples[i * 3 + 2] = behind;
  }
  let vertex = 0;
  for (const side of [-1, 1])
    for (let i = 0; i < 24; i++)
      for (let edge = 0; edge <= 1; edge++) {
        const offset = (i + edge) * 3;
        const behind = samples[offset + 2];
        positions[vertex++] = samples[offset] + lateral - originX + side * (0.18 + behind * 0.16);
        positions[vertex++] = samples[offset + 1] - originY + 0.017;
        positions[vertex++] = viewDistance - distance + behind;
      }
}
