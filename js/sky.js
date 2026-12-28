// السما: صور HDR حقيقية مضغوطة، وبتدي إضاءة وانعكاسات للمشهد كله
import { THREE, V3, loadTex, U } from './core.js';
export const SKIES = {
  day: { u: .595, el: 47.9, sun: 0xfff1dc, I: 4.2, env: 1, fog: 0xb9cbe0, fd: .00024, exp: .84 },
  sunset: { u: .5999, el: 6.6, sun: 0xffa25c, I: 3.6, env: .85, fog: 0xd9a98a, fd: .00034, exp: .82 },
  night: { u: .7827, el: 50, sun: 0xa9c0ee, I: 1.25, env: .10, fog: 0x1c2b45, fd: .0005, exp: 1.3 },
  nightrain: { tex: 'night', u: .7827, el: 50, sun: 0x9db2d8, I: 1.0, env: .10, fog: 0x27324a, fd: .0010, exp: 1.35 },
  storm: { u: .58, el: 40, sun: 0xc3d0de, I: .9, env: .85, fog: 0x8d99a5, fd: .0011, exp: .9 },
};
const frag = `varying vec3 vD; uniform sampler2D a,a2; uniform float mul,gr,mul2,rot2,k2; uniform vec3 fogC,tint,tint2; uniform float rot;
vec3 smp(sampler2D t,vec3 d,float rot,float mul,vec3 tint){ float u=atan(d.x,-d.z)/6.2831853+.5+rot; float v=acos(clamp(d.y,-1.,1.))/3.14159265;
 vec2 uv=vec2(fract(u),1.-min(v/.53,.9425)); vec4 e=textureGrad(t,uv,dFdx(vec2(d.x,d.y))*.16,dFdy(vec2(d.x,d.y))*.3); vec3 c=e.rgb*e.rgb; c=c/max(1.-c,.045); return min(c*mul,vec3(7.))*tint; }
void main(){ vec3 d=normalize(vD); vec3 c=smp(a,d,rot,mul,tint); if(k2>0.) c=mix(c,smp(a2,d,rot2,mul2,tint2),k2);
 float h=smoothstep(.10,-.01,d.y); c=mix(c,fogC,h*gr); gl_FragColor=vec4(c,1.); }`;
