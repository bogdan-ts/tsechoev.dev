import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useTerminalScroll } from "../src/hooks/use-terminal-scroll";
import type { TerminalEntry } from "../src/lib/terminal-state";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("follows the prompt, respects scrollback and follows again after submitting a command", () => {
  let notify: ResizeObserverCallback = () => {};
  let contentHeight = 300;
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
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => contentHeight);
  function Harness({ entries }: { entries: TerminalEntry[] }) {
    const { screenRef, latestEntryRef } = useTerminalScroll(entries);
    return (
      <div>
        <div data-testid="screen" ref={screenRef}>
          {entries.length > 0 && <div ref={latestEntryRef}>Output</div>}
          <form className="prompt" />
        </div>
      </div>
    );
  }
  const view = render(<Harness entries={[]} />);
  const screen = view.getByTestId("screen");
  expect(screen.scrollTop).toBe(300);
  const entry: TerminalEntry = { id: 1, input: "experience", result: null };
  contentHeight = 1300;
  view.rerender(<Harness entries={[entry]} />);
  expect(screen.scrollTop).toBe(1300);
  contentHeight = 1500;
  notify([], {} as ResizeObserver);
  expect(screen.scrollTop).toBe(1500);
  fireEvent.wheel(screen);
  screen.scrollTop = 75;
  contentHeight = 1800;
  notify([], {} as ResizeObserver);
  expect(screen.scrollTop).toBe(75);
  view.rerender(<Harness entries={[entry, { ...entry, id: 2, input: "pwd" }]} />);
  expect(screen.scrollTop).toBe(1800);
  contentHeight = 100;
  view.rerender(<Harness entries={[]} />);
  expect(screen.scrollTop).toBe(100);
  expect(disconnect).toHaveBeenCalled();
});
