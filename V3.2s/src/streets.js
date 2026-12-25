const allRoads = [],
  routes = new Map();
const asphalt = paint(512, 512, (c, w, h) => {
  const d = c.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const r = 82 + random() * 29 + sin((x / 512) * PI * 8) * 3;
      d.data.set([r * 0.93, r * 0.98, r * 1.045, 255], (y * w + x) * 4);
    }
  c.putImageData(d, 0, 0);
});
const asphaltMat = new T.MeshLambertMaterial({ map: asphalt, vertexColors: true, side: T.DoubleSide });
// Pale aggregate, expansion joints and fine grooves on minor concrete roads.
const concreteMat = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  map: paint(384, 384, (c, w, h) => {
    const data = c.createImageData(w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const t = 152 + random() * 29 + (i % 4 === 0 ? 5 : 0) - (i % 192 < 2 ? 45 : 0) - 6 * cos(j / 19);
        data.data.set([t, t * 0.98, t * 0.92, 255], 4 * (i + j * w));
      }
    c.putImageData(data, 0, 0);
    for (let i = 0; i < 860; i++) {
      c.fillStyle = i % 2 ? '#5f50361c' : '#fff1';
      c.fillRect(random() * w, random() * h, 1 + random() * 3, random() * 2);
    }
  }),
});
const leaves = paint(
  384,
  448,
  (c, w, h) => {
    c.fillStyle = '#5d5046';
    c.beginPath();
    c.moveTo(185, h);
    c.lineTo(194, 113);
    c.lineTo(201, h);
    c.fill();
    for (let j = 0; j < 26; j++) {
      let x = 66 + random() * 252,
        y = 100 + random() * 170;
      c.strokeStyle = '#524a39';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(193, 338);
      c.lineTo(x, y);
      c.stroke();
    }
    for (let j = 0; j < 185; j++) {
      let angle = random() * TAU,
        r = sqrt(random()) * (0.925 + 0.123 * sin(angle * 5)),
        x = 192 + 122 * cos(angle) * r,
        y = 172 + 104 * sin(angle) * r;
      const l = (1 - y / 370) * 31 + (x / 384) * 15 + random() * 16;
      for (let k = 0; k < 160; k++) {
        const a = random() * TAU,
          rr = sqrt(random()) * 47;
        c.fillStyle = 'hsl(' + (80 + random() * 25) + ',36%,' + (l + random() * 14 - rr * 0.21) + '%)';
        c.beginPath();
        c.ellipse(x + rr * cos(a), y + rr * sin(a), 3 + random() * 6, 2 + random() * 5, a, 0, TAU);
        c.fill();
      }
    }
  },
  false,
);
const treeMat = new T.MeshLambertMaterial({ map: leaves, vertexColors: true, side: T.DoubleSide, alphaTest: 0.55 });
const decoMat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
const roadById = new Map(),
  roadPieces = [];
