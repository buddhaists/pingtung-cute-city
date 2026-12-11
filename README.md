# 🌴 屏東市 3D 可愛地圖

等角視的屏東市立體地圖，27 個景點、集章、隱藏動物、觀光巴士、高屏大橋車流與跨高屏溪的台鐵自強號、晨晝夕夜與煙火。

## 檔案結構

| 檔案 | 用途 |
|---|---|
| `index.html` | 介面與樣式（Three.js 從 jsDelivr CDN 載入，不需要打包） |
| `js/app.js` | 主程式：場景、城市、鏡頭、介面、集章、巴士、天氣、音樂 |
| `js/models.js` | 27 個景點的 Q 版 3D 模型、隱藏動物、車子與巴士 |
| `data/landmarks.json` | 景點資料（名稱、中英文介紹、分類、經緯度、模型） |
| `data/map.json` | 由 `scripts/build_map.py` 產生的城市資料 |
| `data/terrain.json` | 由 `scripts/build_terrain.py` 產生的外圍地形（大武山山脈、屏東平原、高屏溪、橋樑） |
| `raw/*.json` | 從 OpenStreetMap（Overpass API）下載的原始資料 |
| `raw/nlsc.json` | 由 `scripts/build_nlsc.py` 產生：依內政部國土測繪中心電子地圖與正射影像還原的景點周邊建物、綠地、樹木 |
| `raw/terrain/*.png` | AWS Terrain Tiles 高度圖（zoom 11） |
| `scripts/build_nlsc.py` | 下載國土測繪中心 WMTS 圖磚（快取在 `raw/nlsc_tiles/`，不進版控），分析出景點周邊的建物與樹冠 |
| `scripts/build_victory.py` | 勝利星村園區（勝利區、遺構公園、成功區）：依電子地圖與正射影像產生每棟眷舍與老樹的位置，輸出 `data/victory.json` |
| `scripts/build_map.py` | 把原始資料轉成 `map.json`，並補上透天厝、樹與巴士路線 |
| `scripts/build_terrain.py` | 把高度圖與區域資料轉成 `terrain.json`（城市範圍壓平、山區略為誇張 1.12 倍） |

## 開場視角

開場是「🏔️ 高屏溪眺望」：鏡頭在高屏大橋與鐵路橋之間的大樹側上空約 260 公尺，
朝方位 101° 看向屏東市與大武山山脈（與 Google Earth 參考畫面相同）。
鏡頭位置在 `scripts/build_terrain.py` 最後的 `view` 設定。

高屏大橋兩幅橋面各有兩線道車流（小客車、貨車、客運），鐵路橋上有一列 12 節的 EMU3000 新自強號從高雄端跨過高屏溪，沿市區鐵路高架開進屏東車站停靠 30 秒，再往潮州方向開出；點車子或列車可以跟著走。路線由 `terrain.json` 的道路、鐵路折線首尾相接串成，長橋兩端有引道坡接回地面；市區鐵路畫成與車站月台同高的高架橋（`js/app.js` 的 `groupDecks`、`cityRailDeck`、`chainLines`）。改完地圖資料後，要先跑 `build_map.py`，再跑 `build_terrain.py`。

## 本機預覽

`fetch()` 不能讀 `file://`，要用本機伺服器開：

```powershell
python -m http.server 5173
```

再打開 http://localhost:5173

## 修改景點

1. 編輯 `data/landmarks.json`（`lat`/`lon` 用 Google 地圖或 OSM 核對）。
2. 新景點的造型寫在 `js/models.js` 的 `BUILDERS`，或沿用現有的 `temple`、`hall`、`park`…
3. 重新產生地圖資料（會依景點位置清出空地、重算巴士路線）：

```powershell
python scripts/build_map.py
```

## 景點周邊還原（國土測繪中心開放資料）

每個景點周圍半徑 250 公尺是「還原區」（景點可在 `landmarks.json` 用 `"zone": 公尺` 改半徑）：

- **建物**：臺灣通用電子地圖（EMAP）上的建物色塊，依方向切成一間間透天厝；電子地圖上沒有建物的地方（空地、停車場、廣場）就不放房子。
- **樹木**：正射影像（PHOTO2）的樹冠位置。
- **綠地**：電子地圖上的公園、草地。
- 還原區以外，仍沿 OSM 道路程式化補房子與樹。

更新流程（需要 `pip install numpy pillow opencv-python-headless`）：

```powershell
python scripts/build_nlsc.py
python scripts/build_map.py
python scripts/build_terrain.py
```

資料依政府資料開放授權條款第 1 版使用，出處標示為「內政部國土測繪中心」（畫面下方的 credit 已加上）。

## 勝利星村園區

勝利星村不是單一建築，而是跨好幾個街廓的園區。`landmarks.json` 裡勝利星村的 `areas` 是各分區的範圍（以景點座標為原點的公尺座標，x 向東、z 向南）：

| 分區 | 內容 |
|---|---|
| 勝利區（中山路兩側，勝利路～康定街） | 日式眷舍群、將軍之屋暨服務中心（藍瓦白牆紅門、榕樹、防空洞、白玉蘭）、插畫標出的名木（鳳凰木、黃花風鈴木、荔枝、蓮霧、芒果、雞蛋花、南洋杉、相思樹、桃花心木） |
| 遺構公園（勝利路北側） | 只剩牆身的眷舍遺構、裝置藝術《向左走向右走》《造飛機》、停車場 |
| 成功區（成功路與中山路口） | 首批日軍官舍群與方格圍牆、第八聯隊隊長官舍、孫立人將軍行館與樟樹 |

`build_map.py` 會把 `areas` 整塊清空（不補房子與樹），園區內容由 `js/models.js` 的 `victory()` 依 `data/victory.json` 蓋出來。
修改範圍後依序執行：

```powershell
python scripts/build_victory.py
python scripts/build_map.py
```

## 發布到 GitHub Pages

把整個資料夾（`raw/` 可以不放）推到 GitHub repository，在 Settings → Pages 選 main 分支即可。

## 資料來源

- 地圖資料 © OpenStreetMap 貢獻者（ODbL），頁面右下已標示。
- 即時天氣：Open-Meteo（連得到網路時才會顯示）。
- 透天厝與樹木是沿真實道路程式化產生的，不是真實建築位置。
