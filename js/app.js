// 屏東市 3D 可愛地圖：主程式
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildLandmark, buildAnimal, makeCar, makeBus, makeRegionVehicle, makeTrainCar, SHARED, BOX, GABLE, PYR } from './models.js';

const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem('ptcc-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ptcc-' + k, JSON.stringify(v)); } catch { /* 沒有 localStorage 也能玩 */ } },
};

// ---------------- 文字（中 / 英） ----------------
const CATS = {
  creative: { zh: '🏡 眷村文創', en: '🏡 Creative', c: '#f08a4b' },
  heritage: { zh: '🏯 古蹟廟宇', en: '🏯 Heritage', c: '#de4f3f' },
  park: { zh: '🌳 公園水岸', en: '🌳 Parks', c: '#3fae6a' },
  city: { zh: '🏙️ 城市地標', en: '🏙️ City', c: '#3f8fd6' },
  food: { zh: '🍢 夜市美食', en: '🍢 Food', c: '#e6a020' },
  campus: { zh: '🎓 校園', en: '🎓 Campus', c: '#8a63d2' },
};
const T = {
  zh: {
    title: '🌴 屏東市 3D 可愛地圖', sub: () => `${LMS.length} 個景點｜眷村文創・古蹟廟宇・夜市美食・校園・大武山`,
    collapse: '⚙️ 收合', expand: '⚙️ 展開', morning: '🌅 晨', noon: '☀️ 晝', dusk: '🌇 夕', night: '🌙 夜',
    tour: '🎬 自動導覽', bus: '🚌 搭車逛屏東', flow: '⏩ 時間流動', fire: '🎆 星光煙火', rain: '🌧️ 下雨',
    top: '🗺️ 俯視', iso: '🧊 3D 視角', music: '🎵 音樂：關', musicOn: '🎵 音樂：開', sfx: '🔊 音效', labels: '🏷️ 地標：開', labelsOff: '🏷️ 地標：關',
    share: '🔗 分享視角', post: '📸 明信片', home: '🏠 城市全景', pano: '🏔️ 高屏溪眺望', mini: '🗺️ 雷達小地圖', panoHi: '🏔️ 從高屏溪眺望屏東市與大武山', scenic: '🌄 風景點',
    help: '左鍵旋轉 · 右鍵平移 · 滾輪縮放 · 點車可跟隨 · 找 3 隻隱藏動物',
    all: '全部', search: '🔍 搜尋景點（夜市、廟、公園…）', overview: '🗺️ 屏東市全景',
    stamped: '🎴 已收集這枚章', getStamp: (n, k) => `🎴 獲得「${n}」章！（${k}/${LMS.length}）`, fly: '📍 飛過去', nav: '🧭 Google 導航', view: '🔎 地圖查看', navOpen: '🧭 已在 Google 地圖開啟', modes: { driving: '🚗 開車', walking: '🚶 步行', transit: '🚌 大眾運輸' }, routeBtn: '🧭 未收集景點路線', routeNone: '已經集滿所有章了！', routeNote: n => `最多一次 10 站，目前規劃 ${n} 站，起點為你的位置。`, next: '下一站 ➜',
    stampBook: '🎴 屏東集章冊', animals: '🥚 隱藏動物', animalHint: '提示：一隻在公園的樹上、一隻在萬年溪邊、一隻在眷村屋頂。',
    found: n => `🎉 找到${n}了！`, aNames: { monkey: '阿猴小猴', egret: '萬年溪白鷺鷥', cat: '眷村橘貓' },
    shareOk: '🔗 已複製這個景點的連結', shareNo: '🔗 請從網址列複製連結', shareFirst: '先點一個景點，再分享視角',
    postTitle: '📸 屏東明信片', postHint: '在圖片上按右鍵（手機長按）即可儲存。', postGreet: '來自屏東的問候',
    certTitle: '🏆 屏東市集章達人', certText: () => `恭喜集滿 ${LMS.length} 枚屏東市景點章！`,
    busOn: '🚌 觀光巴士出發！從屏東車站繞一圈', tourOn: '🎬 自動導覽開始（點地圖可停止）', followCar: '🚗 跟著這台車（拖曳地圖可取消）', followTrain: '🚆 跟著自強號往屏東（拖曳地圖可取消）', trainArrive: '🚉 自強號抵達屏東車站，停靠 30 秒',
    wxOff: '☀️ 屏東市',
  },
  en: {
    title: '🌴 Pingtung City 3D Cute Map', sub: () => `${LMS.length} spots | Military villages · Heritage · Night market · Campus · Dawu range`,
    collapse: '⚙️ Hide', expand: '⚙️ Menu', morning: '🌅 Dawn', noon: '☀️ Noon', dusk: '🌇 Dusk', night: '🌙 Night',
    tour: '🎬 Auto tour', bus: '🚌 Bus tour', flow: '⏩ Time flow', fire: '🎆 Fireworks', rain: '🌧️ Rain',
    top: '🗺️ Top view', iso: '🧊 3D view', music: '🎵 Music: off', musicOn: '🎵 Music: on', sfx: '🔊 Sound', labels: '🏷️ Labels: on', labelsOff: '🏷️ Labels: off',
    share: '🔗 Share view', post: '📸 Postcard', home: '🏠 City view', pano: '🏔️ River view', mini: '🗺️ Mini map', panoHi: '🏔️ Pingtung and the Dawu range, seen from the Gaoping River', scenic: '🌄 Scenic view',
    help: 'Left-drag rotate · Right-drag pan · Wheel zoom · Click a car to follow · Find 3 hidden animals',
    all: 'All', search: '🔍 Search spots…', overview: '🗺️ Whole city',
    stamped: '🎴 Stamp collected', getStamp: (n, k) => `🎴 New stamp: ${n} (${k}/${LMS.length})`, fly: '📍 Fly there', nav: '🧭 Google Maps', view: '🔎 View on map', navOpen: '🧭 Opened in Google Maps', modes: { driving: '🚗 Drive', walking: '🚶 Walk', transit: '🚌 Transit' }, routeBtn: '🧭 Route to uncollected', routeNone: 'You have every stamp!', routeNote: n => `Up to 10 stops per route; ${n} planned, starting from your location.`, next: 'Next ➜',
    stampBook: '🎴 Pingtung Stamp Book', animals: '🥚 Hidden animals', animalHint: 'Hints: one in a park tree, one by Wannian Creek, one on a village roof.',
    found: n => `🎉 You found the ${n}!`, aNames: { monkey: 'Ahou monkey', egret: 'creek egret', cat: 'village cat' },
    shareOk: '🔗 Link copied', shareNo: '🔗 Copy the link from the address bar', shareFirst: 'Pick a spot first, then share',
    postTitle: '📸 Pingtung Postcard', postHint: 'Right-click (or long-press) the image to save it.', postGreet: 'Greetings from Pingtung',
    certTitle: '🏆 Pingtung Stamp Master', certText: () => `You collected all ${LMS.length} Pingtung City stamps!`,
    busOn: '🚌 The tour bus departs from Pingtung Station', tourOn: '🎬 Auto tour (click the map to stop)', followCar: '🚗 Following this car (drag to stop)', followTrain: '🚆 Riding along with the Tze-Chiang express to Pingtung (drag to stop)', trainArrive: '🚉 The Tze-Chiang express has arrived at Pingtung Station (30 s stop)',
    wxOff: '☀️ Pingtung',
  },
};
let LANG = store.get('lang', 'zh');
const t = k => T[LANG][k];

// ---------------- 載入資料 ----------------
async function loadJSON(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ' ' + res.status);
  const total = +res.headers.get('Content-Length') || 0;
  const reader = res.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onProgress(got, total); }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  return JSON.parse(new TextDecoder().decode(buf));
}
const lbar = $('#lbar'), lmsg = $('#lmsg');
let MAP, LMS, TER;
try {
  LMS = await loadJSON('data/landmarks.json', () => {});
  MAP = await loadJSON('data/map.json', (g, tot) => {
    lbar.style.width = (tot ? g / tot * 60 : Math.min(60, g / 31000)) + '%';
    lmsg.textContent = `正在搭建屏東市… ${(g / 1048576).toFixed(1)} MB`;
  });
  TER = await loadJSON('data/terrain.json', (g, tot) => {
    lbar.style.width = 60 + (tot ? g / tot * 40 : Math.min(38, g / 34000)) + '%';
    lmsg.textContent = `正在堆出大武山… ${(g / 1048576).toFixed(1)} MB`;
  });
  // 勝利星村園區的眷舍與老樹（scripts/build_victory.py）
  const vic = LMS.find(l => l.id === 'victory');
  if (vic) vic.area = await loadJSON('data/victory.json', () => {});
} catch (e) {
  lmsg.textContent = '地圖資料載入失敗，請重新整理頁面。'; throw e;
}
lmsg.textContent = '正在種椰子樹…';
await new Promise(r => setTimeout(r, 30));

// ---------------- 場景 ----------------
const app = $('#app');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const VIEW = 520, FOV = 32;
const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 2, 240000);
const REF = VIEW / (2 * Math.tan(FOV / 2 * Math.PI / 180)); // 「縮放倍率」= REF / 鏡頭距離
function fitCamera() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
// 從高屏溪往東看（Google Earth 視角方位 101°）：鏡頭在西北西、看向東南東
const HEAD = (TER.view.heading) * Math.PI / 180;
const LOOK = new THREE.Vector3(Math.sin(HEAD), 0, -Math.cos(HEAD));
const THETA_E = Math.atan2(-LOOK.x, -LOOK.z);
const ISO_DIR = new THREE.Vector3().setFromSphericalCoords(1, .9, THETA_E);
const [MINX, MINZ, MAXX, MAXZ] = MAP.bounds;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = .09;
controls.screenSpacePanning = false;
controls.minDistance = REF / 14; controls.maxDistance = 70000;
controls.minPolarAngle = .0; controls.maxPolarAngle = 1.56;
controls.zoomToCursor = true;
controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
const zoomOf = () => REF / camera.position.distanceTo(controls.target);
const START = new THREE.Vector3(MAP.lmPos.nightmarket[0], 0, MAP.lmPos.nightmarket[1]);
controls.target.copy(START);
camera.position.copy(START).addScaledVector(ISO_DIR, REF / .55);
scene.fog = new THREE.Fog('#d8f0ff', 7000, 95000);

const hemi = new THREE.HemisphereLight('#d8ecff', '#b8a888', .85); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 1.35); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .6;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 3000;

