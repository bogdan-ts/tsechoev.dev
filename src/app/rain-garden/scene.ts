import { groundCover, plot } from "../../lib/rain-land";
import { meadow } from "./plants";
import * as T from "three";
import { type Garden, floor, inside } from "../../lib/rain-garden";
import { turnLeaf } from "../../lib/rain-leaf";
import { shoreField } from "../../lib/rain-shore";
import { painter } from "./paint";

function rock(index: number) {
  const group = new T.Group();
  const geometry = new T.SphereGeometry(1, 32, 20);
  const p = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r =
      1 +
      0.09 * Math.sin(x * 4 + y * 2 + index) * Math.cos(3 * z + index) +
      0.055 * Math.cos(y * 5 + index);
    p.setXYZ(i, x * r * 5.55, y * r * 4.6, z * r * (3.7 + 0.5 * index));
    const color = new T.Color([0x9b9184, 0x898799, 0xc3aa8e][index]);
    if (index === 0 && z + 0.43 * y - 0.25 * x > 0.86 + 0.08 * Math.sin(9 * x))
      color.setHex(0x86b533);
    if (index === 2 && Math.abs(y - 0.27 * Math.sin(3 * x)) < 0.095) color.setHex(0xf5dfbc);
    colors.push(...color.multiplyScalar(z < 0.13 ? 0.72 : 1).toArray());
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  if (index === 1) {
    for (const side of [-1, 1]) {
      const petal = new T.Mesh(
        new T.SphereGeometry(1, 14, 10),
        new T.MeshStandardMaterial({ color: side > 0 ? 0x86be31 : 0xb3d738 }),
      );
      petal.scale.set(1.45, 0.68, 0.38);
      petal.position.set(side * 1.12, 1.3, 4.35);
      petal.rotation.z = side * 0.51;
      petal.rotation.y = -side * 0.43;
      petal.castShadow = true;
      group.add(petal);
    }
  }
  return group;
}

function leafModel() {
  const shape = new T.PlaneGeometry(2, 2, 24, 10);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    const span = Math.max(0.001, 1 - x * x) ** 0.72;
    p.setXYZ(
      i,
      3 * x,
      1.42 * y * span,
      0.36 * x * x + 0.48 * Math.abs(y) * span + 0.14 * Math.sin(x * 3),
    );
  }
  shape.computeVertexNormals();
  const mesh = new T.Mesh(
    shape,
    new T.MeshStandardMaterial({ color: 0xff6915, roughness: 0.38, side: T.DoubleSide }),
  );
  const vein = new T.CatmullRomCurve3(
    Array.from({ length: 25 }, (_, i) => {
      const x = i / 12 - 1;
      return new T.Vector3(x * 3, 0, 0.36 * x * x + 0.14 * Math.sin(x * 3) + 0.055);
    }),
  );
  mesh.add(
    new T.Mesh(
      new T.TubeGeometry(vein, 24, 0.067, 5, false),
      new T.MeshStandardMaterial({ color: 0xffcd48 }),
    ),
  );
  mesh.castShadow = true;
  return mesh;
}

