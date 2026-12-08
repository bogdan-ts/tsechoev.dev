import { random } from "./river";
export function stonePoints(variant: number) {
  const points: { x: number; y: number; z: number }[] = [];
  const sides = [5, 6, 5, 7][variant % 4];
  const top = [0.68, 0.43, 1.0, 0.56][variant % 4];
  const middle = [0.12, 0.02, 0.25, 0.08][variant % 4];
  for (let ring = 0; ring < 3; ring++) {
    const height = [-0.55, middle, top][ring];
    const radius = [0.75, 1, 0.61][ring];
    for (let i = 0; i < sides; i++) {
      const angle =
        (i / sides) * Math.PI * 2 +
        variant * 0.21 +
        (random(197, i + ring * 9, variant) - 0.5) * 0.14;
      const r = radius * (0.82 + random(941, i + ring * 11, variant) * 0.18);
      points.push({
        x: Math.cos(angle) * r + ring * 0.065 * Math.sin(variant + 0.7),
        y: height,
        z: Math.sin(angle) * r + ring * 0.045 * Math.cos(variant + 1.2),
      });
    }
  }
  const scale = Math.max(...points.map((point) => Math.hypot(point.x, point.z)));
  points.forEach((point) => {
    point.x /= scale;
    point.z /= scale;
  });
  return points;
}
