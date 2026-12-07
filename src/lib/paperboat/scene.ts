import * as THREE from "three";
import { BoatSimulation } from "./physics";
import { createPaperBoat } from "./boat";
import { Landscape, CHUNK_COUNT, CHUNK_LENGTH, type RiverChunk } from "./landscape";
import { createWaterMaterial } from "./water";
import { StreamSound } from "./sound";
import { MiniatureFinish, shadowTexture } from "./miniature";

export type Phase = "ready" | "running" | "paused";
export class PaperboatScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly finish: MiniatureFinish;
  private readonly paperShadow: THREE.Mesh;
  private readonly shadowTexture = shadowTexture();
  private readonly scene = new THREE.Scene();
  private readonly sunlight: THREE.DirectionalLight;
  private shadowAnchor = -Infinity;
  private readonly camera = new THREE.OrthographicCamera(-16, 16, 10, -10, 0.1, 200);
  private readonly boat = createPaperBoat();
  private readonly landscape = new Landscape(createWaterMaterial());
  private readonly chunks = new Map<number, RiverChunk>();
  private readonly sound = new StreamSound();
  private readonly observer: ResizeObserver;
  private readonly motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private simulation: BoatSimulation;
  private phase: Phase = "ready";
  private frameId = 0;
  private lastFrame = 0;
  private slowFrames = 0;
  private fpsFrames = 0;
  private fpsElapsed = 0;
  private readonly meter = document.createElement("output");
  private lastStats = -1;
  private disposed = false;
  private angle = 0.62;
  private orbitVelocity = 0;
  private dragging = false;
  private pointerX = 0;
  private pointerTime = 0;
  private readonly disposers: Array<() => void> = [];
  private readonly wake: THREE.LineSegments;
  private readonly wakePositions = new Float32Array(2 * 24 * 2 * 3);

  constructor(
    private readonly host: HTMLElement,
    private readonly onPhase: (phase: Phase) => void,
    private readonly onError: (message: string) => void,
    seed: number,
  ) {
    this.simulation = new BoatSimulation(seed);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    const canvas = this.renderer.domElement;
    canvas.setAttribute(
      "aria-label",
      "A paper boat on an endless stream. Drag to rotate the view; Space to pause.",
    );
    canvas.tabIndex = 0;
    canvas.style.touchAction = "none";
    this.host.append(canvas);
    this.meter.textContent = "FPS — · ready";
    this.meter.setAttribute("aria-label", "Render frames per second");
    this.meter.setAttribute("aria-live", "off");
    this.meter.style.cssText =
      "position:absolute;top:18px;right:18px;padding:5px 8px;background:#faf9efde;color:#233f37;font-size:11px;font-variant-numeric:tabular-nums;pointer-events:none";
    this.host.append(this.meter);
    this.scene.background = new THREE.Color("#a8c976");
    this.scene.add(new THREE.HemisphereLight("#fff4dc", "#536d31", 1.5));
    const sunlight = (this.sunlight = new THREE.DirectionalLight("#fff1d5", 2.8));
    sunlight.position.set(-11, 24, 13);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(1536, 1536);
    sunlight.shadow.radius = 2.5;
    sunlight.shadow.bias = -0.0001;
    Object.assign(sunlight.shadow.camera, {
      left: -28,
      right: 28,
      top: 28,
      bottom: -28,
      near: 0.5,
      far: 80,
    });
    sunlight.shadow.camera.updateProjectionMatrix();
    sunlight.shadow.normalBias = 0.035;
    this.scene.add(sunlight, sunlight.target);
    this.scene.add(this.boat);
    this.paperShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 2.4),
      new THREE.MeshBasicMaterial({
        color: "#13404f",
        map: this.shadowTexture,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    );
    this.paperShadow.rotation.x = -Math.PI / 2;
    this.paperShadow.position.y = 0.012;
    this.scene.add(this.paperShadow);
    this.finish = new MiniatureFinish(this.renderer, this.scene, this.camera);
    const wakeGeometry = new THREE.BufferGeometry();
    wakeGeometry.setAttribute("position", new THREE.BufferAttribute(this.wakePositions, 3));
    this.wake = new THREE.LineSegments(
      wakeGeometry,
      new THREE.LineBasicMaterial({ color: "#d8e6cc", transparent: true, opacity: 0.31 }),
    );
    this.wake.frustumCulled = false;
    this.scene.add(this.wake);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.listen(canvas, "pointerdown", (event: PointerEvent) => {
      this.dragging = true;
      this.pointerX = event.clientX;
      this.pointerTime = event.timeStamp;
      this.orbitVelocity = 0;
      canvas.setPointerCapture(event.pointerId);
    });
    this.listen(canvas, "pointermove", (event: PointerEvent) => {
      if (!this.dragging) return;
      const delta = Math.max(-35, Math.min(35, event.clientX - this.pointerX));
      this.pointerX = event.clientX;
      const elapsed = Math.max(
        1 / 120,
        Math.min(0.05, (event.timeStamp - this.pointerTime) / 1000),
      );
      this.pointerTime = event.timeStamp;
      const turn = Math.max(-0.55 * elapsed, Math.min(0.55 * elapsed, delta * 0.0028));
      this.angle -= turn;
      this.orbitVelocity = (-turn / elapsed) * 0.12;
      this.updateCamera();
      if (this.phase !== "running") this.render();
    });
    const release = () => {
      this.dragging = false;
    };
    this.listen(canvas, "pointerup", release);
    this.listen(canvas, "pointercancel", release);
    this.listen(canvas, "lostpointercapture", release);
    this.listen(canvas, "keydown", (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        this.togglePause();
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        this.angle += event.key === "ArrowLeft" ? 0.08 : -0.08;
        this.updateCamera();
        this.render();
      }
    });
    this.listen(canvas, "webglcontextlost", (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(this.frameId);
      this.sound.level(0);
      this.onError("The 3D view was interrupted. Reload the stream to continue.");
    });
    this.listen(document, "visibilitychange", () => {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
      this.lastFrame = 0;
      if (document.hidden) this.sound.level(0);
      else if (this.phase === "running") this.schedule();
    });
    this.resize();
    this.syncChunks();
    this.updateWorld();
    this.render();
  }
  private listen<E extends Event>(target: EventTarget, name: string, handler: (event: E) => void) {
    const listener = handler as EventListener;
    target.addEventListener(name, listener);
    this.disposers.push(() => target.removeEventListener(name, listener));
  }
  private resize() {
    if (this.disposed) return;
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    this.renderer.setSize(width, height);
    this.finish.resize(width, height, this.renderer.getPixelRatio());
    const viewHeight = width < 600 ? 19 : 14;
    this.camera.left = (-viewHeight * width) / height / 2;
    this.camera.right = (viewHeight * width) / height / 2;
    this.camera.top = viewHeight / 2;
    this.camera.bottom = -viewHeight / 2;
    this.camera.updateProjectionMatrix();
    this.updateCamera();
    this.render();
  }
  private syncChunks() {
    const start = Math.floor(this.simulation.state.distance / CHUNK_LENGTH) - 2;
    for (const [index, chunk] of this.chunks) {
      if (index < start || index >= start + CHUNK_COUNT) {
        this.scene.remove(chunk.group);
        chunk.dispose();
        this.chunks.delete(index);
      }
    }
    for (let index = start; index < start + CHUNK_COUNT; index++) {
      if (this.chunks.has(index)) continue;
      const chunk = this.landscape.create(this.simulation.river, index);
      this.chunks.set(index, chunk);
      this.scene.add(chunk.group);
    }
  }
  private updateWorld() {
    const { river, state } = this.simulation,
      sample = river.sample(state.distance);
    const originX = sample.x + state.lateral,
      originY = sample.y;
    // Translate the light with the static world, so cached terrain/tree shadows
    // remain aligned while the floating origin follows the moving boat.
    const anchorIndex = Math.floor(state.distance / CHUNK_LENGTH);
    const anchorS = (anchorIndex + 0.5) * CHUNK_LENGTH;
    const anchor = river.sample(anchorS);
    const ax = anchor.x - originX,
      ay = anchor.y - originY,
      az = state.distance - anchorS;
    this.sunlight.position.set(-11 + ax, 24 + ay, 13 + az);
    this.sunlight.target.position.set(ax, ay, az);
    this.sunlight.updateMatrixWorld();
    this.sunlight.target.updateMatrixWorld();
    this.sunlight.shadow.updateMatrices(this.sunlight);
    if (anchorIndex !== this.shadowAnchor) {
      this.shadowAnchor = anchorIndex;
      this.renderer.shadowMap.needsUpdate = true;
    }
    for (const chunk of this.chunks.values()) {
      chunk.group.position.set(
        chunk.origin.x - originX,
        chunk.origin.y - originY,
        chunk.origin.z + state.distance,
      );
    }
    const tangent = river.tangent(state.distance);
    this.boat.position.set(
      0,
      0.23 + (this.motion.matches ? 0 : Math.sin(state.time * 2.2) * 0.026),
      0,
    );
    this.boat.rotation.set(
      Math.atan(tangent.y) * 0.75,
      -Math.atan(tangent.x) - state.heading,
      this.motion.matches ? 0 : Math.sin(state.time * 1.7) * 0.025 + state.sideways * 0.055,
    );
    let vertex = 0;
    for (const side of [-1, 1])
      for (let i = 0; i < 24; i++) {
        for (const edge of [0, 1]) {
          const behind = 0.75 + (i + edge) * 0.17,
            s = state.distance - behind,
            point = river.sample(s);
          this.wakePositions[vertex++] =
            point.x + state.lateral - originX + side * (0.18 + behind * 0.16);
          this.wakePositions[vertex++] = point.y - originY + 0.017;
          this.wakePositions[vertex++] = behind;
        }
      }
    this.wake.geometry.attributes.position.needsUpdate = true;
    this.wake.visible = this.phase !== "ready";
    this.landscape.waterMaterial.uniforms.uTime.value = state.time;
    if (state.time - this.lastStats > 0.3 || this.lastStats < 0) {
      const canvas = this.renderer.domElement;
      canvas.dataset.distance = state.distance.toFixed(3);
      canvas.dataset.speed = state.speed.toFixed(3);
      canvas.dataset.falls = String(state.falls);
      canvas.dataset.collisions = String(state.collisions);
      canvas.dataset.chunks = String(this.chunks.size);
      canvas.dataset.geometries = String(this.renderer.info.memory.geometries);
      this.lastStats = state.time;
    }
  }
  private updateCamera() {
    const radius = 23;
    this.camera.position.set(
      Math.sin(this.angle) * radius,
      radius / Math.sqrt(2),
      Math.cos(this.angle) * radius,
    );
    this.camera.lookAt(0, 0.1, -1.2);
    this.camera.updateMatrixWorld();
    this.renderer.domElement.dataset.orbit = this.angle.toFixed(4);
  }
  private render() {
    if (!this.disposed) this.finish.render();
  }
  private schedule() {
    if (this.frameId || this.disposed || document.hidden) return;
    this.frameId = requestAnimationFrame(this.frame);
  }
  private frame = (timestamp: number) => {
    this.frameId = 0;
    if (this.disposed || this.phase !== "running" || document.hidden) return;
    const elapsed = this.lastFrame ? (timestamp - this.lastFrame) / 1000 : 0;
    const dt = Math.min(0.5, elapsed);
    this.lastFrame = timestamp;
    if (elapsed > 0) {
      this.fpsFrames++;
      this.fpsElapsed += elapsed;
      if (this.fpsElapsed >= 1) {
        this.meter.textContent = `FPS ${(this.fpsFrames / this.fpsElapsed).toFixed(0)}`;
        this.fpsFrames = 0;
        this.fpsElapsed = 0;
      }
    }
    this.slowFrames = elapsed > 0.055 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames >= 6 && this.renderer.getPixelRatio() > 0.66) {
      this.renderer.setPixelRatio(Math.max(0.65, this.renderer.getPixelRatio() * 0.8));
      this.resize();
      this.slowFrames = 0;
    }
    const hits = this.simulation.state.collisions;
    this.simulation.advance(dt);
    if (this.simulation.state.collisions > hits) this.sound.impact();
    this.syncChunks();
    this.updateWorld();
    if (!this.dragging && !this.motion.matches) {
      this.angle += (0.028 + this.orbitVelocity) * dt;
      this.orbitVelocity *= Math.exp(-3.2 * dt);
    }
    this.updateCamera();
    this.sound.level(
      0.14 +
        Math.min(0.12, -this.simulation.river.sample(this.simulation.state.distance).slope * 0.09),
    );
    this.render();
    this.schedule();
  };
  launch() {
    this.phase = "running";
    this.meter.textContent = "FPS —";
    this.fpsFrames = this.fpsElapsed = 0;
    this.lastFrame = 0;
    this.onPhase(this.phase);
    this.schedule();
  }
  togglePause() {
    if (this.phase === "ready") return;
    this.phase = this.phase === "running" ? "paused" : "running";
    this.meter.textContent = this.phase === "paused" ? "FPS — · paused" : "FPS —";
    this.fpsFrames = this.fpsElapsed = 0;
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.lastFrame = 0;
    this.onPhase(this.phase);
    if (this.phase === "running") this.schedule();
    else this.sound.level(0);
  }
  newStream() {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.lastFrame = 0;
    this.lastStats = -1;
    for (const chunk of this.chunks.values()) {
      this.scene.remove(chunk.group);
      chunk.dispose();
    }
    this.chunks.clear();
    this.shadowAnchor = -Infinity;
    this.simulation = new BoatSimulation(crypto.getRandomValues(new Uint32Array(1))[0]);
    this.phase = "ready";
    this.meter.textContent = "FPS — · ready";
    this.fpsFrames = this.fpsElapsed = 0;
    this.sound.level(0);
    this.onPhase(this.phase);
    this.syncChunks();
    this.updateWorld();
    this.render();
  }
  async setSound(enabled: boolean) {
    await this.sound.enable(enabled);
    this.sound.level(this.phase === "paused" || document.hidden ? 0 : 0.14);
  }
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.observer.disconnect();
    for (const dispose of this.disposers) dispose();
    for (const chunk of this.chunks.values()) chunk.dispose();
    this.chunks.clear();
    this.boat.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
        object.geometry.dispose();
        if (Array.isArray(object.material))
          object.material.forEach((material) => material.dispose());
        else object.material.dispose();
      }
    });
    this.wake.geometry.dispose();
    (this.wake.material as THREE.Material).dispose();
    this.landscape.dispose();
    this.paperShadow.geometry.dispose();
    (this.paperShadow.material as THREE.Material).dispose();
    this.shadowTexture.dispose();
    this.finish.dispose();
    this.sound.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.meter.remove();
  }
}
