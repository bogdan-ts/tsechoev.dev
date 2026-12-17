import { useLayoutEffect, useRef } from "react";
import type { TerminalEntry } from "../lib/terminal-state";

export function useTerminalScroll(entries: readonly TerminalEntry[]) {
  const screenRef = useRef<HTMLDivElement>(null);
  const latestEntryRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const latest = latestEntryRef.current;
    const alignOutput = () => {
      screen.scrollTop = screen.scrollHeight;
    };
    alignOutput();
    if (typeof ResizeObserver !== "function") return;
    let followLoading = true;
    const stopFollowing = () => {
      followLoading = false;
    };
    const interactions = ["wheel", "touchstart", "pointerdown", "keydown", "click"] as const;
    const interactionTarget = screen.parentElement ?? screen;
    interactions.forEach((event) =>
      interactionTarget.addEventListener(event, stopFollowing, { passive: true }),
    );
    const observer = new ResizeObserver(() => {
      if (followLoading) alignOutput();
    });
    observer.observe(screen);
    if (latest) observer.observe(latest);
    return () => {
      observer.disconnect();
      interactions.forEach((event) => interactionTarget.removeEventListener(event, stopFollowing));
    };
  }, [entries]);

  return { screenRef, latestEntryRef };
}
