// Gongliu Primary School. The gate is the local origin, +z points out to
// Xibao Road, +x is the red classroom wing on the right in the street photo.
function gongCampus(L) {
  wing(L, 36, 80, 0, (g) => {
    const B = g.block.bind(g);
    const brick = 0xbe3025;
    g.paving(-4, -8, 70, 30, 0xeae5db);
    g.paving(-36, -90, 133, 133, 0xb1c18b);
    g.paving(-14, -37, 83, 29, 0xf0e1d4, 0.105);
    g.paving(-38, -73, 9, 101, 0xece6d7, 0.115);
    g.paving(-14, -19, 34, 18, 0xe7e2d6, 0.119);
    g.paving(-57, -38, 56, 8, 0xe2dacb, 0.123);
    g.paving(0, 5.5, 24, 11, 0xe1dcce, 0.126);
    for (let i = 1; i < gongBoundary.length; i++)
      perimeter(g, ...gongBoundary[i], ...gongBoundary[(i + 1) % gongBoundary.length]);
    // A long glazed four-storey block with a projecting green stairwell.
    wing(g, -9, -52, 0, (m) => {
      const M = m.block.bind(m);
      m.shell(0, 0, 51, 11, 15.4, brick);
      backAndEnds(m, 0, 0, 51, 11, 0, 4, 3.76);
      M(0, 15.45, 5.57, 51.4, 0.58, 0.52, brick);
      for (let j = 0; j < 4; j++) {
        const y = j * 3.78 + 0.87;
        for (let s of [-1, 1]) {
          m.glazing(s * 12.3, y, 5.565, 16.9, 2.43, 15, 1, 0xb9d0ea, 0xc6ced1);
          M(s * 12.3, y + 1.79, 5.66, 16.9, 0.067, 0.086, 0xc8d0d6);
          M(s * 12.3, y - 0.14, 5.68, 17.15, 0.14, 0.41, 0xe2d9cb);
        }
      }
      for (let s of [-1, 1]) {
        const x = 23.12 * s;
        M(x, -1, 5.9, 4.82, 17.25, 1.35, brick);
        for (let dx of [-1.85, 1.85]) M(x + dx, 0, 5.96, 0.95, 16.88, 1.61, brick);
        M(x, 12.86, 6.65, 1.02, 1.02, 0.13, 0x932429, PI / 4);
        m.sign('✦', x, 13.4, 6.84, 0.88, 0.88, null, '#ffe38b');
        [...(s === 1 ? '团结奋进' : '勤学善思')].forEach((t, i) =>
          m.sign(t, x, 11.96 - 1.61 * i, 6.73, 1, 1.24, null, '#ffdf92'),
        );
      }
      // Facets have independent mullions matching the angled window returns.
      const pts = [
        [-4.2, 5.64],
        [-2.5, 7.94],
        [2.5, 7.94],
        [4.2, 5.64],
      ];
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = pts[i - 1],
          [c, d] = pts[i];
        const pt = (f, h) => [mix(a, c, f), h, mix(b, d, f)];
        for (let j = 0; j < 8; j++) {
          const y = 0.18 + j * 2;
          m.panes.quad(pt(0, y), pt(1, y), pt(1, y + 2), pt(0, y + 2), 0x7ebfae, 1, 1);
          m.beam(pt(0, y), pt(1, y), 0.094, 0xd0e0da);
        }
        for (let k = 0; k <= 4; k++) m.beam(pt(k / 4, 0.12), pt(k / 4, 16.32), 0.092, 0xb5d8cf);
        m.beam(pt(0, 16.3), pt(1, 16.3), 0.38, brick);
      }
      M(0, 16.1, 6.55, 5.3, 0.3, 2.76, brick);
      M(0, 3.2, 8, 7, 0.28, 2.9, 0xe5d7bc);
      m.solid(0, 6.7, 6, 2.4, 16.4);
      stoneSteps(m, 0, 8.12, 5.8, 0.6, 5);
    });
    // The three-storey wing's long facade faces the road. Its gable faces into the gate.
    wing(g, 18.3, -9.5, 0, (side) => {
      const S = side.block.bind(side);
      side.shell(0, 0, 23, 10.4, 11.32, brick);
      S(0, 11.32, 0, 23.24, 0.46, 10.65, brick);
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 6; k++) {
          const x = (k - 2.5) * 3.82,
            y = 0.89 + 3.65 * j;
          S(x, y - 0.075, 5.25, 1.86, 2.18, 0.128, 0xf1e4c6);
          side.glazing(x, y, 5.335, 1.7, 2, 2, 1, 0x8299a4, 0xc7ccc2);
          S(x, y + 1.53, 5.39, 1.77, 0.06, 0.075, 0xd7dacb);
          S(x, y - 0.1, 5.39, 1.96, 0.105, 0.26, 0xcdb79b);
        }
      for (const x of [-7.6, 7.6, 11.2]) S(x, -1, 5.39, 0.136, 12.54, 0.135, 0xece6d6);
      for (let k = 0; k < 7; k++) {
        const x = (k - 3) * 3.14;
        S(x, 11.6, 5.05, 0.075, 2.88, 0.082, 0x57272c);
        side.beam([x, 11.71, 3.57], [x, 13.65, 5.03], 0.062, 0x643c3c);
        side.sign('蔡家坡龚刘小学'[k], x, 13.48, 5.23, 2.49, 2.59, null, '#9f1321');
      }
      S(0, 12.34, 5.07, 21.5, 0.069, 0.074, 0x672a27);
      S(0, 14.12, 5.07, 21.5, 0.05, 0.074, 0x672a27);
      // Courtyard windows also read from the opposite side of the wing.
      wing(side, 0, 0, PI, (u) => u.windows(0, 0.93, 5.27, 22.4, 6, 3, 3.65));
    });
    wing(g, 6.8, -9.5, PI / 2, (end) => {
      end.block(0, -1, 0, 10.46, 12.74, 0.26, brick);
      for (let x of [-4.79, 4.79]) end.block(x, -0.6, 0, 0.83, 13.14, 1.02, brick);
      const gold = '#ffda57';
      const wallText = [
        ['党的教育方针', 10.24, 6.16, 0.87],
        ['教育必须为社会主义现代化建设服务', 9.12, 8.28, 0.47],
        ['为人民服务，与生产劳动和社会实践相结合', 8.22, 8.4, 0.46],
        ['培养德智体美劳全面发展的社会主义', 7.36, 8.22, 0.48],
        ['建设者和接班人', 6.5, 4.8, 0.54],
        ['社会主义核心价值观', 5.24, 7.6, 0.85],
        ['富强　民主　文明　和谐', 4.06, 8.12, 0.72],
        ['自由　平等　公正　法治', 3.02, 8.12, 0.72],
        ['爱国　敬业　诚信　友善', 1.98, 8.12, 0.72],
      ];
      for (const [t, y, w, h] of wallText) end.sign(t, 0, y, 0.157, w, h, null, gold);
    });
    // Left guard room and school name stone.
    g.shell(-17, -3.75, 10, 6.8, 3.86, brick);
    B(-17, 3.72, -3.45, 11.35, 0.5, 8.35, 0x9f2f25);
    g.glazing(-18, 1, -0.26, 6.2, 1.86, 5);
    B(-13.05, -0.3, 0.39, 2.37, 5.07, 0.98, brick);
    [...'龚刘小学'].forEach((c, i) => g.sign(c, -13.1, 4.08 - 0.98 * i, 0.93, 0.93, 1.02, null, '#ffdf94'));
    B(7.3, -0.6, -0.26, 5.7, 0.98, 1.22, 0xaa7260);
    B(7.3, 0.38, -0.26, 5.35, 2.34, 0.94, 0x432e31);
    g.beam([4.54, 0.36, -0.26], [4.95, 2.47, -0.26], 0.59, 0x8f605b);
    g.sign('龚 刘 小 学', 7.42, 1.19, 0.239, 4.03, 0.88, null, '#ffce5e');
    g.sign('◉', 7.42, 2.14, 0.239, 0.87, 0.88, null, '#8dd8de');
    g.solid(7.3, -0.26, 5.62, 1.23, 2.7);
    gongFencing(g);
    for (let i = 0; i < 2; i++) gongPalm(g, 4 - i * 25, -20 - i * 8, 8.8 + i);
    for (let s of [-1, 1]) {
      for (let j = 0; j < 7; j++) g.tree(s === 1 ? 23 : -96, -15 * j - 37, 8 + (j % 3));
      for (let j = 0; j < 4; j++) g.tree(-25 - j * 4, -16 - s * 4, 7 + j * 0.49);
    }
    g.pot(4, -10, 3.9);
    g.pot(-13, -9, 5.9);
    for (let j = 0; j < 3; j++) ballCourt(g, -53 - j * 18, -62);
    wing(g, -36, -114, 0, (field) => {
      field.paving(0, 0, 103, 55, 0xc36a4c, 0.128);
      for (let j = 0; j < 10; j++) field.paving(j * 9.2 - 41.4, 0, 9.2, 43, j % 2 ? 0x4d9b62 : 0x559d67, 0.154);
      for (let j of [-1, 1]) {
        field.paving(j * 45, 0, 0.18, 41, 0xffffff, 0.18);
        field.paving(0, j * 20.5, 90, 0.18, 0xffffff, 0.18);
        field.paving(j * 34, 0, 0.18, 23, 0xffffff, 0.18);
        for (let k of [-1, 1]) field.paving(j * 39.5, k * 11.5, 11, 0.18, 0xffffff, 0.18);
      }
      field.paving(0, 0, 0.18, 41, 0xffffff, 0.18);
    });
    g.people(-3, -16, 5, 17, PI / 2);
    g.people(-14, -39, 4, 32);
    g.people(12, 4, 3, 20);
  });
  // Separate short visibility range for the vehicle's wheels, lights and trim.
  const bus = new Precinct({ ...localPoint(gongGate, -9.18, -1.4), a: gongGate.a + 0.12 }, 185);
  gongBus(bus);
  bus.finish();
}

