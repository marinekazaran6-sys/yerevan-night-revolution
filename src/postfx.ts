import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { TAARenderPass } from 'three/addons/postprocessing/TAARenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { presets, type Quality } from './settings';
export function postFX(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, quality: Quality) { const p = presets[quality], composer = new EffectComposer(renderer); if (p.taa) {
    const taa = new TAARenderPass(scene, camera);
    taa.sampleLevel = 1;
    taa.accumulate = false;
    composer.addPass(taa);
}
else
    composer.addPass(new RenderPass(scene, camera)); if (p.ssao) {
    const ao = new SSAOPass(scene, camera, innerWidth, innerHeight);
    ao.kernelRadius = 4;
    ao.minDistance = .005;
    ao.maxDistance = .12;
    composer.addPass(ao);
} if (p.bloom)
    composer.addPass(new UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), .32, .45, .85)); const film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, speed: { value: 0 }, blur: { value: p.blur ? 1 : 0 } }, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: `uniform sampler2D tDiffuse;uniform float speed;uniform float blur;varying vec2 vUv;void main(){vec2 d=vUv-.5;float edge=length(d);vec2 shift=d*0.002*speed;vec3 c=vec3(texture2D(tDiffuse,vUv+shift).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-shift).b);for(int i=1;i<=4;i++){float f=float(i)/4.;c+=texture2D(tDiffuse,vUv-d*f*.018*speed*blur).rgb*.15*blur;}c/=1.+.6*blur;gl_FragColor=vec4(c*(1.-.35*smoothstep(.24,.72,edge)),1.);}` }); composer.addPass(film); composer.addPass(new OutputPass()); return { render(speed: number) { film.uniforms.speed.value = Math.min(1, speed / 200); composer.render(); }, resize(w: number, h: number) { composer.setSize(w, h); } }; }
