import { expect, it } from "vitest";
import { BoatRace, resolveBoatContact } from "../src/lib/paperboat/race";
import { BoatSimulation } from "../src/lib/paperboat/physics";

it("adds at most three racers, including late arrivals without overlapping", () => {
  const race = new BoatRace(42);
  expect(race.boats).toHaveLength(1);
  race.advance(20);
  const anchor = race.boats[0].state.distance;
  expect(race.addBoat()).toBe(true);
  expect(race.addBoat()).toBe(true);
  expect(race.addBoat()).toBe(false);
  expect(race.boats).toHaveLength(3);
  expect(race.boats[1].state.distance).toBeGreaterThan(anchor - 15);
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 3; j++)
      expect(
        Math.hypot(
          race.boats[i].state.distance - race.boats[j].state.distance,
          race.boats[i].state.lateral - race.boats[j].state.lateral,
        ),
      ).toBeGreaterThan(1);
});

it("exchanges momentum and dissipates energy when hulls collide", () => {
  const a = new BoatSimulation(1),
    b = new BoatSimulation(1);
  a.state.distance = 0;
  b.state.distance = 1.5;
  a.state.lateral = b.state.lateral = 0;
  a.state.speed = 3;
  b.state.speed = 1;
  const momentum = a.state.speed + b.state.speed;
  const energy = a.state.speed ** 2 + b.state.speed ** 2;
  expect(resolveBoatContact(a.state, b.state)).toBe(true);
  expect(a.state.speed).toBeLessThan(3);
  expect(b.state.speed).toBeGreaterThan(1);
  expect(a.state.speed + b.state.speed).toBeCloseTo(momentum, 8);
  expect(
    a.state.speed ** 2 + b.state.speed ** 2 + a.state.sideways ** 2 + b.state.sideways ** 2,
  ).toBeLessThanOrEqual(energy + 1e-8);
});

it("is deterministic across render rates and permits changing leaders", () => {
  const a = new BoatRace(8),
    b = new BoatRace(8);
  for (const race of [a, b]) {
    race.addBoat();
    race.addBoat();
  }
  for (let i = 0; i < 3600; i++) a.advance(1 / 60);
  for (let i = 0; i < 1800; i++) b.advance(1 / 30);
  for (let i = 0; i < 3; i++)
    expect(a.boats[i].state.distance).toBeCloseTo(b.boats[i].state.distance, 7);
  a.boats[2].state.distance = Math.max(...a.boats.map((x) => x.state.distance)) + 1;
  expect(a.order[0]).toBe(2);
});

it("keeps three racers finite and moving through contact over long journeys", () => {
  const leaders = new Set<number>();
  for (const seed of [1, 8, 42]) {
    const race = new BoatRace(seed);
    race.addBoat();
    race.addBoat();
    let previous = race.boats.map((x) => x.state.distance);
    for (let i = 0; i < 60 * 1200; i++) {
      race.advance(1 / 60);
      if (i % 60 === 0) leaders.add(race.order[0]);
      if (i % 3600 === 3599) {
        for (let j = 0; j < 3; j++) {
          expect(
            race.boats[j].state.distance - previous[j],
            `seed ${seed} boat ${j}`,
          ).toBeGreaterThan(4);
          expect(Number.isFinite(race.boats[j].state.speed)).toBe(true);
        }
        previous = race.boats.map((x) => x.state.distance);
      }
    }
  }
  expect(leaders.size).toBeGreaterThan(1);
}, 30000);

it("dissipates total linear and rotational contact energy off-center", () => {
  const a = new BoatSimulation(2),
    b = new BoatSimulation(2);
  a.state.distance = 0;
  b.state.distance = 1.1;
  a.state.lateral = 0;
  b.state.lateral = 0.5;
  a.state.speed = 3;
  b.state.speed = 0.7;
  a.state.heading = 0.15;
  b.state.heading = -0.1;
  const energy = () =>
    [a, b].reduce(
      (sum, boat) =>
        sum +
        boat.state.speed ** 2 +
        boat.state.sideways ** 2 +
        0.6 * boat.state.angularVelocity ** 2,
      0,
    );
  const before = energy();
  expect(resolveBoatContact(a.state, b.state)).toBe(true);
  expect(energy()).toBeLessThanOrEqual(before + 1e-8);
  expect(Math.abs(a.state.angularVelocity) + Math.abs(b.state.angularVelocity)).toBeGreaterThan(0);
});

it("selects the leader without changing stable tie order", () => {
  const race = new BoatRace(8);
  race.addBoat();
  race.addBoat();
  for (const boat of race.boats) boat.state.distance = 100;
  expect(race.leader).toBe(race.boats[0]);
  race.boats[2].state.distance = 101;
  expect(race.leader).toBe(race.boats[2]);
  expect(race.leader).toBe(race.boats[race.order[0]]);
});

it("undoes the last addition without resetting the surviving boat or interpolation", () => {
  const race = new BoatRace(8);
  race.advance(20.005);
  race.addBoat();
  race.addBoat();
  const before = { ...race.boats[0].state };
  expect(race.removeBoat(race.boats.length - 1)).toBe(true);
  expect(race.boats).toHaveLength(2);
  expect(race.removeBoat(race.boats.length - 1)).toBe(true);
  expect(race.boats[0].state).toEqual(before);
  expect(race.removeBoat(race.boats.length - 1)).toBe(false);
  expect(() => race.renderState(1)).toThrow();
  expect(race.addBoat()).toBe(true);
  expect(race.renderState(1).distance).toBe(race.boats[1].state.distance);
});

it("removes any boat while preserving survivors, colors and interpolation history", () => {
  for (const index of [0, 1, 2]) {
    const race = new BoatRace(8);
    race.addBoat();
    race.addBoat();
    race.advance(20.005);
    const survivors = race.boats.filter((_, i) => i !== index);
    const history = race.boats
      .map((_, i) => ({ ...race.renderState(i) }))
      .filter((_, i) => i !== index);
    expect(race.removeBoat(index)).toBe(true);
    expect(race.boats).toEqual(survivors);
    expect(race.boatIds).toEqual([0, 1, 2].filter((i) => i !== index));
    expect(race.boats.map((_, i) => race.renderState(i))).toEqual(history);
    expect(race.removeBoat(-1)).toBe(false);
    expect(race.removeBoat(10)).toBe(false);
    expect(race.addBoat()).toBe(true);
    expect(new Set(race.boatIds).size).toBe(3);
    expect(race.boatIds[2]).toBe(index);
  }
});
