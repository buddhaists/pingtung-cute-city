"""把 OpenStreetMap 原始資料（raw/*.json）轉成網頁用的 data/map.json。

用法：python scripts/build_map.py
- 經緯度換算成以公尺為單位的平面座標（原點在屏東市區中心，x 向東、z 向南）
- 道路、河川、綠地、鐵路、OSM 建築
- 沿真實道路程式化補上可愛透天厝與樹木（OSM 在屏東市的建築資料很少）
- 用道路網算出「搭車逛屏東」的公車路線
"""
import json, math, random, heapq, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.join(ROOT, "data", "map.json")

LAT0, LON0 = 22.6765, 120.494
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574
S, W, N, E = 22.650, 120.474, 22.703, 120.514
random.seed(1936)


def proj(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


MINX, MAXZ = proj(S, W)
MAXX, MINZ = proj(N, E)


def load(name):
    with open(os.path.join(RAW, name + ".json"), encoding="utf8") as f:
        return json.load(f)["elements"]


def r1(v):
    return round(v, 1)


def flat(pts):
    out = []
    for x, z in pts:
        out += [r1(x), r1(z)]
    return out


# ---------------- 佔用格網（避免房子壓到道路、河、公園） ----------------
CELL = 3.0
GW = int((MAXX - MINX) / CELL) + 1
GH = int((MAXZ - MINZ) / CELL) + 1
grid = bytearray(GW * GH)  # 0 空地 1 道路 2 水 3 建築 4 公園/球場 5 地標


def cell_of(x, z):
    return int((x - MINX) / CELL), int((z - MINZ) / CELL)


def mark_seg(x1, z1, x2, z2, rad, val):
    i0, j0 = cell_of(min(x1, x2) - rad, min(z1, z2) - rad)
    i1, j1 = cell_of(max(x1, x2) + rad, max(z1, z2) + rad)
    dx, dz = x2 - x1, z2 - z1
    L2 = dx * dx + dz * dz or 1e-9
    for j in range(max(0, j0), min(GH, j1 + 1)):
        cz = MINZ + (j + .5) * CELL
        for i in range(max(0, i0), min(GW, i1 + 1)):
            cx = MINX + (i + .5) * CELL
            t = max(0, min(1, ((cx - x1) * dx + (cz - z1) * dz) / L2))
            px, pz = x1 + t * dx - cx, z1 + t * dz - cz
            if px * px + pz * pz <= rad * rad:
                k = j * GW + i
                if grid[k] == 0 or val < grid[k]:
                    grid[k] = val


def pip(x, z, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, zi = poly[i]
        xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def mark_poly(poly, val, over=False):
    xs = [p[0] for p in poly]
    zs = [p[1] for p in poly]
    i0, j0 = cell_of(min(xs), min(zs))
    i1, j1 = cell_of(max(xs), max(zs))
    for j in range(max(0, j0), min(GH, j1 + 1)):
        cz = MINZ + (j + .5) * CELL
        for i in range(max(0, i0), min(GW, i1 + 1)):
            cx = MINX + (i + .5) * CELL
            if pip(cx, cz, poly):
                k = j * GW + i
                if over or grid[k] == 0:
                    grid[k] = val


def free_at(x, z):
    i, j = cell_of(x, z)
    if i < 2 or j < 2 or i >= GW - 2 or j >= GH - 2:
        return False
    return grid[j * GW + i] == 0


def rect_corners(cx, cz, w, d, a):
    ca, sa = math.cos(a), math.sin(a)
    pts = []
    for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)):
        pts.append((cx + u * ca - v * sa, cz + u * sa + v * ca))
    return pts


def rect_free(cx, cz, w, d, a):
    ca, sa = math.cos(a), math.sin(a)
    for u in (-.5, -.17, .17, .5):
        for v in (-.5, -.17, .17, .5):
            uu, vv = u * w * .92, v * d * .92
            if not free_at(cx + uu * ca - vv * sa, cz + uu * sa + vv * ca):
                return False
    return True


# ---------------- 地標 ----------------
with open(os.path.join(ROOT, "data", "landmarks.json"), encoding="utf8") as f:
    LMS = json.load(f)
lm_pos = {}
for lm in LMS:
    x, z = proj(lm["lat"], lm["lon"])
    lm_pos[lm["id"]] = [r1(x), r1(z)]

# ---------------- 道路 ----------------
ROAD_CLS = ["motorway", "trunk", "primary", "secondary", "tertiary", "unclassified",
            "residential", "living_street", "pedestrian", "service"]
