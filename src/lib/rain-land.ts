import { floor, inside, type Garden } from "./rain-garden";
import { noise } from "./rain-map";

// Leave the simulation's guard cells outside the camera and pointer bounds.
export const plot = (fraction: number) => 4 + 91 * fraction;
export function groundCover(g: Garden) {
  const cover = new Float32Array(10000);
  for (let i = 404; i <= 9595; i++) {
    const x = i % 100,
      y = Math.floor(i / 100);
    if (!inside(x, y) || g.bed[i] < g.ground[i] - 0.05) continue;
    const slope = Math.hypot(
      g.ground[i + 1] - g.ground[i - 1],
      g.ground[i + 100] - g.ground[i - 100],
    );
    const relief = g.bed[i] - floor(y);
    const patch = noise((g.seed ?? 0) + 314, x / 8, y / 8);
    const v = Math.max(0, Math.min(1, (relief - 3.85 + 0.9 * (patch - 0.5) - slope * 0.38) / 1.08));
    cover[i] = v * v * (3 - 2 * v);
  }
  return cover;
}
