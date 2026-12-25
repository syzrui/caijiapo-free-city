// Survey layers use local metres. a is the angle of the facade's horizontal axis,
// measured east towards south. The positive local z axis points towards the visitor.
const localPoint = (o, u, v) => ({ x: o.x + u * cos(o.a) - v * sin(o.a), z: o.z + u * sin(o.a) + v * cos(o.a) });
const tileMat = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  map: paint(512, 512, (ctx) => {
    ctx.fillStyle = '#938d86';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 8; x++) {
        let t = 185 + random() * 27;
        ctx.fillStyle = 'rgb(' + t + ',' + (t - 5) + ',' + (t - 12) + ')';
        ctx.fillRect(64 * x, 32 * y, 62.6, 30.6);
      }
    for (let i = 0; i < 19000; i++) {
      ctx.fillStyle = i % 2 ? '#fff2' : '#0001';
      ctx.fillRect(random() * 512, random() * 512, 1.5, 1.5);
    }
  }),
});
const wayNames = {
  291266620: '汽车大道',
  329706708: '汽车大道',
  789257699: '东四路',
  763096781: '河堤南路',
  763096811: '渭北东路',
  789257697: '岐蔡大桥',
  789257698: '岐蔡大桥',
  285872354: '水寨渭河大桥',
  285872359: '水寨渭河大桥',
};
const qiBridge = (id) => id === 789257697 || id === 789257698;
const roadPlans = new Map();
for (let r of world.roads) {
  const id = r[6];
  if (wayNames[id]) r[1] = wayNames[id];
  if (qiBridge(id)) {
    // Two carriageways on one common 36 m section. Blend back into the surveyed approaches.
    r[4] = 11.8;
    let side = id === 789257697 ? 1 : -1;
    r[5] = [-467, -387, -330, -291, -220, -150, -60, 30, 120, 190, 240].map((z) => [
      63.5 + z * 0.026 + side * mix(6.38, 4.5, clamp(max((-z - 325) / 142, (z - 165) / 75), 0, 1)),
      z,
    ]);
    if (side === 1) r[5].reverse();
  }
  if (id === 1241276308) r[4] = 13.5;
  if (id === 1241276303) r[4] = 8.6;
  if (id === 291266614 || id === 1241276307) {
    r[4] = 10.4;
  }
  if (r[0] === 0 && extraData.lanes[id] === 2) r[4] = 9;
  if (r[1]) roadPlans.set(id, chain(r[5].map(([x, z]) => [x, z, 0])));
}
const sites = extraData.sites,
  bySite = new Map(sites.map((p) => [p.id, p]));
const districtsPlan = [],
  keepClear = new Grid(128);
