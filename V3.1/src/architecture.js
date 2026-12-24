// Landmark footprints in the local survey grid.

// Secondary wings use the same grid as the map, with a separate local elevation
// for gatehouses and long campuses on a slope.
function wing(L, x, z, a, draw) {
  const unit = new Precinct({ ...localPoint(L, x, z), a: L.a + a, parts: L.parts }, L.o.userData.range);
  draw(unit);
  unit.finish();
}
function backAndEnds(L, x, z, w, d, base, levels, dy, step = 3.7) {
  // Inset side and rear windows. A quad per pane avoids thousands of boxes.
  for (let j = 0; j < levels; j++) {
    const y = base + j * dy + 0.83;
    for (let face of [-1, 0, 1]) {
      const length = face === 0 ? w : d,
        N = max(1, floor(length / step)),
        unit = length / N;
      const point = (t, h) =>
        face === 0 ? [x + t, y + h, z - d / 2 - 0.054] : [x + face * (w / 2 + 0.054), y + h, z + t];
      for (let i = 0; i < N; i++) {
        const X = unit * (i + 0.5 - N / 2);
        const pane = (width, low, high, color, b) =>
          b.quad(point(X - width, low), point(X + width, low), point(X + width, high), point(X - width, high), color);
        pane(unit * 0.296, 0, dy * 0.54, (i * 31 + j) % 9 ? 0x99b7c8 : 0xe6dbbc, L.panes);
        L.beam(point(X - unit * 0.33, 0), point(X + unit * 0.33, 0), 0.12, 0xe6dcc7);
      }
    }
  }
}
function parapet(L, x, z, w, d, y, trim) {
  const B = L.block.bind(L);
  for (let s of [-1, 1]) {
    B(x + s * w * 0.5, y, z, 0.36, 0.73, d, trim);
    B(x, y, z + s * d * 0.5, w + 0.3, 0.75, 0.31, trim);
  }
  B(x + w * 0.29, y, z - 1, 5, 2.7, 4.4, trim);
  B(x + w * 0.29, y + 2.69, z - 1, 5.36, 0.28, 4.9, 0xe0ded2);
  for (let i = 0; i < 3; i++) {
    B(x - w * 0.3 + i * 1.85, y + 0.28, z, 1.44, 0.84, 1.32, 0xc2c5be);
    B(x - w * 0.3 + i * 1.85, y + 1.13, z, 0.94, 0.04, 0.88, 0x4a4d50);
  }
}
function stoneSteps(L, x, z, w, h, count) {
  const B = L.block.bind(L);
  for (let j = 0; j < count; j++) {
    const y = h - j * 0.15;
    B(x, y - 1.25, z + 0.36 * j, w + 0.42 * j, 1.25, 0.41, 0x615e5b, 0, 0xbcb3a5);
    B(x, y - 0.025, z + 0.36 * j + 0.2, w + 0.42 * j, 0.033, 0.04, 0xd7cfc3);
  }
}
function schoolRow(L, x, z, w, d, levels, accent, atrium = false) {
  const B = L.block.bind(L),
    dy = 3.65,
    y = L.level(x, z),
    h = levels * dy + y + 0.36,
    front = z + d / 2;
  L.shell(x, z, w, d, h, 0xe3d8c4, y - 2.4);
  backAndEnds(L, x, z, w, d, y, levels, dy, 4.85);
  const count = round(w / 4.45),
    step = w / count;
  for (let j = 0; j < levels; j++) {
    const Y = y + j * dy;
    B(x, Y - 0.18, front + 0.48, w + 0.84, 0.33, 2.68, 0xf1e6d2);
    B(x, Y + dy - 0.33, front + 0.32, w, 0.15, 1.89, 0x776b5b);
    B(x, Y + 0.34, front + 0.039, w, dy - 0.74, 0.069, 0xac9682);
    for (let i = 0; i < count; i++) {
      const X = x + (i + 0.5 - count / 2) * step;
      L.glazing(X, Y + 0.92, front + 0.1, step * 0.71, 1.96, 2, 1, 0xc9e2ed, 0xe4ddd2);
      B(X, Y + 2.25, front + 0.16, step * 0.71, 0.08, 0.1, 0xd5d1be);
    }
    if (j > 0) {
      B(x, Y, front + 1.65, w, 0.87, 0.23, accent);
      B(x, Y + 1.04, front + 1.65, w, 0.072, 0.12, 0x576067);
      for (let i = 0; i < count; i++) B(x + i * step - w * 0.5, Y + 0.8, front + 1.64, 0.069, 0.32, 0.07, 0x555756);
    }
  }
  for (let i = 0; i <= count; i++)
    B(
      x + (i - count * 0.5) * step,
      y - 1.2,
      front + 1.51,
      0.38,
      h - y + 1.2,
      0.48,
      i === 0 || i === count ? accent : 0xede2d3,
    );
  B(x, h - 0.29, z + 0.6, w + 0.99, 0.44, d + 3.53, accent);
  parapet(L, x, z, w, d, h + 0.19, accent);
  if (atrium) {
    const span = min(13, w * 0.25);
    B(x, y - 1, front + 1.62, span, levels * dy + 1.9, 3.21, accent);
    L.solid(x, front + 1.6, span, 3.2, h);
    L.glazing(x, y + dy, front + 3.28, span - 0.21, h - y - dy, 11, (levels - 1) * 3, 0x6b92d7, 0xadb4ae);
    L.glazing(x, y, front + 3.28, span * 0.82, 3.13, 6, 2, 0xb5b5ad, 0x674b37);
    B(x, y + 3.26, front + 3.86, span + 2, 0.52, 3, accent);
    B(x, h + 0.29, front + 1.85, span + 0.7, 0.58, 3.52, 0xf3dbb8);
  }
}
function perimeter(L, ax, az, bx, bz) {
  let len = hypot(bx - ax, bz - az),
    a = atan2(bz - az, bx - ax),
    n = Math.ceil(len / 4.9);
  const B = L.block.bind(L);
  L.solid((ax + bx) / 2, (az + bz) / 2, len, 0.32, 2.2, a);
  for (let i = 0; i < n; i++) {
    const p = (t) => [mix(ax, bx, (i + t) / n), mix(az, bz, (i + t) / n)];
    let [x, z] = p(0.5),
      y = L.level(x, z),
      s = len / n;
    B(x, y - 0.55, z, s + 0.035, 1.11, 0.32, 0x84786b, a);
    B(x, y + 1.89, z, s, 0.08, 0.095, 0x424d50, a);
    const [X, Z] = p(0);
    B(X, y - 0.35, Z, 0.4, 2.5, 0.39, 0x9b6b52, a);
    B(X, y + 2.14, Z, 0.51, 0.12, 0.51, 0xe8e0cf, a);
    for (let k = 1; k < 13; k++) {
      const [u, v] = p(k / 13);
      B(u, y + 0.54, v, 0.037, 1.49, 0.048, 0x515659, a);
    }
  }
}
function schoolGate(G, n, style) {
  const B = G.block.bind(G),
    first = style === 1,
    second = style === 2;
  const tile = first ? 0xb57350 : second ? 0xc88953 : 0xb5a08a;
  G.paving(0, 1, 36, 15, first ? 0xe2bcaa : 0xfcf2e5);
  G.shell(12, -1.6, 7, 5, 3.72, tile);
  G.glazing(12, 1.02, 0.97, 6, 2.15, 5, 1, 0xc6d6d9);
  B(12, 3.65, -1.5, 7.8, 0.43, 6.05, tile);
  for (let s of [-1, 1]) {
    let x = s * 7.6;
    B(x, -1, 0, 1.22, 5.1, 1.5, tile);
    B(x, 3.94, 0, 1.45, 0.26, 1.84, 0xe0d4be);
    B(x, -0.5, 0, 1.27, 1.62, 1.54, 0x635f5b);
    G.solid(x, 0, 1.22, 1.5, 4.2);
    G.tree(s * 18, -2, 7);
    G.pot(s * 11.1, 2.9, 4.5);
    for (let i = 0; i < 4; i++) {
      const X = s * (5.3 + i * 1.13);
      B(X, -0.28, 4.6, 0.19, 1.14, 0.19, 0xdb5b25);
      B(X, 0.46, 4.6, 0.2, 0.14, 0.2, 0xfff2d1);
      B(X, 0.12, 4.6, 0.31, 0.12, 0.31, 0x484746);
    }
  }
  // Concertina gate, folded back against the left pier.
  for (let i = 0; i < 8; i++) {
    let x = -6.93 + i * 0.49;
    B(x, 0.14, 0.85, 0.078, 1.48, 0.1, 0x888683);
    B(x, 0.11, 0.85, 0.14, 0.17, 0.25, 0x373330);
    for (let s of [0, 1]) G.beam([x, 0.24 + 1.2 * s, 0.85], [x + 0.49, 1.44 - 1.2 * s, 0.85], 0.065, 0xc9c9c7);
  }
  if (first) {
    B(-8.75, -0.6, 0, 4.12, 10.91, 2.35, tile);
    B(-8.75, -0.6, 0, 4.21, 2.49, 2.4, 0x83817e);
    for (let j = 0; j < 11; j++) B(-8.75, 1.91 + j * 0.78, 1.184, 4.12, 0.027, 0.025, 0x674433);
    for (let i = 0; i < 7; i++) G.sign(n[i], -8.34, 7.56 - i * 0.802, 1.255, 0.75, 0.79, null, '#ffe399');
    for (let [i, c] of [...'CAIJIAPODIYIXIAOXUE'].entries())
      G.sign(c, -9.38, 7.65 - 0.285 * i, 1.25, 0.19, 0.29, null, '#ffde92');
    B(-8.75, 8.11, 1.19, 2.46, 2.15, 0.16, 0x234c7d);
    for (let i = 0; i < 12; i++) {
      let a = (i * PI) / 6;
      G.beam(
        [-8.75 + 0.78 * sin(a), 9.18 + 0.78 * cos(a), 1.32],
        [-8.75 + 0.93 * sin(a), 9.18 + 0.93 * cos(a), 1.32],
        0.084,
        0xffe8ba,
      );
    }
    G.beam([-8.75, 9.18, 1.35], [-8.15, 9.55, 1.35], 0.09, 0xfff9eb);
    G.beam([-8.75, 9.18, 1.35], [-9.09, 9.59, 1.35], 0.112, 0xfff9eb);
    G.solid(-8.75, 0, 4.12, 2.35, 10.31);
    B(7.72, 0.11, 0.74, 3.51, 5.65, 0.6, 0x685450);
    B(7.72, 3.29, 1.06, 3.37, 2.32, 0.11, 0x201f22);
    G.sign(n, 7.72, 2.05, 1.11, 3.21, 0.53, null, '#f2c69a');
  } else if (second) {
    G.sign(n, 11.6, 3.52, 1.57, 7.16, 0.83, '#914123', '#ffe2ae');
  } else {
    B(0, 4.13, 0, 18.2, 1.49, 1.85, 0x79392e);
    B(0, 5.6, 0, 19.3, 0.38, 2.73, 0xd8c8ab);
    G.sign(n, 0, 4.89, 0.976, 12.99, 1.3, null, '#ffe6ac');
    for (let s of [-1, 1]) B(s * 7.6, 0.25, 0, 0.7, 4.1, 1.64, 0x894137);
  }
  G.people(0.5, 3.42, 5, 12);
}
function ballCourt(L, x, z) {
  L.paving(x, z, 18, 32, 0x538c86, 0.138);
  L.paving(x, z, 15, 28, 0xca7153, 0.15);
  for (let s of [-1, 1]) {
    L.paving(x + s * 7.5, z, 0.12, 28, 0xffffff, 0.18);
    L.paving(x, z + s * 14, 15, 0.14, 0xffffff, 0.18);
    L.paving(x, z + s * 11, 5, 6, 0x578d82, 0.17);
    const y = L.level(x, z + s * 14);
    L.block(x, y, z + s * 14, 0.14, 3.65, 0.14, 0x285749);
    L.block(x, y + 3.1, z + s * 13.47, 0.12, 0.11, 1.18, 0x285749);
    L.block(x, y + 2.95, z + s * 12.89, 1.72, 1.12, 0.11, 0xcedeeb);
    L.block(x, y + 3.03, z + s * 12.58, 0.58, 0.062, 0.6, 0xe0632d);
  }
  L.paving(x, z, 15, 0.1, 0xffffff, 0.18);
}
function trackField(L, x, z) {
  // Two straights and two semicircles draped over the DEM. Keep stripes
  // independent of the football field so they survive steep viewing angles.
  const half = 36,
    r = 41;
  const pt = (u, v, h = 0.13) => [x + u, L.level(x + u, z + v) + h, z + v];
  const path = (i, w, h) => {
    let e = i % 68,
      s = e >= 34 ? -1 : 1;
    e %= 34;
    if (e < 22) return pt(s * cos((e * PI) / 22) * w, s * (half + w * sin((e * PI) / 22)), h);
    return pt(-s * w, s * half * (1 - (e - 22) / 6), h);
  };
  const ring = (w1, w2, c, h) => {
    for (let i = 0; i < 68; i++) L.b.quad(path(i, w1, h), path(i + 1, w1, h), path(i + 1, w2, h), path(i, w2, h), c);
  };
  for (let j = 0; j < r; j += 5) ring(j, min(r, j + 5), 0x659948, 0.137);
  ring(r, r + 8, 0xbd5944, 0.16);
  for (let i = 0; i <= 7; i++) ring(r + i * 1.14, r + i * 1.14 + 0.125, 0xffe5ce, 0.201);
  for (let i = -6; i < 6; i++)
    for (let j = -4; j < 4; j++) {
      const u = j * 8.5,
        v = i * 9;
      L.b.quad(
        pt(u, v, 0.18),
        pt(u + 8.5, v, 0.18),
        pt(u + 8.5, v + 9, 0.18),
        pt(u, v + 9, 0.18),
        i % 2 ? 0x4e893e : 0x639849,
      );
    }
  const line = (u, v, U, V) => {
    let N = Math.ceil(hypot(U - u, V - v) / 6);
    for (let i = 0; i < N; i++)
      L.beam(
        pt(mix(u, U, i / N), mix(v, V, i / N), 0.227),
        pt(mix(u, U, (i + 1) / N), mix(v, V, (i + 1) / N), 0.227),
        0.139,
        0xfffce3,
      );
  };
  for (let s of [-1, 1]) {
    line(-33, 52 * s, 33, 52 * s);
    line(33 * s, -52, 33 * s, 52);
    line(-20, 36 * s, 20, 36 * s);
    for (let t of [-1, 1]) {
      line(20 * t, 36 * s, 20 * t, 52 * s);
      L.beam(pt(3.65 * t, 52 * s), pt(3.65 * t, 52 * s, 2.65), 0.13, 0xfff8ef);
    }
    L.beam(pt(-3.65, 52 * s, 2.65), pt(3.65, 52 * s, 2.65), 0.13, 0xfff8ef);
  }
  line(-33, 0, 33, 0);
  for (let i = 0; i < 26; i++) {
    const a = (i * PI) / 13,
      b = ((i + 1) * PI) / 13;
    line(9 * cos(a), 9 * sin(a), 9 * cos(b), 9 * sin(b));
  }
}

