"""把國立屏東大學（民生校區）的 OSM 圖資轉成 js/models.js 裡的 PTU 資料。

用法：python scripts/build_ptu.py
- 原點為 landmarks.json 裡 ptu 的經緯度（x 向東、z 向南，單位公尺，與 build_map.py 同一套換算）
- PTU：校舍輪廓（PTU_IDS 內的 OSM 建築），含類型與估計樓層
- 校內道路、迎曦湖、球場地坪由城市底圖（data/map.json）畫，這裡不重複
- 結果寫回 js/models.js 的 `// PTU-DATA-BEGIN` ~ `// PTU-DATA-END` 之間
"""
import json, math, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAT0 = 22.6765
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574
# id: (類型, 樓層)  樓層依空拍照片估計（OSM 沒標）
PTU_IDS = {
    142781434: ('main', 12),   # 五育樓（主體 11 層＋兩端方塔 12 層，見空拍照）
    1002514135: ('teach', 5),  # 人文館
    1002514134: ('teach', 6),  # 教學科技館
    1002514136: ('gym', 2),    # 體育館
    439666326: ('hall', 2),    # 民生校區禮堂
    439666327: ('dorm', 6),    # 學生宿舍與餐廳
    1267856876: ('house', 2),  # 小東樓
    1276299450: ('guard', 1),  # 民生校區警衛室
}

lms = json.load(open(os.path.join(ROOT, 'data', 'landmarks.json'), encoding='utf8'))
lm = next(l for l in lms if l['id'] == 'ptu')
els = {}
for f in ('b1', 'b2'):
    for e in json.load(open(os.path.join(ROOT, 'raw', f + '.json'), encoding='utf8'))['elements']:
        if e.get('geometry'):
            els.setdefault(e['id'], e)


def xz(e):
    pts = [((g['lon'] - lm['lon']) * KX, -(g['lat'] - lm['lat']) * KZ) for g in e['geometry']]
    if math.dist(pts[0], pts[-1]) < .3:
        pts = pts[:-1]
    return [[round(x, 1), round(z, 1)] for x, z in pts]


buildings = []
for i, (k, lv) in PTU_IDS.items():
    e = els[i]
    buildings.append({'n': e.get('tags', {}).get('name', ''), 'k': k, 'lv': lv, 'p': xz(e)})
assert len(buildings) == len(PTU_IDS), 'missing buildings'

j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
blk = ('// PTU-DATA-BEGIN\n'
       'const PTU = ' + j(buildings) + ';\n'
       '// PTU-DATA-END')
path = os.path.join(ROOT, 'js', 'models.js')
s = open(path, encoding='utf8').read()
s = re.sub(r'// PTU-DATA-BEGIN.*?// PTU-DATA-END', lambda m: blk, s, flags=re.S)
open(path, 'w', encoding='utf8').write(s)
print(len(buildings), 'buildings')