ROAD_W = [20, 18, 16, 13, 11, 8, 7, 6, 6, 4.5]
roads, rails = [], []
# 地標模型已自帶的園區內部車道（OSM 上會從建物底下穿過），用 dropWays 指定 way id 拿掉
DROP_WAYS = {w for lm in LMS for w in lm.get("dropWays", [])}
graph = {}  # 公車路網
road_geo = []
for e in load("roads"):
    t = e.get("tags", {})
    pts = [proj(g["lat"], g["lon"]) for g in e.get("geometry", [])]
    if len(pts) < 2:
        continue
    if t.get("railway") == "rail":
        rails.append(flat(pts))
        for a, b in zip(pts, pts[1:]):
            mark_seg(*a, *b, 6, 1)
        continue
    hw = t.get("highway")
    if hw not in ROAD_CLS or e.get("id") in DROP_WAYS:
        continue
    c = ROAD_CLS.index(hw)
    roads.append([c, flat(pts), t.get("name", "")])
    road_geo.append((c, pts))
    for a, b in zip(pts, pts[1:]):
        mark_seg(*a, *b, ROAD_W[c] / 2 + 1.2, 1)
    if hw not in ("pedestrian", "service"):
        keys = [(round(g["lat"], 7), round(g["lon"], 7)) for g in e["geometry"]]
        oneway = False  # 公車觀光路線不管單行道，簡化
        for (ka, pa), (kb, pb) in zip(zip(keys, pts), zip(keys[1:], pts[1:])):
            dlen = math.dist(pa, pb) * (0.8 if c <= 4 else 1.0)
            graph.setdefault(ka, {"p": pa, "e": []})["e"].append((kb, dlen))
            graph.setdefault(kb, {"p": pb, "e": []})["e"].append((ka, dlen))

# ---------------- 水系與綠地 ----------------
WATER_W = {"river": 14, "canal": 10, "stream": 7, "drain": 4, "ditch": 3}
GREEN_T = ["park", "garden", "grass", "forest", "pitch", "playground", "farmland", "meadow", "recreation_ground"]
water_lines, water_polys, greens = [], [], []
for e in load("green"):
    t = e.get("tags", {})
    pts = [proj(g["lat"], g["lon"]) for g in e.get("geometry", [])]
    if len(pts) < 2:
        continue
    ww = t.get("waterway")
    if ww in WATER_W:
        wd = WATER_W[ww]
        water_lines.append([wd, flat(pts), t.get("name", "")])
        for a, b in zip(pts, pts[1:]):
            mark_seg(*a, *b, wd / 2 + 2.5, 2)
        continue
    closed = len(pts) > 3 and math.dist(pts[0], pts[-1]) < .5
    if not closed:
        continue
    if t.get("natural") == "water":
        water_polys.append(flat(pts))
        mark_poly(pts, 2, over=True)
        continue
    g = t.get("leisure") or t.get("landuse")
    if g in GREEN_T:
        gi = GREEN_T.index(g)
        greens.append([gi, flat(pts), t.get("name", "")])
        if g in ("park", "garden", "pitch", "playground", "recreation_ground", "grass", "forest"):
            mark_poly(pts, 4)

# 地標保留區
for lm in LMS:
    if lm["clear"] > 0 and lm.get("clearPath"):
        # 細長的地標（例如陸橋）：沿 clearPath 折線清出寬 2×clear 的帶狀空地
        pp = [proj(a, b) for a, b in lm["clearPath"]]
        for (x1, z1), (x2, z2) in zip(pp, pp[1:]):
            mark_seg(x1, z1, x2, z2, lm["clear"], 5)
    elif lm["clear"] > 0:
        x, z = lm_pos[lm["id"]]
        mark_seg(x, z, x + .01, z, lm["clear"], 5)
    # 跨好幾個街廓的園區（例如勝利星村）：areas 是以景點為原點的公尺座標多邊形，整塊清空，道路與河道保留
    for poly in (lm.get("areas") or {}).values():
        x, z = lm_pos[lm["id"]]
        pts = [(x + px, z + pz) for px, pz in poly]
        xs = [p[0] for p in pts]; zs = [p[1] for p in pts]
        i0, j0 = cell_of(min(xs), min(zs)); i1, j1 = cell_of(max(xs), max(zs))
        for j in range(max(0, j0), min(GH, j1 + 1)):
            cz = MINZ + (j + .5) * CELL
            for i in range(max(0, i0), min(GW, i1 + 1)):
                if grid[j * GW + i] in (0, 4) and pip(MINX + (i + .5) * CELL, cz, pts):
                    grid[j * GW + i] = 5

