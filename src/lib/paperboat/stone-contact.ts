import { random, ROCK_CELL, type River, type Stone } from "./river";
import { stonePoints } from "./stone-shape";
import type { BoatState } from "./physics";

type Point = readonly [number, number];
function convexHull(points: Point[]) {
  const sorted = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (a: Point, b: Point, c: Point) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (list: Point[]) => {
    const result: Point[] = [];
    for (const p of list) {
      while (
        result.length > 1 &&
        cross(result[result.length - 2], result[result.length - 1], p) <= 0
      )
        result.pop();
      result.push(p);
    }
    result.pop();
    return result;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}
const outlines = Array.from({ length: 4 }, (_, variant) =>
  convexHull(stonePoints(variant).map((p) => [p.x, p.z])),
);

// Both polygons are projected from the same geometry and transforms as rendering.
export function stoneContact(state: Readonly<BoatState>, river: River, stone: Stone) {
  if (Math.abs(state.distance - stone.s) > 1.3 + stone.radius) return null;
  const angle = Math.atan(river.tangent(state.distance).x) + state.heading;
  const center = river.sample(state.distance).x + state.lateral;
  const boat: Point[] = [
    [-1.18, 0],
    [0, -0.61],
    [1.18, 0],
    [0, 0.61],
  ].map(([s, q]) => [
    state.distance + s * Math.cos(angle) - q * Math.sin(angle),
    center + s * Math.sin(angle) + q * Math.cos(angle),
  ]);
  const variant = Math.floor(random(river.seed, stone.id, 139) * 4);
  const yaw = random(river.seed, Math.floor(stone.s / ROCK_CELL), 90) * 6;
  const rockX = river.sample(stone.s).x + stone.lateral;
  const rock: Point[] = outlines[variant].map(([x, z]) => [
    stone.s + stone.radius * (x * Math.sin(yaw) - z * Math.cos(yaw)),
    rockX + stone.radius * (x * Math.cos(yaw) + z * Math.sin(yaw)),
  ]);
  let depth = Infinity,
    nx = 0,
    ny = 0;
  for (const polygon of [boat, rock])
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i],
        b = polygon[(i + 1) % polygon.length];
      const length = Math.hypot(b[1] - a[1], b[0] - a[0]);
      const x = (b[1] - a[1]) / length,
        y = (a[0] - b[0]) / length;
      const project = (shape: Point[]) => shape.map((p) => p[0] * x + p[1] * y);
      const pa = project(boat),
        pb = project(rock);
      const positive = Math.max(...pb) - Math.min(...pa),
        negative = Math.max(...pa) - Math.min(...pb);
      if (positive <= 0 || negative <= 0) return null;
      const overlap = Math.min(positive, negative);
      if (overlap < depth) {
        depth = overlap;
        const sign = positive < negative ? 1 : -1;
        nx = x * sign;
        ny = y * sign;
      }
    }
  return { depth, nx, ny };
}
