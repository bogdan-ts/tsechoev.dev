export const FALL_CELL = 44;
export const ROCK_CELL = 61;
export const MAX_FALL_GAP = 52;
export const CURRENT = 0.72;
export const DRAG = 0.045;
export const GRAVITY = 9.81;
// Enclose the visible paper sides (0.61m), including their gentle roll.
export const HULL_RADIUS = 0.64;
export type Stone = { id: number; s: number; lateral: number; radius: number; side: number };
export type Fall = { start: number; end: number; height: number };

export function random(seed: number, index: number, salt = 0): number {
  let value = (seed ^ Math.imul(index, 374761393) ^ Math.imul(salt, 668265263)) >>> 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
function noise(seed: number, t: number, salt: number) {
  const i = Math.floor(t),
    f = smooth(t - i);
  return random(seed, i, salt) * (1 - f) + random(seed, i + 1, salt) * f;
}
export function waterCoupling(speed: number) {
  // Water pressure couples a slow, light hull more strongly to the current.
  // This is a continuous drag law, never a timer-triggered recovery impulse.
  return DRAG + 0.45 / (1 + (Math.max(0, speed) / CURRENT) ** 4);
}
export function coastBudget() {
  let speed = Math.sqrt(CURRENT * CURRENT + 2 * GRAVITY * 0.86),
    distance = 0;
  const dt = 0.005;
  while (speed > CURRENT * 1.2) {
    speed = CURRENT + (speed - CURRENT) * Math.exp(-waterCoupling(speed) * dt);
    distance += speed * dt;
  }
  return distance;
}

export class River {
  constructor(public readonly seed: number) {}
  private head(cell: number) {
    const pair = Math.floor(cell / 2);
    const first = 0.25 + random(this.seed, pair, 53) * 0.94;
    return -pair * 1.44 - (cell - pair * 2) * first;
  }
  fall(cell: number): Fall {
    const start = cell * FALL_CELL + 17 + random(this.seed, cell, 21) * 8;
    return {
      start,
      end: start + 1.5 + random(this.seed, cell, 22) * 0.8,
      height: this.head(cell) - this.head(cell + 1),
    };
  }
  nextFall(s: number) {
    const cell = Math.floor(s / FALL_CELL),
      current = this.fall(cell);
    return s <= current.end ? current : this.fall(cell + 1);
  }
  sample(s: number) {
    const cell = Math.floor(s / FALL_CELL),
      fall = this.fall(cell);
    const t = Math.max(0, Math.min(1, (s - fall.start) / (fall.end - fall.start)));
    const eased = t * t * (3 - 2 * t);
    const slope = (-fall.height * 6 * t * (1 - t)) / (fall.end - fall.start);
    const x =
      (noise(this.seed, s / 36, 1) - 0.5) * 11.2 +
      (noise(this.seed, s / 83, 2) - 0.5) * 6.8 +
      (noise(this.seed, s / 16, 3) - 0.5) * 1.8;
    const width = 6.6 + noise(this.seed, s / 27, 8) * 1.7 + Math.sin(s * 0.64 + this.seed) * 0.17;
    return { x, y: this.head(cell) - fall.height * eased, width, slope };
  }
  tangent(s: number) {
    const a = this.sample(s - 0.05),
      b = this.sample(s + 0.05);
    return { x: (b.x - a.x) / 0.1, y: (b.y - a.y) / 0.1 };
  }
  bank(s: number, side: number) {
    const raw = noise(this.seed, s / 35 + side * 4.7, 140);
    const beach = smooth(Math.max(0, Math.min(1, (raw - 0.48) / 0.25)));
    return {
      beach,
      spread: 1 + beach * 2.8,
      height: (0.5 + noise(this.seed, s / 49 + side * 3.2, 141) * 1.15) * (1 - beach * 0.73),
    };
  }
  rocks(cell: number): Stone[] {
    if (random(this.seed, cell, 230) < 0.35) return [];
    const s = cell * ROCK_CELL + 10 + random(this.seed, cell, 231) * (ROCK_CELL - 20);
    return [
      {
        id: cell,
        s,
        lateral: (random(this.seed, cell, 32) - 0.5) * 2.8,
        radius: 0.48 + random(this.seed, cell, 33) * 0.26,
        side: random(this.seed, cell, 34) > 0.5 ? 1 : -1,
      },
    ];
  }
  nearbyRocks(s: number): Stone[] {
    const cell = Math.floor(s / ROCK_CELL);
    return [...this.rocks(cell - 1), ...this.rocks(cell), ...this.rocks(cell + 1)];
  }
}
