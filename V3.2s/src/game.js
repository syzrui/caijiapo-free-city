const P = { mode: 1, x: 0, y: 0, z: 0, yaw: 0, v: 0, roll: 0, pitch: 0, climb: 0, jump: 0, train: 0, direction: 1 };
let arrivalLabel = null;
let parked = null,
  orbit = 0,
  tilt = 0,
  zoom = 1,
  view = 0,
  lookPointer = null,
  lastLook = -Infinity,
  mouseMode = 'hover',
  dragLook = null,
  assist = false,
  cruise = 0,
  snap = true,
  low = false,
  elapsed = 0,
  phase = 0,
  lastCar = 1;
let lastArea = [1e6, 1e6],
  lastTime = 0,
  lastHUD = -1,
  terrainDirty = true;
const pressed = {};
const highway = chain(
  [
    499359342, 916796663, 499359349, 916796665, 916796664, 916796667, 916796666, 348353632, 916796677, 916796676,
    181154203,
  ].flatMap((id) => {
    const r = roadById.get(id);
    return r.arr.map((s) => [s.x, s.z, s.y]).filter(([x]) => id !== 348353632 || x < -2315);
  }),
);
function nearRamp() {
  return hypot(P.x + 1690, P.z + 850) < 350 && P.mode > 0 && P.mode <= 3;
}
function stationHere() {
  return stations.find((s, i) => {
    let x = P.x - s.rail.x,
      z = P.z - s.rail.z,
      along = x * cos(s.a) + z * sin(s.a),
      out = x * sin(s.a) - z * cos(s.a);
    return (
      abs(along) < (i ? 81 : 59) &&
      out > -13 &&
      out < (i ? 125 : 83) &&
      !(P.mode > 0 && roadAt(P.x, P.z)?.s.name === '自强路')
    );
  });
}
function enter(m, p) {
  arrivalLabel = null;
  clearTimeout(msgTimer);
  $('notice').className = '';
  if (m > 0 && m < 4) lastCar = m;
  for (let o of fleet) o.visible = false;
  if (m === 0 && parked) fleet[parked.mode].visible = true;
  if (m !== 0) parked = null;
  Object.assign(P, { mode: m, v: 0, yaw: 0, roll: 0, pitch: 0, jump: 0, climb: 0, ...p });
  if (m === 5) P.v = 57;
  if (m === 6) P.v = 14;
  if (!('y' in p)) P.y = floorY(P.x, P.z);
  view = 0;
  orbit = 0;
  tilt = 0;
  zoom = 1;
  assist = false;
  snap = true;
  terrainDirty = true;
  fleet[m].visible = true;
  lastHUD = -1;
}
function onRoad(x, z, m = 1, kinds = null) {
  const q = nearest(
    x,
    z,
    allRoads.filter((s) => (kinds ? kinds(s) : s.kind < 6)),
  );
  const p = directionAt(q.s, q.t);
  if (!q.s.one && q.s.width > 8) {
    p.x += cos(p.yaw) * q.s.width * 0.21;
    p.z += sin(p.yaw) * q.s.width * 0.21;
  }
  enter(m, p);
}
function afloat(id, x, z) {
  if (id === 2) {
    if (!inPoly(x, z, world.lake)) {
      x = 1120;
      z = 15250;
    }
    enter(4, { x, z, y: 295.5, yaw: rad(210) });
  } else {
    const q = nearest(x, z, streams[id].arr);
    enter(4, directionAt(q.s, q.t));
  }
}
function visit(i) {
  const [n, x, z, m] = spots[i];
  goal = null;
  parked = null;
  if (i === 4 || i === 5) {
    const st = stations[i - 4];
    enter(0, { x: x + sin(st.a) * (i === 5 ? 55 : 23), z: z - cos(st.a) * (i === 5 ? 55 : 23), yaw: st.a + PI });
    view = 2;
    tilt = i === 5 ? 0.151 : 0.12;
  } else if (m === 4) afloat(i - 6, x, z);
  else if (m >= 5) enter(m, { x, z, y: ground(x, z) + 520, yaw: rad(184) });
  else if (i === 2) {
    enter(1, highway.at(396));
    announce('按 G 沿匝道驶入连霍高速 · 宝鸡方向', 4600);
  } else if (i === 0) {
    const p = roadById.get(291266608).at(312);
    p.x += 2.44 * cos(p.yaw);
    p.z += 2.44 * sin(p.yaw);
    enter(1, p);
  } else if (i === 1) enter(1, roadById.get(763096818).at(1860));
  else if (i === 3) onRoad(x, z, 1, (s) => s.kind === 0);
  else onRoad(x, z, m);
}
function travel(x, z) {
  x = clamp(x, west + 120, east - 120);
  z = clamp(z, north + 120, south - 120);
  let w = water(x, z);
  if (w && w.id < 3) afloat(w.id, x, z);
  else if (P.mode === 5 || P.mode === 6) enter(P.mode, { x, z, y: ground(x, z) + 350, yaw: P.yaw });
  else if (P.mode === 0 && !blocked(x, z, 0.5) && !w) {
    parked = null;
    enter(0, { x, z });
  } else onRoad(x, z, P.mode > 0 && P.mode <= 3 ? P.mode : 1);
}
function switchMode(m) {
  const { x, y, z, yaw, mode } = P;
  if (m === mode) return;
  if (m === 0) {
    if (mode >= 7) {
      visit(mode - 3);
      return;
    }
    if (mode >= 4) {
      onRoad(x, z, 0);
      return;
    }
    parked = { x, z, y, yaw, mode };
    let side = blocked(x - 1.86 * cos(yaw), z - 1.86 * sin(yaw), 0.4) ? 1 : -1;
    const X = x + side * 1.86 * cos(yaw),
      Z = z + side * 1.86 * sin(yaw);
    enter(0, { x: X, z: Z, y: roadAt(X, Z, y)?.y ?? floorY(X, Z), yaw });
  } else if (m < 4) {
    if (mode === 0 && parked && hypot(x - parked.x, z - parked.z) < 7) {
      let pos = parked;
      enter(m, { ...pos, mode: m });
      return;
    }
    if (mode >= 4 || blocked(x, z, 2.5) || (water(x, z) && !roadAt(x, z))) onRoad(x, z, m);
    else enter(m, { x, y: roadAt(x, z, y)?.y ?? floorY(x, z), z, yaw });
  } else if (m === 4) {
    const a = nearest(x, z, streams[0].arr),
      b = nearest(x, z, streams[1].arr);
    if (z > 14350) afloat(2, x, z);
    else afloat(a.d < b.d ? 0 : 1, x, z);
  } else enter(m, { x, z, y: max(y + (mode === 5 || mode === 6 ? 0 : m === 5 ? 360 : 240), ground(x, z) + 80), yaw });
}
function interact() {
  const st = stationHere();
  if (P.mode >= 7) {
    visit(P.mode - 3);
    return;
  }
  if (st && P.mode <= 3) {
    const i = stations.indexOf(st);
    enter(i + 7, { ...st.rail, train: st.at, direction: 1 });
    announce('已乘坐' + st.line + '　·　西安方向　 C 切换视角');
    return;
  }
  if (P.mode === 0) switchMode(lastCar);
  else if (P.mode >= 5) switchMode(6);
  else switchMode(0);
}
function action(k) {
  if (overview) {
    if (k === 'b' || k === 'escape') toggleRelief();
    return;
  }
  if (k === 'b') {
    toggleRelief();
    return;
  }
  if (k === 'escape') {
    if (mouseMode === 'fps') {
      setMouseMode('free');
      return;
    }
    closePanel();
    return;
  }
  if (['h', 'm', 'v'].includes(k)) {
    openPanel({ h: 'help', m: 'atlas', v: 'garage' }[k]);
    return;
  }
  if (panel) return;
  if (k === 'z') {
    toggleMouseCapture();
    return;
  }
  if (k === 'l') toggleLabels();
  if (k === 'f') interact();
  if (k === 'c') {
    view = (view + 1) % 3;
    orbit = 0;
    tilt = 0;
    snap = true;
  }
  if (k === 'r') {
    if (P.mode >= 7) visit(P.mode - 3);
    else if (P.mode === 4) afloat(water(P.x, P.z)?.id ?? 0, P.x, P.z);
    else if (P.mode >= 5) P.y = ground(P.x, P.z) + 480;
    else onRoad(P.x, P.z, P.mode);
  }
  if (k === 'tab') {
    $('hud').hidden = !$('hud').hidden;
    document.body.classList.toggle('clean', $('hud').hidden);
  }
  if (k === 'g' && (assist || nearRamp())) {
    if (assist) {
      assist = false;
      announce('已接管驾驶');
      return;
    }
    const q = nearest(P.x, P.z, highway.arr);
    cruise = q.s.start + q.t * q.s.len;
    assist = true;
    announce('沿蔡家坡互通驶入 G30　·　方向键接管');
  }
  if (k === 'p') {
    low = !low;
    resize();
    announce(low ? '流畅画质' : '精细画质');
  }
  if (/^[1-6]$/.test(k)) switchMode(+k);
  if (k === ' ' && P.mode === 0 && P.jump === 0) P.jump = 5;
}
function normalizeKey(e) {
  return (
    {
      ArrowUp: 'w',
      ArrowDown: 's',
      ArrowLeft: 'a',
      ArrowRight: 'd',
      Space: ' ',
      ShiftLeft: 'shift',
      ShiftRight: 'shift',
      Tab: 'tab',
    }[e.code] || e.code.replace(/^Key|^Digit/, '').toLowerCase()
  );
}
onkeydown = (e) => {
  if (e.target.tagName === 'INPUT' && e.key !== 'Escape') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = normalizeKey(e);
  if (k === 'tab' || k === ' ' || e.code.startsWith('Arrow')) e.preventDefault();
  if (!e.repeat) action(k);
  if (!panel) pressed[k] = true;
};
onkeyup = (e) => (pressed[normalizeKey(e)] = false);
onblur = () => {
  for (let k in pressed) pressed[k] = false;
  resetLook();
};
for (let b of document.querySelectorAll('[data-key]')) {
  const k = b.dataset.key;
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    pressed[k] = true;
    action(k);
  };
  b.onpointercancel = b.onpointerup = () => (pressed[k] = false);
}
// Mouse look has three modes, switched by the top-right button or the Z key:
//   hover — original behaviour: moving the mouse over the canvas turns the camera (no press)
//   free  — ordinary visible cursor: click UI normally, hold the left button and drag to look
//   fps   — pointer lock: camera follows raw mouse movement, Z / Esc releases back to free
const MOUSE_LABEL = { hover: '鼠标：悬停转向', free: '鼠标：自由拖动', fps: '鼠标：FPS 锁定' };
const MOUSE_TITLE = {
  hover: '鼠标视角：悬停转向（移动鼠标即环顾）· 点击按钮或按 Z 切换',
  free: '鼠标视角：自由鼠标（指针可见，按住左键拖动环顾）· 点击按钮或按 Z 切换',
  fps: '鼠标视角：FPS 锁定（鼠标完全跟随）· 按 Z 或 Esc 释放鼠标',
};
const MOUSE_TIP = {
  hover: '点击此按钮或按 <kbd>Z</kbd> 切换：悬停转向 → <b>自由鼠标</b> → <b>FPS 锁定</b>',
  free: '<b>自由鼠标</b>：可点击按钮/界面，按住左键拖动环顾 · 按 <kbd>Z</kbd> 切到 FPS',
  fps: '<b>FPS 锁定</b>：移动鼠标即环顾 · 按 <kbd>Z</kbd> 或 <kbd>Esc</kbd> 释放鼠标',
};
const MOUSE_ANNOUNCE = {
  hover: '鼠标：悬停转向（移动鼠标即环顾）',
  free: '自由鼠标：指针已释放，按住左键拖动环顾 · 按 Z 切换 FPS',
  fps: 'FPS 锁定：移动鼠标环顾 · 按 Z 或 Esc 释放鼠标',
};
const gameCanvas = $('game');
const pointerLocked = () => document.pointerLockElement === gameCanvas;
let lockPending = false;
function applyMouseUI() {
  const b = $('mouseBtn');
  if (b) {
    b.innerHTML = icon('mouse') + '<span>' + MOUSE_LABEL[mouseMode] + '</span><kbd>Z</kbd>';
    b.dataset.mode = mouseMode;
    b.title = MOUSE_TITLE[mouseMode];
  }
  const tip = $('mouseTip');
  if (tip) tip.innerHTML = MOUSE_TIP[mouseMode];
  if (gameCanvas) gameCanvas.style.cursor = mouseMode === 'fps' ? 'none' : mouseMode === 'free' ? (dragLook ? 'grabbing' : 'grab') : 'crosshair';
}
function lockFailed() {
  lockPending = false;
  if (mouseMode === 'fps' && !pointerLocked()) {
    setMouseMode('free', true);
    announce('浏览器未允许锁定鼠标 · 已切换为自由鼠标（按住左键拖动环顾）');
  }
}
function setMouseMode(m, quiet) {
  if (!MOUSE_LABEL[m]) return;
  mouseMode = m;
  resetLook();
  if (m === 'fps') {
    if (!pointerLocked()) {
      lockPending = true;
      try {
        const req = gameCanvas.requestPointerLock && gameCanvas.requestPointerLock();
        if (req && req.catch) req.catch(lockFailed);
      } catch (e) {
        lockFailed();
      }
    }
  } else {
    lockPending = false;
    if (pointerLocked()) document.exitPointerLock();
  }
  applyMouseUI();
  if (!quiet) announce(MOUSE_ANNOUNCE[m]);
}
function cycleMouseMode() {
  const order = ['hover', 'free', 'fps'];
  setMouseMode(order[(order.indexOf(mouseMode) + 1) % order.length]);
}
function toggleMouseCapture() {
  setMouseMode(mouseMode === 'fps' ? 'free' : 'fps');
}
document.addEventListener('pointerlockchange', () => {
  if (pointerLocked()) {
    lockPending = false;
    mouseMode = 'fps';
    resetLook();
    applyMouseUI();
    announce(MOUSE_ANNOUNCE.fps);
  } else if (mouseMode === 'fps') {
    setMouseMode('free', true);
    announce('已释放鼠标 · 自由鼠标模式（按 Z 或点右上角按钮可重新锁定）');
  }
});
document.addEventListener('pointerlockerror', lockFailed);
// FPS mode: raw mouse movement drives the camera as long as the pointer is locked.
document.addEventListener('mousemove', (e) => {
  if (!pointerLocked() || mouseMode !== 'fps' || panel || overview) return;
  lookDelta(clamp(e.movementX || 0, -160, 160), clamp(e.movementY || 0, -160, 160));
});
// The first event after a UI transition establishes a new origin, never a rotation.
function resetLook() {
  lookPointer = null;
  if (dragLook) {
    dragLook = null;
    if (gameCanvas && mouseMode === 'free') gameCanvas.style.cursor = 'grab';
  }
}
function endDragLook() {
  dragLook = null;
  applyMouseUI();
}
function beginLook(e) {
  if (panel || overview || e.altKey) return;
  if (e.pointerType === 'mouse' && mouseMode !== 'hover') return;
  lookPointer = { id: e.pointerId, mouse: e.pointerType === 'mouse', x: e.clientX, y: e.clientY };
}
function lookDelta(dx, dy) {
  if (!dx && !dy) return;
  lastLook = performance.now();
  if (!P.mode) P.yaw += dx * 0.006;
  else orbit = Math.atan2(sin(orbit + dx * 0.006), cos(orbit + dx * 0.006));
  tilt = clamp(tilt + dy * (view === 2 ? -0.004 : 0.004), view === 2 ? -1.28 : -0.25, 1.28);
}
gameCanvas.onpointerenter = (e) => {
  if (e.pointerType === 'mouse' && mouseMode === 'hover') beginLook(e);
};
gameCanvas.onpointerdown = (e) => {
  if (panel || overview) return;
  if (e.pointerType === 'mouse') {
    if (mouseMode !== 'free' || e.button !== 0) return;
    dragLook = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      gameCanvas.setPointerCapture(e.pointerId);
    } catch (err) {}
    gameCanvas.style.cursor = 'grabbing';
    return;
  }
  if (lookPointer && !lookPointer.mouse) return;
  gameCanvas.setPointerCapture(e.pointerId);
  beginLook(e);
};
gameCanvas.onpointerleave =
  gameCanvas.onpointercancel =
  gameCanvas.onlostpointercapture =
    (e) => {
      if (e.pointerId === lookPointer?.id) resetLook();
      if (e.pointerId === dragLook?.id) endDragLook();
    };
