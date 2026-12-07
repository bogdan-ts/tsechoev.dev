import * as THREE from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { random } from "./river";

export const STONE_VARIANTS = 4;
export function createStoneGeometry(variant = 0) {
  const points: THREE.Vector3[] = [];
  const sides = [5, 6, 5, 7][variant % 4];
  const top = [0.68, 0.43, 1.0, 0.56][variant % 4];
  const middle = [0.12, 0.02, 0.25, 0.08][variant % 4];
  for (let ring = 0; ring < 3; ring++) {
    const height = [-0.55, middle, top][ring];
    const radius = [0.75, 1, 0.61][ring];
    for (let i = 0; i < sides; i++) {
      const angle =
        (i / sides) * Math.PI * 2 +
        variant * 0.21 +
        (random(197, i + ring * 9, variant) - 0.5) * 0.14;
      const r = radius * (0.82 + random(941, i + ring * 11, variant) * 0.18);
      points.push(
        new THREE.Vector3(
          Math.cos(angle) * r + ring * 0.065 * Math.sin(variant + 0.7),
          height,
          Math.sin(angle) * r + ring * 0.045 * Math.cos(variant + 1.2),
        ),
      );
    }
  }
  const scale = Math.max(...points.map((point) => Math.hypot(point.x, point.z)));
  points.forEach((point) => {
    point.x /= scale;
    point.z /= scale;
  });
  const source = new ConvexGeometry(points);
  source.deleteAttribute("normal");
  const geometry = mergeVertices(source, 1e-4);
  source.dispose();
  geometry.computeVertexNormals();
  const colors: number[] = [],
    color = new THREE.Color(),
    low = new THREE.Color("#69717e"),
    high = new THREE.Color("#a8aeba");
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i),
      blend = 0.2 + ((y + 0.55) / (top + 0.55)) * 0.48;
    color.copy(low).lerp(high, blend);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

export function createStoneVeins(geometry: THREE.BufferGeometry, variant: number) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return null;
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const stone = new THREE.Mesh(geometry, material),
    ray = new THREE.Raycaster();
  const strips: THREE.BufferGeometry[] = [];
  for (let vein = 0; vein < 2; vein++) {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28,
        y = box.min.y + 0.05 + t * (box.max.y - box.min.y - 0.16);
      const angle = variant * 0.9 + vein * 2.2 + Math.sin(t * 7 + variant) * 0.22 + t * 0.45;
      ray.set(
        new THREE.Vector3(Math.cos(angle) * 3, y, Math.sin(angle) * 3),
        new THREE.Vector3(-Math.cos(angle), 0, -Math.sin(angle)),
      );
      const hit = ray.intersectObject(stone, false)[0];
      if (hit?.face) points.push(hit.point.clone().addScaledVector(hit.face.normal, 0.012));
    }
    if (points.length > 3)
      strips.push(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(points),
          28,
          0.015 + vein * 0.004,
          3,
          false,
        ),
      );
  }
  material.dispose();
  if (!strips.length) return null;
  const merged = mergeGeometries(strips);
  strips.forEach((strip) => strip.dispose());
  return merged;
}

export function createCrownGeometry() {
  const geometry = new THREE.SphereGeometry(1, 16, 10),
    points = geometry.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i),
      angle = Math.atan2(z, x);
    const scallop =
      1 + 0.035 * Math.sin(angle * 5) * (1 - y * y) + 0.025 * Math.cos(angle * 3 + y * 4);
    points.setXYZ(i, x * scallop, y < -0.2 ? -0.2 + (y + 0.2) * 0.46 : y, z * scallop);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createTrunkGeometry() {
  const trunk = new THREE.CylinderGeometry(0.1, 0.25, 1, 9, 4),
    points = trunk.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i),
      t = y + 0.5;
    points.setX(i, points.getX(i) + Math.sin(t * 2.6) * 0.075 - t * 0.06);
  }
  trunk.computeVertexNormals();
  const parts: THREE.BufferGeometry[] = [trunk];
  for (const side of [-1, 1]) {
    const branch = new THREE.CylinderGeometry(0.04, 0.1, 0.58, 7);
    branch.rotateZ(side * -0.58);
    branch.translate(side * 0.15, 0.24, 0);
    parts.push(branch);
  }
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  if (!merged) throw new Error("Could not build tree trunk");
  return merged;
}
