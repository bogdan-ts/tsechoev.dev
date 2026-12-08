import { StrictMode, createRef } from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { PaperboatScene } from "../src/lib/paperboat/scene";
import { usePaperboat } from "../src/hooks/use-paperboat";

type SceneArgs = ConstructorParameters<typeof PaperboatScene>;
const { scenes } = vi.hoisted(() => ({
  scenes: [] as Array<{
    args: SceneArgs;
    dispose: ReturnType<typeof vi.fn>;
    setSound: ReturnType<typeof vi.fn>;
    launch: ReturnType<typeof vi.fn>;
  }>,
}));
vi.mock("../src/lib/paperboat/scene", () => ({
  PaperboatScene: class {
    dispose = vi.fn();
    setSound = vi.fn(async () => {});
    setVolume = vi.fn();
    launch = vi.fn();
    togglePause = vi.fn();
    newStream = vi.fn();
    addBoat = vi.fn();
    followBoat = vi.fn();
    args: SceneArgs;
    constructor(...args: SceneArgs) {
      this.args = args;
      scenes.push(this);
    }
  },
}));
beforeEach(() => {
  scenes.length = 0;
});
afterEach(cleanup);
function host() {
  const ref = createRef<HTMLDivElement>();
  ref.current = document.createElement("div");
  return ref;
}

it("owns exactly one live scene through StrictMode and disposes it on unmount", async () => {
  const ref = host();
  const view = renderHook(() => usePaperboat(ref), { wrapper: StrictMode });
  await waitFor(() => expect(view.result.current.phase).toBe("ready"));
  expect(scenes).toHaveLength(1);
  const launch = view.result.current.launch;
  view.unmount();
  expect(scenes[0].dispose).toHaveBeenCalledOnce();
  launch();
  expect(scenes[0].launch).not.toHaveBeenCalled();
});

it("ignores callbacks belonging to an obsolete scene after retry", async () => {
  const ref = host();
  const view = renderHook(() => usePaperboat(ref));
  await waitFor(() => expect(view.result.current.phase).toBe("ready"));
  const old = scenes[0];
  act(() => {
    old.args[2]("context lost");
  });
  expect(view.result.current.phase).toBe("error");
  act(() => view.result.current.reload());
  await waitFor(() => expect(scenes).toHaveLength(2));
  await waitFor(() => expect(view.result.current.phase).toBe("ready"));
  act(() => {
    old.args[1]("paused");
    old.args[2]("stale error");
    old.args[6]?.("stale track");
  });
  expect(view.result.current.phase).toBe("ready");
  expect(view.result.current.error).toBe("");
  expect(view.result.current.track).toBe("");
  expect(old.dispose).toHaveBeenCalledOnce();
});

it("handles rapid audio toggles without stale closures or rejected requests corrupting state", async () => {
  const ref = host();
  const view = renderHook(() => usePaperboat(ref));
  await waitFor(() => expect(view.result.current.phase).toBe("ready"));
  let reject!: (error: Error) => void;
  scenes[0].setSound.mockImplementationOnce(
    () =>
      new Promise<void>((_, fail) => {
        reject = fail;
      }),
  );
  await act(async () => {
    const first = view.result.current.toggleSound();
    const second = view.result.current.toggleSound();
    reject(new Error("aborted"));
    await Promise.all([first, second]);
  });
  expect(scenes[0].setSound.mock.calls.map(([value]) => value)).toEqual([true, false]);
  expect(view.result.current.sound).toBe(false);
  expect(view.result.current.error).toBe("");
});
