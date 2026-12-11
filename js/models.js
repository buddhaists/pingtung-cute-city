// 屏東市 Q 版地標：全部用基本幾何（方塊、圓柱、角錐）組成，單位是公尺
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
export const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
const BOXC = new THREE.BoxGeometry(1, 1, 1);
const SPH = new THREE.SphereGeometry(1, 14, 10);
const ICO = new THREE.IcosahedronGeometry(1, 0);
const cylCache = {};
const CYL = n => cylCache[n] ||= new THREE.CylinderGeometry(1, 1, 1, n).translate(0, .5, 0);
const coneCache = {};
const CONE = n => coneCache[n] ||= new THREE.ConeGeometry(1, 1, n).translate(0, .5, 0);
export const GABLE = (() => {
  const s = new THREE.Shape();
  s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5);
})(); // 屋脊沿 z 軸
// 半圓拱：軸沿 z，半圓在上方（半徑 1、長 1）
export const ARCH = new THREE.CylinderGeometry(1, 1, 1, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
export const PYR = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(PI / 4).translate(0, .5, 0);

const mats = {};
export const M = c => mats[c] ||= new THREE.MeshLambertMaterial({ color: c, flatShading: true });
export const SHARED = {
  lantern: new THREE.MeshLambertMaterial({ color: '#ff4d3d', emissive: '#ff5a2a', emissiveIntensity: .25 }),
  bulb: new THREE.MeshLambertMaterial({ color: '#fff3c0', emissive: '#ffd36b', emissiveIntensity: .2 }),
  glass: new THREE.MeshLambertMaterial({ color: '#9fd7ee', emissive: '#ffd27a', emissiveIntensity: 0, transparent: true, opacity: .85 }),
  water: new THREE.MeshLambertMaterial({ color: '#72c6ec', transparent: true, opacity: .92 }),
  ledPink: new THREE.MeshLambertMaterial({ color: '#ffd9e8', emissive: '#ff6fae', emissiveIntensity: 0 }), // 萬年溪景觀橋橋腹光雕
  ledBlue: new THREE.MeshLambertMaterial({ color: '#e6f3ff', emissive: '#6fb6ff', emissiveIntensity: 0 }), // 頂棚藍白光
  ledViolet: new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#b98bff', emissiveIntensity: 0 }), // 頂棚肋環：白天白色、夜間紫光
};

function add(g, geo, c, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
  const m = new THREE.Mesh(geo, typeof c === 'string' ? M(c) : c);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  g.add(m); return m;
}
const B = (g, c, w, h, d, x = 0, y = 0, z = 0, ry = 0) => add(g, BOX, c, x, y, z, w, h, d, ry);
const C = (g, c, r, h, x = 0, y = 0, z = 0, n = 14) => add(g, CYL(n), c, x, y, z, r, h, r);
const K = (g, c, r, h, x = 0, y = 0, z = 0, n = 8, ry = 0) => add(g, CONE(n), c, x, y, z, r, h, r, ry);
const S = (g, c, r, x = 0, y = 0, z = 0, sy = 1) => add(g, SPH, c, x, y, z, r, r * sy, r);
// 人字屋頂：across 是跨距、len 是屋脊長；ry=0 時屋脊沿 z
const G = (g, c, across, h, len, x, y, z, ry = 0) => add(g, GABLE, c, x, y, z, across, h, len, ry);
const P = (g, c, w, h, d, x, y, z) => add(g, PYR, c, x, y, z, w, h, d);
const sub = (g, x = 0, y = 0, z = 0, ry = 0) => { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); return s; };

function beam(g, c, a, b, t = .5) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const dir = Bv.clone().sub(A); const len = dir.length();
  const m = new THREE.Mesh(BOXC, typeof c === 'string' ? M(c) : c);
  m.position.copy(A).add(Bv).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.scale.set(t, len, t); m.castShadow = true; g.add(m); return m;
}
function lantern(g, x, y, z, r = .5) {
  const m = new THREE.Mesh(SPH, SHARED.lantern);
  m.position.set(x, y, z); m.scale.set(r, r * 1.2, r); g.add(m);
  B(g, '#f6c445', r * .9, r * .3, r * .9, x, y + r * 1.1, z);
}
function sign(g, text, w, h, x, y, z, bg = '#fff6df', fg = '#5b3a24', ry = 0) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = fg; c.lineWidth = 14; c.strokeRect(10, 10, cv.width - 20, cv.height - 20);
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  let fs = cv.height * .58; c.font = `900 ${fs}px "Noto Sans TC",sans-serif`;
  while (c.measureText(text).width > cv.width * .86 && fs > 10) { fs -= 4; c.font = `900 ${fs}px "Noto Sans TC",sans-serif`; }
  c.fillText(text, cv.width / 2, cv.height / 2 + 4);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; m.userData.isSign = true; g.add(m); return m;
}
export function tree(g, x, z, s = 1, type = 0, y = 0) {
  if (type === 1) { // 椰子樹
    C(g, '#a07850', .35 * s, 8 * s, x, y, z, 6);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * PI * 2;
      const l = add(g, BOXC, '#4fae4a', x + Math.cos(a) * 1.7 * s, y + 7.6 * s, z + Math.sin(a) * 1.7 * s, .5 * s, .15 * s, 3.6 * s, -a + PI / 2, 0, 0);
      l.rotation.set(0, -a + PI / 2, 0); l.rotateX(.45);
    }
    return;
  }
  C(g, '#9a7048', .4 * s, (type === 2 ? 2.6 : 3) * s, x, y, z, 6);
  if (type === 2) add(g, ICO, '#5fb84a', x, y + 4 * s, z, 4.6 * s, 2.4 * s, 4.6 * s);
  else add(g, ICO, ['#6cc24a', '#5bb043', '#7fd35a'][Math.floor(Math.abs(x * 7 + z * 3)) % 3], x, y + 4.4 * s, z, 2.6 * s, 2.8 * s, 2.6 * s);
}
function person(g, x, z, c) {
  C(g, c, .45, 1.3, x, 0, z, 8); S(g, '#f6d3b3', .42, x, 1.65, z);
}
function swallowRidge(g, c, len, x, y, z, ry = 0) {
  const s = sub(g, x, y, z, ry);
  B(s, c, len, .55, .55, 0, 0, 0);
  for (const k of [-1, 1]) {
    const e = add(s, BOXC, c, k * (len / 2 + .7), .7, 0, 2, .45, .45);
    e.rotation.z = k * .6;
  }
  S(s, '#ffd46b', .5, 0, .8, 0);
}
function flowers(g, x0, z0, w, d, n = 30) {
  const cols = ['#ff7aa8', '#ffd23f', '#b48cff', '#ff8a5b', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const x = x0 + (i * 37 % 101) / 101 * w, z = z0 + (i * 61 % 97) / 97 * d;
    S(g, cols[i % cols.length], .55, x, .5, z);
  }
}

// ---------------- 招牌地標 1：勝利星村（勝利區、遺構公園、成功區） ----------------
// 眷舍與老樹的位置來自 data/victory.json（scripts/build_victory.py 依國土測繪中心電子地圖、正射影像產生），
// 範圍是 landmarks.json 的 areas；座標以景點為原點，x 向東、z 向南。
const hipCache = {};
// 寄棟（四坡）屋頂：底 1×1、高 1，屋脊沿 x，r 是屋脊半長（0～0.5）
function HIP(r) {
  r = Math.round(r * 20) / 20;
  return hipCache[r] ||= (() => {
    const A = [-.5, 0, .5], Bq = [.5, 0, .5], Cq = [.5, 0, -.5], D = [-.5, 0, -.5], E = [-r, 1, 0], F = [r, 1, 0];
    const tri = [A, Bq, F, A, F, E, Cq, D, E, Cq, E, F, D, A, E, Bq, Cq, F];
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(tri.length * 2), 2)); // 跟其他零件一樣有 uv，bake() 才能合併
    geo.computeVertexNormals(); return geo;
  })();
}
function hipRoof(g, c, w, d, h, y, x = 0, z = 0) { add(g, HIP(Math.max(0, (w - d) / (2 * w))), c, x, y, z, w, h, d); }
const VIC = { wall: '#f4ecdb', wood: '#6e4d36', base: '#a49f97', roof: ['#5f6268', '#6b6c70', '#56595f'], win: '#7a5537', glass: '#c9dbe3' };
// 日式眷舍：石砌基座、下半部雨淋板、米白灰泥牆、木框窗、黑瓦寄棟或切妻屋頂、玄關
function vdorm(g, x, z, a, w, d, k) {
  const s = sub(g, x, 0, z, -a), h = 3.1;
  B(s, VIC.base, w + .6, .55, d + .6);
  B(s, VIC.wall, w, h, d, 0, .55, 0);
  B(s, VIC.wood, w + .06, 1.2, d + .06, 0, .55, 0);
  for (const sx of [-1, 1]) B(s, VIC.wood, .28, h, .28, sx * w / 2, .55, d / 2);
  const nw = Math.max(1, Math.floor(w / 4.2));
  for (let i = 0; i < nw; i++) {
    const u = (i + .5) / nw * w - w / 2;
    for (const sz of [-1, 1]) {
      B(s, VIC.win, 2, 1.5, .16, u, 1.9, sz * d / 2); B(s, VIC.glass, 1.6, 1.1, .2, u, 2.1, sz * d / 2);
      B(s, VIC.win, .12, 1.1, .24, u, 2.1, sz * d / 2);
    }
  }
  const rc = VIC.roof[k % 3], gable = k % 4 === 1;
  if (gable) { G(s, rc, d + 1.8, 2.6, w + 1.4, 0, h + .55, 0, PI / 2); B(s, rc, w + 1.6, .25, .5, 0, h + 3.05, 0); }
  else { hipRoof(s, rc, w + 1.8, d + 1.8, 2.7, h + .55); B(s, rc, Math.max(.6, w - d) + .4, .3, .5, 0, h + 3.1, 0); }
  // 玄關：正面中央凸出的小切妻
  const px = (k % 2 ? 1 : -1) * w * .22;
  B(s, VIC.wall, 2.8, 2.6, 2, px, .55, d / 2 + 1); B(s, VIC.wood, 1.4, 2, .1, px, .55, d / 2 + 2.02);
  G(s, rc, 3.6, 1.4, 2.6, px, 3.15, d / 2 + 1.1);
  return h + 3.4;
}
// 老樹：大樹冠（插畫風的圓潤樹形），k 決定色調
const VTREE = ['#3f9d5a', '#4caf63', '#36905a', '#5bb86a', '#2f8550'];
function vtree(g, x, z, s, k) {
  C(g, '#86603f', .45 * s, 3.6 * s, x, 0, z, 6);
  const c = VTREE[k % 5];
  add(g, ICO, c, x, 5.8 * s, z, 2.7 * s, 2.4 * s, 2.7 * s, k);
  add(g, ICO, VTREE[(k + 2) % 5], x + 1.3 * s, 5 * s, z + .7 * s, 1.7 * s, 1.6 * s, 1.7 * s, k * 2);
  add(g, ICO, VTREE[(k + 3) % 5], x - 1.2 * s, 5.2 * s, z - .7 * s, 1.8 * s, 1.7 * s, 1.8 * s, k * 3);
}
// 名木：依插畫標出的樹種，花色、果實各不相同
function namedTree(g, kind, x, z, s = 1, label = true) {
  const dots = (c, n, r, y0, rr = .45) => { for (let i = 0; i < n; i++) { const t = i * 2.39996, q = Math.sqrt((i + .5) / n); S(g, c, rr * s, x + Math.cos(t) * q * r * s, y0 * s + Math.sin(i * 1.7) * 1.2 * s, z + Math.sin(t) * q * r * s); } };
  if (kind === '南洋杉') {
    C(g, '#7a5a3c', .4 * s, 14 * s, x, 0, z, 6);
    for (let i = 0; i < 6; i++) K(g, '#2f7d4f', (3.6 - i * .5) * s, 2.4 * s, x, (3 + i * 1.9) * s, z, 7, i);
  } else if (kind === '榕樹' || kind === '樟樹') {
    C(g, '#7a5a3c', 1.1 * s, 4 * s, x, 0, z, 8);
    for (const [dx, dz] of [[2.5, 0], [-2.2, 1.2], [0, -2.4]]) beam(g, '#7a5a3c', [x, 3.6 * s, z], [x + dx * s, 5.4 * s, z + dz * s], .7 * s);
    const c = kind === '榕樹' ? '#2f8a4c' : '#4aa35a';
    add(g, ICO, c, x, 7.4 * s, z, 6.4 * s, 3.6 * s, 6.4 * s);
    add(g, ICO, '#3c9a55', x + 3 * s, 6.6 * s, z + 2 * s, 3.8 * s, 2.6 * s, 3.8 * s, 1);
    add(g, ICO, '#57b265', x - 3 * s, 6.8 * s, z - 1.6 * s, 3.6 * s, 2.6 * s, 3.6 * s, 2);
    if (kind === '榕樹') for (let i = 0; i < 7; i++) C(g, '#8a6a48', .12 * s, 4.6 * s, x + Math.cos(i) * 3.6 * s, 0, z + Math.sin(i) * 3.6 * s, 4); // 氣根
  } else {
    const crown = { 鳳凰木: '#4fa857', 黃花風鈴木: '#f2c230', 雞蛋花: '#5c9e55', 芒果: '#4c9a4a', 荔枝: '#3f8d4a', 蓮霧: '#4a9c52', 桃花心木: '#3d8d52', 相思樹: '#6aa84f', 白玉蘭: '#5aae5c' }[kind] || '#4caf63';
    const tall = kind === '桃花心木' ? 1.35 : 1;
    C(g, '#86603f', .5 * s, 3.4 * s * tall, x, 0, z, 6);
    add(g, ICO, crown, x, 6 * s * tall, z, (kind === '鳳凰木' ? 4.6 : 3.4) * s, (kind === '鳳凰木' ? 2.2 : 3) * s, (kind === '鳳凰木' ? 4.6 : 3.4) * s);
    const flower = { 鳳凰木: ['#e8452c', 26, 4], 黃花風鈴木: ['#ffd84a', 14, 3], 雞蛋花: ['#ff8fb8', 16, 3], 芒果: ['#f3c64b', 10, 3], 荔枝: ['#e0352b', 18, 3.2], 蓮霧: ['#f28aa8', 16, 3], 白玉蘭: ['#ffffff', 10, 3] }[kind];
    if (flower) dots(flower[0], flower[1], flower[2], 6.6 * tall, kind === '鳳凰木' ? .55 : .42);
  }
  if (label) sign(g, kind, 3.4 + kind.length * .55, 1.3, x, 1.6, z + 2.6 * s, '#ffffff', '#3d3a36');
}
function groundPoly(g, pts, c, y) {
  const sh = new THREE.Shape();
  pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
  const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-PI / 2);
  const m = new THREE.Mesh(geo, M(c)); m.position.y = y; m.receiveShadow = true; g.add(m); return m;
}
// 將軍之屋暨服務中心：藍色屋瓦、白牆、紅門的牌樓式入口，前有草坪、榕樹、防空洞與白玉蘭
function generalHouse(g, x, z) {
  const s = sub(g, x, 0, z, 0);
  groundPoly(s, [[-14, -10], [14, -10], [14, 16], [-14, 16]], '#8cc56b', .24);
  B(s, VIC.base, 17, .6, 10.6); B(s, '#f7f6f1', 16, 3.4, 9.6, 0, .6, 0); B(s, '#d9d3c4', 16.1, .9, 9.7, 0, .6, 0);
  for (let i = -3; i <= 3; i++) if (i) { B(s, '#8fb3d6', 1.6, 1.4, .2, i * 2.1, 1.8, 4.8); B(s, '#ffffff', 1.8, .15, .25, i * 2.1, 3.25, 4.8); }
  hipRoof(s, '#2f4f86', 18.4, 11.6, 3, 4); B(s, '#27406d', 6, .3, .5, 0, 7, 0);
  // 正面的白色山牆門樓（將軍之屋招牌）與紅色大門
  B(s, '#ffffff', 8, 5.4, 1.4, 0, .6, 5.6); G(s, '#ffffff', 8.6, 2, 1.5, 0, 6, 5.6); B(s, '#2c6fa3', 8.8, .5, 1.7, 0, 5.8, 5.6);
  B(s, '#c8432f', 4.4, 3.4, .3, 0, .6, 6.35); B(s, '#8a2b1f', .15, 3.4, .35, 0, .6, 6.4);
  sign(s, '將軍之屋', 5.2, 1.3, 0, 5, 6.45, '#ffffff', '#2c5c8a');
  // 防空洞（半圓拱）與石磨、榕樹、白玉蘭
  add(s, ARCH, '#6f6f6b', 13, .2, -8, 2.4, 2.4, 6, PI / 2); B(s, '#3a3a38', .2, 1.8, 1.6, 9.9, .2, -8);
  C(s, '#77736c', 2.6, .5, 4, .2, -12, 24);
  namedTree(s, '榕樹', 8, -14, 1);
  namedTree(s, '白玉蘭', -10, 9, .8);
  // 廁所小屋
  B(s, '#f1ece2', 4, 3, 3, -12, .2, -6); G(s, '#3d5a40', 3.6, 1.2, 4.6, -12, 3.2, -6, PI / 2);
  for (const [px, c] of [[-13, '#3f86d9'], [-11, '#e2483d']]) B(s, c, .9, .9, .1, px, 2.1, -4.45);
}
// 遺構公園：只剩牆身的眷舍遺構（田字窗、門洞、軍徽編號牌）
function ruin(g, x, z, a, w, d, k) {
  const s = sub(g, x, 0, z, -a);
  B(s, '#b5b0a6', w + .6, .4, d + .6);
  const wall = (len, ux, uz, rot, hs) => {
    const n = Math.max(2, Math.round(len / 2.6));
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n * len - len / 2, hh = hs[i % hs.length];
      const px = ux + Math.cos(rot) * t, pz = uz - Math.sin(rot) * t;
      if (hh > 0) B(s, (i + k) % 3 ? '#e9e4d8' : '#d6cdbb', len / n + .02, hh, .35, px, .4, pz, rot);
    }
  };
  wall(w, 0, -d / 2, 0, [3.4, 3.6, 2.9, 3.6, 3.2, 2.2]);
  wall(w, 0, d / 2, 0, [3.2, 0, 3.5, 2.6, 0, 3.4]);
  wall(d, -w / 2, 0, PI / 2, [3.6, 4.6, 3.6]);
  wall(d, w / 2, 0, PI / 2, [3.3, 2.1, 3.4]);
  G(s, '#e9e4d8', d, 1.6, .35, -w / 2, 3.9, 0, 0); // 殘留山牆
  for (const u of [-w / 4, w / 4]) { // 田字窗
    B(s, '#5a4634', 1.8, 1.8, .45, u, 1.6, -d / 2); B(s, '#2c2a28', 1.4, 1.4, .5, u, 1.8, -d / 2);
    B(s, '#5a4634', .14, 1.4, .55, u, 1.8, -d / 2); B(s, '#5a4634', 1.4, .14, .55, u, 2.5, -d / 2);
  }
  B(s, '#9c7b56', .9, 2.6, .5, -w / 2 + 1.2, .4, d / 2 - .2); B(s, '#9c7b56', .9, 2.6, .5, w / 2 - 1.4, .4, d / 2 - .2); // 殘存木柱
}
// 第八聯隊隊長官舍：白色與藍色條紋雨淋板、灰色寄棟屋頂、正面老虎窗
function captainHouse(g, x, z, a) {
  const s = sub(g, x, 0, z, -a), w = 15, d = 11;
  B(s, '#c4553f', w + .6, .7, d + .6);
  B(s, '#f6f6f2', w, 3.6, d, 0, .7, 0);
  for (let y = 1; y < 4.2; y += .55) B(s, '#3f6fb3', w + .08, .16, d + .08, 0, .7 + y * .85, 0);
  for (const u of [-5, -2.2, 2.2, 5]) for (const sz of [-1, 1]) { B(s, '#ffffff', 1.8, 2, .2, u, 1.4, sz * d / 2); B(s, '#2f4c7a', 1.4, 1.6, .25, u, 1.6, sz * d / 2); }
  hipRoof(s, '#c9d1d6', w + 2, d + 2, 3.6, 4.3); B(s, '#2a2f36', 5, .3, .5, 0, 7.9, 0);
  B(s, '#f6f6f2', 3.6, 1.8, 1, 0, 5.2, d / 2 + .4); G(s, '#c9d1d6', 4.4, 1.4, 1.6, 0, 7, d / 2 + .3); B(s, '#2f4c7a', 2.4, 1, .2, 0, 5.6, d / 2 + .95);
  B(s, '#2a2f36', 1.8, 2.8, .2, -1.2, .7, d / 2 + .02);
}
// 孫立人將軍行館（依街景與現場照片）：東側臨中山路是兩層樓白色洋館，正面山牆配白色封簷板與通氣窗，
// 入口有小瓦頂門廊；西側接一層樓日式翼屋（灰黑寄棟瓦頂、整排白框玻璃窗、黃褐色腰牆、遮陽棚）；
// 北面二樓木欄陽台，南面白色花架與白欄陽台。原點在建物中央，+x 朝東北東（中山路）、+z 朝南南東（成功路）。
const SUN = { wall: '#f6f3ea', skirt: '#cdb06e', roof: '#62666d', ridge: '#4b4f55', frame: '#fbfaf6', glass: '#8fa3ad', pipe: '#3b3d40', trim: '#ffffff' };
function sunWin(s, u, y, v, w, h, side) { // side: 1 = 窗面朝 +z、-1 朝 -z、2 朝 +x
  const rot = side === 2 ? PI / 2 : 0, ox = side === 2 ? u : u, oz = v;
  add(s, BOX, SUN.frame, ox, y, oz, w + .3, h + .3, .18, rot); add(s, BOX, SUN.glass, ox, y + .15, oz, w - .1, h - .1, .22, rot);
  const n = Math.max(2, Math.round(w / .7));
  for (let i = 1; i < n; i++) { const t = -w / 2 + i * w / n; add(s, BOX, SUN.frame, side === 2 ? ox : ox + t, y + .15, side === 2 ? oz + t : oz, .08, h - .1, .26, rot); }
  add(s, BOX, SUN.frame, ox, y + .15 + (h - .1) * .62, oz, w - .1, .08, .26, rot);
}
function sunHouse(g, x, z, a) {
  const s = sub(g, x, 0, z, -a);
  // 庭院草地、碎石步道
  groundPoly(s, [[-14, -11], [14, -11], [14, 11], [-14, 11]], '#86bf66', .24);
  groundPoly(s, [[11, -1.6], [22, -1.6], [22, 1.6], [11, 1.6]], '#d8d3c8', .26);
  groundPoly(s, [[-12, 4.6], [12, 4.6], [12, 6.2], [-12, 6.2]], '#cfc9bd', .26);
  // 一樓日式翼屋（x -10～3）
  const wx0 = -10, wx1 = 3.2, ww = wx1 - wx0, wc = (wx0 + wx1) / 2, wd = 7, wh = 3.3;
  B(s, '#bdb6a8', ww + .6, .55, wd + .6, wc, 0, 0);
  B(s, SUN.wall, ww, wh, wd, wc, .55, 0); B(s, SUN.skirt, ww + .08, .85, wd + .08, wc, .55, 0);
  for (const v of [-1, 1]) {
    for (const u of [-8.2, -5.6, -3, -.4]) sunWin(s, u, 1.55, v * wd / 2, 2.2, 1.8, v);
    B(s, SUN.pipe, .14, wh, .14, wx0 + .3, .55, v * (wd / 2 + .05)); B(s, SUN.pipe, .14, wh, .14, 2.4, .55, v * (wd / 2 + .05));
  }
  B(s, '#efe6c6', 9.5, .12, 1.4, -4.3, 3.35, -wd / 2 - .7); // 北側遮陽棚
  B(s, '#9a5a3e', 7, .35, 1.6, -4, .3, wd / 2 + .8); // 南側紅磚緣台
  sunWin(s, wx0, 1.55, 0, 3, 1.8, 2);
  hipRoof(s, SUN.roof, ww + 1.6, wd + 1.6, 2.1, wh + .55, wc, 0); B(s, SUN.ridge, ww - wd + .4, .32, .5, wc, wh + 2.55, 0);
  for (const u of [wx0 + 4, wx1 - 4.2]) B(s, SUN.ridge, .5, .55, .55, u, wh + 2.6, 0); // 鬼瓦
  // 兩層洋館（x 3～11），山牆朝東
  const hx0 = 3, hx1 = 11, hw = hx1 - hx0, hc = (hx0 + hx1) / 2, hd = 9, hh = 6.3;
  B(s, '#bdb6a8', hw + .6, .55, hd + .6, hc, 0, 0);
  B(s, SUN.wall, hw, hh, hd, hc, .55, 0); B(s, SUN.skirt, hw + .08, .85, hd + .08, hc, .55, 0);
  B(s, '#e9e5da', hw + .5, .18, hd + .5, hc, 3.6, 0); // 一二樓間的腰簷
  G(s, SUN.wall, hd, 2.6, hw, hc, hh + .55, 0, PI / 2); // 山牆實體
  G(s, SUN.roof, hd + 1.6, 2.9, hw + 1.4, hc, hh + .4, 0, PI / 2);
  B(s, SUN.ridge, hw + 1.5, .3, .45, hc, hh + 3.2, 0);
  for (const ex of [hx1 + .76, hx0 - .76]) G(s, SUN.trim, hd + 1.1, 2.6, .12, ex, hh + .58, 0, PI / 2); // 白色山牆面（蓋住屋頂端面，周圍留一圈灰瓦邊）
  for (const v of [-1, 1]) beam(s, '#e9e7e0', [hx1 + .84, hh + .35, v * (hd / 2 + .8)], [hx1 + .84, hh + 3.35, 0], .32); // 白色封簷板
  B(s, '#e6e2d8', .3, .7, .9, hx1 + .85, hh + 1.3, 0); B(s, '#8f979c', .32, .5, .6, hx1 + .88, hh + 1.4, 0); // 山牆通氣窗
  // 東立面：二樓三連窗與花台、一樓窗、入口門廊
  sunWin(s, hx1, 4.7, -1.2, 3.2, 1.5, 2); B(s, SUN.trim, .5, .3, 3.6, hx1 + .2, 3.85, -1.2);
  for (let i = 0; i < 6; i++) B(s, SUN.trim, .5, .3, .3, hx1 + .2, 3.6, -2.75 + i * .62);
  sunWin(s, hx1, 4.8, 2.6, 1.2, 1.4, 2);
  sunWin(s, hx1, 1.8, -2.7, 2.2, 1.5, 2); sunWin(s, hx1, 1.8, 3.2, 1.2, 1.5, 2);
  B(s, '#a8714a', 1.8, 2.8, .9, hx1 + .9, .55, -.7); B(s, '#a8714a', 1.8, 2.8, .9, hx1 + .9, .55, 2.1); // 磚砌門柱
  B(s, '#efe9dc', .2, 2.5, 1.7, hx1 + .05, .55, .7); add(s, BOX, SUN.glass, hx1 + .15, 1.9, .7, .2, 2, 1.3);
  for (let i = 0; i < 3; i++) B(s, '#c9c3b6', 1 - i * .25, .2, 2.6, hx1 + 2.3 - i * .25, .2 * i, .7);
  hipRoof(s, SUN.roof, 2.6, 4.6, 1, 3.35, hx1 + 1, .7);
  // 南、北側立面窗
  for (const v of [-1, 1]) {
    for (const u of [4.6, 9.4]) { sunWin(s, u, 1.8, v * hd / 2, 1.8, 1.6, v); }
    sunWin(s, 9.3, 4.7, v * hd / 2, 2.2, 1.4, v);
    B(s, SUN.pipe, .14, hh, .14, hx1 - .3, .55, v * (hd / 2 + .05));
  }
  // 二樓陽台：北側木欄、南側白欄（坐在翼屋與洋館交界）
  for (const [v, rail] of [[-1, '#7a4f33'], [1, SUN.trim]]) {
    const vz = v * (hd / 2 + .9);
    B(s, '#dcd6c8', 4.4, .3, 1.8, 5.4, 3.75, vz - v * .1);
    sunWin(s, 5.4, 4.7, v * hd / 2, 1.4, 1.9, v);
    B(s, rail, 4.4, .14, .14, 5.4, 4.95, vz + v * .7);
    for (let u = 3.3; u <= 7.5; u += .7) B(s, rail, .12, .95, .12, u, 4.05, vz + v * .7);
    B(s, rail, 4.4, .1, .1, 5.4, 4.45, vz + v * .7);
  }
  // 南側白色花架（黃褐色方柱）
  for (const u of [-1, 3.6, 8.2]) B(s, '#c9a463', .45, 3.2, .45, u, .2, hd / 2 + 2.6);
  B(s, SUN.trim, 10, .22, .22, 3.6, 3.3, hd / 2 + 2.6);
  for (let u = -1.2; u <= 8.4; u += .8) B(s, SUN.trim, .14, .18, 3, u, 3.45, hd / 2 + 1.2);
  // 灌木（變葉木紅黃葉）、樹籬、路燈、黑色石碑
  for (let i = 0; i < 14; i++) { const u = -9 + i * 1.5, v = i % 2 ? 6.2 : 6.6; S(s, ['#c8372d', '#e0a427', '#8c2a2a'][i % 3], .55, u, .55, v, .9); }
  for (const u of [-8, -2, 6]) S(s, '#3f8d4a', 1, u, .8, -wd / 2 - 1.6, .8);
  for (const v of [-1, 1]) B(s, '#3e8a48', 10, 1, 1, 22, 0, v * 4.2, PI / 2);
  C(s, '#f0efea', .12, 4, 16, 0, 2.8, 6); for (const dv of [-.45, .45]) S(s, '#ffffff', .35, 16, 4.1, 2.8 + dv);
  B(s, '#2d2d2e', 3.6, 1.2, .5, 24, 0, -2.6);
  sign(s, '孫立人將軍行館', 3.3, .75, 24, .55, -2.32, '#2d2d2e', '#f2efe6');
  namedTree(s, '榕樹', 19, -9, .95, false); namedTree(s, '榕樹', 18.5, 9.5, .9, false);
  namedTree(s, '樟樹', -13, -10, .85, false);
}
// 方格圍牆：白色水泥柱與方格花磚
function latticeWall(g, a, b) {
  const [x1, z1] = a, [x2, z2] = b, L = Math.hypot(x2 - x1, z2 - z1), r = Math.atan2(z2 - z1, x2 - x1);
  const s = sub(g, x1, 0, z1, -r);
  for (let u = 0; u <= L; u += 3.2) {
    B(s, '#eeeae2', .6, 2.2, .6, u, 0, 0);
    if (u + 3.2 <= L) {
      B(s, '#e6e1d6', 2.6, .5, .4, u + 1.6, 0, 0); B(s, '#d9d3c6', 2.6, 1.3, .3, u + 1.6, .5, 0);
      for (const gu of [-.65, 0, .65]) B(s, '#8f8a80', .1, 1.3, .34, u + 1.6 + gu, .5, 0);
      B(s, '#8f8a80', 2.6, .1, .34, u + 1.6, 1.15, 0); B(s, '#eeeae2', 2.7, .25, .5, u + 1.6, 1.8, 0);
    }
  }
}
// 遺構公園的裝置藝術
function clockArt(g, x, z) { // 《向左走向右走》：大時鐘與齒輪
  const s = sub(g, x, 0, z, 0);
  add(s, CYL(24), '#f4efe2', 0, 3.6, 0, 2.6, .4, 2.6, 0, PI / 2); add(s, CYL(24), '#6b4a30', 0, 3.6, -.12, 2.9, .3, 2.9, 0, PI / 2);
  B(s, '#2c2a28', .16, 1.9, .1, 0, 3.6, .25); B(s, '#2c2a28', 1.4, .16, .1, .6, 3.6, .25);
  for (const [gx, gy, r] of [[-3, 2.2, 1.6], [2.8, 5.2, 1.3], [3.2, 1.6, 1]]) {
    add(s, CYL(12), '#6d6a66', gx, gy, -.1, r, .4, r, 0, PI / 2);
    for (let i = 0; i < 8; i++) B(s, '#6d6a66', .4, .4, .4, gx + Math.cos(i * PI / 4) * r * 1.1, gy - .2 + Math.sin(i * PI / 4) * r * 1.1, -.1);
  }
  B(s, '#8a6a4a', .4, 1.2, .4, 0, 0, 0);
}
function planeArt(g, x, z) { // 《造飛機》：木框紙門裡的飛機零件
  const s = sub(g, x, 0, z, 0);
  B(s, '#6e4d36', 6.4, .3, .4, 0, .3, 0); B(s, '#6e4d36', 6.4, .3, .4, 0, 4.2, 0);
  for (const u of [-3.1, 0, 3.1]) B(s, '#6e4d36', .3, 4.2, .4, u, .3, 0);
  B(s, '#f3ecdc', 6, 3.6, .1, 0, .6, 0);
  for (const [u, k] of [[-1.5, 1], [1.5, -1]]) { const m = add(s, SPH, '#8a4f2c', u, 2.8, .3, 1.2, .45, .3); m.rotation.z = k * .4; }
  for (let u = -2.6; u <= 2.6; u += 1.3) B(s, '#3a2c22', .12, .9, .2, u, 1, .2);
}
function victory(g, lm) {
  const V = lm.area || { dorms: [], trees: [] }, A = lm.areas || {};
  // 園區地面：灰白的砂石鋪面，依分區（官方導覽圖的顏色）略帶色調並描邊；道路仍由地圖畫在上面
  const ZC = lm.zones || {};
  for (const [k, poly] of Object.entries(A)) {
    const zc = new THREE.Color(ZC[k] || '#d8d2c4');
    groundPoly(g, poly, '#' + new THREE.Color('#d8d2c4').lerp(zc, .16).getHexString(), .2);
    if (ZC[k]) poly.forEach(([x1, z1], i) => { // 邊框比路面低，被道路蓋到的部分自然隱藏
      const [x2, z2] = poly[(i + 1) % poly.length], L = Math.hypot(x2 - x1, z2 - z1);
      B(g, ZC[k], L + 1.4, .08, 1.4, (x1 + x2) / 2, .22, (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1));
    });
  }
  // 主招牌：將軍之屋暨服務中心（先放，app 會用第一個招牌當景點大門）
  sign(g, '勝利星村 V.I.P ZONE', 13, 2.4, 2, 5.6, -14, '#fff6df', '#5b3a24');
  B(g, '#6e4d36', .7, 6.8, .7, -5, 0, -14.4); B(g, '#6e4d36', .7, 6.8, .7, 9, 0, -14.4); B(g, '#4e3523', 16, .9, 1, 2, 6.8, -14.4);
  generalHouse(g, -9, -37);
  let cat = null;
  V.dorms.forEach(([x, z, w, d, a, area], i) => {
    if (area === 'ruins' && x < -95) ruin(g, x, z, a, w, d, i);
    else { const top = vdorm(g, x, z, a, w, d, i); if (!cat && area === 'shengli_e') cat = new THREE.Vector3(x, top + .2, z); }
  });
  const SUNP = [0, 394.5, .37]; // 孫立人將軍行館的中心與朝向（世界角度）
  const inSun = (x, z) => { const dx = x - SUNP[0], dz = z - SUNP[1], c = Math.cos(SUNP[2]), sn = Math.sin(SUNP[2]);
    return Math.abs(dx * c - dz * sn) < 26 && Math.abs(dx * sn + dz * c) < 12; };
  V.trees.forEach(([x, z, s], i) => { if (!inSun(x, z)) vtree(g, x, z, s, i); });
  // 插畫上標出的名木（勝利區）
  for (const [k, x, z, s] of [['相思樹', -150, -92, 1.1], ['南洋杉', -134, -90, 1], ['鳳凰木', -140, 30, 1.2], ['黃花風鈴木', -95, 12, 1.1],
    ['蓮霧', -78, 46, .95], ['荔枝', -30, 22, 1], ['桃花心木', -112, 70, 1.1], ['芒果', 46, -88, 1], ['雞蛋花', 104, -36, .95]]) namedTree(g, k, x, z, s);
  // 遺構公園：停車場、裝置藝術與招牌
  groundPoly(g, [[-204, -186], [-150, -188], [-150, -112], [-204, -110]], '#a7a8a6', .26);
  for (let x = -200; x < -152; x += 3.2) B(g, '#ffffff', .2, .05, 6, x, .27, -176), B(g, '#ffffff', .2, .05, 6, x, .27, -122);
  clockArt(g, -118, -132); planeArt(g, -132, -125);
  sign(g, '遺構公園', 5.6, 1.4, -104, 3.4, -116, '#fff6df', '#5b3a24');
  B(g, '#6e4d36', .4, 3, .4, -106.4, 0, -116.3); B(g, '#6e4d36', .4, 3, .4, -101.6, 0, -116.3);
  // 成功區：首批日軍官舍群的方格圍牆、第八聯隊隊長官舍、孫立人將軍行館
  latticeWall(g, [44, 420], [72, 486]); latticeWall(g, [72, 486], [-5, 521]);
  sign(g, '勝利星村成功區', 8, 1.5, 30, 2.6, 430, '#fff6df', '#5b3a24', -.43);
  captainHouse(g, 81, 421, PI / 2 + .35);
  sunHouse(g, SUNP[0], SUNP[1], -SUNP[2]);
  // 散步的人與小黑狗
  for (const [x, z, c] of [[-60, -14, '#9ad04a'], [-20, -16, '#ff7a59'], [30, 0, '#4aa8e8'], [-110, -112, '#ffcf4a'], [20, 455, '#ff9fb2'], [5, 6, '#3fae6a']]) person(g, x, z, c);
  S(g, '#1d1d1f', .5, -57.6, .5, -13.4, .8); S(g, '#1d1d1f', .35, -57, .85, -13.4);
  g.userData.catSpotLocal = cat || new THREE.Vector3(60, 7, -60);
  g.userData.focus = new THREE.Vector3(-20, 0, -40); // 鏡頭聚焦在將軍之屋一帶
  bake(g);
}

