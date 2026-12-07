"use client";
import { useEffect, useRef, useState } from "react";
import type { PaperboatScene, Phase } from "../../lib/paperboat/scene";
import styles from "./paperboat.module.css";

type ViewPhase = Phase | "loading" | "error";
export function PaperboatExperience() {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<PaperboatScene | null>(null);
  const [phase, setPhase] = useState<ViewPhase>("loading");
  const [error, setError] = useState("");
  const [sound, setSound] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const element = host.current;
    if (!element) return;
    import("../../lib/paperboat/scene")
      .then(({ PaperboatScene }) => {
        if (cancelled) return;
        const query = Number(new URLSearchParams(location.search).get("seed"));
        const seed =
          new URLSearchParams(location.search).has("seed") && Number.isFinite(query)
            ? query >>> 0
            : crypto.getRandomValues(new Uint32Array(1))[0];
        engine.current = new PaperboatScene(
          element,
          setPhase,
          (message) => {
            setError(message);
            setPhase("error");
          },
          seed,
        );
        setPhase("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setError("This stream needs WebGL. Try another browser or enable hardware acceleration.");
        setPhase("error");
      });
    return () => {
      cancelled = true;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [retry]);

  async function toggleSound() {
    try {
      await engine.current?.setSound(!sound);
      setSound(!sound);
      setError("");
    } catch {
      setError("Sound could not start. Try the sound button again.");
    }
  }
  const active = phase === "running" || phase === "paused";
  return (
    <main className={styles.world} aria-label="Paperboat experience">
      <div className={styles.canvas} ref={host} />
      <div className={styles.heading}>
        <h1>Paperboat</h1>
        <p>
          {phase === "ready"
            ? "A small boat. An endless stream."
            : phase === "paused"
              ? "A moment of stillness."
              : phase === "loading"
                ? "Finding a little river…"
                : "Follow the current."}
        </p>
      </div>
      {phase === "error" && (
        <div className={styles.failure} role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setPhase("loading");
              setSound(false);
              setRetry(retry + 1);
            }}
          >
            Reload stream
          </button>
        </div>
      )}
      <div className={styles.controls}>
        <div className={styles.leftControls}>
          <button
            type="button"
            disabled={phase === "loading" || phase === "error"}
            aria-pressed={sound}
            onClick={() => void toggleSound()}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="m11 5-6 4H2v6h3l6 4z" />
              {sound ? (
                <>
                  <path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />
                </>
              ) : (
                <path d="m16 9 5 6m0-6-5 6" />
              )}
            </svg>
            {sound ? "Sound on" : "Sound off"}
          </button>
          {active && (
            <button type="button" onClick={() => engine.current?.togglePause()}>
              {phase === "paused" ? "Resume" : "Pause"}
            </button>
          )}
        </div>
        {phase === "ready" && (
          <button type="button" className={styles.launch} onClick={() => engine.current?.launch()}>
            Launch boat <span aria-hidden="true">↗</span>
          </button>
        )}
        {active && <span className={styles.hint}>Drag gently to look around</span>}
        <button
          type="button"
          disabled={phase === "loading" || phase === "error"}
          onClick={() => engine.current?.newStream()}
        >
          New stream
        </button>
      </div>
      {phase !== "error" && error && (
        <p className={styles.notice} role="alert">
          {error}
        </p>
      )}
      <noscript>
        <p className={styles.failure}>
          Enable JavaScript to launch the boat. No account or download is needed.
        </p>
      </noscript>
    </main>
  );
}
