export function turnLeaf(angle: number, x: number, y: number, seconds: number) {
  if (Math.hypot(x, y) < 0.045) return angle;
  const delta = Math.atan2(y, x) - angle;
  return angle + Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-seconds * 5));
}
