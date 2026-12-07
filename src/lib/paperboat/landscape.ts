import * as THREE from "three";
import { type River, random, FALL_CELL } from "./river";

export const CHUNK_LENGTH = 26;
export const CHUNK_COUNT = 8;
export type RiverChunk = {
  index: number;
  group: THREE.Group;
  origin: THREE.Vector3;
  dispose: () => void;
};

export class Landscape {
  readonly waterMaterial: THREE.ShaderMaterial;
  private readonly ground = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  private readonly stone = new THREE.MeshStandardMaterial({
    color: "#9ba493",
    roughness: 0.95,
    flatShading: true,
  });
  private readonly leaf = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 1,
    flatShading: true,
  });
  private readonly trunk = new THREE.MeshStandardMaterial({ color: "#77745a", roughness: 1 });
  private readonly foam = new THREE.MeshBasicMaterial({
    color: "#e4edda",
    transparent: true,
    opacity: 0.63,
  });
  private readonly rockGeometry = new THREE.IcosahedronGeometry(1, 0);
  private readonly leafGeometry = new THREE.IcosahedronGeometry(1, 0);
  private readonly trunkGeometry = new THREE.CylinderGeometry(0.07, 0.11, 1, 5);
  private readonly grassGeometry = new THREE.ConeGeometry(0.11, 0.48, 3);
  private readonly foamGeometry = new THREE.IcosahedronGeometry(0.11, 0);
  constructor(waterMaterial: THREE.ShaderMaterial) {
    this.waterMaterial = waterMaterial;
  }

  create(river: River, index: number): RiverChunk {
    const group = new THREE.Group(),
      s0 = index * CHUNK_LENGTH;
    const center = river.sample(s0),
      origin = new THREE.Vector3(center.x, center.y, -s0);
    const owned: THREE.BufferGeometry[] = [];
    const rows = 52,
      columns = 12;
    const positions: number[] = [],
      uvs: number[] = [],
      slopes: number[] = [],
      indices: number[] = [];
    for (let row = 0; row <= rows; row++) {
      const s = s0 + (row / rows) * CHUNK_LENGTH,
        sample = river.sample(s);
      for (let col = 0; col <= columns; col++) {
        const u = col / columns;
        positions.push(
          sample.x - origin.x + (u - 0.5) * sample.width,
          sample.y - origin.y,
          -(s - s0),
        );
        uvs.push(u, s);
        slopes.push(-sample.slope);
        if (row < rows && col < columns) {
          const a = row * (columns + 1) + col,
            b = a + columns + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const water = new THREE.BufferGeometry();
    water.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    water.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    water.setAttribute("slope", new THREE.Float32BufferAttribute(slopes, 1));
    water.setIndex(indices);
    water.computeVertexNormals();
    owned.push(water);
    group.add(new THREE.Mesh(water, this.waterMaterial));

    for (const side of [-1, 1]) {
      const vertices: number[] = [],
        colors: number[] = [],
        bankIndices: number[] = [];
      const widths = [0, 0.35, 1.15, 3.0, 7.0, 15, 30];
      for (let row = 0; row <= rows; row++) {
        const s = s0 + (row / rows) * CHUNK_LENGTH,
          sample = river.sample(s);
        for (let col = 0; col < widths.length; col++) {
          const w = widths[col];
          const hill = Math.sin(s * 0.13 + side * 4) * 0.17 + Math.cos(s * 0.07) * 0.2;
          const height =
            col === 0
              ? -0.035
              : col === 1
                ? 0.055
                : 0.12 + Math.sqrt(w) * 0.21 + hill * Math.min(1, w / 3);
          vertices.push(
            sample.x - origin.x + side * (sample.width / 2 + w),
            sample.y - origin.y + height,
            -(s - s0),
          );
          const color = new THREE.Color(col < 2 ? "#b3b58a" : "#7c9563");
          color.multiplyScalar(
            0.94 + 0.07 * Math.sin(s * 0.15 + col * 1.9) + 0.045 * Math.cos(s * 0.43 + w),
          );
          colors.push(color.r, color.g, color.b);
          if (row < rows && col < widths.length - 1) {
            const a = row * widths.length + col,
              b = a + widths.length;
            bankIndices.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
      }
      const bank = new THREE.BufferGeometry();
      bank.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      bank.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      bank.setIndex(bankIndices);
      bank.computeVertexNormals();
      owned.push(bank);
      const mesh = new THREE.Mesh(bank, this.ground);
      mesh.receiveShadow = true;
      group.add(mesh);
    }

    const matrix = new THREE.Object3D();
    const bankRocks = new THREE.InstancedMesh(this.rockGeometry, this.stone, 24);
    const grass = new THREE.InstancedMesh(this.grassGeometry, this.leaf, 68);
    const trees = new THREE.InstancedMesh(this.leafGeometry, this.leaf, 10);
    const trunks = new THREE.InstancedMesh(this.trunkGeometry, this.trunk, 5);
    const color = new THREE.Color();
    for (let i = 0; i < 68; i++) {
      const r = (salt: number) => random(river.seed, index * 101 + i, salt);
      const s = s0 + r(70) * CHUNK_LENGTH,
        sample = river.sample(s),
        side = r(71) > 0.5 ? 1 : -1;
      const lateral = side * (sample.width / 2 + 0.3 + r(72) * 2.3);
      matrix.position.set(sample.x - origin.x + lateral, sample.y - origin.y + 0.28, -(s - s0));
      matrix.rotation.set((r(73) - 0.5) * 0.3, r(74) * Math.PI, (r(75) - 0.5) * 0.3);
      matrix.scale.setScalar(0.45 + r(76) * 0.9);
      matrix.updateMatrix();
      grass.setMatrixAt(i, matrix.matrix);
      color.set(i % 5 === 0 ? "#b1b779" : "#6e884d");
      grass.setColorAt(i, color);
      if (i < 24) {
        matrix.position.y = sample.y - origin.y + 0.04;
        matrix.scale.set(0.12 + r(77) * 0.28, 0.1 + r(78) * 0.16, 0.15 + r(79) * 0.3);
        matrix.updateMatrix();
        bankRocks.setMatrixAt(i, matrix.matrix);
      }
      if (i < 5) {
        const height = 1.0 + r(80) * 1.4;
        matrix.position.x = sample.x - origin.x + side * (sample.width / 2 + 3.5 + r(81) * 10);
        matrix.position.y = sample.y - origin.y + 0.6 + height * 0.5;
        matrix.rotation.set(0, r(82) * 6, 0);
        matrix.scale.set(1, height, 1);
        matrix.updateMatrix();
        trunks.setMatrixAt(i, matrix.matrix);
        for (let layer = 0; layer < 2; layer++) {
          matrix.position.y += layer === 0 ? height * 0.45 : 0.42;
          matrix.scale.set(
            1.0 + r(83) * 0.5 - layer * 0.2,
            0.8 - layer * 0.15,
            0.9 + r(84) * 0.4 - layer * 0.2,
          );
          matrix.updateMatrix();
          trees.setMatrixAt(i * 2 + layer, matrix.matrix);
          color.set(i % 3 === 0 ? "#aab46c" : i % 3 === 1 ? "#718b52" : "#8b9b5b");
          trees.setColorAt(i * 2 + layer, color);
        }
      }
    }
    trees.castShadow = true;
    trunks.castShadow = true;
    bankRocks.castShadow = true;
    group.add(bankRocks, grass, trees, trunks);
    for (
      let cell = Math.floor(s0 / FALL_CELL) - 1;
      cell <= Math.floor((s0 + CHUNK_LENGTH) / FALL_CELL);
      cell++
    ) {
      for (const stone of river.rocks(cell)) {
        if (stone.s < s0 || stone.s >= s0 + CHUNK_LENGTH) continue;
        const sample = river.sample(stone.s),
          mesh = new THREE.Mesh(this.rockGeometry, this.stone);
        mesh.position.set(
          sample.x - origin.x + stone.lateral,
          sample.y - origin.y + 0.05,
          -(stone.s - s0),
        );
        mesh.scale.set(stone.radius, stone.radius * 0.65, stone.radius);
        mesh.rotation.y = random(river.seed, cell, 90) * 6;
        mesh.castShadow = true;
        group.add(mesh);
      }
      const fall = river.fall(cell);
      if (fall.end >= s0 && fall.end < s0 + CHUNK_LENGTH) {
        const sample = river.sample(fall.end);
        for (let i = 0; i < 22; i++) {
          const mesh = new THREE.Mesh(this.foamGeometry, this.foam);
          mesh.position.set(
            sample.x - origin.x + (i / 21 - 0.5) * sample.width * 0.93,
            sample.y - origin.y + 0.035,
            -(fall.end - s0) - random(river.seed, cell * 30 + i, 91) * 0.65,
          );
          mesh.scale.set(1.1 + random(river.seed, i + cell, 92), 0.28, 1.7);
          group.add(mesh);
        }
      }
    }
    return {
      index,
      group,
      origin,
      dispose: () => {
        for (const geometry of owned) geometry.dispose();
        bankRocks.dispose();
        grass.dispose();
        trees.dispose();
        trunks.dispose();
      },
    };
  }
  dispose() {
    this.waterMaterial.dispose();
    this.ground.dispose();
    this.stone.dispose();
    this.leaf.dispose();
    this.trunk.dispose();
    this.foam.dispose();
    this.rockGeometry.dispose();
    this.leafGeometry.dispose();
    this.trunkGeometry.dispose();
    this.grassGeometry.dispose();
    this.foamGeometry.dispose();
  }
}
