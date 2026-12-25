// Place search and map navigation.
const categories = {
  商业: '#ffb27c',
  交通: '#ffdc67',
  街道: '#efedc7',
  公共: '#83e7fa',
  游览: '#74ecc3',
  加油: '#ee968e',
  小区: '#c3c6ff',
  园区: '#b2bfca',
  村落: '#b4dd93',
  水域: '#6bd4ff',
};
const highlights = [
  '人民路商业步行街',
  '金三角商业步行街',
  '蔡家坡站',
  '岐山站',
  '新纪元酒店',
  '盛世国际影城',
  '蔡家坡汽车客运站',
  '水城三国小镇',
  '岐蔡大桥',
  '时代天街',
  '蔡家坡高级中学',
  '蔡家坡第一小学',
  '蔡家坡第二小学',
  '岐星示范小学',
  '岐山紫园酒店',
  '龚刘小学',
  '东六路加油站',
  '龚刘村',
  '肖家村',
  '桃园村',
  '西宝中线',
  '蔡家坡镇人民政府',
  '蔡家坡文体中心',
  '自强路',
  '凤凰西路',
  '岐山大道',
  '五丈原村',
  '蔡家坡收费站',
  'G30 连霍高速',
];
const entries = spots.map(([n, x, z, m], j) => ({
  n,
  x,
  z,
  spot: j,
  cat: m === 4 ? '水域' : m >= 5 ? '游览' : j === 9 ? '村落' : j <= 1 ? '街道' : '交通',
  grade: j === 4 ? '街景参考' : j === 5 ? '照片参考' : m === 4 ? '游戏水域' : '路网定位',
}));
for (let p of sites) {
  if (p.n === '五丈原村' && p.cat === '村落') {
    const old = entries[9];
    Object.assign(old, { x: p.x, z: p.z, grade: '地名点', arrival: p.arrival });
    continue;
  }
  p.grade ??= p.edge ? '地图地块' : '地图估位';
  entries.push(p);
}
const byName = (n) => entries.find((p) => p.n === n);
for (let p of entries) {
  if (p.link) p.model = byName(p.link)?.model;
  p.priority = highlights.indexOf(p.n);
  if (p.priority < 0) p.priority = 100;
  p.tag = categories[p.cat] || '#fff';
  p.lookup =
    p.n +
    ({
      五丈原村: '原星村',
      龚刘村: '龚刘',
      龚刘小学: '岐山县蔡家坡镇龚刘小学蔡家坡龚刘小学龚刘小学北门',
      肖家村: '肖家',
      桃园村: '桃园',
      三塬: '三塬村',
      四塬村: '四原村',
      蔡家坡高级中学: '蔡高中蔡家坡高中蔡高',
      蔡家坡第一小学: '蔡一小',
      蔡家坡第二小学: '蔡二小',
      蔡家坡镇人民政府: '镇政府',
      岐山站: '岐山高铁站蔡家坡高铁站火车站',
      蔡家坡站: '蔡家坡火车站普速老站',
      水城三国小镇: '影视城三国水城',
      盛世国际影城: '电影院影视城美雅商城',
      新纪元酒店: '酒店宾馆',
      时代天街: '商场购物中心商业街',
      美雅商城: '商场商业街',
      岐蔡大桥: '东四路渭河桥',
      蔡家坡汽车客运站: '蔡家坡汽车站长途客车',
      人民路商业步行街: '主街商业街人民路步行街',
      金三角商业步行街: '商业街金三角步行街',
      水寨渭河大桥: '渭河桥',
    }[p.n] || '') +
    (p.model?.gongliu ? '龚刘' + p.n : '') +
    p.cat +
    (p.cat === '加油' ? '加油站' : '');
}
entries.sort((a, b) => a.priority - b.priority);
function landing(p) {
  if (p.spot != null && p.spot !== 9) {
    visit(p.spot);
    return;
  }
  goal = null;
  parked = null;
  if (p.n === '岐蔡大桥' || p.n === '水寨渭河大桥') {
    const r = roadById.get(p.n === '岐蔡大桥' ? 789257698 : 285872359);
    enter(1, r.at(p.n === '岐蔡大桥' ? 260 : 189));
    return;
  }
  if (p.n === '自强路') {
    enter(1, { x: -3758, z: -2581.5, yaw: -PI / 2 + frontA });
    return;
  }
  if (p.model === gongYard) {
    enter(1, p.arrival);
    return;
  }
  if (p.cat === '街道') {
    let t = nearest(
      p.x,
      p.z,
      allRoads.filter((s) => s.name === p.n),
    );
    if (t) {
      const pos = directionAt(t.s, t.t);
      if (!t.s.one && t.s.width >= 7) {
        pos.x += cos(pos.yaw) * t.s.width * 0.22;
        pos.z += sin(pos.yaw) * t.s.width * 0.22;
      }
      enter(1, pos);
      return;
    }
  }
  const m = p.model;
  let dst = p.arrival,
    angle = 0.1;
  if (m) {
    const span =
      m.type === 'shop'
        ? 9
        : m.type === 'town'
          ? 33
          : m.type === 'sports'
            ? 27
            : m.type === 'fuel'
              ? 18
              : clamp(m.w * 0.52, 17, 53);
    let dist = m.d / 2 + span;
    if (m.type === 'town') dist = 118;
    if (m.type === 'hotel' || m.type === 'cinema') {
      dist = m.d / 2 + 20;
      angle = m.type === 'hotel' ? 0.52 : 0.335;
    }
    if (m.type === 'mall') dist = m.d / 2 + 50;
    if (m.type === 'bus') dist = m.d / 2 + 41;
    let target = localPoint(m, 0, dist);
    dst = { ...target, yaw: m.a };
    if (m.type === 'cinema') dst = { ...localPoint(m, 0, dist + 2), yaw: m.a - 0.46 };
    if (m.type === 'bus') dst = { ...localPoint(m, -17, dist), yaw: m.a + 0.04 };
    if (m.type === 'hotel') {
      dst = { ...localPoint(m, -12, dist + 10), yaw: m.a + 0.31 };
      angle = 0.63;
    }
    if (m.type === 'civic' || m.type === 'court') {
      dst = { ...localPoint(m, 0, m.d / 2 + 28), yaw: m.a };
      angle = 0.365;
    }
    if (m.type === 'mall') dst = { ...localPoint(m, 14, dist), yaw: m.a - 0.12 };
    if (angle === 0.1)
      angle = m.type === 'shop' ? 0.21 : m.type === 'fuel' ? 0.148 : m.type === 'bank' ? 0.22 : 0.294;
    if (m.type === 'town') angle = 0.162;
    if (m.gongliu || p.n === '朝阳轮胎大全') {
      const range = p.n === '兴雅超市' ? 16.5 : p.n === '朝阳轮胎大全' ? 20 : 17.6;
      dst = { ...localPoint(m, -4.4, m.d / 2 + range), yaw: m.a + atan2(4.4, range) };
      angle = 0.152;
    }
  } else if (p.n === '金三角商业步行街') dst = { x: -3855, z: -2548, yaw: 0.092 };
  else if (p.n === '人民路商业步行街' || p.n === '人民路西口') {
    dst = { x: -3900, z: -2692.8, yaw: PI / 2 + streetA };
    angle = 0.057;
  } else if (p.edge) {
    const [x, z, a] = p.edge;
    dst = { ...localPoint({ x, z, a }, 0, 18), yaw: a };
    angle = 0.185;
  }
  if (p.arrival) {
    dst = p.arrival;
    angle = p.arrival.tilt ?? 0.084;
  }
  dst ??= { x: p.x, z: p.z, yaw: 0 };
  const clear = (x, z) =>
    !water(x, z) && !blocked(x, z, 0.76) && abs((roadAt(x, z)?.y ?? floorY(x, z)) - floorY(x, z)) < 2;
  if (!clear(dst.x, dst.z)) {
    let stop = false;
    for (let d = 2; d < 130 && !stop; d += 2)
      for (let k = 0; k < 18; k++) {
        const x = dst.x + sin((k * TAU) / 18) * d,
          z = dst.z + cos((k * TAU) / 18) * d;
        if (clear(x, z)) {
          dst = { x, z, yaw: atan2(p.x - x, z - p.z) };
          stop = true;
          break;
        }
      }
  }
  enter(0, dst);
  arrivalLabel = { x: P.x, z: P.z, n: p.n };
  view = 2;
  tilt = angle;
}
function directory(root, redraw, focus) {
  let filter = '',
    query = '';
  const input = $('findPlace'),
    list = $('results'),
    chips = $('filters');
  let visible = [];
  for (let cat of ['全部', ...Object.keys(categories)]) {
    const b = document.createElement('button');
    b.textContent = cat;
    b.classList.toggle('active', cat === '全部');
    b.onclick = () => {
      filter = cat === '全部' ? '' : cat;
      for (let item of chips.children) item.classList.toggle('active', item === b);
      fill();
    };
    chips.append(b);
  }
  function fill() {
    visible = entries.filter(
      (p) => (!filter || filter === p.cat) && (!query || p.lookup.toLowerCase().includes(query)),
    );
    list.replaceChildren();
    $('resultCount').textContent =
      filter || query ? '找到 ' + visible.length + ' 处' : '推荐地点　·　共 ' + visible.length + ' 处';
    for (let p of visible) {
      const item = document.createElement('div'),
        b = document.createElement('button'),
        loc = document.createElement('button');
      const [glon, glat] = CX.enToLonLat(p.x, -p.z);
      b.title =
        '前往' +
        p.n +
        '　场景参考 ' +
        glon.toFixed(5) +
        '°E　' +
        glat.toFixed(5) +
        '°N';
      b.dataset.name = p.n;
      if (p.spot != null) b.dataset.spot = p.spot;
      item.className = 'dest';
      item.style.setProperty('--tint', p.tag);
      let name = document.createElement('b'),
        detail = document.createElement('span');
      name.textContent = p.n;
      detail.textContent = p.cat + '   ·   ' + p.grade;
      if (p.n === '五丈原村' && query.startsWith('原星')) detail.textContent = '原星村相关区域 · 原址待核';
      b.append(name, detail);
      b.onclick = () => {
        closePanel();
        landing(p);
      };
      loc.innerHTML = icon('pin');
      loc.title = '在图上定位并标为目的地';
      loc.setAttribute('aria-label', '定位' + p.n);
      loc.onclick = () => {
        goal = p;
        focus(p);
      };
      item.append(b, loc);
      list.append(item);
    }
    list.scrollTop = 0;
    if (query && visible.length) focus(visible[0]);
    else redraw();
  }
  input.oninput = () => {
    query = input.value.trim().toLowerCase();
    fill();
  };
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing && visible.length) {
      closePanel();
      landing(visible[0]);
    }
  };
  fill();
  return () => visible;
}
let showLabels = true;
const nametags = document.createElement('div');
nametags.id = 'nametags';
$('hud').prepend(nametags);
const labels3d = Array.from({ length: 4 }, () => {
  const span = document.createElement('span');
  nametags.append(span);
  return span;
});
function toggleLabels() {
  showLabels = !showLabels;
  nametags.hidden = !showLabels;
  announce('地名标注已' + (showLabels ? '开启' : '关闭'));
}
function markNearby() {
  if (!showLabels || $('hud').hidden) return;
  const taken = [];
  camera.updateMatrixWorld();
  const close = [];
  for (let p of entries) {
    if (p.cat === '街道' || p.cat === '水域' || p.spot >= 10) continue;
    const d = hypot(P.x - p.x, P.z - p.z),
      village = p.cat === '村落';
    if (village && P.z < 0 && P.z > -3000 && abs(P.x + 1600) < 3100 && P.mode < 5) continue;
    if (
      d < 8 ||
      d > (P.mode >= 5 ? 2200 : village ? 500 : p.priority < 100 ? 350 : p.model?.type === 'shop' ? 46 : 155)
    )
      continue;
    if (p.model && hypot(P.x - p.model.x, P.z - p.model.z) < p.model.d / 2 + 79) continue;
    let top = p.roof ?? (village ? 9 : p.cat === '小区' ? 32 : 12);
    if (p.spot === 4 || p.spot === 5) top = p.spot === 4 ? 18 : 27;
    let v = v3(p.x, ground(p.x, p.z) + top + 4, p.z).project(camera);
    if (v.z >= 1 || v.z < 0 || abs(v.x) > 0.81 || v.y > 0.71 || v.y < -0.11 || (abs(v.x) < 0.22 && v.y < 0.31))
      continue;
    close.push({ p, d, X: (v.x * 0.5 + 0.5) * innerWidth, Y: (0.5 - v.y * 0.5) * innerHeight });
  }
  close.sort((a, b) => a.d - b.d);
  for (let { p, d, X, Y } of close) {
    if (taken.some(([x, y]) => abs(x - X) < 195 && abs(y - Y) < 53)) continue;
    let el = labels3d[taken.length];
    el.hidden = false;
    el.style.transform = 'translate(-50%, -100%) translate(' + round(X) + 'px,' + round(Y) + 'px)';
    el.style.borderColor = p.tag;
    el.textContent = p.n + '　' + round(d) + ' m';
    taken.push([X, Y]);
    if (taken.length === labels3d.length) break;
  }
  for (let i = taken.length; i < labels3d.length; i++) labels3d[i].hidden = true;
}

