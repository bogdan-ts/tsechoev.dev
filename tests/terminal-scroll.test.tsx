import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useTerminalScroll } from "../src/hooks/use-terminal-scroll";
import type { TerminalEntry } from "../src/lib/terminal-state";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("aligns long output, stops following after user scrolling and resets on the next command", () => {
  let notify: ResizeObserverCallback = () => {};
  let height = 800;
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        notify = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(500);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(1300);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const top = this.className === "entry" ? 416 - (this.parentElement?.scrollTop ?? 0) : 0;
    return {
      top,
      bottom: top + height,
      height: this.className === "entry" ? height : 40,
      left: 0,
      right: 500,
      width: 500,
      x: 0,
      y: top,
      toJSON: () => ({}),
    };
  });
  function Harness({ entries }: { entries: TerminalEntry[] }) {
    const { screenRef, latestEntryRef } = useTerminalScroll(entries);
    return (
      <div>
        <div data-testid="screen" ref={screenRef} style={{ paddingTop: 16 }}>
          {entries.length > 0 && (
            <div className="entry" ref={latestEntryRef}>
              Output
            </div>
          )}
          <form className="prompt" />
        </div>
        <button
          type="button"
          onClick={() => {
            if (screenRef.current) screenRef.current.scrollTop = screenRef.current.scrollHeight;
          }}
        >
          Return
        </button>
      </div>
    );
  }
  const view = render(<Harness entries={[]} />);
  const screen = view.getByTestId("screen");
  expect(screen.scrollTop).toBe(0);
  const entry: TerminalEntry = { id: 1, input: "experience", result: null };
  view.rerender(<Harness entries={[entry]} />);
  expect(screen.scrollTop).toBe(400);
  const back = view.getByRole("button", { name: "Return" });
  fireEvent.pointerDown(back);
  fireEvent.click(back);
  notify([], {} as ResizeObserver);
  expect(screen.scrollTop).toBe(1300);
  view.rerender(<Harness entries={[{ ...entry, id: 2 }]} />);
  expect(screen.scrollTop).toBe(400);
  fireEvent.wheel(screen);
  screen.scrollTop = 75;
  notify([], {} as ResizeObserver);
  expect(screen.scrollTop).toBe(75);
  height = 100;
  view.rerender(<Harness entries={[entry, { ...entry, id: 2, input: "pwd" }]} />);
  expect(screen.scrollTop).toBe(1300);
  view.rerender(<Harness entries={[]} />);
  expect(screen.scrollTop).toBe(0);
  expect(disconnect).toHaveBeenCalled();
});
