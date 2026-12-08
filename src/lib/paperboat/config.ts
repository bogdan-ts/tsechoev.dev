// Shared visual and capacity contract for the simulation, renderer and HUD.
export const BOAT_PALETTE = [
  { hull: "#f5efdd", token: "#f0e2bd", fold: "#fffaf0" },
  { hull: "#a9d8e5", token: "#77bed2", fold: "#c2e9f1" },
  { hull: "#e9b5a3", token: "#de9278", fold: "#f6d4c2" },
] as const;
export const MAX_BOATS = BOAT_PALETTE.length;
