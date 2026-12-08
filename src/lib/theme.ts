export type Theme = "dark" | "light";
let fallbackTheme: Theme | null = null;
export const THEME_EVENT = "portfolio-theme";
export function readTheme(): Theme {
  if (fallbackTheme) return fallbackTheme;
  try {
    const saved = localStorage.getItem("portfolio-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch {}
  return typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}
export function setTheme(theme: Theme) {
  fallbackTheme = theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  try {
    localStorage.setItem("portfolio-theme", theme);
    fallbackTheme = null;
  } catch {}
  window.dispatchEvent(new Event(THEME_EVENT));
}
export function subscribeTheme(listener: () => void) {
  window.addEventListener(THEME_EVENT, listener);
  window.addEventListener("storage", listener);
  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: light)")
      : null;
  media?.addEventListener("change", listener);
  return () => {
    window.removeEventListener(THEME_EVENT, listener);
    window.removeEventListener("storage", listener);
    media?.removeEventListener("change", listener);
  };
}
