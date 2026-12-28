// لمّ الأجرة: الراكب بيمد ورقة، والسواق بيرجّع الباقي من الفكة اللي معاه
import { THREE, V3, clamp, U } from './core.js'; import * as Ca from './career.js'; import * as Snd from './audio.js'; import { VEH, SEATS } from './cars.js'; import { PAY, DRV, who } from './talk.js';
export const NOTES = [5, 10, 20, 50, 100, 200]; const TX = Ca.TX, $ = id => document.getElementById(id), ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// ورق فلوس خاص باللعبة: لون كل فئة ورقمها، من غير ما يبقى صورة من ورقة حقيقية
const COL = { 5: ['#7fb9a6', '#2f7a6b'], 10: ['#f0a45c', '#b85a17'], 20: ['#a5dcb4', '#2f8a56'], 50: ['#d9a08c', '#8c3a2c'], 100: ['#8ccbd8', '#1f6d86'], 200: ['#c3bd84', '#6c6728'] }, cv = {};
export function noteArt(v) {
  if (cv[v]) return cv[v]; const c = document.createElement('canvas'), g = c.getContext('2d'), [a, b] = COL[v], W = c.width = 512, H = c.height = 240; const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, a); gr.addColorStop(.5, '#f6f0dd'); gr.addColorStop(1, a); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = b; g.lineWidth = 1; g.globalAlpha = .35; for (let k = 0; k < 26; k++) { g.beginPath(); for (let x = 0; x <= W; x += 6) g.lineTo(x, H / 2 + Math.sin(x * .019 + k * .24) * (20 + k * 3.6)); g.stroke(); } g.globalAlpha = 1; g.lineWidth = 9; g.strokeRect(5, 5, W - 10, H - 10); g.lineWidth = 2; g.strokeRect(17, 17, W - 34, H - 34);
  // رسمة إسكندرية: برج وقبة وموج
  g.fillStyle = b; g.globalAlpha = .8; g.fillRect(214, 104, 26, 84); g.fillRect(209, 96, 36, 9); g.fillRect(219, 72, 16, 24); g.beginPath(); g.moveTo(212, 74); g.lineTo(227, 46); g.lineTo(242, 74); g.fill(); g.beginPath(); g.arc(300, 142, 34, Math.PI, 0); g.fill(); g.fillRect(262, 142, 76, 46); g.fillRect(298, 94, 4, 16); g.fillStyle = '#f6f0dd'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(279 + i * 21, 168, 6, Math.PI, 0); g.fill(); g.fillRect(273 + i * 21, 168, 12, 20); } g.strokeStyle = b; g.lineWidth = 5; for (let k = 0; k < 2; k++) { g.beginPath(); for (let x = 190; x <= 356; x += 4) g.lineTo(x, 197 + k * 10 + Math.sin(x * .14 + k) * 3); g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = b; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '96px Lalezar'; g.fillText(ar(v), 428, 78, 130); g.font = '800 62px Cairo'; g.fillText(v, 98, 176, 140); g.font = '40px Lalezar'; g.fillText('جنيه', 428, 150); g.font = '800 20px Cairo'; g.fillText('فلوس لعبة سواق إسكندرية', 256, 32); return cv[v] = c;
}
export const cash = {}; export const float = () => Object.assign(cash, { 5: 8, 10: 7, 20: 4, 50: 1, 100: 0, 200: 0 });
export const total = () => NOTES.reduce((a, n) => a + n * cash[n], 0);
// أقل عدد ورق يعمل المبلغ من اللي في الدرج
export function make(v, from = cash) { const L = [...NOTES].reverse(); const go = (i, r) => { if (!r) return {}; if (i >= L.length) return null; for (let k = Math.min(from[L[i]], Math.floor(r / L[i])); k >= 0; k--) { const q = go(i + 1, r - k * L[i]); if (q) return k ? { ...q, [L[i]]: k } : q; } return null; }; return go(0, v); }
const take = o => { for (const n in o) cash[n] -= o[n]; }, exact = f => { let r = f; const o = {}; for (const n of [...NOTES].reverse()) while (r >= n) { o[n] = (o[n] || 0) + 1; r -= n; } return o; }, sum = o => Object.keys(o).reduce((a, n) => a + n * o[n], 0);
export class Pay {
  // g: { sim, van, toast, rate, coin, setMode }
  constructor(g) {
    this.g = g; this.on = false; this.L = []; this.m = new THREE.Mesh(new THREE.PlaneGeometry(.235, .11, 8, 1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85 })); const p = this.m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 13) * .008); this.m.visible = false; g.van.cabin.add(this.m); this.m2 = new THREE.Mesh(this.m.geometry, this.m.material.clone()); this.m2.position.set(-.012, .038, -.004); this.m2.rotation.z = .13; this.m.add(this.m2); this.tx = {};
    $('ptray').replaceChildren(...NOTES.map((n, i) => { const b = document.createElement('button'), c = document.createElement('canvas'), v = document.createElement('b'), k = document.createElement('i'); c.width = 256; c.height = 120; v.textContent = n; b.append(c, v, k); b.dataset.n = n; b.setAttribute('aria-label', `ورقة ${n} جنيه`); b.onclick = () => this.put(n); return b; }));
    $('pgive').onclick = () => this.give(); $('pclr').onclick = () => { this.o = {}; this.ui(); }; $('pexa').onclick = () => this.ask(); $('pall').onclick = () => this.all(); $('pcls').onclick = () => this.close();
  }
  // الراكب ركب أو وصل: يدفع لوحده لو معاه المظبوط، أو يستنى دوره
  due(c, f) {
    const r = Math.random(), big = NOTES.filter(n => n > f), n = r < .5 ? 0 : r < .62 && !TX ? -1 : big[Math.min(big.length - 1, Math.floor(Math.pow(Math.random(), 1.5) * 4))];
    if (!n && !TX) { this.got(f, exact(f)); return false; } c.due = { f, n: n > 0 ? n : f, sly: n < 0 }; c.paid = n < 0 ? -1 : 1; return true;
  }
  got(f, o) { for (const n in o) cash[n] += o[n]; Ca.add('fare', f); this.g.coin(); this.g.toast(`+${f} جنيه أجرة`, 'g', 2000); }
  list() { return this.g.sim.ride.filter(c => c.due && c.u >= 1); }
  open(c) {
    this.L = this.list(); if (c) this.L = [c, ...this.L.filter(q => q !== c && !TX)]; if (!this.L.length) return false; this.on = true; this.n = this.L.length; this.i = 0; this.g.setMode('pay'); $('pay').hidden = false; for (const b of $('ptray').children) b.querySelector('canvas').getContext('2d').drawImage(noteArt(+b.dataset.n), 0, 0, 256, 120); if (this.L.some(q => q.due.sly)) { this.g.say(DRV.all); this.L.forEach(q => { q.due.sly = false; q.paid = 1; }); } this.next(); $('pgive').focus({ preventScroll: true }); return true;
  }
  next() { if (this.c) this.c.p.pay = 0; const c = this.c = this.L.shift(); if (!c) return this.close(); this.i++; this.o = {}; this.askd = false; this.t = 0; this.wait = 0; const d = c.due; this.bub(d.n > d.f && PAY[d.n] ? PAY[d.n] : ['اتفضل الأجرة يا أسطى', 'الأجرة أهي يا أسطى', 'خد الأجرة يا ريس'][Math.floor(Math.random() * 3)]); this.ui(); }
  bub(t, g) { $('psay').textContent = t; Snd.hush(); Snd.speak(t, g || who(this.c), this.c.vo ?? 0, () => { }); }
  put(n) { if (!this.c || this.wait || cash[n] - (this.o[n] || 0) <= 0) return; this.o[n] = (this.o[n] || 0) + 1; Snd.click(); this.ui(); }
  ui() {
    const d = this.c.due, ch = d.n - d.f, g = sum(this.o); $('pt1').textContent = ch ? `استلمت ${d.n}، والباقي ${ch} جنيه` : `استلمت ${d.n} جنيه مظبوطين`; $('pt2').textContent = ch ? `الأجرة ${d.f}، ورجّعت لحد دلوقتي ${g}` : 'مفيش باقي'; $('pcnt').textContent = `${this.i} من ${this.n}`;
    $('pgive').textContent = ch ? `رجّع ${g} جنيه` : 'خد الأجرة'; $('pgive').disabled = !!ch && !g; $('pclr').disabled = !g; $('pexa').disabled = !ch || this.askd; $('pall').hidden = this.L.length < 1; for (const b of $('ptray').children) { const n = +b.dataset.n, k = cash[n] - (this.o[n] || 0); b.querySelector('i').textContent = '×' + k; b.disabled = k <= 0 || !ch; b.classList.toggle('on', !!this.o[n]); }
  }
  done(c, o) { const d = c.due; take(o); cash[d.n] !== undefined ? cash[d.n]++ : Object.entries(exact(d.n)).forEach(([n, k]) => { cash[n] += k; }); c.due = null; c.paid = 1; Ca.add('fare', d.f); this.g.coin(); }
  give() {
    if (!this.c || this.wait) return; const c = this.c, d = c.due, ch = d.n - d.f, g = sum(this.o); if (g < ch) { this.bub(PAY.low); this.g.rate(-.04); Snd.bad(); return; }
    if (g > ch) { if (Math.random() < .6) { this.o = make(ch, this.pool(ch)) || this.o; this.bub(PAY.high); this.g.rate(.02); } else { Ca.add('lost', -(g - ch)); this.g.toast(`رجّعت زيادة: خسرت ${g - ch} جنيه`, 'r'); } } else if (ch) { this.g.rate(.04); this.bub(PAY.ok); this.g.xp(3); }
    this.done(c, this.o); this.o = {}; this.wait = .9;
  }
  pool() { return cash; }
  ask() { if (this.askd || this.wait) return; this.askd = true; const d = this.c.due; this.bub(DRV.exact, 'd'); const y = Math.random() < .55; this.later = 1.7; this.after = () => { if (y) { this.bub(PAY.have); d.n = d.f; this.o = {}; } else { this.bub(PAY.none); if (!make(d.n - d.f)) { this.g.toast('مش معاك فكة تكفي. اقفل وفك من الصيانة والخدمات', 'r'); } } this.ui(); }; this.ui(); }
  all() { const R = [this.c, ...this.L].filter(c => c.due); let left = 0; for (const c of R) { const o = make(c.due.n - c.due.f); if (o) this.done(c, o); else left++; } this.L = []; this.c.p.pay = 0; this.g.toast(left ? `لمّيت اللي ليهم فكة، وفاضل ${left} محتاجين فكة` : 'لمّيت الأجرة كلها', left ? 'r' : 'g'); this.close(); }
  close() { if (!this.on) return; this.on = false; this.after = null; this.later = 0; this.c = null; this.m.visible = false; this.shut = U.time.value; for (const c of this.g.sim.ride) c.p.obj.visible = true; $('pay').hidden = true; this.g.setMode('play'); }
  step(dt, cam) {
    if (!this.on || !this.c) return; this.t += dt; if (this.later > 0 && (this.later -= dt) <= 0) this.after?.(); if (this.wait > 0 && (this.wait -= dt) <= 0) { this.wait = 0; this.next(); if (!this.on) return; }
    const c = this.c, S = SEATS[c.seat], van = this.g.van, B = van.body, hip = VEH.hip, e = B.localToWorld(TX ? _a.set(S[0] * .20, hip + .69, S[1] + .67) : VEH.aisle ? _a.set(S[0] * .55, hip + .74, S[1] + .92) : _a.set(clamp(S[0] * .82, -.5, .5), S[1] > .9 ? 1.62 : 1.83, S[1] + .78)); cam.position.copy(e); cam.up.set(0, 1, 0); cam.lookAt(B.localToWorld(_b.set(S[0], hip + (TX ? .42 : .38), S[1] - .06))); cam.updateMatrixWorld();
    for (const q of this.g.sim.ride) { q.p.obj.visible = TX || q === c || SEATS[q.seat][1] < S[1] + .1; if (q !== c && q.u >= 1) q.p.sit(this.t + q.seat, Math.sin(this.t * .4 + q.seat) * .3); }
    const p = c.p, o = p.obj, k = clamp(this.t * 2.4) * (this.wait ? clamp(this.wait * 2) : 1), yaw = Math.atan2(TX ? -S[0] * .7 : -S[0] * .2, .7); p.sit(this.t, yaw * .8 + Math.sin(this.t * .9) * .03); o.updateMatrixWorld(true);
    const arm = 7, sh = p.bones[7].getWorldPosition(_d), T = _c.set(TX ? -.40 : -.29, -.06, .5).unproject(cam).sub(e).normalize(); { const L = sh.distanceTo(e); T.multiplyScalar(Math.max(TX ? .52 : .3, L - (TX ? .30 : .40))).add(e); } p.mesh.worldToLocal(T); const R = p.mesh.worldToLocal(B.localToWorld(_d.set(S[0] - (arm === 7 ? .2 : -.2), hip + .1, S[1] + .3))); T.lerpVectors(R, T, k); p.reach(arm, T.x, T.y, T.z); o.updateMatrixWorld(true);
    const H = p.bones[arm + 2].getWorldPosition(_c), m = this.m; m.visible = !this.wait || this.wait > .5; const d = c.due?.n ?? this.ln; this.ln = d; const nt = NOTES.includes(d) ? [d] : Object.keys(exact(d)).map(Number).sort((a, b) => b - a), T_ = v => this.tx[v] ??= Object.assign(new THREE.CanvasTexture(noteArt(v)), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }); m.material.map = T_(nt[nt.length > 1 ? 1 : 0]); this.m2.visible = nt.length > 1; if (nt[1] && this.m2.material.map !== T_(nt[0])) { this.m2.material.map = T_(nt[0]); this.m2.material.needsUpdate = true; } if (!m.material.ok) { m.material.ok = 1; m.material.needsUpdate = true; }
    H.lerp(e, .12); H.y += .03; van.cabin.worldToLocal(H); m.position.copy(H); m.lookAt(e); m.translateX(-.075); m.translateY(.015); m.rotateZ(.12 + Math.sin(this.t * 2) * .03);
  }
}
const _a = V3(), _b = V3(), _c = V3(), _d = V3();
