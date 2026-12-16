import * as THREE from "three";
import { selectFollowLeader } from "./camera";
import { BOAT_PALETTE } from "./config";
import { writeWake } from "./wake";
import { BoatRace } from "./race";
import { createPaperBoat } from "./boat";
import { Landscape, CHUNK_COUNT, CHUNK_LENGTH, type RiverChunk } from "./landscape";
import { createWaterMaterial } from "./water";
import { PaperboatMusic } from "./music";
import { StreamSound } from "./sound";
import { MiniatureFinish, shadowTexture } from "./miniature";

export type RaceView = Readonly<{
  order: readonly number[];
  ids: readonly number[];
  gaps: readonly number[];
  followed: number | null;
}>;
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
  private readonly music: PaperboatMusic;
  private audioRequest = 0;
  private readonly observer: ResizeObserver;
  private readonly motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private race: BoatRace;
  private followed: number | null = null;
  private cameraBoat = 0;
  private viewDistance = 0;
  private viewLateral = 0;
  private cameraMoving = false;
  private readonly fleet: Array<{
    boat: THREE.Group;
    shadow: THREE.Mesh;
    wake: THREE.LineSegments;
    positions: Float32Array;
  }> = [];
  private get simulation() {
    return this.race.boats[this.followed ?? this.cameraBoat];
  }
  private phase: Phase = "ready";
  private frameId = 0;
  private lastFrame = 0;
  private slowFrames = 0;
  private lastStats = -1;
  private disposed = false;
  private angle = 0.62;
  private orbitVelocity = 0;
  private dragging = false;
  private pointerId: number | null = null;
  private pointerX = 0;
  private pointerTime = 0;
  private readonly disposers: Array<() => void> = [];
  private readonly wake: THREE.LineSegments;
  private readonly wakeSamples = new Float64Array(75);
  private readonly wakePositions = new Float32Array(2 * 24 * 2 * 3);

  constructor(
    private readonly host: HTMLElement,
    private readonly onPhase: (phase: Phase) => void,
    private readonly onError: (message: string) => void,
    seed: number,
    private readonly onRace: (view: RaceView) => void = () => {},
    onAudioError: (message: string) => void = () => {},
    onTrack: (title: string) => void = () => {},
  ) {
    this.race = new BoatRace(seed);
    this.music = new PaperboatMusic((message) => {
      this.audioRequest++;
      void this.sound.enable(false);
      onAudioError(message);
    }, onTrack);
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
      "A paper boat on an endless stream. Drag to rotate the view; Space to launch or pause.",
    );
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    const instructions = host.dataset.instructionsId;
    if (instructions) canvas.setAttribute("aria-describedby", instructions);
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";
    this.host.append(canvas);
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
    this.fleet.push({
      boat: this.boat,
      shadow: this.paperShadow,
      wake: this.wake,
      positions: this.wakePositions,
    });
    for (const palette of BOAT_PALETTE.slice(1)) {
      const boat = createPaperBoat(palette.hull),
        shadow = this.paperShadow.clone(),
        wake = this.wake.clone();
      wake.geometry = this.wake.geometry.clone();
      const positions = new Float32Array(this.wakePositions.length);
      wake.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      this.fleet.push({ boat, shadow, wake, positions });
      this.scene.add(boat, shadow, wake);
    }
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.listen(canvas, "pointerdown", (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || this.pointerId !== null) return;
      this.pointerId = event.pointerId;
      this.dragging = true;
      canvas.style.cursor = "grabbing";
      this.pointerX = event.clientX;
      this.pointerTime = event.timeStamp;
      this.orbitVelocity = 0;
      canvas.setPointerCapture(event.pointerId);
    });
    this.listen(canvas, "pointermove", (event: PointerEvent) => {
      if (!this.dragging || event.pointerId !== this.pointerId) return;
      const delta = Math.max(-35, Math.min(35, event.clientX - this.pointerX));
      this.pointerX = event.clientX;
      const elapsed = Math.max(
        1 / 120,
        Math.min(0.05, (event.timeStamp - this.pointerTime) / 1000),
      );
      this.pointerTime = event.timeStamp;
      const turn = Math.max(-1.8 * elapsed, Math.min(1.8 * elapsed, delta * 0.006));
      this.angle -= turn;
      this.orbitVelocity = (-turn / elapsed) * 0.12;
      this.updateCamera();
      if (this.phase !== "running") this.render();
    });
    const release = (event: PointerEvent) => {
      if (event.pointerId !== this.pointerId) return;
      this.pointerId = null;
      this.dragging = false;
      canvas.style.cursor = "grab";
    };
    this.listen(canvas, "pointerup", release);
    this.listen(canvas, "pointercancel", release);
    this.listen(canvas, "lostpointercapture", release);
    this.listen(canvas, "keydown", (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) {
          if (this.phase === "ready") this.launch();
          else this.togglePause();
        }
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
      void this.setSound(false);
      this.onError("The 3D view was interrupted. Reload the stream to continue.");
    });
    this.listen(document, "visibilitychange", () => {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
      this.lastFrame = 0;
      if (!document.hidden && (this.phase === "running" || this.cameraMoving)) this.schedule();
    });
    this.updateView(0, true);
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
    const start = Math.floor(this.viewDistance / CHUNK_LENGTH) - 2;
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
      sample = river.sample(this.viewDistance);
    const originX = sample.x + this.viewLateral,
      originY = sample.y;
    // Translate the light with the static world, so cached terrain/tree shadows
    // remain aligned while the floating origin follows the moving boat.
    const anchorIndex = Math.floor(this.viewDistance / CHUNK_LENGTH);
    const anchorS = (anchorIndex + 0.5) * CHUNK_LENGTH;
    const anchor = river.sample(anchorS);
    const ax = anchor.x - originX,
      ay = anchor.y - originY,
      az = this.viewDistance - anchorS;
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
        chunk.origin.z + this.viewDistance,
      );
    }

    for (let id = 0; id < this.fleet.length; id++) {
      const visual = this.fleet[id],
        racerIndex = this.race.boatIds.indexOf(id),
        racer = this.race.boats[racerIndex];
      const visible =
        !!racer && Math.abs(racer.state.distance - this.viewDistance) < CHUNK_LENGTH * 1.7;
      visual.boat.visible = visual.shadow.visible = visible;
      visual.wake.visible = visible && this.phase !== "ready";
      if (!racer || !visible) continue;
      const boatState = this.race.renderState(racerIndex),
        point = river.sample(boatState.distance),
        tangent = river.tangent(boatState.distance);
      const x = point.x + boatState.lateral - originX,
        y = point.y - originY,
        z = this.viewDistance - boatState.distance;
      visual.boat.position.set(
        x,
        y + 0.23 + (this.motion.matches ? 0 : Math.sin(boatState.time * 2.2 + id) * 0.026),
        z,
      );
      visual.boat.rotation.set(
        Math.atan(tangent.y) * 0.75,
        -Math.atan(tangent.x) - boatState.heading,
        this.motion.matches
          ? 0
          : Math.sin(boatState.time * 1.7 + id) * 0.025 + boatState.sideways * 0.055,
      );
      visual.shadow.position.set(x, y + 0.012, z);
      visual.shadow.rotation.z = visual.boat.rotation.y;
      writeWake(
        river,
        boatState.distance,
        boatState.lateral,
        originX,
        originY,
        this.viewDistance,
        visual.positions,
        this.wakeSamples,
      );
      visual.wake.geometry.attributes.position.needsUpdate = true;
    }
    this.landscape.waterMaterial.uniforms.uTime.value = state.time;
    if (state.time - this.lastStats > 0.3 || this.lastStats < 0) {
      const canvas = this.renderer.domElement;
      canvas.dataset.boats = String(this.race.boats.length);
      canvas.dataset.racers = JSON.stringify(
        this.race.boats.map((boat) => ({
          distance: boat.state.distance,
          lateral: boat.state.lateral,
        })),
      );
      this.reportRace();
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
    if (this.disposed || (this.phase !== "running" && !this.cameraMoving) || document.hidden)
      return;
    const elapsed = this.lastFrame ? (timestamp - this.lastFrame) / 1000 : 0;
    const dt = Math.min(0.5, elapsed);
    this.lastFrame = timestamp;
    if (this.phase !== "running") {
      this.updateView(dt, this.motion.matches);
      this.syncChunks();
      this.updateWorld();
      this.updateCamera();
      this.render();
      if (this.cameraMoving) this.schedule();
      else this.lastFrame = 0;
      return;
    }
    this.slowFrames = elapsed > 0.055 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames >= 6 && this.renderer.getPixelRatio() > 0.66) {
      this.renderer.setPixelRatio(Math.max(0.65, this.renderer.getPixelRatio() * 0.8));
      this.resize();
      this.slowFrames = 0;
    }
    const hits = this.simulation.state.collisions;
    this.race.advance(dt);
    this.updateView(dt);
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
    if (this.disposed) return;
    this.phase = "running";
    this.lastFrame = 0;
    this.onPhase(this.phase);
    this.schedule();
  }
  togglePause() {
    if (this.disposed || this.phase === "ready") return;
    this.phase = this.phase === "running" ? "paused" : "running";
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.lastFrame = 0;
    this.onPhase(this.phase);
    if (this.phase === "running") this.schedule();
  }
  newStream() {
    if (this.disposed) return;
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
    this.race = new BoatRace(crypto.getRandomValues(new Uint32Array(1))[0]);
    this.followed = null;
    this.cameraBoat = 0;
    this.updateView(0, true);
    this.phase = "ready";
    this.sound.level(0.14);
    this.onPhase(this.phase);
    this.syncChunks();
    this.updateWorld();
    this.render();
  }
  private updateView(dt: number, reset = false) {
    if (this.followed === null)
      this.cameraBoat = selectFollowLeader(this.cameraBoat, this.race.boats);
    const state = reset
        ? this.simulation.state
        : this.race.renderState(this.followed ?? this.cameraBoat),
      blend = reset ? 1 : 1 - Math.exp(-3 * dt);
    this.viewDistance += (state.distance - this.viewDistance) * blend;
    this.viewLateral += (state.lateral - this.viewLateral) * blend;
    this.cameraMoving =
      Math.abs(state.distance - this.viewDistance) + Math.abs(state.lateral - this.viewLateral) >
      0.005;
    this.renderer.domElement.dataset.viewDistance = this.viewDistance.toFixed(5);
    this.renderer.domElement.dataset.viewLateral = this.viewLateral.toFixed(5);
  }
  private reportRace() {
    const order = this.race.order,
      leader = this.race.boats[order[0]].state.distance;
    this.onRace({
      order,
      ids: [...this.race.boatIds],
      gaps: this.race.boats.map((boat) => Math.max(0, leader - boat.state.distance)),
      followed: this.followed,
    });
  }
  addBoat() {
    if (this.phase === "ready" || this.disposed) return false;
    const added = this.race.addBoat();
    this.lastStats = -1;
    this.updateWorld();
    if (this.phase !== "running") this.render();
    return added;
  }
  removeBoat(index: number) {
    if (this.disposed || !this.race.removeBoat(index)) return;
    if (this.followed === index) this.followed = null;
    else if (this.followed !== null && this.followed > index) this.followed--;
    if (this.cameraBoat > index) this.cameraBoat--;
    this.cameraBoat = Math.min(this.cameraBoat, this.race.boats.length - 1);
    this.followBoat(this.followed);
  }
  followBoat(id: number | null) {
    if (this.disposed) return;
    if (id !== null && !this.race.boats[id]) return;
    this.followed = id;
    this.cameraMoving = !this.motion.matches;
    if (this.motion.matches) this.updateView(0, true);
    if (this.phase !== "running") this.lastFrame = 0;
    this.lastStats = -1;
    this.syncChunks();
    this.updateWorld();
    this.updateCamera();
    this.render();
    this.schedule();
  }
  setVolume(value: number) {
    if (this.disposed) return;
    this.sound.setVolume(value);
    this.music.setVolume(value);
  }
  async setSound(enabled: boolean) {
    if (this.disposed) return;
    const request = ++this.audioRequest;
    try {
      await Promise.all([this.sound.enable(enabled), this.music.enable(enabled)]);
    } catch (error) {
      if (request !== this.audioRequest) return;
      await this.sound.enable(false);
      await this.music.enable(false);
      throw error;
    }
    if (request !== this.audioRequest || this.disposed) return;
    this.sound.level(0.14);
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.audioRequest++;
    this.music.dispose();
    this.sound.dispose();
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
    for (const visual of this.fleet.slice(1)) {
      visual.boat.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          if (Array.isArray(object.material))
            object.material.forEach((material) => material.dispose());
          else object.material.dispose();
        }
      });
      visual.wake.geometry.dispose();
    }
    this.wake.geometry.dispose();
    (this.wake.material as THREE.Material).dispose();
    this.landscape.dispose();
    this.paperShadow.geometry.dispose();
    (this.paperShadow.material as THREE.Material).dispose();
    this.shadowTexture.dispose();
    this.sunlight.shadow.dispose();
    this.finish.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
