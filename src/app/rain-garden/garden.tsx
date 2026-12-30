"use client";
import { useEffect, useRef, useState } from "react";
import { Garden, inside } from "../../lib/rain-garden";
import { plot } from "../../lib/rain-land";
import { createScene } from "./scene";
function randomSeed() {
  return Math.floor(Math.random() * 4294967296);
}
function start(seed: number) {
  const g = new Garden(seed);
  g.launch(g.spring.x, g.spring.y);
  return g;
}
import styles from "./garden.module.css";

function ambience() {
  const ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  filter.frequency.value = 2200;
  gain.gain.value = 0.075;
  noise.connect(filter).connect(gain).connect(ctx.destination);
  noise.start();
  const stream = ctx.createBiquadFilter();
  stream.type = "bandpass";
  stream.Q.value = 4;
  noise.connect(stream).connect(gain);
  return { ctx, stream };
}

export function GardenScene() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<Garden | null>(null);
  const audio = useRef<ReturnType<typeof ambience> | null>(null);
  const [sound, setSound] = useState(false);
  const [edited, setEdited] = useState(false);
  useEffect(() => {
    if (!canvas.current) return;
    const el = canvas.current;
    const scene = createScene(el);
    const input = new URLSearchParams(location.search).get("seed");
    model.current = start(
      input !== null && /^\d+$/.test(input) ? Number(input) >>> 0 : randomSeed(),
    );
    let last = 0,
      id = 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Leave room for pointer and layout work when rendering is slower than the display.
    let priorTick = 0,
      frameCost = 16;
    function frame(time: number) {
      id = requestAnimationFrame(frame);
      if (priorTick) frameCost = 0.75 * frameCost + 0.25 * Math.min(300, time - priorTick);
      priorTick = time;
      if (time - last < Math.max(32, Math.min(240, frameCost * 2.7))) return;
      const steps = Math.min(9, Math.max(1, Math.round((time - last) * 0.09)));
      last = time;
      const g = model.current;
      if (!g) return;
      for (let n = 0; n < steps; n++) g.step();
      if (audio.current) {
        const { ctx, stream } = audio.current;
        stream.frequency.setTargetAtTime(
          420 + Math.min(900, g.current * 22) + Math.random() * 180,
          ctx.currentTime,
          0.12,
        );
      }
      scene.draw(g, still ? 0 : time / 1000);
      if (el.dataset.seed !== String(g.seed)) el.dataset.seed = String(g.seed);
    }
    id = requestAnimationFrame(frame);
    let drag: { id: number; x: number; y: number; stone: number; started: boolean } | null = null;
    function point(e: PointerEvent) {
      const r = el.getBoundingClientRect();
      return {
        x: plot((e.clientX - r.left) / r.width),
        y: plot((e.clientY - r.top) / r.height),
      };
    }
    function down(e: PointerEvent) {
      if (drag || e.button !== 0) return;
      const { x, y } = point(e);
      if (!inside(x, y)) return;
      el.setPointerCapture(e.pointerId);
      if (!model.current) return;
      const stone = model.current.stones.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 6);
      drag = { id: e.pointerId, x, y, stone, started: false };
    }
    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      const g = model.current;
      if (!g) return;
      const { x, y } = point(e);
      const dx = x - drag.x,
        dy = y - drag.y,
        n = Math.ceil(Math.hypot(dx, dy));
      if (!drag.started) {
        if (n < 2) return;
        g.save();
        setEdited(true);
        drag.started = true;
      }
      if (drag.stone >= 0) g.move(drag.stone, x, y);
      else
        for (let j = 0; j <= n; j++)
          g.dig(drag.x + (dx * j) / (n || 1), drag.y + (dy * j) / (n || 1));
      drag.x = x;
      drag.y = y;
    }
    function end(e: PointerEvent) {
      if (drag?.id !== e.pointerId) return;
      if (!drag.started && e.type === "pointerup") model.current?.launch(drag.x, drag.y);
      drag = null;
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    return () => {
      cancelAnimationFrame(id);
      scene.dispose();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
      void audio.current?.ctx.close();
      audio.current = null;
    };
  }, []);
  function toggle() {
    if (audio.current) {
      void audio.current.ctx.close();
      audio.current = null;
    } else audio.current = ambience();
    setSound(!!audio.current);
  }
  return (
    <main className={styles.scene}>
      <h1>Rain Garden</h1>
      <canvas
        ref={canvas}
        width="900"
        height="900"
        aria-label="Rain garden with a winding stream"
        aria-describedby="hint"
      />
      <p id="hint">Drag to dig. Move stones. Tap water for a leaf.</p>
      <div>
        <button onClick={toggle} aria-pressed={sound}>
          Sound {sound ? "on" : "off"}
        </button>
        <button
          onClick={() => {
            const g = model.current;
            if (g) g.launch(g.spring.x, g.spring.y);
          }}
        >
          Float leaf
        </button>
        <button
          disabled={!edited}
          onClick={() => {
            model.current?.undo();
            setEdited(!!model.current?.history.length);
          }}
        >
          Undo
        </button>
        <button
          disabled={!edited}
          onClick={() => {
            model.current = start(model.current?.seed ?? randomSeed());
            setEdited(false);
          }}
        >
          Reset
        </button>
        <button
          onClick={() => {
            model.current = start(randomSeed());
            setEdited(false);
          }}
        >
          New map
        </button>
      </div>
    </main>
  );
}