const U = { night: { value: 0 } };
function patchWindows(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uNight = U.night;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vec4 wp4 = vec4(transformed, 1.0); vec3 nn = objectNormal;
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4; nn = mat3(instanceMatrix) * nn;
      #endif
      wp4 = modelMatrix * wp4; vWP = wp4.xyz; vWN = normalize(mat3(modelMatrix) * nn);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uNight; varying vec3 vWP; varying vec3 vWN;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float winM = 0.0, winL = 0.0;
      if (abs(vWN.y) < 0.5 && vWP.y > 1.4) {
        vec2 tg = normalize(vec2(-vWN.z, vWN.x));
        float hc = dot(vWP.xz, tg) / 2.6, fy = vWP.y / 3.2;
        float wx = fract(hc), wy = fract(fy);
        if (wx > 0.24 && wx < 0.76 && wy > 0.34 && wy < 0.78) { winM = 1.0; winL = step(0.42, h21(floor(vec2(hc, fy)) + floor(vWP.xz / 40.0))); }
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.58, 0.72), winM * 0.7);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.0, 0.8, 0.45) * winM * winL * uNight * 0.95;`);
  };
  return mat;
}

// ---------------- 地形：屏東平原、大武山山脈、高屏溪 ----------------
const BW = MAXX - MINX, BD = MAXZ - MINZ, CX = (MINX + MAXX) / 2, CZ = (MINZ + MAXZ) / 2;
const TX0 = TER.x0, TZ0 = TER.z0, TS = TER.step, TNX = TER.nx, TNZ = TER.nz, TY = TER.y;
const TX1 = TX0 + (TNX - 1) * TS, TZ1 = TZ0 + (TNZ - 1) * TS;
function heightAt(x, z) { // 與地形網格同一種三角形切法
  const fi = (x - TX0) / TS, fj = (z - TZ0) / TS;
  const i = Math.max(0, Math.min(TNX - 2, Math.floor(fi))), j = Math.max(0, Math.min(TNZ - 2, Math.floor(fj)));
  const ax = Math.min(1, Math.max(0, fi - i)), az = Math.min(1, Math.max(0, fj - j));
  const a = TY[j * TNX + i], b = TY[j * TNX + i + 1], c = TY[(j + 1) * TNX + i], d = TY[(j + 1) * TNX + i + 1];
  return ax + az <= 1 ? a + (b - a) * ax + (c - a) * az : d + (c - d) * (1 - ax) + (b - d) * (1 - az);
}
const inCity = (x, z, m = 0) => x > MINX - m && x < MAXX + m && z > MINZ - m && z < MAXZ + m;
{
  const n = TNX * TNZ, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new THREE.Color(), c2 = new THREE.Color();
  const FIELDS = ['#c4e49e', '#acd98b', '#d3e9a8', '#dce7a2', '#a2d283', '#bfe0a0'];
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let j = 0; j < TNZ; j++) for (let i = 0; i < TNX; i++) {
    const k = j * TNX + i, x = TX0 + i * TS, z = TZ0 + j * TS, y = TY[k];
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    if (y < 60) c.set(FIELDS[Math.floor(hash(Math.floor(x / 700), Math.floor(z / 700)) * FIELDS.length)]);
    else if (y < 400) c.set('#8cc66c').lerp(c2.set('#5fae5a'), (y - 60) / 340);
    else if (y < 1600) c.set('#5aa85a').lerp(c2.set('#3f8f55'), (y - 400) / 1200);
    else if (y < 2600) c.set('#4a8a5c').lerp(c2.set('#6f9478'), (y - 1600) / 1000);
    else c.set('#7f9c8c').lerp(c2.set('#a9b8b4'), Math.min(1, (y - 2600) / 700));
    const d = Math.hypot(Math.max(MINX - x, 0, x - MAXX), Math.max(MINZ - z, 0, z - MAXZ));
    if (d < 1600) c.lerp(c2.set('#d4ebb4'), 1 - d / 1600);
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  const idx = new Uint32Array((TNX - 1) * (TNZ - 1) * 6); let o = 0;
  for (let j = 0; j < TNZ - 1; j++) for (let i = 0; i < TNX - 1; i++) {
    const a = j * TNX + i, b = a + 1, cc = a + TNX, dd = cc + 1;
    idx[o++] = a; idx[o++] = cc; idx[o++] = b; idx[o++] = b; idx[o++] = cc; idx[o++] = dd;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const terrain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  terrain.receiveShadow = true; scene.add(terrain);
  const city = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#d4ebb4' }));
  city.position.set(CX, 0, CZ); city.receiveShadow = true; scene.add(city);
  const far = new THREE.Mesh(new THREE.CircleGeometry(230000, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#b5dc96' }));
  far.position.set(CX, -40, CZ); scene.add(far);
}
// 沿地形鋪的帶狀物（河床、道路、鐵路）；fy 有值時是固定高度（橋面）
function drape(list, yOff, maxSeg = 110) {
  const pos = [], idx = []; let v = 0;
  for (const [src, w, fy, crossW] of list) {
    const h = w / 2, cw = (crossW ?? w) / 2;
    // 橫斷面取最高點：寬河床與水道用同一個高度，水道才不會被河床蓋住
    const Hc = (x, z, ux, uz) => { if (typeof fy === 'function') return fy(x, z); if (fy != null) return fy; let m = -1e9; for (let k = -2; k <= 2; k++) m = Math.max(m, heightAt(x + ux * k / 2 * cw, z + uz * k / 2 * cw)); return m + yOff; };
    const pts = [];
    for (let i = 0; i < src.length - 2; i += 2) {
      const x1 = src[i], z1 = src[i + 1], x2 = src[i + 2], z2 = src[i + 3];
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / maxSeg));
      for (let k = 0; k < n; k++) pts.push(x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n);
    }
    pts.push(src[src.length - 2], src[src.length - 1]);
    for (let i = 0; i < pts.length - 2; i += 2) {
      const x1 = pts[i], z1 = pts[i + 1], x2 = pts[i + 2], z2 = pts[i + 3];
      let dx = x2 - x1, dz = z2 - z1; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const nx = -dz * h, nz = dx * h, y1 = Hc(x1, z1, -dz, dx), y2 = Hc(x2, z2, -dz, dx);
      pos.push(x1 + nx, y1, z1 + nz, x1 - nx, y1, z1 - nz, x2 - nx, y2, z2 - nz, x2 + nx, y2, z2 + nz);
      idx.push(v, v + 2, v + 1, v, v + 3, v + 2); v += 4;
    }
    for (let i = 0; i < src.length; i += 2) {
      const cx = src[i], cz = src[i + 1];
      const j = Math.min(i, src.length - 4), sdx = src[j + 2] - src[j], sdz = src[j + 3] - src[j + 1], sl = Math.hypot(sdx, sdz) || 1;
      const yc = Hc(cx, cz, -sdz / sl, sdx / sl);
      pos.push(cx, yc, cz);
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; pos.push(cx + Math.cos(a) * h, yc, cz + Math.sin(a) * h); }
      for (let k = 0; k < 10; k++) idx.push(v, v + 1 + ((k + 1) % 10), v + 1 + k);
      v += 11;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function outsideRuns(fl, m = 60) { // 切掉落在城市模型範圍裡的段落
  const runs = []; let cur = [];
  for (let i = 0; i < fl.length - 2; i += 2) {
    const mx = (fl[i] + fl[i + 2]) / 2, mz = (fl[i + 1] + fl[i + 3]) / 2;
    if (inCity(mx, mz, m)) { if (cur.length >= 4) runs.push(cur); cur = []; continue; }
    if (!cur.length) cur.push(fl[i], fl[i + 1]);
    cur.push(fl[i + 2], fl[i + 3]);
  }
  if (cur.length >= 4) runs.push(cur);
  return runs;
}
const lenOf = fl => { let L = 0; for (let i = 0; i < fl.length - 2; i += 2) L += Math.hypot(fl[i + 2] - fl[i], fl[i + 3] - fl[i + 1]); return L; };
const maxH = fl => { let m = -1e9; for (let i = 0; i < fl.length; i += 2) m = Math.max(m, heightAt(fl[i], fl[i + 1])); return m; };
const BOXC = new THREE.BoxGeometry(1, 1, 1);
// 點到折線最近處：沿線距離 d、橫向距離 dist、全長 L
function nearOnLine(fl, x, z) {
  let acc = 0, best = { d: 0, dist: 1e18, L: 0 };
  for (let i = 0; i < fl.length - 2; i += 2) {
    const x1 = fl[i], z1 = fl[i + 1], dx = fl[i + 2] - x1, dz = fl[i + 3] - z1, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2);
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2)), ex = x1 + dx * t - x, ez = z1 + dz * t - z, dd = Math.hypot(ex, ez);
    if (dd < best.dist) best = { d: acc + t * L, dist: dd };
    acc += L;
  }
  best.L = acc; return best;
}
// 市區鐵路高架（屏東線已高架化）：橋面與屏東車站月台同高，西側出城處以引道坡接回地面
const CITY_RAIL = 11.45;
const nearMapRail = (x, z) => MAP.rails.some(fl => nearOnLine(fl, x, z).dist < 12);
function cityRailDeck(x, z) { // 不在市區高架範圍時回傳 null
  if (!(inCity(x, z, 40) || (x < MINX && x > MINX - 450 && nearMapRail(x, z)))) return null;
  const k = Math.max(0, Math.min(1, (x - (MINX - 410)) / 650)), e = k * k * (3 - 2 * k), g = heightAt(x, z) + 2.1;
  return g + (CITY_RAIL - g) * e;
}
// 長橋：首尾相接的橋段合成一組、共用最高的橋面高度，只在整組兩端做引道坡，接回地面道路
const DECKS = { road: [], rail: [] };
function groupDecks(runs, yOff, ramp, cityFy = null) {
  // 端點與往外的方向；兩段要「端點相近、方向相接」才算同一座橋（排除對向車道或並行軌道的端點剛好靠在一起）
  const ends = r => { const f = r.fl, n = f.length; return [[f[0], f[1], f[0] - f[2], f[1] - f[3]], [f[n - 2], f[n - 1], f[n - 2] - f[n - 4], f[n - 1] - f[n - 3]]]; };
  const joins = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30 && (p[2] * q[2] + p[3] * q[3]) / (Math.hypot(p[2], p[3]) * Math.hypot(q[2], q[3]) || 1) < -.5;
  const touch = (r, p) => runs.some(o => o !== r && ends(o).some(q => joins(p, q)));
  const gid = runs.map((_, i) => i), find = i => gid[i] === i ? i : (gid[i] = find(gid[i]));
  runs.forEach((a, i) => runs.forEach((b, j) => { if (j > i && ends(a).some(p => ends(b).some(q => joins(p, q)))) gid[find(i)] = find(j); }));
  // 接到市區高架的橋段：那一端不做坡，整組高度對齊市區高架
  const atCity = p => cityFy != null && inCity(p[0], p[1], 80);
  const top = {}, city = {};
  runs.forEach((r, i) => { const g = find(i); top[g] = Math.max(top[g] ?? -1e9, r.base); if (ends(r).some(atCity)) city[g] = true; });
  runs.forEach((r, i) => {
    const g0 = find(i), fy = city[g0] ? cityFy : top[g0], [a, b] = ends(r), freeA = !touch(r, a) && !atCity(a), freeB = !touch(r, b) && !atCity(b), L = lenOf(r.fl), R = Math.min(ramp, L / 2.2);
    r.h = (x, z) => {
      if (!freeA && !freeB) return fy;
      const n = nearOnLine(r.fl, x, z); let k = 1;
      if (freeA) k = Math.min(k, n.d / R); if (freeB) k = Math.min(k, (L - n.d) / R);
      if (k >= 1) return fy;
      const g = heightAt(x, z) + yOff, e = k * k * (3 - 2 * k);
      return g + (fy - g) * e;
    };
  });
}
// 跑在某條路線上的車輛／列車高度：在所屬長橋上用橋面高度，否則貼地
function routeY(kind, srcs, x, z, yOff) {
  if (kind === 'rail') { const c = cityRailDeck(x, z); if (c != null) return c + .3; }
  let best = null, bd = 1e18;
  for (const d of DECKS[kind]) {
    if (srcs && !srcs.has(d.src)) continue;
    const n = nearOnLine(d.fl, x, z);
    if (n.dist < d.w / 2 + 4 && n.dist < bd) { bd = n.dist; best = d; }
  }
  return best ? best.h(x, z) + (kind === 'rail' ? .3 : 0) : heightAt(x, z) + yOff;
}
const regMat = c => { const m = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }); return m; };
{
  // 河川：河床＋水道
  const bed = [], ch = [];
  for (const [bw, cw, fl] of TER.rivers) for (const r of outsideRuns(fl, 120)) { bed.push([r, bw]); ch.push([r, cw, undefined, bw]); }
  const mb = new THREE.Mesh(drape(bed, 1.4), regMat('#e8dfc2')); mb.receiveShadow = true; scene.add(mb);
  const mc = new THREE.Mesh(drape(ch, 2.4), new THREE.MeshLambertMaterial({ color: '#4fb3e8', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); scene.add(mc);
  // 道路與鐵路；長橋（高屏大橋、鐵路橋、高架）抬高並加橋墩
  const RWID = [24, 18, 13], edge = [], top = [], decks = [], deckEdge = [], rail = [], piers = [];
  const addPiers = (fl, fy, every = 55) => {
    let acc = 0;
    for (let i = 0; i < fl.length - 2; i += 2) {
      const x1 = fl[i], z1 = fl[i + 1], x2 = fl[i + 2], z2 = fl[i + 3], L = Math.hypot(x2 - x1, z2 - z1);
      for (let s = (every - acc) % every; s < L; s += every) { const x = x1 + (x2 - x1) * s / L, z = z1 + (z2 - z1) * s / L; piers.push([x, z, heightAt(x, z) - 1, typeof fy === 'function' ? fy(x, z) : fy]); }
      acc = (acc + L) % every;
    }
  };
  TER.roads.forEach(([cl, br, fl], src) => { for (const r of outsideRuns(fl, 40)) {
    if (br && lenOf(r) > 300) DECKS.road.push({ fl: r, w: RWID[cl], base: maxH(r) + 10, src });
    else { edge.push([r, RWID[cl] + 3]); top.push([r, RWID[cl]]); }
  } });
  TER.rails.forEach(([br, fl], src) => { for (const r of outsideRuns(fl, 40)) {
    if (br && lenOf(r) > 300) DECKS.rail.push({ fl: r, w: 8, base: maxH(r) + 9, src });
    else rail.push([r, 5]);
  } });
  groupDecks(DECKS.road, 2, 200); groupDecks(DECKS.rail, 2.1, 260, CITY_RAIL);
  for (const d of DECKS.road) { decks.push([d.fl, d.w, d.h]); deckEdge.push([d.fl, d.w + 2.5, (x, z) => d.h(x, z) - .6]); addPiers(d.fl, d.h); }
  for (const d of DECKS.rail) { decks.push([d.fl, 8, d.h]); deckEdge.push([d.fl, 9.5, (x, z) => d.h(x, z) - .6]); addPiers(d.fl, d.h, 45); rail.push([d.fl, 3.2, (x, z) => d.h(x, z) + .3]); }
  scene.add(new THREE.Mesh(drape(edge, 1.6), regMat('#cbbca1')), new THREE.Mesh(drape(top, 2), regMat('#fffaf1')));
  scene.add(new THREE.Mesh(drape(deckEdge, 0), regMat('#b9b2a6')), new THREE.Mesh(drape(decks, 0), regMat('#f4efe6')));
  scene.add(new THREE.Mesh(drape(rail, 2.4), regMat('#8d8378')));
  // 下淡水溪舊鐵橋：曲弦桁架
  const beams = [];
  const beamM = (a, b, t) => { beams.push([a, b, t]); };
  for (const [, fl] of TER.bridges) {
    const fy = maxH(fl) + 8;
    addPiers(fl, fy, 62);
    const tmp = new THREE.Mesh(drape([[fl, 6, fy]], 0), regMat('#7a6f66')); scene.add(tmp);
    for (let i = 0; i < fl.length - 2; i += 2) {
      const x1 = fl[i], z1 = fl[i + 1], x2 = fl[i + 2], z2 = fl[i + 3], L = Math.hypot(x2 - x1, z2 - z1);
      const ux = (x2 - x1) / L, uz = (z2 - z1) / L, nx = -uz, nz = ux;
      for (let s0 = 0; s0 + 20 < L; s0 += 62) {
        const span = Math.min(62, L - s0);
        for (const side of [-3.3, 3.3]) {
          const P = (t, up) => [x1 + ux * (s0 + t * span) + nx * side, fy + (up ? 4 + 5 * Math.sin(Math.PI * t) : 0), z1 + uz * (s0 + t * span) + nz * side];
          const N = 6;
          for (let k = 0; k < N; k++) {
            const t0 = k / N, t1 = (k + 1) / N;
            beamM(P(t0, 1), P(t1, 1), .8); beamM(P(t0, 0), P(t1, 0), .7);
            beamM(P(t0, 0), P(t0, 1), .5); beamM(k < N / 2 ? P(t0, 0) : P(t1, 0), k < N / 2 ? P(t1, 1) : P(t0, 1), .45);
          }
          beamM(P(1, 0), P(1, 1), .5);
        }
      }
    }
  }
  const bm = new THREE.InstancedMesh(BOXC, new THREE.MeshLambertMaterial({ color: '#4d535c' }), beams.length);
  const d = new THREE.Object3D(), A = new THREE.Vector3(), Bv = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  beams.forEach(([a, b, t], i) => {
    A.set(...a); Bv.set(...b); const dir = Bv.clone().sub(A), L = dir.length();
    d.position.copy(A).add(Bv).multiplyScalar(.5); d.quaternion.setFromUnitVectors(Y, dir.normalize()); d.scale.set(t, L, t); d.updateMatrix(); bm.setMatrixAt(i, d.matrix);
  });
  bm.castShadow = true; scene.add(bm);
  const pm = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial({ color: '#d6d0c6' }), piers.length);
  d.quaternion.identity();
  piers.forEach(([x, z, y0, y1], i) => { d.position.set(x, y0, z); d.scale.set(3, Math.max(1, y1 - y0), 3); d.updateMatrix(); pm.setMatrixAt(i, d.matrix); });
  pm.castShadow = true; scene.add(pm);
}

// ---------------- 平面圖層：道路、水、綠地 ----------------
function ribbons(list, y) {
  const pos = [], idx = []; let v = 0;
  for (const [pts, w] of list) {
    const n = pts.length / 2, h = w / 2;
    for (let i = 0; i < n - 1; i++) {
      const x1 = pts[2 * i], z1 = pts[2 * i + 1], x2 = pts[2 * i + 2], z2 = pts[2 * i + 3];
      let dx = x2 - x1, dz = z2 - z1; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const nx = -dz * h, nz = dx * h;
      pos.push(x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz, x2 - nx, y, z2 - nz, x2 + nx, y, z2 + nz);
      idx.push(v, v + 2, v + 1, v, v + 3, v + 2); v += 4;
    }
    for (let i = 0; i < n; i++) {
      const cx = pts[2 * i], cz = pts[2 * i + 1];
      pos.push(cx, y, cz);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; pos.push(cx + Math.cos(a) * h, y, cz + Math.sin(a) * h); }
      for (let k = 0; k < 8; k++) idx.push(v, v + 1 + ((k + 1) % 8), v + 1 + k);
      v += 9;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setIndex(idx); return g;
}
function flatMesh(geo, color, opts = {}) {
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...opts }));
  m.receiveShadow = true; scene.add(m); return m;
}
function polysGeo(list, y) {
  const geos = [];
  for (const fl of list) {
    const sh = new THREE.Shape();
    for (let i = 0; i < fl.length; i += 2) i ? sh.lineTo(fl[i], -fl[i + 1]) : sh.moveTo(fl[i], -fl[i + 1]);
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); geos.push(g);
  }
  return geos.length ? mergeGeometries(geos) : null;
}
const GREEN_COL = { park: '#9fd884', garden: '#a8dd8a', grass: '#b2e094', forest: '#7cc36a', pitch: '#86c96e', playground: '#f3d9a6', farmland: '#e2e6a2', meadow: '#c5e6a0', recreation_ground: '#a4d98a' };
{
  const byType = {};
  for (const [gi, fl] of MAP.greens) (byType[MAP.greenTypes[gi]] ||= []).push(fl);
  let yy = .05;
  for (const [type, list] of Object.entries(byType)) { const g = polysGeo(list, type === 'farmland' ? .03 : (yy += .01)); if (g) flatMesh(g, GREEN_COL[type] || '#a8dd8a'); }
  // 水岸
  flatMesh(ribbons(MAP.waterLines.map(([w, p]) => [p, w + 5]), .16), '#bfe6a8');
  flatMesh(ribbons(MAP.waterLines.map(([w, p]) => [p, w]), .2), '#72c6ec');
  const wp = polysGeo(MAP.waterPolys, .21); if (wp) flatMesh(wp, '#72c6ec');
  // 道路：外框＋路面＋中線
  const RW = MAP.roadW;
  const main = MAP.roads.filter(r => r[0] <= 4), minor = MAP.roads.filter(r => r[0] > 4);
  flatMesh(ribbons(minor.map(([c, p]) => [p, RW[c] + 1.6]), .3), '#d9ccb4');
  flatMesh(ribbons(main.map(([c, p]) => [p, RW[c] + 2.4]), .32), '#cbbca1');
  flatMesh(ribbons(minor.map(([c, p]) => [p, RW[c]]), .4), '#fbf6ec');
  flatMesh(ribbons(main.map(([c, p]) => [p, RW[c]]), .42), '#fffaf1');
  const dashes = [];
  for (const [c, p] of main) {
    if (c > 3) continue;
    for (let i = 0; i < p.length - 2; i += 2) {
      const x1 = p[i], z1 = p[i + 1], x2 = p[i + 2], z2 = p[i + 3]; const L = Math.hypot(x2 - x1, z2 - z1);
      for (let s = 2; s + 4 < L; s += 10) { const a = s / L, b = (s + 4) / L; dashes.push([[x1 + (x2 - x1) * a, z1 + (z2 - z1) * a, x1 + (x2 - x1) * b, z1 + (z2 - z1) * b], .6]); }
    }
  }
  flatMesh(ribbons(dashes, .45), '#f5c84b');
  // 市區鐵路高架橋（含西側出城引道）
  const segs = [];
  for (const fl of MAP.rails) {
    let cur = [];
    for (let i = 0; i < fl.length - 2; i += 2) {
      if (cityRailDeck((fl[i] + fl[i + 2]) / 2, (fl[i + 1] + fl[i + 3]) / 2) != null) { if (!cur.length) cur.push(fl[i], fl[i + 1]); cur.push(fl[i + 2], fl[i + 3]); }
      else { if (cur.length >= 4) segs.push(cur); cur = []; }
    }
    if (cur.length >= 4) segs.push(cur);
  }
  const H = (x, z) => cityRailDeck(x, z) ?? heightAt(x, z) + 2.1;
  scene.add(new THREE.Mesh(drape(segs.map(r => [r, 9.5, (x, z) => H(x, z) - .6]), 0, 40), regMat('#b9b2a6')));
  scene.add(new THREE.Mesh(drape(segs.map(r => [r, 8, H]), 0, 40), regMat('#efe9df')));
  scene.add(new THREE.Mesh(drape(segs.map(r => [r, 3.2, (x, z) => H(x, z) + .3]), 0, 40), regMat('#8d8378')));
  const piers = [];
  for (const fl of segs) {
    let acc = 0;
    for (let i = 0; i < fl.length - 2; i += 2) {
      const x1 = fl[i], z1 = fl[i + 1], x2 = fl[i + 2], z2 = fl[i + 3], L = Math.hypot(x2 - x1, z2 - z1);
      for (let d = (40 - acc) % 40; d < L; d += 40) { const x = x1 + (x2 - x1) * d / L, z = z1 + (z2 - z1) * d / L, y0 = heightAt(x, z) - 1, y1 = H(x, z) - .6; if (y1 - y0 > 3) piers.push([x, z, y0, y1]); }
      acc = (acc + L) % 40;
    }
  }
  const pm = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial({ color: '#d6d0c6' }), piers.length), d = new THREE.Object3D();
  piers.forEach(([x, z, y0, y1], i) => { d.position.set(x, y0, z); d.scale.set(3, y1 - y0, 3); d.updateMatrix(); pm.setMatrixAt(i, d.matrix); });
  pm.castShadow = true; scene.add(pm);
}

// ---------------- OSM 建築（擠出） ----------------
const BLD_COL = { apartments: '#f6efe4', residential: '#fde6c8', school: '#ffd9a8', university: '#ffe2b0', hospital: '#ffffff', office: '#dceaf5', commercial: '#ffd6d0', retail: '#ffe0e6', industrial: '#d9dde2', warehouse: '#cfd6dc', temple: '#f08c6a', church: '#f4f0ea', public: '#e8f0d8', train_station: '#e6eef5' };
{
  const geos = []; const col = new THREE.Color();
  for (const [fl, lv, ti] of MAP.blds) {
    const sh = new THREE.Shape();
    for (let i = 0; i < fl.length; i += 2) i ? sh.lineTo(fl[i], -fl[i + 1]) : sh.moveTo(fl[i], -fl[i + 1]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: lv * 3.2, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    const g2 = g.index ? g.toNonIndexed() : g; g.dispose();
    col.set(BLD_COL[MAP.bldTypes[ti]] || '#f7ecdc');
    const n = g2.attributes.position.count, ca = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const top = g2.attributes.normal.getY(i) > .5; const k = top ? .88 : 1; ca[i * 3] = col.r * k; ca[i * 3 + 1] = col.g * k; ca[i * 3 + 2] = col.b * k; }
    g2.setAttribute('color', new THREE.BufferAttribute(ca, 3)); g2.deleteAttribute('uv'); geos.push(g2);
  }
  const m = new THREE.Mesh(mergeGeometries(geos), patchWindows(new THREE.MeshLambertMaterial({ vertexColors: true })));
  m.castShadow = m.receiveShadow = true; scene.add(m);
}

// ---------------- 可愛透天厝（instanced） ----------------
const PAL = ['#ffd6d6', '#ffe7b8', '#fff1bf', '#d8f0c8', '#cdeaf5', '#e3dcf7', '#ffdcc2', '#f7f5ee', '#f2e2cf', '#d6e4f0'];
const ROOF = ['#e8735a', '#f2a65a', '#5f8fc9', '#63a87a', '#d9655b'];
{
  const H = MAP.houses, n = H.length / 8;
  let nFlat = 0, nGab = 0, nHip = 0, nTank = 0;
  for (let i = 0; i < n; i++) { const r = H[i * 8 + 7]; if (r === 0) { nFlat++; if (i % 5 < 2) nTank++; } else if (r === 1) nGab++; else nHip++; }
  const body = new THREE.InstancedMesh(BOX, patchWindows(new THREE.MeshLambertMaterial()), n);
  const cap = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial(), nFlat);
  const gab = new THREE.InstancedMesh(GABLE, new THREE.MeshLambertMaterial({ flatShading: true }), nGab);
  const hip = new THREE.InstancedMesh(PYR, new THREE.MeshLambertMaterial({ flatShading: true }), nHip);
  const tank = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0), new THREE.MeshLambertMaterial({ color: '#9cc3e0' }), nTank);
  const d = new THREE.Object3D(), c = new THREE.Color();
  let fi = 0, gi = 0, hi = 0, ti = 0;
  for (let i = 0; i < n; i++) {
    const [x, z, w, dd, a, lv, ci, r] = H.slice(i * 8, i * 8 + 8);
    const h = lv * 3.2;
    d.position.set(x, 0, z); d.rotation.set(0, -a, 0); d.scale.set(w, h, dd); d.updateMatrix();
    body.setMatrixAt(i, d.matrix); body.setColorAt(i, c.set(PAL[ci]));
    if (r === 0) {
      d.position.y = h; d.scale.set(w + .5, .6, dd + .5); d.updateMatrix();
      cap.setMatrixAt(fi, d.matrix); cap.setColorAt(fi++, c.set(PAL[ci]).multiplyScalar(.86));
      if (i % 5 < 2) {
        d.position.set(x + Math.cos(a) * w * .22, h + .6, z + Math.sin(a) * w * .22); d.scale.set(.9, 1.6, .9); d.updateMatrix();
        tank.setMatrixAt(ti++, d.matrix);
      }
    } else {
      d.position.y = h; d.scale.set(r === 1 ? dd + .8 : w + .8, 2.8, r === 1 ? w + .8 : dd + .8);
      if (r === 1) d.rotation.set(0, -a + Math.PI / 2, 0);
      d.updateMatrix();
      if (r === 1) { gab.setMatrixAt(gi, d.matrix); gab.setColorAt(gi++, c.set(ROOF[(ci + i) % 5])); }
      else { hip.setMatrixAt(hi, d.matrix); hip.setColorAt(hi++, c.set(ROOF[(ci + i) % 5])); }
    }
  }
  for (const m of [body, cap, gab, hip, tank]) { m.castShadow = m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; scene.add(m); }
}

// ---------------- 樹（instanced） ----------------
{
  const TR = [];
  for (let i = 0; i < MAP.trees.length; i += 4) TR.push(MAP.trees[i], 0, MAP.trees[i + 1], MAP.trees[i + 2], MAP.trees[i + 3]);
  for (let i = 0; i < TER.trees.length; i += 5) TR.push(TER.trees[i], TER.trees[i + 2], TER.trees[i + 1], TER.trees[i + 3], TER.trees[i + 4]);
  const n = TR.length / 5; const cnt = [0, 0, 0];
  for (let i = 0; i < n; i++) cnt[TR[i * 5 + 3]]++;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.6, 1, 1, 6).translate(0, .5, 0), new THREE.MeshLambertMaterial({ color: '#9a7048', flatShading: true }), n);
  const round = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), cnt[0]);
  const rain = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), cnt[2]);
  const leaves = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    const g = new THREE.BoxGeometry(.5, .15, 3.6).translate(0, 0, 1.6).rotateX(-.45).rotateY(a);
    leaves.push(g);
  }
  const palm = new THREE.InstancedMesh(mergeGeometries(leaves), new THREE.MeshLambertMaterial({ color: '#4fae4a', flatShading: true }), cnt[1]);
  const greens = ['#6cc24a', '#5bb043', '#7fd35a', '#56a84e', '#8ad65e'];
  const d = new THREE.Object3D(), c = new THREE.Color(); const k = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const x = TR[i * 5], y0 = TR[i * 5 + 1], z = TR[i * 5 + 2], ty = TR[i * 5 + 3], s = TR[i * 5 + 4] / 10;
    const th = ty === 1 ? 8 * s : (ty === 2 ? 2.6 * s : 3 * s);
    d.position.set(x, y0, z); d.rotation.set(0, i, 0); d.scale.set(ty === 1 ? .35 * s : .45 * s, th, ty === 1 ? .35 * s : .45 * s); d.updateMatrix();
    trunk.setMatrixAt(i, d.matrix);
    if (ty === 0) { d.position.y = y0 + th + 1.4 * s; d.scale.set(2.6 * s, 2.8 * s, 2.6 * s); d.updateMatrix(); round.setMatrixAt(k[0], d.matrix); round.setColorAt(k[0]++, c.set(greens[i % 5])); }
    else if (ty === 2) { d.position.y = y0 + th + 1.2 * s; d.scale.set(4.6 * s, 2.3 * s, 4.6 * s); d.updateMatrix(); rain.setMatrixAt(k[2], d.matrix); rain.setColorAt(k[2]++, c.set(greens[(i + 2) % 5])); }
    else { d.position.y = y0 + th - .2; d.scale.setScalar(s); d.updateMatrix(); palm.setMatrixAt(k[1]++, d.matrix); }
  }
  for (const m of [trunk, round, rain, palm]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
}

// ---------------- 地標 ----------------
const LM = {}; const pickables = [];
function nearestDir(x, z, lines) {
  let best = null, bd = 1e18;
  for (const p of lines) for (let i = 0; i < p.length - 2; i += 2) {
    const x1 = p[i], z1 = p[i + 1], x2 = p[i + 2], z2 = p[i + 3];
    const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1;
    const tt = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2));
    const px = x1 + tt * dx, pz = z1 + tt * dz, dd = (px - x) ** 2 + (pz - z) ** 2;
    if (dd < bd) { bd = dd; best = { a: Math.atan2(dz, dx), px, pz }; }
  }
  return best;
}
const roadLines = MAP.roads.filter(r => r[0] <= 6).map(r => r[1]);
for (const lm of LMS) {
  const [x, z] = MAP.lmPos[lm.id];
  const g = buildLandmark(lm);
  g.position.set(x, 0, z);
  g.updateMatrixWorld(true);
  const lb = new THREE.Box3().setFromObject(g); lb.min.x -= x; lb.max.x -= x; lb.min.z -= z; lb.max.z -= z; // 模型本地範圍（未旋轉）
  let rd = null;
  if (lm.model === 'station') rd = nearestDir(x, z, MAP.rails);
  else if (lm.model === 'river') rd = nearestDir(x, z, MAP.waterLines.filter(w => w[2].includes('萬年溪')).map(w => w[1]));
  else rd = nearestDir(x, z, roadLines);
  if (lm.rotY != null) g.rotation.y = lm.rotY * Math.PI / 180; // 依實際方位擺放
  else if (rd) {
    if (lm.model === 'river') g.rotation.y = Math.PI / 2 - rd.a;
    else {
      let ry = -rd.a;
      const fz = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
      if (lm.model !== 'station' && fz.x * (rd.px - x) + fz.z * (rd.pz - z) < 0) ry += Math.PI;
      g.rotation.y = ry;
    }
  }
  g.traverse(o => { o.userData.lm = lm.id; });
  scene.add(g); pickables.push(g);
  g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g);
  // 大門：以景點招牌為準。招牌若背對外側就翻面，讓字從外面看是由左到右；鏡頭站在招牌外側往內看
  // 跨多個街廓的園區用模型指定的焦點，不用整體外框中心
  const ctr = g.userData.focus ? g.localToWorld(g.userData.focus.clone()) : bb.getCenter(new THREE.Vector3());
  let gate = null;
  g.traverse(o => {
    if (gate || !o.userData.isSign) return;
    const sp = o.getWorldPosition(new THREE.Vector3());
    const nm = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
    if (nm.x * (sp.x - ctr.x) + nm.z * (sp.z - ctr.z) < 0) { o.rotation.y += Math.PI; nm.negate(); }
    gate = { x: sp.x, z: sp.z, th: Math.atan2(nm.x, nm.z) };
  });
  if (!gate) { // 沒有招牌：取正面（+Z）邊緣中央
    const w = g.localToWorld(new THREE.Vector3((lb.min.x + lb.max.x) / 2, 0, Math.min(lb.max.z, 90)));
    gate = { x: w.x, z: w.z, th: g.rotation.y };
  }
  gate.cx = ctr.x; gate.cz = ctr.z;
  LM[lm.id] = { lm, g, pos: new THREE.Vector3(x, 0, z), top: Math.max(14, bb.max.y + 4), gate };
}

// 隱藏動物
const ANIMALS = {};
{
  const spots = {
    monkey: (() => { const p = LM.pingtungpark.pos; return new THREE.Vector3(p.x + 24 * Math.cos(.3 + Math.PI / 4), 0, p.z + 22 * Math.sin(.3 + Math.PI / 4)); })(),
    egret: LM.wannian.pos.clone().add(new THREE.Vector3(30, 0, 18)),
    cat: LM.victory.g.localToWorld(LM.victory.g.userData.catSpotLocal.clone()), // 勝利星村一棟眷舍的屋脊上
  };
  const lift = { monkey: 9.5, egret: .3, cat: 0 };
  for (const [k, p] of Object.entries(spots)) {
    const a = buildAnimal(k); a.scale.setScalar(k === 'egret' ? 2 : 2.2);
    a.position.copy(p); a.position.y += lift[k]; a.rotation.y = Math.random() * 6;
    a.traverse(o => { o.userData.animal = k; }); scene.add(a); pickables.push(a);
    ANIMALS[k] = a;
  }
}

// ---------------- 車子與公車 ----------------
const cars = [];
{
  const cols = ['#ff6b6b', '#ffd23f', '#4aa8e8', '#ffffff', '#5ccf6a', '#ff9fb2', '#b48cff', '#ff9a3c'];
  const cand = MAP.roads.filter(r => r[0] <= 4 && r[1].length >= 6);
  for (let i = 0; i < 90 && cand.length; i++) {
    const p = cand[(i * 37) % cand.length][1];
    const cum = [0]; for (let j = 2; j < p.length; j += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]));
    if (cum[cum.length - 1] < 120) continue;
    const m = makeCar(cols[i % cols.length]); m.traverse(o => { o.userData.car = cars.length; o.castShadow = true; });
    scene.add(m); pickables.push(m);
    cars.push({ m, p, cum, L: cum[cum.length - 1], s: Math.random() * cum[cum.length - 1], dir: i % 2 ? 1 : -1, v: 9 + Math.random() * 6 });
  }
}
function along(p, cum, s) {
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
  const seg = cum[hi] - cum[lo] || 1, k = (s - cum[lo]) / seg;
  const x1 = p[lo * 2], z1 = p[lo * 2 + 1], x2 = p[hi * 2], z2 = p[hi * 2 + 1];
  return { x: x1 + (x2 - x1) * k, z: z1 + (z2 - z1) * k, a: Math.atan2(z2 - z1, x2 - x1) };
}
const bus = { m: makeBus(), p: MAP.bus, cum: [0], s: 0, wait: 0, nextStop: 1 };
for (let j = 2; j < bus.p.length; j += 2) bus.cum.push(bus.cum[bus.cum.length - 1] + Math.hypot(bus.p[j] - bus.p[j - 2], bus.p[j + 1] - bus.p[j - 1]));
bus.L = bus.cum[bus.cum.length - 1];
bus.stops = MAP.busStops.map(([id, i]) => ({ id, s: bus.cum[i] }));
bus.m.traverse(o => { o.userData.bus = true; o.castShadow = true; });
scene.add(bus.m); pickables.push(bus.m);

// ---------------- 高屏大橋的車流與跨高屏溪的台鐵自強號 ----------------
// 把首尾相接、方向接近的折線接成一條長路線（從第 i0 條往前、往後延伸）
function chainLines(lines, i0, tol = 25, rev = false) {
  const used = new Set([i0]); let fl = lines[i0].slice();
  const cosA = (a, b) => (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]) || 1);
  for (const fwd of [true, false]) for (;;) {
    let best = null;
    lines.forEach((f0, j) => {
      if (used.has(j) || f0.length < 4) return;
      for (const f of rev ? [f0, revLine(f0)] : [f0]) {
      const n = fl.length, m = f.length; let d, pd;
      if (fwd && Math.hypot(f[0] - fl[n - 2], f[1] - fl[n - 1]) < tol) { d = [f[2] - f[0], f[3] - f[1]]; pd = [fl[n - 2] - fl[n - 4], fl[n - 1] - fl[n - 3]]; }
      else if (!fwd && Math.hypot(f[m - 2] - fl[0], f[m - 1] - fl[1]) < tol) { d = [f[m - 2] - f[m - 4], f[m - 1] - f[m - 3]]; pd = [fl[2] - fl[0], fl[3] - fl[1]]; }
      else continue;
      const c = cosA(d, pd); if (!best || c > best.c) best = { c, j, f };
      }
    });
    if (!best || best.c < .5) break;
    used.add(best.j); fl = fwd ? fl.concat(best.f.slice(2)) : best.f.slice(0, -2).concat(fl);
  }
  return { fl, used };
}
const revLine = f => { const o = []; for (let i = f.length - 2; i >= 0; i -= 2) o.push(f[i], f[i + 1]); return o; };
// 取 x0～x1 之間、城市模型外最長的一段，每 8 m 取樣並算好高度（長橋上用橋面高度）
function makeRoute(kind, fl, used, x0, x1, yOff, city = false) { // city：可開進市區（列車）
  const all = [];
  for (let i = 0; i < fl.length - 2; i += 2) {
    const ax = fl[i], az = fl[i + 1], bx = fl[i + 2], bz = fl[i + 3], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8));
    for (let k = 0; k < n; k++) all.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  all.push([fl[fl.length - 2], fl[fl.length - 1]]);
  let best = [], cur = [];
  for (const p of all) {
    if (p[0] > x0 && p[0] < x1 && (city || !inCity(p[0], p[1], 60))) cur.push(p);
    else { if (cur.length > best.length) best = cur; cur = []; }
  }
  if (cur.length > best.length) best = cur;
  const r = { x: [], z: [], y: [], cum: [0] };
  best.forEach(([x, z], i) => {
    r.x.push(x); r.z.push(z); r.y.push(routeY(kind, used, x, z, yOff));
    if (i) r.cum.push(r.cum[i - 1] + Math.hypot(x - best[i - 1][0], z - best[i - 1][1]));
  });
  r.L = r.cum[r.cum.length - 1];
  return r;
}
// 路線上 s 處的位置（off：往行進方向右側偏移）
function onRoute(r, s, off = 0) {
  let lo = 0, hi = r.cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (r.cum[mid] <= s) lo = mid; else hi = mid; }
  const k = Math.max(0, Math.min(1, (s - r.cum[lo]) / ((r.cum[hi] - r.cum[lo]) || 1)));
  const dx = r.x[hi] - r.x[lo], dz = r.z[hi] - r.z[lo], a = Math.atan2(dz, dx);
  return { x: r.x[lo] + dx * k - Math.sin(a) * off, y: r.y[lo] + (r.y[hi] - r.y[lo]) * k, z: r.z[lo] + dz * k + Math.cos(a) * off, a };
}
const regionVeh = [];
{
  // 高屏大橋：東行（往屏東）與西行（往高雄）兩幅橋面各兩線道
  const lines = TER.roads.map(r => r[2]);
  const VS = 2; // 從開場的高屏溪眺望也看得到：地區車輛放大 2 倍
  const cols = ['#ff6b6b', '#ffd23f', '#4aa8e8', '#ffffff', '#5ccf6a', '#ff9fb2', '#b48cff', '#ff9a3c', '#e9e9e9', '#3d4a5c'];
  let n = 0;
  TER.roads.forEach(([, , fl, name], i0) => {
    if (name !== '高屏大橋' || lenOf(fl) < 1500) return;
    const { fl: path, used } = chainLines(lines, i0);
    const r = makeRoute('road', path, used, -9800, -3400, 2.2);
    if (r.L < 1000) return;
    for (const [lane, off, v] of [[0, -3, 15], [1, 3, 19]]) {
      for (let s = Math.random() * 120; s < r.L; s += 150 + Math.random() * 170, n++) {
        const k = n % 13, kind = k === 4 || k === 9 ? 'truck' : k === 7 ? 'coach' : 'car';
        const m = makeRegionVehicle(kind, cols[(n * 7) % cols.length]);
        m.scale.setScalar(VS); m.userData.rv = regionVeh.length; scene.add(m); pickables.push(m);
        regionVeh.push({ m, r, s, v, off }); // 同一車道同速，車距固定不會重疊
      }
    }
  });
}
// 台鐵自強號：12 節 EMU3000，沿北側（東行）軌道從高雄端跨過高屏溪，一路開往屏東市
const train = { cars: [], s: 0, v: 25, wait: 0, stopped: false, stopS: -1 };
{
  const lines = TER.rails.map(r => r[1]);
  let i0 = -1, bz = 1e18;
  TER.rails.forEach(([br, fl], i) => { // 跨高屏溪的鐵路橋：取北側、由西往東的那條
    if (!br || lenOf(fl) < 1500 || fl[fl.length - 2] < fl[0]) return;
    const mz = (fl[1] + fl[fl.length - 1]) / 2, mx = (fl[0] + fl[fl.length - 2]) / 2;
    if (mx > -7500 && mx < -4000 && mz < bz) { bz = mz; i0 = i; }
  });
  if (i0 >= 0) {
    const { fl, used } = chainLines(lines.concat(MAP.rails), i0, 25, true); // 接上市區鐵路
    train.r = makeRoute('rail', fl, used, -12000, 1e9, 2.4, true);
    train.len = 12 * 20.6;
    // 屏東車站：列車中心停在車站正中央；開出後再跑 2.5 km 就從高雄端重新出發
    const [sx, sz] = MAP.lmPos.station; let bi = 0, bd = 1e18;
    train.r.x.forEach((x, i) => { const d = Math.hypot(x - sx, train.r.z[i] - sz); if (d < bd) { bd = d; bi = i; } });
    if (bd < 40) {
      train.stopS = train.r.cum[bi] + train.len / 2;
      const end = train.r.cum.findIndex(c => c > train.stopS + 2500);
      if (end > 0) { for (const k of ['x', 'y', 'z', 'cum']) train.r[k].length = end; train.r.L = train.r.cum[end - 1]; }
    }
    // 開場時列車正好在鐵路橋上
    let s0 = 0; for (let i = 0; i < train.r.x.length; i++) if (train.r.x[i] < -5900) s0 = train.r.cum[i];
    train.s = s0;
    for (let i = 0; i < 12; i++) {
      const m = makeTrainCar(i === 0 ? 'head' : i === 11 ? 'tail' : 'mid', i === 3 || i === 8);
      m.scale.set(1, 1.35, 1.35); m.userData.train = true; scene.add(m); pickables.push(m); train.cars.push(m);
    }
    train.m = train.cars[0];
  }
}
function moveRegion(dt) {
  for (const c of regionVeh) {
    c.s = (c.s + c.v * dt) % c.r.L;
    const p = onRoute(c.r, c.s, c.off);
    const fade = Math.min(1, c.s / 60, (c.r.L - c.s) / 60); // 路線兩端縮小淡出
    c.m.position.set(p.x, p.y, p.z); c.m.rotation.y = -p.a; c.m.scale.setScalar(2 * Math.max(.01, fade));
  }
  if (!train.r) return;
  const ACC = .7; // 加減速 m/s²
  if (train.wait > 0) train.wait -= dt; // 停靠屏東車站中
  else {
    const toStop = train.stopS - train.s;
    const vmax = !train.stopped && toStop > 0 ? Math.min(25, Math.sqrt(2 * ACC * toStop) + .4) : 25;
    train.v = Math.min(vmax, train.v + ACC * dt);
    train.s += train.v * dt;
    if (!train.stopped && train.stopS > 0 && train.s >= train.stopS) {
      train.s = train.stopS; train.v = 0; train.wait = 30; train.stopped = true;
      if (follow === train) toast(t('trainArrive'));
    }
  }
  if (train.s > train.r.L + train.len) { train.s = 0; train.stopped = false; }
  train.cars.forEach((m, i) => {
    const sc = train.s - i * 20.6 - 10; // 第 i 節車廂中心
    const ok = sc - 8 > 0 && sc + 8 < train.r.L; m.visible = ok;
    if (!ok) return;
    const a = onRoute(train.r, sc + 7), b = onRoute(train.r, sc - 7); // 前後轉向架
    m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    m.rotation.set(0, -Math.atan2(a.z - b.z, a.x - b.x), Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z)), 'YZX');
  });
}

// ---------------- 雲、雨、煙火 ----------------
const clouds = [];
for (let i = 0; i < 22; i++) {
  const g = new THREE.Group(); const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .45, transparent: true, opacity: .92 });
  for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat); s.scale.setScalar(150 + (k * 53 % 90)); s.position.set((k - 2) * 170, (k % 2) * 60, (k * 7 % 5) * 50); g.add(s); }
  g.position.set(TX0 + (i * 911 % 1000) / 1000 * (TX1 - TX0), 1900 + (i % 3) * 300, TZ0 + (i * 577 % 1000) / 1000 * (TZ1 - TZ0));
  g.userData.v = 4 + (i % 4) * 2; g.userData.mat = mat; scene.add(g); clouds.push(g);
}
const RAIN_N = 2500;
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(RAIN_N * 6), 3));
const rainMesh = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: .7 }));
rainMesh.frustumCulled = false; rainMesh.visible = false; scene.add(rainMesh);
const rainDrops = Array.from({ length: RAIN_N }, () => [Math.random() - .5, Math.random(), Math.random() - .5]);
const fireworks = [];
function spawnFirework() {
  const ids = ['countypark', 'victory', 'tobacco', 'millennium', 'pingtungpark'];
  const base = LM[ids[Math.floor(Math.random() * ids.length)]].pos;
  const n = 160, pos = new Float32Array(n * 3), vel = [];
  const ox = base.x + (Math.random() - .5) * 120, oy = 110 + Math.random() * 60, oz = base.z + (Math.random() - .5) * 120;
  for (let i = 0; i < n; i++) {
    pos.set([ox, oy, oz], i * 3);
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = 30 + Math.random() * 12;
    vel.push(r * Math.cos(th) * sp, u * sp, r * Math.sin(th) * sp);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const col = new THREE.Color().setHSL(Math.random(), .9, .65);
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: 4, sizeAttenuation: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts); fireworks.push({ pts, vel, life: 0 });
  sfx('boom');
}

// ---------------- 時間與天色 ----------------
const KEYS = [
  [0, '#1c2654', '#3d4d88', '#9aa8d8', .3, '#6070a8', '#38406a', .62, 1],
  [5, '#2a3466', '#e3a07e', '#ffb38a', .3, '#6a76a8', '#3a3a50', .5, .8],
  [6.5, '#8ec9f0', '#ffd9b0', '#ffd2a0', .95, '#bcd8f0', '#a89c80', .75, .15],
  [9, '#7cc4f4', '#d8f0ff', '#fff4e0', 1.35, '#d8ecff', '#b8a888', .85, 0],
  [15.5, '#7cc4f4', '#d8f0ff', '#fff6e8', 1.3, '#d8ecff', '#b8a888', .85, 0],
  [17.6, '#f3a676', '#ffd8a0', '#ffad6a', 1.0, '#f0c8a8', '#a08070', .72, .15],
  [19, '#4b4f8f', '#e2849a', '#ff9070', .38, '#8a80b0', '#504060', .55, .7],
  [20.5, '#1c2654', '#3d4d88', '#9aa8d8', .3, '#6070a8', '#38406a', .62, 1],
  [24, '#1c2654', '#3d4d88', '#9aa8d8', .3, '#6070a8', '#38406a', .62, 1],
];
const ca = new THREE.Color(), cb = new THREE.Color();
const lerpHex = (a, b, k) => '#' + ca.set(a).lerp(cb.set(b), k).getHexString();
let hour = (() => { const d = new Date(); return Math.min(19.5, Math.max(7, d.getHours() + d.getMinutes() / 60)); })();
let raining = false, sunDir = new THREE.Vector3();
function applyTime() {
  let i = 0; while (KEYS[i + 1][0] < hour) i++;
  const A = KEYS[i], Bk = KEYS[i + 1], k = (hour - A[0]) / (Bk[0] - A[0] || 1);
  const L = j => A[j] + (Bk[j] - A[j]) * k;
  let top = lerpHex(A[1], Bk[1], k), bot = lerpHex(A[2], Bk[2], k);
  if (raining) { top = lerpHex(top, '#8a96a6', .55); bot = lerpHex(bot, '#c4ccd6', .55); }
  document.body.style.background = `linear-gradient(${top},${bot})`;
  scene.fog.color.set(bot); scene.fog.near = raining ? 2500 : 7000; scene.fog.far = raining ? 40000 : 95000;
  sun.color.set(lerpHex(A[3], Bk[3], k)); sun.intensity = L(4) * (raining ? .55 : 1);
  hemi.color.set(lerpHex(A[5], Bk[5], k)); hemi.groundColor.set(lerpHex(A[6], Bk[6], k)); hemi.intensity = L(7);
  const night = L(8); U.night.value = night;
  SHARED.lantern.emissiveIntensity = .25 + night * 1.6; SHARED.bulb.emissiveIntensity = .2 + night * 1.8; SHARED.glass.emissiveIntensity = night * .55;
  SHARED.ledPink.emissiveIntensity = night * 1.6; SHARED.ledBlue.emissiveIntensity = night * 1.6; SHARED.ledViolet.emissiveIntensity = night * 1.2;
  const el = Math.max(.25, Math.sin((hour - 6) / 12 * Math.PI)), az = (hour - 6) / 12 * Math.PI;
  sunDir.set(Math.cos(az) * .8, el + .2, .55).normalize();
  if (hour < 6 || hour > 18.6) sunDir.set(-.4, .9, .3).normalize(); // 月光
  const hh = Math.floor(hour) % 24, mm = Math.floor((hour % 1) * 60);
  $('#clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  $('#time').value = hour;
}

// ---------------- 音樂與音效（Web Audio 合成） ----------------
let AC = null, musicOn = false, sfxOn = true, musicTimer = null;
const audio = () => { try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } return AC; };
function tone(f, t0, dur, type = 'triangle', vol = .12) {
  const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .02); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + .05);
}
function sfx(kind) {
  if (!sfxOn) return; const ac = audio(); if (!ac) return; const n = ac.currentTime;
  if (kind === 'pop') { tone(660, n, .12, 'sine', .15); tone(990, n + .05, .12, 'sine', .1); }
  else if (kind === 'stamp') { tone(140, n, .25, 'square', .12); tone(523, n + .12, .2); tone(784, n + .22, .35); }
  else if (kind === 'yay') [523, 659, 784, 1046].forEach((f, i) => tone(f, n + i * .09, .3));
  else if (kind === 'boom') { tone(90 + Math.random() * 40, n, .5, 'sawtooth', .05); }
}
const MELODY = [392, 440, 523, 587, 659, 587, 523, 440, 392, 330, 392, 440, 523, 440, 392, 0];
const BASS = [196, 196, 262, 262, 220, 220, 196, 196];
function startMusic() {
  let step = 0; const ac = audio(); if (!ac) return;
  musicTimer = setInterval(() => {
    const n = ac.currentTime + .05;
    const f = MELODY[step % 16]; if (f) tone(f, n, .45, 'triangle', .07);
    if (step % 2 === 0) tone(BASS[(step / 2) % 8], n, .8, 'sine', .08);
    step++;
  }, 300);
}

// ---------------- UI ----------------
let stamps = new Set(store.get('stamps', []));
let found = new Set(store.get('animals', []));
let selected = null, catFilter = 'all', showLabels = true, follow = null, tourOn = false, tourIdx = 0, tourTimer = null, busMode = false, fireOn = false, flowOn = false, topView = false;
const labelsEl = $('#labels');
for (const id in LM) {
  const { lm } = LM[id];
  const b = document.createElement('button');
  b.className = 'lbl'; b.style.setProperty('--c', CATS[lm.cat].c);
  b.innerHTML = `<span class="e">${lm.emoji}</span><span class="n"></span>`;
  b.addEventListener('click', e => { e.stopPropagation(); select(id); });
  labelsEl.appendChild(b); LM[id].el = b;
}
const geoXZ = (lat, lon) => [(lon - MAP.origin.lon0) * MAP.origin.kx, -(lat - MAP.origin.lat0) * MAP.origin.kz];
const EXTRAS = [
  { id: 'dawu', emoji: '⛰️', name: '北大武山', en: 'Mt. Beidawu', xz: TER.view.dawu, lat: 22.6258, lon: 120.7525, noNav: true, lift: 160, dist: 16000,
    desc: '海拔 3,092 公尺，大武山山脈的主峰。從屏東平原往東看，最醒目的就是它，也是排灣族與魯凱族心中的聖山。',
    descEn: 'At 3,092 m, the main peak of the Dawu range rising behind the Pingtung plain, sacred to the Paiwan and Rukai peoples.' },
  { id: 'ironbridge', emoji: '🌉', name: '下淡水溪鐵橋（舊鐵橋）', en: 'Old Xiadanshui River Iron Bridge', xz: geoXZ(22.6617, 120.4335), lat: 22.6617, lon: 120.4335, lift: 30, dist: 900,
    desc: '1914 年完工的鐵路橋，當年是亞洲最長的鐵橋，現在是國定古蹟，曲弦桁架仍橫跨在高屏溪上。',
    descEn: 'Completed in 1914 and once the longest railway bridge in Asia; now a national monument over the Gaoping River.' },
  { id: 'kaoping', emoji: '🏞️', name: '高屏溪', en: 'Gaoping River', xz: geoXZ(22.6800, 120.4330), lat: 22.68, lon: 120.433, noNav: true, lift: 20, dist: 2600,
    desc: '臺灣流域面積最大的河川，也是高雄與屏東的界河。屏東舊稱的「下淡水溪」就是它，寬闊的河床上有溼地與沙洲。',
    descEn: "Taiwan's largest river by drainage area and the border between Kaohsiung and Pingtung, once called the Xiadanshui River." },
  { id: 'gaoping', emoji: '🛣️', name: '高屏大橋', en: 'Gaoping Bridge', xz: geoXZ(22.6468, 120.4345), lat: 22.6468, lon: 120.4345, lift: 28, dist: 900,
    desc: '跨越高屏溪、連接高雄大樹與屏東市的公路大橋，是開車進屏東的門戶。',
    descEn: 'The road bridge over the Gaoping River linking Dashu (Kaohsiung) and Pingtung City.' },
];
for (const ex of EXTRAS) {
  const [x, z] = ex.xz; const y = Math.max(0, heightAt(x, z));
  ex.pos = new THREE.Vector3(x, 0, z); ex.top = y + ex.lift;
  const b = document.createElement('button'); b.className = 'lbl'; b.style.setProperty('--c', '#5a7d6a');
  b.innerHTML = `<span class="e">${ex.emoji}</span><span class="n"></span>`;
  b.addEventListener('click', e => { e.stopPropagation(); showExtra(ex); });
  labelsEl.appendChild(b); ex.el = b;
}
// 勝利星村園區內的分區與景點（landmarks.json 的 spots，座標以勝利星村為原點）：拉近時才顯示，避免全景太擠
const SUBS = [];
for (const L of Object.values(LM)) for (const sp of L.lm.spots || []) {
  const p = L.g.localToWorld(new THREE.Vector3(sp.x, 0, sp.z));
  const ex = { ...sp, noNav: false, dist: 330, parent: L.lm, pos: new THREE.Vector3(p.x, 0, p.z), top: sp.lift,
    lat: +(MAP.origin.lat0 - p.z / MAP.origin.kz).toFixed(6), lon: +(MAP.origin.lon0 + p.x / MAP.origin.kx).toFixed(6) };
  const b = document.createElement('button'); b.className = 'lbl sub' + (sp.kind === 'zone' ? ' zone' : ''); b.style.setProperty('--c', sp.c);
  b.innerHTML = `<span class="e">${sp.emoji}</span><span class="n"></span>`;
  b.addEventListener('click', e => { e.stopPropagation(); showExtra(ex); });
  labelsEl.appendChild(b); ex.el = b; SUBS.push(ex);
}
function showExtra(ex) {
  setSel(null); follow = null; sfx('pop');
  flyToPos(new THREE.Vector3(ex.pos.x, 0, ex.pos.z), REF / ex.dist, 1600);
  const card = $('#card');
  card.innerHTML = `<div class="top"><div class="em">${ex.emoji}</div><div><h2>${esc(LANG === 'zh' ? ex.name : ex.en)}</h2><div class="en">${esc(LANG === 'zh' ? ex.en : ex.name)} · ${ex.parent ? esc(nm(ex.parent)) : t('scenic')}</div></div><button class="x" aria-label="close">✕</button></div><p>${esc(LANG === 'zh' ? ex.desc : ex.descEn)}</p><div class="acts"><button class="btn" id="cpano">${t('pano')}</button>${navBtns(ex.lat, ex.lon, ex.name, ex.noNav)}</div>`;
  card.querySelector('.x').onclick = () => card.classList.remove('show');
  card.querySelector('#cpano').onclick = () => goPanorama(); wireNav(card);
  card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
}
function renderTexts() {
  for (const ex of [...EXTRAS, ...SUBS]) { ex.el.querySelector('.n').textContent = LANG === 'zh' ? ex.name : ex.en; ex.el.classList.toggle('hide', !showLabels); }
  document.documentElement.lang = LANG === 'zh' ? 'zh-Hant' : 'en';
  for (const el of document.querySelectorAll('[data-k]')) { const v = T[LANG][el.dataset.k]; if (typeof v === 'string') el.textContent = v; else if (el.dataset.k === 'sub') el.textContent = v(); }
  $('#lang').textContent = LANG === 'zh' ? '🌐 EN' : '🌐 中文';
  $('#collapse').textContent = $('#ctrl').classList.contains('collapsed') ? t('expand') : t('collapse');
  $('#music').textContent = musicOn ? t('musicOn') : t('music');
  $('#lblBtn').textContent = showLabels ? t('labels') : t('labelsOff');
  $('#view').textContent = topView ? t('iso') : t('top');
  for (const id in LM) LM[id].el.querySelector('.n').textContent = nm(LM[id].lm);
  const cats = $('#cats');
  cats.innerHTML = '';
  for (const k of ['all', ...Object.keys(CATS)]) {
    const b = document.createElement('button'); b.className = 'cat' + (catFilter === k ? ' on' : '');
    b.textContent = k === 'all' ? `${t('all')} (${LMS.length})` : CATS[k][LANG];
    b.onclick = () => { catFilter = k; renderTexts(); sfx('pop'); };
    cats.appendChild(b);
  }
  const s = document.createElement('input'); s.id = 'search'; s.type = 'search'; s.placeholder = t('search'); s.value = query;
  s.oninput = () => { query = s.value.trim(); renderList(); };
  s.onkeydown = e => { if (e.key === 'Enter') { const q = query.toLowerCase(), list = filtered(); const f = list.find(l => (l.name + l.en).toLowerCase().includes(q)) || list[0]; if (f) select(f.id); } };
  cats.appendChild(s);
  renderList(); updateChips();
  if (selected) showCard(selected, false);
}
let query = '';
const nm = lm => LANG === 'zh' ? lm.name : lm.en;
const filtered = () => LMS.filter(lm => (catFilter === 'all' || lm.cat === catFilter) && (!query || (lm.name + lm.en + lm.desc).toLowerCase().includes(query.toLowerCase())));
function renderList() {
  const box = $('#lms'); box.innerHTML = '';
  const ov = document.createElement('button'); ov.className = 'lm'; ov.textContent = t('overview'); ov.onclick = () => goHome(); box.appendChild(ov);
  for (const lm of filtered()) {
    const b = document.createElement('button'); b.className = 'lm' + (stamps.has(lm.id) ? ' got' : '') + (selected === lm.id ? ' sel' : '');
    b.textContent = `${lm.emoji} ${nm(lm)}`; b.onclick = () => select(lm.id); box.appendChild(b);
  }
  const fset = new Set(filtered().map(l => l.id));
  for (const id in LM) LM[id].el.classList.toggle('hide', !showLabels || !fset.has(id));
  document.documentElement.style.setProperty('--bh', $('#bottom').offsetHeight + 'px');
}
function updateChips() {
  $('#stampChip').textContent = `🎴 ${stamps.size}/${LMS.length}`;
  $('#animalChip').textContent = `🥚 ${found.size}/3`;
}
let toastT;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }
const MODES = ['driving', 'walking', 'transit'];
let navMode = store.get('navMode', 'driving');
function navUrl(lat, lon) {
  // 終點用座標（最準）；不指定起點，Google 地圖會用使用者目前位置
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=${navMode}`;
}
function viewUrl(lat, lon, name) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}%20${lat},${lon}`;
}
function navBtns(lat, lon, name, noNav) {
  return (noNav ? '' : `<a class="btn nav" data-lat="${lat}" data-lon="${lon}" href="${navUrl(lat, lon)}" target="_blank" rel="noopener noreferrer">${t('nav')}</a><button class="btn mode" title="travel mode">${T[LANG].modes[navMode].split(' ')[0]}</button>`)
    + `<a class="btn" href="${viewUrl(lat, lon, name)}" target="_blank" rel="noopener noreferrer">${t('view')}</a>`;
}
function wireNav(card) {
  const a = card.querySelector('a.nav'), m = card.querySelector('.mode');
  if (a) a.addEventListener('click', () => toast(t('navOpen')));
  if (m) m.onclick = () => {
    navMode = MODES[(MODES.indexOf(navMode) + 1) % MODES.length]; store.set('navMode', navMode);
    a.href = navUrl(a.dataset.lat, a.dataset.lon); m.textContent = T[LANG].modes[navMode].split(' ')[0]; toast(T[LANG].modes[navMode]);
  };
}
function routeUrl(ids) {
  const pts = ids.map(id => `${LM[id].lm.lat},${LM[id].lm.lon}`);
  const dest = pts.pop();
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}${pts.length ? '&waypoints=' + pts.join('%7C') : ''}&travelmode=${navMode}`;
}
function uncollectedRoute() { // 最近鄰居排序，最多 10 站
  const left = LMS.filter(l => !stamps.has(l.id)); if (!left.length) return [];
  const out = [left.shift()];
  while (left.length && out.length < 10) {
    const c = out[out.length - 1]; let bi = 0, bd = 1e9;
    left.forEach((l, i) => { const d = (l.lat - c.lat) ** 2 + (l.lon - c.lon) ** 2; if (d < bd) { bd = d; bi = i; } });
    out.push(left.splice(bi, 1)[0]);
  }
  return out.map(l => l.id);
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function showCard(id, animate = true) {
  const { lm } = LM[id]; const card = $('#card');
  card.innerHTML = `<div class="top"><div class="em">${lm.emoji}</div><div><h2>${esc(nm(lm))}</h2><div class="en">${esc(LANG === 'zh' ? lm.en : lm.name)} · ${CATS[lm.cat][LANG]}</div></div><button class="x" aria-label="close">✕</button></div>
  <p>${esc(LANG === 'zh' ? lm.desc : lm.descEn)}</p>
  <div class="acts"><span class="stamp">${t('stamped')}</span><span style="flex:1"></span><button class="btn" id="cfly">${t('fly')}</button>${navBtns(lm.lat, lm.lon, lm.name)}<button class="btn" id="cnext">${t('next')}</button></div>`;
  card.querySelector('.x').onclick = () => { card.classList.remove('show'); setSel(null); };
  card.querySelector('#cfly').onclick = () => flyTo(id); wireNav(card);
  card.querySelector('#cnext').onclick = () => { const ids = filtered().map(l => l.id); const i = ids.indexOf(id); select(ids[(i + 1) % ids.length] || LMS[0].id); };
  if (animate) { card.classList.remove('show'); void card.offsetWidth; }
  card.classList.add('show');
}
function setSel(id) {
  selected = id;
  for (const k in LM) LM[k].el.classList.toggle('sel', k === id);
  renderList();
}
function select(id, opts = {}) {
  if (!LM[id]) return;
  follow = null; setSel(id); showCard(id); if (!opts.noFly) flyTo(id);
  if (!stamps.has(id)) {
    stamps.add(id); store.set('stamps', [...stamps]); sfx('stamp'); toast(T[LANG].getStamp(nm(LM[id].lm), stamps.size)); updateChips(); renderList();
    if (stamps.size === LMS.length) setTimeout(showCert, 1200);
  } else sfx('pop');
}

// ---------------- 鏡頭飛行 ----------------
let fly = null;
function flyTo(id, zoom) {
  const { gate: gt } = LM[id];
  // 對準點略往景點內側偏，讓招牌落在畫面下緣、整棟建築入鏡
  flyToPos(new THREE.Vector3(gt.x + (gt.cx - gt.x) * .3, 0, gt.z + (gt.cz - gt.z) * .3), zoom ?? 7, 1300, 1.0, gt.th);
}
function flyToPos(target, zoom, dur = 1300, phi, theta) {
  const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  const to = new THREE.Spherical(REF / zoom, phi ?? THREE.MathUtils.clamp(from.phi, .7, 1.05), theta ?? from.theta);
  const toT = target.clone(); toT.y = Math.max(0, heightAt(toT.x, toT.z));
  fly = { t0: performance.now(), dur: Math.max(1, dur), fromT: controls.target.clone(), toT, from, to };
}
function goPanorama(dur = 1800) {
  setSel(null); $('#card').classList.remove('show'); follow = null; if (topView) { topView = false; renderTexts(); }
  const [cx, cz] = TER.view.cam;
  const cam = new THREE.Vector3(cx, Math.max(0, heightAt(cx, cz)) + TER.view.camY, cz);
  const T = cam.clone().addScaledVector(LOOK, 9000); T.y = Math.max(0, heightAt(T.x, T.z));
  const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  fly = { t0: performance.now(), dur: Math.max(1, dur), fromT: controls.target.clone(), toT: T, from, to: new THREE.Spherical().setFromVector3(cam.sub(T)) };
}
function goHome() {
  setSel(null); $('#card').classList.remove('show'); follow = null;
  const ps = Object.values(LM).filter(l => l.lm.id !== 'haifeng').map(l => l.pos);
  const x0 = Math.min(...ps.map(p => p.x)), x1 = Math.max(...ps.map(p => p.x)), z0 = Math.min(...ps.map(p => p.z)), z1 = Math.max(...ps.map(p => p.z));
  const span = Math.max(x1 - x0, z1 - z0);
  const D = span / (2 * Math.tan(FOV / 2 * Math.PI / 180) * Math.min(1, innerWidth / innerHeight)) * .95;
  flyToPos(new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2), REF / D, 1500, .95, THETA_E);
}
const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;

