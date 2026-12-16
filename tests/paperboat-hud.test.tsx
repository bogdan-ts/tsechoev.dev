import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  RaceControls,
  GameControls,
  BackgroundAudio,
  CameraHelp,
} from "../src/components/paperboat/hud";
afterEach(cleanup);
it("only the selected boat offers removal and all boats remain selectable", () => {
  const remove = vi.fn();
  render(
    <RaceControls
      active
      race={{ ids: [0, 1, 2], order: [0, 1, 2], gaps: [0, 1, 2], followed: 1 }}
      onFollow={vi.fn()}
      onRemove={remove}
    />,
  );
  expect(screen.getAllByRole("button", { name: /^Follow boat/ })).toHaveLength(3);
  expect(screen.getAllByRole("button", { name: /^Remove boat/ })).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Remove boat 2" }));
  expect(remove).toHaveBeenCalledWith(1);
});
it("hides redundant full-fleet action", () => {
  render(
    <GameControls
      phase="running"
      boatCount={3}
      onPause={vi.fn()}
      onNewStream={vi.fn()}
      onLaunch={vi.fn()}
      onAddBoat={vi.fn()}
    />,
  );
  expect(screen.queryByRole("button", { name: /Add boat|3 \/ 3/ })).toBeNull();
  expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
});
it("keeps music and help closed until requested without removing credits", () => {
  const { container } = render(
    <>
      <BackgroundAudio
        phase="running"
        track=""
        sound={false}
        volume={0.5}
        onToggle={vi.fn()}
        onVolume={vi.fn()}
      />
      <CameraHelp />
    </>,
  );
  expect(container.querySelectorAll("details[open]")).toHaveLength(0);

  fireEvent.click(screen.getByLabelText("Music controls"));
  expect(screen.getByRole("slider", { name: "Audio volume" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Purrple Cat" })).toBeTruthy();
});
