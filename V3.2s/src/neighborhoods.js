// Streets, squares and villages.
// Forecourt signs face the closest public street. Use a shared pool for walking
// figures so that every village has residents without keeping thousands of rigs.
function gate(p) {
  const [x, z, a] = p.edge;
  if (!isFinite(x + z + a)) return;
  const loc = { x, z, a };
  const L = new Precinct(loc, 590),
    B = L.block.bind(L);
  let industry = p.cat === '园区',
    w = industry ? 22 : 16;
  const h = industry ? 6.3 : 5;
  for (let s of [-1, 1]) {
    const u = s * (w / 2 - 1),
      y = L.level(u, 0);
    B(u, y - 2, 0, 1.41, h - y + 2, 1.55, industry ? 0xb7c7d4 : 0xb6a58a);
    B(u, h - 0.22, 0, 1.82, 0.39, 1.93, 0xd4c5ac);
    L.pot(s * (w / 2 + 2), 0, 4);
  }
  B(0, h, 0, w, 0.51, 1.63, 0x4f4742);
  B(0, h + 0.51, 0, w - 1, 1.63, 1.39, 0x695641);
  B(0, h + 2.14, 0, w + 0.5, 0.24, 1.84, 0x3f3b37);
  L.sign(p.n, 0, h + 1.33, 0.72, min(w - 1.6, p.n.length * 1.69), 1.57, industry ? '#225481' : '#604534', '#ffe5aa');
  L.people(0, 2.75, 3, 12);
  L.finish();
}
for (let p of sites) if (p.edge && !p.model && p.cat !== '交通') gate(p);
const settlements = [];
for (const [n, x, z, source] of world.places) {
  if (n === '蔡家坡镇') continue;
  const p = pin(n, '村落', x, z, source || '地名点');
  settlements.push(p);
  let q = null;
  for (let s of allRoads) {
    if (s.kind < 2 || s.kind > 6 || s.bridge || abs(x - s.x) > 550 || abs(z - s.z) > 550) continue;
    let t = project(s, x, z);
    if (!q || t.d < q.d) q = t;
  }
  let at = q ? directionAt(q.s, q.t) : { x, z, yaw: 0 };
  let a = at.yaw - PI * 0.5;
  const off = q ? q.s.width / 2 + 1.87 : 4;
  let X = at.x + cos(at.yaw) * off,
    Z = at.z + sin(at.yaw) * off;
  if (blocked(X, Z, 0.55) || water(X, Z)) {
    X = at.x - cos(at.yaw) * off;
    Z = at.z - sin(at.yaw) * off;
  }
  const L = new Precinct({ x: X, z: Z, a: a - PI * 0.46 }, 418),
    w = clamp(n.length * 1.04, 3.6, 7.5);
  const B = L.block.bind(L);
  for (let s of [-1, 1]) {
    B(w * 0.345 * s, -1, 0, 0.105, 3.81, 0.105, 0x68787d);
    L.sign(n, 0, 2.64, 0.082 * s, w, 1.28, '#165484', '#ffffff', s === 1 ? 0 : PI);
  }
  B(0, 1.98, 0, w, 1.33, 0.146, 0xd4dbd9);
  L.tree(-1.15, 7, 6.6);
  L.tree(-1.65, 17, 7.3);
  p.arrival = { x: at.x - 10 * sin(at.yaw), z: at.z + 10 * cos(at.yaw), yaw: at.yaw + 0.17 };
  if (n === '桃园村') p.arrival = { x: at.x + 12 * sin(at.yaw), z: at.z - 12 * cos(at.yaw), yaw: at.yaw + PI - 0.19 };
  if (n === '龚刘村') p.arrival = { x: 3052, z: -1701, yaw: 1.322 };
  if (q?.d > 240) p.arrival = { x, z, yaw: 0 };
  p.sign = { x: X, z: Z };
  pointsOfLife.push({ x: X, z: Z, a, n: 4, len: 23 });
  if (q?.d > 100) pointsOfLife.push({ x, z, a, n: 4, len: 16 });
  L.finish();
}
function marketStreet(x, z, a, len) {
  const L = new Precinct({ x, z, a }, 560),
    B = L.block.bind(L);
  function parasol(u, v, t) {
    const y = L.level(u, v),
      colors = [0xb7362b, 0x126c5c, 0xcc7b26, 0x235982];
    B(u, y, v, 0.068, 2.7, 0.07, 0x524841);
    for (let j = 0; j < 12; j++) {
      const A = (i) => [u + 1.43 * cos((i * PI) / 6), y + 2.13, v + 1.43 * sin((i * PI) / 6)];
      let p = A(j),
        q = A(j + 1),
        c = colors[t % 4];
      L.b.quad([u, y + 2.81, v], p, q, [u, y + 2.81, v], c);
      L.beam(p, q, 0.093, 0xffdfbe);
    }
    B(u, y + 0.24, v, 2.15, 0.62, 1.03, 0x756449);
    B(u, y + 0.86, v, 2.25, 0.074, 1.21, 0xd6d1bd);
    for (let j = 0; j < 26; j++)
      B(
        u + random() * 1.92 - 0.96,
        y + 0.94,
        v + random() * 0.8 - 0.4,
        0.21,
        0.136 + random() * 0.176,
        0.22,
        pick([0xf09927, 0xc84025, 0x75a139, 0xe8c759]),
        random(),
      );
  }
  for (let j = 0; j < len - 20; j += 27) {
    const u = j + 12,
      y = L.level(u, 6.28);
    B(u, y, 6.28, 0.24, 8.7, 0.27, 0x827f78);
    B(u, y + 7.66, 6.28, 0.18, 0.18, 2.7, 0x474440);
    let end = min(u + 27, len - 1);
    for (let k = 0; k < 5; k++) {
      const v = 5.43 + k * 0.4;
      const pt = (t) => [mix(u, end, t), mix(y, L.level(end, 6.28), t) + 7.9 - 0.47 * sin(PI * t) + 0.08 * k, v];
      for (let m = 0; m < 4; m++) L.beam(pt(m / 4), pt((m + 1) / 4), 0.042, 0x33343a);
    }
    if (j !== 54 && !(z > -2600 && j === 81)) parasol(u + 6, j % 2 ? 5.1 : -5.8, j / 27);
    for (let m = 0; m < 3; m++) {
      const X = u + 9 + m * 0.98,
        v = j % 2 && z < -2600 ? 5.4 : -5.8,
        Y = L.level(X, v) + 0.12;
      for (let s of [-1, 1]) B(X, Y, v + s * 0.57, 0.15, 0.44, 0.49, 0x1e262c);
      B(X, Y + 0.33, v, 0.55, 0.32, 1.22, pick([0x833b34, 0x235772, 0xe4d7ba]));
      B(X, Y + 0.65, v - 0.18, 0.47, 0.15, 0.69, 0x34383a);
      B(X, Y + 0.61, v + 0.54, 0.07, 0.63, 0.082, 0x525252);
      B(X, Y + 1.15, v + 0.54, 0.66, 0.07, 0.06, 0x27292c);
    }
  }
  for (let s of [-1, 1]) for (let j = 18; j < len; j += 43) L.people(j, s * (z < -2600 ? 3.4 : 5.525), 4, 24);
  L.finish();
}
marketStreet(-3906.6, -2693.9, streetA, 215);
marketStreet(-3930.3, -2535.5, frontA, 214);
{
  const L = new Precinct({ x: -3853, z: -2556, a: 0.092 }, 560),
    B = L.block.bind(L);
  L.paving(0, -55, 9.6, 101, 0xd9b699, 0.17);
  for (let j of [-1, 1]) {
    B(j * 4.29, -1, -6, 0.69, 6.74, 0.74, 0xb96a50);
    B(j * 4.29, 0.2, -6, 0.84, 1.3, 0.88, 0x786450);
    L.people(j * 1.87, -55, 6, 65, PI / 2);
  }
  B(0, 4.68, -6, 10, 1.63, 0.91, 0x655046);
  L.sign('金三角商业步行街', 0, 5.47, -5.49, 9.77, 1.6, '#64372b', '#fff0c6');
  for (let j = 0; j < 4; j++) L.beam([-4.6, 6.47, -22 - j * 20], [4.6, 6.47, -22 - j * 20], 0.075, 0x5c5651);
  for (let i = 0; i < 4; i++)
    for (let j = -4; j <= 4; j++) {
      B(j, 5.85, -22 - i * 20, 0.4, 0.54, 0.4, 0xb8201a, 0.56, 0xf73619);
      B(j, 5.72, -22 - i * 20, 0.074, 0.78, 0.075, 0xf2b33d);
    }
  L.finish();
}
// Construct pedestrian routes with at least a clear standing area, limiting
// walking to the unobstructed part of each pavement.
const walkers = [];
for (let i = 0; i < 45; i++) {
  const o = human(
    pick([0x403c4a, 0xedd8ba, 0x226883, 0x65798d, 0xb54444, 0xbba158, 0xf0f0ed, 0x8d607b]),
    pick([0x22425b, 0x565556, 0x272a32, 0xcec1b2]),
  );
  o.scale.setScalar(0.83 + random() * 0.17);
  o.visible = false;

  walkers.push(o);
}
pointsOfLife.push({ x: 3427, z: -1679.9, a: 0.048, n: 3, len: 6 });
for (const lane of pointsOfLife) {
  lane.paths = [];
  const get = (t) => localPoint(lane, t, 0);
  const free = (t) => {
    let { x, z } = get(t);
    return !blocked(x, z, 0.38) && !water(x, z);
  };
  for (let j = 0; j < lane.n; j++) {
    let m = lane.len * ((j + 0.3 + random() * 0.4) / lane.n - 0.5);
    for (let k = 0; k < 8 && !free(m); k++) m = lane.len * (random() - 0.5);
    if (!free(m)) continue;
    let l = m,
      r = m;
    while (l > m - 7 && free(l - 0.5)) l -= 0.5;
    while (r < m + 7 && free(r + 0.5)) r += 0.5;
    lane.paths.push({ l, r, phase: random() * 30, speed: 0.6 + random() * 0.77 });
  }
}
for (let p of settlements) {
  const origin = p.arrival;
  if (pointsOfLife.some((l) => hypot(l.x - origin.x, l.z - origin.z) < 135 && l.paths.length)) continue;
  let free = [];
  for (let i = 0; i < 90 && free.length < 4; i++) {
    const d = 5 + floor(i / 6),
      x = origin.x + cos(2.4 * i) * d,
      z = origin.z + sin(2.4 * i) * d;
    if (!blocked(x, z, 1.1) && !water(x, z)) {
      free.push({ x, z, a: i, n: 1, len: 2, paths: [{ l: -0.65, r: 0.65, phase: i, speed: 0.6 }] });
    }
  }
  pointsOfLife.push(...free);
}
function walkLocals(time) {
  let count = 0;
  const nearLanes = pointsOfLife
    .filter((l) => hypot(l.x - P.x, l.z - P.z) < 130)
    .sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z));
  for (let lane of nearLanes) {
    if (hypot(P.x - lane.x, P.z - lane.z) > 166 || count >= walkers.length) continue;
    for (let { l, r, phase, speed } of lane.paths) {
      if (count >= walkers.length) break;
      const o = walkers[count++],
        s = r - l,
        t = (time * speed + phase) % (2 * s || 1),
        dir = t < s ? 1 : -1;
      const { x, z } = localPoint(lane, s < 1 ? l : l + (dir > 0 ? t : 2 * s - t), 0);
      o.visible = hypot(x - P.x, z - P.z) > 1.9;
      o.position.set(x, (roadAt(x, z)?.y ?? floorY(x, z)) + 0.026, z);
      o.rotation.y = -lane.a - (dir * PI) / 2;
      for (let k = 0; k < 2; k++) {
        o.arms[k].rotation.x = s < 1 ? 0 : 0.39 * sin((time + phase) * 4.7 + k * PI);
        o.legs[k].rotation.x = -o.arms[k].rotation.x + 0.055;
        o.knees[k].rotation.x = -0.52 * max(0, sin((time + phase) * 4.7 + k * PI + 1.2));
      }
    }
  }
  for (let i = count; i < walkers.length; i++) walkers[i].visible = false;
}