function roadHeight(x, z, k, id) {
  let h = ground(x, z) + 0.145;
  if (k === 0) h += 7;
  if (k === 1) {
    let a = 1;
    if (
      id === 499359342 ||
      id === 916796663 ||
      id === 916796668 ||
      id === 916796669 ||
      id === 916796670 ||
      id === 499359343 ||
      id === 499359344 ||
      id === 499359345 ||
      id === 499359346 ||
      id === 499359347
    )
      a = 0;
    if (id === 499359349 || id === 499359351) a = clamp((z + 885) / 120, 0, 1);
    if (id === 499359348 || id === 499359350) a = clamp((-z - 636) / 80, 0, 1);
    if (x < -1600 && z < -776) a = 0;
    h += 7 * a;
  }
  return h;
}
for (const [kind, name, one, bridge, width, path, id] of world.roads) {
  let p = [],
    dist = 0;
  const len = path.reduce((a, b, i) => a + (i ? hypot(b[0] - path[i - 1][0], b[1] - path[i - 1][1]) : 0), 0);
  const [x0, z0] = path[0],
    [x1, z1] = path.at(-1);
  const overRiver = bridge && len > 185 && kind > 1;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [c, d] = path[i],
      l = hypot(c - a, d - b),
      n = max(1, Math.ceil(l / 13));
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      let x = mix(a, c, j / n),
        z = mix(b, d, j / n),
        h = roadHeight(x, z, kind, id),
        u = (dist + (l * j) / n) / len;
      if (qiBridge(id)) {
        let k = clamp((z + 467) / 707, 0, 1);
        h = mix(floorY(51, -467), floorY(70, 240), k) + sin(PI * k) * 6.5;
      } else if (overRiver) h = max(h, mix(floorY(x0, z0), floorY(x1, z1), u) + sin(u * PI) * 5);
      p.push([x, z, h]);
    }
    dist += l;
  }
  const r = chain(p);
  roadById.set(id, r);
  roadPieces.push(r);
  for (let i = 0; i < r.arr.length; i++) {
    let s = r.arr[i];
    if (s.len < 0.01) continue;
    const a = r.arr[max(0, i - 1)],
      b = r.arr[min(i + 1, r.arr.length - 1)];
    Object.assign(s, {
      kind,
      name: mapRoadName(id, name, s.x, s.z),
      one,
      bridge: overRiver || kind === 0,
      width,
      id,
      ax: (a.dz + s.dz) / 2,
      az: -(a.dx + s.dx) / 2,
      bx: (b.dz + s.dz) / 2,
      bz: -(b.dx + s.dx) / 2,
    });
    roadGrid.insert(s, s.x, s.z, width / 2 + 15);
    allRoads.push(s);
    district(s.x, s.z).segments.push(s);
  }
}
function corner(s, u, offset, h = 0) {
  return [
    s.x + u * s.len * s.dx + mix(s.ax, s.bx, u) * offset,
    mix(s.y, s.endY, u) + h,
    s.z + s.dz * u * s.len + mix(s.az, s.bz, u) * offset,
  ];
}
function strip(batch, s, left, right, c, h = 0, start = 0, end = 1, ht = h) {
  batch.quad(
    corner(s, start, left, h),
    corner(s, end, left, h),
    corner(s, end, right, ht),
    corner(s, start, right, ht),
    c,
    (s.len * (end - start)) / 7,
    abs(right - left) / 7,
  );
}
// Clip a marking or a pavement band to the free intervals along its own edge.
// Bound the crossing by the other road's endpoints, so a T-junction only opens
// the near pavement. Compare road elevations to leave stacked roads intact.
function freeIntervals(s, offset = 0, pad = 0.32) {
  if (s.bridge || s.kind < 2) return [[0, 1]];
  if (!s.crossings) {
    s.crossings = roadGrid
      .at(s.x, s.z)
      .filter(
        (t) =>
          t.id !== s.id &&
          t.kind > 1 &&
          t.kind < 7 &&
          !t.bridge &&
          abs(s.dx * t.dz - s.dz * t.dx) > 0.23 &&
          project(t, s.x, s.z).d < s.len + (s.width + t.width) * 0.5 + 6,
      );
  }
  let free = [[0, 1]];
  const [x, y, z] = corner(s, 0, offset),
    [u, , v] = corner(s, 1, offset);
  for (let t of s.crossings) {
    let lo = 0,
      hi = 1;
    const limit = (a, b, l, h) => {
      if (abs(b) < 1e-6) {
        if (a < l || a > h) hi = -1;
        return;
      }
      let p = (l - a) / b,
        q = (h - a) / b;
      lo = max(lo, min(p, q));
      hi = min(hi, max(p, q));
    };
    const X = x - t.x,
      Z = z - t.z,
      W = t.width / 2 + pad;
    limit(X * t.dz - Z * t.dx, (u - x) * t.dz - (v - z) * t.dx, -W, W);
    limit(X * t.dx + Z * t.dz, (u - x) * t.dx + (v - z) * t.dz, -0.4 - pad, t.len + 0.4 + pad);
    if (hi <= lo) continue;
    const f = (lo + hi) * 0.5;
    if (abs(project(t, mix(x, u, f), mix(z, v, f)).y - mix(y, s.endY, f)) > 1.65) continue;
    const next = [];
    for (let [a, b] of free) {
      if (a < lo) next.push([a, min(lo, b)]);
      if (b > hi) next.push([max(hi, a), b]);
    }
    free = next;
  }
  return free;
}
function streetBatch(t) {
  const b = new Batch(),
    marks = new Batch(),
    concreteBatch = new Batch(),
    tiled = new Batch(),
    foliage = new Batch(),
    roadMesh = group();
  function tree(x, y, z, h) {
    if (nearStationPlaza(x, z) || nearDoor(x, z) || reserved(x, z) || hypot(x + 1612, z + 856) < 35) return;
    let w = h * 0.44,
      tint = pick([0xafc68b, 0xb9db8a, 0xc9d7ad, 0x91b791, 0xffe792]);
    for (let a of [0, PI / 3, -PI / 3]) {
      const dx = cos(a) * w,
        dz = sin(a) * w;
      foliage.quad([x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz], tint);
    }
  }
  for (let s of t.segments) {
    const { width: w, kind: k, one, start, len: l, yaw } = s,
      hw = w / 2;
    const viaduct = s.bridge || s.y - ground(s.x, s.z) > 1;
    const major = k < 5 || (k === 5 && laneCount(s) > 1 && extraData.lanes[s.id]),
      urban = k >= 2 && k <= 4 && !viaduct;
    if (s.kind === 7) strip(tiled, s, -hw, hw, 0xfff3dc);
    else {
      const concrete = extraData.attrs[s.id]?.surface === 'concrete' || s.id <= -101;
      strip(concrete ? concreteBatch : b, s, -hw, hw, 0xffffff);
      if (s.id <= -101) {
        for (let side of [-1, 1])
          for (let [a, b] of freeIntervals(s, side * hw)) {
            strip(marks, s, hw * side, (hw + 0.43) * side, 0xb4a68a, 0.01, a, b);
            if (w >= 5) strip(marks, s, (hw - 0.24) * side, (hw - 0.13) * side, 0xe8e1ce, 0.032, a, b);
          }
      }
    }
    if (major) {
      const lanes = laneCount(s);
      const line = (a, c = 0xecebe1, v = 0.14, lo = 0, hi = 1) => {
        for (let [u, t] of freeIntervals(s, a)) {
          const f = max(lo, u),
            e = min(hi, t);
          if (f < e) strip(marks, s, a - v / 2, a + v / 2, c, 0.032, f, e);
        }
      };
      line(-hw + 0.32, 0xf5f2df);
      line(hw - 0.32, 0xf5f2df);
      for (let j = 1; j < lanes; j++) {
        const a = (w * j) / lanes - hw;
        if (!one && j === lanes / 2) {
          line(a - 0.13, 0xffc644);
          line(a + 0.13, 0xffc644);
        } else
          for (let v = floor(start / 10) * 10; v < start + l; v += 10) {
            const l1 = max(0, (v - start) / l),
              l2 = min(1, (v + 4 - start) / l);
            if (l1 < l2) line(a, 0xf9f6ed, 0.168, l1, l2);
          }
      }
      if (one && k > 1) line(hw - 0.32, 0xfec143, 0.18);
    }
    if (viaduct) {
      strip(marks, s, -hw, hw, 0x7a848b, -0.81);
      for (let j of [-1, 1]) {
        if (qiBridge(s.id) && j === -1) {
          strip(marks, s, -11.62, -hw, 0xc7c7bb, 0.13);
          strip(marks, s, -11.62, -11.62, 0x8a8f93, -1.36, 0, 1, 1.1);
          strip(marks, s, -11.8, -11.44, 0xd6d3ca, 1.1);
          continue;
        }
        strip(marks, s, hw * j, hw * j, 0xadb3bc, -0.84, 0, 1, 0.32);
        strip(marks, s, (hw - 0.27) * j, hw * j, 0xece8d8, 0.32);
        strip(marks, s, hw * j, hw * j, 0xb6c0c2, 0.66, 0, 1, 0.86);
        if (l > 3)
          for (let m = 0; m < l; m += 4) {
            let [x, y, z] = corner(s, m / l, hw * j);
            marks.block(x, y + 0.29, z, 0.11, 0.5, 0.11, 0, 0x8e999a);
          }
      }
      if (floor(start / 34) !== floor((start + l) / 34) && !water(s.x, s.z, 6)) {
        let base = ground(s.x, s.z);
        if (s.y - base > 1) marks.block(s.x, base - 1, s.z, 1.85, s.y - base + 0.4, w * 0.57, yaw - PI / 2, 0xacaaa6);
      }
    } else if (urban) {
      for (let side of one ? [-1] : [-1, 1]) {
        const c = side * hw;
        for (let [a, b] of freeIntervals(s, c + side * 1.55, 1.96)) {
          strip(tiled, s, c, c + side * 3.35, 0xfff6eb, 0.12, a, b);
          strip(marks, s, c, c, 0x868582, -0.22, a, b, 0.122);
          strip(marks, s, c + side * 0.06, c + side * 0.26, 0xf2e7d2, 0.136, a, b);
          strip(marks, s, c + side * 2.45, c + side * 2.78, 0xd3b57c, 0.138, a, b);
        }
        let [x, y, z] = corner(s, 0.43, side * (hw + 1.24));
        if (
          l > 6 &&
          !nearDoor(x, z) &&
          !roadAt(x, z) &&
          !blocked(x, z, 0.5) &&
          !(x > -3015 && x < -2785 && z < -2675 && z > -2790)
        ) {
          if (floor(start / 36) !== floor((start + l) / 36)) {
            const a = yaw - PI / 2;
            marks.block(x, y, z, 0.162, 8.7, 0.162, a, 0x414f56);
            marks.block(x, y + 8.55, z, 0.4, 0.18, 0.4, a, 0x424948);
            let [xx, , zz] = corner(s, 0.43, side * (hw - 0.04));
            marks.block(xx, y + 8.54, zz, 0.14, 0.14, 2.74, a, 0x465660);
            let [xx2, , zz2] = corner(s, 0.43, side * (hw - 1.4));
            marks.block(xx2, y + 8.43, zz2, 0.48, 0.19, 1.05, a, 0x343e46);
          } else if (hypot(x + 1859, z + 1706) > 32) tree(x, y, z, 6.3 + random() * 4.5);
        }
      }
    }
  }
  const mountains = t.z > 11200;
  const count = mountains ? 610 : t.houses.length > 15 ? 14 : 58;
  for (let k = 0; k < count; k++) {
    let x = t.x + random() * 400 - 200,
      z = t.z + random() * 400 - 200,
      y = ground(x, z);
    if (!blocked(x, z, 2) && !roadAt(x, z) && !water(x, z)) tree(x, y - 0.28, z, (mountains ? 8 : 5) + random() * 9);
  }
  tiled.finish(tileMat, roadMesh, false);
  b.finish(asphaltMat, roadMesh, false);
  concreteBatch.finish(concreteMat, roadMesh, false);
  marks.finish(decoMat, roadMesh, true);
  foliage.finish(treeMat, roadMesh, true);
  return roadMesh;
}
for (const [j, r] of tracks.entries()) {
  for (const s of r.arr) {
    const t = district(s.x, s.z);
    (t.rail || (t.rail = [])).push({ ...s, ax: s.dz, az: -s.dx, bx: s.dz, bz: -s.dx, j });
  }
}
function railBatch(t) {
  const b = new Batch();
  for (let s of t.rail) {
    strip(b, s, -5.3, 5.3, 0x99928b);
    for (let side of [-1, 1]) {
      const a = side * 5.3;
      strip(b, s, a, a, 0x9da1a3, -1.65, 0, 1, 0.17);
      for (let c of [0.78, 2.28]) strip(b, s, side * c - 0.09, side * c + 0.09, 0x60636a, 0.15);
      if (floor(s.start / 52) !== floor((s.start + s.len) / 52)) {
        let [x, y, z] = corner(s, 0, a);
        b.block(x, y, z, 0.2, 7, 0.2, 0, 0x646e6f);
        b.block(s.x, y + 6.5, s.z, 0.15, 0.17, 11, s.yaw - PI / 2, 0x63676a);
      }
    }
    let h = ground(s.x, s.z);
    if (s.y > h + 1.8) b.block(s.x, h - 1, s.z, 2.5, s.y - h, 5, s.yaw - PI / 2, 0xbab7af);
  }
  return b.finish(basicBatch);
}
const stations = [
  { name: '蔡家坡站', line: '陇海铁路', x: -3810, z: -2474 },
  { name: '岐山站', line: '西宝高铁', x: -2456, z: 2750 },
];
const features = [];
for (let i = 0; i < 2; i++) {
  const st = stations[i],
    q = nearest(st.x, st.z, tracks[i].arr);
  st.at = q.s.start + q.t * q.s.len;
  const p = tracks[i].at(st.at),
    a = p.yaw - PI / 2;
  Object.assign(st, { rail: p, x: p.x + sin(a) * 58, z: p.z - cos(a) * 58, a });
  const o = group(scene, p.x, p.y, p.z);
  o.rotation.y = -a;
  features.push(o);

  // Grade the forecourt into the surrounding DEM so pedestrians stand on the paving.
  const paving = new Batch();
  for (let u = -100; u < 100; u += 5)
    for (let v = -105; v < -37; v += 5) {
      const point = (i, j) => [
        i,
        ground(p.x + i * cos(a) - j * sin(a), p.z + i * sin(a) + j * cos(a)) - p.y + 0.075,
        j,
      ];
      paving.quad(
        point(u, v + 5),
        point(u + 5, v + 5),
        point(u + 5, v),
        point(u, v),
        (u + v) % 10 ? 0xc8c7be : 0xc0bfb8,
      );
    }
  paving.finish(tileMat, o, false);
  for (let j of [-1, 1]) {
    box(o, 0xbebab1, 0, 0.14, j * 9, 378, 1.1, 7.5);
    box(o, 0xe3b43b, 0, 0.71, j * 6.35, 378, 0.05, 0.36);
    box(o, 0xe6e5de, 0, 6.3, j * 10.6, 355, 0.35, 4.3);
    for (let k = -162; k <= 162; k += 18) box(o, 0x929ba0, k, 3, j * 10, 0.42, 6, 0.42);
  }
  st.platform = o;
}
function billboard(x, z, yaw, title, w = 8) {
  const o = group(scene, x, floorY(x, z), z);
  features.push(o);
  o.rotation.y = -yaw;
  box(o, 0x838d8d, -w * 0.58, 3.74, 0, 0.21, 7.48, 0.21);
  box(o, 0x879192, 0, 7, 0, w * 1.2, 0.24, 0.22);
  label(o, title, 0, 6.8, 0.2, w, 1.85);
}
billboard(-1858.8, -1706, rad(193), '渭河大桥  ↑   岐山站', 9.2);
billboard(-1979, -1170, rad(193), '←  G30    连霍高速', 8);
billboard(-2625, -2219, rad(101), '凤凰西路   ↑   岐山大道', 9.6);
const toll = group(scene, -1612, ground(-1612, -856), -856);
toll.rotation.y = -1.29;
features.push(toll);
box(toll, 0x2e6d70, 0, 7.4, 0, 54, 0.85, 15);
label(toll, '蔡 家 坡', 0, 8.8, 6.9, 17, 3.6, '#ffffff', '#b62d23');
for (let j = -27; j <= 27; j += 9) {
  if (abs(j) === 18) continue;
  box(toll, 0xd7d7c8, j, 3.7, 0, 0.55, 7.4, 0.55);
  box(toll, 0x327877, j, 1.48, 0, 1.65, 2.95, 5.2);
  box(toll, 0x455565, j, 2.05, 0, 1.72, 1.24, 5.34);
}
function scenery(x, z, alt) {
  terrainLOD(x, z, alt);
  for (let t of chunks.values()) {
    seed = (Math.imul(t.x, 17289) ^ Math.imul(t.z, 887)) >>> 0;
    const d = hypot(t.x - x, t.z - z);
    if (d < (alt > 160 ? 3050 : 1800) && t.houses.length && !t.blocks) t.blocks = makeBlocks(t);
    seed = (Math.imul(t.x, 69123) ^ Math.imul(t.z, 51719)) >>> 0;
    if (d < (alt > 160 ? 1720 : 970) && !t.street) t.street = streetBatch(t);
    if (d < 1850 && t.rail && !t.train) t.train = railBatch(t);
    for (let [key, range] of [
      ['blocks', alt > 160 ? 3050 : 1800],
      ['street', alt > 160 ? 1720 : 970],
      ['train', 1850],
    ]) {
      const o = t[key];
      if (!o) continue;
      o.visible = d < range;
      if (d > range + 900) {
        release(o);
        t[key] = null;
      }
    }
  }
  for (let o of features) o.visible = hypot(o.position.x - x, o.position.z - z) < (o.userData.range || 1900);
}
