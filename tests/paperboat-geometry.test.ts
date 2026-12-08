import { expect, it } from "vitest";
import * as THREE from "three";
import { Landscape, CHUNK_LENGTH } from "../src/lib/paperboat/landscape";
import { createWaterMaterial } from "../src/lib/paperboat/water";
import { River, ROCK_CELL } from "../src/lib/paperboat/river";

it("both river banks face their upward lighting normals", () => {
  const landscape = new Landscape(createWaterMaterial());
  const chunk = landscape.create(new River(42), 0);
  let banks = 0;
  for (const object of chunk.group.children) {
    if (
      !(object instanceof THREE.Mesh) ||
      !object.geometry.hasAttribute("color") ||
      !object.geometry.hasAttribute("uv")
    )
      continue;
    banks++;
    const geometry = object.geometry,
      positions = geometry.getAttribute("position"),
      normals = geometry.getAttribute("normal");
    const indices = geometry.getIndex();
    if (!indices) throw new Error("Missing terrain index");
    const a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3(),
      normal = new THREE.Vector3();
    for (let i = 0; i < indices.count; i += 3) {
      const ia = indices.getX(i);
      a.fromBufferAttribute(positions, ia);
      b.fromBufferAttribute(positions, indices.getX(i + 1));
      c.fromBufferAttribute(positions, indices.getX(i + 2));
      normal.fromBufferAttribute(normals, ia);
      const face = b.sub(a).cross(c.sub(a)).normalize();
      expect(face.dot(normal)).toBeGreaterThan(0);
      expect(normal.y).toBeGreaterThan(0);
    }
  }
  expect(banks).toBe(2);
  chunk.dispose();
  landscape.dispose();
});

it("renders the same independent obstacles used by collision lookup", () => {
  const river = new River(42);
  const landscape = new Landscape(createWaterMaterial());
  let found = 0;
  for (let index = 0; index < 24; index++) {
    const chunk = landscape.create(river, index);
    for (const object of chunk.group.children) {
      if (
        !(object instanceof THREE.Mesh) ||
        object instanceof THREE.InstancedMesh ||
        !object.geometry.hasAttribute("color") ||
        object.geometry.hasAttribute("uv")
      )
        continue;
      const s = index * CHUNK_LENGTH - object.position.z;
      const stone = river.nearbyRocks(s).find((candidate) => Math.abs(candidate.s - s) < 0.00001);
      expect(stone, `Rendered stone at ${s} must be discoverable by physics`).toBeDefined();
      found++;
    }
    chunk.dispose();
  }
  const expected = Array.from({ length: Math.ceil((24 * CHUNK_LENGTH) / ROCK_CELL) }, (_, cell) =>
    river.rocks(cell),
  )
    .flat()
    .filter((stone) => stone.s >= 0 && stone.s < 24 * CHUNK_LENGTH);
  expect(found).toBeGreaterThan(3);
  expect(found).toBe(expected.length);
  landscape.dispose();
});