// Draw passers-by in geometry groups rather than issuing one draw call per limb.
const pedestrians = [...walkers, ...crowd.map((c) => c.o)];
const peopleBatches = new Map(),
  bodyMaterial = new T.MeshLambertMaterial({});
for (const p of pedestrians) {
  p.removeFromParent();
  p.parts = [];
  p.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    if (!peopleBatches.has(g)) peopleBatches.set(g, { count: 0 });
    const b = peopleBatches.get(g);
    p.parts.push({ o, b });
    b.count++;
  });
}
for (const [g, b] of peopleBatches) {
  const flat = g === unitPlane;
  b.object = new T.InstancedMesh(
    g,
    flat ? plain(0x000000, { map: shadowTex, transparent: true, depthWrite: false }) : bodyMaterial,
    b.count,
  );
  b.object.castShadow = !flat;
  b.object.receiveShadow = !flat;
  b.object.frustumCulled = false;
  b.object.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(b.object);
}
function poseCrowd() {
  for (let b of peopleBatches.values()) b.object.count = 0;
  for (const p of pedestrians)
    if (p.visible) {
      p.updateMatrixWorld(true);
      for (const { o, b } of p.parts) {
        let batch = b.object;
        batch.setMatrixAt(batch.count, o.matrixWorld);
        batch.setColorAt(batch.count++, o.material.color);
      }
    }
  for (let { object: o } of peopleBatches.values()) {
    if (o.count) {
      o.instanceMatrix.needsUpdate = true;
      o.instanceColor.needsUpdate = true;
    }
  }
}
// Roadside wayfinding panels and raised zebra markings at district junctions.
for (const [id, x, z, n, side] of [
  [1079584990, 2826, -1721, '西宝中线', 1],
  [1079584990, 3798, -1612, '桃园村', -1],
  [763096776, 2300, -1760, '肖家村', 1],
  [1079584990, 3038, -1706, '龚刘村', -1],
  [1241276303, -3908, -2540, '自强路', 1],
  [1241276303, -3719, -2592, '自强路', 1],
  [1241276308, -3890, -2691, '人民路商业步行街', -1],
  [1241276307, -3680, -2653, '人民中路', -1],
  [291266614, -2931, -2702, '人民东路', 1],
  [291266615, -3931, -2698, '人民西路', -1],
  [291266635, -3903, -2716, '自立路', 1],
  [1241276304, -3583, -2652, '建国路', 1],
  [763096818, -2157, -2125, '凤凰西路', 1],
  [763096783, -1711, -2050, '凤凰东路', 1],
  [763096784, 1203, -1809, '东六路', 1],
  [291266608, -1870, -1588, '岐山大道', 1],
  [285872355, -1884, -1535, '岐山大道', 1],
  [763096811, -771, -1386, '渭北东路', 1],
  [789257698, 52, -325, '岐蔡大桥', 1],
  [285872359, -2126, -341, '水寨渭河大桥', 1],
  [291266620, -3272, 1200, '汽车大道', 1],
]) {
  const r = roadById.get(id),
    q = nearest(x, z, r.arr),
    p = directionAt(q.s, q.t);
  const a = p.yaw + (side === 1 ? 0 : PI),
    w = n.length > 6 ? 5 : 3.14;
  const offset = qiBridge(id) ? 9.6 : q.s.width / 2 + 1.39;
  const pos = localPoint({ ...p, a }, offset, 0);
  const L = new Precinct({ ...pos, a, y: p.y }, 490);
  L.block(0, -0.17, 0, 0.098, 4.09, 0.1, 0x66757b);
  L.block(0, 3.12, 0, w, 0.93, 0.16, 0xe5e3da);
  for (let j of [-1, 1])
    L.sign(
      n,
      0,
      3.59,
      0.089 * j,
      w - 0.069,
      0.83,
      id === 1241276308 ? '#7c311f' : '#19639d',
      '#ffffff',
      j === 1 ? 0 : PI,
    );
  L.finish();
}
for (let [id, x, z] of [
  [1079584990, 2788, -1724],
  [763096780, -1964, -1480],
  [763096806, -1964, -1470],
  [763096783, 1435, -1808],
  [763096776, 1435, -1822],
  [291266615, -3918, -2695],
  [1241276303, -3916, -2538],
  [291266614, -2929, -2700],
  [291266614, -3172, -2683],
  [763096818, -2207, -2140],
  [291266609, -2207, -2140],
  [291266608, -1807, -1922],
  [763096783, -1668, -2050],
]) {
  const r = roadById.get(id),
    q = nearest(x, z, r.arr),
    dist = q.s.start + q.s.len * q.t;
  // Search along the approach, rejecting cross traffic at both pavement edges.
  let safe = null;
  for (let i = 0; i < 48; i++) {
    const d = dist + (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2);
    if (d < 5 || d > r.len - 5) continue;
    const p = r.at(d);
    if (
      [-1, 0, 1].every((j) => {
        const pt = localPoint({ ...p, a: p.yaw }, j * (q.s.width / 2 - 0.42), 0);
        return !roadGrid
          .at(pt.x, pt.z)
          .some(
            (t) =>
              t.id !== id &&
              t.kind < 7 &&
              abs(t.dx * cos(p.yaw) + t.dz * sin(p.yaw)) > 0.25 &&
              abs(t.y - p.y) < 1.6 &&
              project(t, pt.x, pt.z).d < t.width / 2 + 3.4,
          );
      })
    ) {
      safe = p;
      break;
    }
  }
  if (!safe) continue;
  const a = safe,
    L = new Precinct({ ...a, a: a.yaw }, 340);
  let w = q.s.width;
  for (let j = -floor(w * 0.5) + 1; j <= floor(w * 0.5) - 1; j++) L.block(j, 0.021, 0, 0.47, 0.03, 3.48, 0xf2efdc);
  L.block(q.s.one ? 0 : w * 0.25, 0.029, 3, q.s.one ? w - 1 : w * 0.48, 0.02, 0.3, 0xe2e4e0);
  if (!q.s.one) L.block(-w * 0.25, 0.029, -3, w * 0.48, 0.02, 0.3, 0xe2e4e0);
  L.finish();
}
{
  const L = new Precinct({ x: 3427, z: -1679, a: PI + 0.048 }, 580);
  L.paving(0, 0, 11, 3.8);
  L.block(0, -0.5, -1.4, 6, 3.2, 0.16, 0x577474);
  L.block(0, 2.7, 0, 7, 0.22, 3.6, 0x375458);
  L.sign('桃园村   岐山301路', 0, 2.3, -1.3, 5.7, 0.7, '#1d6c60');
  for (let j of [-2, 0, 2]) L.block(j, 0.03, -0.7, 0.17, 0.55, 0.72, 0x676055);
  L.block(0, 0.55, -0.7, 5, 0.11, 0.67, 0x8b5637);
  L.finish();
}
{
  const p = roadById.get(789257698).at(626);
  const L = new Precinct({ ...p, a: p.yaw }, 510);
  L.block(7.9, 0, 0, 0.22, 7.3, 0.22, 0x737e84);
  L.block(3.8, 6.8, 0, 8.4, 0.16, 0.16, 0x869299);
  L.block(2.4, 5.6, 0, 9.93, 2.38, 0.22, 0x6a777a);
  L.sign('←  河堤南路  →', 2.4, 6.8, 0.134, 9.8, 2.26, '#16649e');
  L.finish();
}