// ---------------- 小地圖 ----------------
const mini = $('#miniCv'), mctx = mini.getContext('2d');
const MW = mini.width, MH = mini.height, msx = MW / BW, msz = MH / BD;
const mapBase = document.createElement('canvas'); mapBase.width = MW * 2; mapBase.height = MH * 2;
{
  const c = mapBase.getContext('2d'); c.scale(2, 2);
  c.fillStyle = '#e6f3d6'; c.fillRect(0, 0, MW, MH);
  const path = (fl, close) => { c.beginPath(); for (let i = 0; i < fl.length; i += 2) { const x = (fl[i] - MINX) * msx, y = (fl[i + 1] - MINZ) * msz; i ? c.lineTo(x, y) : c.moveTo(x, y); } if (close) c.closePath(); };
  c.fillStyle = '#b8e29e'; for (const [, fl] of MAP.greens) { path(fl, true); c.fill(); }
  c.strokeStyle = '#72c6ec'; c.lineWidth = 1.6; for (const [, fl] of MAP.waterLines) { path(fl); c.stroke(); }
  c.strokeStyle = '#ffffff'; c.lineWidth = .6; for (const [cl, fl] of MAP.roads) if (cl > 4 && cl < 9) { path(fl); c.stroke(); }
  c.strokeStyle = '#f5c84b'; c.lineWidth = 1.4; for (const [cl, fl] of MAP.roads) if (cl <= 4) { path(fl); c.stroke(); }
}
function drawMini() {
  mctx.clearRect(0, 0, MW, MH); mctx.drawImage(mapBase, 0, 0, MW, MH);
  for (const id in LM) { const { pos, lm } = LM[id]; mctx.fillStyle = CATS[lm.cat].c; mctx.beginPath(); mctx.arc((pos.x - MINX) * msx, (pos.z - MINZ) * msz, id === selected ? 4.5 : 3, 0, 7); mctx.fill(); }
  const bx = (bus.m.position.x - MINX) * msx, bz = (bus.m.position.z - MINZ) * msz; mctx.fillStyle = '#2f8a5a'; mctx.fillRect(bx - 2.5, bz - 2.5, 5, 5);
  const tx = (controls.target.x - MINX) * msx, tz = (controls.target.z - MINZ) * msz, r = Math.max(5, VIEW / zoomOf() * msx * .6);
  mctx.strokeStyle = '#e0663f'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(tx, tz, r, 0, 7); mctx.stroke();
}
mini.addEventListener('click', e => {
  const r = mini.getBoundingClientRect();
  flyToPos(new THREE.Vector3(MINX + (e.clientX - r.left) / r.width * BW, 0, MINZ + (e.clientY - r.top) / r.height * BD), Math.max(zoomOf(), 1.2), 900);
});
$('#miniBtn').onclick = () => { const m = $('#mini'); m.classList.toggle('collapsed'); $('#miniBtn').textContent = m.classList.contains('collapsed') ? '+' : '−'; };

