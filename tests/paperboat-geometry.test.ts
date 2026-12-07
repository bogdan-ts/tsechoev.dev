import { expect, it } from "vitest";
import * as THREE from "three";
import { Landscape } from "../src/lib/paperboat/landscape";
import { createWaterMaterial } from "../src/lib/paperboat/water";
import { River } from "../src/lib/paperboat/river";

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