function campus(L) {
  const B = L.block.bind(L),
    { id, n } = L.p;
  const gateAt = (x, z, a, k) => wing(L, x, z, a, (g) => schoolGate(g, n, k));
  const walkway = (x, z, w, d) => L.paving(x, z, w, d, 0xfff7e8, 0.081);
  if (id === 789257667) {
    trackField(L, 29, -78);
    walkway(29, -169, 146, 11);
    walkway(29, 15, 146, 12);
    for (let u of [-38, 95]) {
      walkway(u, 0, 10, 336);
      for (let i = -150; i <= 153; i += 15) L.tree(u + (u < 0 ? -8 : 8), i, 6.8 + random() * 3);
    }
    walkway(27, -183, 27, 28);
    walkway(71, 169, 24, 40);
    walkway(26, 161, 153, 10);
    for (let [x, z, w, d, levels] of [
      [-111, -128, 106, 29, 5],
      [-66, -73, 55, 15, 5],
      [-66, -26, 55, 14, 5],
      [-146, -56, 45, 36, 4],
      [-117, 5, 97, 30, 4],
      [-118, 67, 89, 12, 5],
      [-113, 113, 102, 14, 5],
      [-69, 156, 85, 15, 4],
      [155, -120, 52, 16, 6],
      [157, -73, 56, 16, 6],
      [154, -31, 34, 29, 4],
      [152, 12, 61, 12, 4],
      [150, 64, 53, 47, 3],
      [147, 156, 61, 16, 4],
    ])
      schoolRow(L, x, z, w, d, levels, x < 0 ? 0xb96343 : 0xd99968, d > 21);
    // Hall south of the track. Large-span blue roof seen on the satellite mosaic.
    L.shell(40, 116, 62, 42, 13.4, 0xc29d7e);
    backAndEnds(L, 40, 116, 62, 42, 1, 3, 3.95);
    L.glazing(40, 0.12, 137.11, 57, 10.9, 24, 4, 0xb2ddf5);
    for (let i = -10; i < 10; i++) {
      let t = i * 3.2;
      const p = (x, z) => [40 + x, 13.7 + 3.6 * (1 - (x / 32) ** 2), z];
      L.b.quad(p(t, 94), p(t + 3.2, 94), p(t + 3.2, 138), p(t, 138), i % 2 ? 0x87b3d1 : 0x74a3bf);
    }
    for (let i = 0; i < 5; i++) ballCourt(L, -10 + 20 * i, 44);
    for (let x of [-74, 156])
      for (let z of [-53, -6]) {
        const y = L.level(x, z);
        B(x, y + 3.65, z, 4, 0.62, 26, 0xd2bea7);
        for (let s of [-1, 1]) B(x + s * 1.91, y + 4.27, z, 0.19, 0.93, 26, 0xb77759);
      }
    for (let j = 0; j < 7; j++) B(-24 - j * 0.76, 1.32, -78, 0.83, 0.4 + j * 0.37, 62, j % 2 ? 0x6e999d : 0xd3d1c0);
    for (let [x, z, X, Z] of [
      [-185, -195, 9, -182],
      [45, -180, 186, -170],
      [186, -170, 186, 170],
      [186, 170, 89, 176],
      [53, 178, -185, 190],
      [-185, 190, -185, -195],
    ])
      perimeter(L, x, z, X, Z);
    gateAt(71, 177, -0.065, 0);
    gateAt(27, -181, PI + 0.068, 0);
    L.people(95, 67, 7, 84, PI / 2);
    L.people(28, 14, 6, 87);
  } else if (id === 1241295735) {
    // East First Road, west entrance. Three sides of a courtyard open to the road.
    for (let z of [-38, 38]) schoolRow(L, -37, z, 61, 16, 4, 0xd59270);
    wing(L, 5, 0, PI / 2, (g) => schoolRow(g, 0, 0, 91, 14, 5, 0xc6815f, true));
    walkway(-37, 0, 74, 53);
    walkway(17, 0, 7, 110);
    for (let j = 0; j < 2; j++) ballCourt(L, 35 + 21 * j, -20);
    ballCourt(L, 35, 19);
    ballCourt(L, 56, 19);
    for (let i of [-54, -40, -26, -12]) for (let s of [-1, 1]) L.tree(i, s * 19, 7);
    gateAt(-71, -9, PI / 2, 1);
    for (let s of [-1, 1]) {
      perimeter(L, -72, -9 + s * 16, -72, s * 59);
      perimeter(L, -72, 59 * s, 72, 59 * s);
    }
    perimeter(L, 72, -59, 72, 59);
  } else if (id === 1241276321) {
    wing(L, 0, -8, PI, (g) => {
      schoolRow(g, 0, 0, 66, 12, 4, 0xb47641, true);
      for (let [i, c] of [...n].entries()) g.sign(c, 0, 13.54 - i * 1.33, 9.54, 1.07, 1.2, null, '#fff1ac');
    });
    // Two side returns leave a clear sight line from the north wicket to the atrium.
    for (let s of [-1, 1]) wing(L, s * 24, -38, (PI / 2) * s, (g) => schoolRow(g, 0, 0, 34, 17, 4, 0xb87648));
    walkway(0, -37, 38, 54);
    walkway(23, 25, 100, 54);
    ballCourt(L, -15, 26);
    ballCourt(L, 9, 26);
    ballCourt(L, 33, 26);
    schoolRow(L, 63, 39, 35, 12, 3, 0xcd8951);
    gateAt(0, -62, PI, 2);
    for (let s of [-1, 1]) perimeter(L, 16 * s, -62, 37 * s, -62);
    for (let [x, z, X, Z] of [
      [-37, -62, -37, 56],
      [-37, 56, 84, 77],
      [84, 77, 87, 13],
      [87, 13, 37, -1],
      [37, -1, 37, -62],
    ])
      perimeter(L, x, z, X, Z);
  } else {
    schoolRow(L, -1, -29, 66, 12, 4, 0xa34c36, true);
    schoolRow(L, 0, 14, 57, 11, 3, 0xc88555);
    walkway(0, 31, 65, 17);
    wing(L, 0, -7, PI / 2, (g) => {
      ballCourt(g, 0, 18);
      ballCourt(g, 0, -18);
    });
    gateAt(0, 40, 0, 0);
    for (let s of [-1, 1]) {
      perimeter(L, s * 16, 40, s * 40, 40);
      perimeter(L, s * 40, 40, s * 40, -40);
      L.tree(s * 23, 31, 7);
    }
    perimeter(L, -40, -40, 40, -40);
  }
}
function offices(L) {
  const B = L.block.bind(L),
    village = L.type === 'villageHall';
  if (village) {
    schoolRow(L, 0, -2, 30, 10, 2, 0x8b8580);
    B(0, 3, 5.37, 25, 1.03, 0.5, 0xa72a1e);
    L.sign('蔡家坡镇龚刘村村民委员会', 0, 3.5, 5.67, 14, 1, null, '#fff1bf');
    L.paving(0, 19, 32, 29);
    L.people(0, 9, 4, 12);
    return;
  }
  // Front range ~52 x 16 and separate rear range ~65 x 18. Leave the side
  // entrances open. The historical research-centre sign is not a current label.
  L.paving(0, 6, 64, 65);
  wing(L, 0, -28, 0, (g) => {
    g.shell(0, 0, 64, 18, 21, 0xd9cfc1);
    g.windows(0, 0.87, 9.07, 61, 16, 6, 3.34, 1);
    backAndEnds(g, 0, 0, 64, 18, 0, 6, 3.4);
    parapet(g, 0, 0, 64, 18, 21.31, 0xc4b9a9);
    g.block(0, 0, 9.4, 12, 21.62, 2.12, 0xa19b93);
    g.glazing(0, 0, 10.51, 10.46, 20.74, 6, 11);
  });
  wing(L, 0, 28, 0, (g) => {
    const block = g.block.bind(g),
      stone = 0x804e41;
    g.shell(0, 0, 51.6, 15.5, 16, stone);
    backAndEnds(g, 0, 0, 51.6, 15.5, 0, 4, 3.89);
    g.glazing(0, 0.04, 7.8, 49.9, 15.44, 38, 14, 0x6488c0, 0x364d66);
    for (let x of [-10, 0, 10]) {
      let w = x === 0 ? 11.7 : 6.6;
      for (let s of [-1, 1]) {
        let X = x + (s * w) / 2;
        block(X, -1, 9.45, 0.56, 10.38, 3.38, stone);
        block(X - s * 0.23, 0.49, 11.2, 0.096, 8.44, 0.11, 0xf2e8da);
        block(X - s * 0.94, 7.81, 10.61, 0.53, 0.59, 0.51, 0xd3291a);
        block(X - s * 0.94, 7.76, 10.61, 0.23, 0.081, 0.24, 0xf2bb4f);
      }
      block(x, 8.98, 9.42, w + 0.52, 0.51, 3.55, stone);
      block(x, 8.85, 11.2, w - 0.38, 0.11, 0.13, 0xf4ecdf);
      block(x, 8.66, 9.54, w - 0.6, 0.21, 2.98, 0x493934);
      for (let j = -2; j <= 2; j++) block(x + j * w * 0.15, 8.63, 10.22, 0.31, 0.046, 0.32, 0xffedbd);
      g.glazing(x, 0.37, 8.01, w - 0.97, 4, 5, 2, 0x9eabae, 0x403836);
    }
    block(0, 15.22, 8.18, 52.1, 1.36, 1.18, stone);
    g.sign('蔡 家 坡 镇 人 民 政 府', 0, 15.9, 8.82, 17.85, 1.24, null, '#ffe4a1');
    g.sign('蔡家坡镇便民服务中心', 0, 4.65, 8.13, 10.9, 0.94, '#271e21', '#ff7552');
    stoneSteps(g, 0, 8.23, 27, 0.7, 9);
    for (let s of [-1, 1]) {
      g.pot(18 * s, 12, 5.5);
      g.tree(23 * s, 12.1, 7.4);
      g.block(s * 14.7, 0, 9.9, 0.8, 4.08, 0.41, 0xe0d8c8);
      for (let [i, c] of [...(s === 1 ? '蔡家坡镇人民政府' : '中共蔡家坡镇委员会')].entries())
        g.sign(c, s * 14.7, 3.79 - i * 0.408, 10.14, 0.37, 0.397, null, s === 1 ? '#28201c' : '#bf2424');
    }
    g.paving(0, 13, 54, 11);
    g.people(0, 14, 6, 28);
  });
}