// ---------------- 按鈕 ----------------
$('#time').addEventListener('input', e => { hour = +e.target.value; applyTime(); });
for (const b of document.querySelectorAll('[data-t]')) b.onclick = () => { hour = +b.dataset.t; applyTime(); sfx('pop'); };
$('#collapse').onclick = () => { $('#ctrl').classList.toggle('collapsed'); renderTexts(); };
$('#lang').onclick = () => { LANG = LANG === 'zh' ? 'en' : 'zh'; store.set('lang', LANG); renderTexts(); };
const toggle = (id, on) => $(id).classList.toggle('on', on);
$('#tour').onclick = () => setTour(!tourOn);
function setTour(on) {
  tourOn = on; toggle('#tour', on); clearInterval(tourTimer);
  if (on) {
    if (busMode) setBus(false);
    toast(t('tourOn')); const ids = LMS.map(l => l.id);
    const step = () => { select(ids[tourIdx % ids.length]); tourIdx++; };
    step(); tourTimer = setInterval(step, 7000);
  }
}
$('#bus').onclick = () => setBus(!busMode);
function setBus(on) { busMode = on; toggle('#bus', on); if (on) { if (tourOn) setTour(false); follow = 'bus'; toast(t('busOn')); flyToPos(bus.m.position.clone(), 3, 900); } else if (follow === 'bus') follow = null; }
$('#flow').onclick = () => { flowOn = !flowOn; toggle('#flow', flowOn); };
$('#fire').onclick = () => { fireOn = !fireOn; toggle('#fire', fireOn); if (fireOn && hour > 6 && hour < 19) { hour = 20.5; applyTime(); } };
$('#rain').onclick = () => { raining = !raining; toggle('#rain', raining); rainMesh.visible = raining; applyTime(); };
$('#view').onclick = () => {
  topView = !topView; renderTexts();
  flyToPos(controls.target.clone(), Math.max(zoomOf(), .25), 900, topView ? .02 : .9);
};
$('#music').onclick = () => { musicOn = !musicOn; toggle('#music', musicOn); clearInterval(musicTimer); if (musicOn) startMusic(); renderTexts(); };
$('#sfx').onclick = () => { sfxOn = !sfxOn; toggle('#sfx', sfxOn); };
$('#lblBtn').onclick = () => { showLabels = !showLabels; toggle('#lblBtn', showLabels); renderTexts(); };
$('#home').onclick = goHome;
$('#pano').onclick = () => { goPanorama(); toast(t('panoHi')); };
$('#share').onclick = async () => {
  if (!selected) { toast(t('shareFirst')); return; }
  history.replaceState(null, '', '#lm-' + selected);
  try { await navigator.clipboard.writeText(location.href); toast(t('shareOk')); } catch { toast(t('shareNo')); }
};
$('#post').onclick = makePostcard;
$('#stampChip').onclick = showBook;
$('#animalChip').onclick = showAnimals;
$('#mclose').onclick = () => $('#modal').classList.remove('show');
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').classList.remove('show'); });
addEventListener('keydown', e => { if (e.key === 'Escape') $('#modal').classList.remove('show'); });
function modal(html) { $('#mbody').innerHTML = html; $('#modal').classList.add('show'); }
function showBook() {
  modal(`<h3>${t('stampBook')}（${stamps.size}/${LMS.length}）</h3><div class="book">${LMS.map(lm => `<button class="st${stamps.has(lm.id) ? ' got' : ''}" data-id="${lm.id}"><div class="b">${lm.emoji}</div>${esc(nm(lm))}</button>`).join('')}</div>
  <p style="margin-top:12px"><a class="btn nav" id="route" href="#" target="_blank" rel="noopener noreferrer" style="padding:8px 12px">${t('routeBtn')}</a> <button class="btn mode" id="rmode">${T[LANG].modes[navMode]}</button></p><p id="rnote" style="font-size:12.5px;color:#7a6a5e"></p>`);
  const upd = () => { const ids = uncollectedRoute(), r = $('#route'); r.href = ids.length ? routeUrl(ids) : '#'; $('#rnote').textContent = ids.length ? T[LANG].routeNote(ids.length) : t('routeNone'); r.onclick = e => { if (!ids.length) e.preventDefault(); }; $('#rmode').textContent = T[LANG].modes[navMode]; };
  $('#rmode').onclick = () => { navMode = MODES[(MODES.indexOf(navMode) + 1) % MODES.length]; store.set('navMode', navMode); upd(); };
  upd();
  for (const b of document.querySelectorAll('.st')) b.onclick = () => { $('#modal').classList.remove('show'); select(b.dataset.id); };
}
function showAnimals() {
  const A = T[LANG].aNames, em = { monkey: '🐒', egret: '🕊️', cat: '🐱' };
  modal(`<h3>${t('animals')}（${found.size}/3）</h3><div class="book">${Object.keys(A).map(k => `<div class="st${found.has(k) ? ' got' : ''}"><div class="b">${em[k]}</div>${found.has(k) ? esc(A[k]) : '？？？'}</div>`).join('')}</div><p>${t('animalHint')}</p>`);
}
function showCert() {
  const d = new Date();
  modal(`<div class="cert"><div class="big">🏆</div><h3>${t('certTitle')}</h3><p>${t('certText')()}</p><p>${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}</p></div>`);
  sfx('yay');
}
function makePostcard() {
  renderer.render(scene, camera);
  const shot = renderer.domElement;
  const W = 1200, H = Math.round(W * shot.height / shot.width) + 150;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H);
  const sky = c.createLinearGradient(0, 30, 0, H - 120);
  const bg = document.body.style.background.match(/#[0-9a-f]{6}/gi) || ['#7cc4f4', '#d8f0ff'];
  sky.addColorStop(0, bg[0]); sky.addColorStop(1, bg[1]); c.fillStyle = sky;
  const ih = H - 150; c.fillRect(30, 30, W - 60, ih - 30);
  c.drawImage(shot, 30, 30, W - 60, ih - 30);
  c.strokeStyle = '#e2573f'; c.lineWidth = 6; c.setLineDash([18, 10]); c.strokeRect(14, 14, W - 28, H - 28); c.setLineDash([]);
  c.fillStyle = '#3b2f2a'; c.font = '900 46px "Noto Sans TC",sans-serif'; c.fillText(`🌴 ${t('postGreet')}`, 40, H - 62);
  c.font = '700 24px "Noto Sans TC",sans-serif'; c.fillStyle = '#7a6a5e';
  c.fillText(`${selected ? nm(LM[selected].lm) + ' · ' : ''}${$('#clock').textContent} · Pingtung City`, 42, H - 26);
  c.font = '64px sans-serif'; c.fillText('🎴', W - 120, H - 40);
  const url = cv.toDataURL('image/png');
  modal(`<h3>${t('postTitle')}</h3><img src="${url}" alt="postcard"><p style="font-size:13px;color:#7a6a5e">${t('postHint')}</p><a class="btn" href="${url}" download="pingtung-postcard.png" style="display:inline-block;text-decoration:none">⬇️ PNG</a>`);
  sfx('pop');
}

