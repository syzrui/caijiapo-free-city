// Share lettering, glazing and masonry across neighbourhoods. Each precinct has
// its own geometry batches, local ground sampling and oriented collision boxes.
const signCache = new Map(),
  signSheets = [];
function signUV(n, bg, fg) {
  const key = [n, bg, fg].join('|');
  if (signCache.has(key)) return signCache.get(key);
  const k = signCache.size % 160,
    X = k % 8,
    Y = floor(k / 8);
  if (!k) {
    const texture = paint(4096, 2048, () => {}, false);
    texture.anisotropy = 4;
    signSheets.push(new T.MeshBasicMaterial({ map: texture, alphaTest: 0.32, side: T.DoubleSide }));
  }
  const s = signSheets.length - 1,
    c = signSheets[s].map.image.getContext('2d');
  c.save();
  c.translate(X * 512, Y * 102);
  if (bg) {
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 102);
    c.fillStyle = '#ffffff2c';
    c.fillRect(0, 3, 512, 3);
    c.fillStyle = '#0003';
    c.fillRect(0, 97, 512, 5);
  }
  c.font = '900 ' + (bg ? 70 : 88) + 'px "Microsoft YaHei",sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.translate(256, 55);
  c.scale(480 / max(50, c.measureText(n).width), 1);
  c.fillStyle = bg ? '#0005' : '#641718';
  c.fillText(n, 0, 2.8);
  c.fillStyle = fg;
  c.fillText(n, 0, 0);
  c.restore();
  const result = [s, 508 / 4096, 98 / 2048, (X * 512 + 2) / 4096, 1 - (Y * 102 + 100) / 2048];
  signCache.set(key, result);
  return result;
}
const glassSkin = new T.MeshLambertMaterial({
  vertexColors: true,
  map: paint(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    for (const [y, v] of [
      [0, '#456175'],
      [0.12, '#a6bece'],
      [0.48, '#678ca6'],
      [0.55, '#4d687b'],
      [0.6, '#475969'],
      [1, '#1d313d'],
    ])
      g.addColorStop(y, v);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 7; i++) {
      c.fillStyle = '#cfe6f218';
      c.beginPath();
      c.moveTo(i * 60, 0);
      c.lineTo(i * 60 + 14, 0);
      c.lineTo(i * 60 - 80, 256);
      c.lineTo(i * 60 - 95, 256);
      c.fill();
    }
    c.fillStyle = '#17334599';
    c.fillRect(0, 0, 256, 9);
    c.fillRect(0, 0, 6, 256);
  }),
  side: T.DoubleSide,
});
const masonry = new T.MeshLambertMaterial({
  map: paint(512, 512, (c) => {
    c.fillStyle = '#bcbab8';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 12; j++) {
        let t = 239 + random() * 16;
        c.fillStyle = 'rgb(' + t + ',' + t + ',' + t + ')';
        c.fillRect(i * 64, (j * 512) / 12, 62.9, 41.6);
      }
  }),
  side: T.DoubleSide,
  vertexColors: true,
});
const pointsOfLife = [];
class Precinct {
  constructor(loc, range = 980) {
    Object.assign(this, loc);
    this.y = loc.y ?? ground(this.x, this.z);
    this.o = group(scene, this.x, this.y, this.z);
    this.o.rotation.y = -this.a;
    this.o.userData.range = range;
    features.push(this.o);
    this.b = new Batch();
    this.letter = [];
    this.panes = new Batch();
    this.tiles = new Batch();
    this.trees = new Batch();
    this.brick = new Batch();
  }
  level(u, v) {
    const { x, z } = localPoint(this, u, v);
    return ground(x, z) - this.y;
  }
  block(x, y, z, w, h, d, c, a = 0, top = c) {
    this.b.block(x, y, z, w, h, d, a, c, top);
  }
  solid(x, z, w, d, h, a = 0) {
    let p = localPoint(this, x, z);
    buildGrid.insert(
      { ...p, w, d, h, y: this.y, c: cos(a + this.a), s: sin(a + this.a) },
      p.x,
      p.z,
      hypot(w, d) * 0.5 + 3,
    );
  }
  beam(A, B, w, c) {
    let dir = v3(...B)
        .sub(v3(...A))
        .normalize(),
      v = v3(0, 1, 0);
    if (abs(dir.y) > 0.95) v.set(1, 0, 0);
    let side = dir
        .clone()
        .cross(v)
        .normalize()
        .multiplyScalar(w / 2),
      up = dir.clone().cross(side);
    let end = (p) =>
      [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].map(([i, j]) =>
        v3(...p)
          .addScaledVector(side, i)
          .addScaledVector(up, j)
          .toArray(),
      );
    let a = end(A),
      b = end(B);
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4;
      this.b.quad(a[i], a[j], b[j], b[i], c);
    }
    this.b.quad(...b, c);
  }
  sign(n, x, y, z, w, h, bg = null, fg = bg ? '#fff7db' : '#e63226', a = 0) {
    const [i, ...uv] = signUV(n, bg, fg),
      b = (this.letter[i] ??= new Batch());
    const p = (u, v) => [x + (cos(a) * u * w) / 2, y + (v * h) / 2, z + (sin(a) * u * w) / 2];
    b.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), 0xffffff, ...uv);
  }
  shell(x, z, w, d, h, color, base = -3) {
    this.parts?.push({ ...localPoint(this, x, z), a: this.a, w, d });
    this.block(x, base, z, w, h - base, d, color, 0, 0x928e85);
    this.brick.quad(
      [x - w / 2, base, z + d / 2 + 0.008],
      [x + w / 2, base, z + d / 2 + 0.008],
      [x + w / 2, h, z + d / 2 + 0.008],
      [x - w / 2, h, z + d / 2 + 0.008],
      color,
      w / 6,
      (h - base) / 6,
    );
    this.block(x, h, z, w + 0.36, 0.26, d + 0.36, 0xddd8ca);
    this.solid(x, z, w, d, h);
  }
  glazing(x, y, z, w, h, n, rows = 1, tint = 0xc1d3df, trim = 0xcad2d0) {
    this.panes.quad(
      [x - w / 2, y, z],
      [x + w / 2, y, z],
      [x + w / 2, y + h, z],
      [x - w / 2, y + h, z],
      tint,
      max(1, n / 3),
      rows,
    );
    for (let i = 0; i <= n; i++) this.block(x + w * (i / n - 0.5), y, z + 0.026, 0.074, h, 0.095, trim);
    for (let i = 0; i <= rows; i++) this.block(x, y + (i * h) / rows, z + 0.048, w, 0.096, 0.08, trim);
  }
  windows(x, y, z, w, N, floors, dy = 3.2, style = 0) {
    const step = w / N;
    for (let j = 0; j < floors; j++) {
      if (style === 1) this.block(x, y + dy * j - 0.25, z - 0.08, w, 0.27, 0.51, 0xdcd9c9);
      for (let i = 0; i < N; i++) {
        const X = x + step * (i - (N - 1) / 2),
          Y = y + dy * j,
          W = step * (style ? 0.79 : 0.57),
          H = dy * (style ? 0.66 : 0.54);
        this.block(X, Y - 0.1, z, W + 0.27, H + 0.22, 0.14, 0xeee9dc);
        this.glazing(X, Y, z + 0.091, W, H, 2, 1, pick([0xa8c6d3, 0x91a3ad, 0xc4c7ba, 0xc6ced7]), 0xa5adb0);
        this.block(X, Y + H * 0.7, z + 0.15, W, 0.06, 0.06, 0xc7c9bf);
        if (!style && (i + j) % 3 === 0) {
          this.block(X + 0.46, Y - 0.59, z + 0.2, 0.82, 0.48, 0.44, 0xe9e6db);
          this.block(X + 0.29, Y - 0.53, z + 0.423, 0.36, 0.36, 0.025, 0x7f8888);
        }
      }
    }
  }
  paving(x, z, w, d, color = 0xffffff, height = 0.086) {
    for (let i = -w / 2; i < w / 2; i += 5)
      for (let j = -d / 2; j < d / 2; j += 5) {
        const X = min(i + 5, w / 2),
          Z = min(j + 5, d / 2);
        const p = (u, v) => [x + u, this.level(x + u, z + v) + height, z + v];
        this.tiles.quad(p(i, Z), p(X, Z), p(X, j), p(i, j), color, (X - i) / 7, (Z - j) / 7, i / 7, -Z / 7);
      }
  }
  tree(x, z, h = 8) {
    const y = this.level(x, z),
      color = pick([0xa8bb82, 0xbacc97, 0x80a275, 0x97be83]);
    for (let a of [0, PI / 3, -PI / 3]) {
      let dx = cos(a) * h * 0.46,
        dz = sin(a) * h * 0.46;
      this.trees.quad(
        [x - dx, y, z - dz],
        [x + dx, y, z + dz],
        [x + dx, y + h, z + dz],
        [x - dx, y + h, z - dz],
        color,
      );
    }
  }
  pot(x, z, w = 4) {
    const y = this.level(x, z);
    this.block(x, y - 0.25, z, w, 0.87, 1.8, 0xb7aaa1);
    this.block(x, y + 0.62, z, w + 0.19, 0.1, 1.99, 0xe8ded6);
    for (let j = 0; j < w * 5; j++)
      this.block(
        x + random() * (w - 0.3),
        y + 0.67,
        z + random() * 1.35 - 0.67,
        0.38,
        random() * 0.34 + 0.21,
        0.41,
        0x48652a,
        random(),
        pick([0xde3940, 0xee9589, 0xe8b63f, 0xb53748]),
      );
  }
  people(x, z, n, len, angle = 0) {
    pointsOfLife.push({ ...localPoint(this, x, z), n, len, a: this.a + angle });
  }
  finish() {
    this.b.finish(basicBatch, this.o);
    this.brick.finish(masonry, this.o);
    this.panes.finish(glassSkin, this.o, false);
    this.tiles.finish(tileMat, this.o, false);
    this.trees.finish(treeMat, this.o);
    this.letter.forEach((b, i) => b.finish(signSheets[i], this.o, false));
  }
}
function taxi(L, x, z, a = 0, bus = false) {
  const y = L.level(x, z) + 0.097;
  function part(u, v, s, w, h, d, c) {
    L.block(x + u * cos(a) - s * sin(a), y + v, z + u * sin(a) + s * cos(a), w, h, d, c, a);
  }
  const hue = bus ? pick([0x378fb0, 0xe7b92d, 0x418974]) : 0x159658;
  const w = bus ? 10.6 : 4.5,
    d = bus ? 2.42 : 1.84;
  part(0, 0.25, 0, w, bus ? 2.64 : 0.66, d, bus ? 0xf2ece0 : hue);
  part(0, 0.39, 0, w + 0.02, bus ? 0.52 : 0.25, d + 0.033, bus ? hue : 0xf8cd28);
  if (bus) {
    part(0, 1.34, 0, w + 0.02, 1.35, d + 0.02, 0x253746);
    for (let i = -5; i <= 5; i++) part(i, 1.34, 0, 0.095, 1.36, d + 0.04, 0xafb7b6);
    part(0, 2.89, 0, w, 0.19, d, hue);
    part(0, 3.08, 0, 4, 0.29, 2, 0xeeeeef);
  } else {
    part(0.14, 0.9, 0, 2.69, 0.23, 1.72, 0x344652);
    part(0.15, 1.13, 0, 2.26, 0.32, 1.61, 0x395669);
    part(0.16, 1.45, 0, 2.17, 0.084, 1.64, hue);
    part(0.17, 1.03, 0, 0.088, 0.39, 1.68, 0x9babab);
    for (let j of [-1, 1])
      for (let s of [-1, 1]) {
        L.beam(
          [
            x + (j * 1.47 + 0.12) * cos(a) - s * 0.86 * sin(a),
            y + 0.88,
            z + (j * 1.47 + 0.12) * sin(a) + s * 0.86 * cos(a),
          ],
          [
            x + (j * 1.01 + 0.13) * cos(a) - s * 0.78 * sin(a),
            y + 1.46,
            z + (j * 1.01 + 0.13) * sin(a) + s * 0.78 * cos(a),
          ],
          0.102,
          hue,
        );
      }
    part(0.15, 1.53, 0, 0.29, 0.2, 0.84, 0xffdc5c);
    part(0.04, 0.92, 0, 0.1, 0.56, 1.74, 0x212d35);
  }
  for (let s of [-1, 1]) {
    for (let j of [-1, 1]) {
      const r = bus ? 0.52 : 0.32;
      const u = s * w * 0.31,
        v = j * d * 0.48;
      for (let i = 0; i < 10; i++) {
        let p = (t) => [
          x + (u + cos(t) * r) * cos(a) - v * sin(a),
          y + r + sin(t) * r,
          z + (u + cos(t) * r) * sin(a) + v * cos(a),
        ];
        let A = p((TAU * i) / 10),
          B = p((TAU * (i + 1)) / 10);
        const out = ([x, Y, z]) => [x - j * 0.134 * sin(a), Y, z + j * 0.134 * cos(a)];
        L.b.quad(A, B, out(B), out(A), 0x24272a);
        const hub = out([x + u * cos(a) - v * sin(a), y + r, z + u * sin(a) + v * cos(a)]);
        L.b.quad(hub, out(A), out(B), hub, 0x27292c);
      }
      part(u, r * 0.57, v * 1.16, r * 0.92, r * 0.92, 0.05, 0xa2a7aa);
    }
    part(-w / 2, 0.62, s * d * 0.34, 0.07, 0.16, 0.43, 0xfffae1);
    part(w / 2, 0.62, s * d * 0.34, 0.065, 0.19, 0.32, 0xb21e14);
  }
  part(-w / 2, 0.36, 0, 0.07, 0.18, 0.46, 0x195497);
  part(w / 2, 0.36, 0, 0.07, 0.18, 0.46, 0x195497);
  shadow(L.o, x, z, w * 1.35, d * 1.82, y + 0.02);
  L.o.children.at(-1).rotation.order = 'YXZ';
  L.o.children.at(-1).rotation.y = -a;
  L.solid(x, z, w, d, bus ? 3 : 1.45, a);
}
function stationHall(st, i) {
  const { x, z } = localPoint({ ...st.rail, a: st.a }, 0, -38);
  const L = new Precinct({ x, z, a: st.a + PI }, 2050),
    B = L.block.bind(L),
    C = 0xe4dfcf;
  const H = i ? 19.4 : 11.5,
    W = i ? 114 : 65,
    F = i ? 3 : -0.2;
  L.shell(0, -12, W, 24, H, i ? 0xd6d4c7 : 0xe2d9c5);
  if (i) {
    L.shell(0, -6, 77, 18, 15, 0xc6cece);
    L.glazing(0, 1, F + 0.04, 70, 13.5, 32, 5, 0x9eb0bc, 0x8c9497);
    for (let j = -4; j <= 4; j++) B(j * 8.8, 0, F + 0.1, 0.85, 15.6, 0.72, 0xf2eee3);
    B(0, 14.76, 1, 87, 4.65, 8, 0xe2ded0);
    B(0, 19.41, -9, 119, 0.63, 30, 0xeeebe6);
    for (let j = -18; j <= 18; j++) B(j * 2.3, 14.78, 5.06, 0.04, 4.56, 0.13, 0xb1afa5);
    B(0, 5.12, 5.7, 88, 0.55, 6.5, 0xdadbd8);
    B(0, 5.63, 8.94, 88, 0.14, 0.17, 0xf6f1eb);
    L.paving(0, 100, 154, 72);
    for (let s of [-1, 1]) {
      for (let u = 0; u < 3; u++) L.windows(s * 48, 1 + u * 5.1, 0.05, 12, 3, 1, 4, 1);
      for (let j = 0; j < 4; j++) {
        let X = s * (31 + j * 9),
          Z = 22 + j * 14;
        L.pot(X, Z, 6);
        L.tree(X, Z + 4, 7);
        B(X, L.level(X, Z), Z, 0.42, 9, 0.42, 0x868e91);
        B(X, L.level(X, Z) + 8.3, Z, 0.66, 2.1, 0.66, 0xfff7dd);
      }
    }
    for (let j = -20; j <= 20; j++) {
      const X = j * 2.5;
      if (abs(X) < 5) continue;
      B(X, L.level(X, 16), 16, 0.43, 0.63, 0.43, 0x949597);
      B(X, L.level(X, 16) + 0.56, 16, 0.45, 0.093, 0.45, 0xe6ded3);
    }
    for (let j = 0; j < 5; j++) L.pot(-21, 23 + j * 2, 5);
    for (let j = 0; j < 4; j++) {
      const R = 2.2 - j * 0.42;
      for (let k = 0; k < 16; k++)
        B(
          -21 + cos((k * PI) / 8) * R,
          j * 0.85 + 0.85,
          27 + sin((k * PI) / 8) * R,
          0.8,
          0.86,
          0.8,
          0x456c2b,
          (k * PI) / 8,
          j % 2 ? 0xffb036 : 0xcb263e,
        );
    }
    L.sign('进站口　 ENTRANCE', 32, 4.37, 4.1, 10, 1.25, '#11538e');
    L.sign('出站口　 EXIT', -32, 4.37, 4.1, 10, 1.25, '#11538e');
  } else {
    L.glazing(0, 0.15, 0.08, 60, 8.89, 32, 5, 0x7b8a98, 0x334553);
    for (let j = -6; j <= 6; j++) B(j * 5, -1, 0.35, 0.93, 10.3, 0.86, 0xcfc4ab);
    for (let j = -14; j <= 14; j++) B(j * 2.2, 9, 0.21, 2.17, 2.49, 0.49, 0xe0ddcf);
    B(0, 11.51, -9, 65.7, 0.26, 20, 0xf4f2e8);
    for (let side of [-1, 1]) {
      L.shell(side * 45, -10, 25, 20, 5.7, 0xece6d9);
      B(side * 45, 5.36, 0.28, 25, 0.34, 0.75, 0x266da7);
      L.glazing(side * 45, 0.31, 0.08, 22, 3.43, 14, 2);
      L.sign(side === 1 ? '售　票　厅' : '行 包 营 业 厅', side * 45, 6.82, 0.08, 10, 2.16, null, '#e0392e');
    }
    for (let [u, h, v, k] of [
      [-6, 7.5, 14, 5.18],
      [14, 5.18, 25, 7.15],
    ]) {
      for (let j = 0; j < 9; j++) L.beam([u, h, 1 + j * 0.84], [v, k, 1 + j * 0.84], 0.86, 0xd5e4e3);
      L.beam([u, h, 8.4], [v, k, 8.4], 0.91, 0x1d68ad);
      L.beam([u, h + 0.47, 8.45], [v, k + 0.47, 8.45], 0.115, 0x6ac1ec);
    }
    for (let j of [-4, 13, 23]) B(j, -0.45, 7, 0.39, 6.73, 0.39, 0x7f9fb3);
    L.sign('候　车　厅', 8, 4.05, 1.29, 9, 1.26, '#0f5894');
    for (let j = -38; j <= 38; j++)
      if (abs(j) > 7 && abs(j) < 29) {
        const u = j * 1.28,
          y = L.level(u, 17);
        B(u, y, 17, 0.078, 1.06, 0.078, 0x7e858a);
        B(u, y + 1, 17, 1.31, 0.072, 0.07, 0x8a9397);
        for (let k = 0; k < 5; k++) B(u + k * 0.25, y, 17, 0.033, 0.85, 0.035, 0xb7babb);
      }
    for (let u of [-46, -35, 32, 47]) {
      L.tree(u, 22, 10);
      L.pot(u, 21);
    }
  }
  for (let j = -1; j <= 1; j++) {
    let X = j * (i ? 11.5 : 10.5);
    B(X, H, -1, 0.14, 2, 0.19, 0x8a8380);
    L.sign((i ? '岐山站' : '蔡家坡')[j + 1], X, H + (i ? 3.72 : 2.56), i ? 6.13 : -0.9, i ? 5.9 : 4.6, i ? 6 : 4.9);
  }
  for (let j = -5; j <= 5; j++) {
    const u = j * 3.45 + (i ? 0 : 8);
    L.glazing(u, -0.47, F + 1.17, 3.32, 3.68, 3, 2, 0x748c9c);
    B(u, 1.11, F + 1.29, 3.3, 0.105, 0.05, 0xd9492c);
  }
  for (let j of [-3, -2, 2, 3, 4]) taxi(L, j * 5.6, i ? 58 : 30, 0.05);
  for (let j of [-1, 1]) L.people(j * 13, 24, 5, 16);
  L.finish();
}
stations.forEach(stationHall);

