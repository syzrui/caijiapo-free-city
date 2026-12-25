const paths = {
  time: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  garage: 'M3 10l2.5-5h13l2.5 5v8H3zM3 10h18M6 14h2m8 0h2M5 18v2m14-2v2',
  atlas: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 5 2.2c-1 .8-2 1-2 2.8m0 3h.01',
  muted: 'M10 5L5 9H2v6h3l5 4zM16 9l6 6m0-6l-6 6',
  sound: 'M10 5L5 9H2v6h3l5 4zM15 8q4 4 0 8m3-11q7 7 0 14',
  walk: 'M15 4a1.6 1.6 0 1 1-3 0 1.6 1.6 0 1 1 3 0M6 12l2-4 5-1 2 4 4 1m-7-4-2 6 4 2 2 6M9 16l-4 6',
  truck:
    'M2 6h12v11H8m-4 0H2zm12 4h4l4 4v3h-2m-4 0h-2M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  boat: 'M4 17l-2-6 10-3 10 3-2 6M6 9V5h12v4M12 5V2M2 20q3-3 5 0t5 0q3-3 5 0t5 0',
  plane: 'M12 2q2 0 2 3v4l8 5v2l-8-2v4l3 2v2l-5-1-5 1v-2l3-2v-4l-8 2v-2l8-5V5q0-3 2-3',
  glider: 'M2 11a10 8 0 0 1 20 0Q12 5 2 11Zm0 0 10 9 10-9M8 9l4 11 4-11M12 19v3',
  train: 'M5 15V6q0-3 4-3h6q4 0 4 3v9q0 3-3 3H8q-3 0-3-3M5 11h14M8 15h.1m7.9 0h.1M8 18l-3 4m11-4 3 4M8 6h8',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  mouse: 'M12 3q6 0 6 6v6q0 6-6 6t-6-6V9q0-6 6-6M12 3v7m-6 0h12',
};
const icon = (k) => '<svg viewBox="0 0 24 24"><path d="' + paths[k] + '"/></svg>';
const symbols = ['walk', 'garage', 'garage', 'truck', 'boat', 'plane', 'glider', 'train', 'train'];
const tips = [
  '下车自由行走',
  '轻巧灵敏 · 公路',
  '四轮驱动 · 山路',
  '重载慢行 · 城区',
  '前往最近水域',
  '空中起飞 · 自由巡航',
  '空中展开 · 低速滑翔',
  '蔡家坡站 · 陇海铁路',
  '岐山站 · 西宝高铁',
];
const spots = [
  ['岐山大道', -1858, -1710, 1],
  ['凤凰西路', -2550, -2201, 1],
  ['蔡家坡收费站', -1790, -829, 1],
  ['G30 连霍高速', -2940, -721, 1],
  ['蔡家坡站', stations[0].x, stations[0].z, 0],
  ['岐山站', stations[1].x, stations[1].z, 0],
  ['渭河', -2730, 60, 4],
  ['石头河', 680, 2540, 4],
  ['斜峪关水库', 1010, 15390, 4],
  ['五丈原村', -876, 4225, 2],
  ['北坡公园上空', -3490, -3450, 6],
  ['秦岭北麓', 1620, 12250, 5],
];
let panel = '',
  msgTimer,
  goal = null,
  clockIndex = 0,
  soundOn = false;