function preserve(x, z, a, w, d) {
  let b = { x, z, a, w, d, c: cos(a), s: sin(a) };
  keepClear.insert(b, x, z, hypot(w, d) / 2 + 115);
}
function reserved(x, z, w = 0, d = 0, a = 0) {
  for (let b of keepClear.at(x, z)) {
    let dx = x - b.x,
      dz = z - b.z,
      C = abs(cos(a - b.a)),
      S = abs(sin(a - b.a));
    if (2 * abs(dx * b.c + dz * b.s) < b.w + w * C + d * S && 2 * abs(dz * b.c - dx * b.s) < b.d + w * S + d * C)
      return true;
  }
  return false;
}
function plan(type, site, x, z, a, w, d, h, grade = '地块推建', back = 0) {
  const p = typeof site === 'number' ? bySite.get(site) : site;
  const loc = { x, z, a, w, d, h, type, p };
  districtsPlan.push(loc);
  const center = localPoint(loc, 0, back);
  preserve(center.x, center.z, a, w + 1, d + abs(back) * 2);
  if (p) {
    Object.assign(p, { grade, model: loc, roof: h });
  }
  return loc;
}
function pin(n, cat, x, z, grade = '地图估位') {
  const p = { n, cat, x, z, grade };
  sites.push(p);
  return p;
}
function frontage(id, X, Z, side, offset) {
  const r = roadPlans.get(id),
    q = nearest(X, Z, r.arr),
    p = directionAt(q.s, q.t),
    a = p.yaw - PI / 2 + (side < 0 ? PI : 0);
  return { ...localPoint({ ...p, a }, 0, -offset), a };
}
function roadside(type, n, cat, id, X, Z, side, offset, w, d, h, grade) {
  const { x, z, a } = frontage(id, X, Z, side, offset);
  return plan(type, pin(n, cat, x, z), x, z, a, w, d, h, grade || '地图估位');
}
for (const [, , , , width, points] of localRoads) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [u, v] = points[i];
    preserve((x + u) / 2, (z + v) / 2, atan2(v - z, u - x), hypot(u - x, v - z) + 3, width + 1.4);
  }
}
const measured = '街景参考';
plan('bus', 1241276334, -2138, -2077, PI + 0.183, 85, 23, 19, measured, -33);
plan('civic', 1241276332, -1958, -1536, 0.144, 66, 78, 22, '轮廓推建').p.arrival = {
  x: -1961,
  z: -1476,
  yaw: 0.05,
  tilt: 0.26,
};
plan('court', 789257700, -540, -1414, 0.1, 90, 31, 19);
plan('hospital', 1241276335, -1940, -2183, 0.18, 78, 35, 35);
plan('hospital', 1241276339, -2805, -2755, 0.12, 91, 33, 23);
plan('hospital', 1241295750, -157, -1216, 0.05, 104, 40, 30);
plan('mall', 1241295737, -526, -1538, PI + 0.1, 132, 109, 25, '地块推建', 12);
plan('sports', 1241295736, -742, -1524, 0.106, 211, 225, 22);
plan('exhibit', 1241295749, 66, -1425, 0.08, 94, 74, 18);
plan('town', 1241295760, 828, -756, 0, 286, 202, 16, '照片参考');
plan('school', 789257667, 1411, -1600, 0, 374, 365, 22, '影像推建').p.arrival = {
  x: 1482,
  z: -1380,
  yaw: -0.061,
  tilt: 0.112,
};
pin('蔡家坡高级中学北门', '公共', 1438, -1782, '地图推建').arrival = {
  x: 1440,
  z: -1806,
  yaw: PI + 0.067,
  tilt: 0.146,
};
plan('school', 1241295735, -1309, -1552, 0.061, 145, 120, 20, '校门实拍参考').p.arrival = {
  x: -1406,
  z: -1568,
  yaw: 1.64,
  tilt: 0.153,
};
// The second school has an L-shaped plot. Reserve the two rectangles independently.
plan('school', 1241276321, -3414, -2115, -0.135, 75, 125, 16, '照片参考').p.arrival = {
  x: -3425,
  z: -2196,
  yaw: PI - 0.135,
  tilt: 0.157,
};
preserve(-3354, -2080, 0.11, 65, 66);
plan('school', 1241276352, -3667, -1753, 0.085, 80, 81, 14, '轮廓推建').p.arrival = {
  x: -3671,
  z: -1688,
  yaw: 0.085,
  tilt: 0.145,
};
plan('market', 1241276320, -3382, -1999, 0.11, 196, 62, 10);
plan('hotel', pin('新纪元酒店', '商业', -2901, -2753), -2901, -2753, 0.077, 61, 53, 65, '照片参考', 9);
districtsPlan.at(-1).p.arrival = { x: -2881, z: -2691, yaw: -0.328, tilt: 0.555 };
plan('cinema', pin('美雅商城', '商业', -3004, -2744), -3004, -2744, -0.042, 81, 50, 18, measured, 8);
pin('盛世国际影城', '商业', -2984, -2721, '高德地址').link = '美雅商城';
for (const r of [
  ['中国工商银行', 1241276307, -3613, -2641, -1, 21, 23],
  ['中国银行', 291266614, -3322, -2680, 1, 23, 31],
  ['陕西岐山农商银行', 291266614, -3249, -2680, 1, 23, 35],
  ['中国建设银行', 291266609, -2006, -2110, -1, 25, 26],
  ['陕西岐山长银村镇银行', 291266609, -2972, -2291, -1, 25, 34],
  ['中国邮政储蓄银行', 285872357, -2316, 1275, 1, 25, 32],
  ['岐山紫园酒店', 291266609, -2051, -2114, -1, 34, 49],
  ['水果烟酒', 763096818, -2018, -2070, -1, 19, 18],
]) {
  const [n, id, x, z, s, off, w] = r;
  const type = n.endsWith('酒店') ? 'hotel' : n.includes('银行') ? 'bank' : 'store';
  const lot = roadside(
    type,
    n,
    '商业',
    id,
    x,
    z,
    s,
    off,
    w,
    type === 'hotel' ? 28 : 16,
    type === 'hotel' ? 29 : 12,
    type === 'hotel' ? '照片参考' : undefined,
  );
  if (type === 'hotel') lot.p.arrival = { ...localPoint(lot, -8, 44), yaw: lot.a + 0.215, tilt: 0.364 };
}
for (const [n, id, X, Z, s] of [
  ['中国石油·岐山蔡家坡站', 291266609, -3059, -2300, -1],
  ['中国石油·岐山开发区站', 291266609, -1842, -2082, -1],
  ['中国石油·岐星站', 763096818, -3699, -2143, 1],
  ['延长壳牌·蔡五路站', 285872357, -2320, 1490, 1],
])
  roadside('fuel', n, '加油', id, X, Z, s, 35, 48, 39, 8);
