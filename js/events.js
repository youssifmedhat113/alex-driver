// حياة جوه العربية: كلام الركاب، الباقي، التزويغ، المهمات، الكماين، والأعطال
import { THREE, clamp, U } from './core.js'; import * as W from './world.js'; import * as Ca from './career.js'; import { Bay, Bubble, PUMPS, policeKit } from './spots.js'; import * as Snd from './audio.js'; import { trafficCar } from './cars.js'; import { Person } from './people.js'; import { TX } from './career.js'; import { VEH, SEATS } from './cars.js'; import { Talk, askLine, stopLines, missLines, payLines, SAY, place } from './talk.js';
const pick = a => a[Math.floor(Math.random() * a.length)], st = i => W.C.stations[i][0].split(' - ')[0];
export class Events {
  // g: { P, sim, van, scene, cam, toast, hint, say, rate(d), money(kind,n), ui, K, weather }
  constructor(g) { this.g = g; this.stop = new Bay(g.scene); this.misBay = new Bay(g.scene, 0x37b6ff); this.pickBay = new Bay(g.scene, 0xffc62e, true); this.bub = new Bubble(g.scene); this.kits = []; this.mis = null; this.talkr = new Talk(g.sim, g.line); this.reset(); }
  reset() {
    this.talkr.reset(); this.q = null; this.g.ui.ask(null); this.chat = 26; this.nextMis = 55; this.hurry = null; if (this.mis) this.endMis(false, true); this.brk = null; this.sinceFlat = 0; this.hold = 0; this.tow = 0; this.wipeT = 0; this.darkT = 0; for (const k of this.kits) { k.G.removeFromParent(); k.of.obj.removeFromParent(); k.car.o.removeFromParent(); this.g.sim.cars = this.g.sim.cars.filter(c => c !== k.car); } this.kits = []; this.kar = {}; this.fu = 0; this.g.ui.act(null); this.stop.hide(); this.misBay.hide(); this.pickBay.hide(); this.bub.hide(); this.near = null;
  }
  begin() { this.reset(); this.last = this.g.P.s; this.police(); }
  // ---------- سؤال باختيارات ----------
  ask(q) { if (this.q) return false; q.t = q.time || 14; this.q = q; this.g.ui.ask(q); if (q.c) { this.talkr.say(q.c, q.sp || q.text, false, 3); this.talkr.q[0].mute = 1; } return true; }
  answer(i) { const q = this.q; if (!q || (i >= 0 && !q.opts[i])) return; this.q = null; this.g.ui.ask(null); if (i < 0) q.none?.(); else q.opts[i][1](); }
  // ---------- الأجرة ----------
  fare(c) { const p = this.g.pay; if (p.due(c, c.f ?? Ca.FARE) && TX) this.dueAt(c); }
  unpaid() { return this.g.pay.list().length; }
  // وصل محطته ولسه الحساب مفتوح: نفتح شاشة الفلوس، ولو السواق قفلها ينزل من غير ما يدفع
  dueAt(c) { const p = this.g.pay; if (c.askd) { c.due = null; c.paid = -1; return; } c.askd = 1; p.open(c); }
  collect() { this.g.pay.open(); }
  left(c, miss) {
    if (c.paid === -1) { this.g.toast('واحد نزل من غير ما يدفع الأجرة!', 'r'); this.g.rate(0); } Ca.shift.riders++; if (!miss) this.g.xp(10);
    if (!miss && !c.mis && Math.random() < .7) { const g = this.talkr; g.one(c, c.comfort > .75 ? 'thx' : 'rough'); const q = g.q.at(-1); if (q) q.out = 1; } if (this.hurry && this.hurry.c === c) { if (this.hurry.t > 0 && !miss) { Ca.add('tip', 10); this.g.coin(); this.g.toast('لحقت شغلي! خد 10 جنيه فوق الأجرة', 'g'); } this.hurry = null; }
    if (c.here && !miss) { Ca.add('tip', 5); this.g.coin(); }
    if (c.mis && this.mis === c.mis) { c.mis.left--; c.mis.com = Math.min(c.mis.com ?? 1, c.comfort); if (miss) c.mis.fail = 1; if (c.mis.left <= 0) this.endMis(!c.mis.fail); }
  }
  missed(c) { if (c.mis) c.mis.fail = 1; }
  // ---------- الدردشة ----------
  talk() {
    const g = this.g, R = g.sim.ride.filter(c => !c.mis); if (!R.length) return; const c = pick(R), r = Math.random(), P = g.P;
    if (r < .13 && Snd.station() && !this.q) { this.ask({ c, p: c.p, text: 'وطّي الراديو شوية يا أسطى، دماغي', opts: [[c.p.female ? 'حاضر يا ست الكل' : 'حاضر يا كبير', () => { Snd.off(); g.rate(.05); }], ['دي أحلى حتة في الأغنية', () => { g.rate(-.06); g.toast('لا حول ولا قوة إلا بالله', 'r'); }]] }); return; }
    const far = (W.C.stations[c.to][1] - P.s) * P.dir;
    if (r < .25 && !this.hurry && far > 700 && !this.q) { const t = Math.round(far / 12.5 + 18); this.ask({ c, p: c.p, sp: 'أنا متأخر على الشغل يا أسطى، وصّلني بسرعة وليك الحلاوة', text: `أنا متأخر على الشغل يا أسطى، وصّلني بسرعة وليك الحلاوة (${st(c.to)} في ${t} ثانية)`, opts: [['اعتبرك وصلت', () => { this.hurry = { c, t }; }], ['العجلة من الشيطان', () => { }]] }); return; }
    if (r < .36 && far > 500 && !c.here && !this.q) { this.ask({ c, p: c.p, text: 'ينفع تنزلني على جنب هنا قبل المحطة؟', opts: [['انزل يا سيدي، أقف لك أهو', () => { c.here = 1; g.hint('اقف جنب الرصيف في أي حتة وهينزل', 5000); }], ['في المحطة بس', () => { if (Math.random() < .5) g.rate(-.03); }]] }); return; }
  }
  // ---------- الكمين ----------
  police() {
    const g = this.g, P = g.P; for (let i = 0; i < 2; i++) {
      let s = P.s + P.dir * (1500 + i * 3300 + Math.random() * 1300), d = P.dir; if (s < 300 || s > W.C.len - 300) { d = -d; s = Math.min(W.C.len - 500, Math.max(500, s < 300 ? 600 - s : 2 * W.C.len - 600 - s)); } if (s < 200 || s > W.C.len - 200 || W.onBridge(s) || this.kits.some(k => Math.abs(k.s - s) < 700)) continue;
      while (W.C.stations.some(q => Math.abs(q[1] - s) < 90) || PUMPS.some(q => Math.abs(q.s - s) < 60) || g.sim.sig.L.some(q => Math.abs(q.s - s) < 80)) { s += 40; if (s > W.C.len - 150) break; }
      const car = trafficCar('van'); car.b.children.forEach(m => { if (m.material.color && m.material.envMapIntensity === 1.1) m.material.color.set(0x18294a); }); const bar = new THREE.Group(), mk = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0 }), a = mk(0xff2020), b = mk(0x2040ff), bx = new THREE.BoxGeometry(.6, .12, .2); for (const [m, x] of [[a, .33], [b, -.33]]) { const q = new THREE.Mesh(bx, m); q.position.set(x, 2.08, .5); bar.add(q); } car.b.add(bar); car.a = a; car.bb = b;
      Object.assign(car, { s: s + d * 12, dir: d, ln: 2, l: 10.6, v: 0, want: 0, fixed: 1, paintKeep: 1, lc: 9, stop: 0, br: 0, roll: 0, hit: 0, cd: 99 }); g.scene.add(car.o); g.sim.cars.push(car);
      const G = policeKit(), p = W.at(s + d * 12, -d * 10.4); G.position.set(p.x, 0, p.z); G.rotation.y = p.yaw + (d > 0 ? 0 : Math.PI); g.scene.add(G); const of = new Person('m_mid'); of.pal[1].set(0xeef1f4); of.pal[2].set(0x15171c); const q = W.at(s + d * 7, -d * 8.4); of.obj.position.set(q.x, 0, q.z); of.obj.rotation.y = q.yaw + (d > 0 ? Math.PI : 0); g.scene.add(of.obj); this.kits.push({ s, d, G, of, car, st: 0, t: 0 });
    }
  }
  cop(k, dt) {
    const g = this.g, P = g.P, d = (k.s - P.s) * k.d; k.t += dt; if (Math.abs(d) < 260) { const f = Math.sin(k.t * 9) > 0; k.car.a.emissiveIntensity = f ? 7 : .1; k.car.bb.emissiveIntensity = f ? .1 : 9; k.of.idle(k.t, k.st === 2 ? 1 : 0); } if (P.dir !== k.d) return;
    if (k.st === 0 && d < 230 && d > 100) { k.st = 1; this.talkr.on('cop', 60); g.hint('كمين قدامك! هدّي تحت 30', 5000); }
    if (k.st === 1 && d < 105) { k.st = Math.random() < .55 ? 2 : 3; if (k.st === 2) { g.hint('الظابط بيشاورلك: اقف على اليمين قبل الأقماع', 6000); } }
    if (k.st === 2) { if (P.stopped && d < 45 && d > -8) { k.st = 4; const dark = U.night.value > .5 && !g.lights(); this.ask({ time: 20, who: 'الظابط', text: 'رخصك يا أسطى، ونوّرلي العربية كده', say: false, opts: [['اتفضل يا باشا', () => { const e = Ca.C.cond < 45 ? 'العربية محتاجة صيانة' : dark ? 'ماشي من غير نور بالليل' : ''; if (e) { Ca.add('fine', -30); g.toast(`مخالفة 30 جنيه: ${e}`, 'r'); } else { g.rate(.03); g.toast('تمام يا أسطى، اتكل على الله', 'g'); } }], ['أنا مستعجل يا باشا', () => { if (Math.random() < .6) { Ca.add('fine', -30); g.toast('طب خد مخالفة 30 جنيه وامشي براحتك', 'r'); } else g.toast('امشي امشي، بس براحة', ''); }]], none: () => { Ca.add('fine', -20); g.toast('الظابط زهق من الانتظار: 20 جنيه', 'r'); } }); } else if (d < -14) { k.st = 4; Ca.add('fine', -75); g.rate(-.1); g.toast('عدّيت الكمين من غير ما تقف! مخالفة 75 جنيه', 'r'); Snd.bad(); } }
    if (k.st >= 1 && k.st < 5 && Math.abs(d) < 22 && P.speed * 3.6 > 42 && !k.f) { k.f = 1; Ca.add('fine', -40); g.toast('سرعة عالية في الكمين: مخالفة 40 جنيه', 'r'); Snd.bad(); }
  }
  // ---------- الأعطال ----------
  breakdowns(dt, ds) {
    const g = this.g, P = g.P; this.sinceFlat += ds; if (!this.brk && this.sinceFlat > 1300 && P.speed > 6 && !this.mis) { const bad = 100 - Ca.C.cond; if (Math.random() < ds * (1 / 9500) * (1 + bad / 30)) this.fail(bad > 45 && Math.random() < .5 ? 'heat' : 'tyre'); }
    if (!this.brk) return; P.lim = this.brk === 'tyre' ? 4.4 : 7; if (this.brk === 'tyre' && P.speed > 1.5) P.shake = Math.max(P.shake, .09);
  }
  fail(k) { this.talkr.on(k, 5, 3); this.brk = k; this.sinceFlat = 0; if (k === 'tyre') { Snd.crash(.35); this.g.hint('الكاوتش نام! اقف على اليمين وغيّره', 8000); } else this.g.hint('الموتور سخن! اقف على اليمين وبرّده', 8000); }
  // زرار الفعل الواحد (E): تصليح أو لم الأجرة أو جركن بنزين
  action(dt) {
    const g = this.g, P = g.P, u = this.unpaid(); let a = null; const B = g.sim.bd; g.ui.brd(B, g.sim); if (B && !g.sim.open && !g.sim.doorOpen) { g.ui.act(null); return; } if (this.brk && P.stopped) a = { k: 'fix', t: this.brk === 'tyre' ? 'غيّر الكاوتش' : 'برّد الموتور', n: 4 }; else if (Ca.C.fuel <= 0 && P.stopped) a = { k: 'can', t: 'اطلب جركن بنزين بـ 40 جنيه', n: 3 }; else if (u) a = { k: 'fare', t: u === 1 ? 'لمّ الأجرة من راكب' : `لمّ الأجرة من ${u} ركاب`, n: 0 };
    if (a && g.K.KeyE) { this.hold += dt; if (this.hold >= a.n) { this.hold = 0; g.K.KeyE = false; if (a.k === 'fix') { const was = this.brk; this.brk = null; P.lim = 0; Snd.door(); g.toast(was === 'tyre' ? 'الاستبن ركب، اتكل على الله' : 'الموتور برد، كمّل', 'g'); } else if (a.k === 'can') { Ca.C.fuel = 22; Ca.add('fuel', -40); g.toast('الجركن وصل. دوّر على بنزينة بقى', ''); } else this.collect(); } } else this.hold = 0;
    g.ui.act(a, a && a.n ? this.hold / a.n : 0);
  }
  fuel(dt, ds) {
    const g = this.g, P = g.P, C = Ca.C; if (C.fuel > 0) { const b = C.fuel; C.fuel = Math.max(0, C.fuel - (ds / 140 + dt * .012) / (1 + .3 * Ca.lv('tank'))); if (b > 20 && C.fuel <= 20) g.hint('البنزين قرّب يخلص. دوّر على البنزينة، علامتها حمرا على الخريطة', 6000); if (C.fuel <= 0) this.talkr.on('fuel', 60, 3, true); if (C.fuel <= 0) g.hint('البنزين خلص! اقف واطلب جركن', 9000); }
    const near = PUMPS.find(q => q.d === P.dir && Math.abs(q.s - P.s) < 8 && Math.abs(P.l) > 8.4); if (near && P.stopped && C.fuel < 99.5) { if (!this.fu) { this.fu = .001; g.hint('بيفوّل… امشي وقت ما تحب', 2500); } const n = Math.min(100 - C.fuel, dt * 14); C.fuel += n; this.fu += n; if (C.fuel > 99.4) this.payFuel(); } else if (this.fu) this.payFuel();
  }
  payFuel() { const n = Math.max(1, Math.round(this.fu * Ca.FUELPRICE)); this.fu = 0; if (n < 1) return; Ca.add('fuel', -Ca.r5(n)); this.g.coin(); this.g.toast(`بنزين بـ ${Ca.r5(n)} جنيه`, 'n'); }
  karta() { if (TX) return; const P = this.g.P, N = W.C.stations.length; for (const i of [0, Math.floor(N * .28), Math.floor(N * .6), N - 1]) { const d = Math.abs(W.C.stations[i][1] - P.s), k = i + '_' + P.dir; if (d < 40 && P.stopped && this.g.sim.ride.length && !this.kar[k]) { this.kar[k] = 1; Ca.add('karta', -Ca.KARTA); this.g.toast(`الكارتة يا أسطى: ${Ca.KARTA} جنيه موقف ${st(i)}`, 'n'); } else if (d > 500) this.kar[k] = 0; } }
  // ---------- المهمات ----------
  offer() {
    const g = this.g, P = g.P, S = W.C.stations, free = VEH.cap - g.sim.ride.length, ah = S.map((q, i) => [i, (q[1] - P.s) * P.dir]).filter(q => q[1] > 260).sort((a, b) => a[1] - b[1]); if (ah.length < 3) return; const from = ah[0], far = ah.filter(q => q[1] - from[1] > 1000 && q[1] - from[1] < 4200); if (!far.length) return; const to = pick(far), D = to[1] - from[1], bon = Ca.r5(D * .014);
    const L = []; if (free >= 2) L.push({ k: 'hosp', n: 2, ty: ['f_tunic', 'm_mid'], title: 'مشوار المستشفى', text: `الحقنا يا أسطى! مراتي بتولد. خدنا من ${st(from[0])} لمستشفى ${st(to[0])}`, time: D / 12.2 + 26, pay: 80 + bon, bad: 'المشوار طوّل، بس ربنا سترها' }, { k: 'nawa', n: 1, ty: ['m_old'], title: 'توصيلة في عز النوة', text: `الدكتور لازم يوصل ${st(to[0])} والنوة قايمة. من غير ولا خبطة`, time: D / 9.5 + 40, pay: 95 + bon, bad: 'الدكتور اتأخر' }); if (free >= 6) L.push({ k: 'zaffa', n: 6, ty: ['f_abaya', 'f_hair', 'm_young', 'm_mid', 'f_skirt', 'm_old'], title: 'زفة على الكورنيش', text: `عندنا فرح! خد المعازيم من ${st(from[0])} لحد ${st(to[0])}، واضرب كلاكسات طول السكة`, time: D / 8 + 50, pay: 90 + bon, bad: 'الزفة خلصت من غيركم' }); if (free >= 9) L.push({ k: 'match', n: 9, ty: ['m_young', 'm_student', 'm_young', 'm_student', 'm_young', 'm_mid', 'm_student', 'm_young', 'm_student'], title: 'يوم الماتش', text: `الجمهور مستني في ${st(from[0])} وعايز يلحق الماتش في ${st(to[0])}`, time: D / 10.5 + 45, pay: 100 + bon, bad: 'الماتش بدأ من غيرهم' });
    const m = this.force ? L.find(q => q.k === this.force) : pick(L); if (!m) return; Object.assign(m, { from: from[0], to: to[0], stage: 0, left: m.n, honk: 0, hits: 0 });
    this.ask({ who: 'مكالمة', text: m.text + `. الحساب ${m.pay} جنيه`, time: 16, say: false, opts: [['ماشي، أنا جاي', () => this.startMis(m)], ['مش فاضي دلوقتي', () => { }]] }); Snd.ring();
  }
  startMis(m) { const g = this.g; this.mis = m; m.stage = 1; m.dir = g.P.dir; const s = W.C.stations[m.from][1]; m.w = m.ty.map((t, i) => g.sim.join(t, s + (i - m.n / 2) * 1.1, m.dir, m.to, { mis: m })); g.hint(`روح ${st(m.from)} واقف في المربع الأزرق`, 6000); if (m.k === 'nawa') g.weather.force(1); }
  goMis(m) {
    const g = this.g; m.stage = 2; m.t = m.time; g.hint({ hosp: 'بسرعة وبراحة في نفس الوقت! الكلاكس بيوسّعلك السكة', nawa: 'الأسفلت بيزحلق. سيب مسافة وشغّل المساحات', zaffa: 'يلا بينا! اضرب كلاكس 12 مرة قبل ما توصل', match: 'سيد البلد! وصّلهم قبل الصافرة' }[m.k], 7000);
    if (m.k === 'zaffa') { g.van.zaffa.visible = true; m.con = [18, 32, 46].map((d, i) => g.sim.put(['sedan', 'hatch', 'sedan'][i], g.P.s + g.P.dir * d, g.P.dir, 1, { keep: 1, want: 9, v: 0 })); } if (m.k === 'match') { g.van.flags.visible = true; m.ch = 0; }
  }
  endMis(ok, silent) {
    const m = this.mis, g = this.g; if (!m) return; this.mis = null; this.nextMis = 60 + Math.random() * 45; this.misBay.hide(); g.van.zaffa.visible = g.van.flags.visible = false; m.con?.forEach(c => { c.keep = 0; c.want = 13; }); if (m.k === 'nawa') g.weather.force(0); if (silent) return;
    for (const w of m.w || []) if (g.sim.wait.includes(w)) { w.mis = null; } for (const c of g.sim.ride) if (c.mis === m) { c.mis = null; c.paid = 1; }
    if (!ok) { g.rate(-.15); g.toast(`${m.title}: المهمة ضاعت`, 'r'); Snd.bad(); return; } let p = m.pay, why = ''; if (m.t < 0) { p = Ca.r5(p * .4); why = m.bad; } if (m.k === 'hosp' && m.com < .6) { p = Ca.r5(p * .7); why = 'بس المطبات تعبتها'; } if (m.k === 'nawa' && m.hits) { p = Ca.r5(p * .5); why = 'بس خبطت في السكة'; } if (m.k === 'zaffa') { if (m.honk >= 12) p += 30; else why = 'بس الزفة كانت ساكتة'; }
    Ca.add('mission', p); Ca.C.done++; g.xp(60); g.coin(); g.rate(why ? 0 : .12); g.toast(`${m.title}: +${p} جنيه${why ? '، ' + why : '، تسلم يا أسطى'}`, 'g', 6000); if (m.k === 'zaffa') Snd.zagh();
  }
  mission(dt) {
    const g = this.g, m = this.mis, P = g.P; if (!m) { this.nextMis -= dt; if (this.nextMis < 0 && !this.q && !g.sim.closed) { this.nextMis = 45; this.offer(); } g.ui.mis(null); return; }
    const i = m.stage === 1 ? m.from : m.to, d = (W.C.stations[i][1] - P.s) * P.dir; if (m.stage === 1) { if (d < -170) return this.endMis(false); if (m.w.every(w => !g.sim.wait.includes(w))) this.goMis(m); else if (g.sim.ride.length >= VEH.cap && P.stopped && Math.abs(d) < 20) g.hint('مفيش مكان لباقي ناس المهمة، نزّل حد الأول', 2000); }
    else { m.t -= dt; if (m.k === 'match') { m.ch -= dt; if (m.ch < 0) { m.ch = 5.2; Snd.chant(); } } if (m.con) m.con.forEach((c, j) => { const gap = (c.s - P.s) * P.dir; c.want = gap > 30 + j * 16 ? Math.max(3, P.speed * .8) : Math.max(5, P.speed * 1.15 + 1); c.hk = (c.hk ?? j) - dt; if (c.hk < 0) { c.hk = 1.5 + Math.random() * 2.5; if (Math.abs(gap) < 80) Snd.beep(.8); } }); }
    if (d > -60) this.misBay.set(W.C.stations[i][1], P.dir, m.stage === 1 ? 'اركبوا هنا' : 'وصّلهم هنا', st(i), m.stage === 1 ? 0x37b6ff : 0xff7ad0); else this.misBay.hide();
    g.ui.mis(m, m.stage === 1 ? `خدهم من ${st(m.from)}` : m.k === 'zaffa' ? `${st(m.to)}، كلاكسات ${Math.min(12, m.honk)} من 12` : `وصّلهم ${st(m.to)}`, m.stage === 1 ? null : m.t);
  }
  horn() { this.talkr.hornN++; if (this.mis?.stage === 2) this.mis.honk++; this.g.sim.honk(); }
  crash(f) { this.talkr.on('crash', 14, 3, true); if (this.mis) this.mis.hits++; Ca.C.cond = clamp(Ca.C.cond - f * 16, 0, 100); }
  // ---------- الدورة ----------
  step(dt) {
    const g = this.g, P = g.P; P.lim = 0; this.g.panel.step(dt); const ds = Math.min(5, Math.abs(P.s - this.last)); this.last = P.s; Ca.shift.km += ds / 1000; Ca.C.cond = clamp(Ca.C.cond - ds * .0012, 0, 100);
    if (this.q) { this.q.t -= dt; g.ui.askT(this.q.t / (this.q.time || 14)); if (this.q.t <= 0) this.answer(-1); }
    this.chat -= dt; if (this.chat < 0) { this.chat = 15 + Math.random() * 18; if (!this.q) this.talk(); } if (this.hurry) { const h = this.hurry; h.t -= dt; if (h.t < 0 && !h.x) { h.x = 1; this.talkr.say(h.c, 'خلاص يا أسطى، المدير هيخصم مني النهارده', true, 2); } if (!g.sim.ride.includes(h.c)) this.hurry = null; }
    const S = g.sim.sig.next(P), rn = g.weather.rain; if (rn > .12 && !this.wasR) this.talkr.on('rain', 120); this.wasR = rn > .12; this.talkr.step(dt, P, { red: S && S.p === 'r' && S.d < 60, stop: g.sim.doorOpen || g.sim.closed || this.kits.some(k => Math.abs(k.s - P.s) < 50) || this.fu, mis: !!this.mis, ask: !!this.q, rain: rn });
    for (const k of this.kits) this.cop(k, dt); this.breakdowns(dt, ds); this.fuel(dt, ds); this.karta(); this.mission(dt); this.action(dt);
    // علامة النزول: أقرب محطة فيها حد نازل
    let bi = -1, bd = 1e9; for (const c of g.sim.ride) { if (c.mis) continue; const d = (W.C.stations[c.to][1] - P.s) * P.dir; if (d > -70 && d < bd) { bd = d; bi = c.to; } } this.target = null;
    if (bi >= 0 && bd < 1400) { const n = g.sim.ride.filter(c => c.to === bi && !c.mis).length; this.target = { i: bi, d: bd, n }; const m = this.mis; if (m && (m.stage === 1 ? m.from : m.to) === bi) this.stop.hide(); else this.stop.set(W.C.stations[bi][1], P.dir, 'اقف هنا', `${st(bi)}، ${n === 1 ? 'راكب نازل' : n === 2 ? 'راكبين نازلين' : n + ' نازلين'}`); } else this.stop.hide();
    // أقرب زبون قدامك: فقاعة فوق راسه فيها المكان، ومربع تقف فيه
    let w = null, wd = 150; if (!g.sim.closed && g.sim.ride.length + g.sim.mv.length < VEH.cap) for (const q of g.sim.wait) { const d = (q.s - P.s) * P.dir; if (q.dir === P.dir && !q.mis && d > -9 && d < wd) { wd = d; w = q; } } this.near = w ? { w, d: Math.max(0, wd) } : null;
    if (g.sim.bd && g.sim.open) w = null; if (w) { const f = w.f ?? Ca.FARE; this.bub.set(w.p.obj, st(w.to) + '؟', `${f} جنيه`, g.cam); if (TX || !this.target || Math.abs(this.target.d - wd) > 30) this.pickBay.set(w.s + P.dir * (VEH.bay ?? (VEH.door[1] < -.5 ? .8 : 0)), P.dir, 'زبون', st(w.to)); else this.pickBay.hide(); if (wd < 16 && P.speed < 5 && !w.asked) { w.asked = 1; w.out = 1; this.talkr.say(w, askLine(st(w.to)), false, 1); } } else { this.bub.hide(); this.pickBay.hide(); }
    if (g.sim.bd) { this.pickBay.hide(); this.stop.hide(); } this.pickBay.update(P, g.cam); this.stop.update(P, g.cam); this.misBay.update(P, g.cam);
    if (g.weather.rain > .5 && !g.wipe()) { this.wipeT += dt; if (this.wipeT > 7) { this.wipeT = -70; if (g.sim.ride.length) this.talkr.on('wipe', 20); else g.hint('شغّل المساحات من زرار مساحات', 4000); } } if (U.night.value > .55 && !g.lights()) { this.darkT += dt; if (this.darkT > 4) { this.darkT = -30; this.talkr.on('lamp', 60); g.hint('الدنيا ضلمت، نوّر الكشافات', 5000); } }
  }
}
