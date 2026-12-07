"""產生城市外圍的地形：大武山山脈、屏東平原、高屏溪與橋樑 → data/terrain.json

用法：python scripts/build_terrain.py
- 高度：raw/terrain/11_x_y.png（AWS Terrain Tiles，terrarium 格式）
- 河川、主要道路、鐵路、橋樑：raw/region.json（OpenStreetMap）
座標系統與 build_map.py 相同（公尺，x 向東、z 向南，原點在屏東市區）。
"""
import json, math, os, random
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAT0, LON0 = 22.6765, 120.494
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574
Z = 11
W_LON, E_LON, S_LAT, N_LAT = 120.38, 120.93, 22.42, 22.88
STEP = 200.0
random.seed(101)


def proj(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def unproj(x, z):
    return (LAT0 - z / KZ, LON0 + x / KX)


# ---------- 高度圖 ----------
tiles = {}
for f in os.listdir(os.path.join(ROOT, "raw", "terrain")):
    _, tx, ty = f[:-4].split("_")
    tiles[(int(tx), int(ty))] = Image.open(os.path.join(ROOT, "raw", "terrain", f)).convert("RGB").load()


def elev(lat, lon):
    n = 2 ** Z
    fx = (lon + 180) / 360 * n
    fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    tx, ty = int(fx), int(fy)
    px, py = (fx - tx) * 256, (fy - ty) * 256
    hs = []
    for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        X, Y = int(px) + dx, int(py) + dy
        ttx, tty = tx + X // 256, ty + Y // 256
        im = tiles.get((ttx, tty))
        if im is None:
            return 0
        r, g, b = im[X % 256, Y % 256]
        hs.append(r * 256 + g + b / 256 - 32768)
    ax, ay = px - int(px), py - int(py)
    return (hs[0] * (1 - ax) + hs[1] * ax) * (1 - ay) + (hs[2] * (1 - ax) + hs[3] * ax) * ay


with open(os.path.join(ROOT, "data", "map.json"), encoding="utf8") as f:
    CITY = json.load(f)["bounds"]
MINX, MINZ, MAXX, MAXZ = CITY
BASE = elev(LAT0, LON0)

X0, Z1 = proj(S_LAT, W_LON)
X1, Z0 = proj(N_LAT, E_LON)
NX = int((X1 - X0) / STEP) + 1
NZ = int((Z1 - Z0) / STEP) + 1


def smooth(a, b, v):
    t = max(0, min(1, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


ys = []
raw = []
for j in range(NZ):
    z = Z0 + j * STEP
    for i in range(NX):
        x = X0 + i * STEP
        lat, lon = unproj(x, z)
        h = elev(lat, lon)
        rel = h - BASE
        y = rel * .6 if rel < 0 else (rel if rel < 120 else 120 + (rel - 120) * 1.12)
        # 邊緣收斂（北、南、東），讓山不會被切成一面牆
        edge = min(x - X0 + 9e9, X1 - x, z - Z0, Z1 - z)
        y *= smooth(0, 5000, edge) if y > 0 else 1
        # 城市模型範圍壓平
        dx = max(MINX - x, 0, x - MAXX)
        dz = max(MINZ - z, 0, z - MAXZ)
        d = math.hypot(dx, dz)
        y = -0.6 + (y + 0.6) * smooth(0, 1600, d)
        raw.append(rel)
        ys.append(round(y, 1))


def height_at(x, z):
    fi = (x - X0) / STEP
    fj = (z - Z0) / STEP
    i = max(0, min(NX - 2, int(fi)))
    j = max(0, min(NZ - 2, int(fj)))
    ax, az = min(1, max(0, fi - i)), min(1, max(0, fj - j))
    a = ys[j * NX + i]; b = ys[j * NX + i + 1]; c = ys[(j + 1) * NX + i]; d = ys[(j + 1) * NX + i + 1]
    return (a * (1 - ax) + b * ax) * (1 - az) + (c * (1 - ax) + d * ax) * az


# ---------- OSM：河川、道路、鐵路、橋 ----------
with open(os.path.join(ROOT, "raw", "region.json"), encoding="utf8") as f:
    REG = json.load(f)["elements"]
RIVER_W = {"高屏溪": (1100, 420), "荖濃溪": (700, 160), "旗山溪": (420, 90), "隘寮溪": (650, 120),
           "隘寮北溪": (380, 70), "隘寮南溪": (380, 70), "東港溪": (140, 60), "林邊溪": (260, 70),
           "口社溪": (220, 50), "牛角灣溪": (120, 30), "武洛溪": (70, 25), "麟洛溪": (60, 22), "牛稠溪": (50, 20)}


def in_city(x, z, m=-30):
    return MINX - m < x < MAXX + m and MINZ - m < z < MAXZ + m


def flat(pts):
    o = []
    for x, z in pts:
        o += [round(x, 1), round(z, 1)]
    return o


rivers, roads, rails, bridges = [], [], [], []
river_pts = []
for e in REG:
    t = e.get("tags", {})
    g = e.get("geometry", [])
    if len(g) < 2:
        continue
    pts = [proj(p["lat"], p["lon"]) for p in g]
    name = t.get("name", "")
    if t.get("waterway") == "river":
        if name in RIVER_W:
            bw, cw = RIVER_W[name]
            rivers.append([bw, cw, flat(pts), name])
            river_pts.append((bw, pts))
        continue
    br = 1 if t.get("bridge") in ("yes", "viaduct") else 0
    if t.get("railway") in ("disused", "razed", "abandoned") and "下淡水溪鐵橋" in name:
        bridges.append(["old", flat(pts)])
        continue
    if t.get("railway") == "rail":
        if all(in_city(x, z) for x, z in pts):
            continue
        rails.append([br, flat(pts)])
        continue
    if t.get("highway") == "footway" and "下淡水溪鐵橋" in name:
        bridges.append(["old", flat(pts)])
        continue
    hw = t.get("highway")
    if hw in ("motorway", "trunk", "primary"):
        if all(in_city(x, z, 40) for x, z in pts):
            continue
        roads.append([{"motorway": 0, "trunk": 1, "primary": 2}[hw], br, flat(pts), name])


# ---------- 平原與山上的樹 ----------
def near_river(x, z):
    for bw, pts in river_pts:
        r = bw / 2 + 60
        for (x1, z1), (x2, z2) in zip(pts, pts[1:]):
            if min(x1, x2) - r < x < max(x1, x2) + r and min(z1, z2) - r < z < max(z1, z2) + r:
                dx, dz = x2 - x1, z2 - z1
                L2 = dx * dx + dz * dz or 1
                tt = max(0, min(1, ((x - x1) * dx + (z - z1) * dz) / L2))
                if (x1 + tt * dx - x) ** 2 + (z1 + tt * dz - z) ** 2 < r * r:
                    return True
    return False


trees = []
sx = 230
z = Z0 + 100
while z < Z1 - 100:
    x = X0 + 100
    while x < X1 - 100:
        px, pz = x + random.uniform(-90, 90), z + random.uniform(-90, 90)
        if not in_city(px, pz, 250):
            y = height_at(px, pz)
            if y < 70:
                p, ty, s = .42, random.choice([1, 1, 0, 2]), random.randint(9, 15)
            elif y < 1900:
                p, ty, s = .8, random.choice([0, 0, 2]), random.randint(24, 42)
            else:
                p, ty, s = .45, 0, random.randint(20, 30)
            if random.random() < p and not near_river(px, pz):
                trees += [round(px), round(pz), round(y, 1), ty, s]
        x += sx
    z += sx

out = {"x0": round(X0, 1), "z0": round(Z0, 1), "step": STEP, "nx": NX, "nz": NZ, "y": ys,
       "rivers": rivers, "roads": roads, "rails": rails, "bridges": bridges, "trees": trees,
       "view": {"cam": [round(v, 1) for v in proj(22.6570, 120.4130)], "camY": 260, "heading": 101.1,
                "dawu": [round(v, 1) for v in proj(22.6268, 120.7616)]}}
with open(os.path.join(ROOT, "data", "terrain.json"), "w", encoding="utf8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print("grid", NX, NZ, "base", round(BASE, 1), "max", round(max(raw), 0), "rivers", len(rivers), "roads", len(roads),
      "rails", len(rails), "bridges", len(bridges), "trees", len(trees) // 5,
      "KB", os.path.getsize(os.path.join(ROOT, "data", "terrain.json")) // 1024)
