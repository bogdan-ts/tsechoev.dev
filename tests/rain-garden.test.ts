import { it, expect } from "vitest";
import { Garden } from "../src/lib/rain-garden";
it("feeds the pond without negative water or flooding dry banks", () => {
  const g = new Garden();
  for (let n = 0; n < 800; n++) g.step();
  expect(g.water[8050]).toBeGreaterThan(0.05);
  expect(g.water[5020]).toBe(0);
  expect(Math.min(...g.water)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...g.water)).toBeLessThan(5);
});
it("opens a shortcut, diverts it around a stone and restores the bank", () => {
  const g = new Garden();
  const before = g.bed[3050];
  g.save();
  for (let y = 10; y <= 50; y++) g.dig(50, y);
  expect(g.bed[3050]).toBeLessThan(before);
  for (let n = 0; n < 300; n++) g.step();
  expect(g.water[3050]).toBeGreaterThan(0);
  g.move(0, 50, 30);
  g.step();
  expect(g.water[3050]).toBe(0);
  g.undo();
  expect(g.bed[3050]).toBe(before);
});
it("carries a leaf downstream", () => {
  const g = new Garden();
  g.launch(50, 10);
  for (let n = 0; n < 120; n++) g.step();
  expect(g.leaf?.y).toBeGreaterThan(22);
});
it("lets water catch up with a drawn channel and undoes the wet footprint", () => {
  const g = new Garden();
  expect(g.water[2225]).toBeGreaterThan(0.04);
  expect(g.water[8268]).toBeGreaterThan(0.04);
  expect(g.water[5046]).toBe(0);
  const original = g.bed[5046];
  g.save();
  for (let n = 0; n <= 120; n++) g.dig(25 + n * 0.375, 22 + n * 0.5);
  expect(g.bed[5046]).toBeLessThan(original);
  expect(g.water[5046]).toBe(0);
  for (let n = 0; n < 550; n++) g.step();
  expect(g.water[5046]).toBeGreaterThan(0.01);
  g.undo();
  expect(g.water[5046]).toBe(0);
  expect(g.bed[5046]).toBe(original);
});

it("exposes downstream drift only on flowing cells", () => {
  const g = new Garden();
  expect(g.drift(5050)).toEqual({ x: 0, y: 0 });
  const flow = g.drift(4410);
  expect(flow.y).toBeGreaterThan(0);
  expect(Math.hypot(flow.x, flow.y)).toBeLessThanOrEqual(1.00001);
});