# ---------------- OSM 建築 ----------------
BLD_T = ["yes", "apartments", "residential", "house", "school", "university", "hospital", "office",
         "commercial", "retail", "industrial", "warehouse", "shed", "temple", "church", "dormitory",
         "train_station", "ruins", "public", "other"]
DEF_LV = {"apartments": 8, "residential": 4, "house": 3, "school": 3, "university": 4, "hospital": 7,
          "office": 6, "commercial": 4, "retail": 3, "industrial": 2, "warehouse": 2, "shed": 1,
          "temple": 2, "church": 2, "dormitory": 5, "train_station": 2, "ruins": 1, "public": 3}
blds = []
for f in ("b1", "b2"):
    for e in load(f):
        t = e.get("tags", {})
        pts = [proj(g["lat"], g["lon"]) for g in e.get("geometry", [])]
        if len(pts) < 4:
            continue
        pts = pts[:-1] if math.dist(pts[0], pts[-1]) < .3 else pts
        cx = sum(p[0] for p in pts) / len(pts)
        cz = sum(p[1] for p in pts) / len(pts)
        # 落在需要換成自製模型的地標保留區內 → 拿掉
        i, j = cell_of(cx, cz)
        if 0 <= i < GW and 0 <= j < GH and grid[j * GW + i] == 5:
            continue
        # clearBld 的地標：只要建物任一角落進到保留半徑內就整棟拿掉，原地留白不補房子
        if any(lm.get("clearBld") and min(math.dist(p, lm_pos[lm["id"]]) for p in pts) < lm["clear"] for lm in LMS):
            mark_poly(pts, 5, over=True)
            continue
        bt = t.get("building", "yes")
        lv = None
        try:
            lv = float(t.get("building:levels", ""))
        except ValueError:
            try:
                lv = float(str(t.get("height", "")).replace("m", "")) / 3.2
            except ValueError:
                lv = DEF_LV.get(bt, 3)
        lv = max(1, min(25, round(lv)))
        ti = BLD_T.index(bt) if bt in BLD_T else len(BLD_T) - 1
        blds.append([flat(pts), lv, ti, t.get("name", "")])
        mark_poly(pts, 3, over=True)

# ---------------- 國土測繪中心還原區（scripts/build_nlsc.py 產生 raw/nlsc.json） ----------------
# 還原區內：房子照電子地圖的建物色塊放、樹照正射影像的樹冠放；不再沿路隨機補房子與樹
houses = []
def near_center(x, z):
    return math.hypot(x - 200, z + 50)

NLSC_PATH = os.path.join(RAW, "nlsc.json")
NLSC = None
if os.path.exists(NLSC_PATH):
    with open(NLSC_PATH, encoding="utf8") as f:
        NLSC = json.load(f)
ZONES = [(*proj(la, lo), r) for _id, la, lo, r in NLSC["zones"]] if NLSC else []


def in_zone(x, z):
    return any((x - zx) ** 2 + (z - zz) ** 2 <= zr * zr for zx, zz, zr in ZONES)


def rect_ok(cx, cz, w, d, a, ok=(0, 4)):
    """跟 rect_free 一樣，但公園綠地裡（4）也可以放：電子地圖上有建物，就代表那裡真的有房子。"""
    ca, sa = math.cos(a), math.sin(a)
    for u in (-.5, -.17, .17, .5):
        for v in (-.5, -.17, .17, .5):
            uu, vv = u * w * .85, v * d * .85
            i, j = cell_of(cx + uu * ca - vv * sa, cz + uu * sa + vv * ca)
            if i < 2 or j < 2 or i >= GW - 2 or j >= GH - 2 or grid[j * GW + i] not in ok:
                return False
    return True


