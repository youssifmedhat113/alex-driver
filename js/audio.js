// الصوت: تسجيلات حقيقية (CC0) متركبة طبقات، والمتولد بالكود هو الهوا وصوت الأزرار بس
import { KIND, store } from './career.js'; import { SLOWNET } from './core.js';
let A = null, master, vbus, amb, cab, say, music, wind, tyre, noiseBuf, FX = {}, L = {}, up = 0, inCab = true, duck = 0, muted = false;
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); }), raw = get('sfx/fx.json').catch(() => null);
// مستوى كل طبقة من الإعدادات، والأساسي 100
export const vol = { eng: 1, say: 1, amb: 1, rad: 1, ...store.get('vol', {}) }, setVol = (k, v) => { vol[k] = v; store.set('vol', vol); };
export const ready = () => !!A;
// كل حاجة غير الكلام بتعدّي على master، فبتوطى لوحدها طول ما حد بيتكلم
const BED = .62, TALK = .3;
const filt = (t, f, q = .5) => { const l = A.createBiquadFilter(); l.type = t; l.frequency.value = f; l.Q.value = q; return l; }, gain = (v, to) => { const g = A.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
const set = (p, v, t = .08) => p.setTargetAtTime(v, A.currentTime, t);
// لكل عربية طبقتين: سلانسيه وسير، ومعاهم اللفّات اللي اتسجلوا عليها
const ENG = { mb: [['idmb', 852], ['rnmb', 2100]], taxi: [['idtx', 840], ['rntx', 2010]], bus: [['idbus', 600], ['rnbus', 1350]], tuk: [['idtuk', 1300], ['rntuk', 3420]] }[KIND], EV = { mb: .5, taxi: .4, bus: .58, tuk: .42 }[KIND], HR = { mb: 1, taxi: 1.12, bus: .72, tuk: 1.3 }[KIND], ST = KIND === 'taxi' ? 'sttx' : KIND === 'tuk' ? 'sttuk' : 'stmb';
export function start() {
  if (A) { A.resume(); ignite(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); master = gain(BED); vbus = gain(1); const cp = A.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = .004; cp.release.value = .22; const lm = A.createDynamicsCompressor(); lm.threshold.value = -4; lm.knee.value = 0; lm.ratio.value = 20; lm.attack.value = .001; lm.release.value = .1; master.connect(cp); cp.connect(lm); lm.connect(gain(.76, A.destination)); const vc = A.createDynamicsCompressor(); vc.threshold.value = -20; vc.ratio.value = 3; vc.attack.value = .004; vc.release.value = .18; vbus.connect(vc); vc.connect(gain(1.35, lm));
  noiseBuf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .6 + (Math.random() * 2 - 1) * .4; d[i] = b; }
  // الشارع بيتكتم وانت جوه، ويفتح لما الباب يتفتح أو الكاميرا تطلع بره
  amb = filt('lowpass', 1500); amb.connect(master); cab = filt('lowpass', 1200); cab.connect(master); music = gain(0); const mb = filt('highpass', 140), mt = filt('lowpass', 6500); music.connect(mb); mb.connect(mt); mt.connect(master); music.t = mt;
  // صوت الركاب بيترد من صاج العربية، فيبان إنه جنبك مش ملزوق على اللعبة
  say = gain(1); const hp = filt('highpass', 110), pr = filt('peaking', 2600, .8), wet = gain(.2, vbus), cv = A.createConvolver(), n = A.sampleRate * .16 | 0, ir = A.createBuffer(2, n, A.sampleRate); pr.gain.value = 2.5; for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 6.5) * (i < A.sampleRate * .004 ? 0 : 1); } cv.buffer = ir; say.connect(hp); hp.connect(pr); pr.connect(vbus); pr.connect(cv); cv.connect(wet);
  wind = nz(500, 'lowpass'); tyre = nz(210, 'lowpass'); up = Infinity;
  raw.then(async j => { if (!j) return; await Promise.all(Object.keys(j).map(async k => { try { FX[k] = { b: await A.decodeAudioData(b64(j[k][0])), L: j[k][1] }; } catch { } })); for (const [k, t] of [...ENG.map(e => [e[0], cab]), ['street', amb], ['sea', amb], ['rout', amb], ['rin', master], ['skid', cab], ['crowd', amb]]) L[k] = loop(k, t); ignite(); });
}
function nz(f, t) { const s = A.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const l = filt(t, f), g = gain(0, master); s.connect(l); l.connect(g); s.start(); return { l, g }; }
function loop(k, to) { const f = FX[k]; if (!f) return null; const s = A.createBufferSource(), g = gain(0, to); s.buffer = f.b; s.loop = true; s.loopStart = .08; s.loopEnd = .08 + f.L; s.connect(g); s.start(0, .08 + Math.random() * f.L); return { s, g }; }
// صوت لمرة واحدة: مكان على الشمال أو اليمين، ولو pan2 موجود بيتحرك
export function shot(k, v = 1, { to = master, pan = 0, pan2, rate = 1, at = 0 } = {}) { const f = FX[k]; if (!A || !f || muted) return 0; const s = A.createBufferSource(), g = gain(v), t = A.currentTime + at, d = f.b.duration / rate; s.buffer = f.b; s.playbackRate.value = rate; s.connect(g); if (A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.setValueAtTime(pan, t); if (pan2 !== undefined) p.pan.linearRampToValueAtTime(pan2, t + d); g.connect(p); p.connect(to); } else g.connect(to); s.start(t); return d; }
const ignite = () => { if (!FX[ST]) return; const d = shot(ST, .75, { to: cab }); up = A.currentTime + d * .72; };
let wb = 0, gl = 6, lastSea = 0;
// x: a التسارع، open الباب أو الشباك مفتوح، day نهار
export function update(rpm, load, v, inside, wet, seaNear, on, x = {}) {
  if (!A) return; inCab = !!inside; const t = A.currentTime; if (!muted) set(master.gain, t < duck ? TALK : BED, t < duck ? .06 : .3); const go = on ? 1 : 0, op = inside ? (x.open ? .75 : .12) : 1, tk = t < duck, q = tk ? .5 : 1, run = go && t > up;
  wb += (Math.random() - .5) * .006 - wb * .05; const rp = rpm * (1 + wb), m = Math.max(0, Math.min(1, Math.log(rp / ENG[0][1] / 1.12) / Math.log(ENG[1][1] / ENG[0][1] * .8)));
  ENG.forEach(([k, n], i) => { const l = L[k]; if (!l) return; set(l.s.playbackRate, Math.max(.6, Math.min(2.1, rp / n)), .05); set(l.g.gain, run ? vol.eng * EV * (.62 + load * .5) * Math.sqrt(i ? m : 1 - m) * (inside ? .8 : 1) * (tk ? .72 : 1) : 0, run ? .09 : .15); });
  set(cab.frequency, inside ? 620 + load * 700 + op * 1600 + rpm * .12 : 7000, .15); set(amb.frequency, 700 + op * 9000, .2);
  const lv = (k, g, s = .3) => L[k] && set(L[k].g.gain, go * g * .62 * vol.amb, s);
  lv('street', (.14 + .36 * op) * q * (seaNear > .9 ? .75 : 1)); lv('sea', (.08 + .5 * op) * Math.max(0, seaNear - .1) * q); lv('rout', wet * (.1 + .4 * op) * q); lv('rin', inside ? wet * .42 * q : 0); lv('skid', x.skid ? .3 : 0, .05); lv('crowd', x.crowd ? .34 * q : 0, .5);
  set(wind.g.gain, go * Math.min(.2, v * v * .00022) * (.5 + op) * vol.amb); set(wind.l.frequency, 260 + v * 26); set(tyre.g.gain, go * Math.min(.34, v * .016) * (1 + wet * .5) * vol.amb); set(tyre.l.frequency, 150 + v * 9 + wet * 500);
  if (go && x.day && seaNear > .5 && (gl -= t - lastSea) < 0) { gl = 9 + Math.random() * 16; shot(Math.random() < .6 ? 'gull1' : 'gull2', .1 + .25 * op, { to: amb, pan: Math.random() * 1.6 - .8 }); } if (go && wet > .55 && Math.random() < .0004) shot('thun', .5 + .3 * op, { to: amb }); lastSea = t;
  radio(inside, tk);
}
function tone(f, t0, d, type, v, out = master, f2) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .008); g.gain.exponentialRampToValueAtTime(.0008, t0 + d); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + .02); }
function burst(t0, d, f, v, out = master, type = 'bandpass', q = 1) { const s = A.createBufferSource(); s.buffer = noiseBuf; const l = filt(type, f, q), g = A.createGain(); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0008, t0 + d); s.connect(l); l.connect(g); g.connect(out); s.start(t0, Math.random()); s.stop(t0 + d + .02); }
let hornN = null; export function horn(on) { if (!A) return; if (on && !hornN) { const l = loop('horn', master); if (!l) return; l.s.playbackRate.value = HR; set(l.g.gain, .62, .008); hornN = l; } else if (!on && hornN) { set(hornN.g.gain, 0, .025); hornN.s.stop(A.currentTime + .2); hornN = null; } }
// كلاكس ناس تانية: كل مرة عربية ونغمة مختلفة، والقريب أعلى
export const beep = (far = .5, pan = Math.random() * 1.4 - .7) => shot('hn' + (1 + Math.random() * 4 | 0), vol.amb * (.16 + .5 * far), { to: amb, pan, rate: .88 + Math.random() * .26 });
// عربية بتعدّي جنبك: الصوت بييجي من قدام ويروح ورا على ناحيتها
let pt = 0; export const pass = (side, sp, big, dist) => { if (!A || A.currentTime < pt) return; pt = A.currentTime + .7; shot('pass' + (big ? (Math.random() < .5 ? 2 : 4) : [1, 3, 5][Math.random() * 3 | 0]), vol.amb * Math.max(.12, .75 - dist * .055), { to: amb, pan: side * .25, pan2: side * .95, rate: Math.max(.8, Math.min(1.35, .7 + sp * .028)) }); };
export const coin = () => { shot('coin', .55, { rate: .95 + Math.random() * .1 }); shot('coins', .4, { at: .12 }); };
export const bad = () => { if (!A) return; const t = A.currentTime; tone(311, t, .16, 'triangle', .16); tone(233, t + .15, .3, 'triangle', .17); };
export const door = o => { const k = { mb: 'mb', taxi: 'tx', bus: 'bus', tuk: '' }[KIND]; if (!k) return shot('hand', .5); shot((o === false ? 'dc' : 'do') + k, .8); if (k === 'bus') shot('air', .5, { at: o === false ? 1.5 : 0 }); };
export const crash = k => { if (!A) return; if (k < .35) { burst(A.currentTime, .16, 150, 1.6 * k + .25, master, 'lowpass'); burst(A.currentTime + .02, .12, 900, .5 * k); return; } shot(Math.random() < .5 ? 'cr1' : 'cr2', Math.min(1.7, .7 + k), { rate: .92 + Math.random() * .16 }); };
export const shutter = () => shot('shut', .9);
export const brake = k => shot('brk', .3 * k, { to: cab }); export const hand = () => shot('hand', .5); export const wiper = n => shot(n ? 'wip1' : 'wip2', inCab ? .3 : .12);
// الراديو: تسجيلين حقيقيين برخصة CC0، بيتحملوا أول ما تفتح المحطة
export const STN = ['الراديو مقفول', 'شعبي على الكورنيش', 'رايق وقت الغروب']; let st = 0, cur0 = 0, trk = {};
const tune = async n => { if (!A || trk[n]) return; trk[n] = {}; try { const j = await get(`sfx/r${n}.json`); FX['r' + n] = { b: await A.decodeAudioData(b64(j[0])), L: j[1] }; trk[n] = loop('r' + n, gain(1, music)); } catch { setTimeout(() => { delete trk[n]; }, 15000); } };
export const next = () => { st = (st + 1) % 3; if (A) burst(A.currentTime, .22, 2400, .18, master, 'bandpass', .6); return st; };
function radio(inside, tk) { set(music.gain, st ? (inside ? .34 : .1) * vol.rad * boost.v * (tk ? .3 : 1) : 0, .15); set(music.t.frequency, inside ? 6500 : 800); if (!st) { cur0 = 0; return; } tune(st); if (cur0 !== st || !trk[st]?.on) { for (const n in trk) if (trk[n].g) set(trk[n].g.gain, +n === st ? 1 : 0, .1); if (trk[st]?.g) { trk[st].on = 1; cur0 = st; } } }
// أصوات الركاب: تسجيلات جاهزة بس. الجملة اللي مالهاش تسجيل بتتكتب ومتتقالش بصوت آلي
let VO = null, cur = null, tk = 0; const vbuf = new Map(), pk = [];
const pack = n => pk[n] ??= fetch(`snd/v${n}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { pk[n] = null; return null; });
// نفس الجملة ممكن تتقال من راكب تاني من نفس النوع، فناخد أقرب تسجيل
const ALT = { m: ['m', 'y', 'o', 'd'], y: ['y', 'm', 'o', 'd'], o: ['o', 'm', 'y', 'd'], f: ['f'], d: ['d', 'm', 'y'] }, rec = (t, g) => { if (VO) for (const q of ALT[g] || []) { const r = VO.k[q + '|' + t]; if (r) return r; } return null; };
fetch('snd/voices.json').then(r => r.ok ? r.json() : null).then(async j => { VO = j; if (j && !SLOWNET) for (let i = 0; i < j.n; i++) await pack(i); }).catch(() => { });
export const hush = () => { tk++; duck = 0; try { cur?.stop(); } catch { } cur = null; };
export function speak(txt, g, n, dur) {
  const f = rec(txt, g); if (f && A) {
    const id = f.join(), my = ++tk, go = b => { if (my !== tk || !b) return; hush(); const s = A.createBufferSource(), k = A.createGain(); s.buffer = b; k.gain.value = .92 * vol.say; s.connect(k); k.connect(say); s.start(); cur = s; duck = A.currentTime + b.duration; dur?.(b.duration); };
    if (vbuf.has(id)) go(vbuf.get(id)); else pack(f[0]).then(a => a && A.decodeAudioData(Uint8Array.from(atob(a[f[1]]), c => c.charCodeAt(0)).buffer)).then(b => { if (!b) return; vbuf.set(id, b); if (vbuf.size > 60) vbuf.delete(vbuf.keys().next().value); go(b); }).catch(() => { }); return;
  }
}
export const click = () => { if (A) burst(A.currentTime, .03, 2600, .5); };
export const station = () => st; export const off = () => { st = 0; }; export const boost = { v: 1 };
export const ring = () => shot('bell', .5);
export const chant = () => shot('clap', .5, { to: amb });
export const zagh = () => { shot('crowd', .5); shot('clap', .5); [0, .28, .56, .98, 1.26].forEach((q, i) => shot('hn' + (1 + i % 3), .3, { to: amb, at: q, pan: i % 2 ? .5 : -.5 })); };
export const mute = m => { muted = m; if (m) hush(); if (A) set(master.gain, m ? 0 : BED); };