gameCanvas.onpointerup = (e) => {
  if (e.pointerType !== 'mouse' && e.pointerId === lookPointer?.id) resetLook();
  if (e.pointerId === dragLook?.id) endDragLook();
};
gameCanvas.onpointermove = (e) => {
  if (panel || overview || e.altKey) {
    resetLook();
    return;
  }
  if (e.pointerType === 'mouse') {
    if (mouseMode === 'fps') return;
    if (mouseMode === 'free') {
      if (!dragLook || e.pointerId !== dragLook.id) return;
      const dx = e.clientX - dragLook.x,
        dy = e.clientY - dragLook.y;
      dragLook.x = e.clientX;
      dragLook.y = e.clientY;
      lookDelta(dx, dy);
      return;
    }
    if (!lookPointer) {
      beginLook(e);
      return;
    }
  } else if (!lookPointer) return;
  if (e.pointerId !== lookPointer.id) return;
  const dx = e.clientX - lookPointer.x,
    dy = e.clientY - lookPointer.y;
  lookPointer.x = e.clientX;
  lookPointer.y = e.clientY;
  lookDelta(dx, dy);
};
$('mouseBtn').onclick = (e) => {
  e.preventDefault();
  cycleMouseMode();
};
applyMouseUI();
// Small read-only hook for QA scripts (does not replace the on-screen button or Z key).
window.__mouse = {
  get mode() {
    return mouseMode;
  },
  get locked() {
    return pointerLocked();
  },
  get pending() {
    return lockPending;
  },
  get drag() {
    return !!dragLook;
  },
  set: (m, quiet) => setMouseMode(m, quiet),
  cycle: cycleMouseMode,
};
document.addEventListener('visibilitychange', resetLook);
$('game').onwheel = (e) => {
  zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.52, 3.9);
};
let audioCtx, gain, engine;
$('sound').onclick = () => {
  soundOn = !soundOn;
  $('sound').innerHTML = icon(soundOn ? 'sound' : 'muted');
  if (!audioCtx) {
    audioCtx = new AudioContext();
    engine = audioCtx.createOscillator();
    engine.type = 'sawtooth';
    const filter = audioCtx.createBiquadFilter();
    filter.frequency.value = 185;
    gain = audioCtx.createGain();
    gain.gain.value = 0;
    engine.connect(filter).connect(gain).connect(audioCtx.destination);
    engine.start();
  }
  audioCtx.resume();
};
const traffic = [];
for (let [id, speed] of [
  [291266608, 12],
  [285872355, 13],
  [763096818, 11],
  [291266609, 12],
  [285872357, 14],
  [275939170, 14],
  [348353632, 26],
  [181154202, 28],
  [763096783, 12],
  [763096776, 11],
  [1079584990, 13],
  [291266614, 9],
  [1241276303, 6],
  [789257697, 13],
  [789257698, 14],
]) {
  const route = roadById.get(id);
  for (let j = 0; j < Math.ceil(route.len / 190); j++) {
    const obj = group(),
      color = pick([0x932d22, 0xf7f5ef, 0x426a90, 0xf3f3e8, 0x344454, 0x766960, 0xe6e5dc]);
    const isCab = (id === 1241276303 || id === 291266614 || j % 4 === 0) && speed < 13;
    box(obj, isCab ? 0x15925d : color, 0, 0.606, 0, 1.87, 0.78, 4.34);
    if (isCab) {
      box(obj, 0xe6c42c, 0, 0.53, 0, 1.88, 0.28, 4.36);
      box(obj, 0xffc949, 0, 1.57, 0, 0.7, 0.18, 0.22);
    }
    box(obj, glass, 0, 1.087, 0, 1.64, 0.69, 2.73);
    box(obj, isCab ? 0x15925d : color, 0, 1.45, 0, 1.63, 0.1, 2.55);
    for (let s of [-1, 1]) {
      box(obj, redLight, s * 0.62, 0.622, 2.181, 0.463, 0.164, 0.032);
      box(obj, whiteLight, s * 0.62, 0.61, -2.181, 0.453, 0.145, 0.032);
      for (let z of [-1.426, 1.423]) cyl(obj, rubber, s * 0.83, 0.307, z, 0.336, 0.336, 0.275).rotation.z = PI / 2;
    }
    shadow(obj, 0, 0, 2.88, 5.72);
    traffic.push({ obj, speed, route, n: (j + (id === 285872355 ? 0.87 : 0.31)) * 186 });
  }
}
function driveTraffic(dt) {
  for (let car of traffic) {
    car.n = (car.n + car.speed * dt) % car.route.len;
    let p = car.route.at(car.n),
      o = car.obj,
      d = hypot(p.x - P.x, p.z - P.z);
    o.visible = d < 520;
    if (!o.visible) continue;
    const s = car.route.arr[0],
      N = laneCount(s);
    // Use the outer right lane of this carriageway.
    const lateral = N <= 1 ? 0 : s.width / 2 - s.width / (2 * N);
    o.position.set(p.x + cos(p.yaw) * lateral, p.y + 0.03, p.z + sin(p.yaw) * lateral);
    o.rotation.y = -p.yaw;
    if (
      P.mode > 0 &&
      P.mode < 4 &&
      d < 4 &&
      hypot(o.position.x - P.x, o.position.z - P.z) < 2.56 &&
      abs(P.y - p.y) < 1.7 &&
      P.v > car.speed
    )
      P.v = car.speed * 0.83;
  }
}
const approach = (v, w, t) => (v < w ? min(w, v + t) : max(w, v - t));
function update(dt) {
  const m = P.mode,
    go = +!!pressed.w - +!!pressed.s,
    turn = +!!pressed.d - +!!pressed.a,
    up = +!!pressed.q - +!!pressed.e;
  if (assist && (go || turn || pressed[' '])) assist = false;
  let walk = m === 0,
    boat = m === 4,
    air = m === 5 || m === 6;
  let o = fleet[m];
  if (m >= 7) {
    const r = tracks[m - 7];
    P.v = approach(P.v, m === 7 ? 32 : 84, dt * (m === 7 ? 3.7 : 6.2));
    P.train += P.v * dt * P.direction;
    if (P.train > r.len - 130 || P.train < 130) {
      P.direction *= -1;
      P.v = 8;
      announce('已到达场景边界，列车折返');
    }
    const p = r.at(P.train);
    Object.assign(P, p);
    if (P.direction < 0) P.yaw += PI;
    for (let [i, a] of o.children.entries()) {
      const n = P.train - i * 24.1 * P.direction,
        b = r.at(n),
        f = r.at(n + 11 * P.direction),
        back = r.at(n - 11 * P.direction);
      a.position.set(b.x, b.y + 0.145, b.z);
      a.rotation.order = 'YXZ';
      a.rotation.y = -atan2(f.x - back.x, back.z - f.z);
      a.rotation.x = atan2(f.y - back.y, 22);
    }
  } else if (assist) {
    P.v = approach(P.v, cruise < 450 ? 12 : cruise < 850 ? 16 : 37, dt * 6);
    cruise += dt * P.v;
    let p = highway.at(cruise),
      b = highway.at(cruise + 6);
    Object.assign(P, p);
    P.yaw = atan2(b.x - p.x, p.z - b.z);
    P.pitch = atan2(b.y - p.y, 6);
    if (cruise >= highway.len - 30) {
      assist = false;
      P.v = 0;
    }
  } else if (air) {
    let plane = m === 5;
    P.v = approach(
      P.v,
      go > 0 ? (plane ? 96 : 25) : go < 0 ? (plane ? 23 : 7) : plane ? 57 : 14,
      dt * (plane ? 18 : 6),
    );
    P.roll = mix(P.roll, -turn * (plane ? 0.83 : 0.49), min(1, dt * 3.1));
    P.yaw -= P.roll * dt * (plane ? 0.71 : 1.95);
    P.climb = mix(P.climb, up * (plane ? 35 : 10) - (plane ? 0 : 1.74), min(1, dt * 3));
    P.pitch = atan2(P.climb, P.v);
    P.x += sin(P.yaw) * P.v * dt;
    P.z -= cos(P.yaw) * P.v * dt;
    P.y = clamp(P.y + P.climb * dt, -100, 4200);
    const h = ground(P.x, P.z),
      block = blocked(P.x, P.z, 2, P.y);
    if (block) P.y = max(P.y, block.y + block.h + 1);
    if (P.y < h + 1.1) {
      if (up < 0 || m === 6) {
        if (water(P.x, P.z)) switchMode(4);
        else {
          parked = null;
          enter(0, { x: P.x, z: P.z, yaw: P.yaw });
          announce('已落地 · V 选择载具');
        }
        return;
      } else P.y = h + 1.2;
    }
    if (plane) o.prop.rotation.z += 40 * dt;
  } else {
    let r = roadAt(P.x, P.z, P.y),
      speed = abs(P.v);
    if (walk) {
      P.v = approach(P.v, go * (pressed.shift ? 7.3 : 3.1), dt * 17);
      P.yaw += turn * dt * 2.47;
      phase += speed * dt * 2.4;
      for (let i = 0; i < 2; i++) {
        o.legs[i].rotation.x = sin(phase + i * PI) * min(0.77, speed * 0.18);
        o.arms[i].rotation.x = -o.legs[i].rotation.x * 0.8;
        o.knees[i].rotation.x = -min(0.85, speed * 0.15) * max(0, cos(phase + i * PI));
      }
    } else {
      const maxV = [0, 63, 48, 35, 29][m],
        ds = [0, 10.7, 8.1, 5.1, 7][m],
        fric = pressed[' '] ? 26 : go && P.v * go < 0 ? 17 : go ? ds : boat ? 2.7 : 1.8;
      let top = boat || r ? maxV : [0, 11, 26, 10][m];
      P.v = approach(P.v, pressed[' '] ? 0 : go > 0 ? top : go < 0 ? -min(top * 0.41, 13) : 0, dt * fric);
      const grip = (boat ? 1.09 : m === 3 ? 1.05 : 1.59) / (1 + speed * 0.037);
      P.yaw += turn * dt * grip * clamp(P.v / 4, -1, 1) * (pressed[' '] ? 1.67 : 1);
      if (r && speed > 5 && !turn && !boat && r.s.kind <= 4) {
        const diff = wrap(r.s.yaw - P.yaw),
          ang = abs(diff) < PI / 2 ? diff : wrap(diff + PI);
        if (abs(ang) < 0.095) P.yaw += ang * min(1, dt * 3.75);
      }
      P.roll = mix(P.roll, -turn * min(boat ? 0.24 : 0.042, speed * 0.004), min(1, dt * 4.3));
    }
    const nx = P.x + sin(P.yaw) * P.v * dt,
      nz = P.z - cos(P.yaw) * P.v * dt;
    const river = water(nx, nz, boat ? 1 : 0),
      rd = roadAt(nx, nz, P.y);
    if (boat) {
      if (river) {
        P.x = nx;
        P.z = nz;
        P.y = river.y + sin(elapsed * 2.22) * 0.049;
        P.pitch = 0.026 * sin(elapsed * 1.88) + abs(P.v) * 0.002;
      } else P.v = -P.v * 0.18;
    } else {
      const floor = rd?.y ?? floorY(nx, nz);
      const hit = blocked(nx, nz, walk ? 0.28 : 1.25, P.y);
      if (hit || (!rd && river) || (!rd && abs(floor - P.y) > 3 && P.jump === 0)) {
        P.v *= -0.18;
      } else {
        P.x = nx;
        P.z = nz;
        if (walk && P.jump !== 0) {
          P.y += P.jump * dt;
          P.jump -= 12 * dt;
          if (P.y <= floor) {
            P.y = floor;
            P.jump = 0;
          }
        } else P.y = floor;
        if (!walk) {
          const dx = sin(P.yaw) * 1.65,
            dz = -cos(P.yaw) * 1.65;
          const sample = (x, z) => roadAt(x, z, P.y)?.y ?? floorY(x, z);
          P.pitch = mix(
            P.pitch,
            clamp(atan2(sample(nx + dx, nz + dz) - sample(nx - dx, nz - dz), 3.3), -0.34, 0.34),
            min(1, dt * 10),
          );
        }
      }
    }
  }
  if (P.x < west + 60 || P.x > east - 60 || P.z < north + 60 || P.z > south - 60) {
    P.x = clamp(P.x, west + 62, east - 62);
    P.z = clamp(P.z, north + 62, south - 62);
    P.yaw += PI;
    P.v = abs(P.v) * 0.5;
    announce('已到场景边界 · 自动调头');
  }
  if (m < 7) {
    o.position.set(P.x, P.y + 0.02, P.z);
    o.rotation.order = 'YXZ';
    o.rotation.set(P.pitch, -P.yaw, P.roll, 'YXZ');
    if (o.wheels) for (let w of o.wheels) w.rotation.x -= (P.v * dt) / 0.36;
  }
  if (mouseMode === 'hover' && (!lookPointer || lookPointer.mouse) && performance.now() - lastLook > 900 && abs(P.v) > 1.2 && m > 0)
    orbit *= Math.exp(-dt * 2);
  if (gain) {
    gain.gain.value = soundOn && m !== 0 && m !== 6 ? 0.022 + min(0.034, abs(P.v) * 0.0011) : 0;
    engine.frequency.value = 36 + min(abs(P.v), 88) * (m > 4 ? 1.36 : 3.1);
  }
  driveTraffic(dt);
}
const follow = v3(),
  look = v3();