function gongFencing(g) {
  const B = g.block.bind(g),
    silver = 0xd9ded8;
  for (let [a, b] of [
    [-40, -22],
    [10, 31],
  ]) {
    const m = (a + b) / 2;
    B(m, -0.65, 0, b - a, 1.06, 0.43, 0xb53c27);
    g.solid(m, 0, b - a, 0.42, 2.67);
    for (let h of [0.54, 1.48, 2.45]) B(m, h, 0, b - a, 0.062, 0.081, silver);
    for (let i = a; i < b; i += 0.19) B(i, 0.35, 0, 0.036, 2.24, 0.041, silver);
    for (let i = a; i <= b; i += 3) {
      B(i, 0.18, 0, 0.121, 3.72, 0.134, silver);
      let color = [0xed2438, 0xeeaa14, 0x1495b4, 0xdd3793][((i - a) / 3) % 4];
      g.b.quad([i, 3.93, 0], [i + 1.28, 3.17, 0.19], [i + 1.12, 2.45, 0.19], [i, 2.65, 0], color);
    }
  }
  // Retracted on the right so a player can still walk through the middle.
  const barrier = (left, right, z, h, n, color) => {
    const y = g.level((left + right) / 2, z) + 0.14;
    for (let j = 0; j <= n; j++) {
      const x = mix(left, right, j / n),
        u = mix(left, right, (j + 1) / n);
      B(x, y, z, 0.092, h, 0.085, color);
      B(x, y - 0.06, z, 0.23, 0.2, 0.44, 0x282a2c);
      if (j === n) break;
      for (let k of [0, 1])
        g.beam([x, y + 0.14 + k * (h - 0.26), z - 0.05], [u, y + h - 0.12 - k * (h - 0.26), z - 0.05], 0.06, color);
      B((x + u) / 2, y + h - 0.1, z, u - x, 0.074, 0.094, color);
    }
    g.solid((left + right) / 2, z, right - left, 0.48, h);
  };
  barrier(2.03, 4.52, -0.63, 1.55, 7, silver);
  barrier(-7.5, -3.13, -0.63, 1.47, 8, silver);
  barrier(4.3, 10.6, 3.67, 1.1, 7, 0xe9a420);
  for (let x of [-11.5, -6.3, 3.5, 12.4, 15.1, 17.8, 20.5]) {
    const y = g.level(x, 6.2);
    B(x, y, 6.2, 0.51, 0.25, 0.51, 0x787d81);
    ball(g.o, 0x878582, x, y + 0.46, 6.2, 0.28);
  }
  for (let x of [-29, 24]) {
    const y = g.level(x, 6);
    B(x, y - 1, 6, 0.19, 12, 0.19, 0xe9e6dc);
    B(x, y + 8.95, 6, 0.17, 0.14, 2.76, 0x83888a);
    g.beam([x, y + 8, 6], [x, y + 10, 9.48], 0.128, silver);
    B(x, y + 9.94, 9.71, 0.65, 0.17, 1.33, 0xc0bfb9);
  }
  for (let z of [5, 5.64, 6.3, 7])
    for (let i = 0; i < 10; i++) {
      const pos = (t) => [-29 + 53 * t, 9.14 + mix(g.level(-29, 6), g.level(24, 6), t) - 0.89 * sin(PI * t), z];
      g.beam(pos(i / 10), pos((i + 1) / 10), 0.019, 0x343435);
    }
}
function gongPalm(g, x, z, h) {
  const y = g.level(x, z);
  g.beam([x, y, z], [x + 0.37, y + h, z], 0.41, 0x866244);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      c = cos(a),
      s = sin(a),
      length = 3.3 - 0.24 * (i % 5);
    const point = (t, k) => [
      x + 0.37 + length * c * t - k * s,
      y + h + sin(t * PI) * 1.05 + t * (1.84 - (i % 6) * 0.6),
      z + length * s * t + k * c,
    ];
    const col = [0x367048, 0x376637, 0x568544, 0x456733][i % 4];
    for (let j = 0; j < 7; j++) {
      const t = j / 7,
        u = (j + 1) / 7,
        w = 0.43 * sin(PI * t);
      for (let f of [-1, 1])
        g.b.quad(point(t, 0), point(u, 0), point(u + 0.12, f * w * 0.87), point(t + 0.06, f * w), col);
    }
  }
}
function gongBus(L) {
  const B = L.block.bind(L),
    yellow = 0xffae12,
    trim = 0x1e2631;
  L.solid(0, 0, 2.55, 8.4, 3.3);
  shadow(L.o, 0, 0, 4.7, 12, 0.16);
  shell(L.o, yellow, [
    [-4.1, 1.14, 0.52, 3.07, 0.92],
    [-3.88, 1.27, 0.46, 3.24, 0.94],
    [2.53, 1.27, 0.46, 3.24, 0.94],
    [2.93, 1.19, 0.46, 3.09, 0.88],
  ]);
  shell(L.o, yellow, [
    [2.68, 1.21, 0.46, 1.65],
    [3.27, 1.26, 0.43, 1.64],
    [4.14, 1.13, 0.44, 1.48],
    [4.29, 1.03, 0.5, 1.32],
  ]);
  box(L.o, glass, 0, 2.18, 2.945, 2.17, 1.22, 0.088).rotation.x = -0.057;
  B(0, 1.45, 3.18, 2.04, 0.081, 0.05, 0x242729);
  B(0, 0.71, 4.412, 1.3, 0.045, 0.042, 0x989da2);
  B(0, 1.18, 4.412, 1.3, 0.045, 0.042, 0x989da2);
  B(0, 1.5, 3.84, 1.44, 0.076, 0.25, 0xffc847);
  for (let s of [-1, 1]) {
    B(s * 0.65, 3.135, 2.88, 0.25, 0.074, 0.19, 0xf4cc53);
    B(s * 0.9, 0.72, 4.333, 0.29, 0.184, 0.037, 0xb5cde4);
    B(s * 1.06, 0.48, 4.39, 0.152, 0.099, 0.064, 0xe1dea3);
  }
  B(0, 2.76, 2.95, 2.07, 0.32, 0.12, trim);
  L.sign('校　车', 0, 2.93, 3.03, 1.17, 0.32, null, '#ffd32b');
  B(0, 0.48, 4.29, 2.29, 0.16, 0.24, trim);
  B(0, 0.6, 4.31, 1.34, 0.74, 0.09, 0xc3c7c9);
  for (let i = -6; i <= 6; i++) B(i * 0.096, 0.63, 4.37, 0.059, 0.64, 0.07, 0x26313c);
  B(0, 0.39, 4.44, 0.51, 0.2, 0.042, 0xe59312);
  for (let s of [-1, 1]) {
    for (let z of [-2.65, 3.04]) wheel(L.o, 1.13 * s, 0.61, z, 0.51, 0.32);
    B(s * 1.27, 1.52, -0.61, 0.06, 1.28, 6.53, trim);
    for (let j = 0; j < 6; j++) {
      const z = -3.31 + j * 1.06;
      box(L.o, glass, s * 1.301, 2.15, z, 0.022, 1.14, 0.97);
      B(s * 1.321, 2.43, z, 0.028, 0.046, 0.96, steel);
    }
    B(s * 1.274, 1.27, -0.51, 0.062, 0.108, 6.68, trim);
    B(s * 1.27, 0.82, -0.51, 0.051, 0.065, 6.68, trim);
    B(s * 0.92, 0.72, 4.247, 0.376, 0.42, 0.14, 0xe4f3f8);
    B(s * 0.95, 1.19, 4.23, 0.27, 0.093, 0.086, 0xff7f00);
    B(s * 0.89, 2.88, 3, 0.19, 0.16, 0.1, 0xca3731);
    L.beam([s * 1.06, 2.76, 2.74], [s * 1.54, 2.66, 3.23], 0.052, trim);
    B(s * 1.54, 2.24, 3.24, 0.22, 0.5, 0.18, trim);
    L.beam([s * 0.97, 1.64, 3.06], [s * 0.13, 1.88, 3.04], 0.029, trim);
  }
}
function villageShopDetails(L) {
  const { n, w, d } = L,
    B = L.block.bind(L),
    z = d / 2;
  const market = /超市|商铺/.test(n),
    restaurant = /饭店|泡馍|面|食府/.test(n);
  backAndEnds(L, 0, 0, w, d, 4.2, round((L.h - 4.2) / 3.22), 3.22);
  L.paving(0, z + 2.9, w, 6, 0xe0d8c7, 0.095);
  if (n === '兴雅超市') {
    L.paving(0, z + 11.4, 34, 12, 0xc2c0b4, 0.084);
    for (let side of [-1, 1]) {
      for (let i = 0; i < 4; i++) L.paving(side * (4 + 3 * i), z + 9, 0.14, 5.8, 0xfff9dc, 0.131);
      L.pot(side * 9.1, z + 3.9, 3.35);
    }
  }
  B(w * 0.36, 4.83, z + 0.31, 0.97, 0.61, 0.57, 0xdad6c9);
  B(w * 0.36 - 0.15, 4.9, z + 0.61, 0.41, 0.43, 0.04, 0x666763);
  if (market) {
    for (let s of [-1, 1]) {
      const x = s * w * 0.28;
      for (let j = 0; j < 4; j++) {
        B(x, 0.32 + 0.36 * j, z + 0.45, 4, 0.098, 0.51, 0x514e48);
        for (let i = -6; i <= 6; i++)
          B(
            x + i * 0.29,
            0.39 + 0.36 * j,
            z + 0.44,
            0.235,
            0.28,
            0.3,
            [0xd93027, 0x478255, 0xedc860, 0xefe0c7][(i + 6 + j) % 4],
          );
      }
      L.sign(s === 1 ? '烟酒副食' : '日用百货', x, 2.05, z + 0.42, 3.26, 0.56, '#ba2523');
      B(x, 0.13, z + 1.43, 3.6, 0.61, 0.82, 0x772c22);
      for (let j = 0; j < 11; j++)
        B(x - 1.52 + 0.3 * j, 0.74, z + 1.43, 0.27, 0.28, 0.71, j % 2 ? 0xefae37 : 0x9ab25d);
      L.solid(x, z + 1.4, 3.65, 0.83, 1);
    }
  } else if (restaurant) {
    for (let s of [-1, 1]) {
      const x = s * w * 0.33;
      B(x, 2, z + 1.35, 0.043, 0.85, 0.047, 0x553e31);
      ball(L.o, 0xdf331d, x, 2.08, z + 1.35, 0.32, 0.36, 0.32);
      B(x, 1.59, z + 1.35, 0.1, 0.19, 0.11, 0xf2ab39);
      B(x, 0.16, z + 0.88, 1.73, 1.38, 0.22, 0x622920);
      for (let i = 0; i < 3; i++)
        L.sign(
          (s === 1 ? ['岐山臊子面', '肉夹馍', '手工擀面皮'] : ['家常炒菜', '特色凉菜', '面食小吃'])[i],
          x,
          1.31 - i * 0.4,
          z + 1.01,
          1.41,
          0.29,
          null,
          '#ffe4a3',
        );
    }
  } else if (n === '朝阳轮胎大全') {
    for (let x of [-7.5, -5.6, 6.4])
      for (let j = 0; j < 4; j++) cyl(L.o, 0x292a2b, x, 0.39 + j * 0.29, z + 1.62, 0.56, 0.56, 0.26, 16);
  } else if (/诊所|卫生室/.test(n)) {
    L.sign('✚', w * 0.37, 2, z + 0.34, 1.34, 1.26, '#ffffff', '#d92823');
  }
}

