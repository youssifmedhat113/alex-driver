// إشارات المرور: كوبري إشارات بعدّاد، خط وقوف، ممر مشاة وناس بتعدّي وقت الأحمر
import { THREE, U, canvasTex, Builder, M, softBox, clamp } from './core.js';
import * as W from './world.js'; import { Person, randType } from './people.js'; import { PUMPS } from './spots.js';
const GREEN = 24, YEL = 3, RED = 20, CYC = GREEN + YEL + RED;
export class Signals {
  constructor(scene, avoid = []) {
    this.sc = scene; this.L = []; this.peds = []; const n = Math.max(3, Math.round(W.C.len / 1500));
    for (let i = 0; i < n; i++) { let s = W.C.len * (i + .55) / n, ok = false; for (let k = 0; k < 50 && !ok; k++) { ok = !W.C.stations.some(q => Math.abs(q[1] - s) < 75) && !PUMPS.some(q => Math.abs(q.s - s) < 45) && !avoid.some(q => Math.abs(q - s) < 60) && !W.onBridge(s - 30) && !W.onBridge(s + 30) && !this.L.some(q => Math.abs(q.s - s) < 300); if (!ok) s += 18; } if (ok && s < W.C.len - 150) this.make(s, i); }
  }
  make(s, i) {
    const red = this.lm(0xff2a1a), yel = this.lm(0xffb01a), grn = this.lm(0x25ff80), cv = document.createElement('canvas'); cv.width = 192; cv.height = 96; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const led = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }), L = { s, t: i * 17 % CYC, red, yel, grn, cv, tx, n: -1, fined: 0 };
    W.skip.push([s, 9]); W.skip.push([s, 9]); this.B ??= {}; const pole = W.W.pole, blk = this.B.blk ??= new THREE.MeshStandardMaterial({ color: 0x121516, roughness: .5 }), wp = this.B.wp ??= new THREE.MeshStandardMaterial({ color: 0xdedbd0, roughness: .7, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -14 }), stripe = this.B.st ??= new THREE.MeshStandardMaterial({ color: 0xffffff, map: canvasTex(8, 64, (g) => { for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#c62828' : '#f4f4f0'; g.fillRect(0, k * 16, 8, 16); } }), roughness: .6 });
    { const G = new THREE.Group(), p = W.at(s), B = new Builder(); for (let l = -11.4; l < 11.6; l += 1.05) if (Math.abs(l) > 1.7) B.add(new THREE.PlaneGeometry(.52, 4.4).rotateX(-Math.PI / 2), wp, M(l, .006, 0)); for (const d of [1, -1]) B.add(new THREE.PlaneGeometry(10, .42).rotateX(-Math.PI / 2), wp, M(d * 6.75, .006, -d * -4.6 * 1)); B.build(G, { cast: false }); G.position.set(p.x, 0, p.z); G.rotation.y = p.yaw; this.sc.add(G); }
    for (const d of [1, -1]) {
      const G = new THREE.Group(), B = new Builder(), p = W.at(s + d * 5, -d * 12.75); // محلي: +x ناحية الشارع لما نبص ناحية السواق
      B.cyl(pole, .13, .17, 7, 0, 3.5, 0, 0xffffff, 14); B.cyl(stripe, .19, .19, 1.3, 0, .65, 0, 0xffffff, 14); B.cyl(pole, .075, .09, 11, 5.5, 6.7, 0, 0xffffff, 12, 0, 0, Math.PI / 2); B.cyl(pole, .04, .04, 2.2, .75, 6.0, 0, 0xffffff, 8, 0, 0, -.85);
      for (const x of [2.4, 5.0, 8.6, 10.6]) { B.add(softBox(.46, 1.32, .3, .05), blk, M(x, 6.35, .16)); [red, yel, grn].forEach((m, k) => { B.add(new THREE.CylinderGeometry(.15, .15, .04, 18), m, M(x, 6.76 - k * .4, .32, Math.PI / 2)); B.add(new THREE.CylinderGeometry(.18, .18, .2, 14, 1, true, Math.PI / 2, Math.PI), blk, M(x, 6.76 - k * .4, .4, Math.PI / 2)); }); }
      B.add(softBox(1.7, .86, .22, .04), blk, M(6.8, 6.45, .16)); B.add(softBox(.4, 1.0, .26, .04), blk, M(0, 2.6, .2)); B.add(new THREE.CylinderGeometry(.13, .13, .04, 16), red, M(0, 2.85, .34, Math.PI / 2)); B.add(new THREE.CylinderGeometry(.13, .13, .04, 16), grn, M(0, 2.4, .34, Math.PI / 2)); B.build(G); const q = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .75), led); q.position.set(6.8, 6.45, .28); G.add(q);
      G.position.set(p.x, .16, p.z); G.rotation.y = p.yaw + (d > 0 ? Math.PI : 0); G.scale.x = -1; q.scale.x = -1; G.traverse(m => { if (m.material) m.material.side = THREE.DoubleSide; }); this.sc.add(G);
    }
    this.L.push(L);
  }
  lm(c) { return new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(.12), emissive: c, emissiveIntensity: .03, roughness: .3 }); }
  phase(L) { return L.t < GREEN ? 'g' : L.t < GREEN + YEL ? 'y' : 'r'; }
  left(L) { return Math.ceil(L.t < GREEN ? GREEN - L.t : L.t < GREEN + YEL ? GREEN + YEL - L.t : CYC - L.t); }
  // العربيات: المسافة لخط الوقوف لو الإشارة مانعة
  block(s, dir, v, half) { let g = 1e9; for (const L of this.L) { const p = this.phase(L); if (p === 'g') continue; const d = (L.s - dir * 4.6 - s) * dir - half; if (d > -1.2 && d < g && (p === 'r' || d > v * v / 7)) g = d; } return g; }
  next(P) { let b = null, bd = 170; for (const L of this.L) { const d = (L.s - P.dir * 4.6 - P.s) * P.dir - 2.4; if (d > -4 && d < bd) { bd = d; b = L; } } return b && { L: b, d: bd, p: this.phase(b), n: this.left(b) }; }
  reset() { for (const w of this.peds) w.p.obj.removeFromParent(); this.peds = []; for (const L of this.L) L.go = 0; }
  step(dt, P, h, on) {
    for (const L of this.L) {
      const p0 = this.phase(L); L.t = (L.t + dt) % CYC; const p = this.phase(L), near = Math.abs(L.s - P.s) < 420; if (p !== p0) { L.go = 0; L.fined = 0; } L.red.emissiveIntensity = p === 'r' ? 5 : .03; L.yel.emissiveIntensity = p === 'y' ? 5 : .03; L.grn.emissiveIntensity = p === 'g' ? 4.5 : .03; if (!near) continue;
      const n = this.left(L), k = n + p; if (k !== L.n) { L.n = k; const g = L.cv.getContext('2d'); g.fillStyle = '#050708'; g.fillRect(0, 0, 192, 96); g.fillStyle = p === 'r' ? '#ff4030' : p === 'y' ? '#ffc040' : '#35ff90'; g.font = '800 88px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n).padStart(2, '0'), 96, 54); L.tx.needsUpdate = true; }
      if (p === 'r' && !L.go && Math.abs(L.s - P.s) < 170) { L.go = 1; const c = 5 + Math.floor(Math.random() * 4); for (let i = 0; i < c; i++) { const q = new Person(randType(Math.random)), sd = Math.random() < .6 ? -1 : 1; this.sc.add(q.obj); this.peds.push({ p: q, s: L.s + (Math.random() - .5) * 3.4, l: sd * (13 + Math.random() * 2.5), d: -sd, v: 1.62 + Math.random() * .35, w: .6 + Math.random() * 2.2, t: Math.random() * 9 }); } }
      // كسر الإشارة
      const front = P.s + P.dir * 2.4, line = L.s - P.dir * 4.6; if (on && p === 'r' && L.f0 !== undefined && !L.fined && (L.f0 - line) * P.dir < 0 && (front - line) * P.dir >= 0 && P.v > .6) { L.fined = 1; h.redLight(); } L.f0 = front;
    }
    for (let i = this.peds.length - 1; i >= 0; i--) {
      const w = this.peds[i]; w.t += dt; w.w -= dt; if (w.w < 0) w.l += w.d * w.v * dt; if (w.l * w.d > 16) { w.p.obj.removeFromParent(); this.peds.splice(i, 1); continue; } const q = W.at(w.s, w.l, w.q ??= {}), a = Math.abs(w.l); w.p.obj.position.set(q.x, a > 12 ? .16 : a < 1.5 && !W.isGap(w.s) ? .17 : 0, q.z); w.p.obj.rotation.y = q.yaw + (w.d > 0 ? Math.PI / 2 : -Math.PI / 2); w.w > 0 ? w.p.idle(w.t) : w.p.walk(w.t, w.v);
      if (on && a < 12 && P.speed > .3) { const dx = q.x - P.x, dz = q.z - P.z, c = Math.cos(P.yaw), sn = Math.sin(P.yaw), z = dx * sn + dz * c, x = dx * c - dz * sn; if (Math.abs(x) < 1.25 && z > 0 && z < 3.7 && P.v > 0) { P.v = 0; h.ped(); } }
    }
  }
}
// ---------- لوحات الرادار ----------
export function radarSigns(scene, list) {
  const t = canvasTex(256, 384, (g) => { g.fillStyle = '#12508f'; g.beginPath(); g.roundRect(4, 4, 248, 376, 22); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.beginPath(); g.roundRect(14, 14, 228, 356, 16); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 134, 98, 0, 7); g.fill(); g.lineWidth = 24; g.strokeStyle = '#d62020'; g.beginPath(); g.arc(128, 134, 86, 0, 7); g.stroke(); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 96px Cairo'; g.fillText('60', 128, 140); g.fillStyle = '#ffd23f'; g.font = '80px Lalezar'; g.direction = 'rtl'; g.fillText('رادار', 128, 302); });
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .3, roughness: .4 }), bk = new THREE.MeshStandardMaterial({ color: 0x8d949a, roughness: .5, metalness: .5 }), G = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.25), m), b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.25, .04), bk), c = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.6, 8), W.W.pole); a.position.set(0, 3.5, .025); b.position.y = 3.5; c.position.set(0, 1.3, -.04); b.castShadow = true; G.add(a, b, c);
  for (const r of list) { const s = r.s - r.d * 170; if (s < 5 || s > W.C.len - 5) continue; const g = G.clone(), p = W.at(s, -r.d * 13); g.position.set(p.x, .16, p.z); g.rotation.y = p.yaw + (r.d > 0 ? Math.PI : 0); scene.add(g); }
}
