import { generateMap } from "./rain-map.ts";
type Point = { x: number; y: number };
const field = () => new Float32Array(10000);
const offsets = [-100, 1, 100, -1];
export const inside = (x: number, y: number) => x > 3 && x < 96 && y > 3 && y < 96;
export const floor = (y: number) => -0.085 * Math.min(y, 78);
export class Garden {
  bed = field();
  water = field();
  private delta = field();
  private blocked = field();
  private vx = field();
  private vy = field();
  stones = [
    { x: 56, y: 8 },
    { x: 24, y: 60 },
    { x: 83, y: 65 },
  ];
  leaf: Point | null = null;
  history: { water: Float32Array; leaf: Point | null; bed: Float32Array; stones: Point[] }[] = [];
  spring = { x: 25, y: 21 };
  pond = { x: 67, y: 81 };
  ground = field();
  revision = 0;
  constructor(readonly seed?: number) {
    const map = seed === undefined ? null : generateMap(seed);
    if (map) {
      this.spring = map.spring;
      this.pond = map.pond;
      this.stones = map.stones;
    }

    for (let i = 0; i < 10000; i++) {
      const x = i % 100,
        y = Math.floor(i / 100);
      const spring = Math.hypot((x - this.spring.x) * 0.84, y - this.spring.y);
      const pond = Math.hypot((x - this.pond.x) * 0.71, y - this.pond.y);
      const d = Math.min(spring - 6, pond - 8);
      this.ground[i] = floor(y) + 1.8 + (map?.hills[i] ?? 0);
      this.bed[i] = inside(x, y)
        ? Math.min(this.ground[i], floor(y) + Math.max(0, d - 1.6) * 0.68)
        : 100;
      if (d < 1) this.water[i] = 0.32;
    }
    let route = map?.route ?? [
      [50, 6],
      [50, 10],
      [44, 14],
      [30, 18],
      [24, 22],
      [14, 32],
      [10, 44],
      [13, 56],
      [10, 68],
      [17, 76],
      [27, 77],
      [36, 82],
      [47, 81],
      [68, 82],
    ];
    // Round the seed stream only; keep player gestures exact.
    for (let pass = 0; pass < 3; pass++) {
      const next = [route[0]];
      for (let i = 1; i < route.length; i++) {
        const [x, y] = route[i - 1],
          [u, v] = route[i];
        next.push(
          [0.75 * x + 0.25 * u, 0.75 * y + 0.25 * v],
          [0.25 * x + 0.75 * u, 0.25 * y + 0.75 * v],
        );
      }
      next.push(route[route.length - 1]);
      route = next;
    }
    for (let i = 1; i < route.length; i++) {
      const [x, y] = route[i - 1],
        [u, v] = route[i];
      const count = Math.ceil(Math.hypot(u - x, v - y) * 3);
      for (let n = 0; n < count; n++)
        this.dig(x + ((u - x) * n) / count, y + ((v - y) * n) / count);
    }
    for (let i = 0; i < 10000; i++)
      if (this.bed[i] - floor(Math.floor(i / 100)) < 0.2) this.water[i] = 0.38;
    this.rebuild();
    for (let n = 0; n < 480; n++) this.step();
  }
  save() {
    this.history.push({
      water: this.water.slice(),
      leaf: this.leaf,
      bed: this.bed.slice(),
      stones: this.stones.map((p) => ({ ...p })),
    });
    if (this.history.length > 24) this.history.shift();
  }
  undo() {
    const last = this.history.pop();
    if (last) {
      this.revision++;
      this.bed.set(last.bed);
      this.water.set(last.water);
      this.leaf = last.leaf;
      this.stones = last.stones;
      this.rebuild();
    }
  }
  dig(x: number, y: number) {
    this.revision++;
    for (let b = Math.round(y) - 6; b <= y + 6; b++)
      for (let a = Math.round(x) - 6; a <= x + 6; a++) {
        if (!inside(a, b)) continue;
        const i = b * 100 + a;
        const base = floor(b);
        this.bed[i] = Math.min(
          this.bed[i],
          base + (Math.max(0, Math.hypot(a - x, b - y) - 1.5) * (this.ground[i] - base)) / 1.8,
        );
      }
  }
  move(index: number, x: number, y: number) {
    if (
      x < 7 ||
      x > 92 ||
      y < 7 ||
      y > 92 ||
      this.stones.some((p, i) => i !== index && Math.hypot(p.x - x, p.y - y) < 10)
    )
      return;
    this.revision++;
    this.stones[index] = { x, y };
    this.rebuild();
  }
  private rebuild() {
    this.blocked.fill(0);
    for (const { x, y } of this.stones) {
      for (let b = Math.floor(y) - 5; b <= y + 5; b++)
        for (let a = Math.floor(x) - 6; a <= x + 6; a++) {
          if (((a - x) / 5.5) ** 2 + ((b - y) / 4.5) ** 2 < 1) this.blocked[b * 100 + a] = 1;
        }
    }
  }
  launch(x: number, y: number) {
    if (this.water[Math.round(y) * 100 + Math.round(x)] > 0.01) this.leaf = { x, y };
  }
  current = 0;
  drift(i: number) {
    const x = this.vx[i],
      y = this.vy[i];
    const speed = Math.max(0.025, Math.hypot(x, y));
    return { x: x / speed, y: y / speed };
  }
  step() {
    this.current = 0;
    const { water: w, delta, vx, vy, bed, blocked } = this;
    delta.fill(0);
    vx.fill(0);
    vy.fill(0);
    if (this.seed === undefined) w[1050] += Math.max(0, 0.85 - w[1050]) * 0.25;
    const source = this.spring.y * 100 + this.spring.x;
    w[source] += Math.max(0, (this.seed === undefined ? 0.61 : 1.04) - w[source]) * 0.4;
    for (let i = 100; i < 9900; i++) {
      if (!w[i]) continue;
      if (blocked[i]) {
        w[i] = 0;
        continue;
      }
      for (const off of offsets) {
        const j = i + off;
        if (blocked[j]) continue;
        const flow = Math.min(w[i] * 0.25, (bed[i] + w[i] - bed[j] - w[j]) * 0.22);
        if (flow <= 0) continue;
        this.current += flow;
        delta[i] -= flow;
        delta[j] += flow;
        const v = Math.abs(off) === 1 ? vx : vy;
        v[i] += Math.sign(off) * flow;
        v[j] += Math.sign(off) * flow;
      }
    }
    for (let i = 0; i < 10000; i++) w[i] = Math.max(0, w[i] + delta[i] - 0.00008);
    const drain = 8900 + this.pond.x;
    for (let i = drain - 5; i <= drain + 5; i++) w[i] = Math.min(0.24, w[i]);
    const p = this.leaf;
    if (p) {
      const i = Math.round(p.y) * 100 + Math.round(p.x);
      const drift = this.drift(i);
      const x = p.x + 0.36 * drift.x,
        y = p.y + 0.36 * drift.y;
      if (w[Math.round(y) * 100 + Math.round(x)] > 0.005) this.leaf = { x, y };
    }
  }
}
