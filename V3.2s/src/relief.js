// The satellite overview uses an independent metric terrain mesh and camera.
let relief = null,
  overview = false,
  reliefDirty = false;
function buildRelief() {
  const root = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 10, 110000);
  const graph = new T.Group();
  root.add(graph);
  root.background = col('#0c1d29');
  root.add(new T.HemisphereLight(0xfffdfa, 0xb7c5bf, 1.96));
  const light = new T.DirectionalLight(0xffedd7, 2.38);
  light.position.set(-0.4, 1, 0.43);
  root.add(light);
  const g = new T.PlaneGeometry(27200, 38400, 680, 960);
  g.rotateX(-PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i) + 9600;
    pos.setXYZ(i, x, ground(x, z), z);
  }
  g.computeVertexNormals();
  const land = mesh(g, new T.MeshLambertMaterial({ map: sat, color: 0xffffff }), graph, 0, 0, 0, false);
  const sides = new Batch();
  for (const [[x1, z1], [x2, z2]] of [
    [
      [west, north],
      [east, north],
    ],
    [
      [east, north],
      [east, south],
    ],
    [
      [east, south],
      [west, south],
    ],
    [
      [west, south],
      [west, north],
    ],
  ]) {
    const n = hypot(x2 - x1, z2 - z1) / 40;
    for (let i = 0; i < n; i++) {
      const a = mix(x1, x2, i / n),
        b = mix(z1, z2, i / n),
        c = mix(x1, x2, (i + 1) / n),
        d = mix(z1, z2, (i + 1) / n);
      sides.quad([a, -390, b], [c, -390, d], [c, ground(c, d), d], [a, ground(a, b), b], 0x273e47);
    }
  }
  sides.finish(basicBatch, graph, false);
  function path(coords, tint, width) {
    const p = [];
    for (let j = 1; j < coords.length; j++) {
      const [u, v] = coords[j - 1],
        [x, z] = coords[j],
        n = Math.ceil(hypot(u - x, v - z) / 44);
      for (let i = 0; i < n; i++) {
        const a = mix(u, x, i / n),
          b = mix(v, z, i / n);
        p.push(v3(a, ground(a, b) + 24, b));
      }
    }
    let g = new T.BufferGeometry().setFromPoints(p);
    const line = new T.Line(
      g,
      new T.LineBasicMaterial({ color: tint, transparent: true, opacity: 0.94, depthTest: false, depthWrite: false }),
    );
    line.renderOrder = width;
    graph.add(line);
  }
  path(world.border, 0xffd361, 5);
  path(world.rails[0], 0xffb197, 2);
  path(world.rails[1], 0xc0e8ff, 2);
  for (let p of world.rivers.slice(0, 2)) path(p, 0x59e3ff, 3);
  path(world.lake, 0x59e3ff, 3);
  for (let r of world.roads) if (r[1] === 'G30 连霍高速') path(r[5], 0xfff7ab, 2);
  const markers = [
    ['蔡家坡站', -3810, -2474, 4],
    ['岐山站', -2456, 2745, 5],
    ['五丈原', -876, 4225, 9],
    ['斜峪关水库', 1120, 15860, 8],
    ['渭河', 3910, -430, 6],
    ['石头河', 455, 6850, 7],
    ['秦岭北麓', -5390, 13230, 11],
    ['蔡家坡互通', -1609, -840, 2],
  ];
  for (let [n, x, z, i] of markers) {
    const b = document.createElement('button');
    b.innerText = n;
    b.className = 'poi';
    b.onclick = () => {
      toggleRelief();
      goal = null;
      if (i === 6 || i === 7) afloat(i - 6, x, z);
      else if (i === 11) enter(5, { x, z, y: ground(x, z) + 650, yaw: rad(78) });
      else visit(i);
    };
    $('pins').appendChild(b);
  }
  return { root, cam, graph, land, markers, angle: -0.38, elev: 0.77, span: 23500, x: -1520, z: 6910, factor: 2 };
}
function renderRelief() {
  if (!reliefDirty) return;
  reliefDirty = false;
  const { root, cam, span, angle, elev, x, z, graph, markers, factor } = relief;
  graph.scale.y = factor;
  cam.position.set(x + sin(angle) * cos(elev) * 54000, sin(elev) * 54000, z + cos(angle) * cos(elev) * 54000);
  cam.lookAt(x, 0, z);
  const w = span * camera.aspect;
  Object.assign(cam, { left: -w * 0.5, right: w * 0.5, top: span * 0.5, bottom: -span * 0.5 });
  cam.updateProjectionMatrix();
  renderer.shadowMap.enabled = false;
  renderer.render(root, cam);
  const used = [];
  for (let [i, [name, u, v]] of markers.entries()) {
    const q = v3(u, (ground(u, v) + 36) * factor, v).project(cam),
      a = ((q.x + 1) * innerWidth) / 2,
      b = ((1 - q.y) * innerHeight) / 2;
    const pin = $('pins').children[i];
    pin.hidden =
      used.some(([x, z]) => abs(x - a) < 114 && abs(z - b) < 38) ||
      a < 50 ||
      b < 84 ||
      a > innerWidth - 50 ||
      b > innerHeight - 72;
    if (!pin.hidden) {
      pin.style.left = a + 'px';
      pin.style.top = b + 'px';
      used.push([a, b]);
    }
  }
  $('reliefScale').innerText = '高程 ×' + factor + '　·　纵向视野 ' + (span / 1000).toFixed(1) + ' km';
}
function toggleRelief() {
  closePanel();
  if (typeof mouseMode !== 'undefined' && mouseMode === 'fps') setMouseMode('free', true);
  overview = !overview;
  $('overview').hidden = !overview;
  $('hud').hidden = overview;
  $('cabin').hidden = true;
  document.body.classList.toggle('clean', overview);
  if (!relief) relief = buildRelief();
  if (overview) {
    reliefDirty = true;
    renderRelief();
  } else {
    terrainDirty = true;
    snap = true;
  }
}
$('back').onclick = toggleRelief;
$('reliefScale').onclick = () => {
  relief.factor = relief.factor === 1 ? 2 : 1;
  reliefDirty = true;
};
$('resetView').onclick = () => {
  Object.assign(relief, { angle: -0.38, elev: 0.77, span: 23500, x: -1520, z: 6910 });
  reliefDirty = true;
};
let draggingMap = null;
const plane = $('rotate');
plane.oncontextmenu = (e) => e.preventDefault();
plane.onpointerdown = (e) => {
  plane.setPointerCapture(e.pointerId);
  draggingMap = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey };
};
plane.onpointermove = (e) => {
  if (!draggingMap) return;
  let dx = e.clientX - draggingMap.x,
    dy = e.clientY - draggingMap.y;
  if (draggingMap.pan) {
    const scale = relief.span / innerHeight,
      a = relief.angle;
    relief.x = clamp(relief.x - scale * (dx * cos(a) + (dy * sin(a)) / sin(relief.elev)), west, east);
    relief.z = clamp(relief.z - scale * ((dy * cos(a)) / sin(relief.elev) - dx * sin(a)), north, south);
  } else {
    relief.angle -= dx * 0.006;
    relief.elev = clamp(relief.elev + dy * 0.005, 0.19, 1.56);
  }
  draggingMap.x = e.clientX;
  draggingMap.y = e.clientY;
  reliefDirty = true;
};
plane.onpointercancel = plane.onpointerup = () => (draggingMap = null);
plane.onwheel = (e) => {
  relief.span = clamp(relief.span * Math.exp(e.deltaY * 0.001), 900, 47000);
  reliefDirty = true;
};