// Low-voltage lines, concrete poles and small front gardens. Decorations follow
// the reconstructed lanes and yield to driveways and existing buildings.
for (const [, , , , width, , id] of localRoads) {
  if (id <= -112) continue;
  const route = roadById.get(id),
    mid = route.at(route.len / 2);
  const L = new Precinct({ x: mid.x, z: mid.z, a: 0 }, 500);
  const free = (x, z, r) => !blocked(x, z, r) && !roadAt(x, z) && !water(x, z) && !nearDoor(x, z);
  let prev;
  for (let d = 12; d < route.len - 4; d += 34) {
    const p = route.at(d),
      a = p.yaw - PI / 2;
    const point = (off, along = 0) => localPoint({ ...p, a }, along, off);
    const { x, z } = point(width / 2 + 0.86);
    if (!free(x, z, 0.64)) continue;
    const X = x - L.x,
      Z = z - L.z,
      y = L.level(X, Z);
    L.block(X, y - 0.36, Z, 0.22, 8.75, 0.24, 0x99958b, a);
    for (let j = 0; j < 6; j++) L.block(X, y + 0.1 + j * 0.21, Z, 0.233, 0.21, 0.252, j % 2 ? 0x383737 : 0xf0ba35, a);
    L.block(X, y + 7.89, Z, 0.15, 0.14, 1.62, 0x4a4644, a);
    for (let k of [-1, 0, 1]) {
      const dx = -k * 0.58 * sin(a),
        dz = k * 0.58 * cos(a);
      L.block(X + dx, y + 8.025, Z + dz, 0.11, 0.19, 0.11, 0x38585d);
      if (!prev || hypot(prev.X - X, prev.Z - Z) > 46) continue;
      const pt = (t) => [
        mix(prev.X + prev.dx * k, X + dx, t),
        mix(prev.y, y, t) + 8.2 - 0.84 * sin(t * PI),
        mix(prev.Z + prev.dz * k, Z + dz, t),
      ];
      for (let m = 0; m < 6; m++) L.beam(pt(m / 6), pt((m + 1) / 6), 0.03, 0x343232);
    }
    prev = { X, Z, y, dx: -0.58 * sin(a), dz: 0.58 * cos(a) };
    const garden = point(-width / 2 - 2.33, 3);
    if (free(garden.x, garden.z, 1.85)) {
      const u = garden.x - L.x,
        v = garden.z - L.z;
      L.tree(u, v, 4.85 + random() * 2.93);
      for (let k = 0; k < 7; k++) {
        const xx = u + random() * 1.65 - 0.825,
          zz = v + random() * 1.65 - 0.825;
        L.block(
          xx,
          L.level(xx, zz),
          zz,
          0.55,
          0.27 + random() * 0.48,
          0.51,
          k % 2 ? 0x677438 : 0x5e743c,
          a + k * 0.53,
        );
      }
    }
  }
  L.finish();
}