// The two compounds north of the road are approximations from the supplied
// POIs. Keep the markings on the terrain and leave the driving aisles open.
function gongMotoring(L) {
  const B = L.block.bind(L);
  const line = (x, z, w, d, c = 0xfff4c9) => L.paving(x, z, w, d, c, 0.153);
  L.paving(0, 0, L.w, L.d, 0xb4bbbc, 0.09);
  if (L.type === 'drivingSchool') {
    L.paving(37, 3, 12, 9, 0xacb0ae, 0.088);
    L.shell(0, -33, 29, 8, 4.35, 0xe4e2d9);
    L.glazing(0, 0.64, -28.94, 27, 2.37, 12);
    B(0, 3.11, -28.78, 29.35, 1.27, 0.48, 0x215e7f);
    L.sign('龚 刘 训 练 场', 0, 3.77, -28.51, 12, 1.21, null, '#fff7d5');
    for (let s of [-1, 1]) {
      for (let i = 0; i < 6; i++) line(s * (15.1 + 2.71 * i), -21, 0.15, 5.8);
      line(s * 21.87, -23.9, 13.55, 0.14);
      for (let x of [10, 21]) line(s * x, 7, 0.18, 35, 0xffc943);
      line(s * 15.5, 24.5, 11, 0.18);
      for (let j = 0; j < 4; j++) {
        const x = s * (4 + (j % 2) * 2.4),
          z = -13 + 9 * j;
        const y = L.level(x, z);
        B(x, y + 0.11, z, 0.45, 0.11, 0.45, 0x343337);
        cyl(L.o, 0xf66e25, x, y + 0.55, z, 0.05, 0.21, 0.71, 10);
        cyl(L.o, 0xfff9ed, x, y + 0.61, z, 0.119, 0.146, 0.117, 10);
      }
      L.tree(s * 26, -32, 7.8);
    }
    // The exit is east, via Gongliu West Lane.
    for (let d of [-1, 1]) line(27, 3 + d * 4, 12, 0.17);
  } else {
    L.paving(0, 50, 12, 47, 0xc4beb1, 0.091);
    L.shell(0, -17, 56, 20, 8.45, 0xdbdedc);
    B(0, 6.2, -6.86, 56.2, 2.11, 0.7, 0x216296);
    L.sign(L.p.n, 0, 7.24, -6.48, 31, 2.09, null, '#fffbee');
    for (let j = -2; j <= 2; j++) {
      const x = j * 10;
      B(x, 0, -6.79, 7, 5.9, 0.52, 0x475864);
      for (let k = 0; k < 13; k++) B(x, 0.32 + k * 0.39, -6.5, 6.95, 0.078, 0.066, 0x84939a);
      L.sign(j + 3 + ' 号线', x, 5.46, -6.43, 3.4, 0.71, '#1c5889');
      for (let s of [-1, 1]) line(x + s * 3.5, 5.4, 0.13, 23.8);
    }
    L.tree(-30, 19, 8);
    L.tree(30, 19, 7.4);
  }
  L.people(13, -4, 3, 8);
}