function storefront(L) {
  const { w, d, h, index: i, n } = L,
    z = d / 2,
    k = i % 7,
    B = L.block.bind(L),
    bg = ['#b22019', '#006886', '#e1a027', '#7a2022', '#363a43', '#a92637', '#13624b'][k];
  const cladding = pick([0xd6c5ae, 0xebdfd4, 0xded7c8, 0xdabeb0, 0xf1e9db, 0xc2b2a2]);
  const wall = n === '百褶' ? 0xb26b42 : cladding;
  L.shell(0, 0, w, d, h, wall);
  B(0, -0.25, z + 1, w, 0.5, 2, 0xb9b2a6);
  L.glazing(0, 0.23, z + 0.15, w - 0.6, 2.74, max(4, round(w / 1.34)), 1, 0xb2b8b0, 0x323638);
  B(0, 2.39, z + 0.25, w, 0.09, 0.1, 0xc7c7bc);
  for (let j of [-1, 1]) {
    B(j * (w / 2 - 0.22), -0.2, z + 0.19, 0.38, 3.7, 0.38, 0x86756a);
    B(j * 0.14, 0.92, z + 0.29, 0.049, 0.6, 0.08, 0xd1c9a6);
    B(j * w * 0.27, 1.52, z + 0.23, w * 0.11, 0.59, 0.019, j < 0 ? 0xc4492b : 0xf2d08c);
  }
  B(0, 3, z + 0.26, w, 1.29, 0.6, 0x655c57);
  if (L.gongliu || n === '朝阳轮胎大全') {
    const color = /超市/.test(n)
      ? '#137154'
      : /诊所|卫生室/.test(n)
        ? '#126698'
        : /饭店|泡馍|面|食府/.test(n)
          ? '#ae261d'
          : bg;
    B(0, 3, z + 0.58, w - 0.045, 1.3, 0.08, Number.parseInt(color.slice(1), 16));
    L.sign(n, 0, 3.67, z + 0.636, min(w - 0.36, n.length * 1.73), 1.28, color, '#fff3cf');
    for (let s of [-1, 1]) B(s * (w * 0.5 - 0.58), 3.35, z + 0.63, 0.48, 0.51, 0.06, 0xf5cd75, PI / 4);
  } else L.sign(n, 0, 3.67, z + 0.577, w - 0.08, 1.26, bg, k === 2 ? '#5b2518' : '#fff8dd');
  B(0, 4.31, z + 0.3, w, 0.16, 0.85, 0xd8cec2);
  if (i % 3 !== 1) {
    const canopy = [0x9b3032, 0x344b5a, 0xaf3a27, 0x1a795e][i % 4];
    for (let j = 0; j < 5; j++) B(0, 2.94 - j * 0.1, z + 0.52 + j * 0.29, w - 0.33, 0.147, 0.36, canopy);
    B(0, 2.39, z + 1.74, w - 0.33, 0.22, 0.08, canopy);
    for (let j = 0; j < 10; j++) B(((j - 4.5) * w) / 10, 2.46, z + 1.788, 0.16, 0.07, 0.025, 0xffdeb4);
  }
  const floors = round((h - 4.2) / 3.22);
  if (n === '意尔康' || n === '金三角家电') {
    L.glazing(0, 4.51, z + 0.148, w - 0.55, h - 4.7, 7, floors * 2, 0x7098a8, 0x37535b);
    B(0, 4.56, z + 0.26, 0.41, h - 4.74, 0.48, 0xb45b39);
  } else L.windows(0, 5, z + 0.025, w - 0.7, max(2, round(w / 3.25)), floors);
  if (i % 5 === 1 && /服饰|女装|童装/.test(n)) {
    for (let j = 0; j < 3; j++)
      L.sign(['服', '饰', '城'][j], w * 0.4, 7.6 - j * 0.89, z + 1, 0.92, 0.91, '#98281d', '#fff1a1');
  }
  B(0, h + 0.1, 0, w * 0.4, 1.4, d * 0.47, 0xbdb7ac);
  if (L.gongliu || n === '朝阳轮胎大全') villageShopDetails(L);
  if (i % 2 === 0) {
    L.paving(0, z + 2.1, w, 4.3, 0xf4d5c3, 0.115);
    if (!L.gongliu) L.tree(-w * 0.31, z + 3, 6 + random() * 3);
  }
}
function civicBuilding(L) {
  const {
      p: { n },
      type,
      w,
      d,
      h,
    } = L,
    z = d / 2,
    B = L.block.bind(L);
  const hospital = type === 'hospital',
    bus = type === 'bus',
    court = type === 'court',
    bank = type === 'bank';
  L.shell(0, 0, w, d, h, bus ? 0xe4d3bd : court ? 0xd4c5ae : 0xd8d5ca);
  L.paving(0, z + 4, w + 2, 10);
  const levels = max(1, floor((h - 4) / 3.4));
  L.windows(0, 5, z + 0.03, w - 2, round(w / 3.87), levels, (h - 5) / levels, 1);
  L.glazing(0, -0.5, z + 0.18, w - 1, 4.4, round(w / 2.1), 2);
  const mid = w * (bus ? 0.22 : 0.32),
    X = bus ? w * 0.14 : 0;
  if (!bank) {
    B(X, -0.4, z + 1, mid, h + 0.38, 3.66, 0xe9e7de);
    L.glazing(X, 0, z + 2.86, mid - 1, h - 1, round(mid / 2.3), levels * 2 + 2, 0xb1bfca);
    B(X, 4.55, z + 4, mid + 2, 0.43, 6, 0xaaa299);
    for (let s of [-1, 1]) B(X + s * (mid / 2 - 0.3), 0, z + 6, 0.68, 4.6, 0.68, 0xe2ded1);
    if (court) for (let j = -3; j <= 3; j++) B(j * 4.5, 4.85, z + 4.7, 0.94, h - 5, 0.94, 0xf2ebd6);
  }
  if (bus) {
    B(-20, -0.3, z + 1.61, 8, h + 2, 3.43, 0xe8e6dc);
    for (let [j, t] of [...'蔡家坡汽车站'].entries()) L.sign(t, -20, h - 1.1 - j * 2.46, z + 3.46, 2.45, 2.65);
    L.sign('蔡家坡汽车客运站', 9, 4.14, z + 3.13, 19, 1.27, '#ad2927');
    L.paving(0, -47, 91, 69);
    for (let j = 0; j < 9; j++) taxi(L, (j - 4) * 8, -45, 1.14, true);
    for (let j of [-35, -26, 27, 36]) taxi(L, j, z + 11, 0.18);
    for (let j of [-35, -9, 18, 30]) L.tree(j, z + 7);
    B(-7, 0, z + 8, 5.8, 2.4, 0.19, 0x543a30);
    B(-7, 2.4, z + 8, 7, 0.25, 1.5, 0x753327);
    L.sign('蔡家坡汽车站', -7, 1.53, z + 8.12, 5.54, 1.22, '#20687c');
  } else if (bank || type === 'store') {
    const bankRed = n.includes('中国银行') || n.includes('工商');
    L.sign(
      n,
      0,
      3.86,
      z + 0.35,
      min(w, n.length * 2.72),
      2,
      bankRed ? '#f6f3ed' : n.includes('建设') ? '#1e508f' : '#136755',
      bankRed ? '#98201f' : '#fff',
    );
    if (bank) L.sign('24h　自助银行', -w * 0.31, 2.07, z + 0.36, 4.3, 0.61, '#215a68');
  } else {
    L.sign(n.split('').join(' '), 0, h + 2, z + 3.1, min(w * 0.87, n.length * 3.5), 3.37);
    L.sign(hospital ? '门 诊 大 厅' : n, X, 4, z + 3.14, min(mid + 1, 22), 1.2, hospital ? '#016da0' : '#993229');
    if (hospital) {
      B(0, h + 3.5, 0, 1.3, 5, 0.67, 0xd32224);
      B(0, h + 5.36, 0, 5, 1.32, 0.68, 0xd32224);
    }
    for (let s of [-1, 1]) {
      L.pot(s * w * 0.34, z + 6, 6);
      L.tree(s * w * 0.42, z + 5);
    }
  }
  L.people(0, z + 7, bus ? 8 : 3, w * 0.52);
}
function shopping(L) {
  const {
      p: { n },
      type,
      h,
      w,
      d,
    } = L,
    B = L.block.bind(L),
    z = d / 2;
  let mall = type === 'mall',
    film = type === 'cinema',
    C = mall ? 0xb39371 : 0xbdb9ab;
  const H = h;
  L.shell(0, 0, w, d, H, C);
  L.paving(0, z + 6, w + 5, 14);
  L.glazing(0, 0.12, z + 0.21, w - 1, H - 1, round(w / 2.3), round(H / 2.2), 0x9faebe, 0x496273);
  for (let j = -4; j <= 4; j++) B((j * (w - 2)) / 8, -0.5, z + 0.32, 1.1, H + 0.4, 1, 0xe6e2d6);
  B(0, 4.49, z + 2, w * 0.88, 0.49, 5, 0x606667);
  for (let j = -2; j <= 2; j++) L.glazing(j * 3.64, 0, z + 0.91, 3.52, 4, 3, 2, 0x7c838b);
  {
    if (mall || film) {
      B(-0.27 * w, 5.37, z + 1, 0.32 * w, H - 5, 1.6, 0x4c3834);
      L.sign(
        film ? '盛世国际影城' : '时代天街',
        -0.27 * w,
        H * 0.69,
        z + 1.86,
        w * 0.303,
        4.18,
        '#712827',
        '#ffe7b4',
      );
      for (let j = 0; j < 4; j++) {
        const x = w * (0.132 + j * 0.082);
        B(x, 6, z + 1, w * 0.074, H - 8, 1.76, [0xb4774e, 0xbb3927, 0x183d55, 0xce9747][j]);
        L.sign(
          (film ? ['电影', '巨幕', '光影', '热映'] : ['潮流', '美食', '生活', '时尚'])[j],
          x,
          H * 0.58,
          z + 1.91,
          w * 0.06,
          3.1,
          null,
          '#ffefcb',
        );
      }
    }
    L.sign(n.split('').join(' '), 0, h + 2.77, z + 0.4, min(44, w * 0.65), 5.2);
    L.sign(n, 0, 6.1, z + 0.95, min(14, w * 0.34), 1.9, '#743129');
  }
  for (let j of [-1, 1]) {
    L.pot(j * w * 0.32, z + 8, 6);
    L.tree(j * w * 0.45, z + 8);
  }
  L.people(0, z + 8, 6, w * 0.53);
}
function petrol(L) {
  const {
      p: { n },
      w,
      d,
    } = L,
    B = L.block.bind(L),
    shell = n.includes('壳牌');
  const color = shell ? 0xfab823 : 0xc42721;
  L.paving(0, 2, w + 5, d + 11, 0xced0d2);
  if (L.p === eastFuel.p) {
    L.paving(0, 36, 46, 23, 0xd4d2ce, 0.088);
    L.paving(-32, 10, 16, 16, 0xcbcbd0, 0.087);
    // Yellow guide stripes lead from the forecourt to the spaces between pumps.
    for (let s of [-1, 1]) {
      for (let x of [3.5, 8.5]) L.paving(x * s, 6, 0.15, 19, 0xffc33c, 0.135);
      for (let j = 0; j < 3; j++) L.paving(6 * s, 20 + j * 4, 0.18, 2.35, 0xfff3c8, 0.14);
    }
  }
  L.shell(0, -15, 34, 6, 5.3, 0xd8d5cb);
  L.glazing(0, 0.2, -11.89, 31, 3.7, 16, 1);
  L.sign('便　利　店', 0, 4.59, -11.75, 9, 1, '#b12620');
  B(0, 6.15, 3, 37, 1.3, 19, color);
  B(0, 6, 3, 37.1, 0.18, 19.1, 0xf7d968);
  L.sign(n, -6.5, 6.84, 12.52, 21, 1.18, shell ? '#e7ad21' : '#c1291c');
  for (let x of [-12, 0, 12])
    for (let z of [-1, 7]) {
      const y = L.level(x, z);
      B(x, y - 0.18, z, 1.6, 0.47, 5, 0x938d89);
      B(x, y, z - 0.72, 0.62, 6.4 - y, 0.62, 0xb4b4ae);
      B(x, y + 0.2, z + 0.5, 1.3, 2.15, 0.88, 0xedece3);
      B(x, y + 0.2, z + 0.5, 1.33, 0.81, 0.9, color);
      L.sign('92　95', x, y + 1.68, z + 0.96, 1.25, 0.44, '#174452');
      L.solid(x, z, 1.7, 4.5, 6);
    }
  B(19, -2, 15, 3.3, 11, 0.59, color);
  for (let j = 0; j < 3; j++)
    L.sign(['加油站', '92 #', '95 #'][j], 19, 8 - j * 1.5, 15.34, 3.23, 1.2, j ? '#212935' : '#be2523');
}