// ---------------- 招牌地標 2：屏菸 1936 ----------------
function tobacco(g) {
  // 依衛星圖：西側三排長形廠房（中排為灰色金屬雙坡頂）、北側圓形花園廣場、東側屏菸1936本館與鋸齒屋頂廠房
  const brick = '#b95c42', cream = '#efe7da';
  const flat = (x1, z1, x2, z2, h, wall, roof) => {
    const w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    B(g, wall, w, h, d, cx, 0, cz); B(g, roof, w + .6, .7, d + .6, cx, h, cz);
    for (let x = x1 + 3; x < x2 - 2; x += 5) for (const zz of [z1 - .05, z2 + .05]) B(g, '#5d6f80', 2.2, 1.8, .2, x, h * .45, zz);
  };
  flat(-81, -50, -20, -11, 8, cream, '#b9b6ae');                 // 文化資產保護所
  // 中排雙坡金屬屋頂廠房
  B(g, brick, 64, 7, 32, -55, 0, 7.5); G(g, '#c3c6c9', 33.6, 4, 65, -55, 7, 7.5, PI / 2);
  B(g, brick, 40, 7, 32, 5, 0, 7.5); G(g, '#7d838b', 33.6, 4, 41, 5, 7, 7.5, PI / 2);
  B(g, cream, 104.4, .6, 32.4, -35, 4.6, 7.5);
  flat(-83, 25, 23, 52, 7, brick, '#9a9488');                    // 南排平頂廠房（天窗）
  for (let x = -76; x < 20; x += 12) B(g, '#bcd9ec', 5, .5, 4, x, 7.7, 38);
  flat(-38, 55, 18, 78, 6, brick, '#a39d92');
  // 北側圓形花園廣場
  B(g, '#ddd6c8', 46, .15, 48, 9, 0, -36); C(g, '#93c26a', 8, .3, 12, 0, -38, 20); C(g, '#ffffff', 2, .4, 12, .3, -38, 16);
  for (const [x, z] of [[0, -20], [18, -22], [-6, -46], [26, -50], [4, -56]]) tree(g, x, z, 1.3, 0);
  // 東側：屏菸1936 本館與鋸齒屋頂廠房
  flat(34, -45, 100, 2, 10, cream, '#c9c3b6');
  B(g, '#8e9aa6', 6, 3, 8, 50, 10.7, -30); B(g, '#8e9aa6', 8, 3, 6, 80, 10.7, -12);
  B(g, brick, 66, 7, 37, 67, 0, 20);
  for (let z = 4; z < 38; z += 6) { const r = sub(g, 67, 7, z); add(r, BOXC, '#4d5560', 0, 1.3, 0, 66, .4, 6.4, 0, -.38, 0); add(r, BOX, SHARED.glass, 0, 0, 2.6, 64, 2.2, .3); }
  // 圓形廣場與紅磚煙囪
  C(g, '#cbbfa9', 10, .25, 38, 0, 58, 24); C(g, '#93c26a', 6, .35, 38, 0, 58, 20);
  C(g, '#a8503a', 2.2, 34, 38, 0, 58, 16); C(g, '#f1ebe0', 2.35, .9, 38, 24, 58, 16); C(g, '#f1ebe0', 2.35, .9, 38, 30, 58, 16);
  C(g, '#4b3a33', 2.4, 1.2, 38, 34, 58, 16);
  sign(g, '屏菸1936', 14, 3, 67, 6, -45.6, '#fff6df', '#5b3a24', PI);
}

// ---------------- 招牌地標 3：縣民公園 ----------------
function countyparkRuins(g) {
  // 公園西南側：紙漿廠遺構、地景劇場與地標塔（衛星圖西南側綠地）
  const H = 36;
  C(g, '#e9e4da', 5, 1.4, 0, 0, 0, 10);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * PI * 2 + PI / 4;
    beam(g, '#ffffff', [Math.cos(a) * 4.5, 1, Math.sin(a) * 4.5], [Math.cos(a) * 1.3, H, Math.sin(a) * 1.3], .7);
  }
  for (const [y, r] of [[12, 3.6], [24, 2.6]]) C(g, '#ffffff', r, .6, 0, y, 0, 12);
  C(g, '#f2a65a', 3.2, 3, 0, H, 0, 10); K(g, '#e8735a', 4, 3, 0, H + 3, 0, 10); C(g, '#ffd46b', .3, 2, 0, H + 6, 0, 6);
  // 紙漿廠遺構
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const x = -48 + i * 8, z = -12 + j * 8;
    B(g, '#cbc4b7', 6.4, .8, 6.4, x, 0, z);
    if ((i + j) % 2) B(g, '#87c46a', 6, .25, 6, x, .8, z);
    for (const [dx, dz] of [[-3, -3], [3, 3], [3, -3]]) if ((i * 3 + j + dx) % 4) B(g, '#bdb5a6', 1, 2 + ((i + j) % 3) * 1.5, 1, x + dx, .8, z + dz);
  }
  // 地景劇場
  for (let k = 0; k < 5; k++) {
    const m = add(g, new THREE.CylinderGeometry(16 - k * 2.6, 16 - k * 2.6, .7, 24, 1, false, 0, PI), k % 2 ? '#a9d98a' : '#ddd5c6', 18, k * .7 + .35, 26, 1, 1, 1);
    m.rotation.y = PI / 2;
  }

}
function countypark(g) {
  // 依衛星圖：縣民公園內的屏東紙廠舊倉庫群——北側舊廠房（約 98×66 m，屋頂三列，中列西半為紅色）、
  // 南側淺灰多連棟大倉庫（森呼C 親子冒險倉，約 90×77 m），東側廣場與森林花園
  const n = sub(g, -15.5, 0, -16.5, -.33);
  B(n, '#a39a8c', 98, 7, 66);
  for (const [z, c1, c2] of [[-22, '#4f5359', '#4f5359'], [0, '#8e4038', '#62666c'], [22, '#55595f', '#55595f']]) {
    G(n, c1, 22.4, 4, 49.6, -24.5, 7, z, PI / 2); G(n, c2, 22.4, 4, 49.6, 24.5, 7, z, PI / 2);
    for (let x = -45; x <= 45; x += 6) B(n, '#dfe4e8', 1.6, .3, 1, x, 8.6, z + 6);
  }
  for (let x = -44; x <= 44; x += 8) B(n, '#5d6f80', 3, 2, .2, x, 2.4, 33.05);
  const sth = sub(g, -28, 0, 75, -.25);
  B(sth, '#e4e2dc', 90, 8, 77);
  for (let i = 0; i < 7; i++) G(sth, '#c9ccd0', 12.9, 3.4, 78, -38.6 + i * 12.86, 8, 0);
  add(sth, BOX, SHARED.glass, 0, 1, -38.6, 30, 5, .4);
  sign(sth, '森呼C 親子冒險倉', 14, 2.2, 0, 6.6, -38.9, '#ffffff', '#3f8f6b', PI);
  // 東側廣場與森林花園
  B(g, '#d8d2c4', 40, .15, 90, 52, 0, 20);
  for (let i = 0; i < 14; i++) tree(g, 80 + (i % 4) * 9, -30 + Math.floor(i / 4) * 18, 1.2 + (i % 3) * .2, i % 3 === 0 ? 2 : 0);
  flowers(g, 70, 40, 30, 16, 40);
  countyparkRuins(sub(g, -112, 0, 0));
  for (const [x, z] of [[40, -50], [-60, 30], [20, 40], [-70, -50]]) tree(g, x, z, 1.4, 0);
}

// ---------------- 招牌地標 4：森林圖書館 ----------------
// 平面多邊形（[x, z] 點列）擠出成厚 t 的板，底面在 y=0
function plate(g, c, pts, t) {
  const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }).rotateX(PI / 2).translate(0, t, 0);
  return add(g, geo, c, 0, 0, 0, 1, 1, 1);
}
function library(g) {
  // 依實景照片與設計圖：白色方塊主館（四角塔頂淺綠玻璃、立面水平遮陽百葉、一樓退縮玻璃柱廊與白色大雨庇），
  // 西側一道黑色楔形長翼：後段綠屋頂貼地，前段抬升成尖角懸挑，底面橘紅三角板、V 形鋼柱、下方玻璃大廳；正面大草坪與斜向步道
  const s = sub(g, -5.6, 0, -2.6, -.29);
  const W = '#f6f6f3', CAP = '#a9d9cd', LV = '#b8c0c5', DK = '#3b3f46';
  // ---- 主館（本地 +z 為正面）----
  B(s, '#e6e5df', 46, .6, 42, 0, 0, -1);
  add(s, BOX, SHARED.glass, 0, .6, -1, 38, 5.4, 33);
  for (let x = -20; x <= 20; x += 4) C(s, '#ffffff', .22, 5.4, x, .6, 19.6, 8);
  for (let z = -17; z <= 17; z += 4.25) for (const x of [-22.6, 22.6]) C(s, '#ffffff', .22, 5.4, x, .6, z, 8);
  B(s, '#ffffff', 47, .7, 43, 0, 6, -1); B(s, '#e3e4e2', 47.2, .18, 43.2, 0, 5.95, -1); // 白色雨庇
  B(s, W, 40, 15, 33, 0, 6.7, -1.5);
  B(s, '#ffffff', 41, .7, 34, 0, 21.4, -1.5);
  for (const x of [-18, 18]) for (const z of [-15, 12]) { // 四角塔＋淺綠玻璃塔頂
    B(s, W, 8, 23.4, 8, x, .6, z); B(s, CAP, 8.3, 3.4, 8.3, x, 24, z); B(s, '#d7efe8', 8.5, .3, 8.5, x, 27.4, z);
    for (let y = 25; y < 27.4; y += .8) B(s, '#c6e7de', 8.36, .06, 8.36, x, y, z);
  }
  // 立面：一排深色窗帶＋三排水平百葉（正面、背面、兩側）
  const face = (len, place) => {
    place(len, 1.4, 7.4, '#76858f');
    for (const y of [9.6, 13.2, 16.8]) { place(len, 2.4, y, LV); for (let k = -len / 2 + .6; k < len / 2; k += 1.2) place(.12, 2.4, y, '#ffffff', k); }
    place(len, .5, 19.6, '#dfe2e3');
  };
  for (const z of [15.05, -18.05]) face(28, (w, h, y, c, k = 0) => B(s, c, w, h, .15, k, y, z));
  for (const x of [20.05, -20.05]) face(19, (w, h, y, c, k = 0) => B(s, c, .15, h, w, x, y, -1.5 + k));
  B(s, '#ecece8', 18, 2.6, 12, 0, 22.1, -3); B(s, '#cfd4d6', 24, 1.2, .1, 0, 22.1, 10); // 屋頂機房與欄杆
  sign(s, '屏東縣立圖書館總館', 13, 1.5, 0, 4.6, 21.6);
  // ---- 西側黑色楔形長翼 ----
  const L = 70.6, w = sub(s, -41, 0, -36, .272), ry = v => 3 + 9 * v / L;
  const r = sub(w, 0, 3, 0); r.rotation.x = -Math.atan(9 / L);
  plate(r, DK, [[-1, 0], [3, 20], [5.5, 48], [2, L], [-5, 50], [-3.5, 22]], 1.2);
  plate(r, '#5a5f66', [[-1, 0], [3, 20], [5.5, 48], [2, L], [-5, 50], [-3.5, 22]], .15).position.y = -.15;
  const gr = plate(r, '#86bd55', [[-.4, 4], [2.6, 20], [3.8, 34], [-3.9, 34], [-2.8, 20]], .25); gr.position.y = 1.2; // 綠屋頂
  for (let i = 0; i < 40; i++) { // 底面橘紅三角板
    const v = 34 + (i * 13 % 28), u = -3.4 + (i * 7 % 11) * .7;
    add(r, CYL(3), ['#ff7a3d', '#e8473b', '#ffb07a', '#f6f2ea'][i % 4], u, -.22, v, 1, .06, 1.2, i);
  }
  for (let v = 2; v < 34; v += 4) B(w, '#464b52', 5.4, ry(v + 2) - .2, 4.1, -.2, 0, v + 2); // 後段貼地的實牆
  B(w, '#a9abaa', 9, .8, 28, .3, 0, 48); // 灰色基座
  add(w, BOX, SHARED.glass, .3, .8, 47, 6.4, 5.6, 22);
  for (const v of [42, 52, 61]) for (const k of [-1, 1]) beam(w, DK, [.3, .8, v], [.3 + k * 2.6, ry(v + 1) - .1, v + 1], .35); // V 形鋼柱
  // ---- 正面草坪與步道 ----
  B(s, '#86bd55', 44, .3, 22, 0, 0, 32);
  B(s, '#d6d3cc', 46, .35, 2.4, 0, 0, 44);
  B(s, '#d6d3cc', 6, .35, 2, 0, 0, 22);
  for (const k of [-1, 1]) add(s, BOX, '#d6d3cc', k * 14, 0, 32.5, 2.6, .35, 27.2, Math.atan2(k * 16, 22));
  for (const x of [-18, -9, 9, 18]) tree(s, x, 47.5, .9, 0);
  for (let z = -26; z <= 40; z += 9) tree(s, 29, z, 1.3, z % 2 ? 2 : 0);
  for (let x = -12; x <= 26; x += 9) tree(s, x, -27, 1.2, 0);
  for (let z = -30; z <= 24; z += 10) tree(s, -50 + (z + 30) * .25, z, 1.3, 0);
  for (const [x, z, c] of [[-20, 36, '#ff7a59'], [-17, 37, '#4aa8e8'], [4, 26, '#ffcf4a'], [10, 40, '#3fae6a']]) person(s, x, z, c);
}

