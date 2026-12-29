type Point = { x: number; y: number };
const field = () => new Float32Array(10000);
const offsets = [-100, 1, 100, -1];
export const inside = (x: number, y: number) => Math.hypot(x - 50, y - 50) < 46;
export class Garden {
  bed = field();
  water = field();
  private delta = field();
  private blocked = field();
  private vx = field();
  private vy = field();
  stones = [
    { x: 68, y: 33 },
    { x: 36, y: 48 },
    { x: 62, y: 69 },
  ];
  leaf: Point | null = null;
  history: { bed: Float32Array; stones: Point[] }[] = [];
  constructor() {
    for (let i = 0; i < 10000; i++) {
      const x = i % 100,
        y = Math.floor(i / 100);
      if (Math.hypot(x - 51, y - 80) < 11) this.water[i] = 0.28;
      const d = Math.min(
        Math.abs(x - 50 - 10 * Math.sin((y - 10) / 10)),
        Math.hypot(x - 50, y - 12) - 4,
        Math.hypot(x - 51, y - 80) - 9,
      );
      this.bed[i] = inside(x, y)
        ? Math.max(-7, -0.09 * y) + Math.min(1.8, Math.max(0, d - 2) * 0.65)
        : 100;
    }
    this.rebuild();
    for (let n = 0; n < 480; n++) this.step();
  }
  save() {
    this.history.push({ bed: this.bed.slice(), stones: this.stones.map((p) => ({ ...p })) });
    if (this.history.length > 24) this.history.shift();
  }
  undo() {
    const last = this.history.pop();
    if (last) {
      this.bed.set(last.bed);
      this.stones = last.stones;
      this.rebuild();
    }
  }
  dig(x: number, y: number) {
    for (let b = Math.round(y) - 3; b <= y + 3; b++)
      for (let a = Math.round(x) - 3; a <= x + 3; a++) {
        if (!inside(a, b)) continue;
        const i = b * 100 + a;
        const base = Math.max(-7, -0.09 * b);
        this.bed[i] = Math.min(this.bed[i], base + Math.max(0, Math.hypot(a - x, b - y) - 1.5));
      }
  }
  move(index: number, x: number, y: number) {
    if (
      Math.hypot(x - 50, y - 50) > 40 ||
      this.stones.some((p, i) => i !== index && Math.hypot(p.x - x, p.y - y) < 10)
    )
      return;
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
  step() {
    const { water: w, delta, vx, vy, bed, blocked } = this;
    delta.fill(0);
    vx.fill(0);
    vy.fill(0);
    w[1050] += 0.34;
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
        delta[i] -= flow;
        delta[j] += flow;
        const v = Math.abs(off) === 1 ? vx : vy;
        v[i] += Math.sign(off) * flow;
        v[j] += Math.sign(off) * flow;
      }
    }
    for (let i = 0; i < 10000; i++) w[i] = Math.max(0, w[i] + delta[i] - 0.00008);
    for (let i = 8846; i <= 8856; i++) w[i] = Math.min(0.24, w[i]);
    const p = this.leaf;
    if (p) {
      const i = Math.round(p.y) * 100 + Math.round(p.x);
      const k = 0.48 / Math.max(0.025, Math.hypot(vx[i], vy[i]));
      const x = p.x + k * vx[i],
        y = p.y + k * vy[i];
      if (w[Math.round(y) * 100 + Math.round(x)] > 0.005) this.leaf = { x, y };
    }
  }
}
