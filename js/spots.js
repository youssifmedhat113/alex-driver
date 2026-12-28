// علامات في الشارع: مكان نزول الركاب، البنزينة، والكمين
import { THREE, U, canvasTex, Builder, softBox, M, clamp, V3 } from './core.js';
import * as W from './world.js';
// مربع منوّر على الأسفلت + لافتة عايمة + عمود نور
export class Bay {
  constructor(scene, color = 0xffc62e, bare) { this.bare = bare;
    this.g = new THREE.Group(); scene.add(this.g); this.col = new THREE.Color(color); this.ok = new THREE.Color(0x35e07a); this.LEN = 26;
    this.fu = { uTime: U.time, c: { value: this.col.clone() }, inn: { value: 0 } };
    const fm = new THREE.ShaderMaterial({ uniforms: this.fu, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uTime,inn; uniform vec3 c; void main(){ vec2 m=v*vec2(3.7,26.); vec2 e=min(m,vec2(3.7,26.)-m); float d=min(e.x,e.y); float w=fwidth(d); float b=smoothstep(.22+w,.22,d); float cr=step(e.y,3.2)*step(e.x,1.)+step(e.x,.22)*.55; float ch=fract((m.y-abs(m.x-1.85)*.9)*.28-uTime*.9*(1.-inn)); float a=b*max(.55,cr)+smoothstep(.5,.62,ch)*smoothstep(1.,.9,ch)*.42*step(.3,d)+.16; gl_FragColor=vec4(c*1.25,a*(.82+.18*sin(uTime*4.))); #include <colorspace_fragment>
 }`.replace('; #include', ';\n#include') });
    const f = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(3.7, this.LEN).rotateX(-Math.PI / 2), fm); f.renderOrder = 3; f.position.y = .012;
    const wm = new THREE.ShaderMaterial({ uniforms: this.fu, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float uTime; void main(){ float a=pow(clamp(1.-v.y,0.,1.),2.2)*.55; gl_FragColor=vec4(c,a*(.8+.2*sin(uTime*4.)));\n#include <colorspace_fragment>\n}' });
    const L = this.LEN / 2, wall = (w, x, z, r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.5).translate(0, .75, 0), wm); m.position.set(x, 0, z); m.rotation.y = r; this.g.add(m); }; wall(3.7, 0, L, 0); wall(3.7, 0, -L, 0); wall(26, 1.85, 0, Math.PI / 2); wall(26, -1.85, 0, Math.PI / 2);
    this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 300; this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace;
    this.sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx, transparent: true, depthTest: false, fog: false, toneMapped: false })); this.sp.renderOrder = 20; this.g.add(f, this.sp); this.sp.visible = !bare; this.g.visible = false; this.key = '';
  }
  set(s, dir, title, sub, col) {
    const p = W.at(s, -dir * 10.05); this.g.position.set(p.x, 0, p.z); this.g.rotation.y = p.yaw + (dir > 0 ? 0 : Math.PI); this.s = s; this.dir = dir; this.g.visible = true; if (col) this.col.set(col); const k = title + sub + this.inside; if (k === this.key) return; this.key = k;
    const g = this.cv.getContext('2d'), w = 512, c = this.inside ? '#1fa85a' : '#' + this.col.getHexString(); g.clearRect(0, 0, w, 300); g.fillStyle = '#0a1c2b'; g.beginPath(); g.roundRect(6, 6, 500, 196, 34); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(16, 16, 480, 104, 24); g.fill(); g.beginPath(); g.moveTo(186, 212); g.lineTo(326, 212); g.lineTo(256, 292); g.closePath(); g.fill(); g.lineWidth = 8; g.strokeStyle = '#0a1c2b'; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = this.inside ? '#fff' : '#1b1503'; g.font = '84px Lalezar'; g.fillText(title, w / 2, 74, 450); g.fillStyle = '#fff'; g.font = '56px Lalezar'; g.fillText(sub, w / 2, 164, 460); this.tx.needsUpdate = true;
  }
  update(P, cam) {
    if (!this.g.visible) return; this.inside = Math.abs(P.s - this.s) < this.LEN / 2 && P.dir === this.dir && Math.abs(P.l) > 8.1; this.fu.inn.value = this.inside ? 1 : 0; this.fu.c.value.lerp(this.inside ? this.ok : this.col, .2);
    const d = cam.position.distanceTo(this.g.position), k = clamp(d * .105, 1.8, 46) * (d < 12 ? .8 : 1); this.sp.scale.set(k, k * .586, 1); this.sp.position.y = Math.max(3.9, 2.6 + k * .42) + Math.sin(U.time.value * 3.4) * .14 * Math.min(3, k * .4);
  }
  hide() { this.g.visible = false; this.inside = false; }
}
// فقاعة فوق راس الزبون: رايح فين؟
export class Bubble {
  constructor(scene) { this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 200; this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace; this.sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx, transparent: true, depthTest: false, fog: false, toneMapped: false })); this.sp.center.set(.5, 0); this.sp.renderOrder = 21; this.sp.visible = false; scene.add(this.sp); }
  set(o, text, sub, cam) {
    const k = text + sub; if (k !== this.k) { this.k = k; const g = this.cv.getContext('2d'); g.clearRect(0, 0, 512, 200); g.font = '74px Lalezar'; const w = Math.min(490, Math.max(200, g.measureText(text).width + 70)), x = 256 - w / 2; g.fillStyle = '#ffc62e'; g.strokeStyle = '#0a1c2b'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.roundRect(x, 8, w, 140, 30); g.fill(); g.stroke(); g.beginPath(); g.moveTo(228, 146); g.lineTo(284, 146); g.lineTo(256, 190); g.closePath(); g.fill(); g.beginPath(); g.moveTo(226, 148); g.lineTo(256, 192); g.lineTo(286, 148); g.stroke(); g.fillStyle = '#1b1503'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(text, 256, 62, w - 40); g.font = '800 34px Cairo'; g.fillText(sub, 256, 120, w - 40); this.tx.needsUpdate = true; }
    const d = cam.position.distanceTo(o.position), h = clamp(d * .078, .46, 5.5); this.sp.scale.set(h * 2.56, h, 1); this.sp.position.set(o.position.x, o.position.y + 1.84 + Math.min(.5, d * .006), o.position.z); this.sp.visible = true;
  }
  hide() { this.sp.visible = false; }
}
// ---------- البنزينات ----------
export const PUMPS = [];
export function pumps(scene) {
  const n = Math.max(3, Math.round(W.C.len / 3400)), B = new Builder(), red = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: .4 }), wh = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .45 }), blk = new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: .4 });
  const led = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#071018'; g.fillRect(0, 0, w, h); g.fillStyle = '#7dffb0'; g.font = '800 54px Cairo'; g.textAlign = 'center'; g.fillText('80  92  95', w / 2, 82); }), lm = new THREE.MeshStandardMaterial({ map: led, emissiveMap: led, emissive: 0xffffff, emissiveIntensity: .8 });
  const sg = canvasTex(1024, 96, (g, w, h) => { g.fillStyle = '#c62828'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '76px Lalezar'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(W.IN ? 'بنزينة السلام' : 'بنزينة الكورنيش', w / 2, h / 2 + 5); }), sm = new THREE.MeshStandardMaterial({ map: sg, emissiveMap: sg, emissive: 0xffffff, emissiveIntensity: .45 }), glow = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf3f7ff, emissiveIntensity: 1.1 });
  // محلي: x ناحية الرصيف بعيد عن الشارع، z على طول الشارع
  B.add(softBox(4.6, .5, 13, .08), wh, M(2.6, 4.75, 0)); B.box(red, 4.64, .12, 13.04, 2.6, 4.52, 0); B.box(glow, 3.4, .04, 1, 2.6, 4.48, 3); B.box(glow, 3.4, .04, 1, 2.6, 4.48, -3);
  for (const z of [-4.6, 4.6]) B.cyl(wh, .16, .16, 4.5, 3.6, 2.25, z, 0xffffff, 16);
  for (const z of [-2.6, 2.6]) { B.box(wh, .9, .16, 1.9, 1.35, .08, z); B.add(softBox(.55, 1.75, 1.1, .06), red, M(1.35, 1.0, z)); B.add(softBox(.57, .5, .9, .04), wh, M(1.35, 1.45, z)); B.box(lm, .02, .3, .7, 1.05, 1.5, z, 0xffffff); for (const e of [-.42, .42]) { B.add(new THREE.TorusGeometry(.3, .022, 6, 18, 4.2), blk, M(1.0, .95, z + e, 0, Math.PI / 2, 1)); B.box(blk, .06, .2, .07, 1.04, 1.15, z + e); } }
  const H = new THREE.Group(); B.build(H); const S = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.0), sm); S.position.set(.27, 4.78, 0); S.rotation.y = -Math.PI / 2; H.add(S);
  for (let i = 0; i < n; i++) { let s = W.C.len * (i + .5) / n; for (let k = 0; k < 40; k++) { if (!W.C.stations.some(q => Math.abs(q[1] - s) < 110) && !W.onBridge(s - 40) && !W.onBridge(s + 40) && !W.isGap(s)) break; s += 45; }
    for (const d of [1, -1]) { const g = H.clone(), p = W.at(s, -d * 12.35); g.position.set(p.x, .16, p.z); g.rotation.y = p.yaw + (d > 0 ? Math.PI : 0); scene.add(g); PUMPS.push({ s, d }); } W.skip.push([s, 11]); }
}
// ---------- الكمين ----------
export function policeKit() {
  const G = new THREE.Group(), B = new Builder(), or = new THREE.MeshStandardMaterial({ color: 0xe8541a, roughness: .5 }), w = new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: .4 }); for (let i = 0; i < 6; i++) { const z = -7 - i * 2.4, x = 1.4 - i * .55; B.cyl(or, .03, .17, .6, x, .33, z, 0xffffff, 14); B.cyl(w, .085, .12, .14, x, .4, z, 0xffffff, 14); B.box(or, .4, .03, .4, x, .02, z); } B.build(G);
  const t = canvasTex(256, 256, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.lineWidth = 24; g.strokeStyle = '#c62828'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = '86px Lalezar'; g.fillText('هدّي', 128, 104); g.font = '800 80px Cairo'; g.fillText('30', 128, 178); });
  const sm = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .25 }), sp = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), sm), pl = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.1, 8), W.W.pole); sp.position.set(-1.9, 2.1, -22); sp.rotation.y = Math.PI; pl.position.set(-1.9, 1.05, -21.96); G.add(sp, pl); return G;
}
