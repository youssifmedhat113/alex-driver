// لوحة تحكم العربية: كل زرار ليه أثر في السواقة أو على الركاب
import { THREE, U, clamp, lerp } from './core.js'; import * as W from './world.js'; import * as Ca from './career.js'; import * as Snd from './audio.js'; import { VEH } from './cars.js'; import { cash, make, NOTES, noteArt } from './pay.js'; import { place } from './talk.js';
const $ = id => document.getElementById(id), TX = Ca.TX, S0 = { hb: 0, win: 0, ac: 0, high: 0, haz: 0, r: 0, l: 0 };
export class Panel {
  // g: { P, sim, van, ev, wipe, light, wipers, lights, toast, rate, setMode, weather, radio }
  constructor(g) {
    this.g = g; this.s = { ...S0 }; this.temp = 78; this.warm = 0; this.t = 0; this.sig = 0; const mk = () => new THREE.MeshStandardMaterial({ color: 0xb8600c, roughness: .25, emissive: 0xff8a10, emissiveIntensity: 0 }), G = new THREE.SphereGeometry(.05, 10, 8); this.m = { r: mk(), l: mk() };
    const [x, y, zf, zb] = TX ? [.80, .70, 1.86, -2.10] : [.86, .66, 2.17, -2.40], BL = VEH.bl; for (const [k, s] of [['r', -1], ['l', 1]]) for (const z of [zf, zb]) { const o = new THREE.Mesh(G, this.m[k]); o.scale.set(.7, 1, .8); o.position.set(s * x, z < 0 ? y + .06 : y, z); if (BL) { o.scale.setScalar(.6); o.position.set(s * (z > 0 ? BL[0] : BL[4]), BL[1], z > 0 ? BL[2] : BL[3]); } g.van.body.add(o); }
    $('ctl').querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { this.do(b.dataset.c); this.ui(); }; }); $('cgo').onclick = $('ccl').onclick = () => this.close();
  }
  reset() { this.s = { ...S0 }; this.temp = 78; this.warm = 0; }
  do(k) {
    const s = this.s, g = this.g; Snd.click(); if (k === 'wip') return g.wipers(); if (k === 'mnt' || k === 'acc') { this.pane = this.pane === k ? '' : k; return; } if (k === 'fix') { const n = this.cost(); if (!g.P.stopped) return g.toast('اقف الأول عشان نصلّح', 'r'); if (n) { Ca.add('repair', -n); Ca.C.cond = 100; this.temp = Math.min(this.temp, 85); g.ev.brk = g.ev.brk === 'heat' ? null : g.ev.brk; Snd.coin(); } return; } if (k === 'gas') { if (Ca.C.fuel > 70) return; Ca.add('fuel', -40); Ca.C.fuel = Math.min(100, Ca.C.fuel + 30); Snd.coin(); return; }
    if (k === 'chg') { const n = [200, 100, 50, 20].find(q => cash[q] > 0); if (!n) return; cash[n]--; const o = { 200: { 100: 1, 50: 1, 20: 1, 10: 2, 5: 2 }, 100: { 50: 1, 20: 1, 10: 2, 5: 2 }, 50: { 20: 1, 10: 2, 5: 2 }, 20: { 10: 1, 5: 2 } }[n]; for (const q in o) cash[q] += o[q]; Snd.coin(); return; }
    s[k] = s[k] ? 0 : 1; if (k === 'r') s.l = 0; if (k === 'l') s.r = 0; if (k === 'r' || k === 'l') this.sig = 0; if (k === 'high' && s.high && !g.light.on) g.lights(); if (k === 'win') Snd.door();
  }
  cost() { return Ca.C.cond > 97 ? 0 : Ca.r5((100 - Ca.C.cond) * 1.6); }
  open() { this.on = true; this.pane = ''; $('ctl').hidden = false; this.g.setMode('ctl'); this.ui(); $('cgo').focus({ preventScroll: true }); }
  close() { if (!this.on) return; this.on = false; $('ctl').hidden = true; this.g.setMode('play'); }
  ui() {
    $('cw').textContent = this.g.weather.label(); $('cf').textContent = `بنزين ${Math.round(Ca.C.fuel)}%`; $('ct').textContent = `حرارة ${Math.round(this.temp)}°`; $('ct').className = this.temp > 104 ? 'ov' : ''; $('ctl').querySelectorAll('[data-c]').forEach(b => { const k = b.dataset.c; b.setAttribute('aria-pressed', !!(k === 'wip' ? this.g.wipe.m : k === 'mnt' || k === 'acc' ? this.pane === k : this.s[k])); });
    const x = $('cpn'); x.hidden = !this.pane; x.textContent = ''; if (this.pane === 'acc') { const h = Ca.shift, add = (a, b, c) => { const d = document.createElement('div'), t = document.createElement('dd'), v = document.createElement('dt'); t.textContent = a; v.textContent = b; if (c) v.className = c; d.append(t, v); x.append(d); }; for (const k in Ca.NAMES) if (h.L[k]) add(Ca.NAMES[k], `${h.L[k]} جنيه`, h.L[k] < 0 ? 'ov' : ''); add('الصافي', `${Ca.net()} جنيه`); add('ركاب', h.riders); add('المسافة', `${h.km.toFixed(1)} كم`); }
    if (this.pane === 'mnt') { const b = (k, t, off) => { const e = document.createElement('button'); e.textContent = t; e.disabled = off; e.onclick = () => { this.do(k); this.ui(); }; x.append(e); }; const n = this.cost(), big = [200, 100, 50, 20].find(q => cash[q] > 0); b('fix', n ? `صلّح العربية (${Math.round(Ca.C.cond)}%) بـ ${n} جنيه` : 'العربية زي الفل', !n); b('gas', Ca.C.fuel > 70 ? 'البنزين كفاية' : 'جركن بنزين بـ 40 جنيه', Ca.C.fuel > 70); b('chg', big ? `فك ورقة بـ ${big} من الكشك` : 'مفيش ورق كبير يتفك', !big); }
  }
  step(dt) {
    const s = this.s, g = this.g, P = g.P, R = g.sim.ride, w = g.weather, C = Ca.C; this.t += dt; const bl = Math.sin(this.t * 9) > 0, act = s.haz || s.r || s.l; for (const k of ['r', 'l']) this.m[k].emissiveIntensity = (s.haz || s[k]) && bl ? 5 : 0; if (act && bl !== this.bl && P.speed < 25) Snd.click(); this.bl = bl;
    P.yld = s.haz || (s.r && P.speed < 9); if (s.r || s.l) { this.sig += dt; if (this.sig > 25) s.r = s.l = 0; if (P.stopped && s.r && g.sim.atKerb() && this.sig > .6) { s.r = 0; g.rate(.015); } }
    // حرارة الموتور
    const load = P.speed / 28 + clamp(P.rpm / 5200) * .7, goal = 74 + load * 13 + (s.ac ? 6 : 0) + (100 - C.cond) * .3; this.temp += (goal - this.temp) * dt * .035; if (this.temp > 106 && !g.ev.brk && !g.ev.mis) g.ev.fail('heat'); if (g.ev.brk === 'heat') this.temp = Math.max(this.temp, 109);
    if (s.ac && C.fuel > 0) C.fuel = Math.max(0, C.fuel - dt * .011);
    // الجو جوه العربية
    const hot = U.night.value < .25 && w.rain < .05; if (R.length && hot && !s.ac && !s.win) { this.warm += dt; if (this.warm > 45) { g.ev.talkr.on('hot', 110, 1); for (const c of R) c.comfort -= dt * .002; } } else this.warm = Math.max(0, this.warm - dt * 6);
    if (s.ac && !this.ac0 && R.length && hot) this.acT = 4; this.ac0 = s.ac; if (this.acT > 0 && (this.acT -= dt) <= 0) g.ev.talkr.on('acon', 240, 1); this.cold = s.ac && !hot ? (this.cold || 0) + dt : 0; if (this.cold > 30) { this.cold = 0; g.ev.talkr.on('cold', 90, 2); } if (s.win && w.rain > .25 && R.length) { g.ev.talkr.on('winr', 50, 2, true); for (const c of R) c.comfort -= dt * .004; }
    for (const m of g.van.door.children) if (m.name === 'D_glass') m.visible = !s.win;
  }
}
// الموبايل: محطات النزول، والراديو، والحساب
export function phone(box, g) {
  box.textContent = ''; const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }, P = g.P, D = {}; for (const c of g.sim.ride) D[c.to] = (D[c.to] || 0) + 1; const L = Object.keys(D).map(i => [i, (W.C.stations[i][1] - P.s) * P.dir]).sort((a, b) => a[1] - b[1]);
  box.append(el('h3', 'الركاب نازلين فين؟')); const u = el('ul'); if (!L.length) u.append(el('li', 'مفيش ركاب دلوقتي')); for (const [i, d] of L) { const l = el('li'); l.append(el('b', place(i)), el('span', `${D[i]} ${D[i] === 1 ? 'راكب' : 'ركاب'}، ${d > 950 ? (d / 1000).toFixed(1) + ' كم' : Math.max(0, Math.round(d / 10) * 10) + ' متر'}`)); u.append(l); } box.append(u);
  if (g.ev.mis) box.append(el('p', `مهمة: ${g.ev.mis.title}`)); box.append(el('h3', 'الراديو')); const r = el('div', null, 'op'); Snd.STN.forEach((n, i) => { const b = el('button', n); b.setAttribute('aria-pressed', Snd.station() === i); b.onclick = () => { for (let k = 0; k < 4 && Snd.station() !== i; k++) Snd.next(); phone(box, g); }; r.append(b); }); box.append(r); box.append(el('h3', 'الفكة اللي معاك')); const f = el('div', null, 'fk'); for (const n of NOTES) { const d = el('div'), c = document.createElement('canvas'); c.width = 128; c.height = 60; c.getContext('2d').drawImage(noteArt(n), 0, 0, 128, 60); d.append(c, el('span', `×${cash[n] || 0}`)); f.append(d); } box.append(f);
}