// The school's boundary is east of the junction. Anchor the station to its own
// lot instead of snapping it to the carriageway at the old (in-campus) point.
const eastFuel = plan(
  'fuel',
  pin('东六路加油站', '加油', 1162, -1772),
  1162,
  -1772,
  PI + 0.069,
  48,
  39,
  8,
  '对图校正',
);
eastFuel.p.arrival = { ...localPoint(eastFuel, -4, 40), yaw: eastFuel.a + 0.1, tilt: 0.115 };
// Context views include both sides of the road, even for an exact name search.
eastFuel.p.mapView = { x: 1306, z: -1625, width: 836, depth: 598 };
preserve(1167, -1790, 0.069, 69, 72);
pin('东六路', '街道', 1203, -1698, '路网定位');
const oldStreet = pin('人民路商业步行街', '商业', -3800, -2675, measured);
const triangle = pin('金三角商业步行街', '商业', -3852, -2571, '地图估位');
const lanePath = [
  [-3853, -2556],
  [-3848, -2622],
  [-3841, -2682],
];
world.roads.push([7, '金三角商业步行街西街', 0, 0, 7.5, lanePath, -10]);
const shops = [];
pin('西宝中线', '街道', 2741, -1727, '路网定位');
pin('桃园村公交站', '交通', 3427, -1679, '站位推定').arrival = { x: 3421, z: -1686, yaw: 2.478 };
plan('villageHall', pin('龚刘村民委员会', '公共', 3091, -1744), 3091, -1744, 0.048, 31, 14, 10, '地图推建');
preserve(3090, -1726, 0.048, 35, 26);
// The gate, model and irregular parcel on the atlas share a single local frame.
const gongSchool = plan(
  'school',
  pin('龚刘小学', '公共', 2828, -1624),
  2828,
  -1624,
  PI + 0.078,
  134,
  158,
  16,
  '校门实拍参考',
);
gongSchool.p.mapView = { x: 2911, z: -1694, width: 690, depth: 463 };
const gongGate = { ...localPoint(gongSchool, 36, 80), a: gongSchool.a };
const gongBoundary = [
  [-40, 0],
  [31, 0],
  [31, -158],
  [-103, -158],
  [-103, -25],
  [-47, -23],
  [-40, -17],
];
gongSchool.p.foot = gongBoundary.map(([u, v]) => {
  const { x, z } = localPoint(gongGate, u, v);
  return [x, z];
});
gongSchool.p.arrival = { ...localPoint(gongGate, -10.9, 14.15), yaw: gongGate.a + 0.636, tilt: 0.247 };
function row(x, z, a, start, end, depth, names, side, offset, levels, record = true) {
  const base = { x, z, a };
  const step = (end - start) / names.length;
  names.forEach((n, j) => {
    const p = localPoint(base, start + (j + 0.5) * step, side * (offset + depth / 2));
    const house = plan(
      'shop',
      null,
      p.x,
      p.z,
      a + (side > 0 ? PI : 0),
      step - 0.11,
      depth,
      4.2 + levels[j % levels.length] * 3.22,
    );
    house.n = n;
    house.index = shops.length;
    shops.push(house);
    if (record && n) {
      const place = pin(n, /卫生室|诊所/.test(n) ? '公共' : '商业', p.x, p.z, '街区估位');
      place.model = house;
      place.roof = house.h;
    }
  });
}
const streetA = 0.179,
  frontA = -0.26;
