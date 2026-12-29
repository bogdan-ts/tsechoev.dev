import { type Garden, floor } from "../../lib/rain-garden";
type Brush = CanvasRenderingContext2D;
function brush(el: HTMLCanvasElement) {
  const context = el.getContext("2d");
  if (!context) throw Error("Canvas unavailable");
  return context;
}
function oval(
  c: Brush,
  x: number,
  y: number,
  a: number,
  b: number,
  color: string | CanvasGradient,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  c.fill();
}
function shade(c: Brush, x: number, y: number, r: number, ...colors: string[]) {
  const g = c.createRadialGradient(x - r * 0.32, y - r * 0.42, 0, x, y, r);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function stone(c: Brush, x: number, y: number, n: number) {
  c.save();
  c.translate(x, y);
  c.rotate(n * 2.7 + 0.3);
  c.beginPath();
  for (let j = 0; j <= 60; j++) {
    const a = (j * Math.PI) / 30,
      r = 1 + 0.06 * Math.sin(3 * a + n) + 0.045 * Math.cos(5 * a);
    c.lineTo(5.5 * r * Math.cos(a), 4.6 * r * Math.sin(a));
  }
  c.closePath();
  c.shadowColor = "#140e09cb";
  c.shadowBlur = 14;
  c.shadowOffsetY = 12;
  c.fillStyle = shade(c, 0, 0, 5.6, "#88867a", "#514f47", "#262822", "#121818");
  c.fill();
  c.shadowColor = "transparent";
  c.clip();
  for (let j = 0; j < 390; j++) {
    const u = ((j * 13.21) % 12) - 6,
      v = ((j * 31.22) % 11) - 5;
    oval(c, u, v, 0.03 + (j % 8) * 0.015, 0.08, j % 3 ? "#00000035" : "#f0f3db4f");
  }
  c.restore();
}
function maple(c: Brush, t: number) {
  c.save();
  c.rotate(0.7 + 0.24 * Math.sin(t));
  c.shadowColor = "#13211399";
  c.shadowBlur = 5;
  c.shadowOffsetY = 6;
  c.fillStyle = shade(c, 0, 0, 4, "#ffe384", "#ff9217", "#cf3b0d");
  c.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7 - Math.PI / 2,
      r = i % 2 ? 1.27 : 3.35 + 0.63 * Math.cos(a + 1.57);
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  c.shadowColor = "transparent";
  c.lineWidth = 0.11;
  c.strokeStyle = "#ffe59e";
  for (let j = -2; j <= 2; j++) {
    c.beginPath();
    c.moveTo(0, j === 0 ? 3.9 : 0.45);
    c.lineTo(2.65 * Math.sin(j * 0.9), -2.65 * Math.cos(j * 0.9));
    c.stroke();
  }
  c.restore();
}
export function painter(canvas: HTMLCanvasElement) {
  const c = brush(canvas),
    layer = document.createElement("canvas");
  const scale = 5,
    size = scale * 100;
  layer.width = layer.height = size;
  const l = brush(layer),
    pixels = l.createImageData(size, size),
    data = pixels.data;
  const cut = new Float32Array(10000),
    mask = new Float32Array(10000),
    wetness = new Float32Array(10000);
  c.setTransform(9, 0, 0, 9, 0, 0);
  return (g: Garden, t: number) => {
    c.clearRect(0, 0, 100, 100);
    data.fill(0);
    const w = g.water;
    for (let i = 0; i < 10000; i++)
      cut[i] = Math.max(0, 1.8 + floor(Math.floor(i / 100)) - g.bed[i]);
    // A soft coverage field keeps the shore continuous without diffusing the simulation.
    for (let i = 0; i < 10000; i++) mask[i] = Math.min(1, w[i] * 45);
    for (let i = 101; i < 9899; i++)
      wetness[i] =
        (mask[i] * 4 +
          2 * (mask[i - 1] + mask[i + 1] + mask[i - 100] + mask[i + 100]) +
          mask[i - 101] +
          mask[i - 99] +
          mask[i + 99] +
          mask[i + 101]) /
        16;
    for (let i = 101; i < 9899; i++) {
      const x = i % 100,
        y = Math.floor(i / 100);
      const a = cut[i],
        b = cut[i + 1],
        d = cut[i + 100],
        e = cut[i + 101];
      if (!(a + b + d + e + w[i] + w[i + 1] + w[i + 100] + w[i + 101])) continue;
      for (let j = 0; j < scale; j++)
        for (let h = 0; h < scale; h++) {
          const k = 4 * ((scale * y + j) * size + scale * x + h);
          const u = h / scale,
            v = j / scale;
          const depth =
            (w[i] * (1 - u) + w[i + 1] * u) * (1 - v) + (w[i + 100] * (1 - u) + w[i + 101] * u) * v;
          const height = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
          const dx = (b - a) * (1 - v) + (e - d) * v,
            dy = (d - a) * (1 - u) + (e - b) * u;
          const slope = dx * 0.6 + dy;
          const coverage =
            (wetness[i] * (1 - u) + wetness[i + 1] * u) * (1 - v) +
            (wetness[i + 100] * (1 - u) + wetness[i + 101] * u) * v;
          if (coverage < 0.52) {
            const lit = slope < -0.3;
            data[k] = lit ? 246 : 34;
            data[k + 1] = lit ? 212 : 16;
            data[k + 2] = lit ? 156 : 5;
            data[k + 3] = Math.min(221, lit ? -slope * 72 : height * 94 + Math.max(0, slope) * 114);
            continue;
          }
          const X = x + u,
            Y = y + v;
          const ripple =
            Math.sin(X * 0.46 + Math.cos(Y * 0.79 + t * 0.7) + t * 0.65) +
            Math.cos(Y * 0.61 + Math.sin(X * 0.48 - t * 0.8) - t * 0.55);
          const sparkle = Math.max(0, Math.sin(Y * 5 + 2 * ripple + t * 2) + ripple - 2.6) * 148;
          const deep = Math.min(1, depth * 1.1);
          const light = 13 * ripple + sparkle - 57 * slope + 13 * Math.cos(Y * 0.33 - X * 0.29);
          const rim = Math.max(0, 1 - Math.abs(coverage - 0.57) * 15);
          data[k] = 54 - 48 * deep + light + rim * 74;
          data[k + 1] = 163 - 58 * deep + light + rim * 57;
          data[k + 2] = 146 - 57 * deep + light + rim * 54;
          data[k + 3] = Math.min(247, 181 + depth * 86 + sparkle + rim * 63);
        }
    }
    l.putImageData(pixels, 0, 0);
    c.save();
    c.shadowColor = "#1c0903ce";
    c.shadowBlur = 10;
    c.shadowOffsetY = 3;
    c.drawImage(layer, -0.1, -0.1, 100, 100);
    c.restore();
    g.stones.forEach(({ x, y }, n) => stone(c, x, y, n));
    if (g.leaf) {
      c.save();
      c.translate(g.leaf.x, g.leaf.y);
      maple(c, t);
      c.restore();
    }
    for (let i = 0; i < 145; i++) {
      const f = t * 1.17 + i * 0.381,
        cycle = Math.floor(f),
        p = f - cycle;
      const x = (i * 71.37 + cycle * 17.53) % 100,
        y = (i * 31.61 + cycle * 49.91) % 100;
      const wet = w[Math.floor(x) + 100 * Math.floor(y)] > 0.005;
      c.lineWidth = 0.106;
      c.beginPath();
      if (p < 0.31) {
        const a = x + (0.31 - p) * 3,
          b = y - (0.31 - p) * 27;
        c.moveTo(a, b);
        c.lineTo(a + 0.23, b - 2);
      } else c.arc(x, y, (p - 0.31) * (wet ? 3.7 : 1.75), 0, Math.PI * 2);
      c.strokeStyle = "rgba(236,251,255," + (wet ? 0.94 : 0.31) * (1 - p) + ")";
      c.stroke();
    }
  };
}
