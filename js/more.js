// التوك توك والأتوبيس: التفاصيل من بره ومن جوه
import { THREE, V3, canvasTex, tex, Builder, M, softBox } from './core.js';
import { MAT, decal, VEH } from './cars.js'; import { LINE } from './career.js';
const S = o => new THREE.MeshStandardMaterial(o), F = "Lalezar, 'Cairo', sans-serif", RQ = "'Aref Ruqaa', Lalezar", PI = Math.PI;
const say = (w, h, s, col, font = F, stroke) => decal(w, h, (g, W, H) => { g.font = `${H * .74}px ${font}`; if (stroke) { g.lineWidth = H * .12; g.lineJoin = 'round'; g.strokeStyle = stroke; g.strokeText(s, W / 2, H * .54, W * .95); } g.fillStyle = col; g.fillText(s, W / 2, H * .54, W * .95); }, 128);
const at = (g, m, x, y, z, ry = 0, rx = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); g.add(m); return m; };
const tube = (B, m, pts, r, n = 24) => B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), n, r, 8), m);
// ---------- توك توك ----------
export function tukOut(B, body, wiper) {
  const red = S({ color: 0xb3161b, roughness: .4 });
  // رفرف العجلة القدامية والمقص
  B.add(new THREE.CylinderGeometry(.262, .262, .15, 24, 1, true, PI * .5 - 1.5, 2.7).rotateZ(PI / 2), S({ color: 0x141516, roughness: .5, side: THREE.DoubleSide }), M(0, .215, .98));
  for (const s of [1, -1]) { B.cyl(MAT.steel, .016, .016, .40, s * .085, .36, .93, 0, 8, -.28); B.add(softBox(.035, .10, .06, .012), MAT.plastic, M(s * .085, .215, .98)); }
  B.add(new THREE.TorusGeometry(.090, .012, 10, 36), MAT.chrome, M(0, .735, 1.158, -.06)); B.cyl(red, .05, .05, .02, 0, .60, 1.17, 0, 16, PI / 2);
  // مواسير التندة وقايم النص
  for (const s of [1, -1]) {
    tube(B, MAT.plastic, [[s * .625, .40, .62], [s * .655, .80, .64], [s * .615, 1.40, .53]], .009); tube(B, MAT.chrome, [[s * .60, .42, -.02], [s * .625, .80, -.03], [s * .60, 1.43, -.05]], .012);
    B.cyl(MAT.chrome, .010, .010, .74, s * .645, .87, -.42, 0, 8, PI / 2); B.box(MAT.plastic, .05, .03, .9, s * .62, .385, .14);
    B.add(softBox(.10, .12, .035, .016, 3), MAT.plastic, M(s * .78, 1.12, .80, 0, s * .2, 0)); tube(B, MAT.steel, [[s * .60, 1.02, .76], [s * .70, 1.06, .80], [s * .78, 1.10, .80]], .007);
    B.box(MAT.rubber, .15, .16, .012, s * .53, .16, -1.10); B.add(softBox(.05, .04, .03, .01), red, M(s * .55, .90, -1.225));
  }
  B.add(softBox(1.16, .07, .05, .02, 3), MAT.plastic, M(0, .33, -1.24)); B.cyl(MAT.steel, .02, .02, .2, -.35, .26, -1.18, 0, 10, PI / 2);
  // شراشيب على حرف التندة
  const col = [0xb3161b, 0xf2c52e, 0x1d7a4a].map(c => S({ color: c, roughness: .9 })); for (let i = 0; i < 26; i++) { const x = -.50 + i * .04; B.add(new THREE.ConeGeometry(.016, .055, 6), col[i % 3], M(x, 1.535, .735 - Math.pow(Math.abs(x) / .5, 3) * .13, PI)); }
  wiper(.18, .985, 1.02, -.52, .36);
  for (const s of [1, -1]) { at(body, say(.42, .12, s > 0 ? 'الأسطورة' : 'على الله', '#b3161b', F, '#fff'), s * .662, .70, -.80, s * PI / 2); }
  at(body, say(.62, .13, 'ملوك الشارع', '#ffd23f', F, '#b3161b'), 0, 1.60, .62, 0, -.85);
}
export function tukIn(C, liner) {
  const red = S({ color: 0x8c1a20, roughness: .55, normalMap: tex('leather_n', false, 2) }), blk = S({ color: 0x1b1b1d, roughness: .6, normalMap: tex('leather_n', false, 2) }), mat = S({ color: 0x232527, roughness: .95 });
  C.box(mat, 1.18, .03, 1.5, 0, .355, -.12); C.box(mat, .62, .03, .4, 0, .358, .72); C.box(S({ color: 0x15161a, roughness: .7 }), 1.16, .36, .55, 0, .50, -.90);
  C.add(softBox(.62, .11, .34, .045), blk, M(0, .585, .13)); C.box(S({ color: 0xe2a90a, roughness: .5 }), .5, .18, .28, 0, .455, .12); C.add(softBox(.56, .28, .07, .03), blk, M(0, .84, -.09, -.12)); C.cyl(MAT.chrome, .010, .010, 1.22, 0, 1.0, -.10, 0, 8, 0, 0, PI / 2);
  C.add(softBox(1.16, .13, .46, .05), red, M(0, .60, -.62, .04)); C.add(softBox(1.14, .46, .11, .05), red, M(0, .87, -.90, -.20)); for (const x of [-.19, .19]) C.box(blk, .012, .40, .03, x, .87, -.838, 0, -.20);
  // التابلوه الصغير ورا الشباك
  C.add(softBox(.86, .10, .20, .04, 3), blk, M(0, .90, .86)); C.add(softBox(.40, .17, .12, .04, 3), blk, M(0, .985, .80, .1)); C.box(blk, .5, .42, .03, 0, .64, .94);
  C.add(softBox(.15, .10, .03, .012, 3), MAT.plastic, M(-.30, 1.035, .755, .1, -.2)); C.box(MAT.plastic, .03, .08, .03, -.30, .965, .78); C.add(softBox(.085, .16, .012, .009, 3), S({ color: 0x101214, roughness: .25, metalness: .6 }), M(.29, 1.05, .752, .15, .22)); C.box(MAT.plastic, .03, .08, .03, .29, .955, .78);
}
export function tukBar(sw) {
  tube(sw, MAT.steel, [[.33, 0, 0], [.18, 0, 0], [.10, -.02, .03], [0, -.03, .04], [-.10, -.02, .03], [-.18, 0, 0], [-.33, 0, 0]], .012, 40); sw.cyl(MAT.plastic, .024, .024, .42, 0, -.03, .24, 0, 12, PI / 2); sw.add(softBox(.17, .10, .09, .03, 3), MAT.plastic, M(0, -.02, .05));
  for (const s of [1, -1]) { sw.cyl(MAT.rubber, .0175, .0175, .13, s * .27, 0, 0, 0, 14, 0, 0, PI / 2); sw.add(softBox(.05, .045, .05, .012), MAT.plastic, M(s * .185, 0, .004)); tube(sw, MAT.steel, [[s * .18, .012, .035], [s * .25, .02, .055], [s * .32, .015, .05]], .005, 12); }
}
// ---------- أتوبيس ----------
export function busOut(B, body, wiper) {
  for (const s of [1, -1]) {
    tube(B, MAT.plastic, [[s * 1.12, 2.44, 4.86], [s * 1.38, 2.42, 5.12], [s * 1.50, 2.22, 5.14]], .018); B.add(softBox(.20, .40, .11, .04, 3), MAT.plastic, M(s * 1.52, 2.02, 5.12, 0, s * .12)); B.box(MAT.rubber, .32, .36, .012, s * 1.0, .30, -3.62);
    B.add(softBox(.05, .06, .10, .015), MAT.amber, M(s * 1.255, 1.02, 1.55));
  }
  B.add(softBox(1.5, .16, 1.9, .06, 3), S({ color: 0xd9dcdc, roughness: .5 }), M(0, 3.02, -.6)); for (let i = 0; i < 7; i++) B.box(MAT.plastic, 1.2, .012, .03, 0, 3.102, -1.2 + i * .2);
  wiper(.75, 1.325, 5.095, -.13, .82); wiper(-.35, 1.325, 5.095, -.13, .82); B.add(softBox(.46, .04, .03, .012), MAT.chrome, M(0, 1.05, 5.09));
  B.cyl(MAT.steel, .04, .04, .25, .7, .34, -5.08, 0, 10, PI / 2);
  const led = canvasTex(1024, 144, (g, W, H) => { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffae2b'; g.font = '92px Lalezar'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(LINE.side, W * .44, H * .54, W * .78); g.fillRect(W * .86, 14, 4, H - 28); g.fillText('٢١', W * .93, H * .54); g.fillStyle = '#0a0a0a'; for (let i = 0; i < W; i += 6) g.fillRect(i, 0, 1.5, H); for (let i = 0; i < H; i += 6) g.fillRect(0, i, W, 1.5); });
  const m = S({ map: led, emissiveMap: led, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: .3 }), p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .25), m); at(body, p, 0, 2.585, 4.893, 0, -.22);
  for (const s of [1, -1]) { at(body, say(1.62, .22, 'النقل العام بالإسكندرية', '#ffffff'), s * 1.262, .90, -1.46, s * PI / 2); at(body, say(.9, .26, s > 0 ? LINE.side : LINE.side, '#12488f'), s * 1.248, 2.60, 1.4, s * PI / 2, -.0); }
  at(body, say(1.5, .2, 'النقل العام', '#12488f'), 0, 2.62, -5.055, PI, -.06);
  return m;
}
export function busIn(C) {
  const blue = S({ color: 0x1d4f86, roughness: .55 }), fab = S({ color: 0x24507d, roughness: .9, normalMap: tex('fabric_n', false, 2) }), floor = S({ color: 0x55585a, roughness: .85, normalMap: tex('concrete_n', false, 6) }), yel = S({ color: 0xe8b416, roughness: .35 }), grey = S({ color: 0x8f9598, roughness: .6 });
  C.box(floor, 2.36, .05, 9.7, 0, .775, -.12); C.box(grey, 1.15, .22, 1.35, .60, .90, 4.05);
  for (const [x, z] of VEH.seat) { C.add(softBox(.41, .06, .42, .03), blue, M(x, 1.17, z + .02)); C.add(softBox(.38, .035, .38, .015), fab, M(x, 1.205, z + .02)); C.add(softBox(.41, .62, .05, .025), blue, M(x, 1.50, z - .22, -.14)); C.add(softBox(.37, .48, .02, .01), fab, M(x, 1.50, z - .188, -.14)); C.box(grey, .05, .36, .30, x, .97, z); C.cyl(yel, .012, .012, .36, x, 1.835, z - .275, 0, 8, 0, 0, PI / 2); }
  C.add(softBox(.52, .14, .48, .05), S({ color: 0x232326, roughness: .7 }), M(.80, 1.34, 3.63)); C.add(softBox(.50, .72, .13, .05), S({ color: 0x232326, roughness: .7 }), M(.80, 1.70, 3.36, -.12)); C.box(MAT.plastic, .34, .3, .34, .80, 1.13, 3.60);
  // مواسير صفرا ومقابض
  for (const x of [.36, -.36]) { C.cyl(yel, .016, .016, 7.6, x, 2.62, -.9, 0, 10, PI / 2); for (const z of [2.7, .95, -.75, -2.5, -4.2]) C.cyl(yel, .015, .015, 1.85, x, 1.70, z, 0, 10); for (let i = 0; i < 12; i++) { const z = 2.3 - i * .58; C.box(MAT.plastic, .012, .15, .025, x, 2.53, z); C.add(new THREE.TorusGeometry(.05, .009, 8, 18), S({ color: 0xe8e8e4 }), M(x, 2.41, z, 0, PI / 2)); } }
  C.cyl(yel, .015, .015, 1.3, .22, 1.45, 3.20, 0, 10); C.cyl(yel, .015, .015, .95, .68, 2.05, 3.20, 0, 10, 0, 0, PI / 2); C.box(grey, .94, 1.0, .03, .69, 1.42, 3.18); C.cyl(yel, .014, .014, .9, -.52, 1.45, 4.70, 0, 10); C.cyl(yel, .014, .014, .9, -.52, 1.45, 3.66, 0, 10);
  for (const x of [.55, -.55]) C.box(S({ color: 0xf6f3e6, emissive: 0xfff2d8, emissiveIntensity: .25 }), .14, .02, 7.4, x, 2.80, -.7);
}