// ---------------- 招牌地標 5：屏東夜市 ----------------
function nightmarket(g) {
  const aw = ['#e8473b', '#ffd23f', '#3fa7e8', '#5ccf6a', '#ff8fb1'];
  const food = ['#f3e2bc', '#c8643a', '#ffd23f', '#7cc66a', '#e8473b'];
  for (let i = 0; i < 10; i++) for (const side of [-1, 1]) {
    const x = -29 + i * 6.4, z = side * 7.5;
    B(g, '#fff7ea', 4.6, 1.1, 2.6, x, 0, z);
    for (const dx of [-2.2, 2.2]) B(g, '#d8d2c8', .2, 3.2, .2, x + dx, 0, z + side * 1.2);
    const a = add(g, BOXC, aw[(i + (side > 0 ? 2 : 0)) % aw.length], x, 3.3, z - side * .2, 5.4, .25, 3.6);
    a.rotation.x = side * .28;
    for (let k = -1; k <= 1; k++) S(g, food[(i + k + 5) % 5], .45, x + k * 1.3, 1.4, z, .7);
  }
  for (const x of [-34, 0, 34]) C(g, '#c0392b', .25, 6, x, 0, 0, 6);
  for (let i = 0; i <= 26; i++) lantern(g, -33 + i * 2.6, 5.4 - Math.sin((i % 13) / 13 * PI) * .9, 0, .5);
  // 巨大肉圓
  C(g, '#e9e2d4', .6, 6, 40, 0, 0, 8); C(g, '#ffffff', 3.6, .4, 40, 6, 0, 18);
  S(g, '#f3e2bc', 3, 40, 7.4, 0, .55); S(g, '#cc4a2e', 2.1, 40, 8.6, 0, .32);
  for (let i = 0; i < 6; i++) B(g, '#5cbf4a', .5, .2, .5, 40 + Math.cos(i) * 1.2, 9.3, Math.sin(i * 2) * 1.1);
  B(g, '#c0392b', .8, 7, .8, -38, 0, -5); B(g, '#c0392b', .8, 7, .8, -38, 0, 5); B(g, '#a52f22', 1.2, 1, 12, -38, 7, 0);
  sign(g, '屏東夜市', 9, 2.2, -38.7, 5.6, 0, '#ffe36b', '#9b2a1c', -PI / 2);
  const pc = ['#ff7a59', '#4aa8e8', '#ffcf4a', '#3fae6a', '#b48cff', '#ffffff'];
  for (let i = 0; i < 18; i++) person(g, -30 + (i * 23 % 60), ((i * 7) % 5 - 2) * 1.1, pc[i % pc.length]);
}

// ---------------- 其他景點 ----------------
function temple(g, big) {
  B(g, '#d9cfbf', 20, 1, 16);
  B(g, '#d6453a', 14, 5, 9, 0, 1, -1);
  for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6]) C(g, '#b8322a', .45, 5, x, 1, 4.3, 10);
  B(g, '#f6d27a', 15.4, .6, 11, 0, 6, -.4);
  G(g, '#f29d38', 12.4, 2.8, 17.5, 0, 6.6, -.4, PI / 2);
  B(g, '#d6453a', 9, 2, 6, 0, 8.6, -.4);
  G(g, '#f6b13c', 8.5, 2.4, 12, 0, 10.6, -.4, PI / 2);
  swallowRidge(g, '#f6b13c', 11, 0, 13, -.4);
  for (const x of [-5, -1.8, 1.8, 5]) lantern(g, x, 5.2, 5, .55);
  C(g, '#b88a3a', 1.2, 1.4, 0, 1, 8.5, 10); K(g, '#9a7230', 1, 1.2, 0, 2.4, 8.5, 8);
  B(g, '#cfc5b5', 7, .5, 2.2, 0, 0, 9);
  if (big) {
    for (const x of [-6, 6]) C(g, '#c0392b', .6, 7, x, 0, 16, 10);
    B(g, '#f6d27a', 14, .8, 1.4, 0, 6.6, 16); G(g, '#f29d38', 3, 1.8, 15, 0, 7.4, 16, PI / 2);
  }
}
// 崇蘭蕭氏家廟：依實景照片——紅磚牆配灰色石材腰牆，三川門前凹門廊兩根粉紅柱、藍框門扇彩繪、白框如意窗與黃竹節窗櫺，
// 橘紅筒瓦三川脊（中段升起）、藍色脊帶與彩色剪黏龍飾；兩側護龍單坡頂，後方正廳燕尾脊，山牆藍色博風板與白色懸魚。
// 本地 +z 為正門，範圍 17×26 m
function hall(g) {
  const BR = '#b9553d', BR2 = '#9e4632', RF = '#d0714a', BS = '#bab7b1', BL = '#3a64a8', FA = '#a8364a', WT = '#f6f2ea';
  const lines = (w, d, x, y0, y1, z) => { for (let y = y0 + .45; y < y1; y += .45) B(g, BR2, w + .02, .05, d + .02, x, y, z); };
  const gableTrim = (x, yb, z, across, rise) => { // 山牆藍色博風板＋白色懸魚
    const a = Math.atan2(rise, across / 2), len = Math.hypot(across / 2, rise);
    for (const s of [-1, 1]) add(g, BOXC, BL, x, yb + rise / 2, z + s * across / 4, .14, .3, len, 0, s * a); // 前板往 +z 下斜、後板反向
    add(g, SPH, '#f0f4fa', x, yb + rise * .55, z, .1, .45, .45);
  };
  const deco = (x, y, z, c) => { K(g, c, .32, 1.3, x, y, z, 6); S(g, '#ffd46b', .28, x, y + 1.35, z); };
  B(g, '#d8cfc0', 17, .6, 26);
  // 前埕：粉紅地磚帶、盆栽、長椅
  for (const z of [10.8, 12.2]) B(g, '#d69a90', 17, .05, .6, 0, .6, z);
  for (const x of [-7, 7]) { B(g, '#bdbab3', 1.6, .9, 1.6, x, .6, 12); S(g, '#5b8f3a', .85, x, 1.9, 12, .8); }
  B(g, '#8a6040', 3, .3, .6, 0, 1.05, 12.4); for (const x of [-1.2, 1.2]) B(g, '#7a5236', .3, .45, .5, x, .6, 12.4);
  // ── 三川門（z 3.5～10）
  for (const k of [-1, 1]) {
    B(g, BS, 5.3, 1.4, 6.5, k * 5.65, .6, 6.75); B(g, BR, 5.3, 3.2, 6.5, k * 5.65, 2, 6.75); lines(5.3, 6.5, k * 5.65, 2, 5.2, 6.75);
    B(g, WT, 2.6, 2.4, .15, k * 5.6, 2, 10.06); B(g, '#2a2a2a', 2, 1.8, .16, k * 5.6, 2.3, 10.07); // 白框窗
    for (let n = 0; n < 5; n++) B(g, '#e8c93a', .24, 1.8, .18, k * 5.6 - .8 + n * .4, 2.3, 10.09); // 黃竹節窗櫺
    B(g, BL, 5.3, .5, .14, k * 5.65, 4.35, 10.06); for (const d of [-1.5, 0, 1.5]) S(g, ['#ffd46b', '#ff7a59', '#7cc66a'][d / 1.5 + 1], .18, k * 5.65 + d, 4.6, 10.14); // 水車堵
    S(g, '#f2efe8', .3, k * 8.1, 5.1, 10.1); // 墀頭石獅
    C(g, BS, .45, .3, k * 3.2, .6, 9.6, 10); C(g, '#c0566a', .3, 4.3, k * 3.2, .9, 9.6, 10); // 粉紅門柱
    B(g, '#3d6fae', 1.5, 3.6, .15, k * 1.9, .8, 8.28); B(g, '#e8e1d0', 1.1, 1.1, .17, k * 1.9, 1, 8.29); B(g, '#c9b98f', 1.1, 1.2, .17, k * 1.9, 2.4, 8.29); // 藍框門扇彩繪
    B(g, '#c0392b', .32, 2.6, .18, k * 1.05, 1.2, 8.3); // 對聯
    lantern(g, k * 1.6, 3.4, 9, .35);
  }
  B(g, BR, 6, 4.6, 4.7, 0, .6, 5.85); B(g, '#2a1f1a', 2.2, 3.4, .1, 0, .8, 8.26); B(g, '#8a6a4a', 6, .7, .2, 0, 3.7, 8.3);
  B(g, '#c46a4f', 6.4, .08, 1.8, 0, .62, 9.1); // 門廊紅磚地
  sign(g, '蕭氏家廟', 2.6, .6, 0, 4.4, 8.42, '#2d2a26', '#f3d27a');
  B(g, FA, 17.2, .45, .4, 0, 4.85, 10.3); // 粉紅簷樑
  // 三川脊：兩側段＋升起的中段，藍色脊帶、燕尾、剪黏龍與人物
  for (const k of [-1, 1]) {
    G(g, RF, 8.2, 1.9, 5.6, k * 5.7, 5.2, 6.75, PI / 2); B(g, '#f1ece4', 5.6, .15, .3, k * 5.7, 5.2, 10.85);
    swallowRidge(g, BL, 4.6, k * 5.7, 7.1, 6.75); deco(k * 7.6, 7.3, 6.75, '#7cc66a');
    gableTrim(k * 8.55, 5.2, 6.75, 8.2, 1.9);
  }
  B(g, BR, 7, .8, 6.5, 0, 5.2, 6.75);
  G(g, RF, 8.6, 2.3, 7.4, 0, 6, 6.75, PI / 2); B(g, '#f1ece4', 7.4, .15, .3, 0, 6, 11.05);
  swallowRidge(g, BL, 6.4, 0, 8.3, 6.75); B(g, BL, 6.4, .5, .62, 0, 7.9, 6.75);
  for (const k of [-1, 1]) deco(k * 1.7, 8.6, 6.75, '#3fae6a'); // 雙龍
  for (const [x, c] of [[-.45, '#e8473b'], [0, '#ffd23f'], [.45, '#4aa8e8']]) { C(g, c, .16, .8, x, 8.6, 6.75, 6); S(g, '#f6d3b3', .14, x, 9.5, 6.75); } // 剪黏人物
  // ── 中庭與兩側護龍（z -4.5～3.5）
  for (const k of [-1, 1]) {
    B(g, BS, 2.6, 1.2, 8, k * 7.2, .6, -.5); B(g, BR, 2.6, 2.6, 8, k * 7.2, 1.8, -.5); lines(2.6, 8, k * 7.2, 1.8, 4.4, -.5);
    add(g, BOXC, RF, k * 7, 4.6, -.5, 3.8, .3, 8.6, 0, 0, k * .35); B(g, BL, .15, .3, 8.6, k * 5.2, 4.05, -.5);
    for (const z of [-2.5, 1.5]) { B(g, WT, .15, 1.4, 1.4, k * 5.88, 2, z); B(g, '#e8c93a', .17, 1, 1, k * 5.88, 2.2, z); }
    K(g, '#2f7d4a', .9, 4.2, k * 4, .9, -2.6, 8); C(g, '#6b4a32', .2, .4, k * 4, .6, -2.6, 6); // 龍柏
  }
  C(g, '#9a7230', .6, .8, 0, .6, -.5, 10); K(g, '#8a6428', .55, .7, 0, 1.4, -.5, 8); // 天公爐
  // ── 正廳（z -12.5～-4.5）
  B(g, BS, 16.6, 1.4, 8, 0, .6, -8.5); B(g, BR, 16.6, 4, 8, 0, 2, -8.5); lines(16.6, 8, 0, 2, 6, -8.5);
  for (const x of [-3, 3]) { C(g, BS, .45, .3, x, .6, -4.2, 10); C(g, '#c0566a', .3, 4.8, x, .9, -4.2, 10); }
  for (const x of [-1.6, 1.6]) B(g, '#3d6fae', 1.4, 3.4, .15, x, .8, -4.42);
  B(g, '#2a1f1a', 2.4, 3.6, .1, 0, .8, -4.44); B(g, '#e0b04a', 3, .6, .2, 0, 4.6, -4.4);
  for (const k of [-1, 1]) { B(g, WT, 2.2, 2.2, .15, k * 5.6, 2, -4.43); for (let n = 0; n < 4; n++) B(g, '#e8c93a', .22, 1.6, .17, k * 5.6 - .6 + n * .4, 2.3, -4.41); }
  B(g, FA, 17.2, .4, .35, 0, 5.7, -4.2);
  G(g, RF, 9.6, 3, 17.6, 0, 6, -8.5, PI / 2); swallowRidge(g, BL, 15, 0, 9, -8.5); B(g, BL, 15, .5, .62, 0, 8.6, -8.5);
  for (const k of [-1, 1]) { deco(k * 3.2, 9.3, -8.5, '#3fae6a'); deco(k * 6.6, 9.3, -8.5, '#7cc66a'); gableTrim(k * 8.85, 6, -8.5, 9.6, 3); }
  S(g, '#ffd46b', .55, 0, 9.9, -8.5);
}// 海豐三山國王廟：依 Google Earth 空拍，廟門朝北（略偏西）面向廣場；灰色拜亭、金黃屋頂三進殿宇、兩側紅瓦護龍，廣場上兩座八角亭
function haifeng(g) {
  const GD = '#d9ad5c', GD2 = '#e9c272', RW = '#d6453a', RT = '#c8553c';
  B(g, '#cfc8bb', 46, .3, 62, -1, 0, -8); // 廟埕＋廟地
  const t = sub(g, 0, 0, 0, PI + 8 * PI / 180); // 殿宇群：本地 +z 朝向廟門（北）
  B(t, '#d9cfbf', 22, .9, 34, 0, 0, 1);
  const hallH = (z, w, d, h, rh, top) => {
    B(t, RW, w, h, d, 0, .9, z); for (let x = -w / 2 + 1.4; x <= w / 2 - 1.4; x += 2.8) C(t, '#b8322a', .38, h, x, .9, z + d / 2 + .5, 10);
    B(t, '#f6d27a', w + 1, .5, d + 1.2, 0, .9 + h, z); G(t, GD, d + 2, rh, w + 2.4, 0, 1.4 + h, z, PI / 2); swallowRidge(t, GD2, w, 0, 1.4 + h + rh, z);
    if (top) { B(t, RW, w * .5, 1.3, d * .5, 0, 1.4 + h + rh * .5, z); G(t, GD2, d * .7, rh * .8, w * .6, 0, 2.7 + h + rh * .5, z, PI / 2); swallowRidge(t, GD2, w * .5, 0, 2.7 + h + rh * 1.3, z); }
  };
  hallH(-11.5, 17, 10, 5, 2.4, false); // 後殿
  hallH(0, 16, 10, 6, 2.8, true); // 正殿
  hallH(10, 17, 7, 5, 2.4, true); // 三川殿
  // 拜亭（灰色鐵皮頂）
  for (const x of [-8, -2.7, 2.7, 8]) for (const z of [13.5, 19]) C(t, '#c0392b', .45, 5.2, x, .9, z, 10);
  B(t, '#a9aeb2', 18, .4, 9, 0, 6.1, 16.3); G(t, '#9aa0a5', 9.4, 1.4, 18.4, 0, 6.5, 16.3, PI / 2);
  for (const x of [-5, 0, 5]) lantern(t, x, 5.4, 20.4, .55);
  C(t, '#b88a3a', 1.2, 1.4, 0, .9, 22, 10); K(t, '#9a7230', 1, 1.2, 0, 2.3, 22, 8);
  // 兩側紅瓦護龍
  for (const k of [-1, 1]) { B(t, RT, 7, 3.8, 28, k * 13.5, .5, 1); G(t, '#b84a35', 8.4, 2, 28.6, k * 13.5, 4.3, 1); }
  sign(t, '三山國王廟', 5, 1.2, 0, 7.2, 15.2, '#c0392b', '#ffe9a8');
  // 廟埕上的兩座八角亭（鐘鼓樓）
  for (const [x, z] of [[-17.4, -29], [5, -33.4]]) {
    B(g, '#d9cfbf', 6, .6, 6, x, 0, z);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; C(g, '#c0392b', .25, 3.8, x + Math.cos(a) * 2.2, .6, z + Math.sin(a) * 2.2, 8); }
    K(g, '#d6453a', 3.6, 2.4, x, 4.4, z, 8, PI / 8); K(g, '#f6b13c', .5, 1.2, x, 6.6, z, 8);
  }
  for (const [x, z] of [[-20, -37], [14, -28]]) tree(g, x, z, 1.3, 0);
}
// 慈鳳宮：依 Google Earth 空拍，約 45（深）×33（寬）m 三進廟宇，廟門朝東面向路口；金黃色多重燕尾屋頂、前有紅色拜亭，東北角圓形廣場
// 屏東市玉皇宮（天公廟）：依街景照片——三層樓臨街正殿，一樓整排灰色龍柱騎廊、二三樓米白欄杆陽台掛滿黃燈籠，
// 層層暗紅瓦燕尾屋頂與彩色剪黏脊飾，頂層重簷小殿。本地 +z 為廟門（面向自由路），範圍 42×26 m
function yuhuang(g) {
  const RF = '#8e2a22', RF2 = '#a3362b', GD = '#e0b04a', WL = '#efe3c9', RD = '#b8322a', BAL = '#f4ecd6', COL = '#5d6a73';
  B(g, '#cfc6b5', 42, .8, 26, 0, 0, 0);
  for (let n = 0; n < 3; n++) B(g, '#bdb6aa', 34 - n * 1.5, .25, 1.2, 0, .8 + n * .25, 12.2 - n * 1.1); // 臨街石階
  // 一樓：正殿本體＋騎廊龍柱、三道紅門
  B(g, WL, 38, 6.2, 20, 0, .8, -1.5); B(g, '#a7a39b', 38.2, .6, 20.2, 0, .8, -1.5);
  for (const x of [-9.5, 0, 9.5]) { B(g, '#9b2a1f', x ? 3.4 : 4.6, 4.4, .25, x, 1.4, 8.6); B(g, GD, x ? 3.8 : 5, .4, .3, x, 5.8, 8.6); }
  for (let x = -17.1; x <= 17.2; x += 3.8) {
    C(g, COL, .62, 6.2, x, .8, 11.3, 10); // 灰色龍柱
    for (const y of [2, 3.6, 5.2]) S(g, y === 3.6 ? '#3f7fae' : RD, .32, x + .5, .8 + y, 11.8); // 龍身彩飾
    C(g, '#cfc7b6', .9, .5, x, .8, 11.3, 10);
  }
  // 二樓陽台
  B(g, '#d8cdb3', 40, .7, 24, 0, 7, 0); B(g, RF, 40.8, .5, 1.6, 0, 6.9, 12.2); B(g, GD, 40.8, .2, .3, 0, 7.4, 12.95);
  B(g, BAL, 40, 1.2, .35, 0, 7.7, 11.7); for (let x = -19.4; x <= 19.5; x += 1.4) B(g, '#e6d9b8', .35, 1.2, .5, x, 7.7, 11.7);
  B(g, WL, 33, 5, 16, 0, 7.7, -2.5);
  for (const x of [-12, -6, 6, 12]) B(g, '#5b3a2a', 2.6, 3, .2, x, 8.4, 5.55); // 二樓花窗
  B(g, '#c95a43', 7, 4, .25, 0, 8.4, 5.6); // 八角窗
  for (let x = -17.5; x <= 17.6; x += 5) lantern(g, x, 10.6, 11.4, .55);
  // 二樓兩端翼亭屋頂
  for (const k of [-1, 1]) { G(g, RF2, 9, 2.4, 9, k * 15.5, 12.7, 0, PI / 2); swallowRidge(g, GD, 7, k * 15.5, 15.1, 0); B(g, RF, 10, .4, 10, k * 15.5, 12.4, 0); }
  // 三樓陽台與殿身
  B(g, '#d8cdb3', 31, .6, 19, 0, 12.7, -1.5); B(g, RF, 31.8, .45, 1.4, 0, 12.6, 8.1); B(g, GD, 31.8, .18, .3, 0, 13.1, 8.8);
  B(g, BAL, 30, 1.1, .3, 0, 13.3, 7.6); for (let x = -14.4; x <= 14.5; x += 1.4) B(g, '#e6d9b8', .3, 1.1, .45, x, 13.3, 7.6);
  B(g, WL, 24, 4.6, 12, 0, 13.3, -3.5);
  for (let x = -12.5; x <= 12.6; x += 5) lantern(g, x, 16.2, 7.4, .5);
  for (const x of [-7, 0, 7]) B(g, '#5b3a2a', 2.4, 2.8, .2, x, 14, 2.55);
  // 主屋頂（重簷）與頂層小殿
  G(g, RF, 16, 3.2, 30, 0, 17.9, -3.5, PI / 2); B(g, RF2, 30.6, .45, 16.4, 0, 17.6, -3.5); swallowRidge(g, GD, 24, 0, 21.1, -3.5);
  B(g, WL, 9, 3.2, 7, 0, 20.4, -3.5); for (const x of [-3, 0, 3]) B(g, '#5b3a2a', 1.4, 2, .2, x, 21, .05);
  G(g, RF2, 9, 2.6, 12, 0, 23.6, -3.5, PI / 2); swallowRidge(g, GD, 9, 0, 26.2, -3.5);
  for (const [x, y, z] of [[-12, 21.7, -3.5], [12, 21.7, -3.5], [-4.8, 26.8, -3.5], [4.8, 26.8, -3.5]]) { // 剪黏龍飾
    K(g, '#3fae6a', .45, 1.8, x, y, z, 6); S(g, GD, .4, x, y + 1.9, z);
  }
  S(g, '#ffd46b', .9, 0, 27.2, -3.5); K(g, GD, .5, 1.6, 0, 27.8, -3.5, 8); // 寶塔頂
  sign(g, '玉皇宮', 5.4, 1.3, 0, 8.9, 12.05, '#c0392b', '#ffe9a8');
  C(g, '#b88a3a', 1.1, 1.2, 0, 1.55, 10.3, 10); K(g, '#9a7230', 1, 1.1, 0, 2.75, 10.3, 8); // 天公爐（騎廊下）
}
function cifeng(g, lm) {
  const GD = '#d8a85a', GD2 = '#e8be6c', RW = '#d6453a';
  B(g, '#d9cfbf', 35, 1, 48);
  const hallR = (z, w, d, h, roofs) => {
    B(g, RW, w, h, d, 0, 1, z);
    for (let x = -w / 2 + 1.5; x <= w / 2 - 1.5; x += 3) C(g, '#b8322a', .42, h, x, 1, z + d / 2 + .6, 10);
    let y = 1 + h;
    roofs.forEach(([rw, rd, rh], i) => {
      B(g, '#f6d27a', rw * .9, .5, rd * .9, 0, y, z);
      G(g, i ? GD2 : GD, rd, rh, rw, 0, y + .5, z, PI / 2); swallowRidge(g, GD2, rw * .85, 0, y + .5 + rh, z);
      y += rh * .55 + 1.4;
      if (i < roofs.length - 1) B(g, RW, rw * .55, 1.4, rd * .5, 0, y - 1.4, z);
    });
  };
  hallR(-17, 28, 9, 5, [[30, 11, 2.6], [16, 7, 2.2]]); // 後殿
  hallR(-3, 24, 12, 6, [[27, 14, 3], [18, 10, 2.6], [10, 6, 2]]); // 正殿（三重簷）
  hallR(11, 30, 8, 5, [[32, 10, 2.6], [14, 6, 2.2]]); // 三川殿
  for (const k of [-1, 1]) { B(g, RW, 4, 4, 30, k * 15, 1, -3); G(g, GD, 5, 1.8, 31, k * 15, 5, -3); } // 兩側廊
  // 前方紅色拜亭
  for (const x of [-14, -7, 0, 7, 14]) for (const z of [17.5, 22]) C(g, '#c0392b', .5, 5.5, x, 1, z, 10);
  B(g, '#e7838a', 33, .6, 6.6, 0, 6.5, 19.8); G(g, '#e26d6d', 6.8, 1.6, 33.4, 0, 7.1, 19.8, PI / 2);
  for (const x of [-9, -3, 3, 9]) lantern(g, x, 5.8, 22.6, .6);
  C(g, '#b88a3a', 1.4, 1.6, 0, 1, 25, 10); K(g, '#9a7230', 1.2, 1.4, 0, 2.6, 25, 8); // 天公爐
  // 東北角圓形廣場與立柱
  add(g, CYL(28), '#e3c98f', 23, 0, 25, 5.5, 1.1, 5.5);
  C(g, '#efe6d4', .6, 9, 23, 1, 25, 12); S(g, '#f6d27a', 1, 23, 10.4, 25);
  sign(g, lm && lm.id === 'yuhuang' ? '玉皇宮' : '慈鳳宮', 5, 1.3, 0, 8.6, 15.2, '#c0392b', '#ffe9a8');
}
// 宗聖公祠：依 Google Earth 空拍，約 36×29 m 回字形紅瓦合院，坐北朝南，前有方格花園；正面為洋式拱廊立面
function zongsheng(g) {
  const RF = '#c4643f', WL = '#c4583f', RG = '#a84a35';
  B(g, '#d8cfc0', 38, .5, 31);
  // 後排與兩側護龍
  B(g, WL, 36, 4, 6, 0, .5, -11.5); G(g, RF, 7.4, 2.2, 37.4, 0, 4.5, -11.5, PI / 2);
  for (const k of [-1, 1]) { B(g, WL, 6, 3.8, 18, k * 15, .5, 0); G(g, RF, 7.2, 2, 18.6, k * 15, 4.3, 0); }
  // 中央正廳（燕尾脊）與兩側小天井
  B(g, '#d9cfbf', 20, .5, 14, 0, .5, -1);
  B(g, WL, 16, 5, 11, 0, 1, -1.5); G(g, RF, 12.4, 2.8, 17.6, 0, 6, -1.5, PI / 2); swallowRidge(g, RG, 15, 0, 8.8, -1.5);
  for (const x of [-1.8, 1.8]) lantern(g, x, 4.6, 4.3, .5);
  for (const k of [-1, 1]) add(g, CYL(16), '#9aa0a6', k * 7.5, 5.5, -6, 1.6, 1.6, 1.6); // 屋頂上的圓形水塔
  // 前排＋洋式拱廊立面
  B(g, WL, 36, 4, 5, 0, .5, 11.5); G(g, RF, 6.4, 2, 37.4, 0, 4.5, 11.5, PI / 2);
  B(g, '#f4efe6', 18, 7, 1.6, 0, .5, 14.6);
  for (const x of [-5, 0, 5]) { B(g, '#6b5446', 2.6, 3.6, 1.8, x, .5, 14.6); add(g, ARCH, '#6b5446', x, 4.1, 14.6, 1.3, 1.3, 1.8); }
  B(g, '#f4efe6', 19, 1, 2, 0, 7.5, 14.6); G(g, '#f4efe6', 2, 2.4, 8, 0, 8.5, 14.6, PI / 2);
  sign(g, '宗聖公祠', 4, 1, 0, 7.6, 15.5, '#f4efe6', '#7a4a30');
  // 前方方格花園
  B(g, '#cfc6b0', 32, .2, 21, 0, 0, 27);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) B(g, '#8fbf66', 6.4, .35, 5.4, -10.5 + i * 7, 0, 20.5 + j * 6.4);
  B(g, '#bdb4a0', 2, .3, 21, 0, 0, 27);
  for (const [x, z, sc] of [[-14, 22, 1.4], [-14, 32, 1.3], [14, 24, 1.4], [14, 33, 1.2]]) tree(g, x, z, sc, 0);
  person(g, -2, 19, '#c2452d'); person(g, 3, 24, '#2d5c8a');
}
// 屏東書院（孔廟）：依 Google Earth 空拍，約 33×51 m 紅瓦院落，坐北朝南（偏西約 11°）
function academy(g) {
  const RF = '#c96a46', WL = '#b5523a', RG = '#a5452f';
  B(g, '#d8cfc0', 35, .5, 54, 0, 0, 1);
  // 兩側通長廂房
  for (const k of [-1, 1]) {
    B(g, WL, 5, 3.6, 44, k * 14.2, .5, -1); G(g, RF, 6.4, 2, 45, k * 14.2, 4.1, -1);
    for (let z = -20; z <= 18; z += 4) B(g, '#5b3a2a', .2, 1.8, 1.4, k * 11.65, 1.2, z);
  }
  // 後殿（橫向長屋，中段升高）
  B(g, WL, 24, 4, 8, 0, .5, -20); G(g, RF, 9.4, 2.2, 25, 0, 4.5, -20, PI / 2);
  B(g, WL, 11, 5.6, 7, 0, .5, -19); G(g, RF, 8.4, 2.6, 12, 0, 6.1, -19, PI / 2); swallowRidge(g, RG, 11, 0, 8.7, -19);
  // 大成殿（中央、重簷燕尾）
  B(g, '#d9cfbf', 14, .8, 12, 0, .5, -6);
  B(g, WL, 11, 5, 9, 0, 1.3, -6);
  for (const x of [-4.5, -1.5, 1.5, 4.5]) C(g, '#b8322a', .35, 5, x, 1.3, -1.2, 10);
  G(g, RF, 11.6, 2.4, 13.6, 0, 6.3, -6, PI / 2); B(g, WL, 8, 1.4, 6, 0, 8, -6); G(g, RF, 7.4, 2.4, 10, 0, 9.4, -6, PI / 2);
  swallowRidge(g, RG, 9, 0, 11.8, -6);
  for (const x of [-3, 3]) lantern(g, x, 5.6, -1, .5);
  // 中庭兩側小廊
  for (const k of [-1, 1]) { B(g, WL, 3, 3, 10, k * 8, .5, 2); G(g, RF, 3.8, 1.4, 10.6, k * 8, 3.5, 2); }
  // 儀門
  B(g, WL, 14, 4.2, 5, 0, .5, 7); G(g, RF, 6.4, 2.2, 15.6, 0, 4.7, 7, PI / 2); swallowRidge(g, RG, 13, 0, 6.9, 7);
  B(g, '#5b3a2a', 2.6, 3, .2, 0, .5, 9.55); for (const x of [-4, 4]) B(g, '#5b3a2a', 1.8, 2.6, .2, x, .5, 9.55);
  sign(g, '屏東書院', 3.4, .9, 0, 3.9, 9.7, '#2d2a26', '#f3d27a');
  // 前埕（灰色鋪面）與泮池、櫺星門
  B(g, '#bdb8ae', 12, .1, 9, 0, .5, 15);
  B(g, '#d9a07e', 24, .08, 8, 0, .5, 23.5);
  const pond = add(g, new THREE.CylinderGeometry(6, 6, .3, 24, 1, false, 0, PI), SHARED.water, 0, .6, 21, 1, 1, 1);
  pond.rotation.y = -PI / 2;
  C(g, '#c0392b', .5, 6, -6, 0, 27, 8); C(g, '#c0392b', .5, 6, 6, 0, 27, 8);
  B(g, '#f6d27a', 13, .8, 1.2, 0, 5.6, 27); G(g, '#f29d38', 2.6, 1.6, 14, 0, 6.4, 27, PI / 2);
  for (const [x, z] of [[-10, 16], [10, 16], [-12, 25], [12, 25]]) tree(g, x, z, 1, 0);
}
function gate(g) {
  // 阿猴城門（朝陽門）：咕咾石／磚石拱門，頂上一圈雉堞；位在小公園草坪中，兩側殘留短段城牆
  const ST = '#b4a188', ST2 = '#9d8a71', ST3 = '#c9b89c';
  add(g, CYL(40), '#d9d2c2', 0, 0, 0, 13, .15, 13); add(g, CYL(40), '#93c26a', 0, .15, 0, 12, .12, 12);
  B(g, '#cfc6b3', 4.6, .2, 26, 0, .15, 0); // 穿過門洞的步道
  B(g, ST2, 15, .8, 10, 0, 0, 0); // 台基
  B(g, ST, 14, 7, 9, 0, .8, 0);
  for (let y = 1.7; y < 7.6; y += .9) B(g, ST2, 14.06, .1, 9.06, 0, y, 0); // 石材砌縫
  for (const x of [-5.2, -2.6, 2.6, 5.2]) B(g, ST2, .08, 6.9, 9.06, x, .8, 0);
  B(g, '#3d3530', 4.2, 4.4, 9.4, 0, .8, 0); add(g, ARCH, '#3d3530', 0, 5.2, 0, 2.1, 2.1, 9.4);
  add(g, ARCH, ST3, 0, 5.2, 0, 2.75, 2.75, 9.2); add(g, ARCH, '#3d3530', 0, 5.2, 0, 2.1, 2.1, 9.5); // 拱券石
  for (const k of [-1, 1]) B(g, ST3, 1.3, 4.4, .25, k * 2.75, .8, k > 0 ? 4.55 : 4.55);
  B(g, ST3, 14.6, .6, 9.6, 0, 7.8, 0); // 頂部壓簷
  for (let x = -6.3; x <= 6.3; x += 2.1) for (const z of [-4.2, 4.2]) B(g, ST, 1.2, 1.3, .9, x, 8.4, z); // 雉堞
  for (const z of [-2.1, 0, 2.1]) for (const x of [-6.6, 6.6]) B(g, ST, .9, 1.3, 1.2, x, 8.4, z);
  B(g, '#f3e3c0', 4, 1.1, .3, 0, 6.6, 4.62);
  sign(g, '朝陽門', 3.6, .9, 0, 7.15, 4.8, '#f3e3c0', '#5b3a24');
  for (const k of [-1, 1]) { // 兩側殘段城牆與登城石階
    B(g, ST, 6, 4.2, 4, k * 10, .15, -1.5); for (let y = 1; y < 4.4; y += .9) B(g, ST2, 6.06, .1, 4.06, k * 10, y, -1.5);
    for (let n = 0; n < 5; n++) B(g, ST3, 1, .8 * (n + 1), 1.4, k * (12.6 - n), .15, 1.2);
  }
  for (const [x, z] of [[-9, 7], [9, 7]]) { B(g, '#8a6040', 3, .45, .8, x, .5, z); B(g, '#6b6b6b', .3, .5, .6, x - 1.2, 0, z); B(g, '#6b6b6b', .3, .5, .6, x + 1.2, 0, z); } // 長椅
  B(g, '#5b3a24', .2, 1.6, .2, 5.6, .15, 8.5); B(g, '#f6efdf', 2, 1.2, .15, 5.6, 1.6, 8.5); // 解說牌
  for (const [x, z, sc] of [[-10, -9, 1.3], [10, -9, 1.2], [-11, 6, 1], [11, 5, 1.1]]) tree(g, x, z, sc, 0);
  flowers(g, -11, 9, 7, 2.5, 10); flowers(g, 4, 9, 7, 2.5, 10);
}
function museum(g) {
  // 依衛星圖：原屏東市役所，南北細長量體（長約 56 m、寬約 15 m，北端偏東 11°），深灰雙坡頂，東南側附低矮增建
  // 西側（面向大路）為兩層拱廊，中央入口突出山牆、展覽布旗與前庭草坪雕塑
  const s = sub(g, -1.5, 0, -1, -.197);
  const WL = '#f3ead6', AR = '#fbf7ee', WN = '#5d7186';
  B(s, '#d9d2c4', 19, .8, 60);
  B(s, WL, 15, 9, 56, 0, .8, 0); B(s, '#e3d8c2', 15.3, 1, 56.3, 0, .8, 0);
  B(s, '#ece4d4', 15.6, .7, 56.6, 0, 9.8, 0); G(s, '#5f646d', 16.4, 4.2, 57, 0, 10.5, 0);
  for (let z = -25; z <= 25; z += 4.2) for (const y of [1.9, 6.1]) { // 東側兩層方窗
    B(s, WN, .2, 2.4, 2, 7.55, y, z); B(s, '#ffffff', .25, .2, 2.3, 7.6, y - .15, z);
  }
  // 西側兩層拱廊（面向大路）
  B(s, AR, 3, 9, 56, -8.9, .8, 0); B(s, '#efe7d6', 3.3, .5, 56.3, -8.9, 5, 0);
  for (let z = -25.2; z <= 25.3; z += 4.2) {
    if (Math.abs(z) < 4) continue;
    for (const y of [3.4, 7.6]) add(s, ARCH, '#6f7f8e', -10.42, y, z, 1.45, 1.45, .2).rotation.y = PI / 2;
    B(s, '#6f7f8e', .2, 2.6, 2.9, -10.42, .8, z); B(s, '#6f7f8e', .2, 2, 2.9, -10.42, 5.5, z);
  }
  B(s, AR, 3.6, .6, 56.6, -8.9, 9.8, 0);
  // 中央入口：突出山牆門廊、玻璃門、台階
  B(s, AR, 6, 12.5, 10, -9, .8, 0); G(s, AR, 10.6, 3, 6.6, -9, 13.3, 0);
  for (const z of [-3.4, -1.2, 1.2, 3.4]) C(s, '#ffffff', .45, 8.4, -12.2, .8, z, 10);
  B(s, '#8fb3c9', .2, 4, 4.2, -12.05, .8, 0); B(s, '#ffffff', .4, .6, 10.4, -12.2, 9.2, 0);
  sign(s, '屏東美術館', 6.4, 1.5, -12.25, 10.6, 0, '#fffaf0', '#5b3a24', -PI / 2);
  for (let k = 0; k < 3; k++) B(s, '#e8e0d0', 2, .3, 10, -13.2 - k * .6, k * .3, 0);
  for (const [z, c] of [[-14, '#e8473b'], [-8, '#3fa7e8'], [8, '#ffcf4a'], [14, '#5ccf6a']]) { // 展覽布旗
    B(s, '#cfcfcf', .15, 9, .15, -10.6, .8, z); B(s, c, .1, 3.6, 1.6, -10.65, 5, z + .85);
  }
  B(s, '#e4ddcf', 9, 5, 24, 12, .8, 12); B(s, '#bdb8ad', 9.4, .6, 24.4, 12, 5.8, 12);   // 東南側低矮增建
  // 前庭草坪與雕塑
  B(s, '#93c26a', 9, .25, 46, -17, 0, 0); B(s, '#d8d0bf', 9.2, .27, 6, -17, 0, 0);
  for (const z of [-16, 16]) { B(s, '#e8e2d6', 1.6, 1, 1.6, -17, .25, z); S(s, z < 0 ? '#ff7a59' : '#4aa8e8', 1, -17, 2.2, z); }
  for (const [x, z] of [[20, 24], [22, 8], [-16, 34]]) tree(g, x, z, 1.2, 0);
}