// Han-style gates, shop houses and an internal canal. The forecourt is open to vehicles.
function waterTown(L) {
  const B = L.block.bind(L),
    brick = 0xa63b27,
    tile = 0x363b40,
    cream = 0xe4d7be;
  function eaves(x, y, z, w, d) {
    const base = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([s, t]) => [x + (s * w) / 2, y + 0.22, z + (t * d) / 2]);
    let ridge = base.map(([u, v, k]) => [x + (u - x) * 0.72, y + 1.95, z + (k - z) * 0.14]);
    for (let j = 0; j < 4; j++) {
      let k = (j + 1) % 4;
      L.b.quad(base[j], base[k], ridge[k], ridge[j], tile);
      L.beam(base[j], ridge[j], 0.27, 0x56585a);
      L.beam(base[j], base[k], 0.26, 0x595452);
      let [u, v, h] = base[j];
      L.beam([u, v, h], [u + (u - x) * 0.105, y + 0.85, h + (h - z) * 0.14], 0.23, tile);
    }
    B(x, y + 1.95, z, w * 0.76, 0.36, d * 0.16, 0x464643);
    B(x, y - 0.04, z, w - 0.8, 0.2, d - 0.8, 0x80331f);
  }
  function lantern(x, y, z, r = 0.52) {
    B(x, y - 0.78, z, 0.11, 1.77, 0.11, 0xe0a331);
    for (let j = -2; j <= 2; j++) {
      let size = r * (2.08 - j * j * 0.17);
      B(x, y + j * r * 0.46, z, size, r * 0.5, size, 0xcb2619, PI / 4, 0xe64920);
    }
    B(x, y - 1.3 * r, z, 0.44, 0.16, 0.44, 0xffab35);
  }
  L.paving(0, 78, 208, 67, 0xf3e5cc);
  for (let s of [-1, 1]) {
    const x = s * 16.3,
      z = 72;
    L.shell(x, z, 12, 12, 4.3, 0x94897a);
    B(x, 4, z, 10.2, 7.6, 10.2, cream);
    B(x, 5, z, 10.5, 4.57, 10.53, brick);
    for (let j of [-1, 1]) B(x + j * 4.8, 3.7, z + 5.3, 0.91, 9.7, 0.68, 0x6b2a20);
    B(x, 11, z, 9.9, 4.45, 9.9, 0xb74325);
    eaves(x, 10.3, z, 15.6, 15.6);
    eaves(x, 14.8, z, 14, 14);
    for (let j of [-1, 1]) lantern(x + j * 4, 9, z + 6);
    for (let i = 0; i < 5; i++) B(x - 4 + i * 2, 12.24, z + 5, 1.25, 2.16, 0.34, 0x532c20);
    L.pot(s * 26, 81, 9);
    for (let i = 0; i < 8; i++) {
      L.tree(s * (32 + i * 8), 79 + random() * 7, 8.5);
      L.tree(s * 64, i * 16 - 70, 10);
    }
  }
  for (let u of [-9, 9]) B(u, -1, 72, 1.21, 11.15, 1.6, brick);
  B(0, 7.6, 72, 21.8, 2.55, 6, brick);
  eaves(0, 10.1, 72, 25, 9.2);
  L.sign('水 城 · 三 国 小 镇', 0, 8.95, 75.18, 15.3, 2.46, '#422a21', '#f8cc7b');
  for (let i of [-8, -5, 5, 8]) lantern(i, 6.78, 74, 0.63);
  for (let i = 0; i < 8; i++) {
    B(-27 + i * 1.32, 0, 96, 2.37, 2.4 + sin(i * 0.6) * 1.4, 3.4, 0xc7b898, i * 0.24);
  }
  L.sign('三国小镇', -22.6, 1.96, 98.14, 8.8, 1.81);
  const canal = new Batch();
  for (let z = -87; z < 37; z += 4) {
    const pt = (x, v) => [x, L.level(x, v) + 0.13, v];
    canal.quad(pt(-7, z), pt(7, z), pt(7, z + 4), pt(-7, z + 4), 0xffffff);
    for (let s of [-1, 1]) {
      let y = L.level(s * 7, z);
      B(s * 7.1, y - 0.58, z + 2, 0.66, 1.09, 4.1, 0x887d70);
      if (abs(z + 27) < 6 || abs(z - 20) < 5) continue;
      B(s * 7.33, y + 0.36, z, 0.28, 1.08, 0.28, 0x682e22);
      B(s * 7.33, y + 1.31, z + 2, 0.13, 0.16, 4.2, 0x6e342a);
    }
  }
  canal.finish(waterMat, L.o, false);
  for (let z of [-58, -4, 31]) L.solid(0, z, 14, z === 31 ? 13 : z === -4 ? 39 : 51, 1.8);
  for (let z of [-26, 20]) {
    B(0, 0.05, z, 15, 0.31, 7, 0xa78c72);
    for (let i of [-1, 1]) B(0, 1.12, z + i * 3.35, 14, 0.16, 0.23, 0x673627);
  }
  for (let s of [-1, 1]) {
    L.paving(s * 14, -22, 13, 142, 0xbfb6a9);
    for (let j = 0; j < 9; j++) {
      const x = s * 31,
        z = j * 15 - 81,
        H = j % 3 === 0 ? 10 : 7.8;
      L.shell(x, z, 19, 14, H, cream);
      for (let k = -2; k <= 2; k++) {
        B(x - s * 9.6, -1, z + k * 2.9, 0.56, H + 1, 0.42, brick);
        B(x - s * 9.56, 1, z + k * 2.85 + 1.2, 0.43, 4, 2, 0x553328);
      }
      eaves(x, H, z, 22, 15);
      eaves(x, 4.05, z, 22, 15);
      lantern(x - s * 10.27, 3.04, z + 4);
    }
    for (let j = 0; j < 6; j++) {
      let z = j * 23 - 75;
      L.shell(s * 96, z, 52, 21, 7.8, cream);
      eaves(s * 96, 7.8, z, 56, 22);
    }
    L.people(s * 14, 4, 8, 64, PI / 2);
  }
  L.people(0, 91, 12, 30);
}
function stadium(L) {
  const B = L.block.bind(L);
  for (let k = 0; k < 96; k++) {
    function p(i, r) {
      let a = (i * TAU) / 96,
        x = cos(a) * r,
        z = sin(a) * r + (sin(a) >= 0 ? 41 : -41);
      return [x, L.level(x, z) + 0.14, z];
    }
    for (let r = 42; r < 50; r += 1) {
      L.b.quad(p(k, r), p(k + 1, r), p(k + 1, r + 0.94), p(k, r + 0.94), 0xb85b3e);
      L.b.quad(p(k, r + 0.94), p(k + 1, r + 0.94), p(k + 1, r + 1), p(k, r + 1), 0xffffff);
    }
  }
  for (let i = -6; i <= 6; i++)
    for (let j = -12; j <= 12; j++) {
      let x = i * 5,
        z = j * 5,
        y = L.level(x, z);
      B(x, y - 0.5, z, 5.04, 0.61, 5.04, j % 2 ? 0x639043 : 0x6d9c4d);
    }
  for (let s of [-1, 1]) {
    L.shell(76 * s, 0, 30, 116, 8, 0xb2ada5);
    for (let j = 0; j < 10; j++) B((54 + 1.35 * j) * s, 0, 0, 1.4, 2 + j * 0.83, 116, j % 2 ? 0x5698ae : 0x5fa9be);
    B(71 * s, 15, 0, 38, 1.23, 122, 0xe0e8e7);
    for (let j = -5; j <= 5; j++) B(84 * s, 0, j * 11, 1, 15, 1, 0x939da0);
    for (let t of [-1, 1]) {
      B(66 * s, 0, 80 * t, 0.56, 32, 0.56, 0x8b9394);
      B(66 * s, 29, 80 * t, 6, 3, 0.85, 0xe1e5dc);
    }
  }
  for (let s of [-1, 1]) B(s * 16, -1, 101, 1.1, 8, 1.1, 0xc6b99d);
  B(0, 6.94, 101, 36, 1.08, 1.13, 0x727f85);
  L.sign('蔡家坡文体中心', 0, 8.94, 101.61, 26, 3.06);
  L.people(0, 106, 9, 38);
}
for (let m of districtsPlan) {
  if (['school', 'civic', 'hotel', 'villageHall'].includes(m.type)) m.parts = [];
  const L = new Precinct(m, m.type === 'shop' ? 490 : 1480);
  if (m.type === 'shop') storefront(L);
  else if (m.type === 'town') waterTown(L);
  else if (m.type === 'fuel') petrol(L);
  else if (m.type === 'sports') stadium(L);
  else if (m === gongSchool) gongCampus(L);
  else if (m === gongYard || m === inspection) gongMotoring(L);
  else if (m.type === 'school') campus(L);
  else if (m.type === 'hotel') hotelFacade(L);
  else if (m.type === 'civic' || m.type === 'villageHall') offices(L);
  else if (['cinema', 'mall', 'exhibit', 'market'].includes(m.type)) shopping(L);
  else civicBuilding(L);
  L.finish();
}
// Main span and inclined twin ribs on the East 4th Road crossing.
{
  const r = roadById.get(789257698),
    origin = r.at(0);
  const L = new Precinct({ x: origin.x, z: origin.z, a: 0, y: origin.y }, 2600);
  const point = (u, v, h = 0) => {
    const p = r.at(u);
    return [p.x - L.x + v + 6.38, p.y - L.y + h, p.z - L.z];
  };
  for (let s of [-1, 1]) {
    const arch = (j, dy = 0) => {
      let f = 4 * j * (1 - j);
      return point(344 + j * 180, s * (13.9 - f * 4.3), 0.4 + f * 38 + dy);
    };
    for (let j = 0; j < 36; j++) {
      let u = j / 36,
        v = (j + 1) / 36;
      L.beam(arch(u), arch(v), 1.56, 0xe6e9e4);
      L.beam(arch(u, 1.35), arch(v, 1.35), 0.42, 0xc8d1d5);
      if (j % 2 && j > 1 && j < 35) L.beam(arch(u), point(344 + u * 180, s * 13.75), 0.142, 0x536572);
      if (s === 1 && j % 4 === 2 && j >= 6 && j <= 30) {
        let A = arch(u);
        L.beam(A, [A[0] - 2 * (13.9 - 4.3 * 4 * u * (1 - u)), A[1], A[2]], 0.86, 0xe2e3de);
      }
    }
    for (let j = 120; j < 650; j += 30) {
      const a = point(j, s * 16.46, 0.1),
        b = point(j, s * 16.46, 10.8),
        c = point(j, s * 13, 11.4);
      L.beam(a, b, 0.22, 0x657885);
      L.beam(b, c, 0.19, 0x73838b);
      L.block(c[0], c[1] - 0.2, c[2], 1.45, 0.23, 0.5, 0x444b50);
    }
    for (let j of [340, 528]) {
      const [x, y, z] = point(j, 12 * s);
      L.block(x, y - 14, z, 4, 14, 5, 0xb3aba2);
    }
  }
  L.finish();
}
