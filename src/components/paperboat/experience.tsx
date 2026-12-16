"use client";
import { useId, useRef, useState } from "react";
import { usePaperboat } from "../../hooks/use-paperboat";
import { CameraHelp, BackgroundAudio, GameControls, PaperboatHeading, RaceControls } from "./hud";
import styles from "./paperboat.module.css";

export function PaperboatExperience() {
  const host = useRef<HTMLDivElement>(null);
  const game = usePaperboat(host);
  const [quiet, setQuiet] = useState(false);
  const pointer = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const instructionsId = useId();
  const active = game.phase === "running" || game.phase === "paused";
  const interfaceHidden = quiet && game.phase !== "error";
  return (
    <main
      className={styles.world}
      aria-label="Paperboat experience"
      data-quiet={interfaceHidden}
      onPointerDownCapture={(event) => {
        if (quiet && event.isPrimary && event.button === 0)
          pointer.current = {
            x: event.clientX,
            y: event.clientY,
            id: event.pointerId,
            moved: false,
          };
      }}
      onPointerMoveCapture={(event) => {
        const start = pointer.current;
        if (
          start &&
          start.id === event.pointerId &&
          Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 6
        )
          start.moved = true;
      }}
      onPointerCancelCapture={() => {
        pointer.current = null;
      }}
      onPointerUpCapture={(event) => {
        const start = pointer.current;
        if (start?.id !== event.pointerId) return;
        pointer.current = null;
        if (quiet && start && !start.moved) setQuiet(false);
      }}
      onKeyDownCapture={(event) => {
        if (quiet && event.key === "Escape") {
          event.preventDefault();
          setQuiet(false);
        }
      }}
    >
      <div
        className={styles.canvas}
        ref={host}
        data-instructions-id={instructionsId}
        aria-busy={game.phase === "loading"}
      />
      <p className="sr-only" id={instructionsId}>
        Drag to rotate the view, or focus the river and use the Left and Right arrow keys. Press
        Space to launch, pause or resume. Use Add boat to launch up to three boats, and the boat
        buttons to choose which boat to follow. Music has its own controls. When the interface is
        hidden, tap or click the river, or press Escape to show it again.
      </p>
      <div className={styles.hudLayer} hidden={interfaceHidden}>
        {(active || game.phase === "ready") && (
          <button
            type="button"
            className={styles.visibilityToggle}
            onClick={() => {
              setQuiet(true);
              host.current?.querySelector("canvas")?.focus({ preventScroll: true });
            }}
          >
            Hide interface
          </button>
        )}
        <PaperboatHeading phase={game.phase} />
        <RaceControls
          race={game.race}
          active={active}
          onFollow={game.followBoat}
          onRemove={game.removeBoat}
        />
        {(game.phase === "ready" || active) && <CameraHelp />}
        {game.phase === "error" && (
          <div className={styles.failure} role="alert">
            <p>{game.error}</p>
            <button type="button" onClick={game.reload}>
              Reload stream
            </button>
          </div>
        )}
        <GameControls
          phase={game.phase}
          boatCount={game.race.order.length}
          onPause={game.togglePause}
          onNewStream={game.newStream}
          onLaunch={game.launch}
          onAddBoat={game.addBoat}
        />
        {game.phase !== "error" && game.error && (
          <p className={styles.notice} role="alert">
            {game.error}
          </p>
        )}
        <BackgroundAudio
          phase={game.phase}
          track={game.track}
          sound={game.sound}
          volume={game.volume}
          onToggle={game.toggleSound}
          onVolume={game.setVolume}
        />
      </div>
      <noscript>
        <p className={styles.failure}>
          Enable JavaScript to launch the boat. No account or download is needed.
        </p>
      </noscript>
    </main>
  );
}
