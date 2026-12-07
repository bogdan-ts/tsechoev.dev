import * as THREE from "three";
export function createWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float slope;
      attribute float foam;
      varying vec2 vUv;
      varying float vSlope;
      varying float vFoam;
      void main() {
        vUv = uv;
        vSlope = slope;
        vFoam = foam;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSlope;
      varying float vFoam;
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
        float cascade=smoothstep(0.12,0.7,vSlope);
        color+=vec3(0.11,0.23,0.23)*caustics*(0.2+mottling*0.55)*(1.0-cascade*0.95);
        float surface=sin(q.x*2.8+q.y*2.1+uTime*0.18)*0.5+0.5;
        float glint=pow(surface,26.0)*smoothstep(0.55,0.8,mottling);
        color=mix(color,vec3(0.67,0.88,0.83),glint*0.38);
        float shore=smoothstep(0.96,1.0,edge)*(0.4+0.6*noise2(vec2(vUv.x*18.0,vUv.y*2.0-uTime*0.4)));
        color=mix(color,vec3(0.78,0.92,0.83),shore*0.7);
        float flowing=noise2(vec2(vUv.x*24.0,vUv.y*1.7-uTime*2.2));
        float ribbons=smoothstep(0.38,0.76,flowing);
        color=mix(color,vec3(0.22,0.53,0.57),cascade*0.58);
        color=mix(color,vec3(0.72,0.89,0.87),cascade*(0.07+ribbons*0.40));
        float froth=noise2(vec2(vUv.x*32.0,vUv.y*5.0-uTime*1.2));
        float foamMask=vFoam*smoothstep(0.30,0.68,froth)*(0.65+0.35*sin(vUv.x*19.0+uTime*0.8));
        color=mix(color,vec3(0.80,0.93,0.90),foamMask*0.8);
        gl_FragColor=vec4(color,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
  });
}
