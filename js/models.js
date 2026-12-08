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
  m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m;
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

// ---------------- 招牌地標 1：勝利星村 ----------------
function jhouse(g, x, z, ry, w = 11, d = 8, hip = true) {
  const s = sub(g, x, 0, z, ry);
  B(s, '#a5a9ad', w + 1.4, .6, d + 1.4);
  B(s, '#f4ecdc', w, 3.4, d, 0, .6, 0);
  B(s, '#7b5a3e', w + .08, 1.1, d + .08, 0, .6, 0);
  for (const k of [-1, 1]) B(s, '#5d7186', 2.2, 1.3, .2, k * w * .27, 2.1, d / 2);
  B(s, '#6d4c33', 1.6, 2.5, .2, 0, .6, d / 2 + .02);
  if (hip) P(s, '#464d59', w + 2.4, 3.4, d + 2.4, 0, 4, 0);
  else G(s, '#464d59', d + 2.4, 3, w + 2.4, 0, 4, 0, PI / 2);
  for (let i = -w / 2 - 1.5; i <= w / 2 + 1.5; i += 1.5) B(s, '#b88b5e', .25, 1.1, .25, i, 0, d / 2 + 2.6);
  return s;
}
function victory(g) {
  // 依衛星圖：十字路口（東側南北向大路 x≈14~41、北側東西向路 z≈-21~-8）四周散落日式眷舍，深灰屋頂、綠樹包圍
  const spots = [[-7, 7, 0, true, 14, 9], [-32, 10, 0, false, 12, 9], [-62, 10, 0, true, 12, 9], [-30, 23, PI / 2, false, 9, 7],
  [-14, 52, 0, true, 14, 10], [-34, 56, 0, false, 11, 8], [-60, 36, 0, true, 12, 9],
  [57, -1, 0, true, 13, 9], [57, 28, 0, false, 12, 9], [57, 54, 0, true, 13, 9],
  [-39, -46, 0, true, 13, 9], [-64, -62, 0, false, 12, 8], [-9, -50, 0, false, 13, 9], [54, -58, 0, true, 13, 9]];
  const hs = spots.map(([x, z, r, hip, w, d]) => jhouse(g, x, z, r, w, d, hip));
  for (const [x, z, s] of [[-18, 30, 2], [-48, 28, 1.6], [6, 30, 1.8], [-22, -34, 2.2], [-52, -30, 1.6], [-70, 50, 1.4], [70, 14, 1.4], [72, 42, 1.4], [44, -40, 1.6], [-6, 70, 1.5], [-80, 0, 1.3]])
    tree(g, x, z, s, 0);
  // 草地小廣場與彩色陽傘
  B(g, '#93c26a', 26, .2, 12, -20, 0, 32);
  for (const [x, z, c] of [[-28, 31, '#ff7a59'], [-20, 34, '#ffcf4a'], [-12, 31, '#4aa8e8']]) {
    C(g, '#ffffff', .12, 2.6, x, 0, z, 6); K(g, c, 2.4, 1.2, x, 2.4, z, 8); C(g, '#c99a6a', 1, .9, x, 0, z, 10);
  }
  for (const [x, z] of [[-60, -2], [8, -2]]) C(g, '#7b5a3e', .2, 5, x, 0, z, 6);
  for (let i = 0; i <= 17; i++) lantern(g, -60 + i * 4, 4.4 - Math.sin(i / 17 * PI) * .8, -2, .45);
  // 路口入口牌樓（面向東西向道路）
  B(g, '#7b5a3e', .8, 6, .8, -12, 0, -5); B(g, '#7b5a3e', .8, 6, .8, 0, 0, -5); B(g, '#5b3f2a', 14, .9, 1.1, -6, 6, -5);
  sign(g, '勝利星村', 9, 2, -6, 4.6, -5.6, '#fff6df', '#5b3a24', PI);
  g.userData.catSpot = hs[0].localToWorld(new THREE.Vector3(0, 6.4, 0)).clone();
  g.userData.catSpotLocal = new THREE.Vector3(-7, 6.4, 7);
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
function library(g) {
  // 依衛星圖：森林中的白色方形主館（約 46×46 m，順時針轉約 16°），屋頂階梯退縮；西側一道長斜牆，南側綠屋頂草坡
  const s = sub(g, -5.6, 0, -2.6, -.29);
  B(s, '#f2f1ec', 50, .8, 50);
  add(s, BOX, SHARED.glass, 0, .8, 0, 44, 6, 44);
  B(s, '#ffffff', 46, 1, 46, 0, 6.8, 0);
  B(s, '#f7f6f1', 40, 5, 38, 0, 7.8, -2); B(s, '#ffffff', 42, .8, 40, 0, 12.8, -2);
  B(s, '#e9e8e2', 26, 3, 22, 0, 13.6, -4); B(s, '#c7c9c6', 18, .4, 14, 0, 16.6, -4);
  for (const [x, z] of [[-19, -19], [19, -19], [-19, 18], [19, 18]]) B(s, '#ffffff', 7, 15.5, 7, x, .8, z);
  B(s, '#ffffff', 40, 2, 2, 0, 5, 23.5);
  // 西側長斜牆（深灰色）
  add(s, BOXC, '#5f646d', -30, 6, -5, 4, 14, 92, 0, 0, -.35);
  // 南側綠屋頂草坡
  add(s, BOXC, '#7fb65a', 0, 3, 38, 56, 1, 30, 0, .2, 0);
  sign(s, '屏東縣立圖書館總館', 14, 2, 0, 9, 25.2);
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; tree(g, Math.cos(a) * 52 + (i % 3) * 2, Math.sin(a) * 44, 1.1 + (i % 3) * .25, i % 5 === 0 ? 2 : 0); }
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
function hall(g, western) {
  B(g, '#d8cfc0', 26, .6, 26);
  B(g, '#f0e6d2', 24, .2, 22, 0, .6, 1);
  B(g, '#c4583f', 18, 5, 7, 0, .6, -8); G(g, '#a84a35', 8.6, 2.6, 20, 0, 5.6, -8, PI / 2); swallowRidge(g, '#a84a35', 18, 0, 8.2, -8);
  for (const k of [-1, 1]) { B(g, '#c4583f', 6, 4, 13, k * 9, .6, 1.5); G(g, '#a84a35', 7.6, 2, 14, k * 9, 4.6, 1.5); }
  for (const x of [-1.8, 1.8]) lantern(g, x, 4.4, -4.2, .5);
  if (western) {
    B(g, '#f4efe6', 16, 7, 1.6, 0, .6, 10);
    for (const x of [-4.5, 0, 4.5]) { B(g, '#6b5446', 2.4, 3.6, 1.8, x, .6, 10); add(g, ARCH, '#6b5446', x, 4.2, 10, 1.2, 1.2, 1.8); }
    B(g, '#f4efe6', 17, 1, 2, 0, 7.6, 10); G(g, '#f4efe6', 2, 2.2, 8, 0, 8.6, 10, PI / 2);
  } else {
    B(g, '#c4583f', 10, 4, 3, 0, .6, 10.5); G(g, '#a84a35', 4.2, 2, 12, 0, 4.6, 10.5, PI / 2);
    B(g, '#5b3a2a', 2.6, 3, .2, 0, .6, 12.05);
  }
}
// 海豐三山國王廟：依 Google Earth 空拍，廟門朝北（略偏西）面向廣場；灰色拜亭、金黃屋頂三進殿宇、兩側紅瓦護龍，廣場上兩座八角亭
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
function cifeng(g) {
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
  sign(g, '慈鳳宮', 5, 1.3, 0, 8.6, 15.2, '#c0392b', '#ffe9a8');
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
  B(g, '#a8957a', 14, 7, 9);
  B(g, '#3d3530', 4.2, 4.4, 9.4, 0, 0, 0);
  add(g, ARCH, '#3d3530', 0, 4.4, 0, 2.1, 2.1, 9.4);
  for (let x = -6.5; x <= 6.5; x += 2.6) { B(g, '#9a8870', 1.2, 1.2, 1, x, 7, -4); B(g, '#9a8870', 1.2, 1.2, 1, x, 7, 4); }
  B(g, '#f3e3c0', 4, 1.1, .3, 0, 5.2, 4.6);
  C(g, '#ffffff', .12, 6, 5.5, 7, 0, 6); B(g, '#e8473b', 2.4, 1.4, .1, 6.7, 11.4, 0);
  sign(g, '朝陽門', 3.6, .9, 0, 5.75, 4.8, '#f3e3c0', '#5b3a24');
}
function museum(g) {
  // 依衛星圖：原屏東市役所，南北細長量體（長約 56 m、寬約 15 m，北端偏東 11°），深灰雙坡頂，東南側附低矮增建
  const s = sub(g, -1.5, 0, -1, -.197);
  B(s, '#d9d2c4', 19, .8, 60);
  B(s, '#f3ead6', 15, 9, 56, 0, .8, 0); B(s, '#e3d8c2', 15.3, 1, 56.3, 0, .8, 0);
  B(s, '#ece4d4', 15.6, .7, 56.6, 0, 9.8, 0); G(s, '#5f646d', 16.4, 4.2, 57, 0, 10.5, 0);
  for (let z = -25; z <= 25; z += 4.2) {
    B(s, '#5d7186', .2, 3, 2, -7.55, 4.4, z); B(s, '#5d7186', .2, 3, 2, 7.55, 4.4, z);
    C(s, '#ffffff', .45, 8.6, -8.8, .8, z, 10);
  }
  B(s, '#fbf7ee', 2.8, .6, 56, -8.4, 9.2, 0);                // 西側迴廊（面向大路）
  B(s, '#fbf7ee', 6, 12.5, 10, -6, .8, 0); G(s, '#fbf7ee', 10.6, 3, 6.6, -6, 13.3, 0);   // 中央入口山牆
  sign(s, '屏東美術館', 6.4, 1.5, -9.2, 10.5, 0, '#fffaf0', '#5b3a24', -PI / 2);
  B(s, '#e4ddcf', 9, 5, 24, 12, .8, 12); B(s, '#bdb8ad', 9.4, .6, 24.4, 12, 5.8, 12);   // 東南側低矮增建
  for (let k = 0; k < 3; k++) B(s, '#e8e0d0', 2, .3, 10, -10.5 - k * .6, k * .3, 0);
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
  // 依衛星圖：兩棟外覆白色格柵的大量體分立左右（軸向轉約 34°），中間夾一座直徑約 40 m 的圓形廣場，北側兩座小方塊附屬棟
  const s = sub(g, 0, 0, 0, -.59);
  const louver = (cx, cz, w, d, h) => {
    B(s, '#d3d6d8', w - 6, h, d - 6, cx, 0, cz); B(s, '#8d9196', w - 6.4, .6, d - 6.4, cx, h, cz);
    for (let z = cz - d / 2; z <= cz + d / 2 + .1; z += 2.6) B(s, '#f5f4f0', w, .8, .5, cx, h + .6, z);
    for (const x of [cx - w / 2, cx + w / 2]) B(s, '#f5f4f0', .8, h + 1.4, d, x, 0, cz);
    for (let z = cz - d / 2; z <= cz + d / 2 + .1; z += 5.2) for (const x of [cx - w / 2, cx + w / 2]) B(s, '#e8e6e0', .4, h + 1, .5, x, 0, z);
  };
  louver(-40, 4, 56, 69, 18);
  louver(48.6, -1.4, 33, 58, 15);
  // 圓形廣場
  C(s, '#cfc8bb', 20, .3, 6.8, 0, 17.2, 32); C(s, '#bdb5a6', 19, .32, 6.8, 0, 17.2, 32);
  C(s, '#d9d2c4', 4, .8, 6.8, .3, 17.2, 18); add(s, CYL(18), SHARED.water, 6.8, 1.1, 17.2, 3.4, .3, 3.4);
  // 北側附屬棟
  for (const [x, z] of [[1.8, -17], [22, -21]]) { B(s, '#9a5e4c', 18, 8, 17, x, 0, z); B(s, '#7d4a3c', 18.4, .5, 17.4, x, 8, z); }
  add(s, BOX, SHARED.glass, -40, 2, 38.6, 44, 6, .4);
  sign(s, '屏東演藝廳', 14, 2.6, -40, 10, 38.9, '#ffffff', '#6a3fa0');
  for (const [x, z] of [[-8, 44], [24, 42], [70, 30], [-75, -20]]) tree(s, x, z, 1.2, 0);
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
  const s = sub(g, 10, 0, 12, -.1);
  for (const x of [-21, -7, 7, 21]) for (const z of [-11, 0, 11]) B(s, '#9aa3ab', .7, 6.5, .7, x, 0, z);
  B(s, '#d8d4cc', 46, .2, 26);
  for (let i = 0; i < 4; i++) G(s, i % 2 ? '#5d636b' : '#4f555d', 7, 2.6, 47, 0, 6.5, -9.75 + i * 6.5, PI / 2);
  const fr = ['#ff7a59', '#ffd23f', '#7cc66a', '#e8473b', '#ffa94d'];
  for (let i = 0; i < 8; i++) for (const z of [-6, 6]) { B(s, '#fff7ea', 3.6, 1, 2.2, -18 + i * 5.2, 0, z); for (let k = 0; k < 3; k++) B(s, fr[(i + k) % 5], .9, .7, .9, -19.2 + i * 5.2 + k * 1.2, 1, z); }
  sign(s, '北區市場', 9, 2, -23.2, 5, 0, '#ffffff', '#2d5c8a', -PI / 2);
  // 西側市場街攤位遮陽棚
  const aw = ['#e8473b', '#ffd23f', '#3fa7e8', '#5ccf6a'];
  for (let i = 0; i < 8; i++) { const a = add(s, BOXC, aw[i % 4], -28, 3, -24 + i * 7, 3, .2, 6); a.rotation.z = .25; }
  const pc = ['#ff7a59', '#4aa8e8', '#ffcf4a', '#3fae6a'];
  for (let i = 0; i < 10; i++) person(s, -18 + i * 3.6, (i % 2 ? 1 : -1) * 1.5, pc[i % 4]);
  for (let i = 0; i < 6; i++) person(s, -31, -20 + i * 7, pc[(i + 1) % 4]);
  C(s, '#ffffff', 2.2, .3, 0, 9.6, 0, 16); S(s, '#f3e2bc', 1.8, 0, 10.3, 0, .55); S(s, '#cc4a2e', 1.2, 0, 11.1, 0, .3);
}
function sugar(g) {
  // 依衛星圖：樹蔭下一組小型日式平房（約順時針轉 10°）——西北灰瓦屋、淺綠鐵皮屋、中央灰屋、紅褐屋頂冰店、南側淺綠屋，西側白色陽傘座位區
  const s = sub(g, 0, 0, 0, -.17);
  const hut = (x, z, w, d, wall, roof, h = 3.6) => { B(s, wall, w, h, d, x, 0, z); G(s, roof, d + 1.2, 2.4, w + 1.2, x, h, z, PI / 2); };
  hut(-20, -14, 14, 8, '#efe6d4', '#5f646d');
  hut(-22, -6, 15, 8, '#f3ecdc', '#a9cfa2');
  hut(-9, -3, 11, 8, '#efe6d4', '#7d838b'); hut(3, -3, 11, 8, '#f6f0e2', '#c9c6bd');
  hut(-2, 6.5, 15, 10, '#ffffff', '#8b5546', 4);
  hut(-5, 15, 12, 8, '#f3ecdc', '#b9d6b0');
  const aw = add(s, BOXC, '#4aa8e8', -2, 3.8, 12.2, 13, .25, 2.4); aw.rotation.x = .3;
  sign(s, '糖廠冰店', 6, 1.4, -2, 2.6, 11.6, '#ffffff', '#2d6fa8');
  B(s, '#e8c48a', .6, 3, .6, 6, 3.6, 13); add(s, BOXC, '#ff9fb2', 6, 8.4, 13, 2.6, 3.8, 1); B(s, '#7a4a33', 2.7, 1.2, 1.1, 6, 9.3, 13);
  for (const [x, z] of [[-36, 1], [-31, 6], [-36, 10], [-30, -1]]) { C(g, '#ffffff', .1, 2.4, x, 0, z, 6); K(g, '#ffffff', 1.8, .9, x, 2.2, z, 8); C(g, '#c99a6a', .7, .8, x, 0, z, 10); }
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
// 校舍輪廓取自 OpenStreetMap（scripts/build_ptu.py 產生 PTU）；量體分節、開窗與配色依
// 校門、五育樓南北側空拍與街景照片重建（樓層數為照片目視估計）
// PTU-DATA-BEGIN
const PTU = [{"n":"五育樓","k":"main","lv":12,"p":[[-44.3,12.5],[-40.9,6.9],[-30.7,-9.8],[-11.4,-41.5],[-10.0,-43.7],[32.7,-18.7],[78.1,8.1],[77.0,10.2],[69.5,24.2],[59.2,43.4],[45.9,66.9],[40.6,63.6],[34.7,59.9],[11.6,44.7],[6.5,52.3],[-6.1,44.2],[-13.0,39.3],[-8.7,31.9],[-38.4,15.9]]},{"n":"人文館","k":"teach","lv":5,"p":[[-10.3,-58.7],[-8.5,-61.4],[2.3,-78.8],[27.4,-63.7],[38.4,-57.9],[46.4,-53.2],[35.2,-36.1],[33.7,-33.8],[22.1,-40.3],[12.7,-45.7],[2.6,-51.4]]},{"n":"教學科技館","k":"teach","lv":6,"p":[[9.5,-93.0],[24.5,-117.8],[67.3,-92.2],[59.8,-79.9],[45.3,-88.6],[38.7,-92.6],[37.1,-89.3],[23.6,-97.4],[17.9,-88.0]]},{"n":"體育館","k":"gym","lv":2,"p":[[-82.9,-67.9],[-96.1,-48.5],[-82.6,-39.9],[-70.6,-32.3],[-66.3,-29.6],[-59.7,-40.3],[-53.3,-50.5]]},{"n":"民生校區禮堂","k":"hall","lv":2,"p":[[-105.9,-33.6],[-131.8,5.9],[-104.5,24.8],[-78.4,-16.5]]},{"n":"學生宿舍與餐廳","k":"dorm","lv":6,"p":[[203.6,-158.6],[177.5,-115.2],[158.9,-84.7],[133.2,-42.6],[120.5,-23.0],[166.2,2.8],[214.5,-80.9],[219.5,-87.3],[244.7,-132.4],[240.0,-135.3]]},{"n":"小東樓","k":"house","lv":2,"p":[[124.8,-15.2],[142.2,-5.6],[162.3,5.5],[150.1,26.8],[132.0,16.4],[112.7,5.2]]},{"n":"民生校區警衛室","k":"guard","lv":1,"p":[[-46.2,158.2],[-55.1,152.7],[-57.3,152.7],[-59.7,157.9],[-49.5,163.8]]}];
// PTU-DATA-END
// 配色依照片：上段淺灰花崗岩、基座深灰石材、白框淡青玻璃、綠色玻璃帷幕、灰色金屬斜屋頂
const U = {
  stone: '#cdc6bc', stone2: '#bcb4a8', base: '#9b9d9e', baseDk: '#83868a', parapet: '#b4ada3',
  win: '#b8d2cc', frame: '#f2f2ed', mull: '#e4e2da',
  curtain: '#58a98a', curtainDk: '#3e8c63', glassPale: '#a9ccc6',
  roof: '#868d92', roofDk: '#6b7276', deck: '#7cc24a',
  cream: '#f1ece1', trim: '#c9a86a', door: '#6d5a48', rail: '#dcd8cf',
};
// 依輪廓多邊形擠出量體（y0 起算），用來做貼合 OSM 輪廓的基座
function extrudePoly(g, pts, h, c, y0 = 0) {
  const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), M(c));
  m.position.y = y0; m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
// 牆面方窗矩陣：在本地 z = zf 的牆面上，第 f0~f0+nF 層、沿 x 每 pitch 一樘白框方窗
function winGrid(k, w, zf, sg, f0, nF, fh, y0 = 0, o = {}) {
  const { pitch = 3.5, ww = 1.5, wh = 1.45, band = false, rot = 0 } = o;
  const n = Math.max(1, Math.round((w - 1.4) / pitch)), p = (w - 1.4) / n;
  for (let f = f0; f < f0 + nF; f++) {
    const y = y0 + f * fh + fh * .34;
    if (band) B(k, U.stone2, w, .3, .12, 0, y0 + f * fh - .12, zf + sg * .07, rot); // 樓層飾帶
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + .7 + p * (i + .5), px = rot ? 0 : x, pz = rot ? x : 0;
      B(k, U.frame, ww + .36, wh + .36, .16, px + (rot ? zf + sg * .05 : 0), y, pz + (rot ? 0 : zf + sg * .05), rot);
      B(k, U.win, ww, wh, .1, px + (rot ? zf + sg * .13 : 0), y, pz + (rot ? 0 : zf + sg * .13), rot);
    }
  }
}
// 一個方正量體（本地座標）：四面開窗、頂部女兒牆
function stoneBox(k, w, d, h, x, z, o = {}) {
  const { f0 = 0, nF = 0, fh = 3.5, wall = U.stone, cap = U.parapet, y0 = 0, pitch = 3.4 } = o;
  const s = sub(k, x, y0, z);
  B(s, wall, w, h, d, 0, 0, 0);
  B(s, cap, w + .5, 1.1, d + .5, 0, h - .3, 0);
  B(s, U.baseDk, w + .15, 1.1, d + .15, 0, 0, 0);
  if (nF) {
    for (const sg of [1, -1]) winGrid(s, w, sg * d / 2, sg, f0, nF, fh, 0, { pitch });
    for (const sg of [1, -1]) winGrid(s, d, sg * w / 2, sg, f0, nF, fh, 0, { pitch, rot: 1 });
  }
  return s;
}
// 屋突：樓梯間、水塔、通風機房（台灣校舍屋頂常見）
function roofTop(k, x, y, z, w = 5, d = 4, h = 3.4, tanks = 2) {
  const s = sub(k, x, y, z);
  B(s, U.parapet, w, h, d, 0, 0, 0); B(s, U.baseDk, w + .3, .4, d + .3, 0, h, 0);
  for (let i = 0; i < tanks; i++) C(s, '#dcdcd6', 1.05, 1.9, w / 2 + 1.8, 0, (i - (tanks - 1) / 2) * 2.5, 12);
  if (tanks) B(s, '#9aa0a4', 3, .3, tanks * 2.5, w / 2 + 1.8, 0, 0);
}
// 五育樓南側門廊的世界座標（校門大道的終點）
const PTU_DOOR = (() => {
  const b = PTU.find(q => q.k === 'main'), [ax, az] = b.p[4], [bx, bz] = b.p[6];
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  return [(ax + bx) / 2 - dz / L * 70, (az + bz) / 2 + dx / L * 70];
})();
// 五育樓：103×66 m 的對稱量體。中央高塔戴灰色人字屋頂（山牆有方格窗），兩側退一階，
// 兩端各一座更高的方塔；長向立面有整片綠色玻璃帷幕直條。北側是低樓層翼（灰瓦斜屋頂
// 講堂＋綠色屋頂平台＋灰石方塊），南側中央伸出門廊、正對校門。皆依空拍與街景照片。
function wuyu(g, b) {
  const [ax, az] = b.p[4], [bx, bz] = b.p[6];           // 北側長邊（約 103 m）
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  const ry = Math.atan2(-dz, dx), nx = -dz / L, nz = dx / L; // 本地 +z 的世界方向＝朝西南（校門側）
  const D = 66, hd = D / 2;
  const k = sub(g, (ax + bx) / 2 + nx * hd, 0, (az + bz) / 2 + nz * hd, ry);
  const fh = 3.5, PH = 3 * fh + 1.4;                    // 裙樓 3 層
  const zF = hd, zB = -hd, zS = hd - 19;                // 南（校門側）、北、主樓南緣
  const dM = zS - zB, zM = (zS + zB) / 2;               // 主樓進深與中心（低樓層翼留在南側）
  const hM = 9 * fh + 1.2, hC = 11 * fh + 1.4, hT = 12.4 * fh + 1.8;

  // 裙樓：整個基地的深灰石材基座，頂部一圈連續窗帶與深挑簷
  B(k, U.base, L, PH, D, 0, 0, 0);
  B(k, U.baseDk, L + .3, 1.6, D + .3, 0, 0, 0);
  for (const [zf, sg] of [[zF, 1], [zB, -1]]) {
    winGrid(k, L - 1, zf, sg, 0, 2, fh, .6, { pitch: 3.6 });
    B(k, U.win, L - 3, 1.9, .2, 0, PH - 2.9, zf + sg * .1);
    B(k, U.frame, L - 3, .3, .9, 0, PH - 1.1, zf + sg * .45); // 挑簷
    for (let x = -L / 2 + 3; x < L / 2 - 1; x += 3.6) B(k, U.frame, .3, 2.1, .3, x, PH - 3, zf + sg * .25);
  }
  for (const sg of [1, -1]) winGrid(k, D - 2, sg * L / 2, sg, 0, 3, fh, .6, { pitch: 3.6, rot: 1 });
  B(k, U.parapet, L + .4, .9, D + .4, 0, PH - .4, 0);

  // 主樓（兩側九層）、中央高塔（十一層）、兩端方塔（最高）
  for (const s of [-1, 1]) {
    const m = sub(k, s * 25.5, PH - .6, zM);                 // 中段：九層
    B(m, U.stone, 17, hM, dM, 0, 0, 0);
    B(m, U.parapet, 17.6, 1.2, dM + .6, 0, hM - .3, 0);
    for (const [zf, sg] of [[dM / 2, 1], [-dM / 2, -1]]) winGrid(m, 17, zf, sg, 0, 9, fh, 0, { band: true });
    roofTop(m, 0, hM - .5, -dM / 4, 5, 4, 3.2, 2);
    const e = sub(k, s * 49, PH - .6, zM + 3);               // 兩端收尾：五層
    B(e, U.stone2, 9, 5 * fh + 1, dM - 8, 0, 0, 0);
    B(e, U.parapet, 9.6, 1.1, dM - 7.4, 0, 5 * fh + .4, 0);
    for (const [zf, sg] of [[(dM - 8) / 2, 1], [-(dM - 8) / 2, -1]]) winGrid(e, 9, zf, sg, 0, 5, fh, 0, { band: true });
  }
  const ct = sub(k, 0, PH - .6, zM);
  B(ct, U.stone, 34, hC, dM, 0, 0, 0);
  B(ct, U.parapet, 34.6, 1.2, dM + .6, 0, hC - .3, 0);
  for (const [zf, sg] of [[dM / 2, 1], [-dM / 2, -1]]) {
    winGrid(ct, 10, zf, sg, 0, 11, fh, 0, { band: true }); // 中央綠帷幕兩側的窗
    for (const s of [-1, 1]) { const c = sub(ct, s * 12, 0, 0); winGrid(c, 10, zf, sg, 0, 11, fh, 0, { band: true }); }
  }
  // 中央整片綠色玻璃帷幕（四～十一層）與其下方的淡青玻璃門廳
  for (const [zf, sg] of [[dM / 2, 1], [-dM / 2, -1]]) {
    B(ct, U.curtainDk, 11.4, 8 * fh, .3, 0, 3 * fh, zf + sg * .1);
    for (let f = 3; f < 11; f++) B(ct, U.curtain, 10.4, fh - .5, .2, 0, f * fh + .25, zf + sg * .26);
    for (const x of [-3.5, 0, 3.5]) B(ct, U.parapet, .35, 8 * fh, .34, x, 3 * fh, zf + sg * .3);
    B(ct, U.glassPale, 11, 3 * fh - .6, .2, 0, .3, zf + sg * .2);
  }
  // 中央人字屋頂與山牆方格窗、屋頂排煙塔（空拍照）
  const gw = 19, gl = 26;                                   // 屋脊前後向，山牆三角面正對長向立面
  G(ct, U.roof, gw, 7.5, gl, 0, hC + .6, 0);
  B(ct, U.roofDk, gw + .6, .5, gl + .5, 0, hC + .4, 0);
  for (const [zf, sg] of [[gl / 2, 1], [-gl / 2, -1]]) {
    B(ct, U.cream, 7.4, 5, .25, 0, hC + 1, zf * .99 + sg * .04);
    for (const x of [-1.9, 0, 1.9]) for (const y of [1.8, 3.4]) B(ct, U.win, 1.3, 1.2, .16, x, hC + y, zf + sg * .16);
  }
  B(ct, U.parapet, 2.6, 4.6, 2.6, -5.8, hC + 5, 0); B(ct, U.baseDk, 3, .4, 3, -5.8, hC + 9.6, 0); // 排煙塔
  // 綠色玻璃帷幕直條：主樓與中央塔交界處各一道，自裙樓頂通到女兒牆（空拍照最醒目的特徵）
  for (const s of [-1, 1]) for (const [xo, cw] of [[18.5, 7], [32.5, 4.6]])
    for (const [zf, sg] of [[zM + dM / 2, 1], [zM - dM / 2, -1]]) {
      const c = sub(k, s * xo, PH - .6, zf);
      B(c, U.curtainDk, cw + .6, hM + 1, .36, 0, 0, 0);
      for (let f = 0; f < 9; f++) B(c, U.curtain, cw, fh - .5, .24, 0, f * fh + .35, sg * .12);
      for (const x of cw > 6 ? [-2.2, 0, 2.2] : [-1.2, 1.2]) B(c, U.parapet, .3, hM + 1, .4, x, 0, sg * .14);
    }
  // 兩端方塔：比主樓高、立面是細密方窗，上段有一大格方窗，深灰石材腰帶
  for (const s of [-1, 1]) {
    const t = stoneBox(k, 15, 46, hT, s * 39.5, zM + 1, { f0: 0, nF: 12, fh, y0: PH - .6, pitch: 3.3 });
    B(t, U.baseDk, 15.3, 4.2, 46.3, 0, 0, 0);
    for (const [zf, sg] of [[23, 1], [-23, -1]]) { // 頂層的大方格窗
      B(t, U.cream, 6, 5, .2, 0, hT - 7.4, zf * .999 + sg * .12);
      for (const x of [-1.4, 1.4]) for (const y of [-1.1, 1.1]) B(t, U.win, 2.1, 1.8, .14, x, hT - 7.4 + 2.4 + y, zf + sg * .2);
    }
    for (const sg of [1, -1]) B(t, U.baseDk, .7, hT - 2, 46.4, sg * 7.6, 0, 0); // 塔角深色石柱
    roofTop(t, 0, hT - .5, -15, 4.5, 4, 3, 2);
  }
  // 校門側低樓層翼（從大門望過去最先看到這一排）：正中央是灰色人字屋頂的大講堂，
  // 山牆三角面正對校門大道；東側是裙樓頂的綠色防水層露台與灰石方塊，西側是米白色低翼
  const sz0 = zF - 7, pr = PH + .55;                      // 低樓層翼帶的中心、裙樓屋頂面
  const hall = sub(k, -2, 0, sz0 + 3);
  B(hall, U.stone, 24, 15, 22, 0, 0, 0);
  G(hall, U.roof, 24.6, 11, 22.6, 0, 15, 0);              // 從大門看到的山形屋頂
  B(hall, U.roofDk, 1.2, 11.4, 1.2, 0, 15, 0);
  for (const [zf, sg] of [[11.3, 1], [-11.3, -1]]) {
    B(hall, U.cream, 11, 8, .22, 0, 15.2, zf * .99 + sg * .06);   // 山牆面的方格窗
    for (const x of [-3, 0, 3]) for (const y of [1.8, 3.8, 5.8]) B(hall, U.win, 2, 1.5, .14, x, 15.2 + y, zf + sg * .17);
    winGrid(hall, 24, zf, sg, 1, 3, 3.6, .5, { pitch: 3.6 });
  }
  for (const sg of [1, -1]) winGrid(hall, 22, sg * 12, sg, 1, 3, 3.6, .5, { pitch: 3.6, rot: 1 });
  const po = sub(hall, 0, 0, 11);                         // 門廳：玻璃牆、柱列、雨庇與台階
  B(po, U.base, 20, 4.6, 7, 0, 0, 0);
  B(po, U.glassPale, 16.4, 4, 6.6, 0, .3, 0);
  for (const x of [-8.6, -2.9, 2.9, 8.6]) B(po, U.cream, 1.4, 5.4, 1.4, x, 0, 2.6);
  B(po, U.frame, 21.5, .5, 8.6, 0, 5.2, 1.4);
  B(po, U.door, 6.4, 3.4, .3, 0, 0, 3.4);
  for (let i = 0; i < 3; i++) B(po, '#cfcbc2', 20 - i * .6, .3, 1.6 + i * 1.6, 0, .75 - i * .25, 4 + i * .8);
  sign(po, '國立屏東大學', 10, 1.5, 0, 6.2, 3.3, '#efece4', '#4a5a52');
  const deck = sub(k, 26, 0, sz0 - 3);                    // 裙樓頂的綠色防水層露台（空拍照最醒目）
  B(deck, U.deck, 24, .3, 17, 0, pr, 0);
  for (const [x, z, w2, d2] of [[0, 8.7, 25, .7], [0, -8.7, 25, .7], [12.7, 0, .7, 18], [-12.7, 0, .7, 18]])
    B(deck, U.parapet, w2, 1.1, d2, x, pr, z);
  B(deck, U.stone2, 6.5, 3.4, 5, 8, pr, -4, 0);           // 露台上的機房
  const nb = stoneBox(k, 15, 19, 15.5, 44, sz0 + 1, { f0: 0, nF: 4, fh: 3.5, wall: U.stone2 });
  roofTop(nb, 0, 15, 0, 4.4, 4, 3, 2);
  const wb = sub(k, -32, 0, sz0 + 2);
  B(wb, U.cream, 30, 10.5, 19, 0, 0, 0);
  B(wb, U.trim, 30.5, .7, 19.5, 0, 10.1, 0); B(wb, U.deck, 28.6, .35, 17.6, 0, 10.5, 0);
  for (const [zf, sg] of [[9.5, 1], [-9.5, -1]]) winGrid(wb, 30, zf, sg, 0, 3, 3.4, .3, { pitch: 3.3 });
  for (const sg of [1, -1]) winGrid(wb, 19, sg * 15, sg, 0, 3, 3.4, .3, { pitch: 3.3, rot: 1 });
  for (let x = -13; x <= 13; x += 4.4) B(wb, U.cream, 1, 3.4, 1, x, 0, 10.4); // 一樓柱廊
}
// 體育館：挑高一層、桶形屋頂與高側窗（校園地圖與空拍）
function gymHall(g, b, info) {
  const { k, w, d } = info, h = 11;
  B(k, '#e9e4da', w, h, d, 0, 0, 0);
  B(k, '#6f8aa6', w + .2, 1.1, d + .2, 0, h - 1.4, 0);
  for (const sg of [1, -1]) {
    for (let x = -w / 2 + 3; x < w / 2 - 1; x += 4.4) B(k, '#cfd6d2', 1, h - 3.2, .3, x, .4, sg * d / 2);
    B(k, '#6c86a0', w - 2, 2.2, .18, 0, h - 4.2, sg * (d / 2 + .08));  // 高側窗帶
    B(k, '#cfe1db', d - 3, 2, .18, sg * (w / 2 + .08), h - 4.2, 0, PI / 2);
  }
  G(k, '#8fa3b4', d + 1.6, 9, w + 1.2, 0, h - 1.2, 0, PI / 2);          // 人字屋頂
  B(k, '#7c92a5', d + 2, .5, w + 1.6, 0, h - 1.3, 0);
  B(k, '#dfe4e2', 2.4, 1.6, w * .6, 0, h + 6.4, 0);                     // 屋脊通風塔
  B(k, '#9aacba', 2.8, .35, w * .6 + .4, 0, h + 8, 0);
  B(k, '#f4f0e6', 9, 4.6, 2.6, 0, 0, d / 2 + 1);            // 門廳雨庇
  B(k, '#6c86a0', 7.4, 3, .2, 0, .6, d / 2 + 2.3);
  for (const x of [-4, 4]) B(k, '#e2ded2', .8, 4.6, .8, x, 0, d / 2 + 2);
  sign(k, '體育館', 5, 1.3, 0, 5.4, d / 2 + 2.45, '#f4f2ec', '#3d5a74');
}
// 禮堂：人字瓦屋頂、正面柱廊與高窗
function auditorium(g, b, info) {
  const { k, w, d } = info, h = 11.5;
  B(k, '#e8dcc8', w, h, d, 0, 0, 0);
  B(k, '#cbbda4', w + .3, .8, d + .3, 0, h - .6, 0);
  G(k, '#b5694a', d + 1.6, 8.5, w + 1, 0, h, 0, PI / 2);
  B(k, '#9c5a3f', d + 2, .5, w + 1.4, 0, h - .2, 0);
  for (const sg of [1, -1]) {
    for (let x = -w / 2 + 4; x < w / 2 - 2; x += 6) { // 高窗
      B(k, '#f4efe4', 3.2, 6.6, .2, x, 2.4, sg * (d / 2 + .05));
      B(k, '#6c86a0', 2.4, 5.8, .14, x, 2.8, sg * (d / 2 + .16));
    }
    B(k, '#d3c4a8', w + .2, .5, .5, 0, 9.4, sg * (d / 2 + .2));
  }
  const p = sub(k, 0, 0, d / 2 + 3);                         // 正面柱廊
  B(p, '#f1e8d6', 16, 7.6, 6.4, 0, 0, 0);
  for (const x of [-6.5, -2.2, 2.2, 6.5]) C(p, '#faf4e8', .7, 7.6, x, 0, 2.8, 10);
  B(p, '#b5694a', 17.5, 1, 7.4, 0, 7.4, 0); G(p, '#b5694a', 7.4, 2.6, 17.5, 0, 8.4, 0);
  B(p, '#6d5a48', 5.2, 4.4, .3, 0, 0, 3.1);
  sign(p, '禮堂', 4.4, 1.3, 0, 5.4, 3.3, '#f6f1e4', '#8a4a33');
}
// 學生宿舍與餐廳：長條形量體分成東段宿舍（六層陽台單元）與西段餐廳（四層），
// 中間以樓梯間相接，屋頂滿佈不鏽鋼水塔（台灣校園宿舍常見）
function dormBld(g, b, { k, w, d }) {
  const fh = 3.2, cut = w * .34;                                   // 西段＝餐廳
  const seg = [[-w / 2, cut, 4, '#f3e8d4'], [-w / 2 + cut, w - cut, 6, '#efe3cf']];
  for (const [x0, len, nF, wall] of seg) {
    const h = nF * fh + 1.1, m = sub(k, x0 + len / 2, 0, 0);
    B(m, wall, len, h, d, 0, 0, 0);
    B(m, '#b8a58a', len + .5, 1.2, d + .5, 0, h - .45, 0);         // 女兒牆
    B(m, '#b7aa95', len + .25, 1.3, d + .25, 0, 0, 0);             // 基座
    for (const sg of [1, -1]) {
      for (let f = 0; f < nF; f++) {
        const y = f * fh;
        for (let x = -len / 2 + 2.6; x < len / 2 - 1.6; x += 4.2) {
          B(m, '#6c86a0', 2.4, 1.7, .14, x, y + 1.1, sg * (d / 2 + .04));
          B(m, '#f6f2e8', 3.5, .25, .95, x, y + 2.9, sg * (d / 2 + .42));   // 窗楣遮陽
          if (nF > 4) { B(m, '#e6dcc8', 3.5, 1.05, .25, x, y + .1, sg * (d / 2 + .55)); B(m, '#cdbfa6', 3.5, .14, .6, x, y, sg * (d / 2 + .42)); }
        }
        B(m, '#ddd0b6', len, .26, .18, 0, y + fh - .26, sg * (d / 2 + .06));
      }
      B(m, '#cfe1db', d - 3, 2.2, .14, sg * (len / 2 + .05), h / 2 - 1, 0, PI / 2); // 山牆高窗
    }
    for (let i = 0; i < Math.max(1, Math.round(len / 34)); i++)
      roofTop(m, (i - (Math.max(1, Math.round(len / 34)) - 1) / 2) * 34, h - .5, d * .18, 5, 4.4, 3, 4);
  }
  const sc = sub(k, -w / 2 + cut, 0, 0);                            // 兩段交界的樓梯間
  B(sc, '#e3d8c2', 7, 6 * fh + 4, d + 1.4, 0, 0, 0);
  B(sc, '#b8a58a', 7.5, 1.1, d + 1.9, 0, 6 * fh + 3.4, 0);
  for (const sg of [1, -1]) for (let f = 0; f < 6; f++) B(sc, '#cfe1db', 4.4, 2.4, .14, 0, f * fh + .9, sg * (d / 2 + .75));
  B(k, '#f1e6d2', 14, 4.2, 5, w / 2 - 12, 0, d / 2 + 2.4);          // 餐廳／宿舍出入口雨庇
  B(k, '#b8a58a', 15, .5, 5.6, w / 2 - 12, 4.2, d / 2 + 2.4);
}
// 教學樓（人文館、教學科技館）：米白牆、逐層水平遮陽板與直櫺、一樓騎樓
function teachBld(g, b, info) {
  const { k, w, d } = info, fh = 3.5, nF = b.lv, h = nF * fh + 1.2;
  B(k, '#f1ebe0', w, h, d, 0, 0, 0);
  B(k, '#cbbfa8', w + .4, 1.2, d + .4, 0, h - .5, 0);
  B(k, '#b2a894', w + .2, 1.1, d + .2, 0, 0, 0);
  for (const sg of [1, -1]) {
    for (let f = 0; f < nF; f++) {
      const y = f * fh;
      B(k, '#6c86a0', w - 2.2, 1.9, .14, 0, y + 1.05, sg * (d / 2 + .04));
      for (let x = -w / 2 + 1.8; x < w / 2 - 1; x += 2.6) B(k, '#faf6ee', .3, 2.1, .28, x, y + .95, sg * (d / 2 + .14));
      B(k, '#e8e0cd', w + .25, .22, .8, 0, y + fh - .5, sg * (d / 2 + .35)); // 遮陽板
      if (f) B(k, '#d7cbb2', w + .2, .3, .18, 0, y - .2, sg * (d / 2 + .08));
    }
    for (let x = -w / 2 + 2; x < w / 2 - 1; x += 5.2) B(k, '#efe9dd', .7, 3.5, .7, x, 0, sg * (d / 2 + .55)); // 騎樓柱
    B(k, '#e8e0cd', w + .3, .35, 1.5, 0, 3.5, sg * (d / 2 + .5));
    for (let f = 0; f < nF; f++) B(k, '#cfe1db', 2, 2.3, .14, 0, f * fh + .9, sg * (w / 2 + .05), PI / 2);
  }
  roofTop(k, -w / 4, h - .6, d * .12, 5, 4.2, 3.2, 2); roofTop(k, w / 4, h - .6, -d * .12, 4, 3.6, 2.6, 3);
}
// 小東樓：兩層、灰瓦斜屋頂的老校舍
function houseBld(g, b, info) {
  const { k, w, d } = info, h = 7.4;
  B(k, '#e3d6c2', w, h, d, 0, 0, 0);
  G(k, '#8a6f5a', d + 1.4, 4.2, w + 1, 0, h, 0, PI / 2);
  B(k, '#7a6150', d + 1.8, .4, w + 1.4, 0, h - .1, 0);
  for (const sg of [1, -1]) for (let f = 0; f < 2; f++) {
    for (let x = -w / 2 + 2.2; x < w / 2 - 1; x += 3.4) B(k, '#6c86a0', 1.8, 1.6, .14, x, f * 3.5 + 1, sg * (d / 2 + .04));
    B(k, '#efe6d6', w + .2, .22, .6, 0, f * 3.5 + 2.9, sg * (d / 2 + .25));
  }
  B(k, '#6d5a48', 2.4, 2.6, .25, 0, 0, d / 2 + .1);
}
function university(g) {
  for (const b of PTU) {
    const info = obb(g, b.p);                               // 最小面積外接矩形當作量體框架
    extrudePoly(g, b.p, .45, '#b9b0a2');                    // 貼合 OSM 輪廓的基座
    if (b.k === 'main') wuyu(g, b);
    else if (b.k === 'gym') gymHall(g, b, info);
    else if (b.k === 'hall') auditorium(g, b, info);
    else if (b.k === 'dorm') dormBld(g, b, info);
    else if (b.k === 'teach') teachBld(g, b, info);
    else if (b.k === 'house') houseBld(g, b, info);
    else guardBld(g, b, info);
  }
  ptuGate(g);
  campusGreen(g);
  bake(g);                                                  // 合併同材質網格，校園一共上萬個小方塊
}
// 警衛室：小方亭、四面玻璃、深灰平頂與出簷
function guardBld(g, b, { k, w, d }) {
  B(k, '#f4eee4', w, 3.4, d, 0, 0, 0);
  for (const sg of [1, -1]) {
    B(k, '#9fd7ee', w - 1.6, 1.5, .14, 0, 1.3, sg * (d / 2 + .05));
    B(k, '#9fd7ee', d - 1.6, 1.5, .14, sg * (w / 2 + .05), 1.3, 0, PI / 2);
  }
  B(k, '#8a6f5a', w + 1.6, .45, d + 1.6, 0, 3.4, 0);
  B(k, '#6d5a48', w + 1.2, .2, d + 1.2, 0, 3.85, 0);
}
// 以最小面積外接矩形求量體框架：回傳對齊長邊的子群組與長、寬
function obb(g, p) {
  const n = p.length;
  let best = null;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % n], Le = Math.hypot(x2 - x1, z2 - z1);
    if (Le < .5) continue;
    const a = Math.atan2(-(z2 - z1), x2 - x1), ca = Math.cos(a), sa = Math.sin(a);
    const lx = p.map(([x, z]) => x * ca - z * sa), lz = p.map(([x, z]) => x * sa + z * ca);
    const w = Math.max(...lx) - Math.min(...lx), d = Math.max(...lz) - Math.min(...lz);
    if (!best || w * d < best.w * best.d) best = { a, ca, sa, w, d, mx: (Math.max(...lx) + Math.min(...lx)) / 2, mz: (Math.max(...lz) + Math.min(...lz)) / 2 };
  }
  let { a, ca, sa, w, d, mx, mz } = best;
  if (d > w) { a -= PI / 2; [w, d] = [d, w]; [mx, mz] = [mz, -mx]; ca = Math.cos(a); sa = Math.sin(a); } // 本地 +x 一律沿長邊
  return { k: sub(g, mx * ca + mz * sa, 0, -mx * sa + mz * ca, a), w, d };
}
// 校門：白色石材門樓，橫樑上是校徽與「國立屏東大學」，右柱掛「民生校區」直式校牌（依實景照）
function ptuGate(g) {
  const gd = PTU.find(b => b.k === 'guard');
  const gx = gd.p.reduce((t, q) => t + q[0] / gd.p.length, 0), gz = gd.p.reduce((t, q) => t + q[1] / gd.p.length, 0);
  const ux = PTU_DOOR[0] - gx, uz = PTU_DOOR[1] - gz, ul = Math.hypot(ux, uz); // 由警衛室指向五育樓門廊
  const ex = ux / ul, ez = uz / ul, dx = ez, dz = -ex;                 // e：進校方向，d：門樓橫向
  const k = sub(g, gx - ex * 15, 0, gz - ez * 15, Math.atan2(-dz, dx));
  const wt = '#f1efe9', wt2 = '#e2dfd7', gy = '#cfcbc2';
  for (const sx of [-1, 1]) {   // 兩支方柱：分段退縮的頂冠
    B(k, wt, 5.4, 10.6, 5, sx * 11, 0, 0);
    B(k, wt2, 6, .5, 5.6, sx * 11, 10.4, 0); B(k, wt, 5.6, 1.5, 5.2, sx * 11, 10.9, 0);
    B(k, wt2, 6.2, .45, 5.8, sx * 11, 12.4, 0);
    for (const sz of [1, -1]) B(k, gy, 3.4, 6.4, .14, sx * 11, 1.6, sz * 2.55);  // 柱身淺凹面
  }
  B(k, wt, 28, 4.4, 4.4, 0, 8, 0);                                     // 招牌橫樑
  B(k, wt2, 29, .5, 5, 0, 12.4, 0); B(k, wt, 28.4, 1.5, 4.6, 0, 12.9, 0); B(k, wt2, 29.4, .45, 5.2, 0, 14.4, 0);
  B(k, wt2, 28.2, .5, 4.8, 0, 7.6, 0);
  for (let x = -12; x <= 12; x += 2.4) B(k, gy, 1.5, 1.1, .16, x, 6.3, 2.25);    // 樑下一排凹格
  B(k, wt, 28, 1.3, 4.4, 0, 5.1, 0);
  for (const sz of [1, -1]) {
    const fy = sz > 0 ? 0 : PI;                                          // 背面要轉 180°，否則是鏡像字
    sign(k, '國立屏東大學', 12.4, 2.5, sz * 2.8, 10.1, sz * 2.3, '#f2f0ea', '#3a3a38', fy);
    sign(k, 'National Pingtung University', 11.6, 1.3, sz * 2.8, 8.4, sz * 2.3, '#f2f0ea', '#6b6a66', fy);
    const e = sub(k, sz * -6.2, 10.1, sz * 2.3);                                       // 校徽：藍框白底、黃日與藍色山形
    for (const [c, r, zo] of [['#2c6cb0', 1.62, .04], ['#f5f3ec', 1.36, .1]])
      add(e, CYL(20), c, 0, 0, sz * zo, r, .05, r, 0, PI / 2, 0);
    add(e, CYL(16), '#f5b800', 0, .5, sz * .16, .58, .05, .58, 0, PI / 2, 0);
    for (const [ox, bw, hh] of [[-.42, 1.5, 1.2], [.52, 1.1, .85]]) add(e, PYR, '#2c6cb0', ox, -1.05, sz * .18, bw, hh, .05);
    B(e, '#2c6cb0', 2.5, .22, .05, 0, -1.1, sz * .2);
    B(k, '#f2f0ea', 2.9, 8.4, .2, sz * 11, 1.6, sz * 2.62);                          // 柱面直式校牌
    '民生校區'.split('').forEach((c, i) => sign(k, c, 2, 2, sz * 11, 8.4 - i * 2.05, sz * 2.74, '#f2f0ea', '#3a3a38', fy));
  }
  B(k, gy, 30, .25, 14, 0, 0, 0);                                      // 門前鋪面
  for (const sx of [-1, 1]) { B(k, '#ffd23f', .28, 5.5, .28, sx * 8.2, 0, 4.2); B(k, '#ffd23f', 3.4, .5, .12, sx * 8.2, 4.9, 4.2); }
  for (const sx of [-1, 1]) { C(k, '#f0f0ec', .5, 1, sx * 4.4, 0, 4.6, 12); C(k, '#d23b2e', .55, .18, sx * 4.4, 1, 4.6, 14); }
  // 校門大道：鋪面、兩側行道樹與路燈，直通五育樓門廊
  const mid = sub(g, gx + ex * (ul / 2 - 10), 0, gz + ez * (ul / 2 - 10), Math.atan2(-dz, dx));
  B(mid, '#cfcbc2', 17, .18, ul - 10, 0, .06, 0);
  for (let t = 14; t < ul - 24; t += 12) for (const q of [-1, 1]) {
    tree(g, gx + ex * t + dx * q * 14, gz + ez * t + dz * q * 14, 1.3, (t / 12 | 0) % 3 === 1 ? 1 : 0);
    const lp = sub(g, gx + ex * t + dx * q * 9.4, 0, gz + ez * t + dz * q * 9.4);
    C(lp, '#5b6268', .17, 4.6, 0, 0, 0, 8); S(lp, '#fff3c0', .42, 0, 4.8, 0, .8);
  }
}
// 校園綠化：校舍周邊與大道兩側的喬木，避開校舍本體與校門大道
function campusGreen(g) {
  const box = PTU.map(b => {
    const xs = b.p.map(p => p[0]), zs = b.p.map(p => p[1]);
    return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  });
  const dist = (x, z) => Math.min(...box.map(([x0, x1, z0, z1]) =>
    Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0, k = 0; i < 900 && k < 48; i++) {
    const x = -170 + rnd() * 420, z = -200 + rnd() * 370, d = dist(x, z);
    if (d < 7 || d > 48) continue;                          // 太靠校舍或離開校園範圍就不種
    if (Math.hypot(x - PTU_DOOR[0], z - PTU_DOOR[1]) < 30) continue;   // 讓出門廊前廣場
    tree(g, x, z, 1.15 + rnd() * .4, k % 4 === 0 ? 1 : k % 7 === 0 ? 2 : 0); k++;
  }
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
  schoolBlock(s, -40, -8.4, 35, 47.6, 8, { cor: 'n' }); // 西南：非營利幼兒園（兩層樓）
  stairTower(s, -44, 41.3, 8, 12.6, 10.5);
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
  for (const [u, v, sc] of [[70, -36, 1.7], [90, -30, 1.8], [107, -38, 1.6], [74, -10, 1.6], [100, -12, 1.7], [114, -24, 1.5], [66, 30, 1.6], [110, 32, 1.5]]) tree(s, u, v, sc, 0);
  B(s, '#8d9096', 50, .16, 18, 87, 0, 11);
  for (let u = 64; u < 111; u += 2.8) B(s, '#ffffff', .15, .2, 5, u, 0, 4.5);
  for (const [u, c] of [[67, '#ff6b6b'], [75.4, '#ffffff'], [84, '#4aa8e8'], [95, '#ffd23f']]) { B(s, c, 2, 1.1, 4.2, u, .2, 4.5); B(s, '#eaf4fb', 1.8, .8, 2.4, u, 1.3, 4.7); }
  B(s, '#d8d2c4', 14, .18, 10, 117, 0, 11);
  for (const v of [5, 17]) { B(s, SC.base, 1.8, .5, 1.8, 123, 0, v); B(s, SC.trim, 1.4, 4.2, 1.4, 123, .5, v); B(s, SC.cream, 1.7, .3, 1.7, 123, 4.7, v); }
  B(s, SC.cream, 1.6, 1.1, 13.4, 123, 4, 11); B(s, SC.trim, 1.7, .25, 13.6, 123, 5.1, 11);
  B(s, SC.wall, 3, 3, 3.2, 119, 0, 20.5); B(s, SC.trim, 3.4, .4, 3.6, 119, 3, 20.5); B(s, SC.win, 3.05, 1.2, 2.2, 119, 1.3, 20.5); // 警衛室
  sign(s, '復興國小', 8, 1.8, 123.9, 2.6, 11, '#ffffff', '#c2452d', PI / 2);
  // 東北角：太陽能屋頂的活動中心與綠色屋頂的游泳池
  schoolBlock(s, 50, 74, -96, -52, 11, { wall: '#f2f2ee', trim: '#d9dcdf' });
  B(s, '#eef2f0', 16.4, 7, 51.4, 84.4, 0, -87.7); B(s, '#7fc7a0', 17.2, .5, 52, 84.4, 7, -87.7);
  for (let v = -110; v < -64; v += 6) B(s, '#e9efe9', 17.4, .6, .4, 84.4, 7.3, v);
  // 校園周邊樹列與師生
  for (let u = -60; u <= 46; u += 9) tree(s, u, -36.5, 1.2, u % 2 ? 0 : 2);
  for (let v = -18; v <= 70; v += 11) tree(s, -132, v, 1.2, 0);
  for (const [u, v, c] of [[-4, 12, '#ff7a59'], [10, 6, '#4aa8e8'], [18, 22, '#ffcf4a'], [-70, -10, '#3fae6a'], [-55, 40, '#ff9fb2'], [-86, 60, '#4aa8e8'], [-110, 4, '#ff7a59'], [-104, 14, '#ffcf4a'], [116, 13, '#2d5c8a']]) person(s, u, v, c);
  bake(g);
}

const BUILDERS = {
  sugaroffice, sugarmuseum, university, school, yokebridge,
  victory, tobacco, countypark, library, nightmarket, academy, gate, museum, station, theater, river, market, sugar, craft,
  cifeng, haifeng,
  temple: (g, lm) => temple(g, false),
  zongsheng,
  hall: (g, lm) => hall(g, false),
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
  if (lm.id === 'xiao') g.scale.set(.65, 1, 1); // 空拍：寬約 16 m、深約 26 m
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
