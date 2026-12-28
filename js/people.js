// الناس: مجسمات بهيكل عظمي، بنحدد اتجاه كل عضمة مباشرة (مشي، قعاد، تلويح)
import { THREE, V3, getJSON, getBin, clamp, lerp } from './core.js';
let meta, buf, geos = {}, fabricN;
const PAR = [];
const REST = {};
export async function loadPeople(fab) { fabricN = fab; [meta, buf] = await Promise.all([getJSON('models/people.json'), getBin('models/people-data.json')]); PAR.push(...meta.par); }
export const TYPES = ['m_young', 'm_student', 'm_mid', 'm_old', 'f_skirt', 'f_abaya', 'f_tunic', 'f_hair'];
function geo(k) {
  if (geos[k]) return geos[k];
  const m = meta.m[k], g = new THREE.BufferGeometry(), n = m.nv, F = (T, o, s, norm) => new THREE.BufferAttribute(new T(buf, o, n * s), s, norm);
  g.setAttribute('position', F(Float32Array, m.p, 3));
  g.setAttribute('normal', F(Int8Array, m.n, 3, true));
  g.setAttribute('skinIndex', F(Uint8Array, m.j, 4));
  g.setAttribute('skinWeight', F(Uint8Array, m.w, 4, true));
  g.setAttribute('part', F(Uint8Array, m.c, 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, m.i, m.ni), 1));
  g.boundingSphere = new THREE.Sphere(V3(0, .9, 0), 1.3);
  return geos[k] = g;
}
const SKIN = [0xc99872, 0xb98560, 0xd8ab86, 0x9c6b48, 0xc08d67], HAIR = [0x17110d, 0x1f1712, 0x2b1d14, 0x3c3836];
const TOP = [0xe8e6e0, 0x2f4a6b, 0x7a2b2b, 0x35503f, 0x222429, 0xb7a06f, 0x5d6d7e, 0x8a8f94, 0xa8562f, 0x4a3b5c];
const BOT = [0x26344a, 0x3a3c40, 0x1c1d20, 0x5a5144, 0x2c4260, 0x6d6656];
const HIJ = [0xd9c4b0, 0x8d5a63, 0x3f5873, 0x1b1b1f, 0xb8a7c4, 0x6d7f63, 0xe3ded6, 0x9a4b3c];
const GAL = [0xd8d4c8, 0x8d9299, 0x5b6066, 0xb9ad97, 0x4d5a68], ABA = [0x17171a, 0x1f2030, 0x2c1f26];
const pick = (a, r) => a[Math.floor(r() * a.length)];
function mat(pal, F, fem, must) {
  const m = new THREE.MeshStandardMaterial({ roughness: .86 });
  m.onBeforeCompile = s => {
    s.uniforms.pal = { value: pal }; s.uniforms.fc = { value: new THREE.Vector4(F[0], F[1], F[2], fem ? 1 : 0) }; s.uniforms.mus = { value: must ? 1 : 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 part; varying vec2 vPart; varying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart=vec2(part.x,part.y/200.); vRest=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPart; varying vec3 vRest; uniform vec3 pal[6]; uniform vec4 fc; uniform float mus;')
      .replace('#include <color_fragment>', `int pi=int(vPart.x+.5); vec3 pc=pal[pi]; float cloth=(pi==1||pi==2||pi==4)?1.:0.;
        diffuseColor.rgb*=pc*vPart.y;
        if(pi==0&&vRest.z>fc.y-.055&&vRest.y>fc.z-.03){ float ax=abs(vRest.x), ry=vRest.y-fc.x; float bt=clamp((ax-.012)/.037,0.,1.); float by=.0165+.0075*sin(bt*2.1)-.0015*fc.w, bh=mix(.0042,.0014,bt)*(1.-.32*fc.w); float br=smoothstep(bh+.0012,bh-.0008,abs(ry-by))*smoothstep(.009,.014,ax)*smoothstep(.051,.045,ax); br*=.8+.2*sin(vRest.x*2600.+vRest.y*900.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.012,.009),br*.88);
          float ld=smoothstep(.0135,.0100,abs(ry+.001))*smoothstep(.040,.030,abs(ax-.031)+.018); diffuseColor.rgb*=1.-.22*ld;
          vec2 lp=vec2(vRest.x/.0235,(vRest.y-fc.z)/.0085); float lk=smoothstep(1.1,.75,dot(lp,lp)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.50,.48),lk*(.55+.4*fc.w));
          { float mx=ax/.029, my=(vRest.y-fc.z-.0125+.007*mx*mx)/mix(.0052,.0022,clamp(mx,0.,1.)); float mk=mus*smoothstep(1.15,.7,abs(my))*smoothstep(1.,.86,mx); diffuseColor.rgb=mix(diffuseColor.rgb,pal[4]*(.7+.3*sin(vRest.x*2300.+vRest.y*500.)),mk*.92); }
          vec2 ck=vec2((ax-.042)/.022,(ry+.034)/.018); diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,.90,.87),smoothstep(1.2,.1,dot(ck,ck))*(.4+.4*fc.w)); }
        float wv=sin(vRest.x*900.)*sin(vRest.y*900.); diffuseColor.rgb*=1.+cloth*(.05*wv+.07*sin(vRest.y*31.+sin(vRest.x*23.)*2.));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=pi==0?.52:pi==5?.12:pi==3?.5:.9;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(pi==0) totalEmissiveRadiance+=diffuseColor.rgb*vec3(.05,.018,.01);');
  };
  m.customProgramCacheKey = () => 'person'; return m;
}
const Q = THREE.Quaternion, q0 = new Q(), q1 = new Q(), up = V3(0, 1, 0);
export class Person {
  constructor(type, r = Math.random) {
    this.type = type; const m = meta.m[type], f = type[0] === 'f';
    const c = h => new THREE.Color(h);
    const top = type === 'm_old' ? pick(GAL, r) : type === 'f_abaya' ? pick(ABA, r) : pick(TOP, r);
    this.pal = [c(pick(SKIN, r)), c(top), c(pick(BOT, r)), c(type === 'm_student' ? pick([0x23314a, 0x7a2323, 0x1d1d1d], r) : pick([0x15120f, 0x3b2a1e, 0xd8d8d8], r)), c(type.startsWith('f') && type !== 'f_hair' ? pick(HIJ, r) : type === 'm_old' ? 0x9b9894 : pick(HAIR, r)), c(0xf2eee8)];
    if (type === 'm_mid') this.pal[4] = c(0x2a2522);
    this.bones = m.J.map((p, i) => { const b = new THREE.Bone(), a = PAR[i] < 0 ? [0, 0, 0] : m.J[PAR[i]]; b.position.set(p[0] - a[0], p[1] - a[1], p[2] - a[2]); return b; });
    this.rootY = m.J[0][1];
    this.bones.forEach((b, i) => { if (PAR[i] >= 0) this.bones[PAR[i]].add(b); });
    this.mesh = new THREE.SkinnedMesh(geo(type), mat(this.pal, m.F, f, type === 'm_mid' || type === 'm_old')); this.mesh.add(this.bones[0]);
    this.mesh.bind(new THREE.Skeleton(this.bones)); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.boundingSphere = new THREE.Sphere(V3(0, .9, 0), 1.6);
    this.obj = new THREE.Group(); this.obj.add(this.mesh); const s = .96 + r() * .08; this.obj.scale.setScalar(s);
    this.w = this.bones.map(() => new Q()); this.phase = r() * 9; this.female = f; this.lng = type === 'm_old' || type === 'f_skirt' || type === 'f_abaya';
    if (!REST[type]) {
      const d = (a, b) => V3(m.J[b][0] - m.J[a][0], m.J[b][1] - m.J[a][1], m.J[b][2] - m.J[a][2]);
      const l = REST[type] = { d: {}, len: {} };
      for (const [a, b] of [[4, 5], [5, 6], [7, 8], [8, 9], [10, 11], [11, 12], [13, 14], [14, 15]]) { const v = d(a, b); l.len[a] = v.length(); l.d[a] = v.normalize(); }
    }
    this.R = REST[type]; this.idle(0);
  }
  // اتجاه العضمة في فراغ الجسم
  aim(i, x, y, z) { q0.setFromUnitVectors(this.R.d[i], _v.set(x, y, z).normalize()); this.setW(i, q0); }
  setW(i, q) { this.w[i].copy(q); const p = PAR[i]; if (p >= 0) this.bones[i].quaternion.copy(q1.copy(this.w[p]).invert()).multiply(q); else this.bones[i].quaternion.copy(q); }
  rot(i, x, y, z) { q0.setFromEuler(_e.set(x, y, z)); const p = PAR[i]; if (p >= 0) q0.premultiply(this.w[p]); this.setW(i, q0); }
  // نسخة من غير راس ورقبة، لكاميرا السواق
  firstPerson() {
    const g = this.mesh.geometry, f = g.clone(), P = g.attributes.position, S = g.attributes.skinIndex, Wt = g.attributes.skinWeight, C = g.attributes.part, ix = g.index.array, out = [], J = meta.m[this.type].J, elbow = Math.abs(J[5][0]);
    const hb = [6, 9], drop = v => { for (let k = 0; k < 4; k++) if (hb.includes(S.getComponent(v, k)) && Wt.getComponent(v, k) > .5) return true; for (let k = 0; k < 4; k++) if (S.getComponent(v, k) === 3 && Wt.getComponent(v, k) > .02) return true; return C.getX(v) === 0 && Math.abs(P.getX(v)) < elbow; };
    for (let i = 0; i < ix.length; i += 3) if (!drop(ix[i]) && !drop(ix[i + 1]) && !drop(ix[i + 2])) out.push(ix[i], ix[i + 1], ix[i + 2]);
    f.setIndex(out); return f;
  }
  trunk(lean = 0, twist = 0, headY = 0, headX = 0) { this.rot(0, 0, 0, 0); this.rot(1, lean * .5, twist * .5, 0); this.rot(2, lean * .5, twist * .5, 0); this.rot(3, -lean + headX, headY - twist, 0); }
  hands() { for (const i of [6, 9]) this.setW(i, this.w[i - 1]); }
  feet() { for (const i of [12, 15]) { this.setW(i, q0.identity()); } }
  walk(t, sp = 1.3) {
    const f = t * (2.4 + sp * 2.6) + this.phase, A = clamp(sp / 1.6, .3, 1.5) * (this.lng ? .32 : .5), s = Math.sin(f);
    this.bones[0].position.y = this.rootY + Math.abs(Math.cos(f)) * .025 - .02;
    this.trunk(.04, -s * .1, 0, 0);
    const leg = (a, b, k) => { const th = Math.sin(f + k) * A, kn = Math.max(0, Math.cos(f + k)) * A * 1.7 + .06; this.aim(a, 0, -Math.cos(th), Math.sin(th)); this.aim(b, 0, -Math.cos(th - kn), Math.sin(th - kn)); };
    leg(10, 11, 0); leg(13, 14, Math.PI); this.feet();
    const arm = (a, b, k, sd) => { const th = Math.sin(f + k) * A * .8; this.aim(a, sd * .17, -Math.cos(th), Math.sin(th)); this.aim(b, sd * .08, -Math.cos(th + .3), Math.sin(th + .3)); };
    arm(4, 5, Math.PI, 1); arm(7, 8, 0, -1); this.hands();
  }
  idle(t, wave = 0, look = 0) {
    const s = Math.sin(t * 1.1 + this.phase) * .03; this.bones[0].position.y = this.rootY;
    this.trunk(.02 + s * .4, s, look, 0);
    this.aim(10, .06, -1, .02); this.aim(11, .02, -1, -.03); this.aim(13, -.07, -1, .03); this.aim(14, -.02, -1, -.02); this.feet();
    this.aim(4, .2, -1, .02 + s); this.aim(5, .06, -1, .2);
    if (wave > 0) { const w = Math.sin(t * 9) * .3; this.aim(7, lerp(-.2, -.75, wave), lerp(-1, .25, wave), lerp(.02, .55, wave)); this.aim(8, lerp(-.06, -.25 + w, wave), lerp(-1, 1, wave), .25); }
    else { this.aim(7, -.2, -1, .02 - s); this.aim(8, -.06, -1, .2); }
    this.hands();
  }
  // دخول وخروج من الباب: k من واقف (0) لقاعد (1)، وbend انحناءة الضهر
  enter(t, k, bend) {
    const f = t * 7 + this.phase, A = .42 * (1 - k), L = this.low, m = (a, b) => a + (b - a) * k; this.bones[0].position.y = this.rootY; this.trunk(m(.05, -.1) + bend, 0, 0, -bend * .55);
    for (const [a, b, s, q] of [[10, 11, 1, 0], [13, 14, -1, Math.PI]]) { const th = Math.sin(f + q) * A, kn = Math.max(0, Math.cos(f + q)) * A * 1.8; this.aim(a, s * .1, m(-1, L ? .28 : -.08), m(th, 1)); this.aim(b, s * .02, m(-1, L ? -.72 : -1), m(th - kn, L ? .6 : .05)); } this.feet();
    for (const [a, b, s] of [[4, 5, 1], [7, 8, -1]]) { this.aim(a, s * .18, -1, m(.35, .22)); this.aim(b, -s * .15, m(-.6, -.32), 1); } this.hands();
  }
  sit(t = 0, look = 0) {
    this.bones[0].position.y = this.rootY; this.trunk(-.1 + Math.sin(t + this.phase) * .012, 0, look, .04);
    for (const [a, b, s] of [[10, 11, 1], [13, 14, -1]]) { this.aim(a, s * .13, this.low ? .28 : -.08, 1); this.aim(b, s * .02, this.low ? -.72 : -1, this.low ? .6 : .05); } this.feet();
    for (const [a, b, s] of [[4, 5, 1], [7, 8, -1]]) { this.aim(a, s * .16, -1, .22); this.aim(b, -s * .22, -.32, 1); } this.hands();
  }
  // إيد توصل لنقطة (السواق ماسك الدركسيون)
  reach(a, tx, ty, tz) {
    const b = a + 1, L1 = this.R.len[a], L2 = this.R.len[b], S = this.bones[a].getWorldPosition(_a); this.mesh.worldToLocal(S);
    const d = _b.set(tx, ty, tz).sub(S), D = Math.min(d.length(), (L1 + L2) * .995); d.normalize();
    const x = (D * D + L1 * L1 - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
    const pole = _c.set(a === 4 ? .75 : -.75, -1, -.1); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const e = d.clone().multiplyScalar(x).addScaledVector(pole, h), w = d.clone().multiplyScalar(D).sub(e);
    this.aim(a, e.x, e.y, e.z); this.aim(b, w.x, w.y, w.z); this.setW(a + 2, this.w[b]); this.mesh.updateMatrixWorld(true);
  }
}
const _v = V3(), _e = new THREE.Euler(), _a = V3(), _b = V3(), _c = V3();
export const randType = r => pick(['m_young', 'm_young', 'm_student', 'm_mid', 'm_mid', 'm_old', 'f_skirt', 'f_skirt', 'f_abaya', 'f_tunic', 'f_tunic', 'f_hair'], r);
