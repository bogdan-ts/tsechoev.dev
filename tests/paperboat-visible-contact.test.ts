import { expect, it } from "vitest";
import { BoatRace, resolveBoatContact } from "../src/lib/paperboat/race";
import { BoatSimulation, type BoatState } from "../src/lib/paperboat/physics";
import { HULL_RADIUS, type River } from "../src/lib/paperboat/river";
import { createPaperBoat } from "../src/lib/paperboat/boat";
import type { Mesh } from "three";

// Project the actual paper hull's four outer vertices, independently of its collider.
function outline(state: Readonly<BoatState>, river: River) {
  const angle = Math.atan(river.tangent(state.distance).x) + state.heading;
  const x = river.sample(state.distance).x + state.lateral;
  return [
    [-1.18, 0],
    [0, -0.61],
    [1.18, 0],
    [0, 0.61],
  ].map(([s, q]) => [
    state.distance + s * Math.cos(angle) - q * Math.sin(angle),
    x + s * Math.sin(angle) + q * Math.cos(angle),
  ]);
}
function intersects(a: number[][], b: number[][]) {
  for (const polygon of [a, b]) {
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i],
        next = polygon[(i + 1) % polygon.length];
      const nx = next[1] - p[1],
        ny = p[0] - next[0];
      const project = (shape: number[][]) => shape.map(([x, y]) => x * nx + y * ny);
      const pa = project(a),
        pb = project(b);
      if (Math.max(...pa) <= Math.min(...pb) + 1e-8 || Math.max(...pb) <= Math.min(...pa) + 1e-8)
        return false;
    }
  }
  return true;
}

it("covers the visible 1.22m hull width, not just its waterline", () => {
  const a = new BoatSimulation(8).state,
    b = new BoatSimulation(8).state;
  a.lateral = -0.55;
  b.lateral = 0.55;
  expect(resolveBoatContact(a, b)).toBe(true);
  expect(b.lateral - a.lateral).toBeGreaterThanOrEqual(1.22);
});

it("keeps three visible hulls separated on bends throughout a seeded race", () => {
  for (const seed of [1, 8, 42]) {
    const race = new BoatRace(seed);
    race.addBoat();
    race.addBoat();
    for (let frame = 0; frame < 60 * 180; frame++) {
      race.advance(1 / 120);
      const outlines = race.boats.map((boat, id) => outline(race.renderState(id), boat.river));
      for (let i = 0; i < 3; i++)
        for (let j = i + 1; j < 3; j++) {
          expect(
            intersects(outlines[i], outlines[j]),
            `seed ${seed}, frame ${frame}, boats ${i}/${j}`,
          ).toBe(false);
        }
    }
  }
}, 30000);

it("encloses every vertex of the actual rendered paper hull", () => {
  const boat = createPaperBoat();
  const hull = boat.children[0] as Mesh;
  const vertices = hull.geometry.getAttribute("position");
  for (let i = 0; i < vertices.count; i++) {
    const z = vertices.getZ(i);
    const closest = Math.max(-0.65, Math.min(0.65, z));
    expect(Math.hypot(vertices.getX(i), z - closest)).toBeLessThan(HULL_RADIUS);
  }
  boat.traverse((object) => {
    const mesh = object as Mesh;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) material?.dispose();
  });
});