export function createScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!context) {
    const draw = painter(canvas);
    canvas.dataset.renderer = "canvas";
    return { draw, dispose: () => undefined };
  }
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(plot(0), plot(1), -plot(0), -plot(1), 1, 200);
  camera.position.z = 100;
  const light = new T.DirectionalLight(0xfff0d7, 2.1);
  light.position.set(13, 0, 66);
  light.target.position.set(50, -50, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.radius = 3;
  Object.assign(light.shadow.camera, {
    left: -77,
    right: 77,
    bottom: -77,
    top: 77,
    near: 1,
    far: 170,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.09;
  light.shadow.bias = -0.00035;
  const sky = new T.HemisphereLight(0xfff8ec, 0xb6c1dc, 1.55);
  sky.position.set(0, 0, 1);
  scene.add(light, light.target, sky);
  const plants = meadow();
  scene.add(plants.mesh);
  const grid = new T.PlaneGeometry(100, 100, 100, 100);
  grid.translate(50, -50, 0);
  const layer = document.createElement("canvas");
  layer.width = layer.height = 900;
  const drawWater = painter(layer, false);
  const texture = new T.CanvasTexture(layer);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  const tint = new T.BufferAttribute(new Float32Array(grid.attributes.position.count * 3), 3);
  grid.setAttribute("color", tint);
  // Blend only the live river and rain over lit vertex colors, never a background image.
  const material = new T.MeshLambertMaterial({ map: texture, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", "").replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec4 river = texture2D(map, vMapUv);
      diffuseColor.rgb = mix(diffuseColor.rgb,river.rgb,river.a);
    `,
    );
  };
  const land = new T.Mesh(grid, material);
  land.receiveShadow = true;
  scene.add(land);
  const base = layer.getContext("2d");
  const stones = [0, 1, 2].map(rock),
    leaf = leafModel(),
    float = new T.Group();
  leaf.castShadow = false;
  float.add(leaf);
  scene.add(...stones, float);
  const heights = new Float32Array(10000),
    filtered = new Float32Array(10000);
  let previous: Garden | undefined,
    revision = -1,
    angle = 0,
    last = 0;
  const gl = context;
  let pending: WebGLSync | null = null;
  let resolution = 1,
    late = 0,
    early = 0;

  function draw(g: Garden, t: number) {
    if (pending) {
      if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(pending);
      pending = null;
    }
    const dt = t - last;
    late = dt > 0.085 ? late + 1 : 0;
    early = dt > 0 && dt < 0.05 ? early + 1 : 0;
    if (late >= 2) {
      resolution = Math.max(0.85, resolution - 0.15);
      late = 0;
    }
    if (early >= 90) {
      resolution = Math.min(1, resolution + 0.16);
      early = 0;
    }

    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(1.6, window.devicePixelRatio, 900 / Math.max(width, height));
    if (
      canvas.width !== Math.round(width * ratio * resolution) ||
      canvas.height !== Math.round(height * ratio * resolution)
    )
      renderer.setSize(
        Math.round(width * ratio * resolution),
        Math.round(height * ratio * resolution),
        false,
      );
    if (previous !== g || revision !== g.revision) {
      renderer.shadowMap.needsUpdate = true;
      previous = g;
      revision = g.revision;
      for (let i = 0; i < 10000; i++) {
        const x = i % 100,
          y = Math.floor(i / 100);
        heights[i] = (inside(x, y) ? g.bed[i] : g.ground[i]) * 1.15;
      }
      shoreField(heights, filtered);
      const cover = groundCover(g);
      const turf = shoreField(cover);
      plants.update(g, filtered, cover);
      const sand = new T.Color(0xf3c37c),
        grass = new T.Color(0x84b638),
        wet = new T.Color(0xc68a50),
        color = new T.Color();
      const pos = grid.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = Math.min(96, Math.max(3, i % 101)),
          y = Math.min(96, Math.max(3, Math.floor(i / 101)));
        const h = filtered[y * 100 + x];
        pos.setZ(i, h);
        const index = y * 100 + x;
        const rise = h / 1.15 - floor(y);
        const grain = 0.96 + 0.07 * Math.sin(x * 63.1 + y * 37.9);
        color
          .copy(wet)
          .lerp(sand, T.MathUtils.smoothstep(rise, 0.8, 3.8))
          .lerp(grass, turf[index])
          .multiplyScalar(grain);
        tint.setXYZ(i, color.r, color.g, color.b);
      }
      tint.needsUpdate = true;
      pos.needsUpdate = true;
      grid.computeVertexNormals();
      grid.computeBoundingSphere();
    }
    drawWater(g, t);
    if (base) {
      base.save();
      if (g.leaf) {
        const { x, y } = g.leaf;
        const flow = g.drift(Math.round(y) * 100 + Math.round(x));
        base.save();
        base.translate(x, y);
        base.rotate(Math.atan2(flow.y, flow.x));
        base.strokeStyle = "rgba(226,255,248," + 0.54 * Math.hypot(flow.x, flow.y) + ")";
        base.lineWidth = 0.14;
        for (const side of [-1, 1]) {
          base.beginPath();
          base.moveTo(0.9, side * 0.8);
          base.quadraticCurveTo(-0.5, side * 1.95, -2.6, side * (1.55 + 0.18 * Math.sin(t * 5)));
          base.stroke();
        }
        base.restore();
      }

      base.restore();
    }
    texture.needsUpdate = true;
    stones.forEach((stone, i) => {
      const { x, y } = g.stones[i];
      if (stone.position.x !== x || stone.position.y !== -y) renderer.shadowMap.needsUpdate = true;
      stone.position.set(x, -y, filtered[Math.round(y) * 100 + Math.round(x)] - 0.35);
    });
    leaf.visible = !!g.leaf;
    if (g.leaf) {
      const { x, y } = g.leaf;
      const i = Math.round(y) * 100 + Math.round(x),
        flow = g.drift(i);
      angle = turnLeaf(angle, (flow.x * width) / height, -flow.y, Math.min(0.1, t - last));
      const stretch = Math.sqrt(width / height);
      float.position.set(
        x,
        -y,
        Math.max(filtered[i], floor(y) * 1.15) + 1.08 + 0.12 * Math.sin(t * 3),
      );
      leaf.rotation.set(0.15 * Math.sin(t * 3), 0.12 * Math.cos(t * 2), angle, "ZXY");
      float.scale.set(1 / stretch, stretch, 1);
    }
    last = t;
    renderer.render(scene, camera);
    pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    canvas.dataset.renderer = "three";
  }
  function dispose() {
    if (pending) gl.deleteSync(pending);
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });

    plants.mesh.dispose();
    texture.dispose();
    light.shadow.dispose();
    renderer.dispose();
  }
  return { draw, dispose };
}
