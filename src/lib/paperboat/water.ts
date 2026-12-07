import * as THREE from "three";
export function createWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float slope;
      varying vec2 vUv;
      varying float vSlope;
      void main() {
        vUv = uv;
        vSlope = slope;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSlope;
      void main() {
        float edge = abs(vUv.x - 0.5) * 2.0;
        float wave = sin(vUv.y * 1.7 + sin(vUv.x * 23.0) * 0.7 - uTime * 1.3);
        float smallWave = sin(vUv.y * 6.5 + vUv.x * 71.0 - uTime * 3.2);
        vec3 deep = vec3(0.07, 0.22, 0.21);
        vec3 shallow = vec3(0.22, 0.42, 0.30);
        vec3 color = mix(deep, shallow, pow(edge, 2.0) * 0.76);
        color += wave * 0.026 + smallWave * 0.009;
        float ribbon = sin(vUv.x * 180.0 + sin(vUv.y * 0.6 - uTime * 0.3) * 0.35);
        float segmentMask = smoothstep(0.1, 0.85, sin(vUv.y * 0.8 - uTime * 0.9 + floor(vUv.x * 28.0) * 7.1));
        float line = smoothstep(0.97, 0.999, ribbon) * segmentMask;
        color = mix(color, vec3(0.65, 0.82, 0.69), line * 0.14);
        float foam = smoothstep(0.25, 0.85, vSlope);
        float streak = 0.5 + 0.5 * sin(vUv.x * 140.0 + smallWave * 0.7 + uTime * 1.8);
        color = mix(color, vec3(0.87, 0.93, 0.84), foam * (0.48 + 0.42 * streak));
        color = mix(color, vec3(0.80, 0.85, 0.65), smoothstep(0.97, 1.0, edge) * 0.54);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
  });
}