const palettes = [
  ['15:30', '#328bd1', '#d8e9ee', '#fffdf4', 0xffe4c1, 2.2, 1.76, [0.74, 0.92, -0.57]],
  ['18:40', '#536eac', '#ffd49e', '#ffcfac', 0xffb170, 2.52, 1.19, [-1, 0.38, 0.35]],
  ['07:10', '#568eca', '#ffedcf', '#fff2da', 0xffd092, 2.12, 1.66, [1, 0.54, 0.25]],
];
function changeTime(n) {
  clockIndex = n % palettes.length;
  const [text, h, l, c, light, power, skyPow, dir] = palettes[clockIndex];
  $('time').innerHTML = icon('time') + text;
  skyMat.uniforms.high.value.set(h);
  skyMat.uniforms.low.value.set(l);
  skyMat.uniforms.cloud.value.set(c);
  skyMat.uniforms.sunDir.value.set(...dir).normalize();
  sun.color.set(light);
  sun.intensity = power;
  hemi.intensity = skyPow;
  curtainLight.opacity = [0.11, 0.88, 0.36][clockIndex];
  scene.fog.color.set(l);
}
function announce(text, ms = 2700) {
  clearTimeout(msgTimer);
  $('notice').textContent = text;
  $('notice').className = 'show';
  msgTimer = setTimeout(() => ($('notice').className = ''), ms);
}
function closePanel() {
  resetLook();
  panel = '';
  $('overlay').hidden = true;
  $('content').replaceChildren();
  $('panel').className = '';
}
function openPanel(key) {
  resetLook();
  if (typeof mouseMode !== 'undefined' && mouseMode === 'fps') setMouseMode('free', true);
  if (key === panel) {
    closePanel();
    return;
  }
  panel = key;
  $('overlay').hidden = false;
  $('panel').className = key === 'atlas' ? 'mapopen' : '';
  $('title').textContent = { atlas: '蔡家坡全域', garage: '出行方式', help: '操作指南' }[key];
  for (let k in pressed) pressed[k] = false;
  const root = $('content');
  if (key === 'garage') {
    root.innerHTML =
      '<div class="choices">' +
      modes
        .map(
          (n, i) =>
            '<button class="option ' +
            (i === P.mode ? 'current' : '') +
            '" data-index="' +
            i +
            '">' +
            icon(symbols[i]) +
            '<div><b>' +
            n +
            '</b><span>' +
            tips[i] +
            '</span></div></button>',
        )
        .join('') +
      '</div><div class="note">数字键 1–6 快速换乘载具。选择列车将先前往对应车站，在站前按 F 乘车。</div>';
    root.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.index;
          closePanel();
          if (i >= 7) visit(i - 3);
          else switchMode(i);
        }),
    );
  } else if (key === 'help') {
    root.innerHTML =
      '<div class="notes">' +
      [
        [
          '驾驶与步行',
          'W / S 前进、制动和倒车，A / D 转向。空格手刹或跳跃，Shift 加速跑。F 上下车，R 回到附近道路。',
        ],
        ['切换载具', '按 V 选择出行方式。1 跑车，2 越野车，3 货车，4 快艇，5 飞机，6 滑翔伞。'],
        ['收费站与高速', '地图选择蔡家坡收费站，按 G 沿匝道自动驶入 G30 宝鸡方向，按方向键接管。'],
        ['飞机与滑翔伞', 'Q 爬升，E 下降，W / S 调速。飞机按 6 可切换滑翔伞。降至地面自动落地。'],
        ['乘坐列车', '在站前按 F 上车，列车自动行驶。C 切换车窗与外部视角，F 结束乘车并返回出发站。'],
        [
          '地图与相机',
          '按 B 查看三维地形，M 搜地名，L 开关地标。点图钉定位，点名称直达。C 切换视角，Tab 隐藏界面。滚轮拉近拉远。',
        ],
        [
          '鼠标与视角切换',
          '右上角按钮或按 Z 键循环切换：悬停转向（默认，鼠标移动即环顾）→ 自由鼠标（指针可见，按住左键拖动环顾，可点击按钮/界面）→ FPS 锁定（鼠标完全跟随移动）。FPS 锁定下按 Z 或 Esc 释放鼠标回到自由鼠标。按住 Alt 暂停跟随；触屏直接拖动环顾。打开菜单（H / M / V / B）时自动释放鼠标。',
        ],
        ['行船', '按 4 到最近的水域。地图可直达两河与水库，F 返回岸上。游戏航行范围经过调整。'],
        ['画质与音效', '点击时间切换光照，点击扬声器开启声音。按 P 切换画质，Esc 关闭菜单。'],
      ]
        .map(([a, b]) => '<div><b>' + a + '</b>' + b + '</div>')
        .join('') +
      '</div><div class="note">地理数据 © OpenStreetMap contributors · Copernicus DEM GLO-30 · Sentinel-2 2026.12.03 · CMAB · East Asian Buildings。场景包含推算建模，仅供游戏探索。</div>';
  } else initMap(root);
}
for (let k of ['garage', 'atlas', 'help']) {
  $(k).innerHTML = icon(k);
  $(k).onclick = () => openPanel(k);
}
$('time').onclick = () => changeTime(clockIndex + 1);
$('close').onclick = closePanel;
$('minimap').onclick = () => openPanel('atlas');
$('overlay').onclick = (e) => {
  if (e.target === $('overlay')) closePanel();
};
$('sound').innerHTML = icon('muted');
changeTime(0);
function drawLine(c, p, color, w, fill = false) {
  c.beginPath();
  for (let a of p) c.lineTo(a[0], a[1]);
  if (fill) {
    c.fillStyle = color;
    c.fill();
  } else {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
}
const charts = {};
function chart(satellite) {
  if (charts[satellite]) return charts[satellite];
  const m = document.createElement('canvas');
  m.width = 3400;
  m.height = 4800;
  const c = m.getContext('2d');
  c.scale(0.125, 0.125);
  c.translate(-west, -north);
  c.fillStyle = '#192e38';
  c.fillRect(west, north, 27200, 38400);
  if (!satellite) {
    c.fillStyle = '#30464b';
    for (let [x, z, w, d] of world.buildings) c.fillRect(x - w / 2, z - d / 2, w, d);
  } else {
    c.globalAlpha = 0.86;
    c.drawImage(sat.image, west, north, 27200, 38400);
    c.globalAlpha = 1;
  }
  c.lineJoin = c.lineCap = 'round';
  for (let p of world.rivers) drawLine(c, p, '#278da6', p[0][3]);
  drawLine(c, world.lake, '#278da6', 0, true);
  for (let [k, , , , w, p] of world.roads)
    if (k < 6 || (k === 7 && w > 7))
      drawLine(c, p, k === 0 ? '#ffc665' : k < 4 ? '#d3dcdc' : '#779199', k === 0 ? 23 : k < 4 ? 15 : 8);
  c.setLineDash([20, 14]);
  for (let p of world.rails) drawLine(c, p, '#f3b19d', 14);
  c.setLineDash([85, 46]);
  drawLine(c, world.border, '#ffe68d', 24);
  c.setLineDash([]);
  return (charts[satellite] = m);
}
function arrow(c, x, y, yaw, r) {
  c.save();
  c.translate(x, y);
  c.rotate(yaw);
  c.beginPath();
  c.moveTo(0, -r);
  c.lineTo(r * 0.67, r * 0.8);
  c.lineTo(0, r * 0.46);
  c.lineTo(-r * 0.67, r * 0.8);
  c.closePath();
  c.lineWidth = r * 0.14;
  c.strokeStyle = '#142134';
  c.stroke();
  c.fillStyle = '#51ebff';
  c.fill();
  c.restore();
}
function initMap(root) {
  root.innerHTML =
    '<div class="mapframe"><div class="directory"><input type="search" id="findPlace" placeholder="搜街道、车站、商铺或村名" aria-label="搜索地点"><div id="filters"></div><small id="resultCount"></small><div class="list" id="results"></div>' +
    '</div><div class="mapbox"><canvas id="big"></canvas><div class="maptools"><button class="mapbtn" id="relief">3D 地形</button><button id="layer" class="mapbtn">卫星影像</button><button id="center" class="mapbtn">定位</button><button id="plus" class="mapbtn">＋</button><button id="minus" class="mapbtn">−</button></div><div id="infoPlace" hidden></div><div id="roadInfo" hidden></div><span class="credit">© OpenStreetMap contributors · Copernicus Sentinel-2　2026.12.03</span></div></div><div class="note">点名称直达　·　滚轮放大，悬停路面查看车道依据　·　L 开关地标　·　黄色虚线为参考镇界，建筑与巷道含推建</div>';
  $('relief').onclick = toggleRelief;
  let matches = () => entries,
    focused = null,
    targets = [];
  const m = $('big'),
    c = m.getContext('2d'),
    w = (m.width = m.clientWidth * 2),
    h = (m.height = m.clientHeight * 2);
  let cx = P.x,
    cz = P.z,
    zoom = min(w / 6500, h / 4560),
    drag = null,
    photo = false;
  const tip = $('roadInfo');
  function draw() {
    tip.hidden = true;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#101f2b';
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(zoom, zoom);
    c.translate(-cx, -cz);
    if (zoom < 0.34) c.drawImage(chart(photo), west, north, 27200, 38400);
    else {
      if (photo) {
        c.globalAlpha = 0.84;
        c.drawImage(sat.image, west, north, 27200, 38400);
        c.globalAlpha = 1;
      }
      streetMap(c, cx, cz, w, h, zoom, photo);
    }
    c.restore();
    c.font = 'bold 23px Microsoft YaHei';
    c.textAlign = 'left';
    c.lineWidth = 6;
    c.strokeStyle = '#0c1929';
    c.lineJoin = 'round';
    const labels = [];
    targets = [];
    function mark(x, z, n, color, priority = false, place = null) {
      let a = (x - cx) * zoom + w / 2,
        b = (z - cz) * zoom + h / 2;
      if (a < 0 || a > w - 10 || b < 8 || b > h - 10) return;
      c.fillStyle = color;
      c.beginPath();
      c.arc(a, b, priority ? 9 : 5.6, 0, TAU);
      c.fill();
      const width = c.measureText(n).width + 30;
      // Keep the fuel label on the west side too. Try the other side of any
      // pin when its text would collide with a neighbour or leave the map.
      const pinLeft = n === '东六路加油站' || n === '杨晓梅中医内科诊所' || n === '岐乡食府';
      const offsets = pinLeft ? [12 - width, 0] : [0, 12 - width];
      if (place) targets.unshift([a, b, 13, place]);
      // At street scale draw congested village shop names on separate lines.
      // Leaders point back to the true pin and do not change the hit position.
      if (place?.model?.gongliu && zoom >= 1.44) {
        const side = cos(place.model.a) > 0 ? -1 : 1;
        for (let row = 1; row <= 3; row++) {
          const y = b + side * (row * 44);
          const left = clamp(a - width * 0.5, 0, w - width);
          if (
            y < 18 ||
            y > h - 22 ||
            labels.some(([u, v, len]) => u < left + width && u + len > left && abs(v - y) < 39)
          )
            continue;
          c.save();
          c.strokeStyle = color;
          c.lineWidth = 1.7;
          c.beginPath();
          c.moveTo(a, b);
          c.lineTo(a, y - side * 16);
          c.stroke();
          c.restore();
          c.strokeText(n, left + 15, y + 7);
          c.fillText(n, left + 15, y + 7);
          labels.push([left, y, width]);
          targets.push([left, y, width, place]);
          return;
        }
      }
      for (const offset of offsets) {
        const left = a + offset;
        if (
          left < 0 ||
          left + width > w ||
          labels.some(([u, v, len]) => u < left + width && u + len > left && abs(v - b) < 39)
        )
          continue;
        if (place) targets.push([left, b, width, place]);
        const tx = offset === 0 ? a + 17 : left;
        c.strokeText(n, tx, b + 7);
        c.fillText(n, tx, b + 7);
        labels.push([left, b, width]);
        break;
      }
    }
    if (zoom > 0.26)
      for (const p of sites)
        if (p.foot) {
          c.save();
          c.beginPath();
          for (let [x, z] of p.foot) c.lineTo((x - cx) * zoom + w / 2, (z - cz) * zoom + h / 2);
          c.fillStyle = p.tag + '24';
          c.strokeStyle = p.tag + '90';
          c.lineWidth = 1.5;
          c.fill();
          c.stroke();
          c.restore();
        }
    if (focused) mark(focused.x, focused.z, focused.n, '#fff087', true, focused);
    if (goal && goal !== focused) mark(goal.x, goal.z, goal.n || '目的地', '#ffde6d', true, goal.n ? goal : null);
    const info = $('infoPlace');
    info.hidden = !focused;
    if (focused) {
      const [lng, lat] = geo(focused.x, focused.z);
      info.textContent =
        focused.n + '　·　' + focused.grade + '　｜　参考位置 ' + lng.toFixed(5) + '° E　' + lat.toFixed(5) + '° N';
    }
    if (zoom > 0.5) {
      c.save();
      c.font = 'bold 20px Microsoft YaHei';
      c.lineWidth = 5;
      for (let t of shops) {
        if (t.gongliu || zoom < 2.5 || abs(t.x - cx) > w / (2 * zoom) || abs(t.z - cz) > h / (2 * zoom)) continue;
        const a = (t.x - cx) * zoom + w / 2,
          b = (t.z - cz) * zoom + h / 2;
        if (labels.some(([u, v, l]) => u < a + 105 && u + l > a && abs(v - b) < 32)) continue;
        c.strokeText(t.n, a, b, 101);
        c.fillStyle = '#ffcb9f';
        c.fillText(t.n, a, b, 101);
        labels.push([a, b, 105]);
      }
      c.restore();
    }
    const area = focused?.mapView;
    const subset = area
      ? entries.filter((p) => abs(p.x - area.x) < area.width / 2 && abs(p.z - area.z) < area.depth / 2)
      : matches();
    for (let p of subset)
      if (
        p !== focused &&
        p !== goal &&
        (p.priority < 100 || p.cat === '村落' || zoom > 0.18 || subset.length < entries.length)
      )
        mark(p.x, p.z, p.n, p.tag, p.priority < 100, p);
    if (zoom >= 0.66) {
      c.save();
      c.textAlign = 'center';
      c.font = '600 20px Microsoft YaHei';
      c.lineWidth = 6;
      c.strokeStyle = '#11222b';
      const used = new Set();
      for (const road of world.roads) {
        const [kind, baseName, one, , , path, id] = road;
        const n = mapRoadName(id, baseName, cx, cz);
        if (!n || used.has(n) || kind >= 6 || id <= -112 || (kind === 5 && zoom < 1)) continue;
        let pick = null;
        for (let i = 1; i < path.length; i++) {
          const [x, z] = path[i - 1],
            [X, Z] = path[i],
            dx = X - x,
            dz = Z - z,
            len = hypot(dx, dz);
          if (id === 763096784 && z >= -1369) continue;
          const span = c.measureText(n).width + 36;
          if (len * zoom < span) continue;
          for (let t of [0.5, 0.25, 0.75]) {
            const a = (x + dx * t - cx) * zoom + w / 2,
              b = (z + dz * t - cz) * zoom + h / 2;
            if (a < span / 2 + 8 || a > w - span / 2 - 8 || b < 102 || b > h - 100) continue;
            if (
              labels.some(
                ([u, v, l]) =>
                  u < a + span / 2 && u + l > a - span / 2 && abs(v - b) < (abs(dz) > abs(dx) ? span * 0.58 : 46),
              )
            )
              continue;
            let d = hypot(a - w / 2, b - h / 2);
            if (!pick || d < pick.d) pick = { d, a, b, angle: atan2(dz, dx), span };
          }
        }
        if (!pick) continue;
        const { a, b, angle, span } = pick,
          reverse = cos(angle) < 0;
        c.save();
        c.translate(a, b);
        c.rotate(angle + (reverse ? PI : 0));
        c.fillStyle = id < 0 ? '#d9cfb5' : '#edf4f6';
        const name = one ? (reverse ? '← ' + n : n + ' →') : n;
        c.strokeText(name, 0, 7);
        c.fillText(name, 0, 7);
        c.restore();
        used.add(n);
        labels.push([a - span / 2, b, span]);
      }
      c.restore();
    }
    arrow(c, (P.x - cx) * zoom + w / 2, (P.z - cz) * zoom + h / 2, P.yaw, 24);
  }
  const zoomAt = (f, a = 0, b = 0) => {
    const t = clamp(zoom * f, 0.019, 5.6);
    cx += a * (1 / zoom - 1 / t);
    cz += b * (1 / zoom - 1 / t);
    zoom = t;
    draw();
  };
  m.onwheel = (e) => {
    e.preventDefault();
    zoomAt(e.deltaY > 0 ? 0.77 : 1.3, e.offsetX * 2 - w / 2, e.offsetY * 2 - h / 2);
  };
  m.onpointerleave = () => {
    tip.hidden = true;
  };
  m.onpointerdown = (e) => {
    tip.hidden = true;
    m.setPointerCapture(e.pointerId);
    drag = [e.offsetX, e.offsetY, cx, cz];
  };
  m.onpointermove = (e) => {
    if (drag) {
      cx = drag[2] + ((drag[0] - e.offsetX) * 2) / zoom;
      cz = drag[3] + ((drag[1] - e.offsetY) * 2) / zoom;
      draw();
    } else if (zoom >= 0.34) {
      const x = cx + (e.offsetX * 2 - w / 2) / zoom,
        z = cz + (e.offsetY * 2 - h / 2) / zoom;
      const p = nearest(x, z, roadGrid.at(x, z), max(12, 9 / zoom));
      tip.hidden = !p || p.d > p.s.width / 2 + 7 / zoom;
      if (tip.hidden) return;
      const s = p.s,
        n = laneCount(s);
      const dir = s.one ? '单向' : n === 1 ? '双向共用' : '双向共';
      const way = s.id <= -101 ? '（线位推建）' : '';
      const text = s.kind === 7 ? '步行等路径' : dir + n + ' 车道 · ' + laneBasis(s);
      tip.textContent = (s.name || '未命名道路') + way + '　' + text + '　模拟路宽 ' + s.width + ' 米';
      tip.style.left = clamp(e.offsetX + 14, 8, max(8, m.clientWidth - tip.offsetWidth - 8)) + 'px';
      tip.style.top = clamp(e.offsetY - 50, 8, max(8, m.clientHeight - tip.offsetHeight - 8)) + 'px';
    }
  };
  m.onpointerup = (e) => {
    if (drag && hypot(drag[0] - e.offsetX, drag[1] - e.offsetY) < 4) {
      const x = clamp(cx + (e.offsetX * 2 - w / 2) / zoom, west + 80, east - 80),
        z = clamp(cz + (e.offsetY * 2 - h / 2) / zoom, north + 80, south - 80);
      const point = targets.find(
        ([a, b, len]) => e.offsetX * 2 > a - 12 && e.offsetX * 2 < a + len && abs(e.offsetY * 2 - b) < 19,
      )?.[3];
      goal = point
        ? goal === point
          ? null
          : point
        : goal && hypot(goal.x - x, goal.z - z) * zoom < 18
          ? null
          : { x, z };
      focused = point || null;
      draw();
    }
    drag = null;
  };
  m.ondblclick = (e) => {
    goal = null;
    const x = cx + (e.offsetX * 2 - w / 2) / zoom,
      z = cz + (e.offsetY * 2 - h / 2) / zoom;
    closePanel();
    if (focused) landing(focused);
    else travel(x, z);
  };
  $('layer').onclick = () => {
    photo = !photo;
    $('layer').textContent = photo ? '路网图' : '卫星影像';
    draw();
  };
  $('center').onclick = () => {
    focused = null;
    cx = P.x;
    cz = P.z;
    zoom = 0.28;
    draw();
  };
  $('plus').onclick = () => zoomAt(1.56);
  $('minus').onclick = () => zoomAt(0.64);
  matches = directory(
    root,
    () => {
      focused = null;
      draw();
    },
    (p) => {
      focused = p;
      cx = p.x;
      cz = p.z;
      zoom = p.cat === '商业' ? 2.03 : 1.25;
      if (p.mapView) {
        cx = p.mapView.x;
        cz = p.mapView.z;
        zoom = min(w / p.mapView.width, h / p.mapView.depth);
      }
      draw();
    },
  );
  draw();
}
const radar = $('radar').getContext('2d'),
  dial = $('dial').getContext('2d'),
  compass = $('compass').getContext('2d');
function radarDraw() {
  const c = radar,
    q = P.mode >= 5 ? 0.104 : 0.53;
  c.save();
  c.clearRect(0, 0, 480, 480);
  c.translate(240, 240);
  c.rotate(-P.yaw);
  c.scale(q, q);
  c.translate(-P.x, -P.z);
  c.fillStyle = '#18272f';
  c.fillRect(west, north, 27200, 38400);
  c.lineJoin = c.lineCap = 'round';
  for (let p of world.rivers) drawLine(c, p, '#25778e', p[0][3]);
  drawLine(c, world.lake, '#25778e', 0, true);
  for (let t of chunks.values())
    if (abs(t.x - P.x) < 245 / q + 310 && abs(t.z - P.z) < 245 / q + 310) {
      c.fillStyle = '#3a4b50';
      if (q > 0.2) for (let b of t.houses) c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
      for (let s of t.segments)
        if (s.kind < 7) {
          c.strokeStyle = s.kind === 0 ? '#ffbe52' : s.kind < 4 ? '#e1e8e6' : '#7b8b91';
          c.lineWidth = max(s.width, s.kind < 4 ? 5 / q : 2 / q);
          c.beginPath();
          c.moveTo(s.x, s.z);
          c.lineTo(s.x + s.len * s.dx, s.z + s.len * s.dz);
          c.stroke();
        }
    }
  c.setLineDash([13 / q, 7 / q]);
  for (let p of world.rails) drawLine(c, p, '#e9ab95', 4 / q);
  c.setLineDash([]);
  if (goal)
    drawLine(
      c,
      [
        [P.x, P.z],
        [goal.x, goal.z],
      ],
      '#ffcf50',
      5 / q,
    );
  if (assist)
    for (let s of highway.arr)
      drawLine(
        c,
        [
          [s.x, s.z],
          [s.x + s.dx * s.len, s.z + s.dz * s.len],
        ],
        '#5ef7fd',
        8 / q,
      );
  c.restore();
  c.save();
  c.translate(240, 240);
  const dot = (x, y, text, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, 22, 0, TAU);
    c.fill();
    c.font = 'bold 25px Arial';
    c.textAlign = 'center';
    c.fillStyle = '#101e2d';
    c.fillText(text, x, y + 9);
  };
  dot(-sin(P.yaw) * 205, -cos(P.yaw) * 205, 'N', '#fff');
  if (goal) {
    let a = atan2(goal.x - P.x, P.z - goal.z) - P.yaw,
      r = min(202, hypot(goal.x - P.x, goal.z - P.z) * q);
    dot(sin(a) * r, -cos(a) * r, '◆', '#ffd050');
  }
  for (let st of stations) {
    let r = hypot(st.x - P.x, st.z - P.z) * q,
      a = atan2(st.x - P.x, P.z - st.z) - P.yaw;
    if (r < 223) dot(sin(a) * r, -cos(a) * r, 'T', '#ffd156');
  }
  for (let p of entries) {
    const r = hypot(p.x - P.x, p.z - P.z) * q,
      a = atan2(p.x - P.x, P.z - p.z) - P.yaw;
    if (r > 207 || r < 32 || p.cat === '街道' || p.spot != null) continue;
    c.fillStyle = p.tag;
    c.beginPath();
    c.arc(sin(a) * r, -cos(a) * r, p.priority < 100 ? 9 : 5.6, 0, TAU);
    c.fill();
  }
  arrow(c, 0, 0, 0, 36);
  c.restore();
}
function drawInstruments() {
  const v = round(abs(P.v) * 3.6),
    m = P.mode,
    c = dial;
  c.clearRect(0, 0, 520, 410);
  c.textAlign = 'center';
  if (m !== 0) {
    c.save();
    c.translate(260, 247);
    const arc = (a, b, r, w, color) => {
      c.beginPath();
      c.strokeStyle = color;
      c.lineWidth = w;
      c.arc(0, 0, r, PI * 0.79 + a * PI * 1.42, PI * 0.79 + b * PI * 1.42);
      c.stroke();
    };
    const ratio = clamp(v / [1, 226, 175, 127, 106, 350, 85, 125, 320][m], 0, 1);
    arc(0, 1, 200, 8, '#ffffff57');
    arc(0, max(0.01, ratio), 200, 9, '#ffcd49');
    for (let i = 0; i <= 48; i++)
      arc(i / 48, i / 48 + 0.003, 180, i % 6 === 0 ? 22 : 9, i > 40 ? '#ff7255' : '#fffffff0');
    c.fillStyle = '#fff';
    c.font = 'italic 1000 146px Arial';
    c.fillText(String(v).padStart(3, '0'), -7, 29);
    c.font = 'bold 27px Arial';
    c.fillText('KM/H', 0, 78);
    c.fillStyle = '#ffd155';
    c.font = 'bold italic 43px Arial';
    c.fillText(
      m <= 3
        ? P.v < -0.2
          ? 'R'
          : v < 1
            ? 'N'
            : 'D' + min(7, 1 + floor(v / 32))
        : m >= 7
          ? 'CR'
          : m === 4
            ? 'JET'
            : round(P.y + 480) + ' m',
      0,
      -89,
    );
    c.restore();
  }
  $('model').textContent = m === 0 ? '步行　·　' + v + ' KM/H' : modes[m] + (assist ? '　·　辅助驾驶' : '');
  let a = ((P.yaw + orbit) * 180) / PI;
  const ctx = compass;
  ctx.clearRect(0, 0, 620, 94);
  ctx.textAlign = 'center';
  for (let i = floor(a / 5) - 14; i <= floor(a / 5) + 14; i++) {
    let x = 310 + (i * 5 - a) * 4.36;
    ctx.fillStyle = 'rgba(255,255,255,' + clamp(1.39 - abs(x - 310) / 234, 0, 1) + ')';
    ctx.fillRect(x, 32, 2, i % 3 === 0 ? 14 : 7);
    if (i % 9 === 0) {
      ctx.font = 'bold 24px Arial';
      ctx.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(((i / 9) % 8) + 8) % 8], x, 73);
    }
  }
  ctx.fillStyle = '#ffcf48';
  ctx.beginPath();
  ctx.moveTo(300, 13);
  ctx.lineTo(320, 13);
  ctx.lineTo(310, 28);
  ctx.fill();
}
let previousHint = '';
function refreshHUD() {
  if ($('hud').hidden) return;
  radarDraw();
  drawInstruments();
  const m = P.mode,
    st = stationHere(),
    road = roadAt(P.x, P.z, P.y),
    loc = water(P.x, P.z);
  let name = m >= 7 ? stations[m - 7].line : m === 4 ? loc?.name : st ? st.name : road?.s.name;
  if (!name)
    name =
      P.z > 12000
        ? '秦岭北麓'
        : P.z > 3450
          ? '五丈原'
          : P.z > 490
            ? '渭河南岸'
            : P.z < -3270
              ? '蔡家坡北坡'
              : '蔡家坡镇';
  const nearby = entries.find((p) => p.cat !== '街道' && hypot(P.x - p.x, P.z - p.z) < (p.cat === '村落' ? 164 : 55));
  if (nearby && !st && m < 4 && (!road?.s.name || (nearby.cat === '村落' && P.z > 0))) name = nearby.n;
  // Keep the chosen landmark visible at its entrance, even when a small shop
  // across the street happens to have a closer centroid.
  if (arrivalLabel) {
    if (hypot(P.x - arrivalLabel.x, P.z - arrivalLabel.z) < 12) name = arrivalLabel.n;
    else arrivalLabel = null;
  }
  $('street').textContent = name;
  $('area').textContent =
    (inPoly(P.x, P.z, world.border) ? '岐山 · 蔡家坡' : '宝鸡 · 周边') +
    '　' +
    (P.z > 0 ? 'S' : 'N') +
    ' ' +
    abs(P.z / 1000).toFixed(1) +
    ' km';
  if (road && road.s.kind < 6 && m < 4 && !st) {
    const s = road.s;
    $('area').textContent =
      (inPoly(P.x, P.z, world.border) ? '蔡家坡' : '宝鸡') +
      '　·　' +
      (s.one ? '单向' : laneCount(s) === 1 ? '双向共用' : '双向') +
      laneCount(s) +
      ' 车道' +
      (laneBasis(s) === 'OSM 标注' ? ' · OSM' : laneBasis(s) === '工程资料' ? ' · 工程' : '（估）');
  }
  const arr =
    st && m < 4
      ? [
          ['F', st.line + ' · 乘车'],
          ['V', '载具'],
          ['M', '地图'],
        ]
      : m >= 7
        ? [
            ['C', '切换视角'],
            ['F', '返回车站'],
          ]
        : m > 4
          ? [
              ['Q / E', '升降'],
              ['A / D', '转向'],
              ['C', '视角'],
              ['M', '地图'],
            ]
          : m === 4
            ? [
                ['WASD', '驾驶'],
                ['F', '上岸'],
                ['V', '载具'],
                ['M', '地图'],
              ]
            : m === 0
              ? [
                  ['WASD', '步行'],
                  ['F', '上车'],
                  ['V', '载具'],
                  ['M', '地图'],
                ]
              : nearRamp() || assist
                ? [
                    ['G', assist ? '接管驾驶' : '驶入高速'],
                    ['F', '下车'],
                    ['M', '地图'],
                  ]
                : [
                    ['WASD', '驾驶'],
                    ['F', '下车'],
                    ['V', '载具'],
                    ['M', '地图'],
                  ];
  const hint = JSON.stringify(arr);
  if (previousHint !== hint) {
    previousHint = hint;
    $('keys').innerHTML = arr.map(([k, n]) => '<button><kbd>' + k + '</kbd>' + n + '</button>').join('');
    [...$('keys').children].forEach(
      (b, i) =>
        (b.onclick = () => {
          const k = arr[i][0];
          if (k.length === 1) action(k.toLowerCase());
          else openPanel('help');
        }),
    );
  }
  $('target').className = goal ? 'show' : '';
  if (goal) {
    let d = hypot(P.x - goal.x, P.z - goal.z),
      a = wrap(atan2(goal.x - P.x, P.z - goal.z) - P.yaw);
    $('target').textContent =
      ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(round((a * 4) / PI) + 8) % 8] +
      '　' +
      (goal.n || '目的地') +
      '　' +
      (d < 1000 ? round(d) + ' m' : (d / 1000).toFixed(2) + ' km');
    if (d < 23) {
      goal = null;
      announce('已抵达标记地点');
    }
  }
}
