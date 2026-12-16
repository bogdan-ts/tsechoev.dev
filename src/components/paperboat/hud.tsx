import { BOAT_PALETTE, MAX_BOATS } from "../../lib/paperboat/config";
import { memo, useId } from "react";
import type { RaceView } from "../../lib/paperboat/scene";
import type { PaperboatPhase } from "../../hooks/use-paperboat";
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

export const PaperboatHeading = memo(function PaperboatHeading({
  phase,
}: {
  phase: PaperboatPhase;
}) {
  return (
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
  );
});
export function RaceControls({
  race,
  active,
  onFollow,
  onRemove,
}: {
  race: RaceView;
  active: boolean;
  onFollow: (id: number | null) => void;
  onRemove: (id: number) => void;
}) {
  const descriptionId = useId();
  return (
    <>
      {active && race.order.length > 1 && (
        <nav className={styles.race} aria-label="Boat race">
          <button
            type="button"
            aria-label="Follow leader"
            title="Follow the leader automatically"
            aria-pressed={race.followed === null}
            onClick={() => onFollow(null)}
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
              <li key={race.ids[id]} className={styles.boatChoice}>
                <button
                  type="button"
                  aria-label={`Follow boat ${race.ids[id] + 1}`}
                  aria-describedby={`${descriptionId}-${id}`}
                  title={`Boat ${race.ids[id] + 1} · ${rank === 0 ? "Leading" : `${race.gaps[id].toFixed(1)} m behind`}`}
                  aria-pressed={race.followed === id}
                  onClick={() => onFollow(id)}
                >
                  <svg className={styles.boatToken} viewBox="0 0 32 28" aria-hidden="true">
                    <path
                      d="M3 16 16 20 29 16 23 25H9Z"
                      fill={BOAT_PALETTE[race.ids[id]].token}
                      stroke="#526657"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M16 3 6 16l10 4 10-4Z"
                      fill={BOAT_PALETTE[race.ids[id]].fold}
                      stroke="#526657"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                    <path d="M16 3v17" fill="none" stroke="#526657" strokeWidth="1" />
                  </svg>
                  <span className="sr-only" id={`${descriptionId}-${id}`}>
                    Position {rank + 1} of {race.order.length}.{" "}
                    {rank === 0
                      ? "Leading."
                      : `${race.gaps[id].toFixed(1)} metres behind the leader.`}
                  </span>
                  <span className={styles.rank} aria-hidden="true">
                    {rank + 1}
                  </span>
                </button>
                {race.followed === id && (
                  <button
                    type="button"
                    className={styles.removeBoat}
                    onClick={(event) => {
                      const next =
                        race.order.length > 2
                          ? event.currentTarget.closest("nav")?.querySelector("button")
                          : document.querySelector<HTMLElement>("main canvas");
                      onRemove(id);
                      next?.focus({ preventScroll: true });
                    }}
                    aria-label={`Remove boat ${race.ids[id] + 1}`}
                    title={`Remove boat ${race.ids[id] + 1}`}
                  >
                    <svg
                      width="14"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
                    </svg>
                  </button>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
    </>
  );
}
export const GameControls = memo(function GameControls({
  phase,
  boatCount,
  onPause,
  onNewStream,
  onLaunch,
  onAddBoat,
}: {
  phase: PaperboatPhase;
  boatCount: number;
  onPause: () => void;
  onNewStream: () => void;
  onLaunch: () => void;
  onAddBoat: () => void;
}) {
  const active = phase === "running" || phase === "paused";
  return (
    <div className={styles.controls}>
      <div className={styles.leftControls}>
        {active && (
          <button type="button" onClick={() => onPause()}>
            <HudIcon kind={phase === "paused" ? "play" : "pause"} />
            {phase === "paused" ? "Resume" : "Pause"}
          </button>
        )}
        <button
          type="button"
          disabled={phase === "loading" || phase === "error"}
          onClick={() => onNewStream()}
        >
          <HudIcon kind="reset" />
          New stream
        </button>
      </div>
      {phase === "ready" && (
        <button
          type="button"
          className={`${styles.launch} ${styles.start}`}
          onClick={() => onLaunch()}
        >
          <HudIcon kind="boat" /> Launch boat
        </button>
      )}
      {active && boatCount < MAX_BOATS && (
        <button type="button" className={styles.launch} onClick={() => onAddBoat()}>
          <span aria-hidden="true">+</span> Add boat
        </button>
      )}
    </div>
  );
});
export const BackgroundAudio = memo(function BackgroundAudio({
  phase,
  track,
  sound,
  volume,
  onToggle,
  onVolume,
}: {
  phase: PaperboatPhase;
  track: string;
  sound: boolean;
  volume: number;
  onToggle: () => Promise<void>;
  onVolume: (value: number) => void;
}) {
  return (
    <details className={styles.audioPlayer} name="paperboat-tools">
      <summary aria-label="Music controls">Music</summary>
      <section className={styles.audioPanel} aria-label="Background audio">
        {track && track !== "Purrple Cat" && <p>{track}</p>}
        <div className={styles.audioControls}>
          <button
            type="button"
            disabled={phase === "loading" || phase === "error"}
            aria-label={sound ? "Pause audio" : "Play audio"}
            onClick={() => void onToggle()}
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
            onChange={(event) => onVolume(Number(event.target.value) / 100)}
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
    </details>
  );
});

export function CameraHelp() {
  return (
    <aside className={styles.cameraHelp} aria-label="Camera help">
      <details name="paperboat-tools">
        <summary aria-label="Help">?</summary>
        <p>
          Drag to rotate. Select a colored boat to follow it; the target follows the leader. Select
          a boat to reveal its trash button and remove it without changing the stream. Focus the
          river and use arrow keys to rotate, or Space to launch and pause. Music plays
          independently.
        </p>
      </details>
    </aside>
  );
}
