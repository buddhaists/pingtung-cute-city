"""勝利星村園區：依國土測繪中心電子地圖與正射影像，還原各分區每棟眷舍與老樹的位置。

用法：python scripts/build_victory.py   （需要 numpy、Pillow、opencv-python-headless；圖磚快取與 build_nlsc.py 共用）
之後再跑 python scripts/build_map.py

- 範圍：data/landmarks.json 裡勝利星村的 "areas"（以景點座標為原點的公尺座標，x 向東、z 向南）
  勝利區（中山路兩側）、遺構公園（勝利路北側）、成功區（首批日軍官舍群）、第八聯隊隊長官舍、孫立人將軍行館
- 眷舍：電子地圖上每塊建物色塊的最小外接矩形 → 一棟日式眷舍（太長的切成兩、三棟）
- 老樹：正射影像的樹冠（扣掉屋頂），每 8 公尺一格取一棵
- 輸出 data/victory.json，給 js/models.js 的 victory() 蓋園區用
"""
import json, math, os
import numpy as np
import cv2
import build_nlsc as N

ROOT = N.ROOT
OUT = os.path.join(ROOT, "data", "victory.json")
PAD = 12
# 另外做專屬模型的建物（不放一般眷舍）：區名 → 中心點與半徑
SPECIAL = {
    "general": ((-9, -37), 11),     # 將軍之屋
    "captain": ((81, 420), 10),     # 第八聯隊隊長官舍
}
# 電子地圖漏畫、但正射影像上清楚可見的眷舍（中山路東側），對照影像手動補上：中心 x, z, 寬, 深
MANUAL = [(54, -60, 22, 11), (78, -59, 13, 11), (92, -59, 13, 11), (118, -59, 20, 11),
          (88, -36, 22, 11), (121, -44, 22, 11),
          (64, -13, 17, 10), (95, -13, 19, 13), (119, -13, 19, 13),
          (99, 8, 15, 11), (122, 6, 18, 9),
          (57, 28, 22, 11), (92, 28, 21, 11), (59, 56, 24, 11), (88, 56, 14, 10)]


def pip(x, z, poly):
    inside, j = False, len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]
        xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def main():
    with open(os.path.join(ROOT, "data", "landmarks.json"), encoding="utf8") as f:
        lm = next(l for l in json.load(f) if l["id"] == "victory")
    ox, oz = N.proj(lm["lat"], lm["lon"])
    dorms, trees = [], []
    for name, poly in lm["areas"].items():
        xs, zs = [p[0] for p in poly], [p[1] for p in poly]
        x0, z0 = math.floor(min(xs)) - PAD, math.floor(min(zs)) - PAD
        size = int(max(max(xs) - x0, max(zs) - z0)) + PAD
        bld, _ = N.classify_emap(N.sample("EMAP", ox + x0, oz + z0, size))
        ph = N.sample("PHOTO2", ox + x0, oz + z0, size).astype(int)
        # 這一帶影像清楚不偏霧，用過綠指數就能把老樹抓齊
        veg = ((2 * ph[..., 1] - ph[..., 0] - ph[..., 2] > 8) & (ph[..., 1] > 35)).astype(np.uint8)
        nd = 0
        if name != "sunliren":  # 孫立人將軍行館整塊是專屬模型
            n, lab, stats, cent = cv2.connectedComponentsWithStats(bld, connectivity=4)
            for k in range(1, n):
                if stats[k, cv2.CC_STAT_AREA] < 25:
                    continue
                cx, cz = x0 + cent[k][0], z0 + cent[k][1]
                if not pip(cx, cz, poly):
                    continue
                if any(math.hypot(cx - sx, cz - sz) < r for (sx, sz), r in SPECIAL.values()):
                    continue
                ys, xs_ = np.nonzero(lab == k)
                (rx, rz), (w, d), deg = cv2.minAreaRect(np.stack([xs_, ys], 1).astype(np.float32))
                a = math.radians(deg)
                if w < d:
                    w, d, a = d, w, a + math.pi / 2
                w, d = w + 1, d + 1
                # 幾棟連在一起的色塊，依眷舍實際大小（約 13×11 公尺）切開
                nu, nv = max(1, round(w / 15)), (2 if d >= 22 else 1)
                for p in range(nu):
                    for q in range(nv):
                        u, v = (p + .5) / nu * w - w / 2, (q + .5) / nv * d - d / 2
                        px = x0 + rx + .5 + u * math.cos(a) - v * math.sin(a)
                        pz = z0 + rz + .5 + u * math.sin(a) + v * math.cos(a)
                        dorms.append([round(px, 1), round(pz, 1), round(max(7, w / nu - (1.6 if nu > 1 else 0)), 1),
                                      round(max(6, min(13, d / nv - (2 if nv > 1 else 0))), 1), round(a % math.pi, 3), name])
                        nd += 1
        if name == "shengli_e":
            for mx, mz, w, d in MANUAL:
                dorms.append([mx, mz, w, d, round(math.pi - .12, 3), name])
                nd += 1
        # 老樹：屋頂以外的樹冠
        veg[cv2.dilate(bld, np.ones((5, 5), np.uint8)) > 0] = 0
        G = 11
        nt = 0
        for j in range(0, size - G, G):
            for i in range(0, size - G, G):
                f = veg[j:j + G, i:i + G].mean()
                if f < .3:
                    continue
                yy, xx = np.nonzero(veg[j:j + G, i:i + G])
                tx, tz = x0 + i + xx.mean(), z0 + j + yy.mean()
                if pip(tx, tz, poly):
                    trees.append([round(tx, 1), round(tz, 1), round(.9 + .6 * min(1, (f - .3) / .5), 2)])
                    nt += 1
        print(f"{name:10s} 眷舍 {nd:3d}  老樹 {nt:3d}")
    # 去掉重疊的眷舍（電子地圖的在前、手動補的在後，先到先留）
    kept = []
    for dm in dorms:
        x, z, w, d = dm[:4]
        if all(math.hypot(x - k[0], z - k[1]) > .62 * (min(w, d) + min(k[2], k[3])) for k in kept):
            kept.append(dm)
    dorms = kept
    print("去重後眷舍", len(dorms))
    # 樹不要長在屋頂上（手動補的眷舍不在電子地圖色塊裡，要再扣一次）
    def on_roof(tx, tz):
        for x, z, w, d, a, _ in dorms:
            u = (tx - x) * math.cos(a) + (tz - z) * math.sin(a)
            v = -(tx - x) * math.sin(a) + (tz - z) * math.cos(a)
            if abs(u) < w / 2 + 3 and abs(v) < d / 2 + 3:
                return True
        return any(math.hypot(tx - sx, tz - sz) < r for (sx, sz), r in SPECIAL.values())
    trees = [t for t in trees if not on_roof(t[0], t[1])]
    with open(OUT, "w", encoding="utf8") as f:
        json.dump({"source": "內政部國土測繪中心 臺灣通用電子地圖、正射影像（政府資料開放授權條款第1版）",
                   "dorms": dorms, "trees": trees}, f, ensure_ascii=False, separators=(",", ":"))
    print("dorms", len(dorms), "trees", len(trees))


if __name__ == "__main__":
    main()