// ---------------- 點擊 ----------------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let downAt = null;
renderer.domElement.addEventListener('pointerdown', e => {
  downAt = [e.clientX, e.clientY];
  if (tourOn) setTour(false);
  fly = null;
});
controls.addEventListener('start', () => { if (follow && follow !== 'bus') follow = null; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(pickables, true)[0];
  if (!hit) return;
  const u = hit.object.userData;
  if (u.animal) {
    if (!found.has(u.animal)) { found.add(u.animal); store.set('animals', [...found]); updateChips(); sfx('yay'); }
    toast(T[LANG].found(T[LANG].aNames[u.animal]));
  } else if (u.lm) select(u.lm);
  else if (u.rv !== undefined) { follow = regionVeh[u.rv]; toast(t('followCar')); flyToPos(follow.m.position.clone(), Math.max(zoomOf(), 3), 700); }
  else if (u.train) { follow = train; toast(t('followTrain')); flyToPos(train.m.position.clone(), Math.max(zoomOf(), 2.5), 700); }
  else if (u.car !== undefined) { follow = cars[u.car]; toast(t('followCar')); flyToPos(follow.m.position.clone(), Math.max(zoomOf(), 3), 700); }
  else if (u.bus) setBus(true);
});

// ---------------- 天氣（能連網時顯示屏東即時天氣） ----------------
(async () => {
  $('#wx').textContent = t('wxOff');
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=22.67&longitude=120.49&current=temperature_2m,weather_code,wind_speed_10m&timezone=Asia%2FTaipei');
    const j = await r.json(); const c = j.current; const code = c.weather_code;
    const ic = code === 0 ? '☀️' : code <= 3 ? '⛅' : code <= 48 ? '🌫️' : code <= 67 || (code >= 80 && code <= 82) ? '🌧️' : code >= 95 ? '⛈️' : '☁️';
    $('#wx').textContent = `${ic} ${Math.round(c.temperature_2m)}°C · ${Math.round(c.wind_speed_10m)} km/h`;
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 99)) { raining = true; toggle('#rain', true); rainMesh.visible = true; applyTime(); }
  } catch { /* 沒網路或被擋：只顯示地名 */ }
})();