function station(g) {
  // 依衛星圖：東西向高架車站，橫跨約 160 m 的白色大屋頂，中央透鏡形太陽能板穹頂；北側站前廣場有噴水池
  for (let x = -75; x <= 75; x += 15) for (const z of [-26, 16]) B(g, '#cfd5da', 2.2, 10, 2.2, x, 0, z);
  B(g, '#bfc6cc', 160, 1.5, 48, 0, 10, -5);
  for (const z of [-12, 2]) B(g, '#6b6058', 160, .3, 1.8, 0, 11.5, z);
  const wht = new THREE.MeshLambertMaterial({ color: '#f4f6f8', side: THREE.DoubleSide });
  add(g, new THREE.CylinderGeometry(25, 25, 160, 24, 1, true, PI * .3, PI * .4).rotateZ(PI / 2), wht, 0, 0, -5, 1, 1, 1);
  // 中央透鏡形穹頂（太陽能板）
  const lens = new THREE.SphereGeometry(1, 24, 12, 0, PI * 2, 0, PI / 2);
  add(g, lens, '#e9edf1', 3, 19, -4, 38, 7, 26);
  for (const z of [-10, 2]) add(g, BOXC, '#4a5a78', 3, 25.2, z, 36, .3, 7, 0, z < 0 ? -.25 : .25, 0);
  for (const x of [-60, 55]) add(g, BOXC, '#3a3f48', x, 24.1, -4, 18, .3, 2.4, 0, 0, 0);
  // 站體與大廳
  B(g, '#f4f6f8', 60, 9, 12, 3, 0, -34); add(g, BOX, SHARED.glass, 3, 1, -40.1, 52, 6, .4);
  sign(g, '屏東車站', 10, 2, 3, 7.4, -40.5, '#ffffff', '#2d5c8a', PI);
  // 北側站前廣場與噴水池
  B(g, '#d8d6cf', 54, .2, 34, 5, 0, -58); B(g, '#7f9aa8', 40, .3, 18, 5, .2, -60);
  C(g, '#d9d2c4', 5, .7, 5, .2, -60, 18); add(g, CYL(18), SHARED.water, 5, .9, -60, 4.4, .3, 4.4); C(g, '#ffffff', .4, 3, 5, .9, -60, 8);
  for (const x of [-20, 30]) for (const z of [-72, -46]) tree(g, x, z, 1, 1);
}

function theater(g) {
  // 依 Google 衛星平面圖（約 4.9 px/m，圖上為本地座標：+x 向右、+z 向下＝開口朝街）：
  // 西翼（左）＝約 59×71 m 的大棟，東側邊緣呈 S 形；東翼（右）＝上窄下寬、西側邊緣呈反向 S 形；
  // 兩翼之間靠北有兩座紅磚方盒，三面圍出開口朝民生路的 U 形，中央是圓形廣場。
  const s = sub(g, 0, 0, 0, -.59);
  const FIN = '#e9e9e5', FRAME = '#f5f4f0', BRICK = '#8f4638', BRICK2 = '#a2503f', GLS = '#41525e';
  const cen = pts => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  const scl = (pts, f) => { const [cx, cz] = cen(pts); return pts.map(([x, z]) => [cx + (x - cx) * f, cz + (z - cz) * f]); };
  const area = pts => pts.reduce((a, [x, z], i) => { const [x2, z2] = pts[(i + 1) % pts.length]; return a + (x * z2 - x2 * z); }, 0);
  // 沿多邊形外緣：每 gap 公尺取一點，回傳 {x,z,nx,nz,tx,tz}（n＝向外法線）
  const along = (pts, gap = 2.5) => {
    const sg = area(pts) > 0 ? 1 : -1, out = [];
    pts.forEach(([x0, z0], i) => {
      const [x1, z1] = pts[(i + 1) % pts.length], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / gap));
      const tx = (x1 - x0) / L, tz = (z1 - z0) / L;
      for (let k = 0; k < n; k++) { const t = (k + .5) / n; out.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, nx: sg * tz, nz: -sg * tx, tx, tz, L: L / n }); }
    });
    return out;
  };
  // 鰭柱棟：玻璃核心＋外緣垂直鰭柱＋屋頂格柵與紅框平台
  const wing = (pts, h, o = {}) => {
    extrudePoly(s, scl(pts, 1.01), 4.6, '#2f3b44'); // 一樓深色玻璃帷幕
    extrudePoly(s, pts, h, GLS);
    for (const y of [4.6, h * .55]) extrudePoly(s, scl(pts, 1.012), .5, '#d7d8d6', y); // 樓層水平帶
    extrudePoly(s, scl(pts, 1.012), .5, '#cfd2d4', h); // 屋頂底板
    for (const e of along(pts)) {
      const ry = -Math.atan2(e.nz, e.nx);
      B(s, FIN, 3, h + 1.2, .95, e.x + e.nx * .6, 0, e.z + e.nz * .6, ry); // 垂直鰭柱（垂直外牆）
      B(s, FRAME, 13, .8, .9, e.x - e.nx * 3.5, h + .45, e.z - e.nz * 3.5, ry); // 挑出外牆的大型屋頂橫梁 // 屋頂橫梁（垂直外緣向內）
      B(s, FRAME, e.L + .3, 1.3, 1.5, e.x + e.nx * 1.8, h + .2, e.z + e.nz * .9, -Math.atan2(e.tz, e.tx)); // 外框梁
    }
    for (const [cx, cz, w, d, hv] of o.plat || []) { // 屋頂紅框平台
      B(s, '#b5533c', w + 1.4, 1.3, d + 1.4, cx, h + .2, cz); B(s, '#9ea3a6', w, .4, d, cx, h + 1.4, cz);
      if (hv) for (let i = 0; i < 3; i++) B(s, '#c9ccce', 3.6, 1.6, 2.6, cx - w * .25 + i * w * .25, h + 1.8, cz + d * .2, 0);
    }
    for (const [x, z, w, d] of o.slats || []) for (let zz = z + 1; zz < z + d; zz += 2.5) B(s, FRAME, w, .45, .55, x + w / 2, h + .5, zz); // 整片橫向格柵
  };
  // 西翼（左）：東緣（面向廣場）為 S 形
  wing([[-73.5, -30], [-14.3, -30], [-18.4, -21.8], [-27, -13.6], [-27, -9.6], [-25.5, .6], [-21.4, 10.8], [-21.4, 24], [-25.5, 32], [-30, 40.4], [-73.5, 41.4]], 17,
    { plat: [[-49.5, 5, 29, 50, false]] });
  // 東翼（右）：上窄（x 28.6–58）下寬（x 22–67），西緣為反向 S 形
  wing([[28.6, -30], [58, -30], [58, -6], [67, -6], [67, 30], [26, 30], [22.4, 22], [22.4, 10.8], [26, .6], [31, -10], [31.6, -21.8]], 15,
    { plat: [[45, 8, 24, 16, true]], slats: [[30, -29, 28, 22]] });
  // 朝街端面與朝廣場面的紅磚面板
  B(s, BRICK, 22, 8, 1.2, -42, 4.6, 41.9); B(s, BRICK, 1.2, 7, 12, 22.2, 4.6, 12); B(s, BRICK, 14, 6, 1.2, 46, 4.6, 30.4);
  // 兩棟之間偏北的兩座紅磚方盒（左低右高）
  for (const [x, z, w, d, h] of [[-1.5, -17, 15, 20, 11], [18, -19.5, 14.5, 19, 14]]) {
    B(s, BRICK2, w, h, d, x, 0, z); B(s, '#b5533c', w + .8, .8, d + .8, x, h, z); B(s, '#9ea3a6', w - 1, .4, d - 1, x, h + .8, z);
    B(s, '#3a4046', w + .8, 1.2, d + .8, x, h - 1.2, z); // 深色女兒牆帶
    B(s, '#4a5760', w * .72, 1.5, .3, x, h * .55, z + d / 2 + .1); B(s, '#4a5760', 1.2, h * .35, .3, x + w * .36 + .9, h * .3, z + d / 2 + .1); // 帶狀長窗與直窗
    B(s, '#4a5760', .3, 1.5, d * .6, x + w / 2 + .1, h * .55, z); // 側面長窗
  }
  B(s, '#6f767c', 5.5, 7, 9, 8.5, 0, -16); B(s, '#59616a', 5.8, .5, 9.3, 8.5, 7, -16); // 兩磚盒之間的灰色連接塊
  // 兩翼之間的石材鋪面與圓形廣場同心鋪面
  B(s, '#dcd8cc', 54, .22, 78, 0, 0, 7);
  const pcx = 0, pcz = 20;
  C(s, '#d8d3c7', 18.4, .3, pcx, 0, pcz, 40); C(s, '#c6c0b2', 14.5, .34, pcx, 0, pcz, 40); C(s, '#e6e2d8', 10.5, .38, pcx, 0, pcz, 40); C(s, '#c6c0b2', 6.5, .42, pcx, 0, pcz, 40);
  // 弧形天橋：從廣場東側（右、小棟西面）貼地起步，沿圓弧一路爬升，到北側（後方）達高處，再平順延伸到西半邊（左）
  const R = 21, HI = 6, A_TOP = 270, A_LOW = 345, STEP = 2.5;
  const hAt = a => a <= A_TOP ? HI : HI - (a - A_TOP) / (A_LOW - A_TOP) * (HI - .3);
  const WK = '#2c3042', WT = '#e4e6e8';
  for (let a = 175; a < A_LOW; a += STEP) {
    const t0 = a * PI / 180, t1 = (a + STEP) * PI / 180, y0 = hAt(a), y1 = hAt(a + STEP);
    const x0 = pcx + R * Math.cos(t0), z0 = pcz + R * Math.sin(t0), x1 = pcx + R * Math.cos(t1), z1 = pcz + R * Math.sin(t1);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0) + .25, my = (y0 + y1) / 2;
    const yaw = -Math.atan2(z1 - z0, x1 - x0), pitch = Math.atan2(y1 - y0, len);
    const seg = (c, w, h, d, dy, off) => { // off：沿徑向偏移（正值往圓外）
      const m = B(s, c, w, h, d, mx + Math.cos((t0 + t1) / 2) * off, my + dy, mz + Math.sin((t0 + t1) / 2) * off, yaw);
      m.rotation.order = 'YZX'; m.rotation.z = pitch;
    };
    seg(WK, len, 1.1, 5, -1.1, 0); // 深色厚橋身
    seg(WT, len, .3, 5.4, 0, 0); // 白色橋面
    seg('#59616a', len, .8, .2, .3, 2.6); // 外側欄杆
    seg('#59616a', len, .8, .2, .3, -2.6); // 內側欄杆
    if (Math.round((a - 175) / STEP) % 4 === 0 && y0 > 1.4) C(s, '#dfe0de', .6, y0 - 1.1, pcx + (R - 1.6) * Math.cos(t0), 0, pcz + (R - 1.6) * Math.sin(t0), 8); // 白色圓柱
  }
  // 天橋沿西翼 S 形立面延伸：深色厚橋身＋白橋面＋玻璃欄杆，下方是一排白色圓柱（實景照片的長廊）
  const SE = [[-18.4, -21.8], [-27, -13.6], [-27, -9.6], [-25.5, .6], [-21.4, 10.8], [-21.4, 24], [-25.5, 32], [-30, 40.4]];
  for (let i = 0; i < SE.length - 1; i++) {
    const [x0, z0] = SE[i], [x1, z1] = SE[i + 1], L = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / L, tz = (z1 - z0) / L, nx = tz, nz = -tx;
    const mx = (x0 + x1) / 2 + nx * 2.8, mz = (z0 + z1) / 2 + nz * 2.8, yaw = -Math.atan2(tz, tx);
    B(s, WK, L + .4, 1.1, 4.4, mx, 4.9, mz, yaw); B(s, WT, L + .4, .3, 4.8, mx, 6, mz, yaw);
    B(s, '#59616a', L + .4, .8, .2, mx + nx * 2.3, 6.3, mz + nz * 2.3, yaw);
    for (let u = 0; u < L; u += 5) C(s, '#dfe0de', .6, 4.9, x0 + tx * u + nx * 4.6, 0, z0 + tz * u + nz * 4.6, 8);
  }
  // 天橋東端的落地小平台
  { const t = A_LOW * PI / 180; B(s, '#cfcdc6', 5.4, .35, 4, pcx + R * Math.cos(t), 0, pcz + R * Math.sin(t) + 2, -(t - PI / 2)); }
  // 入口台階與招牌（西翼朝街端面）
  B(s, '#cfcdc6', 20, .8, 4, -42, 0, 43.4); B(s, '#cfcdc6', 20, .4, 2, -42, 0, 45.4);
  sign(s, '屏東演藝廳', 14, 2.6, -42, 12, 43.2, '#ffffff', '#6a3fa0', 0);
  for (const [x, z] of [[-82, 12], [-84, -22], [-60, 54], [-34, 56], [-8, 50], [14, 52], [40, 46], [62, 44], [76, 14], [76, -12]]) tree(s, x, z, 1.1, 0);
}