row(
  -3906.6,
  -2693.9,
  streetA,
  12,
  203,
  15,
  [
    '意尔康',
    '韩彩鑫亿化妆形象',
    '肉夹馍',
    '服饰专卖',
    '女装服饰',
    '欧熙',
    '罗丽丝',
    '华家生活',
    '精品鞋城',
    '喜出望外',
    '家纺布艺',
    '箱包皮具',
    '服饰广场',
    '眼镜店',
    '童装童鞋',
    '时尚女装',
  ],
  -1,
  10,
  [4, 4, 3, 3, 2],
  false,
);
row(-3906.6, -2693.9, streetA, 13, 47, 14, ['百褶', '七彩西凤酒', '雅蒙服饰商场'], 1, 10, [4]);
row(
  -3906.6,
  -2693.9,
  streetA,
  76,
  202,
  15,
  [
    '服饰批发',
    '美源',
    '鞋城',
    '金三角家电',
    '创新创意',
    '服饰商场',
    '西西',
    '小喔同学',
    '家电批零商城',
    '美发造型',
    '百货',
  ],
  1,
  10,
  [2, 3, 3, 2],
  false,
);
row(
  -3930.3,
  -2535.5,
  frontA,
  11,
  65,
  11,
  ['万家灯火', '好佳快捷酒店', '盛发面馆', '好佳快餐', '点源商行'],
  -1,
  8.3,
  [2, 2, 2, 1, 1],
);
row(
  -3930.3,
  -2535.5,
  frontA,
  92,
  188,
  13,
  ['宝鸡疼痛病专科医院', '陈英擀面皮', '文雅面', '晨旭餐馆', '小红手工擀面皮', '李明正宗八亩沟', '红光照相婚庆'],
  -1,
  8,
  [4, 2, 2, 2, 1, 2, 2],
);
row(
  -3930.3,
  -2535.5,
  frontA,
  202,
  278,
  12,
  ['超琼商行', '便利店', '小吃城', '现烤面包', '烟酒商店', '开元大药房'],
  -1,
  8,
  [1, 2, 2],
  false,
);
for (let s of [-1, 1])
  row(
    -3853,
    -2556,
    -1.479,
    26,
    94,
    9,
    s > 0
      ? ['精品百货', '服饰鞋帽', '童装', '饰品', '箱包', '针织', '家电批零', '窗帘布艺', '西府面皮']
      : ['服饰城', '女装', '运动鞋', '小家电', '化妆品', '服装定制', '南北干货', '西府小吃', '童鞋'],
    s,
    4.6,
    [1, 1, 2, 1],
    false,
  );
