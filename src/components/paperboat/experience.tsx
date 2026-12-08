"use client";
import { useEffect, useRef, useState } from "react";
import type { PaperboatScene, Phase, RaceView } from "../../lib/paperboat/scene";
import styles from "./paperboat.module.css";

function HudIcon({ kind }: { kind: "pause" | "play" | "reset" | "boat" }) {
  const paths = {
    pause: "M8 5v14M16 5v14",
    play: "m8 5 11 7-11 7Z",
    reset: "M4 10a8 8 0 1 1 1 8M4 4v6h6",
    boat: "m3 13 4 7h10l4-7H3Zm9 0V3l6 8M12 5l-6 6",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind]} />
    </svg>
  );
}

type ViewPhase = Phase | "loading" | "error";
export function PaperboatExperience() {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<PaperboatScene | null>(null);
  const [phase, setPhase] = useState<ViewPhase>("loading");
  const [error, setError] = useState("");
  const [sound, setSound] = useState(false);
  const [track, setTrack] = useState("");
  const [volume, setVolume] = useState(0.6);
  const volumeRef = useRef(0.6);
  const soundRequest = useRef(0);
  const [retry, setRetry] = useState(0);
  const [race, setRace] = useState<RaceView>({ order: [0], gaps: [0], followed: null });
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
            soundRequest.current++;
            setSound(false);
            setError(message);
            setPhase("error");
          },
          seed,
          setRace,
          (message) => {
            soundRequest.current++;
            setError(message);
            setSound(false);
          },
          setTrack,
        );
        engine.current.setVolume(volumeRef.current);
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
    const request = ++soundRequest.current,
      next = !sound;
    setSound(next);
    try {
      await engine.current?.setSound(next);
      if (request === soundRequest.current) setError("");
    } catch {
      if (request !== soundRequest.current) return;
      setSound(false);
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
      {active && race.order.length > 1 && (
        <nav className={styles.race} aria-label="Boat race">
          <button
            type="button"
            aria-label="Follow leader"
            title="Follow the leader automatically"
            aria-pressed={race.followed === null}
            onClick={() => engine.current?.followBoat(null)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path
                d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="12" r="4" />
              <path d="M12 6v2m0 8v2M6 12h2m8 0h2" strokeLinecap="round" />
            </svg>
          </button>
          <ol>
            {race.order.map((id, rank) => (
              <li key={id}>
                <button
                  type="button"
                  aria-label={`Follow boat ${id + 1}`}
                  title={`Boat ${id + 1} · ${rank === 0 ? "Leading" : `${race.gaps[id].toFixed(1)} m behind`}`}
                  aria-pressed={race.followed === id}
                  onClick={() => engine.current?.followBoat(id)}
                >
                  <svg className={styles.boatToken} viewBox="0 0 32 28" aria-hidden="true">
                    <path
                      d="M3 16 16 20 29 16 23 25H9Z"
                      fill={["#f0e2bd", "#77bed2", "#de9278"][id]}
                      stroke="#526657"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M16 3 6 16l10 4 10-4Z"
                      fill={["#fffaf0", "#c2e9f1", "#f6d4c2"][id]}
                      stroke="#526657"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                    <path d="M16 3v17" fill="none" stroke="#526657" strokeWidth="1" />
                  </svg>
                  <span className={styles.rank} aria-hidden="true">
                    {rank + 1}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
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
          {active && (
            <button type="button" onClick={() => engine.current?.togglePause()}>
              <HudIcon kind={phase === "paused" ? "play" : "pause"} />
              {phase === "paused" ? "Resume" : "Pause"}
            </button>
          )}
          <button
            type="button"
            disabled={phase === "loading" || phase === "error"}
            onClick={() => engine.current?.newStream()}
          >
            <HudIcon kind="reset" />
            New stream
          </button>
        </div>
        {phase === "ready" && (
          <button type="button" className={styles.launch} onClick={() => engine.current?.launch()}>
            <HudIcon kind="boat" /> Launch boat
          </button>
        )}
        {active && (
          <button
            type="button"
            className={styles.launch}
            disabled={race.order.length >= 3}
            onClick={() => engine.current?.addBoat()}
          >
            <HudIcon kind="boat" />
            {race.order.length >= 3 ? "3 / 3 boats" : "Add boat"}
          </button>
        )}
      </div>
      {phase !== "error" && error && (
        <p className={styles.notice} role="alert">
          {error}
        </p>
      )}
      <section className={styles.audioPlayer} aria-label="Background audio">
        <p>{track || "Purrple Cat"}</p>
        <div className={styles.audioControls}>
          <button
            type="button"
            disabled={phase === "loading" || phase === "error"}
            aria-label={sound ? "Pause audio" : "Play audio"}
            onClick={() => void toggleSound()}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              {sound ? <path d="M6 4h4v16H6zm8 0h4v16h-4z" /> : <path d="m7 4 14 8-14 8z" />}
            </svg>
          </button>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            aria-label="Audio volume"
            value={Math.round(volume * 100)}
            onChange={(event) => {
              const next = Number(event.target.value) / 100;
              volumeRef.current = next;
              setVolume(next);
              engine.current?.setVolume(next);
            }}
          />
        </div>
        <div className={styles.credit}>
          <span>
            Music by{" "}
            <a href="https://purrplecat.com/" target="_blank" rel="noreferrer">
              Purrple Cat
            </a>
          </span>
          <span>
            <a href="https://lofi.radio/" target="_blank" rel="noreferrer">
              lofi.radio
            </a>{" "}
            ·{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>
          </span>
        </div>
      </section>
      <noscript>
        <p className={styles.failure}>
          Enable JavaScript to launch the boat. No account or download is needed.
        </p>
      </noscript>
    </main>
  );
}
