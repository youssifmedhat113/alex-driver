// العالم: الكورنيش الحقيقي (مساره ومبانيه من خريطة OpenStreetMap / Overture)
import { THREE, V3, M, U, tex, getJSON, canvasTex, Builder, rng, clamp, lerp, smooth, mergeGeos, softBox } from './core.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export let C; // بيانات المدينة
export const CH = 160, SEAY = -3.0, WALL = 18.6, KERB = 12, WALKIN = 17.6;
export let IN = false; // خط جوه البلد: مباني من الناحيتين
let X, Y, TX, TY, N, STEP;
export async function loadCity(id = 'bahr') {
  C = await getJSON(id === 'bahr' ? 'data/city.json' : `data/city-${id}.json`); IN = !!C.inland; STEP = C.step; N = C.xy.length / 2; X = new Float64Array(N); Y = new Float64Array(N); TX = new Float64Array(N); TY = new Float64Array(N);
  for (let i = 0; i < N; i++) { X[i] = C.xy[i * 2] / 100; Y[i] = C.xy[i * 2 + 1] / 100; }
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy); TX[i] = dx / l; TY[i] = dy / l; }
}
// s = المسافة على الكورنيش من القلعة، l = البعد عن النص (موجب ناحية البحر)
export function at(s, l = 0, o = {}) {
  const f = clamp(s / STEP, 0, N - 1.001), i = Math.floor(f), t = f - i; let tx = lerp(TX[i], TX[i + 1], t), ty = lerp(TY[i], TY[i + 1], t); const k = Math.hypot(tx, ty); tx /= k; ty /= k;
  const ex = s < 0 ? s : s > C.len ? s - C.len : 0;
  const x = lerp(X[i], X[i + 1], t) + tx * ex - ty * l, y = lerp(Y[i], Y[i + 1], t) + ty * ex + tx * l;
  o.x = x; o.z = -y; o.tx = tx; o.tz = -ty; o.yaw = Math.atan2(tx, -ty); return o; // yaw: اتجاه الشرق على الكورنيش
}
const _p = {};
export function project(x, z, s) { // أقرب نقطة على المسار بداية من تخمين
  for (let k = 0; k < 4; k++) { at(s, 0, _p); const d = (x - _p.x) * _p.tx + (z - _p.z) * _p.tz; s = s + d; if (Math.abs(d) < .01) break; }
  at(clamp(s, 0, C.len), 0, _p); return { s, l: (x - _p.x) * _p.tz + (z - _p.z) * -_p.tx, yaw: _p.yaw };
}
export const shore = s => C.shore[clamp(Math.round(s / STEP), 0, N - 1)];
export const onBridge = s => s > C.bridge[0] && s < C.bridge[1];
export const isGap = s => { if (s < 45 || s > C.len - 45) return true; for (const [, a] of C.stations) if (Math.abs(s - a - 70) < 9) return true; return false; };
export const LAMP = 34;
export const skip = []; // أماكن من غير نخل وكراسي
const nogo = s => skip.some(q => Math.abs(q[0] - s) < q[1]);

const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08; }
float lampPool(vec2 r){ float d=(fract(r.y/${LAMP}.+.5)-.5)*${LAMP}.; float x=abs(r.x)-4.5; float q=1./(1.+ (d*d+x*x)*.0085); return q*q*1.9; }`;
const hook = (m, key, vs, fs, uni = {}) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.time, uWet: U.wet, uNight: U.night }, uni); s.vertexShader = vs(s.vertexShader); s.fragmentShader = fs(s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWet,uNight;' + NOISE)); }; m.customProgramCacheKey = () => key; return m; };
const S = o => new THREE.MeshStandardMaterial(o);
export const W = {}; // خامات العالم
export function initMats() {
  const lv = v => v.replace('#include <common>', '#include <common>\nattribute vec2 ls; varying vec2 vLS; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLS=ls; vW=(modelMatrix*vec4(position,1.)).xyz;');
  const wetF = `float wetN=smoothstep(.44,.66,fbm(vW.xz*.13)); float pud=uWet*smoothstep(.35,.75,wetN+uWet*.18); vec3 nUp=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);`;
  W.road = hook(S({ map: tex('asphalt_d'), normalMap: tex('asphalt_n', false), roughnessMap: tex('asphalt_r', false), color: 0x9a9a9c, normalScale: new THREE.Vector2(.8, .8), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), 'road', lv, f => f
    .replace('#include <common>', '#include <common>\nvarying vec2 vLS; varying vec3 vW; float paintK; uniform sampler2D uRef; uniform mat4 uRefM; uniform float uRefK;')
    .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 t2=texture2D(map,vMapUv*.171+.3).rgb; diffuseColor.rgb*=.55+t2*2.6; ${wetF}
      float big=fbm(vW.xz*.05); diffuseColor.rgb*=.78+big*.45;
      float al=abs(vLS.x), lane=(al-1.5)/3.5, lf=fract(lane);
      float track=smoothstep(.13,.0,abs(abs(lf-.5)-.23)); diffuseColor.rgb*=1.-.16*track*(.6+.4*vn(vec2(vLS.y*.05,lane)));
      float oil=smoothstep(.12,.0,abs(lf-.5))*smoothstep(.45,.8,vn(vec2(vLS.y*.22,floor(lane)*7.))); diffuseColor.rgb*=1.-.33*oil;
      vec2 pc=floor(vec2(vLS.x*.4,vLS.y*.11)); float patchy=step(.93,h21(pc)); diffuseColor.rgb*=1.-.28*patchy;
      float px=fwidth(vLS.x)+.012, py=fwidth(vLS.y)+.03; float dash=smoothstep(-py,py,1.5-abs(mod(vLS.y,9.)-4.5));
      float ln=0.; for(int i=1;i<3;i++){ ln=max(ln,smoothstep(px,-px,abs(al-1.5-3.5*float(i))-.07)*dash); }
      ln=max(ln,smoothstep(px,-px,abs(al-1.85)-.07)); ln=max(ln,smoothstep(px,-px,abs(al-11.6)-.07));
      float wear=smoothstep(.22,.62,fbm(vW.xz*1.7)+.18); paintK=ln*wear; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.71,.66),paintK*.9);
      diffuseColor.rgb*=1.-.45*uWet;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*.95+.08,.38,uWet*.8); roughnessFactor=mix(roughnessFactor,.04,pud); roughnessFactor=mix(roughnessFactor,.5,paintK*.6*(1.-uWet));')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 rp=vW.xz*2.2; float rr=uWet*pud; vec3 rip=vec3(0.); { vec2 c=floor(rp),q=fract(rp)-.5; float t=fract(uTime*1.4+h21(c)); float d=length(q); rip.xz=normalize(q+1e-4)*sin((d-t*.5)*50.)*smoothstep(.08,0.,abs(d-t*.5))*(1.-t); } normal=normalize(mix(normal,nUp,clamp(pud*.96+uWet*.3,0.,1.))+ (viewMatrix*vec4(rip*.35*rr,0.)).xyz);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*lampPool(vLS)*uNight*uNight*4.2;')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.35))*(1.-.75*uWet);') // لمعة العمود متعملش بقعة بيضا على الأسفلت المبلول
    .replace('#include <opaque_fragment>', `if(uRefK>.01){ vec4 rc=uRefM*vec4(vW,1.); vec2 ru=rc.xy/rc.w+(normal-nUp).xy*vec2(.10,.16); float ndv=clamp(dot(nUp,normalize(vViewPosition)),0.,1.), fr=.05+.95*pow(max(1.-ndv,0.),4.2), sp=mix(.055,.004,pud), jt=(h21(gl_FragCoord.xy)-.5)*.7; vec3 rf=vec3(0.); for(int i=0;i<6;i++){ float o=(float(i)+jt-2.5)/2.5; rf+=min(texture2D(uRef,ru+vec2(o*sp*.12*sin(float(i)*2.4),o*sp)).rgb,vec3(2.6)); } outgoingLight=mix(outgoingLight,rf/6.,clamp(fr*mix(.62,.96,pud),0.,.95)*uRefK); }