// At street scale use the actual oriented game footprints instead of enlarging
// the overview chart. All line weights are in metres, with a screen-space minimum.
function streetMap(c, cx, cz, w, h, q, photo) {
  if (!photo) {
    c.fillStyle = '#192d36';
    c.fillRect(cx - w / q, cz - h / q, (w * 2) / q, (h * 2) / q);
  }
  c.lineJoin = c.lineCap = 'round';
  for (const stream of world.rivers) drawLine(c, stream, '#288da5', stream[0][3]);
  drawLine(c, world.lake, '#278da6', 0, true);
  const segmentList = [];
  function footprint(o, t) {
    c.fillStyle = t;
    c.save();
    c.translate(o.x, o.z);
    c.rotate(o.a);
    c.fillRect(-o.w / 2, -o.d / 2, o.w, o.d);
    c.restore();
  }
  const inRect = (x, z, r) => abs(x - cx) < (w * 0.5) / q + r && abs(z - cz) < (h * 0.5) / q + r;
  for (const d of chunks.values())
    if (inRect(d.x, d.z, 313)) {
      if (!photo)
        for (let b of d.houses)
          if (inRect(b.x, b.z, 115)) footprint(b, b.h > 20 ? '#4b6874' : b.type === 2 ? '#3d535d' : '#344e59');
      for (let s of d.segments) if (inRect(s.x, s.z, 32)) segmentList.push(s);
    }
  for (const m of districtsPlan)
    if (inRect(m.x, m.z, 250)) {
      for (const part of m.parts || [m])
        footprint(part, m.type === 'shop' ? '#b47b56a8' : (m.p?.tag || '#82babb') + '73');
    }
  for (let st of stations)
    footprint({ ...localPoint({ ...st.rail, a: st.a }, 0, -26), a: st.a, w: 114, d: 24 }, '#f6cc6b98');
  for (let r of world.rails) {
    c.setLineDash([13, 9]);
    drawLine(c, r, '#e2a48c', 5);
    c.setLineDash([]);
  }
  for (let s of segmentList) {
    const a = [s.x, s.z],
      b = [s.x + s.dx * s.len, s.z + s.dz * s.len];
    const foot = s.kind === 7;
    drawLine(
      c,
      [a, b],
      s.kind === 0 ? '#f6b553' : foot ? '#cba576' : s.kind <= 4 ? '#b7cbd3' : '#637e8b',
      max(1.6 / q, s.width),
    );
    if (q > 1.9 && (s.kind < 5 || (s.kind === 5 && extraData.lanes[s.id]))) {
      const N = laneCount(s);
      for (let i = 1; i < N; i++) {
        let t = (i / N - 0.5) * s.width,
          center = !s.one && i * 2 === N;
        if (!center) {
          c.setLineDash([3, 6]);
          c.lineDashOffset = s.start;
        }
        for (let [u, v] of freeIntervals(s, t)) {
          const A = corner(s, u, t),
            B = corner(s, v, t);
          if (!center) c.lineDashOffset = s.start + u * s.len;
          drawLine(
            c,
            [
              [A[0], A[2]],
              [B[0], B[2]],
            ],
            center ? '#ad721e' : '#51616b',
            center ? 0.55 : 0.27,
          );
        }
        c.setLineDash([]);
        c.lineDashOffset = 0;
      }
    }
  }
  c.setLineDash([31, 22]);
  drawLine(c, world.border, '#ffd887', 3);
  c.setLineDash([]);
}
