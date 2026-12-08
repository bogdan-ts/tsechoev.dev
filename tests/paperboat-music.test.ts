import { expect, it, vi } from "vitest";
import { PaperboatMusic, MUSIC_TRACKS, type MusicElement } from "../src/lib/paperboat/music";
class Player implements MusicElement {
  src = "";
  volume = 1;
  preload: HTMLAudioElement["preload"] = "";
  listeners = new Map<string, () => void>();
  play = vi.fn(() => Promise.resolve());
  pause = vi.fn();
  load = vi.fn();
  removeAttribute() {
    this.src = "";
  }
  addEventListener(type: string, listener: () => void) {
    this.listeners.set(type, listener);
  }
  removeEventListener(type: string) {
    this.listeners.delete(type);
  }
}
it("does not create media before opt-in and pauses on disable and releases on disposal", async () => {
  const player = new Player(),
    create = vi.fn(() => player),
    music = new PaperboatMusic(vi.fn(), vi.fn(), create);
  expect(create).not.toHaveBeenCalled();
  await music.enable(true);
  expect(player.src).toMatch(/^https:\/\/lofi\.radio\/songs\/.+\.mp3$/);
  expect(player.volume).toBe(0.24);
  expect(player.play).toHaveBeenCalledOnce();
  await music.enable(false);
  expect(player.src).not.toBe("");
  expect(player.pause).toHaveBeenCalled();
  music.dispose();
  expect(player.src).toBe("");
  expect(player.listeners.size).toBe(0);
});
it("shuffles all tracks and resumes the same track after pausing", async () => {
  const player = new Player(),
    music = new PaperboatMusic(
      vi.fn(),
      vi.fn(),
      () => player,
      () => 0.4,
    );
  await music.enable(true);
  const sources = new Set([player.src]);
  for (let i = 1; i < MUSIC_TRACKS.length; i++) {
    player.listeners.get("ended")?.();
    sources.add(player.src);
  }
  expect(sources.size).toBe(MUSIC_TRACKS.length);
  await music.enable(false);
  const pausedSource = player.src;
  const count = player.play.mock.calls.length;
  player.listeners.get("ended")?.();
  expect(player.play).toHaveBeenCalledTimes(count);
  await music.enable(true);
  expect(player.src).toBe(pausedSource);
  expect(player.play).toHaveBeenCalledTimes(count + 1);
  music.dispose();
});
it("ignores a late play rejection after switching sound off", async () => {
  const player = new Player(),
    error = vi.fn();
  let reject: (reason: Error) => void = () => {};
  player.play.mockImplementation(
    () =>
      new Promise<void>((_, r) => {
        reject = r;
      }),
  );
  const music = new PaperboatMusic(error, vi.fn(), () => player);
  const pending = music.enable(true);
  await music.enable(false);
  reject(new Error("aborted"));
  await pending;
  expect(error).not.toHaveBeenCalled();
  music.dispose();
});
it("reports a recoverable media failure and stops playback", async () => {
  const player = new Player(),
    error = vi.fn(),
    music = new PaperboatMusic(error, vi.fn(), () => player);
  await music.enable(true);
  player.listeners.get("error")?.();
  expect(error).toHaveBeenCalledOnce();
  expect(player.src).toBe("");
  music.dispose();
});

it("applies master volume before and during playback", async () => {
  const player = new Player(),
    music = new PaperboatMusic(vi.fn(), vi.fn(), () => player);
  music.setVolume(0.5);
  await music.enable(true);
  expect(player.volume).toBe(0.2);
  music.setVolume(0);
  expect(player.volume).toBe(0);
  music.dispose();
});