if NLSC:
    # 同一塊建物切出來的單元彼此只隔 0.6 m，比 3 m 格網還細：先全部對照道路、河、地標檢查，最後才一起標記
    placed = []
    for la, lo, w, d, a in NLSC["units"]:
        cx, cz = proj(la, lo)
        # 電子地圖的街廓貼著路邊，碰到道路緩衝帶時把房子往內縮一點再試
        for k in (1, .82, .68):
            if rect_ok(cx, cz, w * k, d * k, a):
                w, d = w * k, d * k
                break
        else:
            continue
        dc = near_center(cx, cz)
        big = w * d > 260
        if dc < 1500:
            lv = random.choice([5, 6, 7, 8, 10] if big else [2, 3, 3, 4, 4, 4, 5, 5, 6])
        else:
            lv = random.choice([3, 4, 5] if big else [1, 2, 2, 3, 3])
        roof = 0 if lv >= 4 or big else random.choice([0, 0, 1, 2])
        houses += [r1(cx), r1(cz), r1(w), r1(d), round(a, 3), lv, random.randrange(10), roof]
        placed.append(rect_corners(cx, cz, w + .6, d + .6, a))
    for poly in placed:
        mark_poly(poly, 3, over=True)

# ---------------- 程式化透天厝（還原區以外） ----------------

for c, pts in road_geo:
    if c > 7:
        continue
    rw = ROAD_W[c]
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b)
        if L < 8:
            continue
        ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        nx, nz = -uz, ux
        ang = math.atan2(uz, ux)
        for side in (-1, 1):
            s = 3 + random.random() * 4
            while s < L - 4:
                w = 6.5 + random.random() * 4
                rows = [(1.6, 9 + random.random() * 5)]
                if random.random() < .65:
                    rows.append((None, 8 + random.random() * 5))
                off = rw / 2 + 1.6
                for setback, d in rows:
                    if setback is None:
                        off += 2.2
                    cx = a[0] + ux * (s + w / 2) + nx * side * (off + d / 2)
                    cz = a[1] + uz * (s + w / 2) + nz * side * (off + d / 2)
                    if MINX + 30 < cx < MAXX - 30 and MINZ + 30 < cz < MAXZ - 30 and not in_zone(cx, cz) and rect_free(cx, cz, w, d, ang):
                        dc = near_center(cx, cz)
                        if c <= 3:
                            lv = random.choice([3, 4, 4, 5, 5, 6, 7, 8, 10]) if dc < 1500 else random.choice([2, 3, 3, 4])
                        else:
                            lv = random.choice([2, 3, 3, 3, 4, 4, 5]) if dc < 1600 else random.choice([1, 2, 2, 3])
                        roof = 0 if lv >= 4 else random.choice([0, 0, 1, 2])
                        col = random.randrange(10)
                        houses += [r1(cx), r1(cz), r1(w), r1(d), round(ang, 3), lv, col, roof]
                        poly = rect_corners(cx, cz, w + 1, d + 1, ang)
                        mark_poly(poly, 3, over=True)
                    off += d
                s += w + .5 + random.random() * 1.5

# ---------------- 樹木 ----------------
trees = []  # x,z,type(0 圓樹 1 椰子樹 2 雨豆樹),scale*10
for gi, fl, _name in greens:
    if GREEN_T[gi] not in ("park", "garden", "grass", "forest", "recreation_ground"):
        continue
    poly = [(fl[i], fl[i + 1]) for i in range(0, len(fl), 2)]
    xs = [p[0] for p in poly]; zs = [p[1] for p in poly]
    step = 9
    z = min(zs)
    while z < max(zs):
        x = min(xs)
        while x < max(xs):
            px, pz = x + random.uniform(-3, 3), z + random.uniform(-3, 3)
            if random.random() < .55 and pip(px, pz, poly):
                i, j = cell_of(px, pz)
                if 0 <= i < GW and 0 <= j < GH and grid[j * GW + i] in (0, 4):
                    trees += [r1(px), r1(pz), random.choice([0, 0, 2, 1]), random.randint(8, 14)]
            x += step
        z += step

for c, pts in road_geo:
    if c > 4:
        continue
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b)
        ux, uz = (b[0] - a[0]) / max(L, 1e-6), (b[1] - a[1]) / max(L, 1e-6)
        nx, nz = -uz, ux
        s = 6
        while s < L - 3:
            for side in (-1, 1):
                px = a[0] + ux * s + nx * side * (ROAD_W[c] / 2 + .6)
                pz = a[1] + uz * s + nz * side * (ROAD_W[c] / 2 + .6)
                trees += [r1(px), r1(pz), 1 if c <= 3 else 0, random.randint(9, 12)]
            s += 20

z = MINZ + 40
while z < MAXZ - 40:
    x = MINX + 40
    while x < MAXX - 40:
        px, pz = x + random.uniform(-5, 5), z + random.uniform(-5, 5)
        if random.random() < .3 and not in_zone(px, pz) and all(free_at(px + dx, pz + dz) for dx, dz in ((0, 0), (5, 0), (-5, 0), (0, 5), (0, -5))):
            trees += [r1(px), r1(pz), random.choice([0, 0, 0, 1, 2]), random.randint(8, 13)]
        x += 14
    z += 14

