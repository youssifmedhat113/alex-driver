// أدوات مشتركة: تحميل الملفات والخامات والرسم على كانفاس
import * as THREE from 'three';
export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// قيم مشتركة بين كل الخامات
export const U = { time: { value: 0 }, wet: { value: 0 }, night: { value: 0 }, refl: { value: null }, reflM: { value: new THREE.Matrix4() }, reflK: { value: 0 } };

let total = 0, done = 0, onProg = () => {};
export const setProgress = f => { onProg = f; };
const step = p => { total++; return p.then(r => { done++; onProg(done / total); return r; }); };
export const getJSON = u => step(fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }));
export const getBin = u => step(fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }).then(a => { const parts = a.map(atob), n = parts.reduce((t, x) => t + x.length, 0), o = new Uint8Array(n); let k = 0; for (const x of parts) for (let i = 0; i < x.length; i++) o[k++] = x.charCodeAt(i); return o.buffer; })); // base64 في JSON عشان الملف يتفتح لأي حد معاه اللينك

const loader = new THREE.TextureLoader();
// الموبايل: خامات بنص المقاس عشان ذاكرة الكارت
export const MOB = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900;
const half = t => { const i = t.image; if (!MOB || i.width < 1024 || i.width > 3000) return t; const c = document.createElement('canvas'); c.width = i.width >> 1; c.height = i.height >> 1; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; return t; };
export const ANISO = { value: 8 };
export function tex(name, srgb = true, rep = 1) {
  const t = loader.load('tex/' + name + '.jpg', half, undefined, () => console.warn('texture', name));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = ANISO.value;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const loadTex = (name, srgb = true) => step(new Promise((ok, no) => loader.load('tex/' + name + '.jpg', t => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO.value; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(half(t));
}, undefined, no)));

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO.value; return t;
}
// مجمّع هندسي: يلم أشكال كتير في mesh واحد لكل خامة
export class Builder {
  constructor() { this.g = new Map(); }
  add(geo, mat, matrix, color) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (matrix) g.applyMatrix4(matrix);
    const c = new THREE.Color(color ?? 0xffffff), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (!this.g.has(mat)) this.g.set(mat, []);
    this.g.get(mat).push(g); return this;
  }
  box(mat, w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), mat, M(x, y, z, rx, ry, rz), color); }
  cyl(mat, r0, r1, h, x, y, z, color, seg = 12, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), mat, M(x, y, z, rx, ry, rz), color); }
  build(parent, { cast = true, recv = true } = {}) {
    const out = [];
    for (const [m, l] of this.g) {
      const mesh = new THREE.Mesh(mergeGeos(l), m); mesh.castShadow = cast && !m.transparent; mesh.receiveShadow = recv; parent.add(mesh); out.push(mesh);
    }
    return out;
  }
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion();
export function M(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), V3(sx, sy, sz));
}
export function mergeGeos(list) {
  const names = ['position', 'normal', 'uv', 'color'], g = new THREE.BufferGeometry();
  const n = list.reduce((a, b) => a + b.attributes.position.count, 0);
  for (const k of names) {
    if (!list[0].attributes[k]) continue;
    const s = list[0].attributes[k].itemSize, a = new Float32Array(n * s); let o = 0;
    for (const b of list) { a.set(b.attributes[k].array, o); o += b.attributes[k].array.length; }
    g.setAttribute(k, new THREE.BufferAttribute(a, s));
  }
  return g;
}
// صندوق بحواف ناعمة
export function softBox(w, h, d, r = .04, seg = 2) {
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
  const g = new THREE.BoxGeometry(w, h, d, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1), p = g.attributes.position, n = g.attributes.normal, v = V3(), c = V3();
  // نقط التقسيم: تتجمع قرب الحواف عشان الانحناء يبان
  const snap = (t, half) => { const k = Math.round((t / half + 1) / 2 * (seg * 2 + 1)); return k <= seg ? -half + r * k / seg : half - r * (seg * 2 + 1 - k) / seg; };
  for (let i = 0; i < p.count; i++) {
    v.set(snap(p.getX(i), w / 2), snap(p.getY(i), h / 2), snap(p.getZ(i), d / 2));
    c.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(c); if (v.lengthSq() < 1e-10) v.set(n.getX(i), n.getY(i), n.getZ(i)); v.normalize();
    p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
