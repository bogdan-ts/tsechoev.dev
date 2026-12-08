import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import * as THREE from "three";
import { Landscape } from "../src/lib/paperboat/landscape";
import { River } from "../src/lib/paperboat/river";
import { createWaterMaterial } from "../src/lib/paperboat/water";

it.each([0, 42, 4294967295])("preserves seeded terrain geometry for seed %i", (seed) => {
  const landscape = new Landscape(createWaterMaterial());
  const river = new River(seed);
  const chunk = landscape.create(river, 2);
  const hash = createHash("sha256");
  for (const child of chunk.group.children) {
    if (
      !(child instanceof THREE.Mesh) ||
      !child.geometry.hasAttribute("uv") ||
      !child.geometry.hasAttribute("color")
    )
      continue;
    for (const name of ["position", "normal", "color", "uv"]) {
      const a = child.geometry.getAttribute(name).array;
      hash.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
    }
  }
  expect(hash.digest("hex")).toMatchSnapshot();
  chunk.dispose();
  landscape.dispose();
});