function cameraFrame(dt) {
  const m = P.mode,
    air = m === 5 || m === 6,
    train = m >= 7,
    hood = view === 2;
  let yaw = P.yaw + orbit,
    dist = [4.8, 7.55, 8.7, 12, 11, 21, 16, 49, 54][m] * zoom * (view === 1 ? 1.95 : 1);
  let height = [2.29, 3.15, 3.66, 5.6, 4.32, 6.2, 6, 12, 13][m];
  let eye = [1.16, 1.02, 1.21, 1.98, 1.31, 1.4, 2.9, 2.26, 2.26][m];
  if (train) {
    yaw += view === 1 ? -1.13 : -2.2;
    height = view === 1 ? 63 : 37;
  }
  $('cabin').hidden = !(train && hood);
  const ang = tilt + atan2(height - eye, dist / zoom);
  let x = P.x - sin(yaw) * dist * cos(ang),
    z = P.z + cos(yaw) * dist * cos(ang),
    y = P.y + eye + dist * sin(ang);
  let tx = P.x + sin(yaw) * 3,
    tz = P.z - cos(yaw) * 3,
    ty = P.y + eye + (air ? P.pitch * 5 : 0);
  if (!train) fleet[m].visible = !hood;
  if (hood) {
    if (train) {
      x = P.x + cos(P.yaw) * 1.82;
      z = P.z + sin(P.yaw) * 1.82;
      y = P.y + 2.62;
      yaw = P.yaw + PI * 0.41 + orbit;
    } else {
      x = P.x;
      y = P.y + [1.69, 1.26, 1.64, 2.32, 1.68, 1.07, 1.55][m];
      z = P.z;
    }
    tx = x + sin(yaw) * 20;
    tz = z - cos(yaw) * 20;
    ty = y + 20 * (tilt + P.pitch) - 0.68;
  } else if (!air && !train) {
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      if (blocked(mix(P.x, x, t), mix(P.z, z, t), 0.16, mix(P.y + eye, y, t))) {
        const a = max(0.14, t - 0.085);
        x = mix(P.x, x, a);
        z = mix(P.z, z, a);
        y = mix(P.y + eye, y, a);
        break;
      }
    }
  }
  y = max(y, ground(x, z) + 0.57);
  const k = snap ? 1 : 1 - Math.exp(-dt * (hood ? 55 : 13));
  follow.lerp(v3(x, y, z), k);
  look.lerp(v3(tx, ty, tz), k);
  camera.position.copy(follow);
  camera.lookAt(look);
  if (air) camera.rotateZ(-P.roll * 0.21);
  if (train && hood) {
    fleet[m].children[0].visible = false;
  } else if (train) fleet[m].children[0].visible = true;
  sky.position.copy(follow);
  sun.target.position.set(P.x, P.y, P.z);
  sun.position.copy(sun.target.position).addScaledVector(skyMat.uniforms.sunDir.value, 227);
  renderer.shadowMap.enabled = !low && !air;
  scene.fog.density = air ? 0.000106 : train ? 0.00031 : 0.00042;
  snap = false;
}
function resize() {
  reliefDirty = true;
  renderer.setPixelRatio(low ? 0.76 : min(1.6, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
onresize = resize;
resize();
enter(1, { x: -3908, z: -2539.8, yaw: PI / 2 + frontA });
function frame(ms) {
  requestAnimationFrame(frame);
  if (overview) {
    lastTime = ms;
    renderRelief();
    return;
  }
  if (panel) {
    lastTime = ms;
    return;
  }
  let dt = min(0.091, max(0.001, (ms - lastTime) / 1000));
  lastTime = ms;
  if (!qaRig.hold) {
    elapsed += dt;
    const steps = Math.ceil(dt / 0.016);
    for (let i = 0; i < steps; i++) update(dt / steps);
  }
  const vp = window.__cam;
  if (terrainDirty || hypot(lastArea[0] - vp.x, lastArea[1] - vp.z) > 128) {
    scenery(vp.x, vp.z, vp.y - ground(vp.x, vp.z));
    lastArea = [vp.x, vp.z];
    terrainDirty = false;
  }
  skyMat.uniforms.clock.value = waterTime.value = elapsed;
  animatePeople(elapsed);
  walkLocals(elapsed);
  poseCrowd();
  wake(P, dt);
  cameraFrame(dt);
  qaCamApply();
  markNearby();
  if (ms - lastHUD > 62 || lastHUD < 0) {
    refreshHUD();
    lastHUD = ms;
  }
  renderer.render(scene, camera);
  $('loading').hidden = true;
}
requestAnimationFrame(frame);