// 垂直布旗（直排文字）
function banner(g, lines, w, h, x, y, z, bg, fg, ry = 0) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w);
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  const chars = [...lines]; const fs = Math.min(cv.width * .56, cv.height * .8 / chars.length); c.font = `900 ${fs}px "Noto Sans TC",sans-serif`;
  chars.forEach((ch, i) => c.fillText(ch, cv.width / 2, cv.height * .1 + fs * (i + .6)));
  c.fillStyle = '#ffcf4a'; c.fillRect(0, cv.height - 18, cv.width, 18);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m;
}
function artshall(g) {
  // 依實景照片與 OSM 建物輪廓（約 64×36 m，微偏 5°）：三層樓白色出挑屋頂、六根白色方柱、
  // 中央大面窗牆與兩側彩色窗框方格（黃／青／藍／橘／綠）、一樓玻璃門廳與赭黃側牆、兩面直式布旗、前方白色寬階與彩色立體字招牌
  const s = sub(g, -5.5, 0, -6, 1.664); // 正面（短邊）朝東，面向旁邊的大馬路
  const W = 36, D = 64, H = 15, FZ = D / 2, WALL = '#ebe3cf', CREAM = '#efe2bf';
  const COL = ['#e8c33a', '#3aa6a6', '#3b7fd1', '#e8762c', '#4aa86a', '#d9534f', '#e8c33a', '#3b7fd1'];
  B(s, WALL, W - 2, H - 1.6, D - 3.2, 0, 0, -.3);
  B(s, '#e1bb6e', W - 1.6, 4.5, D - 3.4, 0, 0, -.3); // 一樓赭黃底
  // 屋頂：白色厚板＋米色底面＋屋頂探照燈
  B(s, CREAM, W + 4.6, .3, D + 3.6, 0, H - 1.9, 0); B(s, '#f7f7f4', W + 5, 1.7, D + 4, 0, H - 1.6, 0);
  for (let x = -16.8; x <= 16.8; x += 4.8) { B(s, '#2b2b2b', 1, 1, .8, x, H + .1, FZ + 1.4); S(s, '#fff7c2', .35, x, H + 1.3, FZ + 1.4); }
  // 六根白色方柱（前立面）＋兩側柱列
  for (const x of [-17.8, -11.9, -5.8, 5.9, 12, 17.9]) B(s, '#f4f4f1', 1.4, H - 1.6, 1.4, x, 0, FZ - .7);
  for (const sx of [-1, 1]) for (let z = -FZ + 6; z < FZ - 4; z += 9) B(s, '#f4f4f1', 1.2, H - 1.6, 1.2, sx * (W / 2 - .6), 0, z);
  // 彩色窗框方格
  const cells = (g2, x0, x1, z, ry = 0) => {
    const n = Math.max(1, Math.round((x1 - x0) / 2.3)), cw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) {
      const cx = x0 + (i + .5) * cw, y = 4.9 + r * 2.7, k = (i * 7 + r * 3 + Math.round(x0)) & 7;
      const frame = k < 6 ? COL[k] : '#c9c4b2', glass = (i + r) % 3 === 0 ? '#8fb4c4' : '#d9d2bd';
      const a = B(g2, frame, cw - .3, 2.4, .25, cx, y, z), b = B(g2, glass, cw - .85, 1.8, .3, cx, y + .3, z + .02);
      if (ry) { a.rotation.y = ry; b.rotation.y = ry; }
    }
  };
  cells(s, -17.4, -12.3, FZ - 1.4); cells(s, -11.4, -6.3, FZ - 1.4); cells(s, -5.4, 5.5, FZ - 1.4); cells(s, 6.4, 11.6, FZ - 1.4); cells(s, 12.4, 17.4, FZ - 1.4);
  B(s, '#f4f4f1', W - 2, .5, .5, 0, 4.4, FZ - .5); B(s, '#f4f4f1', W - 2, .5, .5, 0, 9.4, FZ - .5); // 樓層橫帶
  for (const sx of [-1, 1]) { const sg = sub(s, sx * (W / 2 - .9), 0, 0, sx * PI / 2); cells(sg, -D / 2 + 3, D / 2 - 3, 0); } // 側立面窗格
  // 一樓：玻璃門廳與兩側赭黃牆
  B(s, '#2d4a56', 11.4, 4.2, .4, 0, .2, FZ - 1.3); B(s, '#4a8f98', 5.6, 4.2, .4, -8.8, .2, FZ - 1.3); B(s, '#4a8f98', 5.6, 4.2, .4, 9, .2, FZ - 1.3);
  for (const x of [-2.4, 0, 2.4]) B(s, '#9fb8c0', .15, 3.6, .45, x, .4, FZ - 1.1);
  // 兩面直式布旗
  banner(s, '紙風車幻想曲', 3.8, 10.5, -8.8, 8.2, FZ + 1, '#1b2342', '#ffffff');
  banner(s, '屏東藝術館', 3.8, 10.5, 9, 8.2, FZ + 1, '#14274e', '#ffcf4a');
  // 前方白色寬階、護欄墩與停車場標線
  for (let k = 0; k < 3; k++) B(s, '#f3f3f0', W + 4, .22, 8 - k * 2, 0, k * .22, FZ + 4 + k);
  for (let x = -15.6; x <= 15.6; x += 5.2) { B(s, '#f1f1ee', 2.3, 1.1, .6, x, 0, FZ + 12); B(s, '#8a8f94', 1.6, .35, .1, x, .5, FZ + 12.35); }
  B(s, '#d3d0c6', 54, .08, 34, 0, 0, FZ + 17); // 前庭：緊鄰大馬路的石材鋪面，不蓋房子
  // 右前方「屏東藝術館」彩色立體字招牌
  B(s, '#f7f7f4', 11, .9, 1.4, 25, 0, FZ + 12); sign(s, '屏東藝術館', 10, 2.8, 25, 1.1, FZ + 12.9, '#ffffff', '#d9482b');
  for (const [x, z, sc] of [[-31, FZ + 8, 1.5], [-31, 4, 1.3], [31, FZ + 4, 1.6], [31, -12, 1.3], [-24, -FZ - 6, 1.2], [-32, FZ + 24, 1.4], [32, FZ + 26, 1.4]]) tree(s, x, z, sc, 0);
}

function park(g, shrine) {
  C(g, '#d9cfbf', 6, .6, 0, 0, 0, 6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; C(g, '#c0392b', .35, 4.4, Math.cos(a) * 4, .6, Math.sin(a) * 4, 8); }
  K(g, '#3f9f6b', 6.4, 3.2, 0, 5, 0, 6); S(g, '#ffd46b', .5, 0, 8.4, 0);
  add(g, CYL(24), SHARED.water, 0, .1, -16, 9, .3, 6);
  C(g, '#d9d2c4', 1.4, 1.2, 0, 0, -16, 12); C(g, '#ffffff', .3, 3, 0, 1, -16, 8);
  for (const x of [-8, 8]) B(g, '#b88b5e', 3, .8, 1, x, 0, 8);
  flowers(g, -14, 10, 28, 8, 26);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .3; tree(g, Math.cos(a) * 24, Math.sin(a) * 22, 1.1 + (i % 3) * .2, i % 3 === 1 ? 2 : (i % 4 === 0 ? 1 : 0)); }
  if (shrine) {
    for (const x of [-4, 4]) for (const z of [16, 24]) { B(g, '#bdb5a6', 1.4, 1.4, 1.4, x, 0, z); B(g, '#cfc8bb', .9, 1.6, .9, x, 1.4, z); B(g, '#bdb5a6', 1.8, .5, 1.8, x, 3, z); }
    for (let k = 0; k < 4; k++) B(g, '#d6cfc2', 8, .4, 1.4, 0, k * .4, 28 + k * 1.4);
  }
}
function river(g) {
  // 拱橋：沿本地 x 跨越，溪流沿本地 z
  const N = 12, span = 26, rise = 3.2;
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N;
    const x0 = -span / 2 + t0 * span, x1 = -span / 2 + t1 * span;
    const y0 = 1 + Math.sin(t0 * PI) * rise, y1 = 1 + Math.sin(t1 * PI) * rise;
    beam(g, '#f1e6d2', [x0, y0, 0], [x1, y1, 0], .01).scale.set(4.2, Math.hypot(x1 - x0, y1 - y0) + .1, .5);
    for (const z of [-2, 2]) beam(g, '#e2574c', [x0, y0 + 1.1, z], [x1, y1 + 1.1, z], .25);
    for (const z of [-2, 2]) B(g, '#e2574c', .25, 1.1, .25, x0, y0, z);
  }
  for (const x of [-15, 15]) { C(g, '#4a4f58', .18, 5, x, 0, 3, 6); S(g, SHARED.bulb, .6, x, 5.2, 3); }
  C(g, '#4aa8e8', .35, 1.2, -9, 0, 7, 8); S(g, '#f6d3b3', .35, -9, 1.5, 7);
}
function market(g) {
  // 依衛星圖：北區市場是一座深灰色多連坡頂的市場大棚（約 46×26 m），西側緊鄰南北向市場街，四周擠滿老街屋
  // 精緻化：連坡頂間的採光通風天窗、西側入口門框招牌、攤位棚架與吊燈、紅燈籠串、貨箱與機車
  const s = sub(g, 10, 0, 12, -.1);
  for (const x of [-21, -7, 7, 21]) for (const z of [-11, 0, 11]) B(s, '#9aa3ab', .7, 6.5, .7, x, 0, z);
  B(s, '#d8d4cc', 46, .2, 26);
  for (let i = 0; i < 4; i++) G(s, i % 2 ? '#5d636b' : '#4f555d', 7, 2.6, 47, 0, 6.5, -9.75 + i * 6.5, PI / 2);
  for (let i = 0; i < 4; i++) { B(s, '#cfe3ee', 46, .6, .9, 0, 9.1, -9.75 + i * 6.5); B(s, '#5d636b', 46.4, .25, 1.6, 0, 9.7, -9.75 + i * 6.5); } // 屋脊天窗
  for (const z of [-13.2, 13.2]) B(s, '#e9e4da', 46, 1.6, .3, 0, 5, z); // 簷下封板
  const fr = ['#ff7a59', '#ffd23f', '#7cc66a', '#e8473b', '#ffa94d'];
  for (let i = 0; i < 8; i++) for (const z of [-6, 6]) {
    B(s, '#fff7ea', 3.6, 1, 2.2, -18 + i * 5.2, 0, z); for (let k = 0; k < 3; k++) B(s, fr[(i + k) % 5], .9, .7, .9, -19.2 + i * 5.2 + k * 1.2, 1, z);
    B(s, '#c9c2b4', .12, 2.6, .12, -19.7 + i * 5.2, 0, z - 1); B(s, '#c9c2b4', .12, 2.6, .12, -16.3 + i * 5.2, 0, z - 1);
    B(s, fr[(i + 2) % 5], 3.8, .12, 2.4, -18 + i * 5.2, 2.6, z); S(s, '#fff3c4', .25, -18 + i * 5.2, 2.3, z); // 攤棚與吊燈
  }
  for (let i = 0; i < 6; i++) B(s, ['#2d6fa8', '#e8473b', '#3fae6a'][i % 3], .9, .55, .7, -20 + i * 7.5, 0, 0); // 塑膠貨箱
  // 西側入口門框與招牌
  B(s, '#e9e4da', .8, 6.2, 1, -23.4, 0, -4); B(s, '#e9e4da', .8, 6.2, 1, -23.4, 0, 4); B(s, '#2d5c8a', 1, 1.6, 9, -23.4, 5, 0);
  sign(s, '北區市場', 8, 1.6, -23.95, 5.8, 0, '#ffffff', '#2d5c8a', -PI / 2);
  for (let z = -12; z <= 12; z += 2) lantern(s, -23.6, 6.9, z, .35); // 紅燈籠串
  // 西側市場街攤位遮陽棚
  const aw = ['#e8473b', '#ffd23f', '#3fa7e8', '#5ccf6a'];
  for (let i = 0; i < 8; i++) { const a = add(s, BOXC, aw[i % 4], -28, 3, -24 + i * 7, 3, .2, 6); a.rotation.z = .25; B(s, '#fff7ea', 2, .9, 4, -28.6, 0, -24 + i * 7); }
  const pc = ['#ff7a59', '#4aa8e8', '#ffcf4a', '#3fae6a'];
  for (let i = 0; i < 10; i++) person(s, -18 + i * 3.6, (i % 2 ? 1 : -1) * 1.5, pc[i % 4]);
  for (let i = 0; i < 6; i++) person(s, -31, -20 + i * 7, pc[(i + 1) % 4]);
  for (let i = 0; i < 5; i++) { const z = 15 + i * 1.6; B(s, pc[i % 4], .6, .8, 1.8, -20 + i * 1.4, .3, z); C(s, '#222', .35, .2, -20 + i * 1.4, .1, z - .7, 8); } // 機車
  C(s, '#ffffff', 2.2, .3, 0, 9.6, 0, 16); S(s, '#f3e2bc', 1.8, 0, 10.3, 0, .55); S(s, '#cc4a2e', 1.2, 0, 11.1, 0, .3);
}
function sugar(g) {
  // 依衛星圖：樹蔭下一組小型日式平房（約順時針轉 10°）——西北灰瓦屋、淺綠鐵皮屋、中央灰屋、紅褐屋頂冰店、南側淺綠屋，西側白色陽傘座位區
  // 精緻化：冰店點餐窗口與價目板、紅白條紋雨棚、排隊人潮、戶外桌椅、冰棒造型立牌、腳踏車
  const s = sub(g, 0, 0, 0, -.17);
  const hut = (x, z, w, d, wall, roof, h = 3.6) => {
    B(s, wall, w, h, d, x, 0, z); G(s, roof, d + 1.2, 2.4, w + 1.2, x, h, z, PI / 2);
    B(s, '#8a7a66', w + .1, .5, d + .1, x, 0, z); // 腰牆
    for (let u = -w / 2 + 2; u <= w / 2 - 2; u += 3) B(s, '#5d7186', 1.4, 1.2, .12, x + u, 1.6, z + d / 2 + .02);
  };
  hut(-20, -14, 14, 8, '#efe6d4', '#5f646d');
  hut(-22, -6, 15, 8, '#f3ecdc', '#a9cfa2');
  hut(-9, -3, 11, 8, '#efe6d4', '#7d838b'); hut(3, -3, 11, 8, '#f6f0e2', '#c9c6bd');
  hut(-2, 6.5, 15, 10, '#ffffff', '#8b5546', 4);
  hut(-5, 15, 12, 8, '#f3ecdc', '#b9d6b0');
  // 冰店正面：點餐窗口、價目板、紅白條紋雨棚
  B(s, '#2d4250', 6, 1.6, .15, -2, 1.3, 11.55); B(s, '#d9c7a3', 6.6, .3, .8, -2, 1.1, 11.9);
  for (const [x, c] of [[-6.8, '#ffe36b'], [2.8, '#ff9fb2']]) B(s, c, 2.2, 1.6, .12, x, 1.4, 11.6); // 價目板
  for (let i = 0; i < 7; i++) { const a = add(s, BOXC, i % 2 ? '#ffffff' : '#e8473b', -7.4 + i * 1.8, 3.8, 12.2, 1.8, .25, 2.4); a.rotation.x = .3; }
  sign(s, '糖廠冰店', 6, 1.4, -2, 2.6, 11.65, '#ffffff', '#2d6fa8');
  B(s, '#e8c48a', .6, 3, .6, 6, 3.6, 13); add(s, BOXC, '#ff9fb2', 6, 8.4, 13, 2.6, 3.8, 1); B(s, '#7a4a33', 2.7, 1.2, 1.1, 6, 9.3, 13);
  B(s, '#e8c48a', .4, 1.6, .4, 9, 0, 14); add(s, BOXC, '#ffe36b', 9, 2.6, 14, 1.4, 2, .5); // 冰棒造型立牌
  const pc = ['#ff7a59', '#4aa8e8', '#ffcf4a', '#3fae6a', '#b48cff'];
  for (let i = 0; i < 4; i++) person(s, 1.6 + i * 1.1, 12.4 + (i % 2) * .4, pc[i % 5]); // 排隊人潮（冰店正面東段，南側小屋前）
  for (const [x, z] of [[-36, 1], [-31, 6], [-36, 10], [-30, -1]]) {
    C(g, '#ffffff', .1, 2.4, x, 0, z, 6); K(g, '#ffffff', 1.8, .9, x, 2.2, z, 8); C(g, '#c99a6a', .7, .8, x, 0, z, 10);
    for (const [dx, dz] of [[1.1, 0], [-1.1, 0], [0, 1.1]]) C(g, '#e8473b', .3, .45, x + dx, 0, z + dz, 8); // 塑膠椅
  }
  for (let i = 0; i < 3; i++) { const x = 10 + i * 1.2; C(g, '#333', .45, .1, x, .45, 18, 10).rotation.x = PI / 2; B(g, ['#2d6fa8', '#e8473b', '#3fae6a'][i], .15, .5, 1.6, x, .5, 18); } // 腳踏車
  for (const [x, z, sc] of [[-12, -24, 1.6], [6, -22, 1.8], [-34, -16, 1.4], [-18, 16, 1.6], [20, 8, 1.4], [16, 22, 1.3]]) tree(g, x, z, sc, 0);
}
function craft(g) {
  // 依衛星圖：兩棟平行的日式木造宿舍，紅瓦四坡頂，長軸東偏南約 11°，中間隔一條小巷與庭院
  for (const [x, z] of [[-2, -2], [-7, 16]]) {
    const s = sub(g, x, 0, z, -.19);
    B(s, '#a5a9ad', 28, .6, 14);
    B(s, '#f1e6cf', 26, 3.6, 12, 0, .6, 0); B(s, '#7b5a3e', 26.1, 1.2, 12.1, 0, .6, 0);
    for (let i = -11; i <= 11; i += 3.2) for (const k of [-1, 1]) B(s, '#5d7186', 1.8, 1.4, .2, i, 2.2, k * 6.02);
    P(s, '#a64b3c', 28.6, 4, 14.6, 0, 4.2, 0); B(s, '#8d3f33', 10, .5, 1, 0, 8, 0);
    B(s, '#6d4c33', 2, 2.5, .2, 0, .6, 6.05);
    const noren = ['#2d5c8a', '#c2452d', '#3f8f6b', '#e9a23b'];
    for (let i = 0; i < 4; i++) B(s, noren[i], 2.4, 1, .12, -9 + i * 6, 2, 6.12);
  }
  for (const [x, z] of [[14, 30], [-20, 6], [16, -14], [-18, 26]]) tree(g, x, z, 1.1, 0);
  sign(g, '屏東縣職人町', 8, 1.6, -8, 3, 25.5);
}

