import { expect, it } from "vitest";
import { BoatRace, resolveBoatContact } from "../src/lib/paperboat/race";
import { FIXED_STEP } from "../src/lib/paperboat/physics";
import { selectFollowLeader } from "../src/lib/paperboat/camera";

it("does not repeat physics poses on a 120 Hz display", () => {
  const race = new BoatRace(8);
  const distances: number[] = [];
  for (let frame = 0; frame < 60; frame++) {
    race.advance(FIXED_STEP / 2);
    distances.push(race.renderState(0).distance);
  }
  for (let i = 3; i < distances.length; i++)
    expect(distances[i] - distances[i - 1]).toBeGreaterThan(0);
});

it("interpolates only presentation while leaving the solved state unchanged", () => {
  const race = new BoatRace(8);
  const before = { ...race.boats[0].state };
  race.advance(FIXED_STEP);
  const solved = { ...race.boats[0].state };
  race.advance(FIXED_STEP / 2);
  const visual = race.renderState(0);
  expect(visual.distance).toBeCloseTo((before.distance + solved.distance) / 2, 10);
  expect(visual.lateral).toBeCloseTo((before.lateral + solved.lateral) / 2, 10);
  expect(visual.heading).toBeCloseTo((before.heading + solved.heading) / 2, 10);
  expect(visual.time).toBeCloseTo((before.time + solved.time) / 2, 10);
  expect(race.boats[0].state).toEqual(solved);
});

it("does not bounce the auto camera between nearly tied boats", () => {
  const boats = [{ state: { distance: 100 } }, { state: { distance: 100 } }];
  let target = 0;
  for (let frame = 0; frame < 120; frame++) {
    boats[1].state.distance = 100 + Math.sin(frame) * 0.1;
    target = selectFollowLeader(target, boats);
    expect(target).toBe(0);
  }
  boats[1].state.distance = 101;
  expect(selectFollowLeader(target, boats)).toBe(1);
  boats[1].state.distance = 99.9;
  expect(selectFollowLeader(1, boats)).toBe(1);
});

it("spawns late boats at their real position without interpolation from the origin", () => {
  const race = new BoatRace(42);
  race.advance(20.005);
  expect(race.addBoat()).toBe(true);
  const state = race.boats[1].state;
  const visual = race.renderState(1);
  expect(visual.distance).toBe(state.distance);
  expect(visual.lateral).toBe(state.lateral);
});

it("does not invent end-point torque when parallel boats touch side by side", () => {
  const race = new BoatRace(8);
  race.addBoat();
  const [a, b] = race.boats.map((boat) => boat.state);
  a.distance = b.distance = 0;
  a.lateral = -0.49;
  b.lateral = 0.49;
  a.heading = b.heading = 0;
  a.speed = b.speed = 1;
  a.sideways = 0.1;
  b.sideways = -0.1;
  a.angularVelocity = b.angularVelocity = 0;
  expect(resolveBoatContact(a, b)).toBe(true);
  expect(a.angularVelocity).toBeCloseTo(0, 10);
  expect(b.angularVelocity).toBeCloseTo(0, 10);
});
