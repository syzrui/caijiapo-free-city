'use strict';
const $ = (s) => document.getElementById(s),
  PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, atan2, abs, hypot, min, max, floor, round, sqrt } = Math;
const clamp = (v, a, b) => max(a, min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  wrap = (a) => atan2(sin(a), cos(a)),
  smooth = (t) => t * t * (3 - 2 * t);
const v3 = (x, y, z) => new T.Vector3(x, y, z),
  col = (c) => new T.Color(c),
  rad = (a) => (a * PI) / 180;
let seed = 867;
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
  pick = (a) => a[floor(random() * a.length)];
// 场景 (x,z) → 经纬度：经 B02 适配器 CX（E=x, N=-z），数值与原式相同。
const geo = (x, z) => CX.enToLonLat(x, -z);
async function inflate(s) {
  const bytes = Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
const [raw, vector, sat] = await Promise.all([
  inflate(terrainData),
  inflate(townData),
  new T.TextureLoader().loadAsync(satelliteURL),
]);
sat.colorSpace = T.SRGBColorSpace;
const world = JSON.parse(new TextDecoder().decode(vector)),
  heightmap = new Int16Array(raw);
const west = -13600,
  north = -9600,
  east = 13600,
  south = 28800;
function ground(x, z) {
  let u = clamp((x - west) * 0.05, 0, 1359.9999),
    v = clamp((z - north) * 0.05, 0, 1919.9999);
  const i = floor(u) + 1361 * floor(v);
  u %= 1;
  v %= 1;
  const a = heightmap[i],
    b = heightmap[i + 1],
    c = heightmap[i + 1361],
    d = heightmap[i + 1362];
  return (u + v < 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d)) * 0.1;
}
const renderer = new T.WebGLRenderer({
  canvas: $('game'),
  antialias: true,
  powerPreference: 'high-performance',
  logarithmicDepthBuffer: true,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(61, 1, 0.11, 32000);
const hemi = new T.HemisphereLight(0xe3efff, 0xc5ada3, 1.64),
  sun = new T.DirectionalLight(0xffecd0, 2.36);
scene.add(hemi, sun, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, near: 5, far: 470 });
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.032;
sun.shadow.bias = -0.00012;
scene.fog = new T.FogExp2(0xb9d7e5, 0.00039);
const surface = (c, opt = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.74, ...opt });
const plain = (c, opt = {}) => new T.MeshBasicMaterial({ color: c, ...opt });
function mesh(g, m, parent = scene, x = 0, y = 0, z = 0, sh = true) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = sh;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function group(parent = scene, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 18, 12),
  unitPlane = new T.PlaneGeometry();
const mats = new Map();
function mat(c) {
  if (c.isMaterial) return c;
  if (!mats.has(c)) mats.set(c, surface(c));
  return mats.get(c);
}
function box(parent, c, x, y, z, w, h, d, rot = 0) {
  const a = mesh(cube, mat(c), parent, x, y, z);
  a.scale.set(w, h, d);
  a.rotation.y = rot;
  return a;
}
function ball(parent, c, x, y, z, w, h = w, d = w) {
  let a = mesh(sphere, mat(c), parent, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
function cyl(parent, c, x, y, z, rt, rb, h, n = 12) {
  return mesh(new T.CylinderGeometry(rt, rb, h, n), mat(c), parent, x, y, z);
}
function rod(parent, c, a, b, r) {
  const A = v3(...a),
    B = v3(...b),
    v = B.clone().sub(A),
    o = cyl(parent, c, ...A.lerp(B, 0.5).toArray(), r, r, v.length(), 7);
  o.quaternion.setFromUnitVectors(v3(0, 1, 0), v.normalize());
  return o;
}
function paint(w, h, draw, wrapTex = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  if (wrapTex) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
function label(parent, text, x, y, z, w, h, bg = '#13665b', fg = '#fff', angle = 0) {
  const tx = paint(
    768,
    160,
    (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.strokeStyle = fg;
      c.lineWidth = 5;
      c.strokeRect(7, 7, W - 14, H - 14);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = fg;
      c.font = 'bold 94px "Microsoft YaHei",sans-serif';
      c.fillText(text, W / 2, H * 0.52, W - 54);
    },
    false,
  );
  const s = mesh(unitPlane, plain(0xffffff, { map: tx, side: T.DoubleSide }), parent, x, y, z, false);
  s.rotation.y = angle;
  s.scale.set(w, h, 1);
  return s;
}
// Indexed batches keep the cost of city geometry proportional to visible districts.
class Batch {
  constructor() {
    this.p = [];
    this.c = [];
    this.u = [];
    this.i = [];
  }
  quad(a, b, c, d, color, w = 1, h = 1, u = 0, v = 0) {
    const j = this.p.length / 3,
      C = color.isColor ? color : col(color);
    this.p.push(...a, ...b, ...c, ...d);
    this.i.push(j, j + 1, j + 2, j, j + 2, j + 3);
    for (let k = 0; k < 4; k++) this.c.push(C.r, C.g, C.b);
    this.u.push(u, v, u + w, v, u + w, v + h, u, v + h);
  }
  block(x, y, z, w, h, d, a, color, roof = color) {
    const dx = cos(a) * w * 0.5,
      dz = sin(a) * w * 0.5,
      ex = -sin(a) * d * 0.5,
      ez = cos(a) * d * 0.5;
    const base = [
      [x + dx - ex, y, z + dz - ez],
      [x - dx - ex, y, z - dz - ez],
      [x - dx + ex, y, z - dz + ez],
      [x + dx + ex, y, z + dz + ez],
    ];
    const top = base.map(([X, Y, Z]) => [X, Y + h, Z]);
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4;
      this.quad(base[i], base[j], top[j], top[i], color);
    }
    this.quad(...top, roof);
  }
  finish(material, parent = scene, sh = true) {
    if (!this.i.length) return;
    const g = new T.BufferGeometry();
    for (let [name, arr, n] of [
      ['position', this.p, 3],
      ['color', this.c, 3],
      ['uv', this.u, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(arr, n));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return mesh(g, material, parent, 0, 0, 0, sh);
  }
}
const basicBatch = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
class Grid {
  constructor(size = 100) {
    this.s = size;
    this.cells = new Map();
  }
  insert(obj, x, z, r) {
    for (let i = floor((x - r) / this.s); i <= floor((x + r) / this.s); i++)
      for (let j = floor((z - r) / this.s); j <= floor((z + r) / this.s); j++) {
        const key = i * 10000 + j;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key).push(obj);
      }
  }
  at(x, z) {
    return this.cells.get(floor(x / this.s) * 10000 + floor(z / this.s)) || [];
  }
}
const roadGrid = new Grid(64),
  waterGrid = new Grid(160),
  buildGrid = new Grid(80);
function project(s, x, z) {
  const t = clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / s.len, 0, 1);
  return { t, d: hypot(x - s.x - s.dx * s.len * t, z - s.z - s.dz * s.len * t), y: mix(s.y, s.endY, t), s };
}
function segment(a, b) {
  const [x, z, y] = a,
    dx = b[0] - x,
    dz = b[1] - z,
    len = hypot(dx, dz) || 0.0001;
  return { x, z, y, endY: b[2], dx: dx / len, dz: dz / len, len, yaw: atan2(dx, -dz) };
}
function chain(p) {
  let len = 0,
    arr = [];
  for (let i = 1; i < p.length; i++) {
    const s = segment(p[i - 1], p[i]);
    s.start = len;
    len += s.len;
    arr.push(s);
  }
  return {
    arr,
    len,
    at(n) {
      n = clamp(n, 0, len);
      let l = 0,
        r = arr.length - 1;
      while (l < r) {
        let m = (l + r + 1) >> 1;
        if (arr[m].start <= n) l = m;
        else r = m - 1;
      }
      const s = arr[l],
        d = n - s.start;
      return { x: s.x + s.dx * d, z: s.z + s.dz * d, y: mix(s.y, s.endY, d / s.len), yaw: s.yaw };
    },
  };
}
const tracks = world.rails.map(chain);
function inPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    let [a, b] = poly[i],
      [c, d] = poly[j];
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}
function water(x, z, pad = 0) {
  if (z > 14440 && z < 20200 && x > 0 && x < 1920 && inPoly(x, z, world.lake))
    return { y: 295.5, name: '斜峪关水库', id: 2 };
  let best = null;
  for (let s of waterGrid.at(x, z)) {
    const q = project(s, x, z);
    if (q.d < s.width * 0.5 - pad && (!best || q.d < best.d))
      best = { ...q, name: ['渭河', '石头河', '麦李河'][s.id], id: s.id };
  }
  return best;
}
function blocked(x, z, r, y = -1e4) {
  for (let b of buildGrid.at(x, z)) {
    const dx = x - b.x,
      dz = z - b.z;
    if (abs(dx * b.c + dz * b.s) < b.w / 2 + r && abs(dz * b.c - dx * b.s) < b.d / 2 + r && y < b.y + b.h) return b;
  }
}
const floorY = (x, z) => ground(x, z) + 0.12;
function roadAt(x, z, y = NaN) {
  let best = null;
  for (let s of roadGrid.at(x, z)) {
    let q = project(s, x, z);
    if (q.d > s.width / 2 + 0.55 || (isFinite(y) && abs(q.y - y) > 3.2)) continue;
    if (!best || q.d < best.d) best = q;
  }
  return best;
}
function nearest(x, z, segments, maxDist = 1e5) {
  let result = null;
  for (let s of segments) {
    const p = project(s, x, z);
    if (p.d < maxDist) {
      maxDist = p.d;
      result = p;
    }
  }
  return result;
}
function directionAt(seg, t) {
  return {
    x: seg.x + seg.dx * seg.len * t,
    z: seg.z + seg.dz * seg.len * t,
    y: mix(seg.y, seg.endY, t),
    yaw: seg.yaw,
  };
}
