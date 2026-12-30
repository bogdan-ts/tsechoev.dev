import { groundCover, plot } from "../../lib/rain-land";
import { turnLeaf } from "../../lib/rain-leaf";
import { shoreField, surface } from "../../lib/rain-shore";
import { type Garden, floor } from "../../lib/rain-garden";
type Brush = CanvasRenderingContext2D;
function brush(el: HTMLCanvasElement) {
  const context = el.getContext("2d");
  if (!context) throw Error("Canvas unavailable");
  return context;
}
function sprite(c: Brush, sheet: HTMLImageElement, n: number, width: number, height: number) {
  const tile = sheet.naturalWidth / 2;
  c.drawImage(
    sheet,
    (n % 2) * tile,
    Math.floor(n / 2) * tile,
    tile,
    tile,
    -width / 2,
    -height / 2,
    width,
    height,
  );
}

function objects(canvas: HTMLCanvasElement, c: Brush) {
  const sheet = new Image();
  sheet.src = "/rain-garden/river-objects.webp";
  let angle = 0.6,
    last = 0;
  return (g: Garden, t: number) => {
    if (!sheet.complete || !sheet.naturalWidth) return;
    const ratio = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const stretch = Math.sqrt(ratio);
    g.stones.forEach(({ x, y }, n) => {
      c.save();
      c.translate(x, y - 0.35);
      const foot = (n === 2 ? 3.9 : 4.45) * stretch;
      const contact = c.createRadialGradient(0, 0, 0, 0, 0, 5.6);
      contact.addColorStop(0, "#5e2c0cca");
      contact.addColorStop(0.64, "#803d1485");
      contact.addColorStop(1, "#863c1000");
      c.save();
      c.translate(0.1, foot);
      c.scale(1, 0.34);
      c.fillStyle = contact;
      c.fillRect(-6, -6, 12, 12);
      c.restore();
      c.shadowColor = "#73380885";
      c.shadowBlur = 8;
      c.shadowOffsetX = 3;
      c.shadowOffsetY = 4;
      sprite(c, sheet, n, 12.4, 12.4 * stretch);
      c.restore();
    });
    if (g.leaf) {
      const { x, y } = g.leaf;
      const drift = g.drift(Math.round(y) * 100 + Math.round(x));
      angle = turnLeaf(angle, drift.x * ratio, drift.y, Math.min(0.1, t - last));
      c.save();
      c.translate(x, y + 0.09 * Math.sin(t * 3));
      c.scale(1 / stretch, stretch);
      c.rotate(angle);
      const speed = Math.hypot(drift.x, drift.y);
      if (speed > 0.08) {
        c.lineWidth = 0.14;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(0.9, side * 0.8);
          c.quadraticCurveTo(-0.5, side * 1.95, -2.6, side * (1.55 + 0.18 * Math.sin(t * 5)));
          c.strokeStyle = "rgba(226,255,248," + 0.62 * speed + ")";
          c.stroke();
        }
      }
      c.rotate(0.72 + 0.12 * Math.sin(t * 1.9));
      c.shadowColor = "#082f419c";
      c.shadowBlur = 5;
      c.shadowOffsetY = 2;
      sprite(c, sheet, 3, 5.45, 5.45);
      c.restore();
    }
    last = t;
  };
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
export function painter(canvas: HTMLCanvasElement, includeObjects = true) {
  const c = brush(canvas),
    layer = document.createElement("canvas");
  const drawObjects = includeObjects ? objects(canvas, c) : null;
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
  const zoom = includeObjects ? canvas.width / (plot(1) - plot(0)) : 9;
  const origin = includeObjects ? -plot(0) * zoom : 0;
  c.setTransform(zoom, 0, 0, zoom, origin, origin);
  const ground = includeObjects ? document.createElement("canvas") : null;
  if (ground) ground.width = ground.height = 100;
  let previous: Garden | undefined,
    revision = -1;
  return (g: Garden, t: number) => {
    c.clearRect(0, 0, 100, 100);
    if (ground) {
      if (previous !== g || revision !== g.revision) {
        const cover = shoreField(groundCover(g)),
          ctx = brush(ground);
        for (let i = 0; i < 10000; i++) {
          const v = cover[i],
            y = Math.floor(i / 100);
          const light = Math.min(1, Math.max(0, (g.bed[i] - floor(y)) / 4));
          ctx.fillStyle =
            "rgb(" +
            (192 + 51 * light - 111 * v) +
            "," +
            (138 + 57 * light - 13 * v) +
            "," +
            (80 + 44 * light - 68 * v) +
            ")";
          ctx.fillRect(i % 100, y, 1, 1);
        }
        previous = g;
        revision = g.revision;
      }
      c.drawImage(ground, -0.5, -0.5, 100, 100);
    }
    data.fill(0);
    const w = g.water;
    for (let i = 0; i < 10000; i++)
      raw[i] = Math.max(0, g.ground[i] - g.bed[i]) / (g.ground[i] - floor(Math.floor(i / 100)));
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
    drawObjects?.(g, t);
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
