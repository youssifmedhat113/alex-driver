// العربيات: هيكل الميكروباص الأساسي بالكابينة، وعربيات الزحمة
import { LINE, KIND } from './career.js'; import { tukOut, tukIn, tukBar, busOut, busIn } from './more.js';
const TX = KIND === 'taxi', TK = KIND === 'tuk', BS = KIND === 'bus', MB = KIND === 'mb';
import { THREE, V3, getJSON, getBin, canvasTex, tex, Builder, M, softBox, mergeGeos, U, rng } from './core.js';
let meta, buf;
let handJ; export async function loadCars() { [meta, buf, handJ] = await Promise.all([getJSON('models/cars.json'), getBin('models/cars-data.json'), getJSON('models/hand.json')]); }
function part(car, k) {
  const e = meta[car][k], Z = car.endsWith('bus') ? 6000 : 8000; if (!e) return null; const [n, ni, p, no, ix] = e, g = new THREE.BufferGeometry();
  const P = new Int16Array(buf, p, n * 4), A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A[i * 3] = P[i * 4] / Z; A[i * 3 + 1] = P[i * 4 + 1] / Z; A[i * 3 + 2] = P[i * 4 + 2] / Z; }
  const N = new Int8Array(buf, no, n * 4), B = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) B[i * 3 + k] = N[i * 4 + k] / 127;
  g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('normal', new THREE.BufferAttribute(B, 3));
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(buf, ix, ni) : new Uint32Array(buf, ix, ni), 1)); return g;
}
const S = o => new THREE.MeshStandardMaterial(o);
export const MAT = {};
export function initCarMats() {
  Object.assign(MAT, {
    glass: S({ color: 0x0c1213, transparent: true, opacity: .55, roughness: .04, metalness: .1, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false }),
    wind: S({ color: 0x18201f, transparent: true, opacity: .2, roughness: .03, metalness: .1, envMapIntensity: 1.2, depthWrite: false }),
    dark: S({ color: 0x15181a, transparent: true, opacity: .82, roughness: .05, metalness: .2, envMapIntensity: 1.4 }),
    rubber: S({ color: 0x0d0d0e, roughness: .75 }), seam: S({ color: 0x060606, roughness: .9 }),
    plastic: S({ color: 0x1b1c1e, roughness: .62 }), chrome: S({ color: 0xd8dcde, roughness: .14, metalness: 1 }),
    rim: S({ color: 0xc9c8c2, roughness: .45, metalness: .35, side: THREE.DoubleSide }), steel: S({ color: 0x9ea2a4, roughness: .38, metalness: .9 }), tyre: S({ color: 0x141414, roughness: .92 }),
    lamp: S({ color: 0xdfe6ea, roughness: .08, metalness: .75, emissive: 0xfff0d0, emissiveIntensity: 0 }),
    tail: S({ color: 0x8e0b0b, roughness: .12, metalness: .1, emissive: 0xff1408, emissiveIntensity: .05 }),
    brake: S({ color: 0x8e0b0b, roughness: .12, metalness: .1, emissive: 0xff1408, emissiveIntensity: .05 }),
    amber: S({ color: 0xc86a10, roughness: .2, emissive: 0xff8a10, emissiveIntensity: 0 }),
  });
}
export function paintMat(color, clear = true) {
  return clear ? new THREE.MeshPhysicalMaterial({ color, roughness: .42, metalness: .0, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1 }) : S({ color, roughness: .3, metalness: .15 });
}
const F = "Lalezar, 'Cairo', sans-serif";
export function decal(w, h, draw, px = 256) {
  const t = canvasTex(Math.round(px * w / h), px, (g, W, H) => { g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; draw(g, W, H); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .35, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
}
export function plateTex(nums, letters, band = '#e8821e', word = 'أجرة') {
  return canvasTex(512, 256, (g, W, H) => {
    g.fillStyle = '#eceae2'; g.fillRect(0, 0, W, H); g.fillStyle = band; g.fillRect(0, 0, W, 78); g.fillStyle = '#111'; g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeRect(4, 4, W - 8, H - 8);
    g.textBaseline = 'middle'; g.font = "800 50px Cairo"; g.textAlign = 'left'; g.fillText('EGYPT', 26, 42); g.textAlign = 'right'; g.direction = 'rtl'; g.fillText('مصر', W - 26, 40); 
    g.textAlign = 'center'; g.font = "800 118px Cairo"; g.fillText(nums, W * .27, 168); g.fillRect(W / 2 - 3, 84, 6, 168); g.fillText(letters, W * .74, 158);
  });
}
let wheelGeo;
function wheelParts(simple) {
  const k = simple ? 's' : 'f'; wheelGeo ??= {}; if (wheelGeo[k]) return wheelGeo[k];
  const seg = simple ? 18 : 40, L = p => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(a[0], a[1])), seg).rotateZ(Math.PI / 2);
  const tyre = L([[.20, -.095], [.24, -.105], [.30, -.10], [.322, -.085], [.33, -.06], [.33, .06], [.322, .085], [.30, .10], [.24, .105], [.20, .095]]);
  const rim = [L([[.205, -.096], [.198, -.10], [.19, -.088], [.185, -.045], [.15, -.03], [.13, -.05], [.075, -.062], [.06, -.085], [.045, -.09], [.0, -.09]])];
  const holes = [];
  if (!simple) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; holes.push(new THREE.CylinderGeometry(.015, .015, .008, 10).rotateZ(Math.PI / 2).translate(.041, Math.cos(a) * .158, Math.sin(a) * .158)); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; rim.push(new THREE.CylinderGeometry(.011, .011, .02, 6).rotateZ(Math.PI / 2).translate(.068, Math.cos(a) * .085, Math.sin(a) * .085)); }
  if (!simple) { // نقشة الكاوتش
    for (let i = 0; i < 60; i++) for (const s of [-1, 1]) holes.push(new THREE.BoxGeometry(.05, .004, .012).translate(s * .055, .3305, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(i / 60 * 6.283 + s * .02)));
  }
  const nn = l => mergeGeos(l.map(g => { g = g.index ? g.toNonIndexed() : g; return g; }));
  return wheelGeo[k] = { tyre, rim: nn(rim), holes: nn([...holes, new THREE.CylinderGeometry(.21, .21, .01, 18).rotateZ(Math.PI / 2).translate(-.02, 0, 0)]) };
}
export function wheel(left, simple, rimMat = MAT.rim) {
  const w = wheelParts(simple), g = new THREE.Group(), a = new THREE.Mesh(w.tyre, MAT.tyre), b = new THREE.Mesh(w.rim, rimMat);
  g.add(a, b); if (w.holes) g.add(new THREE.Mesh(w.holes, MAT.seam)); a.castShadow = true; if (!left) g.rotation.y = Math.PI; const o = new THREE.Group(); o.add(g); return o;
}
// ============ ميكروباص اللاعب ============
// مقاسات كل عربية: الكراسي، الباب، عين السواق، والكاميرات
const BSEAT = [2.3, 1.5, .7, -.1, -.9, -1.7, -2.5, -3.3, -4.1].flatMap(z => [.97, .55, ...(z === -.1 || z === .7 ? [] : [-.55, -.97])].map(x => [x, z]));
export const VEH = TK ? { cap: 3, len: 2.62, wid: 1.32, door: [-.98, -.30], in1: [-.38, .72, -.30], low: 1, hip: .70, seat: [[-.37, -.64], [.37, -.64], [0, -.62]], eye: [0, 1.335, .02], tilt: -.05, pas: [.36, 1.33, -.46], hood: [0, 1.0, 1.22], cam: [4.9, 2.0, .9], mir: [0, 1.48, .82], mirL: [0, 1.27, -.8], rear: [0, 1.2, -1.3], drv: [0, .66, .16], head: [0, .74, 1.2], dome: [0, 1.52, -.3], wb: 1.80, ax: [.98, -.80], fw: 1, vm: 17, am: .92, hop: 2300, side: [3.6, 1.3, .55, .80, -.12], bay: .3, paint: 0xefb50a, snd: 1.5, bar: 1.05, sm: [.78, 1.12, .78, .62, .44], bl: [.33, .735, 1.13, -1.22, .55], pt: [.38, 1.262, .60, 0, 0], pl: [[0, .50, 1.185, .62], [0, .68, -1.245, .8]] }
  : BS ? { cap: 32, len: 10.2, wid: 2.5, door: [-1.62, 4.21], in1: [-.05, 1.70, 4.1], low: 0, hip: 1.26, seat: BSEAT, eye: [.80, 2.06, 3.62], pas: [0, 2.35, -3.6], hood: [0, 1.55, 5.2], cam: [12.5, 4.1, 1.9], mir: [.1, 2.42, 4.6], mirL: [0, 1.7, -1], rear: [0, 2.3, -5.2], drv: [.80, 1.43, 3.63], head: [0, .85, 5.2], dome: [0, 2.7, 0], wb: 5.45, ax: [2.55, -2.9], vm: 24, am: .62, side: [5.9, 2.15, 4.3, 1.35, 3.1], bay: -4.2, aisle: 1, paint: 0x1f62a8, snd: .68, sm: [1.52, 2.02, 5.06, 1.1, 1.4], bl: [1.2, 1.02, 4.95, -5.06, 1.1], pl: [[0, .44, 5.075, 1.2], [0, .52, -5.10, 1.2]] }
  : TX ? { cap: 3, len: 4.46, wid: 1.76, door: [-1.42, -1.18], in1: [-.62, .66, -.9], low: 1, hip: .56, seat: [[-.40, -.80], [.40, -.80], [0, -.80]], eye: [.42, 1.21, -.06], pas: [0, 1.30, -.62], hood: [0, 1.06, 1.75], cam: [6.3, 2.35, 1.05], mir: [0, 1.30, .26], mirL: [-.06, 1.0, -1.0], rear: [0, 1.12, -2.3], drv: [.42, .57, .02], head: [0, .72, 2.1], dome: [0, 1.35, -.45], wb: 2.66, ax: [1.32, -1.34] }
  : { cap: 14, len: 4.84, wid: 1.82, door: [-1.35, -.05], in1: [-.45, 1.22, .05], low: 0, hip: .93, seat: [[.92, [-.28, -.68]], [.0, [.62, .2, -.22]], [-.66, [.62, .2, -.22]], [-1.3, [.62, .2, -.22]], [-1.9, [.62, .2, -.22]]].flatMap(([z, xs]) => xs.map(x => [x, z])), eye: [.45, 1.545, .74], pas: [-.02, 1.70, -1.62], hood: [0, 1.22, 2.32], cam: [7.4, 2.95, 1.45], mir: [0, 1.70, 1.24], mirL: [-.12, 1.28, -1.2], rear: [0, 1.65, -2.55], drv: [.46, .93, .78], head: [0, .85, 2.3], dome: [0, 1.75, -.2], wb: 2.58, ax: [1.24, -1.34] };
