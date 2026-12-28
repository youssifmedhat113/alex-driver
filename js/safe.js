// حماية الصورة: قيمة واحدة غلط (NaN) من الشيدر كانت بتتنشر مع التوهج وتسوّد الشاشة كلها
import { THREE } from './core.js'; import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const C = THREE.ShaderChunk; C.normal_fragment_begin = C.normal_fragment_begin.replaceAll('normalize( vNormal )', 'normalize( vNormal + vec3( 0., 0., 1e-6 ) )');
export const cleanPass = () => new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse;
  bool bad(float v){ return (floatBitsToUint(v)&0x7f800000u)==0x7f800000u; }
  void main(){ vec4 c=texture2D(tDiffuse,vUv); if(bad(c.r)||bad(c.g)||bad(c.b)){ vec2 p=1./vec2(textureSize(tDiffuse,0)); c=vec4(0.); float n=0.; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++){ vec4 q=texture2D(tDiffuse,vUv+vec2(x,y)*p); if(!(bad(q.r)||bad(q.g)||bad(q.b))){ c+=q; n+=1.; } } c/=max(n,1.); } gl_FragColor=vec4(clamp(c.rgb,0.,80.),1.); }` });
// حسابات الظل الناعم: الجذر وacos بياخدوا قيم أكبر من 1 بشعرة على كروت الشاشة الحقيقية
export function safeAO(g) { const m = g.gtaoMaterial; m.fragmentShader = m.fragmentShader.replace('vec2 sinHorizons = sqrt(', 'cosHorizons = clamp(cosHorizons, -1., 1.); vec2 sinHorizons = sqrt(').replace('normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent))', 'normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent) + vec3(1e-6))').replace('return normalize(textureLod(tNormal, uv, 0.).rgb);', 'return normalize(textureLod(tNormal, uv, 0.).rgb + vec3(1e-6));'); m.needsUpdate = true; }
// لو الشاشة طلعت سودة رغم كده: جرّب الرسم العادي، ولو هو سليم ارجع له
export function guard(R, plain, off) {
  const gl = R.getContext(), px = new Uint8Array(4 * 16), P = [[.5, .3], [.2, .5], [.8, .5], [.5, .8], [.35, .65], [.65, .15]]; let t = 40, hits = 0;
  const dark = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; for (const [x, y] of P) { gl.readPixels(x * w | 0, y * h | 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let i = 0; i < 64; i++) if (i % 4 < 3 && px[i] > 5) return false; } return true; };
  return () => { if (--t > 0) return; t = 150; if (!dark()) { hits = 0; return; } t = 10; if (++hits < 2) return; hits = 0; t = 150; R.setRenderTarget(null); plain(); if (!dark()) off(); };
}
