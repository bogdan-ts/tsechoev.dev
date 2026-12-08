import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useTerminal } from "../src/hooks/use-terminal";
import { readTheme, setTheme } from "../src/lib/theme";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setTheme("dark");
  localStorage.clear();
});

it("persists case-insensitive theme commands just like the command parser", () => {
  const { result } = renderHook(() => useTerminal());
  act(() => result.current.run("THEME LIGHT"));
  expect(localStorage.getItem("portfolio-theme")).toBe("light");
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(result.current.theme).toBe("light");
});

it("retains the chosen theme when storage is readable but not writable", () => {
  localStorage.setItem("portfolio-theme", "dark");
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  setTheme("light");
  expect(readTheme()).toBe("light");
});

it("uses cross-tab persisted changes again once storage writes recover", () => {
  const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  setTheme("light");
  write.mockRestore();
  setTheme("dark");
  localStorage.setItem("portfolio-theme", "light");
  expect(readTheme()).toBe("light");
});