// ---------------- 阿緱糖廠辦公廳舍（依衛星空拍量測配置）----------------
// 區內座標：x 沿建築群長軸（實際方位約東偏南 17°），z 朝南；單位公尺
// 以兩端點（世界座標：x 向東、z 向南，單位公尺）放置一條長形量體
function seg(g, x1, z1, x2, z2) {
  const L = Math.hypot(x2 - x1, z2 - z1);
  return [sub(g, (x1 + x2) / 2, 0, (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1)), L];
}
function officeHall(g, x1, z1, x2, z2, W, o = {}) {
  const { h = 4.2, roof = '#50565e', wall = '#f1e8d4', step = 3.4, rh = 3 } = o;
  const [s, L] = seg(g, x1, z1, x2, z2);
  B(s, '#9c958a', L + .8, .7, W + .8);
  B(s, wall, L, h, W, 0, .7, 0);
  B(s, '#8a6a4c', L + .06, .5, W + .06, 0, .7, 0); // 腰板
  for (let x = -L / 2 + step / 2 + .6; x < L / 2 - 1; x += step) for (const k of [-1, 1]) {
    B(s, '#6b4a32', 1.9, 2.3, .18, x, 1.8, k * (W / 2 + .02));
    add(s, BOX, SHARED.glass, x, 2.0, k * (W / 2 + .1), 1.5, 1.9, .1);
    B(s, '#6b4a32', .12, 1.9, .14, x, 2.0, k * (W / 2 + .13));
  }
  B(s, '#e2d8c2', L + 1.2, .35, W + 1.2, 0, .7 + h, 0); // 簷口
  {
    G(s, roof, W + 1.6, rh, L + 1.6, 0, 1.05 + h, 0, PI / 2);
    for (const k of [-1, 1]) G(s, wall, W, rh * .82, .2, k * (L / 2 + .05), 1.05 + h, 0, PI / 2); // 山牆
  }
  return [s, L];
}
// 有頂走廊／雨庇（淺色鐵皮或深色瓦頂）
function walkway(g, x1, z1, x2, z2, W, c = '#d5dad5', h = 3.2) {
  const [s, L] = seg(g, x1, z1, x2, z2);
  B(s, '#b9b3a6', L, .25, W);
  B(s, c, L + .3, .35, W + .5, 0, h, 0);
  for (let x = -L / 2 + .3; x <= L / 2; x += 3) for (const k of [-1, 1]) B(s, '#7b5a3e', .28, h, .28, x, 0, k * (W / 2 - .1));
  return s;
}
function lawn(g, x, z, w, d, ang) { B(sub(g, x, 0, z, -ang * PI / 180), '#93c26a', w, .22, d); }
// 依 Google Earth 正射空拍（2026/10/4 影像，朝向 197.83°、以座標位移校正比例約 0.26 m/px）逐棟量測
// 三棟主屋彼此平行，長軸東偏北 17.8°；座標為世界座標（x 向東、z 向南，公尺）
const SA = 17.83; // 長軸方位
function sugaroffice(g) {
  const T = SA * PI / 180;
  const at = (u, v) => [u * Math.cos(T) - v * Math.sin(T), u * Math.sin(T) + v * Math.cos(T)];
  { const [x, z] = at(-1.5, 7.5); B(sub(g, x, 0, z, -T), '#cbbd98', 163, .12, 95); } // 廠區地面
  // 中庭草地
  for (const [u, v, w, d] of [[-56, -1, 24, 11], [-27, -1, 26, 11], [6, 4, 27, 11], [43, 6, 27, 11], [-54, 21, 22, 9], [-36, 22, 12, 9]]) {
    const [x, z] = at(u, v); lawn(g, x, z, w, d, SA);
  }
  flowers(g, -62, -6, 14, 6, 16); flowers(g, 30, 8, 16, 5, 16);
  // 1 號棟（西北長屋，1938 上棟，加強磚造）＋西端淺色附屬屋＋北側中段玄關
  const [a1] = officeHall(g, -67.4, -31.4, -12.8, -13.8, 10, { h: 4.6 });
  B(a1, '#9c958a', 7, .7, 5.2, 0, 0, -7.4); B(a1, '#f6efdf', 6.3, 4.2, 4.7, 0, .7, -7.4);
  B(a1, '#6b4a32', 2.4, 3, .2, 0, .7, -9.8); G(a1, '#50565e', 7.6, 2.4, 6.2, 0, 4.9, -7.8);
  officeHall(g, -73.4, -33.3, -67.4, -31.4, 10, { h: 4.2, roof: '#b4b9b6' });
  // 2 號棟（東北長屋）＋東、中、西三道翼廊與南側廊圍出兩座中庭
  officeHall(g, 12.7, -5.1, 71.8, 13.9, 10.4, { roof: '#4c5259' });
  walkway(g, 68, 19.1, 62.9, 34.9, 4, '#5a6068');
  walkway(g, 42.7, 10.9, 37.6, 26.7, 3.2, '#d6dbd5');
  walkway(g, 12.6, 1.2, 7.5, 17, 3.4, '#5a6068');
  walkway(g, 19.8, 22.7, 64.4, 37, 3.2, '#d6dbd5');
  // 3、4 號棟（南排長屋：東半 3 號先建、西半 4 號後接）＋南側淺色雨庇
  officeHall(g, -47.2, 4.5, -20.8, 12.9, 7, { roof: '#545a61' });
  officeHall(g, -73.5, -4, -47.2, 4.5, 7, { roof: '#454b52', wall: '#ece2cc' });
  walkway(g, -49.4, 9.8, -23.1, 18.3, 2.6, '#e4e7e2', 3);
  walkway(g, -74.9, 2.2, -52.6, 9.4, 2.6, '#e4e7e2', 3);
  // 連通廊：1↔3/4 號棟、3 號棟→2 號棟、往南後棟、5 號棟→中央走廊
  walkway(g, -42.4, -17.2, -47.8, -.2, 3.2, '#5a6068');
  walkway(g, -19.5, 8.9, 20.1, 21.7, 2.6, '#5a6068');
  walkway(g, -51.2, 10.3, -58.7, 33.7, 3.2, '#e4e7e2', 3);
  walkway(g, -3, -20.5, -1.5, 14.5, 3.2, '#5a6068');
  // 5 號棟：唯一二層樓，與翼廊同向；閣樓高窗、東側白色雨庇、東牆旋梯
  const [f] = officeHall(g, -.5, -41.7, -6.5, -22.9, 7.2, { h: 7.4, step: 3.6, rh: 3.2 });
  for (let x = -8; x <= 8; x += 4) for (const k of [-1, 1]) {
    B(f, '#50565e', 2.4, .2, 1, x, 4.3, k * 4.1); add(f, BOX, SHARED.glass, x, 5.1, k * 3.66, 1.2, .8, .1);
  }
  walkway(g, 5.1, -38.5, -.5, -20.9, 3.7, '#f2f2ee', 3.4);
  for (let i = 0; i < 12; i++) { const a = i * .55; B(f, '#7b5a3e', 1.6, .2, .6, -8.6 + Math.cos(a) * 1.2, .7 + i * .55, -5.2 + Math.sin(a) * 1.2, -a); }
  C(f, '#7b5a3e', .15, 7.4, -8.6, .7, -5.2);
  // 2 號棟北側長方形水池（中央噴泉）
  const [pd, pl] = seg(g, 33.6, -11.6, 66.7, -1);
  B(pd, '#d8d2c4', pl + 1, .5, 5.6); add(pd, BOX, SHARED.water, 0, .5, 0, pl - 1, .12, 3.6);
  B(pd, '#bfb8a8', 1.4, 1.2, 1.4, 0, .5, 0); S(pd, '#ffffff', .45, 0, 1.9, 0);
  // 1 號棟前：圓形草坪＋環狀車道、西側半圓花園
  add(g, CYL(40), '#6f7378', -34.5, 0, -40.7, 17, .16, 17);
  add(g, CYL(40), '#93c26a', -34.5, 0, -40.7, 12.6, .3, 12.6);
  add(g, CYL(32), '#6f7378', -60.6, 0, -36.9, 12, .16, 12);
  add(g, CYL(32), '#93c26a', -60.6, 0, -36.9, 9.2, .3, 9.2);
  flowers(g, -40, -46, 10, 8, 20);
  // 後棟（南側）：淺色鐵皮屋頂兩棟、西南深灰屋頂一棟、涼棚與小屋
  officeHall(g, -55.8, 29.9, -29.5, 38.4, 8, { h: 3.6, roof: '#b7bdb5', wall: '#e9e4d8' });
  officeHall(g, -25.2, 29.2, -2.6, 36.5, 9, { h: 3.6, roof: '#b9beb9', wall: '#e9e4d8' });
  { const [x, z] = at(-3, 40.5); B(sub(g, x, 0, z, -T), '#e9e4d8', 10, 3, 4); G(sub(g, x, 3, z, -T), '#62686e', 4.8, 1.4, 11, 0, 0, 0, PI / 2); }
  officeHall(g, -91.7, 16.7, -75.4, 21.9, 10, { h: 3.8, roof: '#62676c', wall: '#e9e4d8' });
  { const [s1] = seg(g, .5, 20.6, 6.5, 22.9); B(s1, '#efe9dc', 6.5, 3, 6); B(s1, '#d6d9d3', 7.6, .3, 7.2, 0, 3, 0); }
  { const [s2] = seg(g, -19.6, 16.9, -13.6, 18.9); B(s2, '#e9e4d8', 6, 3, 5.5); G(s2, '#4c5259', 6.5, 1.6, 7, 0, 3, 0, PI / 2); }
  { const [s3] = seg(g, -53.5, -57.6, -48.9, -56.1); B(s3, '#ece7dc', 4.8, 2.8, 4); G(s3, '#8d9497', 4.8, 1.2, 5.6, 0, 2.8, 0, PI / 2); } // 入口警衛亭
  // 樹：中庭老樹、前庭、北側道路的椰子樹列
  for (const [x, z, sc] of [[-16, -33, 1.6], [-11, -27, 1.4], [2, -8, 1.6], [6, -30, 1.3], [-30, -4, 1.2], [-58, 0, 1.1], [30, 12, 1.1],
    [56, 21, 1.2], [-40, 24, 1.1], [-14, 2, 1.4], [-34.5, -40.7, 1.3], [80, 4, 1.4], [24, -18, 1.3], [-62, 26, 1.2], [-20, 44, 1.3]]) tree(g, x, z, sc, 0);
  for (const [x, z] of [[59.9, -15.9], [50.1, -19.9], [40.1, -23.4], [30.3, -27.1], [18.8, -25.8], [70, -12]]) tree(g, x, z, 1, 1);
  sign(g, '阿緱糖廠辦公廳舍', 9, 1.6, -45, 2.4, -55, '#fff6df', '#5b3a24', -T);
  for (const k of [-1, 1]) B(sub(g, -45, 0, -55, -T), '#6b4a32', .4, 2.4, .4, k * 4, 0, 0);
  person(g, -38, -36, '#3f8f6b'); person(g, -40, -8, '#e9a23b'); person(g, 40, 18, '#2d5c8a'); person(g, 50, -10, '#c2452d');
}

// ---------------- 屏東糖廠文物館（依 Google Earth 正射空拍量測，北朝上，比例以位移法校正）----------------
function sugarmuseum(g) {
  { const [p] = seg(g, -19, -5, 28, 5); B(p, '#cfc6ae', 52, .12, 36); } // 園區地面
  // 文物館主屋：深灰瓦兩坡屋頂的日式木造平房（南北向），南側入口
  const [m] = officeHall(g, 1.5, -7.1, -1.4, 7.2, 7.2, { h: 4, roof: '#4f545b', wall: '#efe4cc', step: 3 });
  B(m, '#8a5a3a', .2, 3, 2.2, 7.32, .7, 0); // 南側木門
  for (const k of [-1, 1]) B(m, '#8a5a3a', .3, 4, .3, 9.6, .7, k * 2.6); // 入口簷柱
  G(m, '#4f545b', 6.6, 1.4, 3.4, 8.6, 4.7, 0, PI / 2);
  // 東側白色平頂附屋（北半部深灰瓦）
  { const [s2] = seg(g, 8.1, 0, 8.1, 12); B(s2, '#9c958a', 12.6, .5, 10.4); B(s2, '#f4f1ea', 12, 3.4, 9.8, 0, .5, 0); B(s2, '#e2ded4', 12.4, .3, 10.2, 0, 3.9, 0);
    for (let x = -4; x <= 4; x += 4) add(s2, BOX, SHARED.glass, x, 2, 4.95, 1.4, 1.5, .1); }
  officeHall(g, 3.9, 2.7, 13.5, 2.7, 4, { h: 3.6, roof: '#50565e', step: 3.2, rh: 1.8 });
  // 東側淺綠色鐵皮屋頂展示棚
  officeHall(g, 20.4, -1.2, 18.2, 13.5, 10.8, { h: 4.6, roof: '#a9c7b0', wall: '#f1ede2', step: 3.2 });
  // 西側深灰瓦大屋（含東側小附屋）
  officeHall(g, -12, -13.3, -15.5, 3.1, 11, { h: 4.4, roof: '#5a5e63', step: 3.4 });
  { const [s3] = seg(g, -6.9, -3.9, -6.9, 1.2); B(s3, '#e9e4d8', 5.1, 3, 4.2); B(s3, '#cfd3cd', 5.6, .3, 4.8, 0, 3, 0); }
  // 前庭：甘蔗叢、糖袋、招牌
  for (let i = 0; i < 6; i++) { const x = -3 + i * .8; C(g, '#7aa33a', .12, 3.2 + (i % 3) * .4, x, 0, 11.4, 6); S(g, '#8cc94f', .5, x, 3.4 + (i % 3) * .4, 11.4); }
  for (const [x, z] of [[2.5, 11.4], [3.6, 11.2], [3, 12.2]]) S(g, '#f2ead6', .6, x, .5, z, .8);
  sign(g, '屏東糖廠文物館', 7, 1.4, -1, 2.2, 15.4, '#fff6df', '#5b3a24');
  for (const k of [-1, 1]) B(g, '#6b4a32', .35, 2.2, .35, -1 + k * 3, 0, 15.4);
  for (const [x, z, sc] of [[-24, 9, 1.3], [26, 14, 1.1], [-22, -17, 1.2], [12, -14, 1.4]]) tree(g, x, z, sc, 0);
  person(g, 1, 13, '#e9a23b'); person(g, -6, 11, '#2d5c8a');
}

// ---------------- 萬年溪景觀橋（牛軛橋）：人行＋單車陸橋 ----------------
// 以兩點之間放一塊有坡度的板（a、b 為 [x, y, z]），w 為寬、t 為厚，沿 a→b 方向
function slab(g, c, a, b, w, t) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz);
  const m = add(g, BOXC, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.hypot(h, dy) + .06, t, w);
  m.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, h), 'YZX');
  return m;
}
// 把群組內同材質的網格合併成一個（零件很多的模型用，減少繪製次數）；有貼圖的招牌不合併
function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), groups = new Map(), drop = [];
  root.traverse(o => {
    if (!o.isMesh || o.material.map) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(geo); drop.push(o);
  });
  for (const o of drop) o.parent.remove(o);
  for (const [mat, list] of groups) {
    const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; root.add(m);
    for (const geo of list) geo.dispose();
  }
}
function luanTree(g, x, z, s = 1, k = 0) { // 溪畔的台灣欒樹：金黃花與紅褐蒴果
  C(g, '#8a6446', .35 * s, 3.2 * s, x, 0, z, 6);
  add(g, ICO, ['#e9b949', '#d9783f', '#c9a54a'][k % 3], x, 4.6 * s, z, 2.8 * s, 2.4 * s, 2.8 * s);
  add(g, ICO, '#6aa84f', x + .8 * s, 3.9 * s, z - .5 * s, 1.8 * s, 1.5 * s, 1.8 * s);
}
function willow(g, x, z, s = 1) { // 垂柳
  C(g, '#7a5a3e', .3 * s, 3.6 * s, x, 0, z, 6);
  add(g, ICO, '#9cc96b', x, 4.6 * s, z, 2.4 * s, 1.6 * s, 2.4 * s);
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; C(g, '#a9d27a', .38 * s, 3 * s, x + Math.cos(a) * 1.9 * s, 1.6 * s, z + Math.sin(a) * 1.9 * s, 5); }
}
// 景觀橋專用材質：平滑光影的白鋼、沿曲線拉出的斷面（頂點色）、半透明玻璃欄板與網格頂棚
const BR_WHITE = new THREE.MeshLambertMaterial({ color: '#f7f8f9' });
const BR_VC = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const BR_GLASS = new THREE.MeshLambertMaterial({ color: '#d8ecf3', transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false });
const WING_SKIN = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false });
const ROD = new THREE.CylinderGeometry(.7, 1, 1, 10).translate(0, .5, 0);
// 由 a 往 b 的錐形圓柱（底半徑 r、頂端收細）
function rod(g, a, b, r, m = BR_WHITE) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  const o = new THREE.Mesh(ROD, m); o.position.copy(A); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L));
  o.scale.set(r, L, r); g.add(o); return o;
}
function tube(g, pts, r, m = BR_WHITE, closed = false, seg = 48) {
  return add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 4, closed), m, 0, 0, 0, 1, 1, 1);
}
// 格點曲面 → 幾何（補上 uv 讓合併時屬性一致）
function gridGeo(pos, nu, nv, col) {
  const idx = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  if (col) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
// 沿曲線拉出斷面：frame(u) 給中心點與橫向單位向量，prof(u) 給各段斷面 [{pts:[[橫向, 高], …], c 顏色 或 m 材質}]
function sweep(g, N, frame, prof) {
  const F = [], Pr = [];
  for (let i = 0; i <= N; i++) { F.push(frame(i / N)); Pr.push(prof(i / N)); }
  Pr[0].forEach((sg, si) => {
    const n = sg.pts.length, pos = [], col = sg.m ? null : [], c = new THREE.Color(sg.c || '#ffffff');
    for (let i = 0; i <= N; i++) for (const [o, y] of Pr[i][si].pts) {
      const f = F[i]; pos.push(f.x + f.nx * o, f.y + y, f.z + f.nz * o); if (col) col.push(c.r, c.g, c.b);
    }
    const m = new THREE.Mesh(gridGeo(pos, N, n - 1, col), sg.m || BR_VC); m.castShadow = m.receiveShadow = true; g.add(m);
  });
}
// 牛角形網格羽翼：中心 c、平面方向角 yaw、仰角 pitch；長 L、寬 W、厚 T，bend 是兩端上翹量
// 外形為兩端尖細的梭形殼，白色鋼管斜向交織成菱形網格，加上周邊框、橫向肋環、底部主骨與頂部藍白光帶
function horn(g, c, yaw, pitch, L, W, T, bend) {
  const w = sub(g, c[0], c[1], c[2], yaw), q = sub(w); q.rotation.z = pitch;
  const P = (s, th, k = 1) => {
    const r = Math.pow(Math.max(0, 1 - s * s), .6) * k;
    return new THREE.Vector3(s * L / 2, bend * s * s + Math.sin(th) * T / 2 * r, Math.cos(th) * W / 2 * r);
  };
  const nu = 40, nv = 20, pos = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const v = P(-1 + 2 * i / nu, j / nv * PI * 2); pos.push(v.x, v.y, v.z); }
  add(q, gridGeo(pos, nu, nv), WING_SKIN, 0, 0, 0, 1, 1, 1);
  const K = 9, line = f => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(f(-.985 + 1.97 * i / 40)); return pts; };
  for (let k = 0; k < K; k++) for (const d of [-1, 1]) tube(q, line(s => P(s, k / K * PI * 2 + d * s * PI * 1.7, 1.02)), .055);
  for (const s0 of [-.72, -.45, -.18, .18, .45, .72]) { const pts = []; for (let j = 0; j < 16; j++) pts.push(P(s0, j / 16 * PI * 2, 1.03)); tube(q, pts, .09, SHARED.ledViolet, true, 32); }
  for (const th of [0, PI]) tube(q, line(s => P(s, th, 1.04)), .13); // 兩側周邊框
  tube(q, line(s => P(s * .88, -PI / 2, 1.04)), .24); // 底部主骨
  tube(q, line(s => P(s * .82, PI / 2, 1.05)), .1, SHARED.ledBlue); // 頂部光帶
  return { q, keel: s => P(s, -PI / 2, 1.04) };
}
// 依 Google 地圖定位（22.66498, 120.48359）與實景照片、空拍照重建：
// 一條連續彎曲的橋面（全長約 255 m、寬約 3～8 m）。西端從勞工公園白色大樓（勞動暨青年發展處）
// 西南側繞出，斜跨自由路與萬年溪，再越過自立路，彎進萬年公園以長緩坡落地；
// 溪的上方立著兩片白色網格編織的梭形「羽翼」頂棚（一片高高上翹、一片較平），俯瞰像牛軛／一對牛角。
// 橋腹是銀灰色縱向分條的船殼狀，橋面紅褐色鋪面、白色欄杆，橋墩為成束斜張的白色細柱。
// 本地座標：x 沿萬年溪往東北（方位約 62°），z 往東南（溪 → 自立路 → 萬年公園），單位公尺；
// 溪心約 z = -4，自由路 z ≈ -40～-18，自立路 z ≈ 15～28
function yokebridge(g) {
  const s = sub(g, 0, 0, 0, .4964); // 本地 x 轉到萬年溪下游方向
  const P = [[20, -106], [10, -106], [3, -96], [4, -78], [8, -55], [5, -30], [0, -4], [-2, 22], [0, 46], [8, 70], [22, 95], [40, 118]];
  const curve = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const L = curve.getLength();
  const uOf = ([x, z]) => { let bu = 0, bd = 1e9; for (let i = 0; i <= 400; i++) { const p = curve.getPointAt(i / 400), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; bu = i / 400; } } return bu; };
  const uW = uOf([8, -55]), uC = uOf([0, -4]), uE = uOf([0, 46]);
  const H = 7.6, ease = v => v * v * (3 - 2 * v);
  const hAt = u => (u < uW ? H * ease(u / uW) : u > uE ? H * ease((1 - u) / (1 - uE)) : H) + .9 * Math.exp(-(((u - uC) / .12) ** 2)); // 溪上微拱
  const wAt = u => 3.4 + 4.6 * Math.exp(-(((u - uC) / .16) ** 2)); // 溪上最寬約 8 m
  const at = (u, o = 0, y = 0) => { // 沿橋 u（0 西端 → 1 東端）、橫向偏移 o（正值朝橋的右側）、垂直偏移 y
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    return [p.x - t.z * o, hAt(u) + y, p.z + t.x * o];
  };
  const ROAD = z => (z > -41 && z < -17) || (z > -12 && z < 4) || (z > 14 && z < 29); // 自由路、萬年溪、自立路
  // 橋身：沿曲線連續拉出的斷面——紅褐鋪面、白色緣石與微外傾的白色側板（側板中段一道 LED 光帶）、
  // 銀灰色縱向分條的船殼橋腹（底部光雕帶），兩側玻璃欄板與白色扶手
  const frame = u => { const p = curve.getPointAt(u), t = curve.getTangentAt(u); return { x: p.x, y: hAt(u), z: p.z, nx: -t.z, nz: t.x }; };
  const BELLY = [[1, -.62], [.86, -1.05], [.66, -1.42], [.4, -1.7], [.13, -1.86]];
  sweep(s, 200, frame, u => {
    const h = wAt(u) / 2, segs = [];
    for (const k of [-1, 1]) {
      segs.push({ c: '#f6f6f3', pts: [[k * (h - .35), .03], [k * (h - .35), .17], [k * h, .17], [k * (h + .08), -.2], [k * h, -.62]] }); // 緣石＋側板
      segs.push({ m: SHARED.ledPink, pts: [[k * (h + .1), -.25], [k * (h + .085), -.34]] }); // 側板光帶
      for (let i = 0; i < BELLY.length - 1; i++) segs.push({ c: i % 2 ? '#dfe3e7' : '#eef1f4', pts: [BELLY[i], BELLY[i + 1]].map(([o, y]) => [k * o * h, y]) });
      segs.push({ m: BR_GLASS, pts: [[k * (h - .16), .25], [k * (h - .16), 1.05]] }); // 玻璃欄板
      const o = k * (h - .16); // 扶手與下橫桿（方管）
      for (const y of [1.08, .17]) segs.push({ c: '#ffffff', pts: [[o - .07, y], [o + .07, y], [o + .07, y + .12], [o - .07, y + .12], [o - .07, y]] });
    }
    segs.push({ c: '#c4876f', pts: [[-(h - .35), .03], [h - .35, .03]] }); // 紅褐色鋪面
    segs.push({ m: SHARED.ledPink, pts: [[-.13 * h, -1.87], [.13 * h, -1.87]] }); // 橋腹底部光雕
    return segs;
  });
  const N = Math.round(L / 2), foot = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, w = wAt(u), t = curve.getTangentAt(u), ry = Math.atan2(-t.z, t.x);
    foot.push(at(u));
    for (const k of [-1, 1]) { const p = at(u, k * (w / 2 - .16)); B(s, '#ffffff', .1, 1.15, .1, p[0], p[1] + .1, p[2], ry); } // 欄杆立柱
    if (i % 2 === 0 && i > 2 && i < N - 2) { const p = at(u, 0, .04); B(s, '#f4ede1', 1.6, .03, .14, p[0], p[1], p[2], ry); } // 中央分隔虛線
    if (i % 9 === 4) { // 路燈（橋的左側，弧形燈臂）
      const q = at(u, -(w / 2 + .05)), r = at(u, -(w / 2 - .9), 3.7);
      rod(s, q, [q[0], q[1] + 3.6, q[2]], .09); rod(s, [q[0], q[1] + 3.5, q[2]], r, .05);
      S(s, SHARED.bulb, .28, r[0], r[1] - .1, r[2]);
    }
    // 成束斜張的白色錐形細柱（避開道路與溪面）
    const p = at(u), hh = p[1];
    if (i % 12 === 6 && hh > 2 && !ROAD(p[2])) {
      for (const k of [-1, 0, 1]) rod(s, [p[0] + t.x * k * 1.8 - t.z * k * .8, 0, p[2] + t.z * k * 1.8 + t.x * k * .8], [p[0] - t.z * k * .4, hh - 1.75, p[2] + t.x * k * .4], .26);
      C(s, '#e6e2da', 1.6, .25, p[0], 0, p[2], 12); // 墩座
    }
  }
  // 溪岸兩側的主墩束（照片中在溪岸與路邊）＋向上打光的全彩投光燈
  for (const z of [-14.5, 6.5]) {
    const u = uOf([z < 0 ? 1.5 : -1, z]), p = at(u);
    C(s, '#e6e2da', 3, .3, p[0], 0, p[2], 14);
    for (const [dx, dz] of [[-2.2, -1], [2.2, -1], [-1.2, 1.6], [1.2, 1.6]]) {
      rod(s, [p[0] + dx, 0, p[2] + dz], [p[0] + dx * .25, p[1] - 1.75, p[2] + dz * .25], .36);
      B(s, SHARED.ledBlue, .5, .3, .5, p[0] + dx * 1.3, .2, p[2] + dz * 1.3);
    }
  }
  // 兩片牛角形網格羽翼頂棚：西側一片高高上翹（指向勞工公園大樓），東側一片較平（沿溪往東北）
  {
    const y = hAt(uC);
    const a = horn(s, [5.5, y + 8.6, -16.6], 1.16, .4, 31, 7.8, 3.2, 2.2); // 往西北（自由路上方）上翹
    const b = horn(s, [-1.5, y + 5.6, 11.9], -1.671, .12, 27, 6.8, 2.7, 1.6); // 往東南（自立路方向）較平
    // V 形斜撐：從橋面兩側撐到羽翼底部主骨，主骨下加一顆白色節點
    const strut = (h, ss) => { g.updateMatrixWorld(true);
      for (const sv of ss) { const v = h.q.localToWorld(h.keel(sv)); s.worldToLocal(v);
        const uu = uOf([v.x, v.z]), base = at(uu), w = wAt(uu), t = curve.getTangentAt(uu);
        for (const k of [-1, 1]) rod(s, [base[0] - t.z * k * (w / 2 - .5), base[1] + .1, base[2] + t.x * k * (w / 2 - .5)], [v.x, v.y - .2, v.z], .26);
        S(s, '#ffffff', .45, v.x, v.y - .1, v.z); } };
    strut(a, [-.42, .34]); strut(b, [-.38, .4]);
  }
  // 兩端落地：西端在勞工公園大樓前廣場，東端在萬年公園
  add(s, BOX, '#ddd6c8', 30, 0, -57, 64, .14, 32); // 大樓前廣場鋪面
  { const e = at(1), t = curve.getTangentAt(1); C(s, '#d9cfbf', 6, .2, e[0] + t.x * 5, 0, e[2] + t.z * 5, 18); }
  { const e = at(0), t = curve.getTangentAt(0); C(s, '#d9cfbf', 5, .2, e[0] - t.x * 4, 0, e[2] - t.z * 4, 18);
    sign(s, '萬年溪景觀橋', 7, 1.4, e[0] - t.x * 9, 2.3, e[2] - t.z * 9, '#ffffff', '#3a6ea5', Math.atan2(-t.x, -t.z));
  }
  // 萬年公園：彎曲步道、白藍色球形雕塑、草坡上的樹
  for (let i = 0; i < 14; i++) { const a0 = -.3 + i * .16, a1 = a0 + .16, cx = 40, cz = 66, r = 26;
    slab(s, '#e3dccd', [cx + Math.cos(a0) * r, .02, cz + Math.sin(a0) * r * .7], [cx + Math.cos(a1) * r, .02, cz + Math.sin(a1) * r * .7], 2.2, .08); }
  S(s, '#ffffff', 1.8, -12, 1.9, 42); add(s, CYL(20), '#4aa3e0', -12, 1.6, 42, 1.85, .5, 1.85); C(s, '#d8d2c6', 1.2, .3, -12, 0, 42, 12);
  for (const [x, z, sc, ty] of [[30, 40, 1.3, 0], [55, 52, 1.5, 0], [62, 80, 1.4, 2], [45, 100, 1.2, 0], [10, 60, 1.2, 2], [70, 110, 1.4, 0], [-5, 82, 1.1, 0]]) tree(s, x, z, sc, ty);
  // 勞工公園側的紅瓦六角涼亭
  { const x = -24, z = -64; C(s, '#d8d2c6', 3.4, .5, x, 0, z, 6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; C(s, '#b33a2c', .2, 3, x + Math.cos(a) * 2.6, .5, z + Math.sin(a) * 2.6, 6); }
    K(s, '#c2452d', 4.2, 2, x, 3.5, z, 6); S(s, '#f6c445', .35, x, 5.6, z); }
  // 萬年溪：水岸綠帶、護欄、垂柳與欒樹（避開橋身）
  for (const z of [-10.2, 2.2]) B(s, '#5e9e4c', 150, .3, 2, 45, 0, z); // 水邊植被
  for (const z of [-12.2, 4.2]) for (let x = -28; x < 120; x += 4) { B(s, '#e9e6df', .25, 1, .25, x, 0, z); B(s, '#e9e6df', 4, .14, .14, x + 2, .95, z); }
  const clear = (x, z) => foot.every(p => Math.hypot(p[0] - x, p[2] - z) > 7) && Math.hypot(x - 2, z + 2) > 20;
  let k = 0;
  for (let x = -24; x <= 140; x += 8) for (const z of [-15, 7.5]) {
    const xx = x + (k % 3) * 1.5;
    if (clear(xx, z)) (k % 3 === 1 ? willow : luanTree)(s, xx, z, 1 + (k % 4) * .08, k);
    k++;
  }
  // 橋上的行人與騎單車的人
  for (const [u, o, c, bike] of [[.2, -1, '#e9a23b'], [.38, 1, '#2d5c8a', true], [.47, -1.8, '#ff9fb2'], [.5, -1.2, '#7a5cc2'], [.66, .9, '#3f8f6b', true], [.83, -.6, '#c2452d']]) {
    const p = at(u, o), t = curve.getTangentAt(u);
    const r = sub(s, p[0], p[1], p[2], Math.atan2(-t.z, t.x));
    if (bike) {
      for (const x of [-.65, .65]) add(r, SPH, '#333a40', x, .45, 0, .45, .45, .07);
      B(r, '#e2574c', 1.3, .12, .12, 0, .62, 0); B(r, '#e2574c', .12, .5, .12, -.15, .6, 0);
      C(r, c, .38, 1, -.15, 1.05, 0, 8); S(r, '#f6d3b3', .36, -.15, 2.35, 0);
    } else { C(r, c, .45, 1.3, 0, 0, 0, 8); S(r, '#f6d3b3', .42, 0, 1.65, 0); }
  }
  bake(g);
}

