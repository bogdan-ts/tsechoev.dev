import * as T from "three";
import type { Garden } from "../../lib/rain-garden";

// One instanced draw for clustered leaves, flower petals and pollen centers.
export function meadow() {
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshLambertMaterial(),
    1600,
  );
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  const stamp = new T.Object3D(),
    color = new T.Color();
  function place(
    x: number,
    y: number,
    z: number,
    length: number,
    width: number,
    angle: number,
    tone: number,
  ) {
    if (mesh.count >= 1600) return;
    stamp.position.set(x, -y, z);
    stamp.scale.set(length, width, width * 0.67);
    stamp.rotation.set(0, -0.38, angle, "ZYX");
    stamp.updateMatrix();
    mesh.setMatrixAt(mesh.count, stamp.matrix);
    mesh.setColorAt(mesh.count++, color.setHex(tone));
  }
  function update(g: Garden, heights: Float32Array, cover: Float32Array) {
    mesh.count = 0;
    let state = (g.seed ?? 0) ^ 0x1234abcd;
    const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let j = 0; j < 390; j++) {
      const x = 4 + random() * 91,
        y = 4 + random() * 91,
        phase = random() * 6.28,
        size = 0.48 + random() * 1.08;
      const i = Math.round(y) * 100 + Math.round(x);
      if (cover[i] < 0.58 || g.stones.some((p) => Math.hypot(x - p.x, y - p.y) < 6)) continue;
      const z = heights[i] + 0.37;
      for (let k = 0; k < 5; k++) {
        const angle = phase + k * 1.257;
        place(
          x + 0.78 * size * Math.cos(angle),
          y - 0.78 * size * Math.sin(angle),
          z,
          size,
          0.49 * size,
          angle,
          [0x649b28, 0x88bc33, 0x478736, 0x9aca38, 0x6dad2b][k],
        );
      }
      if (j % 4 === 0) {
        for (let k = 0; k < 5; k++) {
          const angle = phase + k * 1.257;
          place(
            x + 0.53 * Math.cos(angle),
            y - 0.53 * Math.sin(angle),
            z + 0.78,
            0.54,
            0.39,
            angle,
            j % 12 === 0 ? 0xffab8c : 0xfffbe0,
          );
        }
        place(x, y, z + 1, 0.4, 0.4, 0, 0xffbb29);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, update };
}
