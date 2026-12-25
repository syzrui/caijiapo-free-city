# 蔡家坡 · 自由城 / CAIJIAPO FREE CITY

把整座蔡家坡装进一个网页：基于真实地理数据构建的开放世界驾驶、铁路、航空小游戏。单文件离线可玩，也可直接在线进入。

**在线游玩**：https://syzrui.github.io/caijiapo-free-city/

## 版本目录

仓库按版本分目录存放，每个版本都是独立的静态站点，新增版本不影响旧版。

| 版本 | 入口 | 说明 |
| --- | --- | --- |
| **V3.2s（当前）** | [V3.2s/index.html](V3.2s/index.html) | V3.1 基础之上的部分更新：补充和修正了部分地点、建筑与细节。详见 [V3.2s/README.md](V3.2s/README.md)、[V3.2s/REFERENCES.md](V3.2s/REFERENCES.md) |
| V3.1 | [V3.1/index.html](V3.1/index.html) | V3 基础之上的部分更新：补充和修正了部分地点、建筑与细节，加入电脑端鼠标直接环顾（Alt 暂停跟随）；可搜索地点 299 个、细化店面 77 间、3,652 条折线。详见 [V3.1/README.md](V3.1/README.md)、[V3.1/REFERENCES.md](V3.1/REFERENCES.md) |
| V3 | [V3/index.html](V3/index.html) | 实景建模更新：蔡一小、蔡二小、高级中学，新纪元酒店傍晚窗灯、岐山紫园酒店，龚刘村 / 桃园村 / 肖家村；286 个可搜索地点、69 间细化店面、路网查询与逐段车道数据（[world/roads.csv](V3/world/roads.csv)） |
| V2 | [V2/index.html](V2/index.html) | 城区更新：272 个可搜索地点、66 间细化店面、第一人称街区与地标系统、岐蔡大桥。详见 [V2/README.md](V2/README.md)、[V2/REFERENCES.md](V2/REFERENCES.md) |
| V1 | [V1/index.html](V1/index.html) | 首个版本：陆 / 水 / 空出行、两站乘车、G30 高速、卫星立体地形。详见 [V1/README.md](V1/README.md) |

规划中：`V4/` 发布后会在根目录 [index.html](index.html) 中增加入口卡片。

## 部署方式

- 托管：GitHub Pages，源为 `main` 分支根目录。
- 根目录 `index.html` 是版本选择页；各版本入口为 `Vn/index.html`。
- 新增版本：将新版本完整内容放入 `Vn/`，更新根目录 `index.html` 与 README 的版本表，提交推送即可。

## 数据与署名

- OpenStreetMap contributors（ODbL）
- Copernicus GLO-30 DEM
- Sentinel-2 真彩影像（2026-12-03）
- 东亚建筑数据、CMAB 等（见各版本 CREDITS）

各版本详细出处见对应目录的 `CREDITS.md`。