// ---------------- 校園：國立屏東大學 ----------------
function track(g, x, z, rx, rz, ry = 0) {
  const t = sub(g, x, 0, z, ry);
  add(t, CYL(32), '#d9674e', 0, 0, 0, rx, .3, rz);
  add(t, CYL(32), '#7cc66a', 0, .05, 0, rx - 5, .32, rz - 5);
  for (const k of [-1, 1]) B(t, '#ffffff', 1.2, .4, rz * 1.1, k * (rx - 9), .1, 0);
}
// ---------------- 國立屏東大學（民生校區）----------------
// 校舍輪廓取自 OpenStreetMap（scripts/build_ptu.py 產生 PTU）；樓層、配色為估計值，細節未逐棟對照空拍
// PTU-DATA-BEGIN
const PTU = [{"n":"五育樓","k":"main","lv":9,"p":[[-44.3,12.5],[-40.9,6.9],[-30.7,-9.8],[-11.4,-41.5],[-10.0,-43.7],[32.7,-18.7],[78.1,8.1],[77.0,10.2],[69.5,24.2],[59.2,43.4],[45.9,66.9],[40.6,63.6],[34.7,59.9],[11.6,44.7],[6.5,52.3],[-6.1,44.2],[-13.0,39.3],[-8.7,31.9],[-38.4,15.9]]},{"n":"民生校區禮堂","k":"hall","lv":2,"p":[[-105.9,-33.6],[-131.8,5.9],[-104.5,24.8],[-78.4,-16.5]]},{"n":"學生宿舍與餐廳","k":"dorm","lv":6,"p":[[203.6,-158.6],[177.5,-115.2],[158.9,-84.7],[133.2,-42.6],[120.5,-23.0],[166.2,2.8],[214.5,-80.9],[219.5,-87.3],[244.7,-132.4],[240.0,-135.3]]},{"n":"教學科技館","k":"teach","lv":6,"p":[[9.5,-93.0],[24.5,-117.8],[67.3,-92.2],[59.8,-79.9],[45.3,-88.6],[38.7,-92.6],[37.1,-89.3],[23.6,-97.4],[17.9,-88.0]]},{"n":"人文館","k":"teach","lv":5,"p":[[-10.3,-58.7],[-8.5,-61.4],[2.3,-78.8],[27.4,-63.7],[38.4,-57.9],[46.4,-53.2],[35.2,-36.1],[33.7,-33.8],[22.1,-40.3],[12.7,-45.7],[2.6,-51.4]]},{"n":"體育館","k":"gym","lv":2,"p":[[-82.9,-67.9],[-96.1,-48.5],[-82.6,-39.9],[-70.6,-32.3],[-66.3,-29.6],[-59.7,-40.3],[-53.3,-50.5]]},{"n":"小東樓","k":"house","lv":2,"p":[[124.8,-15.2],[142.2,-5.6],[162.3,5.5],[150.1,26.8],[132.0,16.4],[112.7,5.2]]},{"n":"民生校區警衛室","k":"guard","lv":1,"p":[[-46.2,158.2],[-55.1,152.7],[-57.3,152.7],[-59.7,157.9],[-49.5,163.8]]}];
// PTU-DATA-END
const PTU_STYLE = { // 牆色、女兒牆／屋頂色
  main: ['#ece7df', '#d6d0c6'], teach: ['#f3c88f', '#d9a45f'], gym: ['#eceef1', '#cfd4db'],
  hall: ['#eceef1', '#cfd4db'], dorm: ['#f3c98e', '#d8a566'], house: ['#f3c98e', '#d8a566'], guard: ['#f4eee4', '#8a6f5a'],
};
// 依校園平面圖：人文館粉紅、教學科技館／宿舍／小東樓為橘黃，禮堂與體育館白灰配藍窗
const PTU_NAME_STYLE = { 人文館: ['#f2b8bb', '#d98d96'] };
const PTU_WIN = { teach: '#6fa7cf', dorm: '#6fa7cf', house: '#6fa7cf', gym: '#4a95c0', hall: '#4a95c0', main: '#5d6b6f' };
function extrudePoly(g, pts, h, c, y0 = 0) {
  const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), M(c));
  m.position.y = y0; m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
// 五育樓：約 10 層，北側立面兩端各有一座 12 層方塔，中央山形屋頂搭綠色玻璃帷幕，樓前有灰瓦低矮側翼（依空拍照片）
// 正門立面取南側長邊（p10→p18，面向民生路）
function wuyu(g, b, sg, h, fh) {
  const [ax, az] = b.p[10], [bx, bz] = b.p[18], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  const nx = sg * dz / L, nz = -sg * dx / L, ry = Math.atan2(-dz, dx), zo = -sg; // zo：本地 +z 指向外側時為 1
  // 配色依實景空拍：淺米灰磁磚牆、密排小方窗、綠色玻璃帷幕、灰色人字屋頂門廳、粉灰石材基座
  const wall = '#ece7df', wallL = '#f3efe8', trim = '#f4f1eb', dk = '#5d6b6f', glassG = '#4ea486', base = '#b5a49a', roofG = '#8f9498', th = 11 * fh;
  const win4 = (k, w, d, n) => { // 方塔四面的小方窗
    for (let f = 1; f < n; f++) for (const [fx, fz, ar] of [[0, d / 2 + .06, 0], [0, -d / 2 - .06, 0], [w / 2 + .06, 0, 1], [-w / 2 - .06, 0, 1]])
      for (const t of [-.3, 0, .3]) B(k, dk, ar ? .12 : 1.5, 1.7, ar ? 1.5 : .12, fx + (ar ? 0 : t * w), f * fh + 1.2, fz + (ar ? t * d : 0));
  };
  for (const e of [0, 1]) { // 兩端方塔：東塔（右，e=0）最高；西塔（左，e=1）內側有整條綠色玻璃樓梯間
    const c = [ax + dx / L * (e ? L - 9 : 9) - nx * 9, az + dz / L * (e ? L - 9 : 9) - nz * 9];
    const k = sub(g, c[0], 0, c[1], ry), tH = e ? th - fh : th;
    B(k, wall, 17, tH, 17, 0, 0, 0); B(k, trim, 17.6, .7, 17.6, 0, tH, 0); win4(k, 17, 17, Math.round(tH / fh));
    B(k, base, 17.3, 4, 17.3, 0, 0, 0); // 基座石材
    if (e) { B(k, glassG, 4.2, tH - 4, .3, -6.4, 4, 8.65 * zo); B(k, trim, 4.8, .5, .5, -6.4, tH - .4, 8.6 * zo); }
    else for (let x = -2; x <= 2; x += 2) for (let y = 0; y < 3; y++) B(k, dk, 1.6, 1.6, .15, x, tH - 6 + y * 1.9, 8.6 * zo); // 塔頂方格窗
  }
  const m = sub(g, (ax + bx) / 2 + nx * .1, 0, (az + bz) / 2 + nz * .1, ry);
  // 中央主樓：比兩側略高，頂端山形牆；正面上段方形綠玻璃、中段綠色玻璃帷幕
  const coreH = h * 1.15, cz = -8 * zo, nf = Math.round(coreH / fh);
  B(m, wall, 44, coreH, 20, 0, 0, cz); B(m, trim, 44.6, .7, 20.6, 0, coreH, cz);
  G(m, wall, 20, 5, 20.4, 0, coreH + .7, cz); B(m, '#7c7466', .5, 4, .5, 0, coreH + 5, 2 * zo); // 山牆與避雷針
  for (let f = 4; f < nf; f++) for (let x = -20; x <= 20; x += 2.6) if (Math.abs(x) > 5) B(m, dk, 1.5, 1.8, .15, x, f * fh + 1.1, 2.1 * zo);
  B(m, glassG, 8.5, 6.5, .3, 0, coreH - 8, 2.15 * zo); B(m, trim, 9.3, .4, .5, 0, coreH - 1.4, 2.2 * zo);
  B(m, glassG, 8.5, coreH * .42, .3, 0, 14, 2.15 * zo); // 中段綠色玻璃帷幕
  for (let y = 14; y < 14 + coreH * .42; y += fh) B(m, '#d9efe4', 8.5, .18, .4, 0, y, 2.2 * zo);
  // 正門門廳：白牆＋灰色人字屋頂（山牆朝外），雨庇、雙柱與階梯，正對校門大道
  B(m, '#eeebe5', 15, 12, 12, 0, 0, 8 * zo); G(m, roofG, 16.4, 4.6, 13, 0, 12, 8 * zo);
  B(m, '#e2ddd3', 15.2, 1, 12.2, 0, 11.2, 8 * zo);
  for (let x = -5; x <= 5; x += 2) B(m, dk, 1.2, 1.4, .15, x, 9, 14.05 * zo);
  B(m, '#2f3b47', 6.5, 6, .3, 0, 0, 14.1 * zo); B(m, trim, 10, .5, 3.4, 0, 6, 15.6 * zo);
  for (const x of [-4.2, 4.2]) C(m, trim, .45, 6, x, 0, 16.8 * zo, 10);
  for (let n = 0; n < 4; n++) B(m, '#cdccc7', 14 - n * 1.2, .3, 1.4, 0, (3 - n) * .3, (17.8 + n * 1.3) * zo); // 階梯
  // 樓前圓形車道與草坪（五育路），往校門的大道
  add(m, CYL(48), '#e3e0d6', 0, 0, 31 * zo, 9.5, .1, 9.5); add(m, CYL(48), '#8cc063', 0, .1, 31 * zo, 6.6, .12, 6.6);
  B(m, '#b9b3a8', 8, .12, 42, 0, 0, 61 * zo);
  // 樓前低樓：東側（右）四層、每層白色遮陽板、屋頂綠色平台；西側（左）三層平頂
  const wing = (t, w, d) => sub(g, ax + dx * t + nx * (d / 2 + 1.5), 0, az + dz * t + nz * (d / 2 + 1.5), ry);
  const win = (k, w, d, n, f0 = 0) => { for (let f = f0; f < n; f++) for (let x = -w / 2 + 2; x <= w / 2 - 2; x += 2.6) B(k, dk, 1.5, 1.7, .15, x, f * 3.5 + 1.2, d / 2 * zo + .06 * zo); };
  const w1 = wing(.3, 24, 20);
  B(w1, wall, 24, 14, 20, 0, 0, 0); B(w1, base, 24.2, 3.4, 20.2, 0, 0, 0); win(w1, 24, 20, 4, 1);
  for (let f = 1; f < 4; f++) B(w1, trim, 24.4, .3, 1.3, 0, f * 3.5 + 3.1, 10.6 * zo); // 遮陽板
  B(w1, trim, 24.4, .7, 20.4, 0, 14, 0); B(w1, '#6fb35a', 21, .3, 17, 0, 14.6, 0); B(w1, trim, 24.4, 1, .3, 0, 14.7, 10 * zo);
  const e1 = wing(.7, 24, 16);
  B(e1, wallL, 24, 10.5, 16, 0, 0, 0); B(e1, base, 24.2, 3.2, 16.2, 0, 0, 0); win(e1, 24, 16, 3, 1);
  B(e1, trim, 24.5, .7, 16.5, 0, 10.5, 0); B(e1, '#e8dfb0', 8, .3, 6, -5, 11.2, 2 * zo); // 屋頂小平台
}
function university(g) {
  for (const b of PTU) {
    const [wall, roof] = PTU_NAME_STYLE[b.n] || PTU_STYLE[b.k], wc = PTU_WIN[b.k] || '#6c86a0', fh = b.k === 'gym' ? 7 : b.k === 'hall' ? 6.5 : b.k === 'main' ? 3.7 : 3.4, h = Math.max(3.2, b.lv * fh);
    extrudePoly(g, b.p, .5, '#b9b0a2');
    extrudePoly(g, b.p, h, wall);
    extrudePoly(g, b.p, .7, roof, h);
    // 窗帶：每條邊、每層一圈（依多邊形轉向決定外側）
    const A = b.p.reduce((s, [x, z], i) => { const [x2, z2] = b.p[(i + 1) % b.p.length]; return s + x * z2 - x2 * z; }, 0);
    const sg = A > 0 ? 1 : -1, n = b.p.length;
    for (let i = 0; i < n; i++) {
      const [x1, z1] = b.p[i], [x2, z2] = b.p[(i + 1) % n], dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
      if (L < 5) continue;
      const nx = sg * dz / L, nz = -sg * dx / L, ry = Math.atan2(-dz, dx), mx = (x1 + x2) / 2 + nx * .1, mz = (z1 + z2) / 2 + nz * .1;
      if (b.k === 'hall') { // 禮堂：高窗帶＋白色直欞（平面圖的垂直線條立面）
        B(g, wc, L - 2, h * .55, .15, mx, h * .2, mz, ry);
        for (let u = 1.5; u < L - 1; u += 2.6) B(g, '#f4f6f8', .8, h * .75, .45, x1 + dx / L * u + nx * .2, h * .1, z1 + dz / L * u + nz * .2, ry);
        continue;
      }
      if (b.k === 'gym') { B(g, wc, L - 2, 2.2, .15, mx, 3.5, mz, ry); B(g, wc, L - 2, 2.2, .15, mx, 10, mz, ry); continue; }
      const nf = Math.max(1, Math.round(b.lv));
      if (b.k === 'main') { // 五育樓：密排小方窗（實景），不畫連續窗帶
        for (let f = 1; f < nf; f++) for (let u = 1.6; u < L - 1.2; u += 2.6) B(g, wc, 1.5, 1.8, .15, x1 + dx / L * u + nx * .1, f * fh + 1.1, z1 + dz / L * u + nz * .1, ry);
        B(g, '#b5a49a', L, 3.6, .3, mx, 0, mz, ry); // 基座石材
        continue;
      }
      for (let f = 0; f < nf; f++) {
        B(g, wc, L - 1.6, 1.5, .15, mx, f * fh + 1.2 + (f ? 0 : .5), mz, ry);
        if (f > 0) B(g, '#faf6ee', L, .22, .45, mx + nx * .12, f * fh - .1 + .5, mz + nz * .12, ry);
      }
    }
    if (b.k === 'main') wuyu(g, b, sg, h, fh);
    if (b.k === 'dorm') { // 宿舍：平面圖中是高低錯落的橘黃色塊，沿長軸在屋頂加退縮樓層
      const [x0, z0] = [(b.p[0][0] + b.p[9][0]) / 2, (b.p[0][1] + b.p[9][1]) / 2], [x1, z1] = [(b.p[4][0] + b.p[5][0]) / 2, (b.p[4][1] + b.p[5][1]) / 2];
      const ar = Math.atan2(-(z1 - z0), x1 - x0);
      for (const [t, lv] of [[.2, 3], [.42, 5], [.64, 2], [.84, 4]]) {
        const cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
        B(g, wall, 30, lv * fh, 27, cx, h + .7, cz, ar); B(g, roof, 30.6, .7, 27.6, cx, h + .7 + lv * fh, cz, ar);
        for (let f = 0; f < lv; f++) B(g, wc, 24, 1.4, .15, cx + Math.sin(ar) * 13.6, h + .7 + f * fh + 1.4, cz + Math.cos(ar) * 13.6, ar);
      }
    }
  }
  const gd = PTU.find(b => b.k === 'guard'), mn = PTU.find(b => b.k === 'main');
  if (gd && mn) { // 校門：白色磁磚門牌樓，朝向五育樓正門
    const gx = gd.p.reduce((t, q) => t + q[0] / gd.p.length, 0), gz = gd.p.reduce((t, q) => t + q[1] / gd.p.length, 0);
    const ux = 6.5 - gx, uz = 52 - gz, ul = Math.hypot(ux, uz), dx = uz / ul, dz = -ux / ul; // 門牌樓橫向（垂直於進校方向）
    const sh = 14.2; // 往左（面向校門時）平移，讓入校道路正好從門洞中央穿過
    const k = sub(g, gx - ux / ul * 14 + dx * sh, 0, gz - uz / ul * 14 + dz * sh, Math.atan2(-dz, dx));
    const wt = '#f1efe9';
    for (const sx of [-1, 1]) { B(k, wt, 5, 13, 4.6, sx * 10.5, 0, 0); B(k, '#d9d6cf', 5.4, .6, 5, sx * 10.5, 12.8, 0); }
    B(k, wt, 26, 3.6, 4.6, 0, 9.4, 0); // 招牌樑
    for (let x = -10.4; x <= 10.4; x += 2.6) B(k, '#5d6a63', 1.6, 1.3, .2, x, 7.6, 2.3); // 樑下一排小方窗
    B(k, wt, 26, 1.9, 4.6, 0, 7.1, 0);
    // 校名與校徽朝外（本地 -z＝面向民生路）；內側（+z）也補一面，進校時看得到
    sign(k, '國立屏東大學', 17, 3, 1.5, 10.1, -2.35, '#f4f2ec', '#c9962b', PI);
    sign(k, '國立屏東大學', 17, 3, 1.5, 10.1, 2.35, '#f4f2ec', '#c9962b');
    C(k, '#f5b800', 1.5, .3, 8.6, 10.2, -2.5, 18).rotation.x = PI / 2; K(k, '#2c6cb0', 1.4, 2, 8.3, 9, -2.4, 3, 0);
    B(k, '#ffd23f', .3, 6, .3, 7.6, 0, 3.4); B(k, '#ffd23f', 3.6, .6, .1, 7.6, 5.4, 3.4); // 黃色柵欄桿
    B(k, '#cfd4d6', 20, .12, 5, 0, 0, 0);
  }
  // 校園綠樹：沿校舍外側分散，避開其他校舍
  const inb = (x, z) => PTU.some(b => { const xs = b.p.map(p => p[0]), zs = b.p.map(p => p[1]); return x > Math.min(...xs) - 5 && x < Math.max(...xs) + 5 && z > Math.min(...zs) - 5 && z < Math.max(...zs) + 5; });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0, k = 0; i < 400 && k < 36; i++) {
    const x = -150 + rnd() * 300, z = -115 + rnd() * 215;
    if (!inb(x, z) && Math.abs(x) + Math.abs(z) < 230) { tree(g, x, z, 1.3, k % 3 === 0 ? 1 : 0); k++; }
  }  bake(g); // 小窗數量多，合併成少數幾個網格
}

