"""用內政部國土測繪中心（NLSC）的開放圖資，還原每個景點周圍的建物與樹木。

用法：python scripts/build_nlsc.py      （需要 numpy、Pillow、opencv-python-headless）
之後再跑 python scripts/build_map.py、python scripts/build_terrain.py

資料來源（政府資料開放授權條款第 1 版，使用時須標示「內政部國土測繪中心」）：
- 臺灣通用電子地圖 EMAP（WMTS，zoom 18，約 0.55 m/px）：建物輪廓（淡紫色塊）、綠地
- 正射影像圖 PHOTO2（WMTS，zoom 18）：樹冠位置（綠色調＋樹冠紋理，草地與稻田不算）

做法：
1. 以每個景點為中心、半徑 ZONE 公尺的範圍為「還原區」，下載兩種圖磚（快取在 raw/nlsc_tiles/，不進版控）。
2. 把圖磚重新取樣成以公尺為單位的平面格網（與 build_map.py 同一套投影），分出建物、綠地、樹冠。
3. 每塊建物色塊依最小外接矩形的方向切成一間間透天厝大小的單元（寬 5.5～9 m、進深約 13 m），
   色塊覆蓋率不到 55% 的單元不放，所以實際是空地、停車場、廣場的地方不會有房子。
4. 輸出 raw/nlsc.json：還原區、房屋單元、綠地多邊形、樹木點。
   build_map.py 讀到這個檔案時，還原區內不再沿路隨機補房子與樹，改用這裡的資料。
"""
import io, json, math, os, random, time, urllib.request
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "raw", "nlsc_tiles")
OUT = os.path.join(ROOT, "raw", "nlsc.json")
WMTS = "https://wmts.nlsc.gov.tw/wmts/{layer}/default/GoogleMapsCompatible/{z}/{y}/{x}"
Z = 18
ZONE = 250          # 預設還原半徑（公尺），景點可用 landmarks.json 的 "zone" 覆寫
PAD = 30            # 取樣時多抓一圈，避免邊緣的建物被切掉
random.seed(2026)

# 與 build_map.py 相同的平面投影
LAT0, LON0 = 22.6765, 120.494
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574


def proj(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def unproj(x, z):
    return (LAT0 - z / KZ, LON0 + x / KX)


# ---------------- 圖磚 ----------------
_tiles = {}


def tile(layer, ty, tx):
    key = (layer, ty, tx)
    if key in _tiles:
        return _tiles[key]
    p = os.path.join(CACHE, layer, str(Z), f"{ty}_{tx}.jpg")
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        url = WMTS.format(layer=layer, z=Z, y=ty, x=tx)
        for a in range(5):
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "pingtung-cute-city/1.0"})
                data = urllib.request.urlopen(req, timeout=30).read()
                break
            except Exception:
                time.sleep(2 * (a + 1))
        else:
            raise RuntimeError("下載失敗 " + url)
        with open(p, "wb") as f:
            f.write(data)
    a = np.asarray(Image.open(p).convert("RGB"))
    _tiles[key] = a
    return a


