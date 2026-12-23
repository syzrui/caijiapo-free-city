const black = 0x141b23,
  rubber = 0x16191e,
  steel = 0x889398,
  glass = surface(0x203447, { metalness: 0.22, roughness: 0.18 }),
  chrome = surface(0xc3c7c9, { metalness: 0.32, roughness: 0.24 }),
  whiteLight = plain(0xfff9df),
  redLight = plain(0xff2636);
function reflective(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 env=reflect(-normalize(vViewPosition),normal);
 float shine=smoothstep(.08,.68,env.y);
 outgoingLight+=vec3(.016,.044,.085)*shine+vec3(.026,.030,.035)*smoothstep(.23,.28,env.y);
 #include <opaque_fragment>`,
    );
  };
  return m;
}
reflective(glass);
const shadowTex = paint(
  128,
  128,
  (c) => {
    const g = c.createRadialGradient(64, 64, 12, 64, 64, 64);
    g.addColorStop(0, '#000c');
    g.addColorStop(0.55, '#0009');
    g.addColorStop(1, '#0000');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  },
  false,
);
function shadow(o, x, z, w, d, y = 0.044) {
  const s = mesh(
    unitPlane,
    plain(0x000000, { map: shadowTex, transparent: true, depthWrite: false }),
    o,
    x,
    y,
    z,
    false,
  );
  s.scale.set(w, d, 1);
  s.rotation.x = -PI / 2;
}
// Cross sections [longitudinal position, half-beam, sill, crown, roof taper].
function shell(o, color, rows) {
  const v = [],
    ind = [];
  for (let i = 0; i < rows.length; i++) {
    const [z, w, l, h, t = 0.8] = rows[i],
      s = h - l;
    for (let [x, y] of [
      [-w * 0.88, l],
      [-w, l + s * 0.18],
      [-w, l + s * 0.62],
      [-w * t, h - s * 0.045],
      [0, h],
      [w * t, h - s * 0.045],
      [w, l + s * 0.62],
      [w, l + s * 0.18],
      [w * 0.88, l],
    ])
      v.push(x, y, z);
    if (i)
      for (let j = 0; j < 9; j++) {
        let a = (i - 1) * 9 + j,
          b = (i - 1) * 9 + ((j + 1) % 9);
        ind.push(a, a + 9, b, b, a + 9, b + 9);
      }
  }
  let end = 9 * (rows.length - 1);
  for (let i = 1; i < 8; i++) ind.push(0, i, i + 1, end, end + i + 1, end + i);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  const m = mat(color).clone();
  m.side = T.DoubleSide;
  if (color === glass) reflective(m);
  return mesh(g, m, o);
}
function wheel(o, x, y, z, r, w = 0.26) {
  const pivot = group(o, x, y, z),
    side = Math.sign(x);
  const rim = (color, dx, R, W) => {
    let a = cyl(pivot, color, dx * side, 0, 0, R, R, W, 24);
    a.rotation.z = PI / 2;
  };
  rim(rubber, 0, r, w);
  rim(0x323539, w * 0.49, r * 0.76, 0.025);
  rim(0xd7dce0, w * 0.53, r * 0.68, 0.021);
  rim(0x202835, w * 0.555, r * 0.603, 0.021);
  for (let j = 0; j < 5; j++)
    box(pivot, chrome, side * w * 0.61, 0, 0, 0.025, r * 1.19, 0.036).rotation.x = (PI * j) / 5;
  rim(black, w * 0.65, r * 0.18, 0.018);
  (o.wheels ||= []).push(pivot);
}
function car(type) {
  const o = group(),
    sport = type === 1,
    suv = type === 2;
  const paintwork = surface([0, 0xffae12, 0x267c88, 0xd45036][type], { roughness: 0.29, metalness: 0.18 });
  if (sport || suv) {
    const H = suv ? 1.28 : 0.94,
      R = suv ? 0.401 : 0.344;
    shell(o, paintwork, [
      [-2.39, 0.87, 0.22, H * 0.7],
      [-2.17, 1.01, 0.17, H * 0.85],
      [-1.48, 1.015, 0.16, H * 0.98],
      [-0.9, 0.99, 0.165, H],
      [0.52, 0.985, 0.165, H - 0.022],
      [1.48, 1.047, 0.16, H + 0.07],
      [2.07, 1.018, 0.18, H + 0.045],
      [2.32, 0.962, 0.26, H - 0.018],
    ]);
    shell(o, glass, [
      [-1.32, 0.87, H - 0.21, H * 0.95],
      [-0.34, 0.84, H - 0.36, H + 0.48, 0.82],
      [0.72, 0.856, H - 0.34, H + 0.49, 0.84],
      [suv ? 1.73 : 1.12, 0.86, H - 0.3, H + (suv ? 0.45 : 0.386)],
      [suv ? 1.99 : 1.78, 0.905, H - 0.17, H + 0.03],
    ]);
    shell(o, paintwork, [
      [-0.48, 0.73, H + 0.414, H + 0.477],
      [0.1, 0.745, H + 0.445, H + 0.523],
      [suv ? 1.69 : 0.81, 0.75, H + 0.431, H + 0.505],
      [suv ? 1.81 : 1.01, 0.774, H + 0.39, H + 0.435],
    ]);
    for (let s of [-1, 1]) {
      for (let z of [-1.48, 1.48]) wheel(o, s * 0.937, R, z, R, 0.286);
      box(o, black, s * 0.98, 0.201, 0, 0.132, 0.14, 2.62);
      box(o, black, s * 0.839, H + 0.15, 0.37, 0.065, 0.58, 0.075);
      rod(o, paintwork, [s * 0.742, H + 0.44, -0.42], [s * 0.88, H - 0.047, -1.28], 0.042);
      rod(
        o,
        paintwork,
        [s * 0.746, H + 0.454, suv ? 1.65 : 0.85],
        [s * 0.908, H + 0.008, suv ? 2 : 1.77],
        suv ? 0.09 : 0.065,
      );
      ball(o, black, s * 1.066, H + 0.04, -0.71, 0.17, 0.073, 0.093);
      ball(o, paintwork, s * 1.067, H + 0.07, -0.725, 0.156, 0.065, 0.08);
      box(o, steel, s * 0.989, H - 0.21, 0.38, 0.026, 0.038, 0.208);
      box(o, whiteLight, s * 0.624, 0.557, -2.36, 0.415, 0.086, 0.082);
      if (suv) box(o, black, s * 0.605, H + 0.56, 0.58, 0.07, 0.075, 1.88);
    }
    box(o, black, 0, H - 0.263, 2.294, 1.88, 0.327, 0.087);
    box(o, black, 0, 0.293, 2.278, 1.9, 0.214, 0.112);
    box(o, redLight, 0, H - 0.191, 2.344, 1.7, 0.029, 0.018);
    for (let s of [-1, 1]) {
      box(o, redLight, s * 0.629, H - 0.225, 2.349, 0.479, 0.072, 0.02);
      for (let k = 0; k < 3; k++)
        box(o, plain(0xff9c70), s * (0.55 + k * 0.125), H - 0.22, 2.363, 0.054, 0.064, 0.013);
      for (let k = 0; k < 2; k++) {
        const x = s * (0.623 + 0.156 * k);
        cyl(o, chrome, x, 0.306, 2.354, 0.078, 0.078, 0.15, 16).rotation.x = PI / 2;
        cyl(o, black, x, 0.306, 2.435, 0.063, 0.063, 0.014, 16).rotation.x = PI / 2;
      }
    }
    if (sport) {
      for (let i = 0; i < 7; i++) {
        const q = i / 7;
        box(o, 0x283840, 0, H + 0.369 - q * 0.304, 1.172 + q * 0.572, 1.35 + q * 0.11, 0.008, 0.019);
      }
      box(o, black, 0, H + 0.394, 1.12, 1.397, 0.045, 0.068);
      box(o, redLight, 0, H + 0.39, 1.161, 0.58, 0.025, 0.025);
      for (let s of [-1, 1]) box(o, black, s * 0.623, 1.032, 2.158, 0.053, 0.15, 0.114);
      box(o, black, 0, 1.11, 2.146, 1.935, 0.061, 0.195);
      for (let j = -3; j <= 3; j++) box(o, black, j * 0.141, 0.229, 2.35, 0.032, 0.131, 0.16);
    }
    box(o, 0x222b35, 0, 0.367, -2.385, 1.28, 0.195, 0.04);
    label(o, '陕C·0626P', 0, 0.518, 2.385, 0.491, 0.148, '#1659a6');
    shadow(o, 0, 0, 3.2, 6.5);
  } else {
    // Tractor with short box body.
    box(o, black, 0, 0.61, 0, 2.28, 0.4, 6.42);
    box(o, paintwork, 0, 1.79, -2.31, 2.4, 2.46, 2.03);
    box(o, glass, 0, 2.42, -2.36, 2.425, 0.81, 2);
    box(o, paintwork, 0, 3.01, -2.35, 2.47, 0.44, 2.18);
    box(o, 0xd9d9ce, 0, 2, 1, 2.49, 2.38, 4.4);
    for (let s of [-1, 1]) {
      for (let z of [-2.12, 1.73, 2.73]) wheel(o, s * 1.05, 0.486, z, 0.486, 0.334);
      box(o, redLight, 0.86 * s, 0.76, 3.226, 0.52, 0.14, 0.04);
      box(o, steel, 0.64 * s, 2.01, 3.22, 0.06, 2.3, 0.05);
      box(o, whiteLight, 0.89 * s, 1, -3.34, 0.48, 0.18, 0.09);
    }
    label(o, '蔡家坡物流', 0, 2.16, 3.27, 2.04, 0.45, '#b84432');
    shadow(o, 0, 0, 3.8, 8.5);
  }
  return o;
}
// Tapered rings for torsos and articulated limbs. Geometry is shared by
// the crowd and the avatar, including a separate knee pivot.
function profile(rows, n = 10) {
  const g = new T.BufferGeometry(),
    p = [],
    idx = [];
  for (let [j, [y, w, d, z = 0]] of rows.entries())
    for (let i = 0; i < n; i++) {
      let a = (TAU * i) / n;
      p.push(cos(a) * w, y, z + sin(a) * d);
      if (j) {
        let u = j * n + i,
          v = j * n + ((i + 1) % n);
        idx.push(u - n, u, v, v, v - n, u - n);
      }
    }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const torsoGeo = profile([
    [0.84, 0.12, 0.1],
    [0.85, 0.209, 0.147],
    [0.91, 0.211, 0.143],
    [1.05, 0.179, 0.13],
    [1.28, 0.225, 0.152],
    [1.389, 0.24, 0.129],
    [1.45, 0.118, 0.109],
    [1.48, 0.072, 0.084],
  ]),
  armGeo = profile([
    [0.033, 0.015, 0.032],
    [-0.046, 0.093, 0.103],
    [-0.235, 0.076, 0.087],
    [-0.319, 0.067, 0.073],
    [-0.575, 0.056, 0.064, -0.053],
    [-0.61, 0.052, 0.06, -0.058],
  ]),
  thighGeo = profile([
    [0.047, 0.071, 0.092],
    [-0.073, 0.108, 0.136],
    [-0.329, 0.078, 0.088],
    [-0.402, 0.076, 0.076],
  ]),
  calfGeo = profile([
    [0.012, 0.071, 0.079],
    [-0.118, 0.082, 0.091, 0.026],
    [-0.369, 0.065, 0.068, 0.016],
    [-0.384, 0.055, 0.06],
  ]),
  faceGeo = profile([
    [-0.153, 0.048, 0.057, -0.039],
    [-0.103, 0.096, 0.096, -0.023],
    [0.002, 0.117, 0.122, -0.007],
    [0.096, 0.113, 0.114],
    [0.144, 0.048, 0.061],
  ]),
  hairGeo = profile([
    [-0.056, 0.115, 0.097, 0.05],
    [0.049, 0.131, 0.138, 0.005],
    [0.124, 0.103, 0.105, 0.003],
    [0.163, 0.042, 0.053],
    [0.167, 0, 0],
  ]);
function human(shirt = null, pants = 0x243549) {
  const o = group();
  o.arms = [];
  o.legs = [];
  o.knees = [];
  const jacket = shirt || 0xdb5829,
    skin = shirt ? pick([0xc18c6e, 0xce9372, 0xd59a7b, 0xe2ad8b]) : 0xc7916f;
  const hair = shirt ? pick([0x211e1c, 0x211e1a, 0x191919, 0x4f4942, 0x675a50]) : 0x1f2024,
    hat = !shirt || random() < 0.17;
  const shoes = shirt ? pick([0xd7d4cd, 0x312c29, 0x423d38, 0x24323c]) : 0xe6ddce;
  mesh(torsoGeo, mat(jacket), o);
  mesh(faceGeo, mat(skin), o, 0, 1.606, 0);
  mesh(hairGeo, mat(hair), o, 0, 1.611, 0);
  ball(o, skin, 0, 1.47, 0, 0.071, 0.117, 0.071);
  for (let s of [-1, 1]) {
    const l = group(o, s * 0.099, 0.87, 0);
    mesh(thighGeo, mat(pants), l);
    const knee = group(l, 0, -0.377, 0);
    mesh(calfGeo, mat(pants), knee);
    ball(knee, shoes, 0, -0.409, -0.047, 0.085, 0.072, 0.148);
    const a = group(o, s * 0.216, 1.417, 0);
    a.rotation.z = s * 0.087;
    mesh(armGeo, mat(jacket), a);
    ball(a, skin, 0, -0.648, -0.072, 0.058, 0.095, 0.063);
    o.legs.push(l);
    o.arms.push(a);
    o.knees.push(knee);
    ball(o, 0x39291f, s * 0.047, 1.62, -0.118, 0.014, 0.009, 0.008);
  }
  if (hat) {
    let color = shirt ? pick([0x365f74, 0x942b28, 0x968462]) : 0x192834;
    ball(o, color, 0, 1.694, 0.011, 0.143, 0.091, 0.153);
    ball(o, color, 0, 1.681, -0.13, 0.125, 0.015, 0.105);
  } else if (random() < 0.32) ball(o, hair, 0, 1.545, 0.085, 0.122, 0.172, 0.092);
  if (!shirt) {
    box(o, 0x253443, 0, 1.18, 0.147, 0.326, 0.451, 0.189);
    box(o, 0x384952, 0, 1.114, 0.248, 0.29, 0.197, 0.059);
    box(o, 0xeca848, 0, 1.245, 0.259, 0.204, 0.033, 0.026);
    for (let s of [-1, 1]) box(o, 0x2c333a, s * 0.136, 1.298, -0.118, 0.054, 0.277, 0.04);
  }
  shadow(o, 0, 0, 1.06, 0.87, 0.055);
  return o;
}
function boat() {
  const o = group();
  shell(o, 0xf2f0dc, [
    [-3.87, 0.066, 0.49, 0.916],
    [-2.48, 0.974, -0.136, 0.903],
    [-1.27, 1.267, -0.421, 0.79],
    [2.8, 1.24, -0.32, 0.715],
  ]);
  shell(o, 0xbc4827, [
    [-3.85, 0.09, 0.62, 0.769],
    [-2.45, 1.025, 0.21, 0.57],
    [-1.22, 1.3, 0.185, 0.446],
    [2.81, 1.26, 0.102, 0.393],
  ]);
  shell(o, glass, [
    [-1.84, 1.131, 0.74, 0.85],
    [-1.14, 0.94, 0.75, 1.397],
    [-0.84, 0.939, 0.75, 1.38],
  ]);
  for (let s of [-1, 1]) {
    box(o, 0xe6cdb3, s * 0.526, 0.973, 0.057, 0.736, 0.57, 0.613);
    box(o, black, s * 0.565, 0.443, 2.928, 0.579, 0.978, 0.635);
    box(o, 0xffffff, s * 0.565, 0.76, 2.93, 0.58, 0.092, 0.65);
    rod(o, steel, [1.133 * s, 0.912, -1.98], [1.133 * s, 0.912, 2.794], 0.034);
  }
  box(o, 0xead9c5, 0, 0.864, 2.06, 2.05, 0.41, 0.754);
  return o;
}
function aircraft() {
  const o = group();
  shell(o, 0xf4f3ea, [
    [-3.41, 0.31, 0.21, 0.83],
    [-2.36, 0.664, -0.12, 1.02],
    [0.7, 0.63, -0.16, 1.128],
    [4.89, 0.148, 0.43, 0.958],
  ]);
  shell(o, 0x25639e, [
    [-3.36, 0.354, 0.33, 0.636],
    [-2.36, 0.69, 0.221, 0.635],
    [0.8, 0.65, 0.288, 0.674],
    [4.9, 0.166, 0.597, 0.828],
  ]);
  ball(o, glass, 0, 1, -0.26, 0.609, 0.59, 1.64);
  for (let s of [-1, 1]) {
    box(o, 0xf9f5df, 3.12 * s, 0.352, 0.107, 5.3, 0.183, 1.612, -s * 0.124);
    box(o, 0xe55227, 5.625 * s, 0.362, 0.417, 0.551, 0.185, 1.612, -s * 0.124);
    box(o, 0xe65432, 1.04 * s, 0.835, 4.22, 1.991, 0.12, 0.993, -s * 0.204);
  }
  box(o, 0xe86032, 0, 1.35, 4.337, 0.146, 1.75, 1.182).rotation.x = 0.37;
  o.prop = group(o, 0, 0.59, -3.505);
  box(o.prop, black, 0, 0, 0, 0.165, 3, 0.081);
  ball(o, 0x3d4347, 0, 0.59, -3.65, 0.215, 0.215, 0.306);
  return o;
}
function glider() {
  const o = group(),
    b = new Batch();
  function pt(i, j) {
    let a = (i / 12) * 1.2;
    return [sin(a) * 6, 3.25 + cos(a) * 5 + sin(j * PI) * 0.56, 3.4 * j - 1.571 + abs(i) * 0.041];
  }
  for (let i = -12; i < 12; i++)
    for (let j = 0; j < 6; j++) {
      b.quad(
        pt(i, j / 6),
        pt(i + 1, j / 6),
        pt(i + 1, (j + 1) / 6),
        pt(i, (j + 1) / 6),
        j === 0 ? 0x182a43 : abs(i + 2 * j) % 13 < 3 ? 0xffe9b0 : 0xf05724,
      );
    }
  b.finish(basicBatch, o);
  for (let i = -12; i <= 12; i += 4)
    for (let j of [0.1, 0.9]) rod(o, 0xdad8c9, [Math.sign(i) * 0.27, 1.27, 0], pt(i, j), 0.014);
  let person = human();
  o.add(person);
  person.rotation.x = 0.49;
  ball(o, 0x142837, 0, 0.86, 0.52, 0.497, 0.763, 0.427);
  return o;
}
function train(fast) {
  const o = group(),
    paint = fast ? 0xf3f6f4 : 0x245243;
  for (let i = 0; i < 7; i++) {
    const a = group(o);
    box(a, paint, 0, 2.16, 0, 3.22, 3.27, 23.74);
    box(a, fast ? 0x385d94 : 0xe9d4a3, 0, 1.5, 0, 3.254, 0.17, 23.74);
    box(a, glass, 0, 2.62, 0, 3.246, 0.938, 22.93);
    box(a, fast ? 0xd3dbdf : 0x888d89, 0, 3.89, 0, 3.04, 0.282, 23.634);
    for (let n = -10; n <= 10; n += 2) box(a, fast ? black : paint, 0, 2.62, n, 3.276, 0.99, 0.214);
    for (let s of [-1, 1]) {
      box(a, 0x33363b, 0, 0.41, s * 8.4, 2.87, 0.7, 4.2);
      box(a, fast ? 0xdde7ef : paint, 0, 2.11, s * 10.76, 3.268, 2.96, 1.17);
    }
    if (!i) {
      if (fast) {
        shell(a, paint, [
          [-17.8, 0.31, 0.917, 1.71],
          [-16.7, 1.14, 0.68, 1.957],
          [-13.4, 1.58, 0.6, 3.29],
          [-11.66, 1.61, 0.6, 3.967],
        ]);
        ball(a, glass, 0, 2.886, -13.965, 1.207, 0.412, 1.69).rotation.x = -0.343;
      } else box(a, glass, 0, 2.858, -11.91, 2.9, 0.824, 0.095);
      for (let side of [-1, 1]) box(a, whiteLight, side * 0.75, 1.59, fast ? -17.16 : -11.94, 0.482, 0.226, 0.11);
    }
  }
  return o;
}
const makers = [
  human,
  () => car(1),
  () => car(2),
  () => car(3),
  boat,
  aircraft,
  glider,
  () => train(false),
  () => train(true),
];
const modes = ['步行', '运动跑车', '越野车', '厢式货车', '快艇', '轻型飞机', '滑翔伞', '普速列车', '高速列车'];
const fleet = makers.map((f) => {
  const o = f();
  o.visible = false;
  return o;
});
// Spray stays in world space behind the boat as it turns.
const foamTexture = paint(
  64,
  64,
  (c) => {
    const glow = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(1, '#ffffff00');
    c.fillStyle = glow;
    c.fillRect(0, 0, 64, 64);
  },
  false,
);
const foam = new T.BufferGeometry(),
  foamCoords = new Float32Array(420 * 3).fill(-99999);
foam.setAttribute('position', new T.BufferAttribute(foamCoords, 3));
const spray = new T.Points(
  foam,
  new T.PointsMaterial({
    color: 0xe6ffff,
    transparent: true,
    map: foamTexture,
    opacity: 0.62,
    depthWrite: false,
    size: 0.71,
  }),
);
spray.frustumCulled = false;
scene.add(spray);
const bubbles = [];
let bubbleID = 0;
function wake(p, dt) {
  spray.visible = p.mode === 4;
  if (!spray.visible) {
    bubbles.length = 0;
    return;
  }
  if (abs(p.v) > 1)
    for (let i = 0; i < min(20, Math.ceil(abs(p.v) * dt * 11)); i++) {
      const u = sin(p.yaw),
        v = cos(p.yaw),
        side = Math.random() > 0.5 ? 1 : -1,
        k = (0.6 + Math.random() * 0.64) * side,
        r = 1.5 + Math.random() * 1.45;
      bubbles[bubbleID++ % 420] = {
        x: p.x + v * k - u * r,
        z: p.z + u * k + v * r,
        y: p.y,
        dx: v * k * 2,
        dz: u * k * 2,
        life: 0,
      };
    }
  foamCoords.fill(-99999);
  bubbles.forEach((q, i) => {
    q.life += dt;
    if (q.life > 1.8) return;
    q.x += q.dx * dt;
    q.z += q.dz * dt;
    const v = q.life;
    foamCoords.set([q.x, q.y + 0.1 + max(0, 0.29 - v) * sin(v * 11) * 2 - v * v * 0.071, q.z], i * 3);
  });
  foam.attributes.position.needsUpdate = true;
}
