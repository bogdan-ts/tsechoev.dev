import { describe, expect, it } from "vitest";
import { River, FALL_CELL, MAX_FALL_GAP, coastBudget } from "../src/lib/paperboat/river";
import { BoatSimulation, FIXED_STEP } from "../src/lib/paperboat/physics";

describe("procedural paperboat stream", () => {
  it("is seeded, continuous and never generates uphill water", () => {
    const river = new River(41);
    expect(river.sample(110)).toEqual(new River(41).sample(110));
    expect(river.sample(110)).not.toEqual(new River(42).sample(110));
    for (let s = -20; s < 1500; s += 0.4) {
      const a = river.sample(s),
        b = river.sample(s + 0.01);
      expect(b.y).toBeLessThanOrEqual(a.y + 1e-8);
      expect(Math.abs(b.x - a.x)).toBeLessThan(0.02);
      expect(a.width).toBeGreaterThan(6);
    }
  });
  it("guarantees a drop in every bounded interval, within the coast budget", () => {
    expect(coastBudget()).toBeGreaterThan(MAX_FALL_GAP * 1.5);
    for (let seed = 0; seed < 80; seed++) {
      const river = new River(seed);
      for (let cell = 0; cell < 80; cell++) {
        const a = river.fall(cell),
          b = river.fall(cell + 1);
        expect(b.start - a.start).toBeLessThanOrEqual(MAX_FALL_GAP);
        expect(a.height).toBeGreaterThanOrEqual(0.25);
        expect(a.height).toBeLessThanOrEqual(1.2);
        expect(river.nextFall(a.end + 0.01).start).toBe(b.start);
      }
    }
  });
  it("mixes obstacle-free stretches, upstream stones and varied drop heights", () => {
    const river = new River(42);
    const cells = Array.from({ length: 150 }, (_, i) => i);
    expect(cells.some((i) => river.rocks(i).length === 0)).toBe(true);
    expect(cells.some((i) => river.fall(i).height < 0.5)).toBe(true);
    expect(cells.some((i) => river.fall(i).height > 1)).toBe(true);
    for (const i of cells) {
      expect(
        Math.abs(river.sample(i * FALL_CELL - 0.00001).y - river.sample(i * FALL_CELL + 0.00001).y),
      ).toBeLessThan(0.0001);
      const a = river.bank(i * 3, 1),
        b = river.bank(i * 3 + 0.01, 1);
      expect(Math.abs(a.height - b.height)).toBeLessThan(0.01);
    }
    expect(cells.some((i) => river.bank(i * 3, 1).beach > 0.8)).toBe(true);
    expect(cells.some((i) => river.bank(i * 3, 1).beach < 0.1)).toBe(true);
  });
  it("scatters rare stones across all waterfall phases with safe spacing", () => {
    const bins = Array(8).fill(0) as number[];
    let total = 0;
    for (let seed = 0; seed < 80; seed++) {
      const river = new River(seed);
      const stones = Array.from({ length: 160 }, (_, i) => river.rocks(i)).flat();
      expect(stones.length).toBeGreaterThan(60);
      expect(stones.length).toBeLessThan(130);
      for (let i = 0; i < stones.length; i++) {
        const stone = stones[i];
        bins[Math.floor(((stone.s % FALL_CELL) / FALL_CELL) * 8)]++;
        total++;
        if (i) expect(stone.s - stones[i - 1].s).toBeGreaterThanOrEqual(20);
        expect(river.nearbyRocks(stone.s).some((r) => r.id === stone.id)).toBe(true);
        expect(stone).toEqual(new River(seed).rocks(stone.id)[0]);
      }
      const meanGap = (stones[stones.length - 1].s - stones[0].s) / (stones.length - 1);
      expect(meanGap).toBeGreaterThan(70);
      expect(meanGap).toBeLessThan(125);
    }
    for (const count of bins) {
      expect(count / total).toBeGreaterThan(0.08);
      expect(count / total).toBeLessThan(0.17);
    }
  });
  it("slows naturally after a drop without stopping on calm water", () => {
    const sim = new BoatSimulation(4, false);
    const fall = sim.river.fall(0);
    sim.state.distance = fall.end + 0.1;
    sim.state.speed = 4;
    for (let i = 0; i < 180; i++) sim.step(FIXED_STEP);
    expect(sim.state.speed).toBeLessThan(4);
    expect(sim.state.speed).toBeGreaterThan(0.7);
  });
  it("takes a real collision impulse and escapes an obstacle without teleporting", () => {
    const sim = new BoatSimulation(8);
    const rock = Array.from({ length: 10 }, (_, cell) => sim.river.rocks(cell)).flat()[0];
    sim.state.distance = rock.s - rock.radius - 1.25;
    sim.state.lateral = rock.lateral + 0.05;
    sim.state.speed = 3;
    let lowest = 3;
    for (let i = 0; i < 60 * 45; i++) {
      const before = sim.state.distance;
      sim.step(FIXED_STEP);
      lowest = Math.min(lowest, sim.state.speed);
      expect(Math.abs(sim.state.distance - before)).toBeLessThan(0.2);
    }
    expect(sim.state.collisions).toBeGreaterThan(0);
    expect(lowest).toBeLessThan(2);
    expect(sim.state.distance).toBeGreaterThan(rock.s + 8);
  });
  it("does not jam or lose numeric precision over an hour and many seeds", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const sim = new BoatSimulation(seed);
      let previousWindow = sim.state.distance;
      for (let i = 0; i < 60 * 3600; i++) {
        sim.step(FIXED_STEP);
        if (i % 3600 === 3599) {
          expect(
            sim.state.distance - previousWindow,
            `Seed ${seed}, state ${JSON.stringify(sim.state)}`,
          ).toBeGreaterThan(5);
          previousWindow = sim.state.distance;
        }
      }
      expect(Number.isFinite(sim.state.distance)).toBe(true);
      expect(sim.state.falls).toBeGreaterThan(30);
      expect(sim.state.collisions).toBeGreaterThan(0);
      expect(Math.abs(sim.state.lateral)).toBeLessThan(
        sim.river.sample(sim.state.distance).width / 2,
      );
    }
  }, 30000);
  it("uses fixed steps independent of render frame rate", () => {
    const a = new BoatSimulation(92),
      b = new BoatSimulation(92);
    for (let i = 0; i < 60 * 60; i++) a.advance(1 / 60);
    for (let i = 0; i < 60 * 30; i++) b.advance(1 / 30);
    expect(a.state.distance).toBeCloseTo(b.state.distance, 7);
    expect(a.state.speed).toBeCloseTo(b.state.speed, 7);
    expect(a.state.distance).toBeGreaterThan(FALL_CELL);
  });
});