def global_px(lat, lon):
    n = 256 * 2 ** Z
    gx = (lon + 180) / 360 * n
    s = np.sin(np.radians(lat))
    gy = (0.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * n
    return gx, gy


def sample(layer, x0, z0, size):
    """以 (x0, z0) 為左上角、1 m/px、size×size 的平面格網，對圖磚做雙線性取樣。"""
    xs = x0 + np.arange(size) + .5
    zs = z0 + np.arange(size) + .5
    X, Zg = np.meshgrid(xs, zs)
    lat, lon = LAT0 - Zg / KZ, LON0 + X / KX
    gx, gy = global_px(lat, lon)
    tx0, ty0 = int(gx.min() // 256), int(gy.min() // 256)
    tx1, ty1 = int(gx.max() // 256), int(gy.max() // 256)
    mos = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256, 3), np.uint8)
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            mos[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = tile(layer, ty, tx)
    mx = (gx - tx0 * 256 - .5).astype(np.float32)
    my = (gy - ty0 * 256 - .5).astype(np.float32)
    return cv2.remap(mos, mx, my, cv2.INTER_LINEAR)


# ---------------- 分類 ----------------
def classify_emap(a):
    a = a.astype(int)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    bld = (abs(R - B) <= 7) & (R - G >= 4) & (R - G <= 16) & (R >= 218) & (R <= 243)
    green = (G - R >= 14) & (G - B >= 20) & (G > 180)
    bld = bld.astype(np.uint8)
    # 去掉文字雜點，再把被門牌、地名字切開的色塊補起來
    bld = cv2.morphologyEx(bld, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    bld = cv2.morphologyEx(bld, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    green = cv2.morphologyEx(green.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return bld, green


def classify_photo(a):
    """樹冠：綠色調（色相、飽和度、正規化過綠指數，不受影像偏霧影響）＋ 樹冠的明暗紋理或陰影。
    草地、稻田顏色平滑偏亮，不算樹。"""
    hsv = cv2.cvtColor(a, cv2.COLOR_RGB2HSV).astype(int)
    H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    f = a.astype(int)
    R, G, B = f[..., 0], f[..., 1], f[..., 2]
    nexg = (2 * G - R - B) / (R + G + B + 1)
    L = a.mean(2).astype(np.float32)
    m = cv2.blur(L, (5, 5))
    sd = np.sqrt(np.maximum(cv2.blur(L * L, (5, 5)) - m * m, 0))
    veg = (nexg > .06) & (H >= 30) & (H <= 85) & (S > 35) & ((sd > 8) | (V < 90))
    return veg.astype(np.uint8)


# ---------------- 建物色塊 → 透天厝單元 ----------------
def units_of(mask, ox, oz):
    """mask：單一建物色塊（1 m/px，左上角平面座標 ox, oz）。回傳 [(cx, cz, w, d, ang)]。"""
    ys, xs = np.nonzero(mask)
    pts = np.stack([xs, ys], 1).astype(np.float32)
    (rcx, rcy), (rw, rh), rdeg = cv2.minAreaRect(pts)
    a = math.radians(rdeg)
    if rw < rh:                      # 讓 u 軸沿長邊
        rw, rh = rh, rw
        a += math.pi / 2
    L, S = rw + 1, rh + 1
    ca, sa = math.cos(a), math.sin(a)
    out = []
    if L * S < 160 or (L < 16 and S < 11):   # 小房子：整塊就是一間
        return [(ox + rcx + .5, oz + rcy + .5, max(4.5, L - .8), max(4.5, S - .8), a)]
    rows = max(1, round(S / 13))
    dep = S / rows
    H, W = mask.shape

    def cover(u0, u1, v0, v1):
        n = hit = 0
        for uu in np.linspace(u0 + .6, u1 - .6, 5):
            for vv in np.linspace(v0 + .6, v1 - .6, 5):
                px, py = rcx + uu * ca - vv * sa, rcy + uu * sa + vv * ca
                i, j = int(px), int(py)
                n += 1
                if 0 <= i < W and 0 <= j < H and mask[j, i]:
                    hit += 1
        return hit / n

    for r in range(rows):
        v0 = -S / 2 + r * dep
        u = -L / 2
        while u < L / 2 - 3:
            w = min(5.5 + random.random() * 3.5, L / 2 - u)
            if L / 2 - (u + w) < 4:          # 最後一小段併進來
                w = L / 2 - u
            if cover(u, u + w, v0, v0 + dep) >= .55:
                uc, vc = u + w / 2, v0 + dep / 2
                cx, cy = rcx + uc * ca - vc * sa, rcy + uc * sa + vc * ca
                out.append((ox + cx + .5, oz + cy + .5, max(4, w - .6), max(4, dep - .8), a))
            u += w
    return out


def main():
    with open(os.path.join(ROOT, "data", "landmarks.json"), encoding="utf8") as f:
        lms = json.load(f)
    zones = []
    for lm in lms:
        x, z = proj(lm["lat"], lm["lon"])
        zones.append((lm["id"], x, z, lm.get("zone", ZONE)))

    def owner(x, z):
        """還原區重疊時，交給中心最近的景點處理（避免重複）。"""
        best, bd = None, 1e18
        for zid, zx, zz, zr in zones:
            d = math.hypot(x - zx, z - zz)
            if d <= zr and d < bd:
                best, bd = zid, d
        return best

    units, greens, trees = [], [], []
    for zid, zx, zz, zr in zones:
        size = int(2 * (zr + PAD))
        x0, z0 = zx - zr - PAD, zz - zr - PAD
        bld, green = classify_emap(sample("EMAP", x0, z0, size))
        veg = classify_photo(sample("PHOTO2", x0, z0, size))
        nb = 0
        n, lab, stats, cent = cv2.connectedComponentsWithStats(bld, connectivity=4)
        for k in range(1, n):
            if stats[k, cv2.CC_STAT_AREA] < 20:
                continue
            cx, cz = x0 + cent[k][0], z0 + cent[k][1]
            if owner(cx, cz) != zid:
                continue
            l, t, w, h = stats[k, 0], stats[k, 1], stats[k, 2], stats[k, 3]
            sub = (lab[t:t + h, l:l + w] == k).astype(np.uint8)
            for u in units_of(sub, x0 + l, z0 + t):
                if owner(u[0], u[1]) == zid:
                    units.append(u)
                    nb += 1
        # 綠地（公園、草地）
        cs, _ = cv2.findContours(green, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for c in cs:
            if cv2.contourArea(c) < 300:
                continue
            m = cv2.moments(c)
            if owner(x0 + m["m10"] / m["m00"], z0 + m["m01"] / m["m00"]) != zid:
                continue
            c = cv2.approxPolyDP(c, 1.5, True).reshape(-1, 2)
            if len(c) >= 3:
                greens.append([(x0 + p[0], z0 + p[1]) for p in c])
        # 樹冠：老樹常蓋過屋頂（例如勝利星村），建物色塊上也算，但要更濃密才算，避免把綠屋頂、陽台盆栽當成樹
        onb = cv2.dilate(bld, np.ones((3, 3), np.uint8))
        G = 7
        for j in range(0, size - G, G):
            for i in range(0, size - G, G):
                f = veg[j:j + G, i:i + G].mean()
                if f < (.35 if onb[j:j + G, i:i + G].mean() > .5 else .15):
                    continue
                ys, xs = np.nonzero(veg[j:j + G, i:i + G])
                tx = x0 + i + xs.mean() + random.uniform(-1, 1)
                tz = z0 + j + ys.mean() + random.uniform(-1, 1)
                if owner(tx, tz) == zid:
                    trees.append((tx, tz, round(8 + 6 * min(1, (f - .15) / .5))))
        print(f"{zid:12s} 建物單元 {nb:5d}", flush=True)

    def ll(x, z):
        la, lo = unproj(x, z)
        return [round(la, 7), round(lo, 7)]

    out = {
        "source": "內政部國土測繪中心 臺灣通用電子地圖(EMAP)、正射影像圖(PHOTO2) WMTS z18，政府資料開放授權條款第1版",
        "zones": [[zid, *ll(x, z), zr] for zid, x, z, zr in zones],
        # 房屋單元：緯度, 經度, 寬, 進深, 方向（平面座標的弧度，x 向東、z 向南）
        "units": [[*ll(x, z), round(w, 1), round(d, 1), round(a, 3)] for x, z, w, d, a in units],
        "greens": [sum((ll(x, z) for x, z in poly), []) for poly in greens],
        "trees": [[*ll(x, z), s] for x, z, s in trees],
    }
    with open(OUT, "w", encoding="utf8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("units", len(units), "greens", len(greens), "trees", len(trees), "KB", os.path.getsize(OUT) // 1024)


if __name__ == "__main__":
    main()