// Back-lit curtains and lobby lights are batched separately so the dusk
// palette can illuminate just these panes with no per-room point lights.
const curtainLight = new T.MeshBasicMaterial({
  side: T.DoubleSide,
  transparent: true,
  opacity: 0.09,
  depthWrite: false,
  map: paint(128, 128, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#915529');
    gradient.addColorStop(0.22, '#ffe4a7');
    gradient.addColorStop(0.7, '#e9a765');
    gradient.addColorStop(1, '#664128');
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 20; j++) {
      c.fillStyle = j % 2 ? '#0002' : '#fff2';
      c.fillRect(j * 6.4, 0, 4, h);
    }
    c.fillStyle = '#26130568';
    c.fillRect(0, 90, 128, 38);
    c.fillRect(61, 0, 5, 128);
  }),
});
function hotelFacade(L) {
  const lights = new Batch();
  const lit = (x, y, z, w, h) =>
    lights.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], 0xffffff);
  const B = L.block.bind(L),
    modern = L.p.n === '新纪元酒店',
    z = L.d / 2,
    base = modern ? 11 : 8.6;
  const stone = modern ? 0x4d4240 : 0x665a54,
    gold = 0xffcd77;
  L.shell(0, 0, L.w, L.d, base, stone);
  backAndEnds(L, 0, 0, L.w, L.d, 0, 2, base / 2, 4.5);
  L.paving(0, z + 7, L.w + 3, 16);
  L.glazing(0, 0.04, z + 0.13, L.w - 0.68, base - 0.59, 26, 4, modern ? 0xffdcab : 0x72a5e6, 0x47444a);
  for (let j = -3; j <= 3; j++) B((j * (L.w - 1.14)) / 6, -0.46, z + 0.36, 0.91, base + 0.45, 0.79, stone);
  B(0, base * 0.46, z + 0.41, L.w, 0.79, 0.83, stone);
  if (modern) {
    // Six broad window bays to the right of the narrow stair windows. 15
    // repeating rows above a two-storey retail podium in the exterior photo.
    const H = 64,
      W = 32,
      D = 23,
      tz = 6,
      f = tz + D / 2,
      dy = (H - base - 1.5) / 15;
    L.shell(0, tz, W, D, H, 0x504645, base);
    backAndEnds(L, 0, tz, W, D, base, 15, dy, 3.6);
    for (let i = 0; i < 15; i++) {
      const y = base + 0.39 + i * dy;
      B(0, y + dy - 0.25, f + 0.04, W, 0.26, 0.19, 0x756154);
      for (let k = 0; k < 8; k++) {
        const X = k < 2 ? -14.32 + k * 4.91 : -6.4 + (k - 2) * 4.06;
        const width = k < 2 ? 1.44 : 2.92;
        const tint = [0xf0e3cd, 0xe2d6c6, 0xffedcc, 0x9caaba, 0xc2c7c3][(7 * i + k * 3) % 5];
        L.glazing(X, y + 0.41, f + 0.12, width, 2.25, k < 2 ? 1 : 2, 1, tint, 0x3e3531);
        if ((7 * i + k * 3) % 5 !== 3) lit(X, y + 0.43, f + 0.137, width - 0.12, 2.19);
        B(X, y + 1.94, f + 0.18, width, 0.089, 0.12, 0x534742);
        B(X, y + 0.36, f + 0.25, width + 0.19, 0.12, 0.31, 0xc0a681);
      }
      for (let X of [-12, 12]) B(X, y + 2.78, f + 0.42, 1.53, 0.133, 0.25, gold);
    }
    for (let j = 0; j < 7; j++) {
      let X = -8.49 + j * 4.02;
      B(X, base, f + 0.38, 0.59, H - base, 0.81, 0x67594e);
      B(X - 0.23, base, f + 0.8, 0.089, H - base, 0.08, 0xb69970);
    }
    for (let j of [-1, 1]) B(j * 15.88, base, f + 0.18, 0.44, H - base, 0.61, 0x524840);
    parapet(L, 0, tz, W, D, H + 0.28, 0x4e4440);
    B(0, H - 0.82, f + 0.33, W + 0.35, 0.97, 0.97, 0x392f2d);
    B(0, H - 0.93, f + 0.61, W, 0.11, 0.58, gold);
    for (let j = -2; j <= 2; j++) B(j * 4.8, H, f, 0.16, 2.95, 0.14, 0x443833);
    L.sign('新 纪 元 酒 店', 0, H + 2.55, f + 0.29, 23.72, 3.32, null, '#ffdb84');
    B(0, base + 0.22, 0, L.w + 0.63, 0.48, L.d + 1.32, 0xc59753);
    B(0, base + 0.36, z + 0.74, L.w + 0.69, 0.168, 0.21, 0xffda7d);
    L.sign('新纪元酒店', -1, 6.31, z + 0.94, 11.6, 2.24, null, '#ffdc8a');
    L.sign('NEW  EPOCH  HOTEL', 10.55, 6.11, z + 0.94, 10.8, 1.04, null, '#ffe1a4');
    L.sign('欢 迎 光 临', 0, 4.13, z + 1.1, 11.95, 0.68, '#95231a', '#ffcf88');
    L.glazing(0, 0, z + 0.94, 12, 3.65, 7, 1, 0xffdfbd, 0x694b35);
    for (let i of [-1, 1]) {
      for (let j = 0; j < 6; j++) B(i * (8.55 + j * 3.45), 0.2, z + 0.38, 0.086, 4.33, 0.24, 0xe2b466);
      B(i * 6.61, -0.4, z + 1.3, 0.81, 4.55, 0.84, 0x48352a);
    }
  } else {
    const h = 29,
      D = 20,
      f = 5;
    L.shell(0, -5, 45, D, h, 0xd6b896, base);
    L.windows(0, base + 1, f + 0.05, 42, 11, 5, 3.94, 0);
    backAndEnds(L, 0, -5, 45, D, base, 5, 3.94);
    for (let x of [-21, -13.4, -5.6, 5.6, 13.4, 21]) B(x, base, f + 0.2, 0.49, h - base, 0.53, 0xa07b5e);
    parapet(L, 0, -5, 45, D, h + 0.27, 0xd2b58f);
    B(0, h + 0.43, -5, 46, 0.36, 21, 0x8a674d);
    B(0, 6.26, z + 2, 16.6, 0.58, 5.64, 0x784d43);
    B(0, 6.81, z + 2, 16.78, 0.13, 5.81, 0xd2af8e);
    for (let j = -5; j <= 5; j++)
      for (let k = 1; k <= 3; k++) B(j * 1.38, 6.21, z + 1.2 * k, 0.23, 0.061, 0.23, 0xffefc8);
    L.sign('紫 园 酒 店', 0, 8.65, z + 4.28, 11.8, 2.2, null, '#68d1f5');
    L.sign('ZI   YUAN   HOTEL', 0, 7.38, z + 4.29, 9.2, 0.66, null, '#beeaff');
    L.sign('★　★　★', 0, 6.58, z + 4.88, 3.98, 0.61, null, '#ffe369');
    L.glazing(-3.54, 0.02, z + 0.94, 6.57, 3.46, 4, 1, 0xccd2d6, 0x775547);
    L.sign('紫园食府', -15.7, 4.5, z + 1.01, 9.6, 1.6, '#65312c', '#f6cd86');
    for (let i of [-1, 0, 1]) B(i * 7.54, -0.65, z + 0.72, 0.75, 6.89, 0.81, 0x554b46);
  }
  if (modern)
    for (let i = -12; i <= 12; i++) {
      lit(i * 2.32, 5.8, z + 0.145, 2.16, 4.29);
      lit(i * 2.32, 0.19, z + 0.145, 2.16, 4.06);
    }
  else
    for (let i = 0; i < 11; i++)
      for (let j = 0; j < 5; j++)
        if ((i + j) % 3 !== 0) lit(((i - 5) * 42) / 11, base + 1 + j * 3.94, 5.155, 2.05, 2.05);
  lights.finish(curtainLight, L.o, false);
  for (let i of [-1, 1]) {
    L.pot(i * 10.55, z + 4, 4.2);
    L.tree(i * (L.w * 0.43), z + 6.3, 8.8);
    for (let j = 0; j < 4; j++) {
      const u = i * (4.1 + j * 1.51),
        y = L.level(u, z + 7.2);
      B(u, y + 0.12, z + 7.2, 0.26, 0.56, 0.28, 0x777572);
      B(u, y + 0.51, z + 7.2, 0.28, 0.102, 0.3, 0xddd4ae);
    }
  }
  L.people(0, z + 5.5, 6, 18);
}