export const SEATS = VEH.seat;
export function playerVan() {
  const root = new THREE.Group(), body = new THREE.Group(), door = new THREE.Group(), cabin = new THREE.Group(); root.add(body); body.add(door, cabin);
  const paint = paintMat(VEH.paint ?? (TX ? 0xf0ab08 : 0xf1f1ec)), black = paintMat(BS ? 0xeeeee8 : TK ? 0x131315 : 0x0c0d0f); black.side = THREE.DoubleSide; black.shadowSide = THREE.FrontSide; paint.side = THREE.DoubleSide; paint.shadowSide = THREE.FrontSide;
  const stM = [0x173f8c, 0x2f86cf, 0x58bfe0, 0xf0d06a].map(c => S({ color: c, roughness: .34, side: THREE.DoubleSide }));
  const liner = S({ color: TX ? 0x55504a : TK ? 0x2a2b2e : BS ? 0xc3c6c4 : 0xa9a59b, roughness: .85, side: THREE.DoubleSide });
  if (TK || BS) { stM[0].color.set(BS ? 0x57b7e6 : 0xb3161b); stM[1].color.set(BS ? 0xe8b416 : 0x1d5fa8); }
  const mm = { trim: MAT.rubber, sign: MAT.seam, D_paint2: black, paint, paint2: black, D_paint: TX ? black : paint, D_yel: paint, st1: stM[0], st2: stM[1], st3: stM[2], st4: stM[3], D_st1: stM[0], D_st2: stM[1], D_st3: stM[2], D_st4: stM[3], D_bump: MAT.plastic, amb: MAT.amber, arch: MAT.plastic, rubber: MAT.rubber, D_rubber: MAT.rubber, glass: MAT.glass, D_glass: MAT.glass, wind: MAT.wind, seam: S({ color: 0x060606, roughness: .9, side: THREE.DoubleSide }), lamp: null, fog: MAT.chrome, grille: MAT.plastic, tail: null, bump: MAT.plastic, liner, D_liner: liner };
  const lamp = mm.lamp = MAT.lamp.clone(), tail = mm.tail = MAT.tail.clone();
  const exterior = [];
  const DH = [-.865, -.25]; if (TX) door.position.set(DH[0], 0, DH[1]); const car = TX ? 'taxi' : TK ? 'tuk' : BS ? 'pbus' : 'player'; for (const k in meta[car]) { if (k === 'x') continue; const m = new THREE.Mesh(part(car, k), mm[k] ?? MAT.plastic); if (TX && k.startsWith('D_')) m.position.set(-DH[0], 0, -DH[1]); m.castShadow = !['glass', 'wind', 'D_glass', 'liner', 'D_liner'].includes(k); m.receiveShadow = true; m.name = k; if (/glass|wind/.test(k)) m.renderOrder = 5; (k.startsWith('D_') ? door : body).add(m); }
  // نقط المطر على البربريز
  const rain = { value: 0 }, wipeK = { value: 0 }, wipeP = { value: 0 }; mm.wind = null; const wm = MAT.wind.clone(); wm.onBeforeCompile = s => { s.uniforms.uT = U.time; s.uniforms.uR = rain; s.uniforms.uW = wipeK; s.uniforms.uP = wipeP; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform float uT,uR,uW,uP; float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vec2(vL.x,vL.y*1.41); float dr=0.; for(int k=0;k<3;k++){ float sc=k==0?26.:k==1?44.:70.; vec2 q=p*sc; if(k==0) q.y+=uT*.5*hh(vec2(floor(q.x),3.)); vec2 c=floor(q),f=fract(q)-.5; float h=hh(c+float(k)*7.); float life=fract(h*7.+uT*.23*(h+.4)); vec2 o=(vec2(hh(c+1.),hh(c+2.))-.5)*.5; float r=.26*h*smoothstep(0.,.15,life)*smoothstep(1.,.7,life); float d=length(f-o); dr=max(dr,smoothstep(r,r*.55,d)*step(.45,h)*(.5+.5*smoothstep(-r,r,(f-o).y))); }
      dr*=mix(1.55,.18+.4*uP,uW); float bl=fract(sin(dot(floor(p*38.),vec2(12.9,78.2)))*437.5); dr=max(dr,(1.-uW)*.42*smoothstep(.2,.9,bl)); dr=min(dr,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.8,.85),dr*uR); diffuseColor.a=mix(diffuseColor.a,.62,dr*uR);`); };
  for (const m of body.children) if (m.name === 'wind') m.material = wm;
  // تفاصيل خارجية
  const B = new Builder(), wipers = [], wiper = (x, y, z, rx, L) => { const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.x = rx; const WB = new Builder(); WB.box(MAT.rubber, .014, L, .012, 0, L / 2 + .01, .01); WB.box(MAT.rubber, .03, .05, .03, 0, 0, 0); const h = new THREE.Group(); WB.build(h); w.add(h); body.add(w); h.rotation.z = 1.45; wipers.push(h); };
  let roofM = null; if (TX) roofM = taxiOut(B, body, door, DH, black, wiper); else if (TK) tukOut(B, body, wiper); else if (BS) roofM = busOut(B, body, wiper); else {
  for (let i = 0; i < 4; i++) B.add(softBox(.96, .010, .02, .004), MAT.chrome, M(0, .795 + i * .036, 2.446 - i * .006));
  for (let i = 0; i < 3; i++) B.box(MAT.plastic, .98, .010, .02, 0, .375 + i * .033, 2.43);
  for (const s of [1, -1]) {
    B.add(softBox(.17, .31, .09, .035, 3), MAT.plastic, M(s * 1.05, 1.30, 1.66, 0, s * .16, 0)); B.box(MAT.plastic, .14, .025, .04, s * .94, 1.22, 1.70); B.box(MAT.plastic, .14, .025, .04, s * .94, 1.38, 1.66);
    B.add(softBox(.03, .032, .16, .012), MAT.plastic, M(s * .902, 1.02, .74));
    // مظلة الشباك
    B.add(new THREE.BoxGeometry(.012, .075, .64), MAT.dark ?? MAT.plastic, M(s * .872, 1.69, .98, 0, 0, s * .22));
    B.box(MAT.plastic, .02, .05, .12, s * .893, .70, 1.80);
  }
  // إكصدام وش وضهر، وباب الشنطة
  B.add(softBox(1.72, .15, .17, .04, 3), paint, M(0, .44, -2.50)); B.box(MAT.rubber, 1.66, .03, .12, 0, .525, -2.51); for (const s of [1, -1]) B.box(MAT.steel, .05, .06, .2, s * .6, .42, -2.4);
  B.add(softBox(.30, .05, .03, .012), MAT.plastic, M(0, .985, -2.424)); B.add(softBox(.44, .025, .05, .008), MAT.chrome, M(0, .835, -2.44));
  B.cyl(MAT.plastic, .005, .008, .36, .3, 1.20, -2.415, 0, 6, 0, 0, 1.2);
  for (const x of [.56, -.12]) wiper(x, 1.165, 2.095, -.80, .56);
  // عوارض السقف
  { const rk = MAT.steel; for (const s of [1, -1]) { B.cyl(rk, .013, .013, 2.5, s * .62, 2.10, -.85, 0, 8, Math.PI / 2); for (const z of [-2.0, -.85, .3]) B.cyl(rk, .012, .012, .12, s * .63, 2.045, z, 0, 8); } for (const z of [-2.0, -1.4, -.8, -.2, .35]) B.cyl(rk, .010, .010, 1.24, 0, 2.10, z, 0, 8, 0, 0, Math.PI / 2); }
  B.cyl(MAT.plastic, .004, .006, .7, -.72, 2.12, 1.12, 0, 6, -.7);
  }
  B.build(body);
  // لوحات وكتابات
  const pt = plateTex('٤٧٢٦', 'س ط ر'); const pm = S({ map: pt, roughness: .4 });
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(.36, .18, .012), pm); p1.position.set(0, TX ? .52 : .56, TX ? 2.212 : 2.474); body.add(p1);
  const p2 = p1.clone(); p2.position.set(0, TX ? .50 : .735, TX ? -2.246 : -2.436); p2.rotation.y = Math.PI; body.add(p2); if (VEH.pl) [p1, p2].forEach((p, i) => { const q = VEH.pl[i]; p.position.set(q[0], q[1], q[2]); p.scale.setScalar(q[3]); });
  const txt = (w, h, s, col, font = F, stroke) => decal(w, h, (g, W, H) => { g.font = `${H * .72}px ${font}`; if (stroke) { g.lineWidth = H * .1; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, W / 2, H * .54, W * .96); } g.fillStyle = col; g.fillText(s, W / 2, H * .54, W * .96); });
  const put = (m, x, y, z, ry, rx = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); body.add(m); return m; };
  const RQ = "'Aref Ruqaa', Lalezar";
  if (TX) put(txt(.8, .12, 'ما شاء الله', '#c79a2b', RQ, '#5a1010'), 0, 1.30, .505, 0, -1.0); else if (MB) { put(txt(1.0, .17, 'ما شاء الله', '#c79a2b', RQ, '#5a1010'), 0, 1.66, 1.585, 0, -.80);
  put(txt(.95, .15, 'على الله', '#b3161b', RQ), 0, 1.60, -2.318, Math.PI, .13); }
  const back = new THREE.Group(); body.add(back);
  const setText = s => { back.children.forEach(m => { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); }); back.clear(); const dark = paint.color.getHSL({}).l < .3, m = TX ? txt(.95, .14, s, '#ffffff', F) : txt(1.2, .13, s, dark || TK ? '#ffd23f' : '#12488f', F); if (TX) { m.position.set(0, 1.075, -1.565); m.rotation.set(-.86, Math.PI, 0, 'YXZ'); } else if (TK) { m.scale.setScalar(.72); m.position.set(0, 1.005, -1.245); m.rotation.set(0, Math.PI, 0); } else if (BS) { m.scale.setScalar(.95); m.position.set(0, 1.44, -5.112); m.rotation.set(0, Math.PI, 0); } else { m.position.set(0, .915, -2.436); m.rotation.set(0, Math.PI, 0); } back.add(m); };
  setText('اسكندرية يا أجدع ناس');
  const setStripe = (a, b) => { if (!MB) return; const A = new THREE.Color(a), B2 = new THREE.Color(b); stM[0].color.copy(A); stM[1].color.copy(A).lerp(new THREE.Color(0x7fd0f0), .38); stM[2].color.copy(A).lerp(new THREE.Color(0xbfeaf8), .66); stM[3].color.copy(B2); };
  if (MB) for (const s of [1, -1]) { const t = put(txt(.8, .13, LINE.side, '#173f8c'), s * .8935, .665, -.62, s * Math.PI / 2); t.name = 'side'; if (s < 0) { t.position.z = -1.98; t.scale.setScalar(.8); } }
  // رفارف جلد
  if (MB) for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.24, .26, .012), MAT.rubber); f.position.set(s * .76, .3, -1.78); body.add(f); }
  // عفشة
  const U_ = new Builder(); if (TK) U_.box(MAT.seam, 1.0, .06, 1.7, 0, .30, -.2); else if (BS) U_.box(MAT.seam, 2.2, .2, 9.6, 0, .55, 0); else if (TX) { U_.box(MAT.seam, 1.4, .06, 3.9, 0, .20, 0); U_.cyl(MAT.steel, .024, .024, .22, .5, .22, -2.2, 0, 10, Math.PI / 2); } else { U_.box(MAT.seam, 1.5, .1, 4.3, 0, .38, 0); U_.cyl(MAT.steel, .03, .03, .3, .55, .28, -2.35, 0, 10, Math.PI / 2); } U_.build(body);
  const wheels = []; for (const [x, z] of TK ? [[0, .98], [.55, -.80], [-.55, -.80]] : BS ? [[1.06, 2.55], [-1.06, 2.55], [1.08, -2.9], [-1.08, -2.9]] : TX ? [[.76, 1.32], [-.76, 1.32], [.765, -1.34], [-.765, -1.34]] : [[.735, 1.24], [-.735, 1.24], [.78, -1.34], [-.78, -1.34]]) { const w = wheel(x >= 0, false), k = TK ? .64 : BS ? 1.45 : TX ? .94 : 1; if (!x) w.add(wheel(false, false).children[0]); w.scale.setScalar(k); w.position.set(x, .33 * k, z); root.add(w); wheels.push(w); }
  // ---------- الكابينة ----------
  const seatMap = canvasTex(256, 256, (g, W) => { g.fillStyle = '#5c1f22'; g.fillRect(0, 0, W, W); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#6d272a' : '#4c181b'; g.fillRect(i * 32, 0, 32, W); g.fillStyle = '#c9a04a55'; g.fillRect(i * 32 + 15, 0, 2, W); } });
  seatMap.wrapS = seatMap.wrapT = THREE.RepeatWrapping;
  const fab = S({ map: seatMap, normalMap: tex('fabric_n', false, 2), roughness: .9 }), vinyl = S({ color: 0x2a2826, roughness: .6, normalMap: tex('leather_n', false, 2) });
  const dashM = S({ color: 0x34363a, roughness: .72, normalMap: tex('leather_n', false, 3), normalScale: new THREE.Vector2(.5, .5) }), dash2 = S({ color: 0x5f5c55, roughness: .75 });
  // في التاكسي نفس التابلوه والطارة متركبين أوطى وأقرب: fr للتابلوه، mg للمراية
  const C = new Builder(), fr = new THREE.Group(), mg = new THREE.Group(); cabin.add(fr, mg); if (TX) { fr.position.set(0, -.235, -.83); fr.scale.x = .93; mg.position.set(0, -.415, -1.0); } if (TK) { fr.position.set(-.45, -.165, -.755); mg.position.set(0, .352, .0); mg.scale.setScalar(.62); } if (BS) { fr.position.set(.35, .52, 2.85); mg.position.set(.2, .66, 3.30); }
  if (TK || BS) { const q = new Builder(); TK ? tukIn(q, liner) : busIn(q); q.build(cabin, { cast: false }); } else if (TX) taxiIn(cabin, liner); else {
  C.box(S({ color: 0x2d2a27, roughness: .95, normalMap: tex('fabric_n', false, 6) }), 1.62, .04, 4.0, 0, .47, -.2);
  // الكراسي
  const seat = (x, z, w = .44, h = .62) => { C.add(softBox(w, .15, .46, .05), fab, M(x, .80, z + .02)); C.add(softBox(w, h, .12, .05), fab, M(x, 1.12, z - .24, -.16)); C.add(softBox(w * .62, .17, .09, .04), vinyl, M(x, 1.50, z - .31, -.16)); C.box(MAT.plastic, w * .8, .24, .3, x, .62, z); };
  for (const [x, z] of SEATS) seat(x, z, .40);
  seat(.46, .86, .5, .66);
  for (const z of [0, -.66, -1.3]) { C.cyl(MAT.chrome, .012, .012, 1.2, .2, 1.40, z - .37, 0, 8, 0, 0, Math.PI / 2); }
  C.cyl(MAT.chrome, .013, .013, 2.9, .3, 1.86, -.9, 0, 8, Math.PI / 2); C.cyl(MAT.chrome, .014, .014, 1.4, -.36, 1.17, .5, 0, 8);
  }
  // التابلوه
  const sh = new THREE.Shape(); sh.moveTo(2.03, 1.13); sh.bezierCurveTo(1.8, 1.165, 1.66, 1.165, 1.57, 1.145); sh.bezierCurveTo(1.51, 1.13, 1.50, 1.10, 1.505, 1.05); sh.lineTo(1.56, .86); sh.bezierCurveTo(1.57, .78, 1.62, .74, 1.70, .70); sh.lineTo(2.1, .62); sh.lineTo(2.2, 1.0); sh.closePath();
  const dg = new THREE.ExtrudeGeometry(sh, { depth: 1.62, bevelEnabled: false, curveSegments: 14 }); dg.rotateY(-Math.PI / 2); dg.translate(.81, 0, 0); { const p = dg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = Math.max(0, (z - 1.42) / .66), lim = .83 * Math.pow(Math.max(.02, 1 - Math.pow(Math.min(k, .99), 3)), .33); p.setX(i, Math.max(-lim, Math.min(lim, p.getX(i)))); } } C.add(dg, dashM);
  // عداد السرعة
  C.add(softBox(.44, .16, .22, .06, 4), dashM, M(.45, 1.185, 1.60, .12)); 
  C.box(dash2, .30, .30, .03, 0, .985, 1.515, 0, -.16); C.box(MAT.seam, .20, .042, .012, 0, 1.055, 1.4925, 0, -.16);
  for (const [x, y] of [[-.05, .95], [.0, .95], [.05, .95]]) C.cyl(MAT.plastic, .017, .017, .03, x, y, 1.50, 0, 14, Math.PI / 2 - .16);
  for (const x of [.735, -.215, -.735]) { C.add(new THREE.TorusGeometry(.046, .0065, 10, 32), MAT.chrome, M(x, 1.075, 1.497, -.16)); C.add(new THREE.CylinderGeometry(.044, .04, .02, 28), MAT.seam, M(x, 1.075, 1.507, Math.PI / 2 - .16)); for (let i = 0; i < 5; i++) { const y = (i - 2) * .0155, w = 2 * Math.sqrt(.043 ** 2 - y * y); C.box(MAT.plastic, w, .0035, .015, x, 1.075 + y, 1.499, 0, .35); } C.box(MAT.plastic, .008, .078, .008, x, 1.075, 1.492, 0, -.16); C.add(softBox(.02, .012, .012, .004), MAT.chrome, M(x, 1.075, 1.488)); }
  // خياطة دهبي وشريط زينة على التابلوه
  const gold = S({ color: 0xd9a520, roughness: .55 }), blue = S({ color: 0x1d5fa8, roughness: .5 }); C.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(.80, 1.128, 1.545), V3(.70, 1.137, 1.5205), V3(.66, 1.139, 1.518), V3(.2, 1.139, 1.518), V3(-.4, 1.139, 1.518), V3(-.70, 1.137, 1.5205), V3(-.80, 1.128, 1.545)]), 60, .0028, 6), gold); { const c = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; c.push(V3(.45 + Math.cos(a) * .214, 1.12 + Math.pow(Math.sin(a), .55) * .138, 1.489)); } C.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 50, .003, 6), gold); }
  C.box(blue, .52, .014, .006, -.48, .905, 1.5335, 0, -.2); C.box(gold, .52, .006, .006, -.48, .892, 1.536, 0, -.2);
  // زراير الكاسيت والانتظار ودراعات الطارة
  for (let i = 0; i < 6; i++) C.add(softBox(.028, .016, .012, .004), MAT.plastic, M(-.085 + i * .034, 1.008, 1.497, -.16)); for (const x of [-.122, .122]) { C.cyl(MAT.plastic, .015, .016, .026, x, 1.055, 1.488, 0, 20, Math.PI / 2 - .16); C.box(MAT.chrome, .002, .012, .003, x, 1.063, 1.474); } C.add(softBox(.036, .026, .012, .005), S({ color: 0x9c1a14, roughness: .4, emissive: 0x550400 }), M(0, 1.108, 1.493, -.16));
  C.cyl(MAT.plastic, .0075, .006, .17, .575, 1.105, 1.365, 0, 10, 0, 0, Math.PI / 2 + .22); C.add(softBox(.045, .021, .021, .008), MAT.plastic, M(.655, 1.123, 1.365, 0, 0, .22)); C.cyl(S({ color: 0xe8e8e4 }), .0084, .0084, .006, .625, 1.116, 1.365, 0, 10, 0, 0, Math.PI / 2 + .22);
  C.box(dash2, .52, .17, .016, -.48, .95, 1.532, 0, -.2); C.box(MAT.seam, .08, .015, .02, -.48, 1.005, 1.515);
  // فرو التابلوه
  if (MB) {
  C.add(softBox(1.0, .022, .30, .01), S({ color: 0x7c1420, roughness: 1, normalMap: tex('fabric_n', false, 5), normalScale: new THREE.Vector2(3, 3) }), M(-.27, 1.168, 1.74, .02));
  C.add(softBox(.23, .08, .12, .012), S({ color: 0x1f6fb2, roughness: .6 }), M(-.45, 1.215, 1.72, 0, .2)); C.box(S({ color: 0xffffff, roughness: 1 }), .1, .05, .012, -.45, 1.27, 1.72, 0, 0, .2);
  }
  // غطا الموتور والفتيس
  C.add(softBox(.30, .24, .62, .05), dash2, M(.09, .60, 1.02)); C.cyl(MAT.steel, .011, .011, .36, .13, .88, 1.36, 0, 10, .25); C.add(new THREE.SphereGeometry(.03, 16, 12), S({ color: 0x7a0e14, roughness: .15 }), M(.13, 1.06, 1.405));
  C.box(MAT.plastic, .06, .02, .09, .37, .55, 1.62, 0, -.7); C.box(MAT.plastic, .06, .02, .09, .53, .55, 1.62, 0, -.7); 
  // شماسات ومراية
  if (MB) for (const x of [.42, -.42]) C.add(softBox(.44, .02, .16, .009), liner, M(x, 1.825, 1.20, .2)); 
  { const B2 = new Builder(); B2.cyl(MAT.plastic, .008, .008, .09, 0, 1.82, 1.33, 0, 8); B2.add(softBox(.365, .118, .03, .024, 3), MAT.plastic, M(0, 1.745, 1.315, .1)); B2.build(mg, { cast: false }); }
  // كسوة الأبواب
  if (MB) for (const s of [1, -1]) { C.add(softBox(.05, .06, .40, .02), vinyl, M(s * .80, .98, 1.12)); C.box(vinyl, .012, .34, .8, s * .815, .80, 1.12); C.cyl(MAT.chrome, .008, .008, .09, s * .79, .87, 1.3, 0, 8, .8); }
  if (!TK) C.build(fr, { cast: false });
  // عدادات
  const gT = canvasTex(512, 192, (g, W, H) => {
    g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    const dial = (x, y, R, max, st, lab) => { g.strokeStyle = '#666'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); for (let v = 0; v <= max; v += st / 2) { const a = Math.PI * .75 + v / max * Math.PI * 1.5, b = v % st === 0; g.strokeStyle = '#fff'; g.lineWidth = b ? 4 : 2; g.beginPath(); g.moveTo(x + Math.cos(a) * R * .94, y + Math.sin(a) * R * .94); g.lineTo(x + Math.cos(a) * R * (b ? .8 : .86), y + Math.sin(a) * R * (b ? .8 : .86)); g.stroke(); if (b) { g.fillStyle = '#fff'; g.font = `600 ${R * .19}px Cairo,Arial`; g.fillText(v, x + Math.cos(a) * R * .62, y + Math.sin(a) * R * .62); } } g.fillStyle = '#aaa'; g.font = `600 ${R * .17}px Arial`; g.fillText(lab, x, y + R * .55); };
    dial(170, 96, 86, 180, 20, 'km/h'); dial(350, 96, 62, 6, 1, 'x1000'); dial(462, 60, 36, 1, 1, 'F'); dial(462, 140, 36, 1, 1, 'C');
  });
  const gm = new THREE.MeshStandardMaterial({ map: gT, emissiveMap: gT, emissive: 0xffd9a0, emissiveIntensity: .25, roughness: .4 });
  const ga = new THREE.Group(); ga.position.set(.45, 1.195, 1.484); ga.rotation.set(-.12, Math.PI, 0, 'YXZ'); fr.add(ga); if (TK) { ga.position.set(.45, 1.165, 1.478); ga.scale.setScalar(.86); }
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(.36, .135), gm); ga.add(gp);
  const nee = (x, y, l) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, .0035, .002).translate(l * .42, 0, .004), new THREE.MeshBasicMaterial({ color: 0xff4a22 })); m.position.set(x, y, .001); ga.add(m); return m; };
  const nS = nee(-.0605, 0, .052), nR = nee(.066, 0, .037), nF = nee(.1448, .0253, .021);
  // الدركسيون
  const steer = new THREE.Group(), stIn = new THREE.Group(); steer.position.set(.45, TK ? 1.165 : 1.10, TK ? 1.37 : 1.30); steer.rotation.x = .82; steer.add(stIn); fr.add(steer);
  const sw = new Builder(); if (TK) tukBar(sw); else { sw.add(new THREE.TorusGeometry(.195, .0155, 14, 56), vinyl); sw.add(softBox(.15, .10, .045, .02, 3), dashM, M(0, -.01, -.012)); sw.add(softBox(.16, .032, .02, .008), dashM, M(.115, 0, -.006)); sw.add(softBox(.16, .032, .02, .008), dashM, M(-.115, 0, -.006)); sw.add(softBox(.032, .15, .02, .008), dashM, M(0, -.115, -.006)); sw.cyl(dashM, .03, .035, .3, 0, 0, .17, 0, 16, Math.PI / 2); }
  sw.build(stIn, { cast: false });
  // مراية داخلية (بتتعرض عليها صورة حقيقية من الخلف)
  const mir = new THREE.Mesh(new THREE.PlaneGeometry(.335, .092), new THREE.MeshBasicMaterial({ color: 0x8899aa })); mir.position.set(0, 1.7435, 1.2935); mir.rotation.set(.1, Math.PI, 0, 'YXZ'); mg.add(mir);
  const sm = []; for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.155, .25), new THREE.MeshBasicMaterial({ color: 0x8899aa })); m.position.set(s * (TX ? 1.0 : 1.045), TX ? 1.0 : 1.27, TX ? .735 : 1.612); if (TX) m.scale.set(1, .5, 1); if (VEH.sm) { const q = VEH.sm; m.position.set(s * q[0], q[1], q[2]); m.scale.set(q[3], q[4], 1); } m.rotation.y = Math.PI + s * .16; body.add(m); sm.push(m); }
  // سبحة متدلية بفيزيا بسيطة
  const hang = new THREE.Group(); hang.position.set(0, 1.69, 1.31); mg.add(hang); if (TK) hang.scale.setScalar(.6); const HB = new Builder(), bead = S({ color: 0x1d6b4a, roughness: .2 });
  for (let i = 0; i < 33; i++) { const a = i / 33 * 6.283; HB.add(new THREE.SphereGeometry(.0058, 8, 6), bead, M(Math.sin(a) * .034, -.105 + Math.cos(a) * .10, 0)); } HB.cyl(S({ color: 0xc79a2b }), .003, .009, .05, 0, -.235, 0, 0, 8); HB.build(hang, { cast: false });
  const cin = (w, h, s, col, x, y, z, ry, rx, font) => { const m = decal(w, h, (g, W, H) => { g.font = `${H * .7}px ${font || RQ}`; g.fillStyle = col; g.fillText(s, W / 2, H * .52, W * .95); }); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); fr.add(m); if (TK) m.visible = false; return m; };
  cin(.34, .055, 'توكلت على الله', '#e3bd55', -.48, 1.045, 1.500, Math.PI, -.1); cin(.22, .05, 'ممنوع التدخين', '#c33', .0, .87, 1.522, Math.PI, -.2, F);
  // إيدين السواق على الطارة
  const hv = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); }, hp = hv(handJ.p, Int16Array), hi = hv(handJ.i, Uint16Array), ha = hv(handJ.a, Uint8Array), hands = new THREE.Group(), skinM = S({ color: 0xffffff, vertexColors: true, roughness: .55 }), sleeve = S({ color: 0x2a3550, roughness: .9, normalMap: tex('fabric_n', false, 2), side: THREE.DoubleSide }); hands.position.copy(steer.position); hands.rotation.copy(steer.rotation); fr.add(hands); const hand = [];
  for (const q of [1, -1]) { const g = new THREE.BufferGeometry(), A = new Float32Array(handJ.n * 3), Cc = new Float32Array(handJ.n * 3); for (let i = 0; i < handJ.n; i++) { A[i * 3] = hp[i * 3] / 2e5 * q; A[i * 3 + 1] = hp[i * 3 + 1] / 2e5; A[i * 3 + 2] = hp[i * 3 + 2] / 2e5; const o = ha[i] / 255; Cc[i * 3] = .55 + .45 * o; Cc[i * 3 + 1] = .36 + .64 * o; Cc[i * 3 + 2] = .30 + .70 * o; } g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); const I = new Uint16Array(hi); if (q < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); const pv = new THREE.Group(), m = new THREE.Mesh(g, skinM); m.position.x = q * (TK ? .27 : .195); if (TK) m.rotation.z = -q * Math.PI / 2; pv.add(m); hands.add(pv); hand.push(pv); }
  // دراع المساحات، عداد الأجرة، التليفون، وشاشة الكاسيت
  const stalk = new THREE.Group(); stalk.position.set(.40, 1.095, 1.365); { const SB = new Builder(); SB.cyl(MAT.plastic, .006, .0075, .17, -.085, .018, 0, 0, 10, 0, 0, Math.PI / 2 - .22); SB.add(softBox(.05, .022, .022, .008), MAT.plastic, M(-.165, .036, 0, 0, 0, -.22)); SB.cyl(S({ color: 0xe8e8e4 }), .0084, .0084, .006, -.135, .029, 0, 0, 10, 0, 0, Math.PI / 2 - .22); SB.build(stalk, { cast: false }); } fr.add(stalk);
  const scr = (w, h, px, x, y, z, ry, rx, glow = 1) => { const t = canvasTex(px, Math.round(px * h / w), () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.material.color.setScalar(glow); m.position.set(x, y, z); m.rotation.set(rx, Math.PI + ry, 0, 'YXZ'); fr.add(m); return { t, m, g: t.image.getContext('2d'), w: t.image.width, h: t.image.height }; };
  const DB = new Builder(); DB.add(softBox(.225, .098, .03, .012, 3), MAT.plastic, M(-.03, 1.222, 1.60, .16, -.22)); DB.box(MAT.plastic, .07, .03, .05, -.03, 1.165, 1.61); DB.add(softBox(.082, .16, .012, .009, 3), S({ color: 0x101214, roughness: .25, metalness: .6 }), M(.165, 1.245, 1.572, .2, -.32)); DB.box(MAT.plastic, .03, .06, .05, .165, 1.165, 1.595); if (!TK) DB.build(fr, { cast: false });
  const fareS = scr(.205, .08, 512, -.0262, 1.2246, 1.5845, -.22, -.16), radS = scr(.19, .034, 512, 0, 1.0565, 1.4855, 0, -.16, .9), phoS = scr(.074, .150, 256, .1688, 1.2474, 1.5608, -.32, -.2);
  if (TK) { stalk.visible = false; radS.m.visible = false; const p = (m, x, y, z, ry, rx, k) => { m.position.set(x + .45, y + .16, z + .74); m.rotation.set(rx, Math.PI + ry, 0, 'YXZ'); m.scale.setScalar(k); }; p(fareS.m, -.302, 1.036, .7175, -.2, -.1, .64); p(phoS.m, .2885, 1.0515, .7245, .22, -.15, 1); for (const m of [fareS.m, phoS.m]) { m.position.y += .005; m.position.z += .035; } }
  // لمبات الزينة وإكسسوارات المهمات
  const led = new THREE.Group(), LB = new Builder(), ledM = [0xff2fa0, 0x2fd8ff, 0xffc62e].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .6 })); for (let i = 0; i < 26; i++) for (const q of [1, -1]) LB.add(new THREE.SphereGeometry(.018, 8, 6), ledM[i % 3], M(q * .62, 2.115, -2.05 + i * .107)); for (let i = 0; i < 13; i++) for (const z of [-2.09, .65]) LB.add(new THREE.SphereGeometry(.018, 8, 6), ledM[i % 3], M(-.60 + i * .10, 2.115, z)); if (MB) LB.build(led, { cast: false });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: U.time, n: U.night }, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -14, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float t,n; void main(){ vec2 q=max(abs(v)*vec2(1.8,3.2)-vec2(.85,2.2),0.); float a=exp(-length(q)*3.2)*smoothstep(1.,.85,max(abs(v.x),abs(v.y))); vec3 c=.5+.5*cos(t*.8+v.y*1.4+vec3(0.,2.1,4.2)); gl_FragColor=vec4(c,a*.85*n); }' })); under.position.y = .02; if (TK || BS) under.scale.set(TK ? .7 : 1.25, 1, TK ? .5 : 1.8); under.renderOrder = 4; led.visible = under.visible = false; body.add(led); root.add(under);
  const zaffa = new THREE.Group(), ZB = new Builder(), satin = S({ color: 0xfafafa, roughness: .35, side: THREE.DoubleSide }), rose = [0xe0567f, 0xffffff, 0xf3b6c8].map(c => S({ color: c, roughness: .5 })); for (const q of [1, -1]) for (let i = 0; i < 12; i++) { const t = i / 11; ZB.box(satin, .07, .012, .13, q * (.06 + t * .72), 1.0 + .19 * t + .01, 2.32 - t * .28 - Math.abs(t - .5) * .0, 0, .6, q * .9, 0); } for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.sqrt(i / 22) * .2; ZB.add(new THREE.IcosahedronGeometry(.042, 1), rose[i % 3], M(Math.cos(a) * r, 1.03 + .06 * (1 - r * 4), 2.24 + Math.sin(a) * r * .6)); } for (let i = 0; i < 18; i++) { const z = -2 + (i % 9) * .33, q = i < 9 ? 1 : -1; ZB.add(new THREE.SphereGeometry(.13, 14, 10), rose[i % 3], M(q * .60, 2.24 + (i % 2) * .08, z, 0, 0, 0, 1, 1.15, 1)); } if (MB) ZB.build(zaffa); zaffa.visible = false; body.add(zaffa);
  const flags = new THREE.Group(), fgT = canvasTex(256, 160, (g, W, H) => { g.fillStyle = '#0f7a43'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, H / 3, W, H / 3); g.fillStyle = '#0f7a43'; g.font = '46px Lalezar'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('الإسكندرية', W / 2, H / 2 + 3); }), fgM = S({ map: fgT, side: THREE.DoubleSide, roughness: .8 }); fgM.onBeforeCompile = s => { s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(position.x*5.-uT*9.)*.09*(position.x+.45);'); }; for (const [x, z] of [[.7, .4], [-.7, .4], [.7, -1.9], [-.7, -1.9]]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.2, 6), MAT.steel); pl.position.set(x, 2.65, z); const f = new THREE.Mesh(new THREE.PlaneGeometry(.9, .55, 10, 1), fgM); f.position.set(x, 2.95, z - .45); f.rotation.y = Math.PI / 2; if (MB) flags.add(pl, f); } flags.visible = false; body.add(flags);
  // لمبات
  const dome = new THREE.Mesh(softBox(.2, .02, .1, .008), S({ color: 0xfff6e0, emissive: 0xffe2a8, emissiveIntensity: 0 })); dome.position.set(0, TX ? 1.462 : 1.925, TX ? -.42 : -.3); if (VEH.pl) dome.position.set(...VEH.dome); if (BS) dome.position.y = 2.84; if (TK) dome.scale.set(.5, 1, .5); cabin.add(dome);
  const sm3 = (a, b, k) => { const q = Math.max(0, Math.min(1, (k - a) / (b - a))); return q * q * (3 - 2 * q); }, doorSet = TK ? () => { } : TX ? k => { door.rotation.y = 1.12 * sm3(0, 1, k); } : k => { door.position.set(-.075 * sm3(0, .16, k), 0, -1.12 * sm3(.1, 1, k)); };
  return { doorSet, roofM, root, body, door, cabin, wheels, paint, lamp, tail, steer: stIn, nS, nR, mir, sm, hang, gauge: gm, dome, rain, wipeK, wipeP, wipers, liner, nF, setText, setStripe, led, under, zaffa, flags, hand, skinM, stalk, fareS, radS, phoS };
}
// ---------- تاكسي إسكندرية: التفاصيل من بره ----------
function taxiOut(B, body, door, DH, black, wiper) {
  for (let i = 0; i < 3; i++) B.add(softBox(.80, .012, .02, .005), MAT.chrome, M(0, .625 + i * .03, 2.185 - i * .006)); for (let i = 0; i < 3; i++) B.box(MAT.plastic, .96, .012, .02, 0, .315 + i * .035, 2.17);
  B.add(softBox(.62, .03, .03, .01), MAT.chrome, M(0, .905, -2.10, .3));
  for (const s of [1, -1]) {
    B.add(softBox(.20, .13, .10, .04, 3), black, M(s * 1.0, 1.0, .79, 0, s * .16, 0)); B.box(MAT.plastic, .12, .03, .05, s * .87, .97, .80);
    B.add(softBox(.03, .03, .15, .012), MAT.chrome, M(s * .882, .80, -.10)); if (s > 0) B.add(softBox(.03, .03, .15, .012), MAT.chrome, M(.88, .80, -.98)); B.add(softBox(.05, .035, .07, .01), MAT.amber, M(s * .872, .70, 1.72));
  }
  { const D = new Builder(); D.add(softBox(.03, .03, .15, .012), MAT.chrome, M(-.88 - DH[0], .80, -.98 - DH[1])); D.build(door); }
  for (const x of [.46, -.18]) wiper(x, 1.005, .965, -1.0, .46); B.cyl(MAT.plastic, .004, .006, .55, -.5, 1.68, -.75, 0, 6, -.5);
  const t = canvasTex(512, 160, (g, W, H) => { g.fillStyle = '#fff7dc'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.fillRect(0, H - 22, W, 22); for (let i = 0; i < 16; i += 2) { g.fillStyle = '#f0ab08'; g.fillRect(i * 32, H - 22, 32, 22); } g.fillStyle = '#111'; g.font = '104px Lalezar'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText('تاكسي', W / 2, 74); });
  const lit = S({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .7, roughness: .4 }), sg = new THREE.Mesh(new THREE.BoxGeometry(.46, .15, .13), [lit, lit, S({ color: 0xfff7dc }), MAT.plastic, lit, lit]); sg.position.set(0, 1.595, -.32); sg.castShadow = true; body.add(sg); B.box(MAT.plastic, .5, .02, .17, 0, 1.522, -.32);
  for (const s of [1, -1]) { const d = decal(.52, .12, (g, W, H) => { g.font = `${H * .8}px ${F}`; g.fillStyle = '#111'; g.fillText('أجرة إسكندرية', W / 2, H * .55, W * .96); }, 128); d.position.set(s * .893, .66, .27); d.rotation.y = s * Math.PI / 2; body.add(d); B.box(MAT.plastic, .012, .035, 1.08, s * .888, .50, .28); }
  return lit;
}
// ---------- التاكسي من جوه ----------
function taxiIn(cabin, liner) {
  const C = new Builder(), vinyl = S({ color: 0x232326, roughness: .6, normalMap: tex('leather_n', false, 2) }), fab = S({ color: 0x6b6258, roughness: .92, normalMap: tex('fabric_n', false, 3) }), carpet = S({ color: 0x1f1d1c, roughness: .97 });
  C.box(carpet, 1.5, .04, 2.5, 0, .255, -.25); C.add(softBox(.22, .14, 2.0, .04), carpet, M(0, .31, -.2));
  for (const x of [.42, -.42]) { C.add(softBox(.48, .15, .50, .05), fab, M(x, .425, .03, .06)); C.add(softBox(.47, .60, .13, .055), fab, M(x, .79, -.27, -.2)); C.add(softBox(.30, .34, .02, .01), vinyl, M(x, .78, -.345, -.2)); C.add(softBox(.25, .15, .09, .04), vinyl, M(x, 1.17, -.36, -.2)); for (const q of [-.06, .06]) C.cyl(MAT.steel, .007, .007, .1, x + q, 1.07, -.335, 0, 8, -.2); C.box(MAT.plastic, .40, .12, .40, x, .32, .03); }
  C.add(softBox(1.36, .17, .52, .06), fab, M(0, .425, -.78, .05)); C.add(softBox(1.32, .58, .14, .06), fab, M(0, .78, -1.13, -.26)); for (const x of [.42, -.42]) C.add(softBox(.26, .14, .09, .04), vinyl, M(x, 1.10, -1.23, -.2)); C.box(vinyl, 1.3, .02, .42, 0, 1.0, -1.42);
  for (const x of [.36, -.36]) C.add(softBox(.38, .014, .13, .006), liner, M(x, 1.415, .20, .5)); for (const s of [1, -1]) { C.add(softBox(.05, .05, .34, .02), vinyl, M(s * .80, .72, .22)); C.cyl(MAT.chrome, .007, .007, .08, s * .795, .62, .42, 0, 8, .8); } C.add(softBox(.05, .05, .34, .02), vinyl, M(.80, .72, -.62));
  C.add(softBox(.16, .16, .10, .03), S({ color: 0x9b2335, roughness: .9 }), M(.06, .47, -.02));
  C.build(cabin, { cast: false });
}
// ============ عربيات الزحمة ============
const simple = {}; const COL = [0xe9e9e6, 0xe9e9e6, 0xb9bcbf, 0x8b8f93, 0x1c1d20, 0x7a1318, 0x1f3a63, 0x4b5560, 0xc8bfae, 0x2f4a3a];
export const DIM = { van: [4.84, 1.82, 1.24, -1.34], sedan: [4.5, 1.76, 1.32, -1.34], hatch: [3.76, 1.72, 1.18, -1.22], lada: [4.13, 1.62, 1.22, -1.18], bus: [10.2, 2.5, 2.55, -2.9], tukt: [2.62, 1.32, .98, -.80] };
let sd = 1; const R = rng(77);
const vm = c => S({ color: c, roughness: .34 }), vb1 = vm(0x57b7e6), vb2 = vm(0xe8b416), VST = [[vm(0x173f8c), vm(0x2f86cf), vm(0x58bfe0), vm(0xf0d06a)], null, [vm(0x8c1d22), vm(0xd8453a), vm(0xf0a08a), null], null, [vm(0x1a6b45), vm(0x3fa873), vm(0x9fd8b8), null]];
export function trafficCar(kind) {
  const o = new THREE.Group(), b = new THREE.Group(); o.add(b);
  const col = kind === 'lada' ? 0xe5a911 : kind === 'van' ? 0xeeeeea : kind === 'bus' ? 0x1f62a8 : kind === 'tukt' ? 0xefb50a : COL[Math.floor(R() * COL.length)];
  const vs = kind === 'van' ? VST[Math.floor(R() * VST.length)] : null; const p = S({ color: col, roughness: .28, metalness: .12, envMapIntensity: 1.1 }), brake = MAT.tail.clone();
  const mm = { paint: p, paint2: S({ color: kind === 'bus' ? 0xeeeee8 : 0x111213, roughness: .28 }), sign: MAT.seam, trim: MAT.rubber, arch: MAT.plastic, rubber: MAT.rubber, glass: MAT.dark, wind: MAT.dark, seam: MAT.seam, lamp: MAT.lamp, fog: MAT.chrome, grille: MAT.plastic, bump: kind === 'lada' ? MAT.chrome : MAT.plastic, tail: brake, plate: MAT.chrome, amb: MAT.amber, st1: kind === 'bus' ? vb1 : vs?.[0] ?? p, st2: kind === 'bus' ? vb2 : vs?.[1] ?? p, st3: vs?.[2] ?? p, st4: vs?.[3] ?? p };
  for (const k in meta[kind]) { if (k === 'x') continue; simple[kind + k] ??= part(kind, k); const m = new THREE.Mesh(simple[kind + k], mm[k]); m.castShadow = k === 'paint' || k === 'paint2'; b.add(m); }
  const det = b.children.filter(m => [MAT.seam, MAT.rubber, MAT.arch, MAT.chrome, MAT.plastic].includes(m.material));
  const D = DIM[kind], wh = [], r = kind === 'van' ? 1 : kind === 'bus' ? 1.45 : kind === 'tukt' ? .64 : .9;
  for (const [x, z] of kind === 'tukt' ? [[0, D[2]], [1, D[3]], [-1, D[3]]] : [[1, D[2]], [-1, D[2]], [1, D[3]], [-1, D[3]]]) { const w = wheel(x > 0, true, kind === 'lada' ? MAT.chrome : MAT.rim); w.scale.setScalar(r); w.position.set(x * (D[1] / 2 - (z > 0 ? .155 : .12)), .33 * w.scale.x, z); o.add(w); wh.push(w); }
  if (kind === 'lada') { const s = new THREE.Mesh(softBox(.42, .12, .14, .03), S({ map: canvasTex(256, 64, (g, W, H) => { g.fillStyle = '#f5f1df'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.font = '44px Lalezar'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText('أجرة إسكندرية', W / 2, H / 2 + 4, W * .9); }), emissive: 0x554411 })); s.position.set(0, 1.5, -.3); b.add(s); }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(D[1] * .9, D[0] * .92), MAT.seam); sh.rotation.x = -Math.PI / 2; sh.position.y = .26; b.add(sh);
  return { o, b, wh, brake, kind, det, len: D[0], wid: D[1], wr: .33 * r };
}
