import { expect, it, vi } from "vitest";
import { BoatSimulation } from "../src/lib/paperboat/physics";
import { stoneContact } from "../src/lib/paperboat/stone-contact";

it("does not hit a stone while the visible bow still has clearance", () => {
  const boat = new BoatSimulation(8);
  const s = boat.state;
  s.distance = -2.02;
  s.lateral = -boat.river.sample(s.distance).x;
  s.heading = -Math.atan(boat.river.tangent(s.distance).x);
  const stone = { id: 0, s: 0, lateral: -boat.river.sample(0).x, radius: 0.8, side: 1 };
  expect(stoneContact(s, boat.river, stone)).toBeNull();
  s.distance = -1.1;
  s.lateral = -boat.river.sample(s.distance).x;
  s.heading = -Math.atan(boat.river.tangent(s.distance).x);
  expect(stoneContact(s, boat.river, stone)?.depth).toBeGreaterThan(0);
});

it("does not brake or count an impact before the bow reaches a rock", () => {
  const boat = new BoatSimulation(8);
  vi.spyOn(boat.river, "sample").mockReturnValue({ x: 0, y: 0, width: 7, slope: 0 });
  vi.spyOn(boat.river, "tangent").mockReturnValue({ x: 0, y: 0 });
  vi.spyOn(boat.river, "nearbyRocks").mockReturnValue([
    { id: 0, s: 0, lateral: 0, radius: 0.8, side: 1 },
  ]);
  boat.state.distance = -2.02;
  boat.state.lateral = 0;
  boat.state.speed = 2;
  boat.step(0);
  expect(boat.state.speed).toBe(2);
  expect(boat.state.distance).toBe(-2.02);
  expect(boat.state.collisions).toBe(0);
  boat.state.distance = -1.1;
  boat.step(0);
  expect(boat.state.speed).toBeLessThan(2);
  expect(boat.state.collisions).toBe(1);
});