// ---------------- 校園：屏東市復興國小 ----------------
// ---------------- 屏東市復興國小（依 Google 衛星空拍與 OSM 校舍輪廓）----------------
// 校舍四棟圍出中庭，整區轉約 13.5°（東端偏南）。本地 u 沿校舍長軸往東、v 往南，原點在校舍群中央，單位公尺
// 校舍配色：米白牆、粉紅（鮭魚紅）飾帶、淺色遮陽板與柱列、深灰藍玻璃、灰色石材基座
const SC = { wall: '#f4ecdc', trim: '#e0806e', cream: '#fbf6ec', shade: '#e6dac4', win: '#6f8aa6', base: '#b7aea1', door: '#8a6a52' };
// 一棟校舍：u0～u1、v0～v1、高 h。cor 指面向中庭的開放走廊在哪一側（n/s/e/w，v 往南、u 往東）
// roof：solar 鋪太陽能板（rows 指定排數、solar 指定沿長軸的鋪設範圍）、dark 深灰平頂
function schoolBlock(s, u0, u1, v0, v1, h, o = {}) {
  const { roof = 'solar', wall = SC.wall, trim = SC.trim, rows = -1, grid = true, cor = null, solar = null } = o;
  const w = u1 - u0, d = v1 - v0, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  const side = cor || 's', along = side === 'e' || side === 'w';
  const Lx = along ? d : w, D = along ? w : d; // 本地 x 沿長邊、走廊在本地 +z
  const k = sub(s, cu, 0, cv, { s: 0, n: PI, e: PI / 2, w: -PI / 2 }[side]);
  const toX = t => ({ s: t - cu, n: cu - t, e: cv - t, w: t - cv }[side]); // 世界 u／v → 本地 x
  const nF = Math.max(1, Math.round((h - .6) / 3.4)), fh = (h - .6) / nF;
  const cd = cor ? Math.min(2.6, D * .25) : 0, zb = D / 2 - cd, zc = (zb - D / 2) / 2; // 走廊深、教室牆面、量體中心
  B(k, SC.base, Lx + .12, .6, D - cd + .12, 0, 0, zc);
  B(k, wall, Lx, h, D - cd, 0, 0, zc);
  const face = (z, sgn) => { // 外牆：每層窗帶、直櫺、水平遮陽板
    for (let f = 0; f < nF; f++) { const y = f * fh;
      B(k, SC.win, Lx - 1.6, 1.5, .1, 0, y + 1.1, z + sgn * .04);
      for (let x = -Lx / 2 + 1.6; x < Lx / 2 - 1; x += 2.2) B(k, SC.cream, .22, 1.6, .2, x, y + 1.05, z + sgn * .06);
      B(k, SC.shade, Lx + .2, .18, .7, 0, y + fh - .5, z + sgn * .35);
      if (f > 0) B(k, trim, Lx + .1, .22, .14, 0, y - .2, z + sgn * .07); // 粉紅樓板飾帶
    }
  };
  face(-D / 2, -1);
  if (cor) {
    B(k, '#d8d0c4', Lx, .12, cd, 0, 0, zb + cd / 2); // 一樓走廊地坪
    for (let f = 0; f < nF; f++) { const y = f * fh;
      B(k, SC.win, Lx - 1, 1.4, .1, 0, y + 1.2, zb + .04); // 教室面向走廊的窗
      for (let x = -Lx / 2 + 2.5; x < Lx / 2 - 1; x += 8) B(k, SC.door, 1.1, 2.2, .12, x, y + .1, zb + .06); // 教室門
      if (f > 0) {
        B(k, SC.cream, Lx, .3, cd, 0, y - .3, zb + cd / 2); // 走廊樓板
        B(k, trim, Lx + .1, .34, .2, 0, y - .32, D / 2 - .1); // 樓板邊緣粉紅飾帶
        B(k, SC.cream, Lx, 1, .16, 0, y, D / 2 - .08); // 女兒牆式欄杆
        B(k, trim, Lx + .06, .1, .26, 0, y + 1, D / 2 - .1);
      }
    }
    B(k, SC.cream, Lx, .4, cd, 0, h - .4, zb + cd / 2); // 走廊頂板
    for (let x = -Lx / 2 + .3; x <= Lx / 2; x += Math.max(3.6, (Lx - .6) / Math.round((Lx - .6) / 4.2))) B(k, SC.cream, .5, h, .5, x, 0, D / 2 - .3); // 柱列
  } else face(D / 2, 1);
  for (let f = 0; f < nF; f++) for (const sx of [-1, 1]) B(k, SC.win, .1, 1.3, Math.min(3, (D - cd) * .3), sx * (Lx / 2 + .04), f * fh + 1.2, zc); // 山牆小窗
  // 屋頂：女兒牆、屋面、太陽能板
  const rc = roof === 'dark' ? '#62666c' : trim;
  for (const z of [-1, 1]) B(k, rc, Lx + .4, .9, .4, 0, h, z * (D / 2 - .1));
  for (const x of [-1, 1]) B(k, rc, .4, .9, D, x * (Lx / 2 - .1), h, 0);
  B(k, roof === 'dark' ? '#4b5057' : '#d3ccbf', Lx - .3, .3, D - .3, 0, h, 0);
  if (roof === 'dark') return k;
  let x0 = -Lx / 2 + 1.3, x1 = Lx / 2 - 1.3;
  if (solar) { const [p, q] = solar.map(toX).sort((m, n) => m - n); x0 = Math.max(x0, p); x1 = Math.min(x1, q); }
  const len = x1 - x0, xc = (x0 + x1) / 2, span = D - 2.4;
  const n = rows >= 0 ? rows : Math.max(1, Math.floor(span / 3)), rw = rows >= 0 ? 2.6 : span / n - .5;
  for (let r = 0; r < n; r++) {
    const z = (r - (n - 1) / 2) * (rows >= 0 ? 4.2 : span / n);
    B(k, '#8d949b', len, .3, rw * .6, xc, h + .3, z); // 支架
    B(k, '#2c3a57', len, .2, rw, xc, h + .6, z);
    for (let x = x0 + 2; x < x1 - .5; x += 2) B(k, '#5d6f93', .07, .22, rw, x, h + .6, z); // 模組分隔線
  }
  if (rows < 0 && grid) for (let x = x0 + 12; x < x1 - 4; x += 12) B(k, trim, .7, .4, D - .6, x, h + .5, 0); // 粉紅色分隔走道
  return k;
}
// 樓梯間塔：比校舍略高，四角粉紅壁柱、頂部粉紅框，直條採光窗
function stairTower(s, u, v, w, d, h, trim = SC.trim) {
  B(s, SC.base, w + .1, .6, d + .1, u, 0, v); B(s, SC.wall, w, h, d, u, 0, v);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(s, trim, .7, h, .7, u + sx * (w / 2 - .3), 0, v + sz * (d / 2 - .3));
  B(s, trim, w + .3, 1.2, d + .3, u, h, v); B(s, '#d3ccbf', w - .5, .3, d - .5, u, h + .9, v);
  B(s, '#2c3a57', w - 2, .2, d - 2, u, h + 1.25, v); B(s, trim, w - .6, .3, .5, u, h + 1.2, v); // 屋頂太陽能板（中間粉紅分隔）
  for (const sz of [-1, 1]) { B(s, SC.win, w * .28, h - 3.2, .1, u, 1.6, v + sz * (d / 2 + .04));
    for (let y = 4; y < h - 1.6; y += 3.4) B(s, SC.cream, w * .32, .25, .16, u, y, v + sz * (d / 2 + .06)); }
  for (const sx of [-1, 1]) B(s, SC.win, .1, h - 3.2, d * .28, u + sx * (w / 2 + .04), 1.6, v);
}
function school(g) {
  const s = sub(g, 0, 0, 0, -.2356); // 轉到校舍長軸方向
  // 中庭鋪面：淺灰地磚加分格線
  B(s, '#d9d4c9', 74.5, .14, 35.4, 6.75, 0, 8.6);
  for (let u = -28; u < 44; u += 5) B(s, '#e9e5dc', .18, .16, 35.4, u, 0, 8.6);
  for (let v = -7; v < 26; v += 5) B(s, '#e9e5dc', 74.5, .16, .18, 6.75, 0, v);
  // 四棟校舍圍出中庭（尺寸取自 OSM 輪廓），走廊都面向中庭
  schoolBlock(s, -48, -30.5, -7, 35, 14, { roof: 'dark', trim: '#cfc8bb', cor: 'e' }); // 西棟：深灰平屋頂
  const nb = schoolBlock(s, -37, 35.4, -26, -9.1, 14, { trim: '#d8d0c2', rows: 2, cor: 's', solar: [-2, 34] }); // 北棟：米灰屋頂、東半段兩排太陽能板
  for (const [u, v] of [[-30, -20], [-24, -20], [-18, -20]]) { C(s, '#e9edf0', 1.2, 2.2, u, 14.3, v, 12); C(s, '#c9d1d7', 1.25, .2, u, 16.5, v, 12); } // 屋頂水塔
  B(s, '#e2dbcc', 7, 2.8, 5, -9, 14.3, -21); B(s, '#9aa0a6', 7.4, .3, 5.4, -9, 17.1, -21); // 屋頂機房
  schoolBlock(s, 35.4, 44, -15.2, -9.1, 14, { roof: 'dark', trim: '#d8d0c2' });
  schoolBlock(s, 44, 59.4, -14, 39.2, 14, { cor: 'w' }); // 東棟：粉紅框太陽能屋頂
  schoolBlock(s, -8.5, 34, 26.3, 39.2, 14, { cor: 'n' }); // 南棟
  stairTower(s, 51.7, -18, 15.4, 8, 15.5); // 東棟北端
  stairTower(s, 39, 32.7, 10, 13, 15.5); // 南棟東端轉角（接東棟）
  schoolBlock(s, -40, -8.4, 35, 41.5, 8, { cor: 'n' }); // 西南：非營利幼兒園（兩層樓）
  stairTower(s, -44, 38.3, 8, 6.6, 10.5);
  schoolBlock(s, -17.3, -8.4, 27, 35, 8, { grid: false });
  // 幼兒園遊戲區：彩色溜滑梯與軟墊
  B(s, '#7cc3a5', 10, .2, 7, -24, 0, 30.5);
  B(s, '#ffcf4a', 2.4, 2.6, 2.4, -26.5, 0, 30.5); K(s, '#ff7a59', 2, 1.4, -26.5, 2.6, 30.5, 4, PI / 4);
  slab(s, '#4aa8e8', [-25.3, 2.4, 30.5], [-20.5, .3, 30.5], 1, .2);
  for (const [u, c] of [[-29.5, '#ff9fb2'], [-28.5, '#b48cff']]) S(s, c, .5, u, .5, 33);
  // 北棟西端的樓梯間（紅褐色屋頂）
  B(s, '#efe6d6', 7, 16, 8, -40.5, 0, -24); G(s, '#9a5a45', 8, 2.2, 9, -40.5, 16, -24, PI / 2);
  for (const z of [-28.05, -19.95]) B(s, SC.win, 1.6, 12, .1, -40.5, 2, z);
  // 北棟北側的白色長廊棚
  for (let u = -10; u <= 34; u += 4) for (const v of [-28.6, -32.4]) C(s, '#f4f4f0', .12, 3, u, 0, v, 6);
  B(s, '#ffffff', 45, .25, 4.6, 12, 3, -30.5); B(s, '#e3e6e8', 45, .3, .2, 12, 2.9, -32.8);
  // 中庭：中軸一列方形草地與大樹、南側樹帶、升旗台
  for (const u of [-22, -6, 10, 26]) { B(s, '#93c26a', 9, .3, 7, u, 0, 4.5); B(s, '#cfc8ba', 9.4, .35, .3, u, 0, 1); B(s, '#cfc8ba', 9.4, .35, .3, u, 0, 8); tree(s, u, 4.5, 1.25, 0); }
  B(s, '#93c26a', 40, .3, 3.5, 13, 0, 22.3);
  for (const u of [-2, 12, 26]) tree(s, u, 22.3, 1.05, 0);
  B(s, '#e2dccf', 6, .8, 4, -24, 0, 21); C(s, '#ffffff', .15, 11, -24, .8, 21, 6); B(s, '#e8473b', 2.6, 1.7, .1, -22.6, 9.6, 21);
  // 西側：PU 跑道操場、籃球場、器材室
  track(s, -70, 27, 21, 46);
  B(s, '#8fa69a', 26, .2, 44, -108, 0, 8);
  for (const v of [-3, 19]) { B(s, '#ffffff', 26, .26, .25, -108, 0, v); for (const u of [-120, -96]) { C(s, '#ffffff', .12, 3, u, 0, v, 6); B(s, '#ffffff', .2, 1, 1.6, u + (u < -108 ? .3 : -.3), 3, v); } }
  B(s, '#ffffff', .25, .26, 44, -108, 0, 8);
  B(s, '#e8e2d6', 9, 4, 9, -104, 0, 38); B(s, '#55595e', 9.6, .4, 9.6, -104, 4, 38);
  // 東側：大樹草坪、停車場、校門（面向復興路）
  B(s, '#93c26a', 58, .2, 45, 89, 0, -22.5);
  for (const [u, v, sc] of [[70, -36, 1.7], [90, -30, 1.8], [107, -38, 1.6], [74, -10, 1.6], [100, -12, 1.7], [96, -24, 1.5], [66, 30, 1.6], [96, 32, 1.5]]) tree(s, u, v, sc, 0);
  B(s, '#8d9096', 28, .16, 18, 76, 0, 11);
  for (let u = 64; u < 89; u += 2.8) B(s, '#ffffff', .15, .2, 5, u, 0, 4.5);
  for (const [u, c] of [[67, '#ff6b6b'], [72.6, '#ffffff'], [81, '#4aa8e8'], [86.6, '#ffd23f']]) { B(s, c, 2, 1.1, 4.2, u, .2, 4.5); B(s, '#eaf4fb', 1.8, .8, 2.4, u, 1.3, 4.7); }
  B(s, '#d8d2c4', 14, .18, 10, 95, 0, 11);
  for (const v of [5, 17]) { B(s, SC.base, 1.8, .5, 1.8, 101, 0, v); B(s, SC.trim, 1.4, 4.2, 1.4, 101, .5, v); B(s, SC.cream, 1.7, .3, 1.7, 101, 4.7, v); }
  B(s, SC.cream, 1.6, 1.1, 13.4, 101, 4, 11); B(s, SC.trim, 1.7, .25, 13.6, 101, 5.1, 11);
  B(s, SC.wall, 3, 3, 3.2, 97, 0, 20.5); B(s, SC.trim, 3.4, .4, 3.6, 97, 3, 20.5); B(s, SC.win, 3.05, 1.2, 2.2, 97, 1.3, 20.5); // 警衛室
  sign(s, '復興國小', 8, 1.8, 101.9, 2.6, 11, '#ffffff', '#c2452d', PI / 2);
  // 東北角：太陽能屋頂的活動中心與綠色屋頂的游泳池
  schoolBlock(s, 50, 74, -96, -52, 11, { wall: '#f2f2ee', trim: '#d9dcdf' });
  B(s, '#eef2f0', 16.4, 7, 51.4, 84.4, 0, -87.7); B(s, '#7fc7a0', 17.2, .5, 52, 84.4, 7, -87.7);
  for (let v = -110; v < -64; v += 6) B(s, '#e9efe9', 17.4, .6, .4, 84.4, 7.3, v);
  // 校園周邊樹列與師生
  for (let u = -60; u <= 46; u += 9) tree(s, u, -36.5, 1.2, u % 2 ? 0 : 2);
  for (let v = -18; v <= 70; v += 11) tree(s, -132, v, 1.2, 0);
  for (const [u, v, c] of [[-4, 12, '#ff7a59'], [10, 6, '#4aa8e8'], [18, 22, '#ffcf4a'], [-70, -10, '#3fae6a'], [-55, 40, '#ff9fb2'], [-86, 60, '#4aa8e8'], [-110, 4, '#ff7a59'], [-104, 14, '#ffcf4a'], [94, 13, '#2d5c8a']]) person(s, u, v, c);
  bake(g);
}

const BUILDERS = {
  sugaroffice, sugarmuseum, university, school, yokebridge,
  victory, tobacco, countypark, library, nightmarket, academy, gate, museum, station, theater, artshall, river, market, sugar, craft,
  cifeng, haifeng, yuhuang,
  temple: (g, lm) => temple(g, false),
  zongsheng,
  hall: (g, lm) => hall(g),
  park: (g, lm) => {
    park(g, lm.id === 'pingtungpark');
    if (lm.id === 'millennium') { // 衛星圖上草坪散置的白色公共藝術雕塑
      for (const [x, z, r] of [[-30, -26, 1.2], [-22, -30, 1], [-34, -16, .9], [-16, 26, 1.1], [-26, 30, .9], [-36, 22, 1], [-8, 34, .8]]) {
        S(g, '#ffffff', r * 1.3, x, r * 1.6, z, 1.1); S(g, '#ffffff', r * .8, x, r * 3.3, z); C(g, '#f2f2f2', r * .35, r * 1.4, x - r * .6, 0, z, 6); C(g, '#f2f2f2', r * .35, r * 1.4, x + r * .6, 0, z, 6);
      }
    }
  },
};
export function buildLandmark(lm) {
  const g = new THREE.Group();
  BUILDERS[lm.model](g, lm);
  if (lm.scale) g.scale.set(...lm.scale); // 依實際用地縮放（寬、高、縱深）
  return g;
}

// ---------------- 隱藏動物 ----------------
export function buildAnimal(kind) {
  const g = new THREE.Group();
  if (kind === 'monkey') {
    S(g, '#9b6a43', .9, 0, 1, 0, 1.15); S(g, '#9b6a43', .75, 0, 2.5, 0); S(g, '#f2d2b0', .5, 0, 2.4, .45, .8);
    for (const k of [-1, 1]) { S(g, '#f2d2b0', .3, k * .78, 2.6, 0); S(g, '#222', .09, k * .2, 2.65, .88); }
    beam(g, '#9b6a43', [0, .8, -.7], [0, 2, -1.8], .2);
  } else if (kind === 'egret') {
    S(g, '#ffffff', .8, 0, 2.4, 0, .7).scale.set(1.3, .6, .7); beam(g, '#ffffff', [.8, 2.6, 0], [1.2, 3.8, 0], .3);
    S(g, '#ffffff', .35, 1.25, 3.95, 0); beam(g, '#ffc83d', [1.5, 3.95, 0], [2.3, 3.85, 0], .12); S(g, '#222', .06, 1.4, 4.05, .25);
    for (const z of [-.25, .25]) beam(g, '#333', [0, 1.9, z], [0, 0, z], .1);
  } else {
    S(g, '#ffa94d', .8, 0, .8, 0, .75).scale.set(1.3, .6, .75); S(g, '#ffa94d', .55, 1, 1.25, 0);
    for (const z of [-.3, .3]) K(g, '#ffa94d', .2, .45, 1.05, 1.6, z, 4);
    for (const z of [-.2, .2]) S(g, '#222', .07, 1.5, 1.3, z);
    beam(g, '#ffa94d', [-1, .9, 0], [-1.5, 2, 0], .22);
  }
  return g;
}

// ---------------- 車子與公車 ----------------
export function makeCar(color) {
  const g = new THREE.Group();
  B(g, color, 4.2, 1.2, 2.1, 0, .35, 0); B(g, '#eaf4fb', 2.4, 1, 1.9, -.2, 1.5, 0);
  for (const [x, z] of [[-1.3, -1.05], [1.3, -1.05], [-1.3, 1.05], [1.3, 1.05]]) B(g, '#333', .9, .7, .3, x, 0, z);
  return g;
}
export function makeBus() {
  const g = new THREE.Group();
  B(g, '#46b37a', 12, 3, 3.2, 0, .5, 0); B(g, '#d6eefa', 11, 1.2, 3.3, 0, 2, 0); B(g, '#ffffff', 11.6, .4, 3, 0, 3.5, 0);
  B(g, '#ffd23f', 12.1, .5, 3.25, 0, 1.1, 0);
  for (const x of [-4, 4]) for (const z of [-1.6, 1.6]) B(g, '#333', 1.2, 1.1, .4, x, 0, z);
  sign(g, '屏東觀光巴士', 5, .9, 0, 4.6, 0, '#ffffff', '#2f8a5a');
  return g;
}

// ---------------- 地區車流（高屏大橋）與台鐵自強號 ----------------
// 把一組零件合成單一網格（以頂點顏色上色），大量車輛時每台只占一次繪製
const VCOL = new THREE.MeshLambertMaterial({ vertexColors: true });
function solid(g) {
  g.updateMatrixWorld(true);
  const list = [];
  g.traverse(o => {
    if (!o.isMesh) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    const c = o.material.color || new THREE.Color('#ffffff'), n = geo.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); list.push(geo);
  });
  const m = new THREE.Mesh(mergeGeometries(list), VCOL); m.castShadow = true;
  for (const geo of list) geo.dispose();
  return m;
}
// kind：car 小客車、truck 貨車、coach 客運；車頭朝本地 +x
export function makeRegionVehicle(kind, color) {
  const g = new THREE.Group();
  const wheels = xs => { for (const x of xs) for (const z of [-1.05, 1.05]) B(g, '#2b2e33', .9, .8, .3, x, 0, z); };
  if (kind === 'truck') {
    B(g, '#e9e5dc', 6.4, 2.7, 2.4, -1.2, .7, 0); B(g, color, 6.5, .3, 2.45, -1.2, 1.2, 0); // 貨櫃與色帶
    B(g, color, 2.3, 2.3, 2.3, 3.2, .6, 0); B(g, '#cfe8f6', .12, .9, 2, 4.36, 1.7, 0); // 車頭與擋風玻璃
    B(g, '#4a4f55', 8.6, .35, 2, -.1, .4, 0); wheels([-3.4, -2.3, 3.2]);
  } else if (kind === 'coach') {
    B(g, '#f5f6f3', 11.6, 2.6, 2.5, 0, .6, 0); B(g, '#2c3a4a', 10.6, .9, 2.54, -.3, 1.9, 0); // 車身與車窗帶
    B(g, color, 11.7, .35, 2.55, 0, 1.05, 0); B(g, '#2c3a4a', .1, 1.4, 2.2, 5.82, 1.5, 0); B(g, '#e6e8e6', 11.2, .25, 2.2, 0, 3.2, 0);
    wheels([-3.8, 3.8]);
  } else {
    B(g, color, 4.2, 1.2, 2.1, 0, .35, 0); B(g, '#eaf4fb', 2.4, 1, 1.9, -.2, 1.5, 0);
    wheels([-1.3, 1.3]);
  }
  return solid(g);
}
// 台鐵 EMU3000 新自強號：白色車身、黑色車窗帶、紅色側飾條；type：head 車頭朝 +x、tail 車頭朝 -x、mid 中間車
export function makeTrainCar(type, pantograph = false) {
  const g = new THREE.Group(), L = 20, f = type === 'tail' ? -1 : 1, nose = type !== 'mid';
  const body = nose ? L - 3.4 : L, bx = nose ? -1.7 * f : 0;
  B(g, '#3f444a', L - 1.4, .55, 2.7, 0, .35, 0); // 車底
  for (const x of [-6.6, 6.6]) B(g, '#25282c', 2.8, .6, 2.6, x, 0, 0); // 轉向架
  B(g, '#f4f5f2', body, 3, 3.1, bx, .9, 0); // 車身
  B(g, '#1f2328', body - .8, .95, 3.14, bx, 2.15, 0); // 車窗帶
  B(g, '#d6342c', body - .2, .22, 3.14, bx, 1.5, 0); // 紅色側飾條
  B(g, '#d8dbde', body - .4, .3, 2.6, bx, 3.9, 0); // 車頂
  for (const k of [-1, 1]) for (const x of [-L / 2 + 2.6, L / 2 - 2.6]) if (!nose || x * f < 0) B(g, '#c9ccd0', 1.3, 2.2, .05, x, 1, k * 1.58); // 車門
  if (nose) { // 流線形車頭
    const nx = f * (L / 2 - 1.7);
    B(g, '#f4f5f2', 3.4, 1.9, 3.1, nx, .9, 0);
    add(g, BOXC, '#1f2328', nx + f * .1, 3.2, 0, 3.7, .25, 3.0, 0, 0, -f * .62); // 斜擋風玻璃
    add(g, BOXC, '#f4f5f2', nx + f * 1.1, 2.6, 0, 1.6, .5, 3.08, 0, 0, -f * .62);
    for (const k of [-1, 1]) S(g, '#fff3c0', .22, f * (L / 2 - .05), 1.5, k * 1.05);
    B(g, '#d6342c', .1, .3, 2.9, f * (L / 2), 1.2, 0);
  }
  if (pantograph) { beam(g, '#5b6066', [-1.5, 4.05, 0], [0, 5.2, 0], .12); beam(g, '#5b6066', [0, 5.2, 0], [1.2, 4.05, 0], .12); B(g, '#5b6066', .2, .1, 2, 0, 5.2, 0); }
  return solid(g);
}