// ---------------- 迴圈 ----------------
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); fitCamera(); renderList(); });
const clock = new THREE.Clock(); const v3 = new THREE.Vector3(), v3b = new THREE.Vector3(), sph = new THREE.Spherical();
let miniT = 0, fireT = 0;
function updateLabels() {
  labelsEl.classList.toggle('compact', zoomOf() < (innerWidth < 760 ? 1.6 : .7));
  const near = zoomOf() >= (innerWidth < 760 ? 3 : 1.6); // 園區內的小標籤：拉近才出現
  for (const S of SUBS) S.el.style.display = near ? '' : 'none';
  for (const L of [...Object.values(LM), ...EXTRAS, ...(near ? SUBS : [])]) {
    if (L.el.classList.contains('hide')) continue;
    v3.set(L.pos.x, L.top, L.pos.z).project(camera);
    const off = v3.z > 1 || v3.x < -1.1 || v3.x > 1.1 || v3.y < -1.1 || v3.y > 1.1;
    L.el.style.visibility = off ? 'hidden' : 'visible';
    if (!off) L.el.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
  }
}
function clampTarget() {
  const tg = controls.target; const cx = Math.max(TX0, Math.min(TX1, tg.x)), cz = Math.max(TZ0, Math.min(TZ1, tg.z));
  if (cx !== tg.x || cz !== tg.z) { const dx = cx - tg.x, dz = cz - tg.z; tg.x = cx; tg.z = cz; camera.position.x += dx; camera.position.z += dz; }
  if (!fly) { const dy = (Math.max(0, heightAt(tg.x, tg.z)) - tg.y) * .15; tg.y += dy; camera.position.y += dy; } // 鏡頭中心貼著地形走
}
function loop() {
  const dt = Math.min(.05, clock.getDelta()), now = performance.now();
  if (flowOn) { hour = (hour + dt * .1) % 24; applyTime(); }
  if (fly) {
    const k = Math.min(1, (now - fly.t0) / fly.dur), e = ease(k);
    controls.target.lerpVectors(fly.fromT, fly.toT, e);
    const dth = Math.atan2(Math.sin(fly.to.theta - fly.from.theta), Math.cos(fly.to.theta - fly.from.theta));
    sph.set(Math.exp(Math.log(fly.from.radius) * (1 - e) + Math.log(fly.to.radius) * e), fly.from.phi + (fly.to.phi - fly.from.phi) * e, fly.from.theta + dth * e);
    camera.position.copy(controls.target).add(v3b.setFromSpherical(sph));
    if (k >= 1) fly = null;
  }
  // 車
  for (const c of cars) {
    c.s += c.v * dt * c.dir;
    if (c.s > c.L) { c.s = c.L; c.dir = -1; } else if (c.s < 0) { c.s = 0; c.dir = 1; }
    const p = along(c.p, c.cum, c.s); const a = c.dir > 0 ? p.a : p.a + Math.PI;
    c.m.position.set(p.x - Math.sin(a) * 2.6, .4, p.z + Math.cos(a) * 2.6); // 靠右行駛
    c.m.rotation.y = -a;
  }
  moveRegion(dt);
  // 公車
  if (bus.wait > 0) bus.wait -= dt;
  else {
    bus.s += 16 * dt;
    if (bus.s >= bus.L) { bus.s = 0; bus.nextStop = 1; }
    const st = bus.stops[bus.nextStop];
    if (st && bus.s >= st.s) {
      bus.nextStop++;
      if (busMode) { bus.wait = 4; select(st.id, { noFly: true }); }
    }
  }
  { const p = along(bus.p, bus.cum, bus.s); bus.m.position.set(p.x - Math.sin(p.a) * 3, .5, p.z + Math.cos(p.a) * 3); bus.m.rotation.y = -p.a; }
  if (follow && !fly) {
    const m = follow === 'bus' ? bus.m : follow.m;
    const dx = m.position.x - controls.target.x, dz = m.position.z - controls.target.z;
    controls.target.x += dx * .08; controls.target.z += dz * .08; camera.position.x += dx * .08; camera.position.z += dz * .08;
  }
  // 雲
  const cop = Math.max(0, Math.min(.92, (1700 - camera.position.y) / 700)); // 鏡頭在雲上方時淡出，不擋視線
  for (const c of clouds) { c.position.x += c.userData.v * dt * 12; if (c.position.x > TX1 + 3000) c.position.x = TX0 - 3000; c.visible = cop > .02; c.userData.mat.opacity = cop; }
  // 雨
  if (raining) {
    const span = Math.min(2500, VIEW * 1.6 / zoomOf()), tg = controls.target; const arr = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_N; i++) {
      const d = rainDrops[i]; d[1] -= dt * 1.4; if (d[1] < 0) d[1] += 1;
      const x = tg.x + d[0] * span, z = tg.z + d[2] * span, y = d[1] * 260;
      arr.set([x, y, z, x - 1.5, y + 9, z - 1], i * 6);
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  // 煙火
  if (fireOn && now - fireT > 700) { fireT = now; spawnFirework(); }
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const f = fireworks[i]; f.life += dt; const a = f.pts.geometry.attributes.position.array;
    for (let j = 0; j < f.vel.length; j += 3) { f.vel[j + 1] -= 18 * dt; a[j] += f.vel[j] * dt; a[j + 1] += f.vel[j + 1] * dt; a[j + 2] += f.vel[j + 2] * dt; f.vel[j] *= .985; f.vel[j + 2] *= .985; }
    f.pts.geometry.attributes.position.needsUpdate = true; f.pts.material.opacity = Math.max(0, 1 - f.life / 2.4);
    if (f.life > 2.4) { scene.remove(f.pts); f.pts.geometry.dispose(); f.pts.material.dispose(); fireworks.splice(i, 1); }
  }
  // 動物小動作
  const tt = now / 1000;
  ANIMALS.monkey.rotation.y = Math.sin(tt * .7) * .8; ANIMALS.egret.position.y = LM.wannian.pos.y + .3 + Math.abs(Math.sin(tt * 1.3)) * .4; ANIMALS.cat.rotation.z = Math.sin(tt * 2) * .05;
  controls.update(); clampTarget();
  const dist = camera.position.distanceTo(controls.target);
  camera.near = THREE.MathUtils.clamp(dist * .02, 1, 250); camera.updateProjectionMatrix();
  // 陰影跟著鏡頭
  const sz = Math.min(1600, Math.max(160, 620 / zoomOf()));
  const sc = sun.shadow.camera; if (Math.abs(sc.right - sz) > 1) { sc.left = -sz; sc.right = sz; sc.top = sz; sc.bottom = -sz; sc.updateProjectionMatrix(); }
  sun.target.position.copy(controls.target); sun.position.copy(controls.target).addScaledVector(sunDir, 1200);
  renderer.render(scene, camera);
  updateLabels();
  if (now - miniT > 120) { miniT = now; if (!$('#mini').classList.contains('collapsed')) drawMini(); }
  requestAnimationFrame(loop);
}

// ---------------- 開始 ----------------
applyTime(); renderTexts();
if (innerWidth < 760) $('#ctrl').classList.add('collapsed'), renderTexts();
const fromHash = () => { const m = location.hash.match(/^#lm-([a-z]+)$/); if (m && LM[m[1]]) select(m[1]); };
addEventListener('hashchange', fromHash);
loop();
$('#loading').style.opacity = 0; setTimeout(() => $('#loading').remove(), 600);
if (location.hash) setTimeout(fromHash, 300); else { goPanorama(1); setTimeout(() => toast(t('panoHi')), 700); }
