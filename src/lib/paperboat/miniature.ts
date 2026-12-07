import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export class MiniatureFinish {
  private readonly composer: EffectComposer;
  private readonly tilt: ShaderPass;
  private readonly output = new OutputPass();
  private readonly environment: THREE.WebGLRenderTarget;
  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    const studio = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.environment = pmrem.fromScene(studio, 0.05);
    scene.environment = this.environment.texture;
    scene.environmentIntensity = 0.48;
    studio.dispose();
    pmrem.dispose();
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
    this.composer = new EffectComposer(renderer, target);
    this.composer.addPass(new RenderPass(scene, camera));
    this.tilt = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, texel: { value: new THREE.Vector2(1, 1) } },
      vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 texel;
        varying vec2 vUv;
        void main(){
          float mask = smoothstep(0.17,0.49,abs(vUv.y-0.51));
          vec2 offset = texel * mask * 3.2;
          vec4 color = texture2D(tDiffuse,vUv) * 0.24;
          color += texture2D(tDiffuse,vUv+vec2(offset.x,0.0)) * 0.12;
          color += texture2D(tDiffuse,vUv-vec2(offset.x,0.0)) * 0.12;
          color += texture2D(tDiffuse,vUv+vec2(0.0,offset.y)) * 0.12;
          color += texture2D(tDiffuse,vUv-vec2(0.0,offset.y)) * 0.12;
          color += texture2D(tDiffuse,vUv+offset) * 0.07;
          color += texture2D(tDiffuse,vUv-offset) * 0.07;
          color += texture2D(tDiffuse,vUv+vec2(offset.x,-offset.y)) * 0.07;
          color += texture2D(tDiffuse,vUv+vec2(-offset.x,offset.y)) * 0.07;
          gl_FragColor=color;
        }
      `,
    });
    this.composer.addPass(this.tilt);
    this.composer.addPass(this.output);
  }
  resize(width: number, height: number, ratio: number) {
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(width, height);
    this.tilt.uniforms.texel.value.set(1 / (width * ratio), 1 / (height * ratio));
  }
  render() {
    this.composer.render();
  }
  dispose() {
    this.tilt.dispose();
    this.output.dispose();
    this.composer.dispose();
    this.environment.dispose();
  }
}

export function shadowTexture() {
  const size = 48,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = ((x + 0.5) / size) * 2 - 1,
        dy = ((y + 0.5) / size) * 2 - 1;
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(Math.max(0, Math.exp(-(dx * dx + dy * dy) * 3.5) - 0.03) * 255);
    }
  const texture = new THREE.DataTexture(data, size, size);
  texture.needsUpdate = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}
