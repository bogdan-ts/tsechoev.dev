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
      if (!latest) {
        screen.scrollTop = 0;
        return;
      }
      const padding = parseFloat(getComputedStyle(screen).paddingTop) || 0;
      const top =
        latest.getBoundingClientRect().top -
        screen.getBoundingClientRect().top +
        screen.scrollTop -
        padding;
      const outputFits =
        latest.getBoundingClientRect().height +
          padding * 2 +
          (screen.querySelector(".prompt")?.getBoundingClientRect().height ?? 0) <=
        screen.clientHeight;
      screen.scrollTop = outputFits ? screen.scrollHeight : top;
    };
    alignOutput();
    if (!latest || typeof ResizeObserver !== "function") return;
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
    observer.observe(latest);
    return () => {
      observer.disconnect();
      interactions.forEach((event) => interactionTarget.removeEventListener(event, stopFollowing));
    };
  }, [entries]);

  return { screenRef, latestEntryRef };
}