# 還原區：正射影像的樹冠（公園裡已經有程式化的樹，不重複種）
if NLSC:
    for la, lo, sz in NLSC["trees"]:
        px, pz = proj(la, lo)
        i, j = cell_of(px, pz)
        if 0 <= i < GW and 0 <= j < GH and grid[j * GW + i] == 0:
            trees += [r1(px), r1(pz), random.choice([0, 0, 0, 2, 2, 1]), sz]
    # 電子地圖上的綠地（OSM 沒畫到的小公園、草地），只畫地面，不擋房子
    for fl in NLSC["greens"]:
        poly = [proj(fl[i], fl[i + 1]) for i in range(0, len(fl), 2)]
        greens.append([GREEN_T.index("grass"), flat(poly), ""])

# ---------------- 公車路線 ----------------
nodes = list(graph.keys())


def nearest(x, z):
    best, bd = None, 1e18
    for k in nodes:
        p = graph[k]["p"]
        d = (p[0] - x) ** 2 + (p[1] - z) ** 2
        if d < bd:
            best, bd = k, d
    return best


def dijkstra(s, t):
    dist = {s: 0}
    prev = {}
    pq = [(0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == t:
            break
        if d > dist.get(u, 1e18):
            continue
        for v, w in graph[u]["e"]:
            nd = d + w
            if nd < dist.get(v, 1e18):
                dist[v] = nd
                prev[v] = u
                heapq.heappush(pq, (nd, v))
    path = [t]
    while path[-1] != s:
        path.append(prev[path[-1]])
    return path[::-1]


BUS = ["station", "cifeng", "victory", "academy", "northmarket", "library", "zhirenting",
       "pingtungpark", "citygate", "artmuseum", "nightmarket", "zongsheng", "sugar", "fuxing",
       "countypark", "tobacco", "theater", "ptu", "station"]
route, stops = [], []
prev_node = None
for sid in BUS:
    nk = nearest(*lm_pos[sid])
    if prev_node is not None:
        seg = dijkstra(prev_node, nk)
        for k in seg[1:]:
            route.append(graph[k]["p"])
    else:
        route.append(graph[nk]["p"])
    stops.append([sid, len(route) - 1])
    prev_node = nk

# 萬年溪地標點吸附到最近的河道
best, bd = None, 1e18
lx, lz = lm_pos["wannian"]
for wd, fl, name in water_lines:
    if "萬年溪" not in name:
        continue
    for i in range(0, len(fl), 2):
        d = (fl[i] - lx) ** 2 + (fl[i + 1] - lz) ** 2
        if d < bd:
            best, bd = (fl[i], fl[i + 1]), d
if best:
    lm_pos["wannian"] = list(best)

# 地標的 hideHouses：最後才把落在這些多邊形（以景點為原點）裡的透天厝拿掉，
# 不影響前面的格網與亂數，所以其他地方的房子不會跟著重排（例如孫立人將軍行館前臨中山路的廣場）
for lm in LMS:
    for poly in lm.get("hideHouses") or []:
        x0, z0 = lm_pos[lm["id"]]
        pts = [(x0 + px, z0 + pz) for px, pz in poly]
        keep = []
        for i in range(0, len(houses), 8):
            if not pip(houses[i], houses[i + 1], pts):
                keep += houses[i:i + 8]
        houses = keep

out = {
    "origin": {"lat0": LAT0, "lon0": LON0, "kx": KX, "kz": KZ},
    "bounds": [r1(MINX), r1(MINZ), r1(MAXX), r1(MAXZ)],
    "roadW": ROAD_W,
    "roads": roads, "rails": rails,
    "waterLines": water_lines, "waterPolys": water_polys,
    "greens": greens, "greenTypes": GREEN_T,
    "blds": blds, "bldTypes": BLD_T,
    "houses": houses, "trees": trees,
    "bus": flat(route), "busStops": stops,
    "lmPos": lm_pos,
}
with open(OUT, "w", encoding="utf8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print("roads", len(roads), "water", len(water_lines), len(water_polys), "greens", len(greens),
      "blds", len(blds), "houses", len(houses) // 8, "trees", len(trees) // 4,
      "bus pts", len(route), "size KB", os.path.getsize(OUT) // 1024)
