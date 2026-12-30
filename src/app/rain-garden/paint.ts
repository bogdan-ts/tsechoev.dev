import { shoreField, surface } from "../../lib/rain-shore";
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
// Canvas equivalent of Paperboat's warped value noise and linear palette.
const lattice = Float32Array.from({ length: 4096 }, (_, i) => {
  const h = Math.sin((i % 64) * 127.1 + Math.floor(i / 64) * 311.7) * 43758.5453;
  return h - Math.floor(h);
});
function smooth(v: number) {
  return v * v * (3 - 2 * v);
}
function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(x - i),
    v = smooth(y - j);
  const a = i & 63,
    b = (i + 1) & 63,
    c = (j & 63) * 64,
    d = ((j + 1) & 63) * 64;
  return (
    (lattice[c + a] * (1 - u) + lattice[c + b] * u) * (1 - v) +
    (lattice[d + a] * (1 - u) + lattice[d + b] * u) * v
  );
}
const srgb = Uint8ClampedArray.from(
  { length: 1025 },
  (_, i) => 255 * (1.055 * (i / 1024) ** (1 / 2.4) - 0.055),
);
function channel(v: number) {
  return srgb[Math.min(1024, Math.max(0, Math.round(v * 1024)))];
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
  // Low-frequency variation breaks up level shorelines without moving the simulation.
  const contour = Float32Array.from(
    { length: 10000 },
    (_, i) => 0.65 * (noise((i % 100) * 0.105, Math.floor(i / 100) * 0.105) - 0.5),
  );
  const cut = new Float32Array(10000),
    raw = new Float32Array(10000),
    scratch = new Float32Array(10000),
    mask = new Float32Array(10000),
    wetness = new Float32Array(10000);
  c.setTransform(9, 0, 0, 9, 0, 0);
  return (g: Garden, t: number) => {
    c.clearRect(0, 0, 100, 100);
    data.fill(0);
    const w = g.water;
    for (let i = 0; i < 10000; i++)
      raw[i] = Math.max(0, 1.8 + floor(Math.floor(i / 100)) - g.bed[i]) / 1.8;
    // A soft coverage field keeps the shore continuous without diffusing the simulation.
    for (let i = 0; i < 10000; i++) mask[i] = Math.min(1, w[i] * 45);
    shoreField(mask, wetness, scratch);
    shoreField(raw, cut, scratch);
    for (let i = 0; i < 10000; i++) {
      const v = wetness[i];
      wetness[i] += contour[i] * v * (1 - v) * 3;
    }
    for (let i = 202; i < 9797; i++) {
      const x = i % 100,
        y = Math.floor(i / 100);
      const a = cut[i],
        b = cut[i + 1],
        d = cut[i + 100],
        e = cut[i + 101];
      if (
        a + b + d + e < 0.025 &&
        wetness[i] + wetness[i + 1] + wetness[i + 100] + wetness[i + 101] < 0.02
      )
        continue;
      for (let j = 0; j < scale; j++)
        for (let h = 0; h < scale; h++) {
          const k = 4 * ((scale * y + j) * size + scale * x + h);
          const u = h / scale,
            v = j / scale;
          const depth =
            (w[i] * (1 - u) + w[i + 1] * u) * (1 - v) + (w[i + 100] * (1 - u) + w[i + 101] * u) * v;
          const coverage = Math.max(0, Math.min(1, surface(wetness, i, u, v)));
          const alpha = smooth(Math.max(0, Math.min(1, (coverage - 0.395) / 0.082)));
          if (alpha < 1) {
            const height = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
            const dx = (b - a) * (1 - v) + (e - d) * v,
              dy = (d - a) * (1 - u) + (e - b) * u;
            const bevel = Math.exp(-((coverage - 0.28) ** 2) * 31);
            const shade = Math.min(1, Math.max(0, 0.5 + dx * 0.84 + dy * 1.35));
            const lip = Math.max(0, 1 - Math.abs(coverage - 0.14) * 8) * (1 - shade);
            data[k] = 219 - 55 * shade + lip * 72;
            data[k + 1] = 146 - 53 * shade + lip * 99;
            data[k + 2] = 72 - 32 * shade + lip * 89;
            data[k + 3] = Math.min(225, height * 95 + bevel * 120 + lip * 44);
            if (!alpha) continue;
          }
          const X = (x + u) * 0.45,
            Y = (y + v) * 0.42 - t * 0.26;
          const qx = X + 0.9 * (noise(X * 0.7 + t * 0.04, Y * 0.7) - 0.5);
          const qy = Y + 0.9 * (noise(X * 0.7 + 8.7, Y * 0.7 + 2.1) - 0.5);
          const grain = noise(qx * 1.6, qy * 1.6) * 0.6 + noise(qx * 3.8, qy * 3.8) * 0.4;
          const edge = Math.max((1 - coverage) / 0.61, 1 - Math.min(1, depth * 3.2));
          const mix = 0.18 + 0.63 * edge * edge + 0.19 * grain;
          const net = Math.abs(
            Math.sin(qx * 4.3 + Math.sin(qy * 3.1)) + Math.sin(qy * 4.5 + Math.sin(qx * 2.7)),
          );
          const sun =
            (1 - smooth(Math.min(1, Math.max(0, (net - 0.02) / 0.15)))) * (0.2 + 0.55 * grain);
          const glint =
            Math.max(0, Math.sin(qx * 2.8 + qy * 2.1 + t * 0.18) * 0.5 + 0.5) ** 26 *
            Math.max(0, grain - 0.55);
          const shore = Math.exp(-((coverage - 0.49) ** 2) * 145) * (0.11 + 0.27 * grain);
          const light = glint + shore;
          const sand = ((1 - alpha) * data[k + 3]) / 255;
          const opacity = alpha + sand;
          const blend = alpha / opacity;
          data[k] =
            (1 - blend) * data[k] +
            blend * channel(0.025 + 0.095 * mix + 0.11 * sun + 0.72 * light);
          data[k + 1] =
            (1 - blend) * data[k + 1] +
            blend * channel(0.19 + 0.24 * mix + 0.23 * sun + 0.68 * light);
          data[k + 2] =
            (1 - blend) * data[k + 2] +
            blend * channel(0.3 + 0.13 * mix + 0.23 * sun + 0.55 * light);
          data[k + 3] = opacity * 255;
        }
    }
    l.putImageData(pixels, 0, 0);
    c.drawImage(layer, -0.5 / scale, -0.5 / scale, 100, 100);
    c.save();
    c.lineCap = "round";
    for (let i = 101; i < 9899; i += 5) {
      if (wetness[i] < 0.91) continue;
      const { x, y } = g.drift(i);
      const phase = (i * 0.618 + t * 0.92) % 1;
      const dx = (i % 100) + x * (phase - 0.5) * 3,
        dy = Math.floor(i / 100) + y * (phase - 0.5) * 3;
      if (wetness[Math.round(dy) * 100 + Math.round(dx)] < 0.8) continue;
      c.strokeStyle = "rgba(213,249,241," + 0.54 * Math.sin(phase * Math.PI) ** 2 + ")";
      c.lineWidth = 0.14;
      c.beginPath();
      c.moveTo(dx - x * 0.61, dy - y * 0.61);
      c.lineTo(dx + x * 0.61, dy + y * 0.61);
      c.stroke();
    }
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