// Frontages on either side of the village crossroads. The supermarket is set
// back from the road behind the smaller shop on the corner.
const gongYard = plan(
  'drivingSchool',
  pin('龚刘训练场', '交通', 2846, -1827),
  2846,
  -1827,
  0.14,
  67,
  76,
  6,
  '地图推建',
);
gongYard.p.arrival = { ...localPoint(gongYard, 0, 30), yaw: gongYard.a };
preserve(2884, -1818, 0.14, 18, 14);
const inspection = plan(
  'inspection',
  pin('宝鸡快速通汽车检测有限公司', '商业', 2721, -1810),
  2721,
  -1810,
  0.075,
  69,
  61,
  9,
  '地图推建',
);
inspection.p.arrival = { ...localPoint(inspection, -3, 25), yaw: inspection.a + 0.09, tilt: 0.142 };
preserve(2717, -1755, 0.075, 14, 55);
const gongShopsStart = shops.length;
row(2802.4, -1722.9, 0.07, -21, 0, 13, ['杨晓梅中医内科诊所'], -1, 12, [1]);
row(2802.4, -1722.9, 0.092, 27, 45, 12, ['乐草元专营店'], -1, 10, [1]);
row(2929.4, -1711.1, 0.092, -47, -8, 12, ['怡轩居饭店', '张记葫芦头泡馍'], -1, 10, [1, 1]);
row(2929.4, -1711.1, 0.092, -30, -9, 11, ['岐乡食府'], 1, 9, [1]);
row(2929.4, -1711.1, 0.0476, 9, 43, 11, ['金马刀削面', '占城综合商铺'], -1, 10, [1, 2]);
row(2929.4, -1711.1, 0.0476, 11, 38, 11, ['鑫福鑫超市'], 1, 11, [1]);
row(2929.4, -1711.1, 0.15, 64, 84, 12, ['兴雅超市'], 1, 23, [1]);
row(2929.4, -1711.1, 0.0476, 184, 207, 12, ['龚刘村卫生室'], -1, 10, [1]);
for (const shop of shops.slice(gongShopsStart)) shop.gongliu = true;
row(1203.6, -1824.2, 0.069, -40, -14, 14, ['朝阳轮胎大全'], -1, 26, [1]);
plan(
  'store',
  pin('宝鸡中燃蔡家坡燃气发展有限公司', '公共', 1144, -1715),
  1144,
  -1715,
  PI + 0.069,
  39,
  14,
  8,
  '地图估位',
);
preserve(1144, -1728, 0.069, 45, 23);
preserve(2997, -1686, 0.09, 56, 27);
preserve(3427, -1679, 0.048, 16, 6);
preserve(-3424, -2192, -0.135, 25, 35);
preserve(1439, -1797, 0.068, 39, 28);
for (const [n, x, z] of [
  ['人民路西口', -3907, -2694],
  ['自强路', -3819, -2564],
  ['建国路', -3568, -2751],
  ['自立路', -3919, -2621],
  ['工农路', -3253, -2850],
  ['解放路', -3683, -2694],
  ['西三路', -3210, -2220],
  ['渭北东路', -850, -1412],
  ['凤凰东路', -1114, -1970],
  ['人民东路', -3050, -2700],
  ['汽车大道', -3540, 1150],
  ['岐蔡大桥', 63, -32],
  ['水寨渭河大桥', -2146, -62],
]) {
  pin(n, n.includes('桥') ? '交通' : '街道', x, z, n === '岐蔡大桥' ? '工程资料' : '路网定位');
}
preserve(60, -106, PI / 2 - 0.026, 696, 42);
preserve(-2139, -2120, 0.184, 109, 38);
preserve(-2450, 2625, 0.17, 184, 189);
preserve(-3848, -2620, 0.09, 10, 129);
preserve(-3800, -2675, streetA, 230, 19);

// Keep a clear view of the entrance at pavement level.
const doors = new Grid(90);
function doorAxis(x, z, a, width, depth) {
  const s = segment([x, z, 0], [x - depth * sin(a), z + depth * cos(a), 0]);
  s.pad = width;
  doors.insert(s, x, z, depth + width);
}
for (const d of districtsPlan) {
  if (d.type === 'shop') {
    if (d.gongliu) doorAxis(d.x, d.z, d.a, d.w * 0.43, 31);
    continue;
  }
  if (d === gongSchool) {
    doorAxis(gongGate.x, gongGate.z, gongGate.a, 22, 33);
    continue;
  }
  const front = localPoint(d, 0, d.d / 2);
  doorAxis(front.x, front.z, d.a, min(13, d.w * 0.34), 56);
}
for (const p of sites) if (p.edge && !p.model) doorAxis(...p.edge, 5.4, 24);
function nearDoor(x, z) {
  return doors.at(x, z).some((s) => project(s, x, z).d < s.pad);
}
