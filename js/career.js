// اليومية: الفلوس، البنزين، الكارتة، أجرة صاحب العربية، والجراج
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('alx_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('alx_' + k, JSON.stringify(v)); } catch { } } };
export const LINES = [{ id: 'bahr', n: 'الكورنيش: بحري - المنتزه', side: 'بحري - المنتزه', price: 0, fare: 10, st: [0, 3, 12, 14, -20] }, { id: 'masr', n: 'محطة مصر - المندرة', side: 'محطة مصر - المندرة', price: 400, fare: 10, st: [0, 1, 5, 10, 13, -14] }, { id: 'agami', n: 'المنشية - العجمي', side: 'المنشية - العجمي', price: 900, fare: 15, st: [0, 4, 6, -9] }];
export const OWNER = 80, KARTA = 5, OWNPRICE = 2500, FUELPRICE = 1, SHIFT = 600; // الوردية 10 دقايق لعب = 8 ساعات
export const PARTS = {
  eng: { n: 'الموتور', d: 'تسارع أقوى وسرعة أعلى', p: [150, 350, 700] },
  brk: { n: 'الفرامل', d: 'تقف في مسافة أقل', p: [120, 280, 550] },
  sus: { n: 'العفشة', d: 'الركاب مرتاحين والمطبات أهدى', p: [120, 280, 550] },
  tank: { n: 'تانك البنزين', d: 'مشوار أطول قبل ما تفوّل', p: [100, 220, 420] },
  lamp: { n: 'الكشافات', d: 'نور أقوى ومدى أبعد بالليل', p: [80, 180, 350] },
  spk: { n: 'السماعات', d: 'صوت أعلى وبقشيش أكتر', p: [90, 200, 400] },
  led: { n: 'لمبات الزينة', d: 'نور تحت العربية وعلى الشبكة بالليل', p: [140] },
};
export const PAINT = [['أبيض', 0xf1f1ec], ['أحمر', 0xa3161c], ['أزرق البحر', 0x17508f], ['أخضر', 0x1c6b43], ['أصفر', 0xe2a50f], ['فضي', 0x9aa1a6], ['نبيتي', 0x5a1024], ['أسود', 0x17181b]];
export const STRIPE = [['أزرق ودهبي', '#1d5fa8', '#e0a41c'], ['أحمر وأسود', '#b3161b', '#17181b'], ['أخضر وأبيض', '#1c7a4a', '#f4f4ee'], ['برتقاني وأزرق', '#e0661c', '#12488f']];
export const PHRASE = ['اسكندرية يا أجدع ناس', 'العين صابتني ورب العرش نجاني', 'سيبها على الله', 'يا ناس يا شر كفاية قر', 'الحلوة أصلها مقطورة', 'ملك الكورنيش', 'رضا الوالدين'];
const PCOST = 60, SCOST = 40, TCOST = 25;
const DEF = { bank: 0, day: 1, up: {}, paint: 0, paints: [0], stripe: 0, stripes: [0], text: 0, texts: [0], own: '', owned: false, cond: 100, fuel: 100, lines: ['bahr'], best: 0, done: 0, xp: 0, gd: 0, got: [] };
export const C = Object.assign({}, DEF, store.get('car', {})); C.up = { ...C.up };
if (!C.lines.includes(store.get('line', 'bahr'))) store.set('line', 'bahr');
export const LINE = LINES.find(q => q.id === store.get('line', 'bahr')) || LINES[0], FARE = LINE.fare - (store.get('veh', 'mb') === 'bus' ? 5 : 0);
export const r5 = n => Math.max(5, Math.round(n / 5) * 5); // كل الفلوس اللي بين الناس أرقام مقفولة
// وردية متسابة في النص: بتتكمّل لو نفس الخط ونفس العربية، غير كده بتتحسب
export let SV = store.get('sv', null); export const dropSV = () => { const p = store.get('pend', 0); if (p > 0) C.bank += p; store.set('pend', 0); store.set('sv', null); SV = null; };
if (!SV || SV.line !== store.get('line', 'bahr') || SV.veh !== store.get('veh', 'mb')) dropSV();
// العربية اللي طالع بيها: التوك توك بيشتغل بنظام التاكسي، والأتوبيس بنظام الخط
export const KIND = ['mb', 'taxi', 'tuk', 'bus'].includes(store.get('veh', 'mb')) ? store.get('veh', 'mb') : 'mb', TX = KIND === 'taxi' || KIND === 'tuk', VNAME = { mb: 'ميكروباص', taxi: 'تاكسي', tuk: 'توك توك', bus: 'أتوبيس' }[KIND];
export const save = () => store.set('car', C);
export const lv = k => C.up[k] || 0;
// ---------- دفتر الوردية ----------
export const shift = { t: 0, on: false, L: {}, riders: 0, km: 0, over: false };
export const net = () => Object.values(shift.L).reduce((a, b) => a + b, 0);
export function add(k, n) { shift.L[k] = (shift.L[k] || 0) + n; store.set('pend', Math.max(0, net())); }
export function resume() { const v = SV; Object.assign(shift, { t: v.t, on: true, L: v.L, riders: v.riders, km: v.km, over: false }); SV = null; return v; }
export function start() { dropSV(); save(); Object.assign(shift, { t: 0, on: true, L: {}, riders: 0, km: 0, over: false }); store.set('pend', 0); }
export function end(rate) {
  const part = Math.min(1, shift.t / SHIFT); if (!C.owned && shift.t > 20) add('owner', -Math.round(OWNER * part)); if (rate >= 4.5 && shift.riders >= 8) add('bonus', 30);
  const n = net(); C.bank = Math.max(0, C.bank + n); C.best = Math.max(C.best, n); if (part > .5) C.day++; shift.on = false; store.set('pend', 0); store.set('sv', null); save(); return n;
}
// ---------- مستوى السواق ومهمات اليوم ----------
export const RANKS = [['سواق جديد', 0], ['سواق خط', 200], ['أسطى', 600], ['معلم', 1400], ['ريّس الموقف', 3000], ['ملك إسكندرية', 6000]];
export const rank = () => { let i = 0; while (i + 1 < RANKS.length && C.xp >= RANKS[i + 1][1]) i++; const a = RANKS[i][1], b = RANKS[i + 1]?.[1]; return { i, n: RANKS[i][0], left: b ? b - C.xp : 0, k: b ? (C.xp - a) / (b - a) : 1 }; };
export function xp(n) { const a = rank().i; C.xp += n; const r = rank(); return r.i > a ? r : null; }
const GOALS = [
  { t: 'وصّل 10 ركاب', n: 10, v: s => s.riders, r: 25 }, { t: 'وصّل 20 راكب في وردية واحدة', n: 20, v: s => s.riders, r: 50 }, { t: 'سوق 6 كيلو', n: 6, v: s => s.km, r: 25 },
  { t: 'خلّص مشوار خاص', n: 1, v: s => s.L.mission ? 1 : 0, r: 40 }, { t: 'لم 120 جنيه أجرة', n: 120, v: s => s.L.fare || 0, r: 35 }, { t: 'خد 15 جنيه بقشيش', n: 15, v: s => s.L.tip || 0, r: 30 },
  { t: 'سوق 4 كيلو من غير ولا مخالفة', n: 4, v: s => s.L.fine ? 0 : s.km, r: 35 }, { t: 'اوصل لصافي 100 جنيه', n: 100, v: () => net(), r: 30 },
];
export function goals() { if (C.gd !== C.day) { C.gd = C.day; C.got = []; } const n = GOALS.length; return [0, 3, 5].map((o, i) => { const g = GOALS[(C.day * 3 + o - 3 + n) % n], ok = C.got.includes(i); return { i, t: g.t, n: g.n, r: g.r, ok, v: ok ? g.n : shift.on ? Math.max(0, Math.min(g.n, g.v(shift))) : 0 }; }); }
export function check() { const o = []; for (const g of goals()) if (!g.ok && g.v >= g.n) { C.got.push(g.i); add('goal', g.r); o.push(g); } if (o.length) save(); return o; }
export const NAMES = { goal: 'مهمات اليوم', fare: 'أجرة الركاب', tip: 'بقشيش', mission: 'مشاوير خاصة', bonus: 'مكافأة تقييم عالي', fuel: 'بنزين', karta: 'كارتة', fine: 'مخالفات', repair: 'إصلاح في السكة', lost: 'باقي غلط', owner: 'أجرة صاحب العربية' };
const eg = n => `${n} جنيه`;
// ---------- الجراج ----------
export function garage(box, apply, refresh) {
  const buy = (cost, fn) => { if (C.bank < cost) return; C.bank -= cost; fn(); save(); apply(); draw(); refresh(); };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (label, cost, fn, on) => { const b = el('button', 'by', label); b.disabled = on || C.bank < cost; b.onclick = () => buy(cost, fn); return b; };
  function picks(title, list, have, cur, cost, set, sw) {
    const s = el('section'); s.append(el('h3', '', title)); const o = el('div', sw ? 'sw' : 'ph'); list.forEach((q, i) => { const own = have.includes(i), b = el('button', '', sw ? '' : q); b.setAttribute('aria-pressed', cur === i); b.title = sw ? q[0] : q; b.setAttribute('aria-label', b.title + (own ? '' : `، ${eg(cost)}`)); if (sw) { const c = typeof q[1] === 'number' ? '#' + q[1].toString(16).padStart(6, '0') : `linear-gradient(${q[1]} 55%,${q[2]} 55%)`; b.style.background = c; } if (!own) b.append(el('i', '', cost)); b.disabled = !own && C.bank < cost; b.onclick = () => own ? buy(0, () => set(i)) : buy(cost, () => { have.push(i); set(i); }); o.append(b); }); s.append(o); return s;
  }
  function draw() {
    box.textContent = ''; const top = el('p', 'bk'); top.append(el('b', '', eg(C.bank)), ' في الدرج'); box.append(top);
    const m = el('section'); m.append(el('h3', '', 'الصيانة')); const need = Math.round((100 - C.cond) * 1.2), r1 = el('div', 'rw'); r1.append(el('span', '', `حالة العربية ${Math.round(C.cond)}%`), btn(need ? `صلّح بـ ${eg(need)}` : 'زي الفل', need, () => { C.cond = 100; }, !need)); const f = Math.ceil((100 - C.fuel) * FUELPRICE), r2 = el('div', 'rw'); r2.append(el('span', '', `البنزين ${Math.round(C.fuel)}%`), btn(f > 1 ? `فوّل بـ ${eg(f)}` : 'مفوّل', f, () => { C.fuel = 100; }, f <= 1)); m.append(r1, r2); box.append(m);
    const u = el('section'); u.append(el('h3', '', 'تطوير')); for (const k in PARTS) { const q = PARTS[k], l = lv(k), r = el('div', 'rw'), t = el('span'); t.append(el('b', '', q.n), el('small', '', q.d)); const pp = el('em'); pp.setAttribute('aria-label', `مستوى ${l} من ${q.p.length}`); q.p.forEach((_, i) => pp.append(el('i', i < l ? 'on' : ''))); r.append(t, pp, btn(l >= q.p.length ? 'آخر حاجة' : eg(q.p[l]), q.p[l] ?? 0, () => { C.up[k] = l + 1; }, l >= q.p.length)); u.append(r); } box.append(u);
    box.append(picks('الدهان', PAINT, C.paints, C.paint, PCOST, i => { C.paint = i; }, true), picks('الشريط', STRIPE, C.stripes, C.stripe, SCOST, i => { C.stripe = i; }, true), picks('الكتابة على الضهر', PHRASE, C.texts, C.own ? -1 : C.text, TCOST, i => { C.text = i; C.own = ''; }, false));
    const w = el('section'), lab = el('label', '', 'أو اكتب اللي يعجبك'), f2 = el('div', 'rw'), inp = el('input'); inp.id = 'own'; inp.maxLength = 32; inp.value = C.own; lab.htmlFor = 'own'; const b = btn(`اكتبها بـ ${eg(TCOST)}`, TCOST, () => { C.own = inp.value.trim(); }, false); f2.append(inp, b); w.append(lab, f2); box.append(w);
    const o = el('section'); o.append(el('h3', '', 'العربية بتاعة مين؟')); const r = el('div', 'rw'); r.append(el('span', '', C.owned ? 'بتاعتك. مفيش أجرة لحد تاني.' : `بتاعة الحاج، بياخد ${eg(OWNER)} كل وردية.`), btn(C.owned ? 'ملكك' : `اشتريها بـ ${eg(OWNPRICE)}`, OWNPRICE, () => { C.owned = true; }, C.owned)); o.append(r); box.append(o);
  }
  draw(); return draw;
}
