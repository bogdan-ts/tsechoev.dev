"use client";
import { useId, useRef } from "react";
import { usePaperboat } from "../../hooks/use-paperboat";
import { CameraHelp, BackgroundAudio, GameControls, PaperboatHeading, RaceControls } from "./hud";
import styles from "./paperboat.module.css";

export function PaperboatExperience() {
  const host = useRef<HTMLDivElement>(null);
  const game = usePaperboat(host);
  const instructionsId = useId();
  const active = game.phase === "running" || game.phase === "paused";
  return (
    <main className={styles.world} aria-label="Paperboat experience">
      <div
        className={styles.canvas}
        ref={host}
        data-instructions-id={instructionsId}
        aria-busy={game.phase === "loading"}
      />
      <p className="sr-only" id={instructionsId}>
        Drag to rotate the view, or focus the river and use the Left and Right arrow keys. Press
        Space to launch, pause or resume. Use Add boat to launch up to three boats, and the boat
        buttons to choose which boat to follow. Music has its own controls.
      </p>
      <PaperboatHeading phase={game.phase} />
      <RaceControls
        race={game.race}
        active={active}
        onFollow={game.followBoat}
        onRemove={game.removeLastBoat}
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
      <noscript>
        <p className={styles.failure}>
          Enable JavaScript to launch the boat. No account or download is needed.
        </p>
      </noscript>
    </main>
  );
}
