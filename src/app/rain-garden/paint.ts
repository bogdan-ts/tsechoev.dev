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
  c.scale(1, 0.92);
  c.beginPath();
  for (let j = 0; j <= 60; j++) {
    const a = (j * Math.PI) / 30,
      r = 1 + 0.045 * Math.sin(3 * a + n) + 0.025 * Math.cos(5 * a);
    c.lineTo(5.5 * r * Math.cos(a), 4.6 * r * Math.sin(a));
  }
  c.closePath();
  c.shadowColor = "#60330bd9";
  c.shadowBlur = 15;
  c.shadowOffsetX = 8;
  c.shadowOffsetY = 16;
  c.fillStyle = "#51413f";
  c.fill();
  c.shadowColor = "transparent";
  c.shadowOffsetX = 0;
  c.shadowOffsetY = 0;
  c.clip();
  c.fillStyle = shade(c, 0, -0.7, 5.7, "#ffefd2", "#cabda7", "#998e86", "#746765", "#4b4143");
  c.fillRect(-6, -6, 12, 12);
  oval(c, -2.4, -2.6, 1.12, 0.42, "#fffde283");
  oval(c, -0.8, -3, 0.29, 0.21, "#fffde2a0");
  for (let j = 0; j <= n + 1; j++) {
    const u = 2.8 - j * 1.52,
      v = -2.4 - Math.sin(j) * 0.87;
    oval(c, u + 0.13, v + 0.42, 1.62, 1.32, "#39291960");
    oval(c, u, v, 1.55, 1.23, shade(c, u, v, 1.58, "#dff554", "#91c226", "#428327"));
  }
  oval(c, 1.8, 0.4, 0.69, 0.66, shade(c, 1.8, 0.4, 0.7, "#f8fffc", "#b4c8bf90", "#57483f90"));
  oval(c, 1.56, 0.14, 0.21, 0.17, "#ffffff");
  c.restore();
}
function maple(c: Brush, t: number) {
  c.save();
  c.scale(1, 0.89);
  c.rotate(0.7 + 0.24 * Math.sin(t));
  c.shadowColor = "#13211399";
  c.shadowBlur = 5;
  c.shadowOffsetY = 6;
  c.fillStyle = shade(c, 0, 0, 4, "#ffec68", "#ff7816", "#d33c11");
  c.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7 - Math.PI / 2,
      r = i % 2 ? 1.75 : 3.35 + 0.63 * Math.cos(a + 1.57);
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
          if (coverage < 0.46) {
            const crest = Math.max(0, -slope);
            const inset = Math.max(0, slope);
            data[k] = 171 + crest * 95 - inset * 63;
            data[k + 1] = 92 + crest * 100 - inset * 46;
            data[k + 2] = 36 + crest * 63 - inset * 12;
            data[k + 3] = Math.min(243, height * 130 + Math.abs(slope) * 98);
            continue;
          }
          const X = x + u,
            Y = y + v;
          const ripple =
            Math.sin(X * 0.56 + Math.cos(Y * 0.79 + t * 0.7) + t * 0.65) +
            Math.cos(Y * 0.76 + Math.sin(X * 0.48 - t * 0.8) - t * 0.55);
          // Caustics move across the bed independently of the surface.
          const wave =
            Math.sin(X * 1.35 + ripple * 0.9 + t * 0.52) +
            Math.cos(Y * 1.67 - ripple * 0.62 - t * 0.71);
          const lightLine = Math.max(0, 1 - Math.abs(wave + 0.24 * Math.cos(X + Y - t)) * 3);
          const deep = Math.min(1, Math.sqrt(depth * 1.7)) * Math.min(1, (coverage - 0.46) * 2.65);
          const crest = Math.sin(X * 1.22 + Y * 0.74 + t * 1.9 + ripple);
          const foam =
            Math.max(0, 1 - Math.abs(coverage - 0.56 - 0.061 * crest) * 10) * (0.62 + 0.38 * crest);
          const light =
            9 * ripple + 32 * lightLine * lightLine - 35 * slope + Math.max(0, wave - 1.6) * 73;
          data[k] = 77 - 66 * deep + light + foam * 177;
          data[k + 1] = 230 - 99 * deep + light + foam * 108;
          data[k + 2] = 208 + 12 * deep + light * 0.64 + foam * 70;
          data[k + 3] = 190 + deep * 63 + foam * 54;
        }
    }
    l.putImageData(pixels, 0, 0);
    c.save();
    c.shadowColor = "#9b4f16a8";
    c.shadowBlur = 8;
    c.shadowOffsetY = 6;
    c.drawImage(layer, -0.1, -0.1, 100, 100);
    c.restore();
    // Stable gravel positions with a small refractive offset.
    for (let i = 101; i < 9899; i += 3) {
      if (wetness[i] < 0.85 || w[i] < 0.025 || w[i] > 0.66) continue;
      const phase = i * 73.53;
      if (Math.sin(phase) < 0.35) continue;
      const x = (i % 100) + 0.24 * Math.sin(t * 1.8 + phase),
        y = Math.floor(i / 100) + 0.19 * Math.cos(t + phase);
      const r = 0.26 + 0.36 * Math.cos(phase) ** 2;
      oval(c, x, y + 0.1, r, r * 0.79, "#08466b52");
      oval(c, x - 0.08, y - 0.09, r * 0.88, r * 0.62, "#d4f8d83d");
    }
    for (let i = 0; i < 10000; i += 11) {
      if (w[i] < 0.06) continue;
      const pulse = Math.sin(i * 1.37 + t * 2.7);
      if (pulse < 0.87) continue;
      const x = i % 100,
        y = Math.floor(i / 100),
        r = (pulse - 0.87) * 10;
      oval(c, x, y, r, 0.13, "#fffef2db");
      if (i % 3 === 0) oval(c, x, y, 0.13, r * 0.9, "#fffef2db");
    }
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
      c.lineWidth = wet ? 0.17 : 0.12;
      c.beginPath();
      if (p < 0.31) {
        const a = x + (0.31 - p) * 3,
          b = y - (0.31 - p) * 27;
        c.moveTo(a, b);
        c.lineTo(a + 0.23, b - 2);
      } else c.arc(x, y, (p - 0.31) * (wet ? 3.7 : 1.75), 0, Math.PI * 2);
      c.strokeStyle = "rgba(236,251,255," + (wet ? 1 : 0.64) * (1 - p) + ")";
      c.stroke();
    }
  };
}
