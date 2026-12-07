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
      float hash21(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float noise2(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash21(i),hash21(i+vec2(1.0,0.0)),f.x),mix(hash21(i+vec2(0.0,1.0)),hash21(i+vec2(1.0,1.0)),f.x),f.y);
      }
      void main() {
        float edge=abs(vUv.x-0.5)*2.0;
        vec2 p=vec2(vUv.x*8.0,vUv.y*0.68-uTime*0.26);
        vec2 warp=vec2(noise2(p*0.7+uTime*0.04),noise2(p*0.7+vec2(8.7,2.1)))-0.5;
        vec2 q=p+warp*0.9;
        float mottling=noise2(q*1.6)*0.6+noise2(q*3.8)*0.4;
        vec3 deep=vec3(0.025,0.19,0.30);
        vec3 shallow=vec3(0.12,0.43,0.43);
        vec3 color=mix(deep,shallow,0.18+edge*edge*0.63+mottling*0.19);
        float net=abs(sin(q.x*4.3+sin(q.y*3.1))+sin(q.y*4.5+sin(q.x*2.7)));
        float caustics=1.0-smoothstep(0.02,0.17,net);
        color+=vec3(0.11,0.23,0.23)*caustics*(0.2+mottling*0.55);
        float surface=sin(q.x*2.8+q.y*2.1+uTime*0.18)*0.5+0.5;
        float glint=pow(surface,26.0)*smoothstep(0.55,0.8,mottling);
        color=mix(color,vec3(0.67,0.88,0.83),glint*0.38);
        float shore=smoothstep(0.96,1.0,edge)*(0.4+0.6*noise2(vec2(vUv.x*18.0,vUv.y*2.0-uTime*0.4)));
        color=mix(color,vec3(0.78,0.92,0.83),shore*0.7);
        float cascade=smoothstep(0.25,0.85,vSlope);
        float streak=0.5+0.5*sin(vUv.x*120.0+noise2(q*3.0)*2.0-uTime*3.0);
        color=mix(color,vec3(0.80,0.94,0.89),cascade*(0.45+0.42*streak));
        gl_FragColor=vec4(color,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
  });
}
