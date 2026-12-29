import { type Garden, inside } from "../../lib/rain-garden";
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
function backdrop() {
  const base = document.createElement("canvas");
  base.width = base.height = 900;
  const c = brush(base);
  c.setTransform(9, 0, 0, 9, 0, 0);
  let seed = 123;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  oval(c, 50, 51, 48, 48, "#0d161a");
  oval(c, 50, 50, 48, 48, shade(c, 50, 50, 48, "#314e55", "#1a323b", "#92b6b0", "#365762"));
  oval(c, 50, 50, 47.5, 47.5, "#29424c");
  oval(c, 50, 50, 46.6, 46.6, shade(c, 50, 50, 47, "#615443", "#483d32", "#201e1c"));
  for (let n = 0; n < 23000; n++) {
    const x = rand() * 100,
      y = rand() * 100;
    if (inside(x, y))
      oval(c, x, y, rand() * 0.45, rand() * 0.3, rand() < 0.5 ? "#e0c39726" : "#120e0a40");
  }
  for (const [a, b, size] of [
    [24, 30, 10],
    [19, 41, 9],
    [27, 72, 8],
    [73, 22, 6],
    [82, 50, 9],
    [76, 68, 6],
    [62, 17, 5],
    [37, 16, 6],
    [31, 81, 4],
  ]) {
    for (let i = 0; i < 42; i++) {
      const x = a + (rand() - 0.5) * size * 2,
        y = b + (rand() - 0.5) * size * 2,
        r = 1 + rand() * size * 0.52;
      if (Math.hypot(x - 50, y - 50) + r > 46) continue;
      oval(c, x, y + 0.6, r, r * 0.95, "#15191288");
      oval(c, x, y, r, r, shade(c, x, y, r, "#96ac58", "#526d36", "#223b25"));
      for (let j = 0; j < 90; j++) {
        const u = rand() * 6.28,
          d = rand() * r;
        oval(
          c,
          x + d * Math.cos(u),
          y + d * Math.sin(u),
          0.12,
          0.1,
          rand() < 0.5 ? "#dae58b60" : "#14291660",
        );
      }
    }
  }
  for (const [x, y] of [
    [22, 35],
    [74, 24],
    [28, 74],
    [79, 57],
    [34, 19],
  ]) {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate(x, y);
      c.rotate(i * 0.79 + rand() * 0.3);
      c.scale(1, 0.55 + rand() * 0.7);
      for (let j = 1; j <= 10; j++) {
        for (const side of [-1, 1]) {
          c.save();
          c.translate(0, -j * 0.95);
          c.rotate(side * 0.92);
          oval(c, 0, -1, 0.49, 1.9 - j * 0.08, side === 1 ? "#86b965" : "#609851");
          c.restore();
        }
      }
      c.fillStyle = "#bad484";
      c.fillRect(-0.07, -10, 0.14, 10);
      c.restore();
    }
  }
  return base;
}
export function painter(canvas: HTMLCanvasElement) {
  const base = backdrop(),
    c = brush(canvas);
  const layer = document.createElement("canvas");
  layer.width = layer.height = 300;
  const l = brush(layer),
    pixels = l.createImageData(300, 300);
  c.setTransform(9, 0, 0, 9, 0, 0);
  return (g: Garden, t: number) => {
    c.clearRect(0, 0, 100, 100);
    c.drawImage(base, 0, 0, 100, 100);
    const data = pixels.data;
    data.fill(0);
    const w = g.water;
    // Interpolate the shoreline independently from the simulation resolution.
    for (let i = 101; i < 9899; i++) {
      const x = i % 100,
        y = Math.floor(i / 100);
      if (!inside(x, y) && !inside(x + 1, y + 1)) continue;
      const a = w[i],
        b = w[i + 1],
        d = w[i + 100],
        e = w[i + 101];
      const dry = Math.max(a, b, d, e) < 0.004;
      if (dry && g.bed[i] >= Math.max(-7, -0.09 * y) + 1) continue;
      for (let j = 0; j < 3; j++)
        for (let h = 0; h < 3; h++) {
          const k = 4 * ((3 * y + j) * 300 + 3 * x + h);
          if (dry) {
            data[k] = 28;
            data[k + 1] = 20;
            data[k + 2] = 13;
            data[k + 3] = 130;
            continue;
          }
          const u = h / 3,
            v = j / 3;
          const depth = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
          const edge = Math.min(1, depth / 0.09);
          const light =
            7 * Math.sin(x * 0.77 + y * 0.32 - t * 1.8) +
            5 * Math.cos(y * 0.68 - t * 2) +
            36 * (1 - edge);
          data[k] = 43 + light;
          data[k + 1] = 127 + light;
          data[k + 2] = 133 + light;
          data[k + 3] = Math.min(236, depth * 5200);
        }
    }
    l.putImageData(pixels, 0, 0);
    c.drawImage(layer, -1 / 6, -1 / 6, 100, 100);
    for (let i = 0; i < 10000; i++) {
      if (w[i] < 0.04) continue;
      const phase = t * 3 + i * 2.39;
      if (Math.cos(phase) < 0.89) continue;
      const x = i % 100,
        y = Math.floor(i / 100);
      c.save();
      c.translate(x, y + 0.62 * Math.sin(phase));
      c.rotate(Math.atan2(w[i + 1] - w[i - 1], 0.5));
      oval(c, 0, 0, 0.074, 0.43, "#c6fff592");
      c.restore();
    }
    for (const { x, y } of g.stones) {
      oval(c, x + 0.6, y + 1, 6, 4.9, "#080f1299");
      oval(c, x, y, 5.6, 4.6, shade(c, x, y, 5.6, "#a9afaa", "#777f7b", "#444f51", "#172228"));
      oval(c, x - 1.6, y - 2.2, 1.1, 0.3, "#edf9e64d");
    }
    if (g.leaf) {
      c.save();
      c.translate(g.leaf.x, g.leaf.y);
      c.rotate(0.65 + 0.2 * Math.sin(t));
      oval(c, 0.2, 0.4, 1.5, 2.7, "#14212377");
      oval(c, 0, 0, 1.4, 2.6, "#ffaf3e");
      c.fillStyle = "#ffe794";
      c.fillRect(-0.08, -2.2, 0.16, 5.4);
      c.restore();
    }
    for (let i = 0; i < 115; i++) {
      const x = (i * 71.37) % 100,
        y = (i * 31.61) % 100,
        f = (t * 1.25 + i * 0.381) % 1;
      if (!inside(x, y)) continue;
      c.beginPath();
      if (f < 0.48) {
        c.moveTo(x + (0.48 - f) * 4, y - (0.48 - f) * 25);
        c.lineTo(x + (0.48 - f) * 4 + 0.3, y - (0.48 - f) * 25 - 1.9);
      } else c.ellipse(x, y, (f - 0.48) * 3, (f - 0.48) * 2.5, 0, 0, Math.PI * 2);
      c.strokeStyle = "rgba(222,248,255," + 0.45 * (1 - f) + ")";
      c.lineWidth = 0.12;
      c.stroke();
    }
  };
}
