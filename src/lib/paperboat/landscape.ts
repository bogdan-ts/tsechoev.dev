import * as THREE from "three";
import { type River, random, FALL_CELL, ROCK_CELL } from "./river";
import { shadowTexture } from "./miniature";
import {
  createStoneGeometry,
  createStoneVeins,
  createCrownGeometry,
  createTrunkGeometry,
  STONE_VARIANTS,
  TREE_CROWNS,
} from "./shapes";

export const CHUNK_LENGTH = 26;
export const CHUNK_COUNT = 8;
export type RiverChunk = {
  index: number;
  group: THREE.Group;
  origin: THREE.Vector3;
  dispose: () => void;
};
const BANK_WIDTHS = [0, 0.13, 0.32, 0.53, 0.78, 1.03, 1.5, 2.4, 4.2, 7.5, 15, 30];
const BANK_HEIGHTS = [-0.025, 0.04, 0.2, 0.58, 0.91, 1.03, 1.08, 1.12, 1.15, 1.25, 1.4, 1.5];
function bankHeight(
  river: River,
  s: number,
  w: number,
  side: number,
  profile = river.bank(s, side),
) {
  w /= profile.spread;
  let i = 0;
  while (i < BANK_WIDTHS.length - 2 && w > BANK_WIDTHS[i + 1]) i++;
  const t = Math.max(0, Math.min(1, (w - BANK_WIDTHS[i]) / (BANK_WIDTHS[i + 1] - BANK_WIDTHS[i])));
  const blend = t * t * (3 - 2 * t);
  const base = BANK_HEIGHTS[i] * (1 - blend) + BANK_HEIGHTS[i + 1] * blend;
  return (
    base * profile.height +
    (Math.sin(s * 0.17 + side * 4) * 0.11 + Math.sin(s * 0.08 + w * 0.6) * 0.09) *
      Math.min(1, w / 2.4) *
      (1 - profile.beach * 0.8)
  );
}
function grassGeometry() {
  const vertices: number[] = [];
  for (let blade = 0; blade < 3; blade++) {
    const angle = (blade * Math.PI * 2) / 3;
    const point = (x: number, y: number, z: number) => [
      x * Math.cos(angle) + z * Math.sin(angle),
      y,
      z * Math.cos(angle) - x * Math.sin(angle),
    ];
    const points = [
      point(-0.065, 0, 0),
      point(0.065, 0, 0),
      point(-0.055, 0.27, 0.06),
      point(0.055, 0.27, 0.06),
      point(0, 0.62, 0.2),
    ];
    for (const i of [0, 1, 2, 1, 3, 2, 2, 3, 4]) vertices.push(...points[i]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
function groundTexture() {
  const size = 64,
    data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const value = 220 + Math.floor(random(91, i, 3) * 35);
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = value;
    data[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export class Landscape {
  readonly waterMaterial: THREE.ShaderMaterial;
  private readonly texture = groundTexture();
  private readonly shadow = shadowTexture();
  private readonly ground = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    map: this.texture,
    bumpMap: this.texture,
    bumpScale: 0.025,
    side: THREE.DoubleSide,
  });
  private readonly stone = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 0.82,
    flatShading: true,
  });
  private readonly crown = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.68 });
  private readonly veins = new THREE.MeshStandardMaterial({ color: "#c3cad0", roughness: 0.88 });
  private readonly grass = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  private readonly trunk = new THREE.MeshStandardMaterial({ color: "#815b32", roughness: 0.65 });
  private readonly petals = new THREE.MeshStandardMaterial({ color: "#fff8df", roughness: 0.65 });
  private readonly flowerCenter = new THREE.MeshStandardMaterial({
    color: "#e6ae38",
    roughness: 0.55,
  });
  private readonly contact = new THREE.MeshBasicMaterial({
    color: "#174b54",
    map: this.shadow,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  private readonly rockGeometries = Array.from({ length: STONE_VARIANTS }, (_, i) =>
    createStoneGeometry(i),
  );
  private readonly veinGeometries = this.rockGeometries.map((geometry, i) =>
    createStoneVeins(geometry, i),
  );
  private readonly crownGeometry = createCrownGeometry();
  private readonly trunkGeometries = TREE_CROWNS.map((_, i) => createTrunkGeometry(i));
  private readonly grassGeometry = grassGeometry();
  private readonly petalGeometry = new THREE.SphereGeometry(0.09, 6, 4);
  private readonly flowerGeometry = new THREE.SphereGeometry(0.055, 6, 4);
  private readonly shadowGeometry = new THREE.PlaneGeometry(2, 2);
  constructor(waterMaterial: THREE.ShaderMaterial) {
    this.waterMaterial = waterMaterial;
  }

  create(river: River, index: number): RiverChunk {
    const group = new THREE.Group(),
      s0 = index * CHUNK_LENGTH;
    const center = river.sample(s0),
      origin = new THREE.Vector3(center.x, center.y, -s0);
    const owned: THREE.BufferGeometry[] = [],
      instances: THREE.InstancedMesh[] = [];
    const rows = 52,
      columns = 12;
    const positions: number[] = [],
      uvs: number[] = [],
      slopes: number[] = [],
      foamLevels: number[] = [],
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
        const fall = river.fall(Math.floor(s / FALL_CELL));
        const after = s - fall.end;
        foamLevels.push(
          after >= -0.25 && after < 2.5 ? Math.exp(-(((after - 0.45) / 0.85) ** 2)) : 0,
        );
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
    water.setAttribute("foam", new THREE.Float32BufferAttribute(foamLevels, 1));
    water.setIndex(indices);
    water.computeVertexNormals();
    owned.push(water);
    group.add(new THREE.Mesh(water, this.waterMaterial));

    for (const side of [-1, 1]) {
      const vertices: number[] = [],
        colors: number[] = [],
        normals: number[] = [],
        bankUvs: number[] = [],
        bankIndices: number[] = [];
      for (let row = 0; row <= rows; row++) {
        const s = s0 + (row / rows) * CHUNK_LENGTH,
          sample = river.sample(s),
          a = river.sample(s - 0.05),
          b = river.sample(s + 0.05),
          profile = river.bank(s, side),
          beforeProfile = river.bank(s - 0.05, side),
          afterProfile = river.bank(s + 0.05, side);
        for (let col = 0; col < BANK_WIDTHS.length; col++) {
          const w = BANK_WIDTHS[col],
            x = sample.x + side * (sample.width / 2 + w);
          vertices.push(
            x - origin.x,
            sample.y - origin.y + bankHeight(river, s, w, side, profile),
            -(s - s0),
          );
          bankUvs.push(x * 0.5, s * 0.5);
          const dy =
            (b.y +
              bankHeight(river, s + 0.05, w, side, afterProfile) -
              a.y -
              bankHeight(river, s - 0.05, w, side, beforeProfile)) /
            0.1;
          const dx = (b.x + (side * b.width) / 2 - a.x - (side * a.width) / 2) / 0.1;
          const dw =
            (bankHeight(river, s, w + 0.01, side, profile) -
              bankHeight(river, s, Math.max(0, w - 0.01), side, profile)) /
            (w === 0 ? 0.01 : 0.02);
          const normal = new THREE.Vector3(dw, -side, dx * dw - dy * side);
          if (normal.y < 0) normal.negate();
          normal.normalize();
          normals.push(normal.x, normal.y, normal.z);
          const color = new THREE.Color(col < 2 ? "#92987c" : col < 5 ? "#997043" : "#6eac28");
          const sand = profile.beach * Math.max(0, Math.min(1, 1 - (w - 2) / 4));
          color.lerp(new THREE.Color(w < 0.32 ? "#b3a079" : "#dfcb91"), sand);
          color.multiplyScalar(
            0.94 + 0.055 * Math.sin(s * 0.17 + w * 0.7) + 0.025 * Math.sin(s * 0.61 + w),
          );
          colors.push(color.r, color.g, color.b);
          if (row < rows && col < BANK_WIDTHS.length - 1) {
            const a = row * BANK_WIDTHS.length + col,
              b = a + BANK_WIDTHS.length;
            if (side > 0) bankIndices.push(a, a + 1, b, a + 1, b + 1, b);
            else bankIndices.push(a, b, a + 1, a + 1, b, b + 1);
          }
        }
      }
      const bank = new THREE.BufferGeometry();
      bank.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      bank.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
      bank.setAttribute("uv", new THREE.Float32BufferAttribute(bankUvs, 2));
      bank.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      bank.setIndex(bankIndices);
      owned.push(bank);
      const mesh = new THREE.Mesh(bank, this.ground);
      mesh.receiveShadow = true;
      group.add(mesh);
    }

    const make = (geometry: THREE.BufferGeometry, material: THREE.Material, count: number) => {
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      instances.push(mesh);
      group.add(mesh);
      return mesh;
    };
    const rocks = this.rockGeometries.map((geometry) => make(geometry, this.stone, 8));
    const grass = make(this.grassGeometry, this.grass, 720);
    const crowns = make(this.crownGeometry, this.crown, 58);
    const trunks = this.trunkGeometries.map((geometry) => make(geometry, this.trunk, 6));
    const trunkCounts = trunks.map(() => 0);
    const petals = make(this.petalGeometry, this.petals, 120);
    const centers = make(this.flowerGeometry, this.flowerCenter, 24);
    const matrix = new THREE.Object3D(),
      color = new THREE.Color();
    const at = (s: number, side: number, w: number, vegetation = true) => {
      const sample = river.sample(s);
      w += vegetation ? river.bank(s, side).beach * 2.7 : 0;
      return new THREE.Vector3(
        sample.x - origin.x + side * (sample.width / 2 + w),
        sample.y - origin.y + bankHeight(river, s, w, side),
        -(s - s0),
      );
    };
    const set = (
      mesh: THREE.InstancedMesh,
      i: number,
      position: THREE.Vector3,
      x: number,
      y: number,
      z: number,
      angle: number,
      tint?: string,
    ) => {
      matrix.position.copy(position);
      matrix.rotation.set(0, angle, 0);
      matrix.scale.set(x, y, z);
      matrix.updateMatrix();
      mesh.setMatrixAt(i, matrix.matrix);
      if (tint) {
        color.set(tint);
        mesh.setColorAt(i, color);
      }
    };
    for (let i = 0; i < 720; i++) {
      const r = (salt: number) => random(river.seed, index * 907 + i, salt);
      const s = s0 + r(70) * CHUNK_LENGTH,
        side = r(71) > 0.5 ? 1 : -1;
      const w = 1.02 + r(72) ** 2 * 6.5,
        scale = 0.42 + r(73) * 0.75;
      set(
        grass,
        i,
        at(s, side, w),
        scale,
        scale * (0.7 + r(74) * 0.5),
        scale,
        r(75) * 6.28,
        i % 7 === 0 ? "#b0cf3b" : i % 3 === 0 ? "#4e8d1c" : "#70b624",
      );
      if (i < 32) {
        const position = at(s, side, 0.1 + r(77) * 0.54, false);
        position.y += 0.02;
        set(
          rocks[(i + ((river.seed + index) & 3)) % STONE_VARIANTS],
          Math.floor(i / STONE_VARIANTS),
          position,
          0.19 + r(78) * 0.23,
          0.14 + r(79) * 0.22,
          0.21 + r(80) * 0.24,
          r(81) * 6.28,
        );
      }
      if (i < 24) {
        const root = at(s, side, 1.25 + r(82) * 3.8);
        root.y += 0.18;
        set(centers, i, root, 1, 0.6, 1, 0);
        for (let petal = 0; petal < 5; petal++) {
          const angle = (petal * Math.PI * 2) / 5;
          const position = root
            .clone()
            .add(new THREE.Vector3(Math.cos(angle) * 0.1, -0.01, Math.sin(angle) * 0.1));
          set(petals, i * 5 + petal, position, 0.85, 0.42, 1.25, -angle);
        }
      }
    }
    let crownIndex = 0;
    for (let tree = 0; tree < 6; tree++) {
      const r = (salt: number) => random(river.seed, index * 43 + tree, salt);
      const s = s0 + r(91) * CHUNK_LENGTH,
        side = tree % 2 ? 1 : -1;
      const variant =
        (tree + Math.floor(random(river.seed, index, 97) * TREE_CROWNS.length)) %
        TREE_CROWNS.length;
      const root = at(s, side, 3.3 + r(92) * 5.5),
        height = (variant === 3 ? 1.55 : variant === 1 ? 1.15 : 1.3) + r(93) * 0.25,
        angle = r(94) * Math.PI * 2;
      const wood = root.clone();
      wood.y += height / 2;
      set(trunks[variant], trunkCounts[variant]++, wood, 1.1, height, 1.1, angle);
      const center = root.clone();
      center.y += height + 0.3;
      const size = 0.9 + r(95) * 0.25;
      const palette = ["#719b21", "#648f21", "#8bae26", "#5c9138"];
      for (let lobe = 0; lobe < TREE_CROWNS[variant].length; lobe++) {
        const [x, y, z, sx, sy, sz] = TREE_CROWNS[variant][lobe];
        const offset = new THREE.Vector3(x, y, z)
          .multiplyScalar(size)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
        set(
          crowns,
          crownIndex++,
          center.clone().add(offset),
          sx * size,
          sy * size,
          sz * size,
          angle,
          palette[(variant + lobe) % palette.length],
        );
      }
    }
    for (let bush = 0; bush < 14; bush++) {
      const r = (salt: number) => random(river.seed, index * 71 + bush, salt);
      const center = at(s0 + r(101) * CHUNK_LENGTH, bush % 2 ? 1 : -1, 1.0 + r(102) * 2.1);
      center.y += 0.16;
      const size = 0.42 + r(103) * 0.15;
      set(crowns, crownIndex++, center, size, size * 0.72, size, r(104) * 6, "#6e9a23");
      center.x += size * 0.4;
      center.y += size * 0.24;
      set(crowns, crownIndex++, center, size * 0.7, size * 0.7, size * 0.7, r(105) * 3, "#86aa2a");
    }
    crowns.count = crownIndex;
    trunks.forEach((mesh, i) => {
      mesh.count = trunkCounts[i];
      mesh.castShadow = true;
    });
    crowns.castShadow = true;
    crowns.receiveShadow = false;
    rocks.forEach((mesh) => {
      mesh.castShadow = true;
    });
    grass.receiveShadow = false;

    for (
      let cell = Math.floor(s0 / ROCK_CELL) - 1;
      cell <= Math.floor((s0 + CHUNK_LENGTH) / ROCK_CELL);
      cell++
    ) {
      for (const stone of river.rocks(cell)) {
        if (stone.s < s0 || stone.s >= s0 + CHUNK_LENGTH) continue;
        const variant = Math.floor(random(river.seed, stone.id, 139) * STONE_VARIANTS);
        const sample = river.sample(stone.s),
          mesh = new THREE.Mesh(this.rockGeometries[variant], this.stone);
        mesh.position.set(
          sample.x - origin.x + stone.lateral,
          sample.y - origin.y + 0.05,
          -(stone.s - s0),
        );
        mesh.scale.set(stone.radius, stone.radius * 0.65, stone.radius);
        mesh.rotation.y = random(river.seed, cell, 90) * 6;
        mesh.castShadow = true;
        group.add(mesh);
        const veinGeometry = this.veinGeometries[variant];
        if (veinGeometry) {
          const detail = new THREE.Mesh(veinGeometry, this.veins);
          detail.position.copy(mesh.position);
          detail.quaternion.copy(mesh.quaternion);
          detail.scale.copy(mesh.scale);
          group.add(detail);
        }
        const shadow = new THREE.Mesh(this.shadowGeometry, this.contact);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.copy(mesh.position);
        shadow.position.y = sample.y - origin.y + 0.012;
        shadow.scale.setScalar(stone.radius * 1.5);
        group.add(shadow);
      }
    }
    return {
      index,
      group,
      origin,
      dispose: () => {
        owned.forEach((geometry) => geometry.dispose());
        instances.forEach((mesh) => mesh.dispose());
      },
    };
  }
  dispose() {
    [
      this.waterMaterial,
      this.ground,
      this.stone,
      this.veins,
      this.crown,
      this.grass,
      this.trunk,
      this.petals,
      this.flowerCenter,
      this.contact,
    ].forEach((material) => material.dispose());
    [
      ...this.rockGeometries,
      ...this.veinGeometries.filter(
        (geometry): geometry is THREE.BufferGeometry => geometry !== null,
      ),
      this.crownGeometry,
      ...this.trunkGeometries,
      this.grassGeometry,
      this.petalGeometry,
      this.flowerGeometry,
      this.shadowGeometry,
    ].forEach((geometry) => geometry.dispose());
    this.texture.dispose();
    this.shadow.dispose();
  }
}
