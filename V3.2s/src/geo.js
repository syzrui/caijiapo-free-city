// B02 坐标适配器：把经纬度、场景、B 模式显示与来源登记统一到水平东 E、北 N、向上 H 的米制工作坐标。
// 现有工程的实际映射（core.js:16 geo、tools/extract.py xy、tools/world.py:146/182、relief.js:15-21/109/119）：
//   E = (lon - 107.635) * 92100，N = (lat - 34.30) * 110930（线性近似，不是严密投影）
//   场景 x = E，y = H，z = -N（北为 -z）；H = 0 对应 480 m 高程（dem.bin 存 (elev-480)*10，ground() 返回相对值）
//   yaw 即方位角（自北顺时针）：前进方向 EN = (sin yaw, cos yaw)，场景 = (sin yaw, -cos yaw)
//   B 模式显示 Xd = E，Zd = -N，Yd = H * factor（factor 1/2），仅预览放大，不写回 H/碰撞
// 来源坐标不明一律隔离；带 frame 的记录经 convert() 后写回 via 链，同帧再转直接复用，避免重复换算。
const CX = (() => {
  'use strict';
  const PI = Math.PI;
  const ORIGIN = Object.freeze({ lon: 107.635, lat: 34.3 });
  const METERS_PER_DEG = Object.freeze({ lon: 92100, lat: 110930 });
  const VERTICAL_DATUM = Object.freeze({ meters: 480, note: 'H=0 对应高程 480 m；绝对高程 = H + 480' });
  const EXTENT = Object.freeze({ west: -13600, north: -9600, east: 13600, south: 28800, cell: 20, cols: 1361, rows: 1921 });
  const RELIEF_DISPLAY = Object.freeze({ factor: 2, pinOffset: 36, note: 'B 模式仅预览放大：Yd = H * factor，Xd = E，Zd = -N' });
  const FRAMES = Object.freeze({
    WGS84: Object.freeze({
      id: 'WGS84',
      kind: 'geographic',
      crs: 'EPSG:4326',
      axes: ['lon', 'lat'],
      unit: 'degree',
      vertical: 'ellipsoid (2D 点无高程；OSM 节点仅有经纬度)',
      accuracy: 'OSM 众源描图，水平典型 ±5–10 m（推定，无野外实测）',
    }),
    GCJ02: Object.freeze({
      id: 'GCJ02',
      kind: 'geographic',
      crs: 'GCJ-02',
      axes: ['lon', 'lat'],
      unit: 'degree',
      vertical: 'none',
      accuracy: '高德/腾讯 POI 加密坐标，与 WGS84 相差数百米；未逆变换前隔离',
    }),
    EN: Object.freeze({
      id: 'EN',
      kind: 'metric',
      axes: ['E', 'N'],
      unit: 'm',
      origin: [ORIGIN.lon, ORIGIN.lat],
      note: '本工程工作坐标：E=(lon-107.635)*92100，N=(lat-34.30)*110930',
    }),
    ENH: Object.freeze({
      id: 'ENH',
      kind: 'metric',
      axes: ['E', 'N', 'H'],
      unit: 'm',
      verticalDatum: '项目高程零面 480 m',
      note: 'H 为相对 480 m 基准的向上高度（等于场景 y）',
    }),
    SCENE: Object.freeze({
      id: 'SCENE',
      kind: 'scene',
      axes: ['x', 'y', 'z'],
      unit: 'm',
      mapping: 'x=E, y=H, z=-N',
      verticalDatum: '项目高程零面 480 m（y=0 不是海平面）',
    }),
    DEM_REL480: Object.freeze({
      id: 'DEM_REL480',
      kind: 'raster',
      axes: ['row(z)', 'col(x)'],
      unit: 'int16 × 0.1 m',
      verticalDatum: '480 m',
      note: 'value=(绝对高程-480)*10；20 m 格网，原点 (west,north)=(-13600,-9600)',
    }),
    RELIEF_DISPLAY: Object.freeze({
      id: 'RELIEF_DISPLAY',
      kind: 'display',
      axes: ['Xd', 'Yd', 'Zd'],
      unit: 'm（Yd 为放大后预览值）',
      mapping: 'Xd=E, Yd=H*factor, Zd=-N',
      note: '仅 B 模式渲染；factor 1/2 只影响预览，不回写场景坐标与碰撞高程',
    }),
  });
  // 来源级登记：S01–S24 与 curated/sources.json 对齐；TEXT = 纯文字资料，无坐标可换算。
  const SOURCES = Object.freeze({
    S01: 'TEXT', S02: 'TEXT', S03: 'TEXT', S04: 'TEXT', S05: 'TEXT',
    S06: 'GCJ02', S07: 'GCJ02', S08: 'TEXT', S09: 'TEXT', S10: 'GCJ02', S11: 'GCJ02',
    S12: 'TEXT', S13: 'TEXT', S14: 'TEXT', S15: 'TEXT', S16: 'TEXT', S17: 'TEXT',
    S18: 'TEXT', S19: 'TEXT', S20: 'TEXT', S21: 'TEXT', S22: 'TEXT',
    S23: 'WGS84', S24: 'SCENE',
  });

  // ---- 正向/反向换算（与旧实现数值逐位一致） ----
  const lonLatToEN = (lon, lat) => ({
    E: (lon - ORIGIN.lon) * METERS_PER_DEG.lon,
    N: (lat - ORIGIN.lat) * METERS_PER_DEG.lat,
  });
  const enToLonLat = (E, N) => [ORIGIN.lon + E / METERS_PER_DEG.lon, ORIGIN.lat + N / METERS_PER_DEG.lat];
  const enToScene = (E, N, H) => ({ x: E, y: H, z: -N });
  const sceneToEN = (x, y, z) => ({ E: x, N: -z, H: y });
  const enToEnh = (E, N, H = 0) => ({ E, N, H });
  const absoluteElevation = (H) => H + VERTICAL_DATUM.meters;
  const heightFromElevation = (elevation) => elevation - VERTICAL_DATUM.meters;
  const forwardEN = (yaw) => ({ E: Math.sin(yaw), N: Math.cos(yaw) });
  const yawFromEN = (dE, dN) => Math.atan2(dE, dN);
  const forwardScene = (yaw) => ({ x: Math.sin(yaw), y: 0, z: -Math.cos(yaw) });
  const reliefHeight = (H, factor = RELIEF_DISPLAY.factor) => H * factor;
  const reliefPoint = (E, N, H, factor = RELIEF_DISPLAY.factor) => ({ Xd: E, Yd: H * factor, Zd: -N });

  // ---- GCJ-02 → WGS84（只服务隔离区来源；标准 Krasovsky 偏移公式，迭代反解） ----
  const GCJ = { a: 6378245, ee: 0.00669342162296594323 };
  const _tLat = (x, y) => {
    let r = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    r += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
    r += ((20 * Math.sin(y * PI) + 40 * Math.sin((y / 3) * PI)) * 2) / 3;
    r += ((160 * Math.sin((y / 12) * PI) + 320 * Math.sin((y * PI) / 30)) * 2) / 3;
    return r;
  };
  const _tLon = (x, y) => {
    let r = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    r += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
    r += ((20 * Math.sin(x * PI) + 40 * Math.sin((x / 3) * PI)) * 2) / 3;
    r += ((150 * Math.sin((x / 12) * PI) + 300 * Math.sin((x / 30) * PI)) * 2) / 3;
    return r;
  };
  const wgs84ToGcj02 = (lon, lat) => {
    const dLat = _tLat(lon - 105, lat - 35),
      dLon = _tLon(lon - 105, lat - 35),
      radLat = (lat / 180) * PI,
      magic = 1 - GCJ.ee * Math.sin(radLat) * Math.sin(radLat),
      sqrtMagic = Math.sqrt(magic);
    return [
      lon + (dLon * 180) / (((GCJ.a / sqrtMagic) * Math.cos(radLat)) * PI),
      lat + (dLat * 180) / ((GCJ.a * (1 - GCJ.ee)) / (magic * sqrtMagic) * PI),
    ];
  };
  const gcj02ToWgs84 = (lon, lat) => {
    let w = [lon, lat];
    for (let i = 0; i < 10; i++) {
      const g = wgs84ToGcj02(w[0], w[1]);
      w = [w[0] - (g[0] - lon), w[1] - (g[1] - lat)];
    }
    return w;
  };

  // ---- 带参考系标签的坐标记录：转换路径与「已变换」状态 ----
  const HOPS = {
    'WGS84→EN': (v) => lonLatToEN(v.lon, v.lat),
    'EN→ENH': (v, opt) => enToEnh(v.E, v.N, opt && opt.H != null ? opt.H : 0),
    'ENH→SCENE': (v) => enToScene(v.E, v.N, v.H),
    'SCENE→ENH': (v) => sceneToEN(v.x, v.y, v.z),
    'ENH→EN': (v) => ({ E: v.E, N: v.N }),
    'EN→WGS84': (v) => {
      const [lon, lat] = enToLonLat(v.E, v.N);
      return { lon, lat };
    },
    'GCJ02→WGS84': (v) => {
      const [lon, lat] = gcj02ToWgs84(v.lon, v.lat);
      return { lon, lat };
    },
    'WGS84→GCJ02': (v) => {
      const [lon, lat] = wgs84ToGcj02(v.lon, v.lat);
      return { lon, lat };
    },
  };
  const pathCache = new Map();
  function findPath(from, to) {
    const key = from + '>' + to;
    if (pathCache.has(key)) return pathCache.get(key);
    const prev = { [from]: null },
      queue = [from];
    while (queue.length) {
      const cur = queue.shift();
      if (cur === to) break;
      for (const hop of Object.keys(HOPS)) {
        const [a, b] = hop.split('→');
        if (a === cur && !(b in prev)) {
          prev[b] = hop;
          queue.push(b);
        }
      }
    }
    let path = null;
    if (to in prev) {
      path = [];
      for (let cur = to; prev[cur]; ) {
        const hop = prev[cur];
        path.unshift(hop);
        cur = hop.split('→')[0];
      }
    }
    pathCache.set(key, path);
    return path;
  }
  function tag(frame, value) {
    if (!FRAMES[frame]) throw new Error('CX: 未知参考系 ' + frame);
    return { frame, value: { ...value }, via: [] };
  }
  function convert(rec, target, opt) {
    if (!rec || typeof rec !== 'object' || !rec.frame || !FRAMES[rec.frame])
      throw new Error('CX: 坐标记录缺少有效参考系，已隔离');
    if (!FRAMES[target]) throw new Error('CX: 未知目标参考系 ' + target);
    const via = Array.isArray(rec.via) ? rec.via.slice() : [];
    if (rec.frame === target) return { frame: rec.frame, value: { ...rec.value }, via, reused: true };
    if (rec.frame === 'GCJ02' && !(opt && opt.gcjInverse))
      throw new Error('CX: GCJ-02 来源在隔离区，须显式传入 {gcjInverse:true} 后才可换算');
    const path = findPath(rec.frame, target);
    if (!path) throw new Error('CX: 没有从 ' + rec.frame + ' 到 ' + target + ' 的换算路径');
    let value = { ...rec.value },
      frame = rec.frame;
    for (const hop of path) {
      value = HOPS[hop](value, opt);
      frame = hop.split('→')[1];
      via.push(hop);
    }
    return { frame, value, via, reused: false };
  }
  const sourceFrame = (sourceId) => SOURCES[sourceId] || 'UNKNOWN';

  return Object.freeze({
    ORIGIN,
    METERS_PER_DEG,
    VERTICAL_DATUM,
    EXTENT,
    RELIEF_DISPLAY,
    FRAMES,
    SOURCES,
    sourceFrame,
    lonLatToEN,
    enToLonLat,
    enToScene,
    sceneToEN,
    enToEnh,
    absoluteElevation,
    heightFromElevation,
    forwardEN,
    forwardScene,
    yawFromEN,
    reliefHeight,
    reliefPoint,
    wgs84ToGcj02,
    gcj02ToWgs84,
    tag,
    convert,
  });
})();
if (typeof module !== 'undefined' && module.exports) module.exports = CX;