#include <opaque_fragment>`), { uRef: U.refl, uRefM: U.reflM, uRefK: U.reflK });
  const ls2 = (m, key, extra) => hook(m, key, lv, f => f.replace('#include <common>', '#include <common>\nvarying vec2 vLS; varying vec3 vW;').replace('#include <map_fragment>', `#include <map_fragment>\n${extra} diffuseColor.rgb*=1.-.35*uWet;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,uWet*.8);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*lampPool(vLS)*uNight*uNight*3.8;'));
  W.walk = ls2(S({ map: tex('pave_d'), normalMap: tex('pave_n', false), roughnessMap: tex('pave_r', false), color: 0xd8cfc6 }), 'walk', 'diffuseColor.rgb*=.7+.6*fbm(vW.xz*.35);');
  W.kerb = ls2(S({ map: tex('concrete_d'), color: 0xffffff, roughness: .8 }), 'kerb', `float st=step(.5,fract(vLS.y*.5)); float gr=fbm(vW.xz*3.); diffuseColor.rgb=mix(vec3(.04),${IN ? 'vec3(.74,.72,.66)' : 'vec3(.80,.52,.05)'},st)*(.6+.6*gr);`);
  W.wallc = ls2(S({ map: tex('plaster_d'), normalMap: tex('plaster_n', false), roughness: .85, color: 0xf0e6d2 }), 'wallc', 'diffuseColor.rgb*=.62+.65*fbm(vec2(vLS.y*.6,vW.y*2.));');
  W.median = ls2(S({ map: tex('ground_d'), color: 0xa09a86, roughness: .95 }), 'median', 'float gg=smoothstep(.42,.6,fbm(vW.xz*.9)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.14,.045)*(.6+fbm(vW.xz*14.)),gg*.85);');
  // الأرض والشط
  W.ground = hook(S({ map: tex('ground_d'), roughness: .95, color: 0xb5afa3 }), 'ground', v => v.replace('#include <common>', '#include <common>\nattribute float sand; varying float vSand; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSand=sand; vW=(modelMatrix*vec4(position,1.)).xyz;'), f => f
    .replace('#include <common>', '#include <common>\nvarying float vSand; varying vec3 vW; uniform sampler2D sandM; float wetS,foam;')
    .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 sd=texture2D(sandM,vW.xz*.22).rgb; vec3 sd2=texture2D(sandM,vW.xz*.031).rgb; sd=pow(max(sd*(.5+sd2*1.6),0.),vec3(.8))*vec3(1.75,1.55,1.25);
      float sk=smoothstep(.35,.65,vSand); diffuseColor.rgb*=.75+.5*fbm(vW.xz*.08); diffuseColor.rgb=mix(diffuseColor.rgb,sd,sk);
      float swell=.16*sin(uTime*.55+vn(vW.xz*.03)*9.)+.05*sin(uTime*1.3+vW.x*.2); float dl=vW.y-(${SEAY.toFixed(1)}+.10+swell*.7);
      wetS=sk*smoothstep(.55,.0,dl); diffuseColor.rgb*=1.-.45*wetS;
      foam=sk*smoothstep(.09,.0,abs(dl-.02))*smoothstep(.35,.6,fbm(vW.xz*2.3+uTime*.05)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9),foam*.85); diffuseColor.rgb*=1.-.3*uWet;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.25,wetS*(1.-foam));'), { sandM: { value: tex('sand_d') } });
  W.street = S({ map: tex('asphalt_d', true), color: 0x8d8b88, roughness: .92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -30 });
  // الواجهات
  const fd = tex('facade_d'), fm = tex('facade_m', false), fn = tex('facade_n', false); for (const t of [fd, fm, fn]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  W.facade = hook(S({ color: 0xffffff, roughness: .85, vertexColors: true }), 'facade', v => v
    .replace('#include <common>', '#include <common>\nattribute vec4 fa; attribute vec2 fb; attribute vec2 fuv; flat varying vec4 vA; flat varying vec2 vB; varying vec2 vF; varying vec3 vW; varying vec3 vTan;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=fa; vB=fb; vF=fuv; vW=(modelMatrix*vec4(position,1.)).xyz; vTan=normalize(mat3(viewMatrix)*(cross(vec3(0.,1.,0.),normal)+vec3(1e-5,0.,0.)));'), f => f
    .replace('#include <common>', `#include <common>\nflat varying vec4 vA; flat varying vec2 vB; varying vec2 vF; varying vec3 vW; varying vec3 vTan; uniform sampler2D fD,fM,fN; vec3 fMask; vec2 fCell; vec2 fAt; vec2 fdx,fdy; float fHash,fWin,shop;`)
    .replace('#include <map_fragment>', `
      float floors=vA.x, seed=vA.y, sty=vA.z, bays=vA.w; vec2 fu=vF; fCell=floor(fu); vec2 q=fract(fu); fHash=h21(fCell+seed*37.13+3.); float h2=h21(fCell.yx*1.7+seed*91.7);
      shop=(fu.y<1.)?1.:0.; float bal=mod(floor(vB.x/exp2(fCell.x)+.0001),2.);
      float row=shop>.5?3.:(bal>.5?2.:(sty<.5?0.:1.)); float col=floor(fHash*4.); if(sty<.5&&row<.5) col=floor(fract(seed*7.7)*2.)*2.+floor(fHash*2.); if(row==1.&&h21(vec2(seed,5.))>.4&&fHash<.6) col=floor(fract(seed*3.3)*4.);
      if(shop>.5&&vB.y<.5) col=fHash<.3?2.:1.;
      fdx=dFdx(fu)*.25; fdy=dFdy(fu)*.25; fdx.y=-fdx.y; fdy.y=-fdy.y; fAt=(vec2(col,3.-row)+clamp(q,.004,.996))*.25; 
      vec4 fc=textureGrad(fD,fAt,fdx*vec2(1.,-1.),fdy*vec2(1.,-1.)); fMask=textureGrad(fM,fAt,fdx*vec2(1.,-1.),fdy*vec2(1.,-1.)).rgb; fWin=1.;
      if(fu.y>=floors||bays<.5){ fc.rgb=vec3(.72); fMask=vec3(1.,0.,1.); fWin=0.; }
      vec3 pl=diffuseColor.rgb*1.12; float grime=fbm(vec2(vW.x+vW.z,vW.y*.35)*.55+seed*9.); float streak=vn(vec2((vW.x+vW.z)*2.2,vW.y*.12)+seed); pl*=.68+.42*grime+.12*streak; pl*=mix(1.,.8,smoothstep(2.,0.,vW.y));
      float peel=smoothstep(.62,.70,fbm(vec2(vW.x+vW.z,vW.y)*.33+seed*5.))*step(sty,1.5)*.7; pl=mix(pl,vec3(.36,.33,.29),peel);
      vec3 fcol=fc.rgb*fc.rgb*1.15; diffuseColor.rgb=mix(fcol*(row==0.?1.5:1.6), pl*fc.rgb*1.32, fMask.r); diffuseColor.a=1.;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.88,.07,smoothstep(.6,.95,fMask.g)*fWin);')
    .replace('#include <normal_fragment_maps>', `if(fWin>.5){ vec3 nt=textureGrad(fN,fAt,fdx*vec2(1.,-1.),fdy*vec2(1.,-1.)).xyz*2.-1.; vec3 T=normalize(vTan), B=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); normal=normalize(normal*nt.z+T*nt.x*1.2+B*nt.y*1.2); float gl=smoothstep(.6,.95,fMask.g); normal=normalize(normal+T*(fHash-.5)*.05*gl+B*(h2-.5)*.04*gl); }`)
    .replace('#include <emissivemap_fragment>', `float lit=step(1.-(shop>.5?.75*step(.5,vB.y):.34),fHash)*uNight; vec3 lc=mix(vec3(1.,.72,.40),vec3(.86,.93,1.),step(.72,h2)); totalEmissiveRadiance+=lit*fMask.g*fWin*lc*(shop>.5?.85:(.35+.75*h2))*(fMask.g<.95?.75+0.*fMask.b:.55);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.36)*uNight*uNight*vB.y*(.16+.75*smoothstep(18.,1.,vW.y));`), { fD: { value: fd }, fM: { value: fm }, fN: { value: fn } });
  W.roof = S({ map: tex('ground_d', true, 1), color: 0xa39c90, roughness: .95 });
  W.det = S({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }); W.metal = S({ color: 0x24282b, roughness: .5, metalness: .6 });
  W.pole = S({ color: 0x3d4a50, roughness: .45, metalness: .5 }); W.bulb = S({ color: 0xfff2d8, emissive: 0xffb866, emissiveIntensity: 0 });
  W.rock = S({ map: tex('concrete_d'), normalMap: tex('concrete_n', false), color: 0xe8ded0, roughness: .9 });
  W.stone = S({ map: tex('stone_d'), normalMap: tex('stone_n', false), roughnessMap: tex('stone_r', false), color: 0xf6e6cc });
  W.frond = hook(S({ map: canvasTex(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 52; i++) { const x = 8 + i / 52 * 480, L = 58 * Math.sin(Math.min(1, i / 9 + .25) * 1.57) * (1 - Math.pow(i / 56, 5)); for (const s of [1, -1]) { g.strokeStyle = `hsl(${72 + Math.random() * 20},${32 + Math.random() * 14}%,${22 + Math.random() * 16}%)`; g.lineWidth = 4.6; g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 26, h / 2 + s * L); g.stroke(); } } g.strokeStyle = '#8d8a50'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(506, h / 2); g.stroke(); }), alphaTest: .4, side: THREE.DoubleSide, roughness: .75 }), 'frond', v => v.replace('#include <common>', '#include <common>\nuniform float uTime,uWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat pw=length(position.xz); vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; transformed.y+=sin(uTime*(1.4+uWet)+position.x*1.3+ip.x)*.05*pw*(1.+uWet*2.); transformed.x+=sin(uTime*(1.1+uWet)+ip.z)*.03*pw*(1.+uWet*4.);'), f => f);
  W.bark = S({ map: tex('bark_d'), normalMap: tex('bark_n', false), color: 0xb09c86, roughness: .95 });
}
// ---------- بناء شرايط الطريق ----------
function ribbon(s0, s1, rows, uvs, ox, oz, step = 5) { // rows: [l,y] لكل نقطة عرضية ، كل زوج شريحة
  const P = [], Nn = [], UV = [], LS = [], I = [], n = Math.max(1, Math.round((s1 - s0) / step)), o = {}; 
  for (let r = 0; r + 1 < rows.length; r += 2) {
    const [l0, y0] = rows[r], [l1, y1] = rows[r + 1], b0 = P.length / 3; const dl = l1 - l0, dy = y1 - y0, k = Math.hypot(dl, dy); const nl = -dy / k, ny = dl / k; let d = 0;
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n; at(s, 0, o); const sx = o.tz, sz = -o.tx; // اتجاه البحر
      for (const [l, y, a] of [[l0, y0, 0], [l1, y1, k]]) { P.push(o.x + sx * l - ox, y, o.z + sz * l - oz); Nn.push(sx * nl, ny, sz * nl); UV.push((a + l0) * uvs, s * uvs); LS.push(l, s); }
    }
    for (let i = 0; i < n; i++) { const a = b0 + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('ls', new THREE.Float32BufferAttribute(LS, 2)); g.setIndex(I); return g;
}
const mesh = (g, m, o, x, z, cast = false) => { const h = new THREE.Mesh(g, m); h.position.set(x, 0, z); h.receiveShadow = true; h.castShadow = cast; o.add(h); return h; };
const CAP = {};
function strip(root, s0, s1) {
  const o = at((s0 + s1) / 2), ox = o.x, oz = o.z, R = (rows, uv, m, a = s0, b = s1, c) => mesh(ribbon(a, b, rows, uv, ox, oz), m, root, ox, oz, c);
  const br = onBridge((s0 + s1) / 2) || onBridge(s0) || onBridge(s1);
  R([[-KERB, 0], [-1.5, 0], [1.5, 0], [KERB, 0]], .28, W.road);
  // فتحات الدوران في الجزيرة
  let a = s0; const seg = []; for (let s = s0; s <= s1 + .01; s += 5) { if (isGap(s) || s >= s1) { if (s > a) seg.push([a, s]); a = s + 5; } }
  for (const [p, q] of seg) if (q - p >= 5) { R([[-1.5, .17], [1.5, .17]], .3, W.median, p, q); R([[-1.5, 0], [-1.5, .17], [1.5, .17], [1.5, 0]], .4, W.kerb, p, q); R([[-1.52, .172], [-1.3, .172], [1.3, .172], [1.52, .172]], .4, W.kerb, p, q); }
  for (const [p, q] of seg) if (q - p >= 5) for (const e of [p, q]) if (e < 1 || isGap(e - 5) || isGap(e) || isGap(e + 5) || e > C.len - 1) { const c = at(e), m = mesh(CAP.g ??= new THREE.BoxGeometry(3, .165, .08), CAP.m ??= S({ color: 0x8d897f, roughness: .85 }), root, c.x, c.z); m.position.y = .083; m.rotation.y = c.yaw; }
  let g0 = null; for (let s = s0; s < s1; s += 5) { if (isGap(s) || isGap(s + 5)) R([[-1.5, 0], [1.5, 0]], .28, W.road, s, s + 5); }
  R([[br ? -WALKIN : -WALKIN - .8, .16], [-KERB - .25, .16], [KERB + .25, .16], [IN ? WALKIN + .8 : WALL, .16]], .33, W.walk);
  R([[-KERB - .28, .162], [-KERB, .162], [-KERB, .162], [-KERB, 0], [KERB, 0], [KERB, .162], [KERB, .162], [KERB + .28, .162]], .4, W.kerb);
  if (IN) return;
  // سور الكورنيش
  R([[WALL, .16], [WALL, .62], [WALL, .62], [WALL + .05, .95], [WALL + .05, .95], [WALL + .5, .95], [WALL + .5, .95], [WALL + .5, br ? -1.3 : -4.6]], .4, W.wallc, s0, s1, true);
  R([[WALL - .45, .16], [WALL - .45, .52], [WALL - .45, .52], [WALL, .52]], .4, W.wallc);
  if (br) R([[-WALKIN - .4, -1.3], [-WALKIN - .4, 1.0], [-WALKIN - .4, 1.0], [-WALKIN, 1.0], [-WALKIN, 1.0], [-WALKIN, .16]], .4, W.wallc, Math.max(s0, C.bridge[0]), Math.min(s1, C.bridge[1]), true);
}
// ---------- العمارات ----------
const PAL = [[0xe6d7b8, 0xdcc9a4, 0xe9dfc9, 0xcbb68f, 0xd8c6b0, 0xe3cfae], [0xe8e2d4, 0xd9d2c5, 0xc9b79c, 0xd6c0a4, 0xe2dccf, 0xbfb4a4, 0xe0c7a8], [0xf0ece2, 0xdadad6, 0xcfc4b2, 0xc7a98a, 0xe5d4bd], [0xb8a48c, 0xcdb79a, 0xd9cfc0, 0xa79c8e], [0xf2eee4, 0xdfe6ea, 0xe9dcc3]];
const col = new THREE.Color();
export let BLD = [];
function buildings(root) {
  const n = Math.ceil(C.len / CH), ck = Array.from({ length: n }, () => []);
  const clear = IN ? [] : [[2052, -46, 34], [3830, -52, 16]].map(([a, l, r]) => ({ ...at(a, l), r }));
  C.b.forEach((b, i) => { const r = rng(i * 7919 + 13), P = []; for (let k = 0; k < b[4].length; k += 2) P.push([b[4][k] / 10, -b[4][k + 1] / 10]); { let x = 0, z = 0; for (const q of P) { x += q[0] / P.length; z += q[1] / P.length; } if (clear.some(c => Math.hypot(c.x - x, c.z - z) < c.r)) return; } const o = { s: b[0], d: b[1], f: b[2], st: b[3], P, id: i, seed: r(), c: PAL[b[3]][Math.floor(r() * PAL[b[3]].length)], walls: [], r }; BLD.push(o); ck[clamp(Math.floor(o.s / CH), 0, n - 1)].push(o); });
  const o = {}, p = {};
  ck.forEach((list, ci) => {
    if (!list.length) return; at((ci + .5) * CH, 0, o); const ox = o.x, oz = o.z;
    const P = [], Nn = [], FA = [], FB = [], FU = [], CO = [], I = [], RP = [], RN = [], RU = [], RI = [];
    for (const b of list) {
      const H = b.f * 3.1 + .95 * (b.f > 2 ? 1 : .3); b.H = b.f * 3.1; at(b.s, 0, p); col.set(b.c); const m = b.P.length;
      for (let k = 0; k < m; k++) {
        const A = b.P[k], B = b.P[(k + 1) % m], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz); if (L < .15) continue;
        const nx = -dz / L, nz = dx / L, mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; at(b.s, 0, p);
        const toR = ((p.x - mx) * nx + (p.z - mz) * nz) / Math.max(1, Math.hypot(p.x - mx, p.z - mz)); const front = toR > .45 && b.d < 75 && b.st !== 4;
        const bays = L < 2.2 ? 0 : Math.max(1, Math.round(L / 3.4)); let mask = 0; if (bays && b.f > 1 && b.st !== 4) { const pr = b.r(); for (let q = 0; q < Math.min(bays, 20); q++) { const on = front ? (b.st === 2 ? true : pr < .3 ? q % 2 === 0 : pr < .6 ? (q === 0 || q === bays - 1) : pr < .85 ? q % 3 !== 1 : q % 2 === 1) : b.r() < .25; if (on) mask |= 1 << q; } }
        b.walls.push({ A, B, L, nx, nz, front, bays, mask }); const v = P.length / 3;
        for (const [x, z, u] of [[A[0], A[1], 0], [B[0], B[1], bays || 1]]) for (const y of [b.st === 4 ? -2 : -.3, H]) { P.push(x - ox, y, z - oz); Nn.push(nx, 0, nz); FA.push(b.f, b.seed, b.st, bays); FB.push(mask, b.d < 60 ? 1 : 0); FU.push(u, y / 3.1); CO.push(col.r, col.g, col.b); }
        I.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
      }
      const base = RP.length / 3, sh = b.P.map(q => new THREE.Vector2(q[0], q[1])); for (const q of b.P) { RP.push(q[0] - ox, b.H + .02, q[1] - oz); RN.push(0, 1, 0); RU.push(q[0] * .12, q[1] * .12); }
      for (const t of THREE.ShapeUtils.triangulateShape(sh, [])) RI.push(base + t[0], base + t[2], base + t[1]);
    }
    const F = (a, n) => new THREE.Float32BufferAttribute(a, n), g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(Nn, 3)); g.setAttribute('fa', F(FA, 4)); g.setAttribute('fb', F(FB, 2)); g.setAttribute('fuv', F(FU, 2)); g.setAttribute('color', F(CO, 3)); g.setIndex(I); mesh(g, W.facade, root, ox, oz, true);
    const h = new THREE.BufferGeometry(); h.setAttribute('position', F(RP, 3)); h.setAttribute('normal', F(RN, 3)); h.setAttribute('uv', F(RU, 2)); h.setIndex(RI); mesh(h, W.roof, root, ox, oz).material.side = THREE.DoubleSide;
  });
  return ck;
}
function b64(s, T) { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); }
function ground(root) {
  const p = b64(C.g.p, Int32Array), y = b64(C.g.y, Int16Array), s = b64(C.g.s, Uint8Array), I = b64(C.g.i, Uint32Array), n = y.length;
  const P = new Float32Array(n * 3), UV = new Float32Array(n * 2), SD = new Float32Array(n); for (let i = 0; i < n; i++) { P[i * 3] = p[i * 2] / 10; P[i * 3 + 1] = y[i] / 100; P[i * 3 + 2] = -p[i * 2 + 1] / 10; UV[i * 2] = P[i * 3] * .1; UV[i * 2 + 1] = P[i * 3 + 2] * .1; SD[i] = s[i]; }
  // نقسم الأرض مربعات كبيرة عشان الاستبعاد من الكاميرا
  const cells = new Map(); for (let t = 0; t < I.length; t += 3) { const k = Math.floor(P[I[t] * 3] / 1200) + '_' + Math.floor(P[I[t] * 3 + 2] / 1200); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(I[t], I[t + 1], I[t + 2]); }
  for (const [, ix] of cells) { const g = new THREE.BufferGeometry(), mp = new Map(), idx = [], a = [], u = [], q = []; for (const i of ix) { if (!mp.has(i)) { mp.set(i, mp.size); a.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); u.push(UV[i * 2], UV[i * 2 + 1]); q.push(SD[i]); } idx.push(mp.get(i)); } g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('sand', new THREE.Float32BufferAttribute(q, 1)); g.setIndex(idx); g.computeVertexNormals(); const nn = g.attributes.normal; if (nn.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); } mesh(g, W.ground, root, 0, 0); }
  // الشوارع الجانبية
  const by = new Map(), o = {}; for (const [w, c] of C.st) {
    const pts = []; for (let i = 0; i < c.length; i += 2) pts.push([c[i] / 10, -c[i + 1] / 10]); const k = Math.floor(pts[0][0] / 800) + '_' + Math.floor(pts[0][1] / 800); if (!by.has(k)) by.set(k, { P: [], U: [], I: [] }); const G = by.get(k); let d = 0;
    pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; if (i) d += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); const v = G.P.length / 3; for (const e of [-1, 1]) { G.P.push(q[0] - dz / l * e * w / 2, -.03, q[1] + dx / l * e * w / 2); G.U.push(e * w * .1, d * .2); } if (i) G.I.push(v - 2, v - 1, v, v - 1, v + 1, v); });
  }
  for (const [, G] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(G.I); mesh(g, W.street, root, 0, 0).material.side = THREE.DoubleSide; }
}
// ---------- قطع التفاصيل المتكررة ----------
const K = {};
const colored = (list) => { const B = new Builder(); for (const [g, m, c] of list) B.add(g, 0, m, c); return mergeGeos(B.g.get(0)); };
export const SIGNS = ['صيدلية الشاطئ', 'كشري البحر', 'مقهى الكورنيش', 'فول وطعمية الثغر', 'مخبز الأنفوشي', 'أسماك أبو قير', 'مكتبة المنار', 'سوبر ماركت النورس', 'حلواني القلعة', 'عصير قصب', 'موبايلات الإسكندرية', 'جزارة الأمانة', 'ملابس الرمل', 'كافيه الفنار', 'مشويات بحري', 'نظارات البصر', 'أيس كريم المينا', 'دكتور أسنان', 'فطير وحواوشي', 'بن المنشية', 'خضار وفاكهة', 'كهرباء ونجف', 'ساعات زمان', 'مغسلة السرعة', 'معمل تحاليل', 'أحذية سموحة', 'كبدة اسكندراني', 'لعب أطفال', 'ورد وهدايا', 'حلاق الأسطى', 'سياحة وسفر', 'عطارة الثغر'];
function initKit() {
  const c = 0xffffff;
  // بلكونات: مصمتة، حديد، زجاج
  const slab = [new THREE.BoxGeometry(3.3, .16, 1.25), M(0, -.08, .62), 0xf4f0e8];
  const bars = (n, w, d, h, col) => { const l = []; for (let i = 0; i <= n; i++) l.push([new THREE.BoxGeometry(.022, h, .022), M(-w / 2 + w * i / n, h / 2, d), col]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) l.push([new THREE.BoxGeometry(.022, h, .022), M(s * w / 2, h / 2, d * i / 3 + .05), col]); l.push([new THREE.BoxGeometry(w + .05, .05, .06), M(0, h, d), col], [new THREE.BoxGeometry(w, .03, .03), M(0, .08, d), col]); for (const s of [-1, 1]) l.push([new THREE.BoxGeometry(.06, .05, d), M(s * w / 2, h, d / 2), col]); return l; };
  K.bal0 = colored([slab, [new THREE.BoxGeometry(3.3, .95, .1), M(0, .475, 1.2), c], [new THREE.BoxGeometry(.1, .95, 1.2), M(-1.6, .475, .6), c], [new THREE.BoxGeometry(.1, .95, 1.2), M(1.6, .475, .6), c], [new THREE.BoxGeometry(3.4, .08, .2), M(0, .98, 1.2), 0xf6f2ea], [new THREE.BoxGeometry(2.6, .4, .03), M(0, .45, 1.26), 0xcfc8ba]]);
  K.bal1 = colored([slab, ...bars(11, 3.2, 1.18, .95, 0x1d2325), [new THREE.BoxGeometry(.18, .3, 1), M(-1.2, -.3, .5), 0xf0ece4], [new THREE.BoxGeometry(.18, .3, 1), M(1.2, -.3, .5), 0xf0ece4]]);
  K.bal2 = colored([slab, [new THREE.BoxGeometry(3.3, .5, .1), M(0, .25, 1.2), c], [new THREE.BoxGeometry(.1, .9, 1.2), M(-1.6, .45, .6), c], [new THREE.BoxGeometry(.1, .9, 1.2), M(1.6, .45, .6), c], [new THREE.CylinderGeometry(.025, .025, 3.2, 8), M(0, .72, 1.2, 0, 0, Math.PI / 2), 0xb9bdbf], [new THREE.CylinderGeometry(.025, .025, 3.2, 8), M(0, .92, 1.2, 0, 0, Math.PI / 2), 0xb9bdbf]]);
  K.ac = colored([[new THREE.BoxGeometry(.8, .55, .3), M(0, 0, .2), 0xe4e2da], [new THREE.CylinderGeometry(.21, .21, .02, 16), M(-.12, 0, .355, Math.PI / 2), 0x33363a], [new THREE.BoxGeometry(.9, .03, .35), M(0, -.29, .18), 0x55504a]]);
  const aw = new THREE.BoxGeometry(3.3, .04, 1.5), ap = aw.attributes.position; K.awn = colored([[aw, M(0, 0, .72, .3), c], [new THREE.BoxGeometry(3.3, .22, .02), M(0, -.32, 1.42), c]]);
  K.tank = colored([[new THREE.CylinderGeometry(.55, .55, 1.3, 14), M(0, 1.05, 0), 0xdfe3e6], [new THREE.CylinderGeometry(.2, .55, .2, 14), M(0, 1.8, 0), 0xcfd4d8], [new THREE.BoxGeometry(1.2, .4, 1.2), M(0, .2, 0), 0x8f8a80]]);
  const dish = new THREE.SphereGeometry(.6, 14, 6, 0, 6.283, 0, .75); K.dish = colored([[dish, M(0, 1.0, 0, 2.2), 0xdedcd6], [new THREE.CylinderGeometry(.03, .03, 1, 6), M(0, .5, 0), 0x666666]]);
  K.shed = colored([[new THREE.BoxGeometry(3.4, 2.7, 3.2), M(0, 1.35, 0), 0xd8cdb8], [new THREE.BoxGeometry(.9, 2, .05), M(.6, 1, 1.62), 0x4b4038]]);
  // نخلة
  const tr = []; { const g = new THREE.CylinderGeometry(.19, .29, 7.4, 10, 14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 3.7, k = 1 + .10 * Math.cos(y * 11), bend = Math.sin(y / 7.4 * 1.6) * .25; p.setXYZ(i, p.getX(i) * k + bend, y, p.getZ(i) * k); } g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1, uv.getY(i) * 5); K.trunk = g; }
  { const L = [], r = rng(4); for (let i = 0; i < 44; i++) { const a = i * 2.39996, t = i / 44, el = lerp(1.25, -.55, t) + (r() - .5) * .2, len = 3.0 + r() * .7, seg = 6, P = [], Nn = [], UV = [], I = []; const wd = .4; for (let k = 0; k <= seg; k++) { const u = k / seg, e = el - u * u * (1.25 - t * .4), px = 0; let x = 0, y = 0; const st = 8; for (let q = 0; q < st; q++) { const v = u * (q + .5) / st, ee = el - v * v * (1.25 - t * .4) * 1.1; x += Math.cos(ee) * len * u / st; y += Math.sin(ee) * len * u / st; } const w = wd * (u < .12 ? .35 + u * 5 : 1) * (1 - Math.pow(u, 6) * .5); for (const [o, sg] of [[-w, 0], [0, .5], [w, 1]]) { const dip = Math.abs(o) * .45; const cx = Math.cos(a), sx = Math.sin(a); P.push(x * cx - o * sx + .25, y + 7.35 - dip, x * sx + o * cx); const ny = Math.cos(ee0(el, u)), nh = -Math.sin(ee0(el, u)); Nn.push(cx * nh - sx * o * .5, Math.abs(ny) + .35, sx * nh + cx * o * .5); UV.push(u * .98 + .01, sg); } } for (let k = 0; k < seg; k++) for (const j of [0, 1]) { const b = k * 3 + j; I.push(b, b + 1, b + 3, b + 1, b + 4, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); L.push(g.toNonIndexed()); } K.frond = mergeGeos(L); K.frond.normalizeNormals?.(); }
  // عمود نور بدراعين
  const arm = s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 8.6, 0), V3(s * .5, 9.5, 0), V3(s * 1.7, 9.85, 0), V3(s * 2.9, 9.75, 0)]), 14, .05, 8);
  K.lamp = mergeGeos([new THREE.CylinderGeometry(.07, .13, 9, 12).translate(0, 4.5, 0), new THREE.CylinderGeometry(.24, .3, .7, 12).translate(0, .4, 0), new THREE.TorusGeometry(.13, .04, 6, 14).rotateX(Math.PI / 2).translate(0, 3, 0), arm(1), arm(-1), new THREE.BoxGeometry(.8, .1, .28).translate(3.1, 9.76, 0), new THREE.BoxGeometry(.8, .1, .28).translate(-3.1, 9.76, 0)].map(g => g.index ? g.toNonIndexed() : g));
  K.bulb = mergeGeos([new THREE.BoxGeometry(.6, .03, .2).translate(3.12, 9.70, 0), new THREE.BoxGeometry(.6, .03, .2).translate(-3.12, 9.70, 0)].map(g => g.toNonIndexed()));
  // بلوكات خرسانة حواليها البحر
  { const g = softBox(1.7, 1.7, 1.7, .16, 1), u = g.attributes.uv; K.block = g; }
  K.umb = colored([[new THREE.ConeGeometry(1.25, .5, 10, 1, true), M(0, 2.05, 0), c], [new THREE.CylinderGeometry(.025, .025, 2.1, 6), M(0, 1.05, 0), 0xe8e8e8], [new THREE.BoxGeometry(.5, .05, .5), M(.7, .42, .1), 0x2d64a8], [new THREE.BoxGeometry(.5, .5, .05), M(.7, .68, -.15), 0x2d64a8], [new THREE.BoxGeometry(.5, .05, .5), M(-.7, .42, .1), 0xf0f0ee], [new THREE.BoxGeometry(.5, .5, .05), M(-.7, .68, -.15), 0xf0f0ee]]);
  K.bench = colored([[softBox(1.9, .07, .45, .02), M(0, .46, 0), 0x7a5230], [softBox(1.9, .35, .06, .02), M(0, .75, -.2, -.15), 0x7a5230], [new THREE.BoxGeometry(.07, .46, .42), M(-.8, .23, 0), 0x22282b], [new THREE.BoxGeometry(.07, .46, .42), M(.8, .23, 0), 0x22282b]]);
  K.bin = colored([[new THREE.CylinderGeometry(.23, .19, .75, 14), M(0, .375, 0), 0x2f6d43], [new THREE.TorusGeometry(.23, .025, 6, 16), M(0, .75, 0, Math.PI / 2), 0x25543a]]);
  K.kiosk = colored([[softBox(2.6, 2.3, 1.8, .05), M(0, 1.15, 0), 0x2f77b8], [new THREE.BoxGeometry(2.2, 1.0, .06), M(0, 1.55, .9), 0x14181a], [new THREE.BoxGeometry(3.0, .1, 2.6), M(0, 2.36, .2), 0xe8e4da], [new THREE.BoxGeometry(2.4, .06, .4), M(0, 1.0, 1.05), 0xe0ddd2], ...Array.from({ length: 14 }, (_, i) => [new THREE.CylinderGeometry(.045, .045, .2, 8), M(-1 + i * .155, 1.14, 1.05), [0xc33a2c, 0xe0a41c, 0x2f8f4d, 0xf0f0f0][i % 4]])]);
  // أطلس اليفط
  const st = canvasTex(2048, 2048, (g, w, h) => { const bg = ['#14507e', '#9c1c1c', '#17613a', '#f0ece0', '#1a1a1c', '#c9851a', '#5a1f55', '#e8e4d8'], fg = ['#fff', '#ffe27a', '#fff', '#a01818', '#f2c14e', '#23140a', '#fff', '#12488f']; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; SIGNS.forEach((s, i) => { const x = (i % 2) * 1024, y = Math.floor(i / 2) * 128, k = (i * 5 + 3) % 8; g.fillStyle = bg[k]; g.fillRect(x, y, 1024, 128); g.fillStyle = fg[k]; g.globalAlpha = .9; g.fillRect(x + 8, y + 8, 1008, 4); g.fillRect(x + 8, y + 116, 1008, 4); g.globalAlpha = 1; g.font = `${i % 3 ? 82 : 78}px ${i % 3 ? 'Lalezar' : "'Aref Ruqaa'"}`; g.fillText(s, x + 512, y + 68, 960); }); });
  W.sign = S({ map: st, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: 0, roughness: .45 });
}
const ee0 = (el, u) => el - u * u;
function inst(root, geo, mat, list, cast = true, ox, oz) {
  if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length); m.position.set(ox, 0, oz); let c = false;
  list.forEach((a, i) => { a.m.elements[12] -= ox; a.m.elements[14] -= oz; m.setMatrixAt(i, a.m); if (a.c !== undefined) { c = true; m.setColorAt(i, col.set(a.c)); } }); if (c) list.forEach((a, i) => a.c === undefined && m.setColorAt(i, col.set(0xffffff)));
  m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); return m;
}
// تفاصيل قريبة لكل قطعة (بلكونات، يفط، نخل، عواميد، كراسي...)
export function detail(ci, ck, q = 1) {
  const root = new THREE.Group(), L = {}, push = (k, m, c) => (L[k] ??= []).push({ m, c }), r = rng(ci * 31 + 5), s0 = ci * CH, s1 = Math.min(C.len, s0 + CH), o = at(s0 + CH / 2), ox = o.x, oz = o.z, a = {};
  const SP = [], SN = [], SU = [], SI = [];
  for (const b of ck[ci]) {
    if (b.st === 4) continue; const type = b.st === 0 ? 1 : Math.floor(b.seed * 3), balc = 'bal' + type;
    for (const w of b.walls) {
      if (!w.front || !w.bays) continue; const bw = w.L / w.bays, dx = (w.B[0] - w.A[0]) / w.L, dz = (w.B[1] - w.A[1]) / w.L, yaw = Math.atan2(w.nx, w.nz), sg = bw / 3.4;
      for (let k = 0; k < Math.min(w.bays, 20); k++) {
        const x = w.A[0] + dx * bw * (k + .5), z = w.A[1] + dz * bw * (k + .5), on = w.mask >> k & 1;
        for (let f = 1; f < b.f; f++) { if (on) push(balc, M(x, f * 3.1, z, 0, yaw, 0, sg, 1, 1), b.c); else if (r() < .16) push('ac', M(x + dx * .9, f * 3.1 + .5, z + dz * .9, 0, yaw)); }
        if (b.d < 45) {
          if (r() < .8) { const si = Math.floor(r() * SIGNS.length), hw = bw * .47, e = .16, v = SP.length / 3, u0 = (si % 2) * .5 + .002, v1 = 1 - Math.floor(si / 2) / 16 - .002; const y0 = 2.5, y1 = 3.12; for (const [p, y, u, t] of [[-hw, y0, 0, 0], [hw, y0, 1, 0], [-hw, y1, 0, 1], [hw, y1, 1, 1]]) { SP.push(x + dx * p + w.nx * e - ox, y, z + dz * p + w.nz * e - oz); SN.push(w.nx, 0, w.nz); SU.push(u0 + (u) * .496, v1 - (1 - t) * .0585); } SI.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); push('awnb', M(x + w.nx * .08, 2.81, z + w.nz * .08, 0, yaw, 0, bw * .95, .66, .14), 0x2a2a2a); }
          if (r() < .4) push('awn', M(x, 2.45, z, 0, yaw, 0, sg, 1, 1), [0x9c2a24, 0x24613c, 0x1d4f86, 0xd9cfae, 0xc0761e][Math.floor(r() * 5)]);
        }
      }
    }
    if (b.d < 90) { let cx = 0, cz = 0; for (const p of b.P) { cx += p[0] / b.P.length; cz += p[1] / b.P.length; } push('shed', M(cx, b.H, cz, 0, r() * 6)); for (let i = 0; i < 3; i++) { const p = b.P[Math.floor(r() * b.P.length)], t = .35 + r() * .3; push(r() < .5 ? 'tank' : 'dish', M(lerp(p[0], cx, t), b.H, lerp(p[1], cz, t), 0, r() * 6)); } }
  }
  if (SP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(SN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(SU, 2)); g.setIndex(SI); mesh(g, W.sign, root, ox, oz); }
  const br = s => s > C.bridge[0] - 12 && s < C.bridge[1] + 12;
  for (let s = Math.ceil(s0 / LAMP) * LAMP; s < s1; s += LAMP) { if (!isGap(s)) { at(s, 0, a); push('lamp', M(a.x, .1, a.z, 0, a.yaw)); push('bulb', M(a.x, .1, a.z, 0, a.yaw)); } if (!br(s)) for (const e of [11.3, 22.6]) { if (isGap(s + e) || s + e > s1) continue; at(s + e, (r() - .5) * .5, a); const k = .85 + r() * .4, y = r() * 6; push('trunk', M(a.x, .1, a.z, 0, y, 0, k)); push('frond', M(a.x, .1, a.z, 0, y, 0, k)); } }
  for (let s = s0 + 11; s < s1; s += 27) if (!br(s) && !nogo(s) && r() < .75 && !C.stations.some(q => Math.abs(q[1] - s) < 16)) { at(s, -16.7, a); const k = .62 + r() * .3, y = r() * 6; push('trunk', M(a.x, .1, a.z, 0, y, 0, k)); push('frond', M(a.x, .1, a.z, 0, y, 0, k)); }
  if (IN) for (let s = s0 + 18; s < s1; s += 31) if (!nogo(s) && r() < .6 && !C.stations.some(q => Math.abs(q[1] - s) < 16)) { at(s, 16.7, a); const k = .62 + r() * .3, y = r() * 6; push('trunk', M(a.x, .1, a.z, 0, y, 0, k)); push('frond', M(a.x, .1, a.z, 0, y, 0, k)); }
  for (let s = s0 + 6; s < s1; s += 22) { if (nogo(s) || nogo(s + 9)) continue; at(s, 17.2, a); if (r() < (IN ? .12 : .55) && !br(s)) push('bench', M(a.x, .16, a.z, 0, a.yaw + Math.PI / 2 + Math.PI)); if (r() < .3) { at(s + 6, -17.2, a); push('bin', M(a.x, .16, a.z)); } if (r() < .10 && !br(s)) { at(s + 9, 17.2, a); push('kiosk', M(a.x, .16, a.z, 0, a.yaw - Math.PI / 2)); } }
  if (!IN) { // الشط
  for (let s = s0; s < s1; s += 1.6) { const d = shore(s); if (br(s)) continue; if (d < 60 && d > 5) { for (let k = 0; k < 2; k++) if (r() < .8) { at(s + r(), d - 3 + k * 2.2 + r() * 2, a); push('block', M(a.x, -2.9 + r() * .55 - k * .3, a.z, r() * 6, r() * 6, r() * 6, .75 + r() * .5)); } } }
  const d0 = shore(s0 + CH / 2); if (d0 > 52 && d0 < 200 && !br(s0) && !br(s1)) { const c = [0xd8392f, 0x2f6fc0, 0xf0c02c, 0x2f9a5a, 0xf3efe6][Math.floor(r() * 5)], c2 = 0xf5f2ea; for (let s = s0 + 8; s < s1 - 4; s += 4.4) for (let l = 27; l < d0 - 12; l += 4.8) if (r() < .7 && shore(s) > l + 10) { at(s + r(), l + r(), a); push('umb', M(a.x, Math.min(-.1, -3.1 + (shore(s) - l) * .06) - .05, a.z, 0, a.yaw - Math.PI / 2 + r() * .5), r() < .6 ? c : c2); } }
  }
  const box = K.unit ??= colored([[new THREE.BoxGeometry(1, 1, 1), null, 0xffffff]]);
  const mm = { bal0: W.det, bal1: W.det, bal2: W.det, ac: W.det, awn: W.det, awnb: W.det, tank: W.det, dish: W.det, shed: W.det, trunk: W.bark, frond: W.frond, lamp: W.pole, bulb: W.bulb, block: W.rock, umb: W.det, bench: W.det, bin: W.det, kiosk: W.det };
  for (const k in L) inst(root, k === 'awnb' ? box : K[k], mm[k], L[k], !['bulb', 'ac', 'awnb'].includes(k), ox, oz);
  root.traverse(m => { m.updateMatrix(); m.matrixAutoUpdate = false; }); return root;
}
// ---------- البحر ----------
export function makeSea(scene) {
  const g = new THREE.PlaneGeometry(2, 2, 150, 150).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), f = v => Math.sign(v) * (Math.abs(v) * 60 + Math.pow(Math.abs(v), 5) * 9000); p.setXYZ(i, f(x), 0, f(z)); }
  const n = tex('water_n', false);
  const m = hook(S({ color: 0x06303c, roughness: .09, metalness: 0, envMapIntensity: 1.25 }), 'sea', v => v.replace('#include <common>', '#include <common>\nuniform float uTime,uWet; varying vec3 vW;').replace('#include <begin_vertex>', `#include <begin_vertex>
     vW=(modelMatrix*vec4(position,1.)).xyz; float fd=1./(1.+length(position.xz)*.004); float am=(.10+.45*uWet)*fd; vec2 w=vW.xz; transformed.y+=am*(sin(dot(w,vec2(.11,.17))+uTime*.9)+.6*sin(dot(w,vec2(-.23,.16))+uTime*1.25)+.35*sin(dot(w,vec2(.41,-.37))+uTime*1.9)); vW.y=transformed.y;`), f => f
    .replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D wn; float cap;')
    .replace('#include <map_fragment>', `float sh=fbm(vW.xz*.006); vec3 deep=mix(vec3(.004,.050,.085),vec3(.008,.115,.135),sh); diffuseColor.rgb=mix(deep,vec3(.05,.085,.09),uWet*.8)*(1.-.4*uNight*uNight);
      float dc=length(vW-cameraPosition); float cr=fbm(vW.xz*vec2(.10,.17)+uTime*vec2(.05,.09)); cap=smoothstep(.70-.13*uWet,.80,cr)*smoothstep(.35,.7,fbm(vW.xz*1.3+uTime*.3))*(1.-uNight*.7)*smoothstep(1800.,200.,dc); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),cap*.8);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.07,.30,smoothstep(50.,2500.,dc)),.8,cap);')
    .replace('#include <normal_fragment_maps>', `vec3 n1=texture2D(wn,vW.xz*.045+uTime*vec2(.012,.018)).xyz*2.-1., n2=texture2D(wn,vW.zx*.11-uTime*vec2(.022,.013)).xyz*2.-1., n3=texture2D(wn,vW.xz*.0091+uTime*vec2(.003,.002)).xyz*2.-1.; float nk=mix(.62,.16,smoothstep(30.,1500.,dc))*(1.+uWet*.9); vec2 nn=(n1.xy+n2.xy*.8+n3.xy*1.3)*nk; normal=normalize((viewMatrix*vec4(nn.x,1.,nn.y,0.)).xyz);`), { wn: { value: n } });
  const s = new THREE.Mesh(g, m); s.position.y = SEAY; s.frustumCulled = false; s.receiveShadow = true; scene.add(s); return s;
}
export function buildWorld(scene) {
  initKit(); const st = new THREE.Group(); scene.add(st); ground(st); const n = Math.ceil(C.len / CH); for (let i = 0; i < n; i++) strip(st, i * CH, Math.min(C.len, (i + 1) * CH));
  const ck = buildings(st); st.traverse(m => { m.updateMatrix(); m.matrixAutoUpdate = false; }); return { st, ck, n };
}
export { K, mesh, S, hook, colored, inst };
