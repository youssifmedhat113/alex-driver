// المطبات: بروز أسفلت مخطط، يافطة قبله، وارتفاع العجل وهو معدّي عليه
import { THREE, Builder, canvasTex } from './core.js'; import * as W from './world.js';
export const BUMPS = [], H = .085, R = .62;
export function bumps(scene, sig, radars) {
  let s = 420; while (s < W.C.len - 200) { let q = s, k = 0; const bad = x => W.onBridge(x) || W.isGap(x) || W.C.stations.some(a => Math.abs(a[1] - x) < 55) || sig.L.some(a => Math.abs(a.s - x) < 60) || radars.some(a => Math.abs(a.s - x) < 40); while (bad(q) && k++ < 14) q += 25; if (k < 14 && q < W.C.len - 150) BUMPS.push(q); s = q + 620 + (q * 7919 % 1) * 1 + (Math.round(q) * 37 % 430); }
  const t = canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#2b2b2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 11; i++) { g.fillStyle = '#e2ad22'; g.beginPath(); const x = i * w / 11; g.moveTo(x, h); g.lineTo(x + 44, h); g.lineTo(x + 78, 0); g.lineTo(x + 34, 0); g.fill(); } g.globalAlpha = .35; for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#161616' : '#777'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); } });
  const n = 14, g = new THREE.PlaneGeometry(10.45, R * 2, 1, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, lift(p.getZ(i)) + .006); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .85 }), BUMPS.length * 2), M = new THREE.Matrix4(); m.receiveShadow = true; m.frustumCulled = false;
  const sg = canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.beginPath(); g.moveTo(128, 18); g.lineTo(244, 226); g.lineTo(12, 226); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 24; g.strokeStyle = '#c8261c'; g.fillStyle = '#fff'; g.stroke(); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.ellipse(128, 190, 58, 40, 0, Math.PI, 0); g.fill(); g.fillRect(56, 188, 144, 12); });
  const sm = new THREE.MeshStandardMaterial({ map: sg, alphaTest: .5, side: THREE.DoubleSide, roughness: .5 }), pl = new THREE.PlaneGeometry(.95, .95), B = new Builder(); B.cyl(W.W.pole, .035, .04, 2.7, 0, 1.35, 0, 0xffffff, 8);
  BUMPS.forEach((s, i) => { [1, -1].forEach((d, j) => { const a = W.at(s, d * 6.8); M.makeRotationY(a.yaw); M.setPosition(a.x, 0, a.z); m.setMatrixAt(i * 2 + j, M); const q = W.at(s - d * 38, -d * 12.9), G = new THREE.Group(); G.position.set(q.x, .16, q.z); G.rotation.y = q.yaw + (d > 0 ? Math.PI : 0); B.build(G); const f = new THREE.Mesh(pl, sm); f.position.set(0, 2.5, .05); f.castShadow = true; G.add(f); scene.add(G); }); }); scene.add(m);
}
export const lift = z => Math.abs(z) < R ? H * Math.pow(Math.cos(z / R * Math.PI / 2), 1.4) : 0;
export const nextBump = (s, dir) => { let b = null, d = 1e9; for (const q of BUMPS) { const x = (q - s) * dir; if (x > -3 && x < d) { d = x; b = q; } } return b == null ? null : { s: b, d }; };
export const under = s => { for (const q of BUMPS) if (Math.abs(q - s) < R) return lift(q - s); return 0; };
