import { BOAT_PALETTE } from "./config";
import * as THREE from "three";

type Point = [number, number, number];
export function createPaperBoat(color: string = BOAT_PALETTE[0].hull) {
  const front: Point = [0, 0.35, -1.18],
    back: Point = [0, 0.35, 1.18];
  const left: Point = [-0.61, 0.1, 0],
    right: Point = [0.61, 0.1, 0];
  const keel: Point = [0, -0.19, 0],
    peak: Point = [0, 0.87, 0];
  const lf: Point = [-0.13, 0.08, -0.66],
    lb: Point = [-0.13, 0.08, 0.66];
  const rf: Point = [0.13, 0.08, -0.66],
    rb: Point = [0.13, 0.08, 0.66];
  const faces: Point[][] = [
    [front, keel, left],
    [left, keel, back],
    [back, keel, right],
    [right, keel, front],
    [front, left, lf],
    [left, lb, lf],
    [left, back, lb],
    [front, rf, right],
    [right, rf, rb],
    [right, rb, back],
    [front, lf, rf],
    [back, rb, lb],
    [lf, lb, peak],
    [rf, peak, rb],
    [lf, peak, rf],
    [lb, rb, peak],
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(faces.flat(2), 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.74,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const group = new THREE.Group();
  const hull = new THREE.Mesh(geometry, material);
  hull.castShadow = false;
  group.add(hull);
  const creases = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 18),
    new THREE.LineBasicMaterial({ color: "#a4a493", transparent: true, opacity: 0.19 }),
  );
  group.add(creases);
  return group;
}