export async function makeSky(renderer, scene) {
  const T = {}; await Promise.all(Object.keys(SKIES).filter(k => !SKIES[k].tex).map(async k => { const t = await loadTex('sky_' + k, false); t.wrapT = THREE.ClampToEdgeWrapping; T[k] = t; }));
  const mat = new THREE.ShaderMaterial({ uniforms: { a: { value: T.day }, mul: { value: 1 }, gr: { value: .8 }, fogC: { value: new THREE.Color() }, tint: { value: new THREE.Color(1, 1, 1) }, rot: { value: 0 }, a2: { value: T.day }, mul2: { value: 1 }, rot2: { value: 0 }, k2: { value: 0 }, tint2: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.).xyzz*1.; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position.z=gl_Position.w*.99999; }', fragmentShader: frag, side: THREE.BackSide, depthWrite: false, toneMapped: true, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), mat); mesh.frustumCulled = false; mesh.renderOrder = -10; scene.add(mesh);
  const pm = new THREE.PMREMGenerator(renderer), s2 = new THREE.Scene(), m2 = new THREE.Mesh(mesh.geometry, mat); s2.add(m2);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 32).rotateX(-Math.PI / 2).translate(0, -9, 0), new THREE.MeshBasicMaterial({ color: 0x55534f })); s2.add(ground);
  const cache = {}; scene.fog = new THREE.FogExp2(0xffffff, .0003);
  // كل جو ليه ثوابته، والانتقال بينهم بيحصل بالتدريج
  const want = { day: -1.25, sunset: -1.02, night: -.5, nightrain: -.5, storm: -.9 }, uni = mat.uniforms, P = {};
  for (const k in SKIES) { const c = SKIES[k], n = k.startsWith('night'), el = c.el * Math.PI / 180, az = want[k]; P[k] = { t: T[c.tex || k], mul: k === 'nightrain' ? .13 : n ? .30 : k === 'day' ? 1.2 : 1, tint: new THREE.Color(k === 'nightrain' ? 0x8a93a8 : n ? 0x6f8fd0 : k === 'sunset' ? 0xffd9b4 : 0xffffff), rot: c.u - .5 - want[k] / 6.2831853, gr: k === 'day' ? .55 : .8, fog: new THREE.Color(c.fog), sunC: new THREE.Color(c.sun), dir: V3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), night: n ? 1 : k === 'sunset' ? .45 : k === 'storm' ? .3 : 0, I: c.I, exp: c.exp, fd: c.fd }; }
  const put = (p, s) => { uni['a' + s].value = p.t; uni['mul' + s].value = p.mul; uni['rot' + s].value = p.rot; uni['tint' + s].value.copy(p.tint); };
  const env = k => { if (!cache[k]) { const f = uni.fogC.value.clone(), g0 = uni.gr.value, k2 = uni.k2.value, a = ['a', 'mul', 'rot'].map(q => uni[q].value), tn = uni.tint.value.clone(); put(P[k], ''); uni.k2.value = 0; uni.fogC.value.copy(P[k].fog); uni.gr.value = P[k].gr; ground.material.color.set({ day: 0x6d6a64, sunset: 0x5a463c, night: 0x07080b, nightrain: 0x07080b, storm: 0x4a4d50 }[k]); cache[k] = pm.fromScene(s2, 0, .1, 200).texture; ground.visible = false; cache[k + '2'] = pm.fromScene(s2, 0, .1, 200).texture; ground.visible = true;['a', 'mul', 'rot'].forEach((q, i) => { uni[q].value = a[i]; }); uni.tint.value.copy(tn); uni.k2.value = k2; uni.fogC.value.copy(f); uni.gr.value = g0; } scene.environment = cache[k]; sky.water = cache[k + '2']; scene.environmentIntensity = k.startsWith('night') ? 1.6 : 1; };
  const sky = { sun: V3(), sunC: new THREE.Color(), I: 1, exp: 1, mesh, name: '', to: '', k: 1, env,
    set(k) { sky.name = sky.to = k; sky.k = 1; const p = P[k]; put(p, ''); uni.k2.value = 0; env(k); sky.mix(p, p, 0); },
    fade(k) { if (k === sky.to || sky.k < 1) return false; sky.to = k; sky.k = 0; sky.sw = false; put(P[k], '2'); return true; },
    mix(a, b, t) { const L = THREE.MathUtils.lerp, dip = a === b ? 1 : 1 - .85 * Math.sin(Math.PI * t) * (a.dir.distanceTo(b.dir) > .1 ? 1 : 0); scene.fog.color.copy(a.fog).lerp(b.fog, t); scene.fog.density = L(a.fd, b.fd, t); uni.fogC.value.copy(scene.fog.color); uni.gr.value = L(a.gr, b.gr, t); sky.sun.copy(t < .5 ? a.dir : b.dir); sky.sunC.copy(a.sunC).lerp(b.sunC, t); sky.I = L(a.I, b.I, t) * dip; sky.exp = L(a.exp, b.exp, t); U.night.value = L(a.night, b.night, t); },
    step(dt) { if (sky.k >= 1) return false; sky.k = Math.min(1, sky.k + dt / 14); const t = sky.k * sky.k * (3 - 2 * sky.k), a = P[sky.name], b = P[sky.to]; uni.k2.value = t; sky.mix(a, b, t); if (t > .5 && !sky.sw) { sky.sw = true; env(sky.to); } if (sky.k >= 1) sky.set(sky.to); return true; },
  };
  return sky;
}
