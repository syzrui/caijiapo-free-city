// Local metres, east / south. Hand-aligned to junctions and building rows.
// Identifiers below -100 distinguish reconstructed roads from OSM way IDs.
const fieldPlaces = [
  ['永乐村', 1413, -2371, '村委会估位'],
  ['郑西村', -2765, 6193, '聚落估位'],
  ['落星堡村', 2180, 12808, '聚落估位'],
  ['鸡坡村', 952, 14419, '聚落估位'],
  ['龚刘村', 3084, -1717, '村委会估位'],
  ['肖家村', 2209, -1908, '聚落估位'],
  ['桃园村', 3789, -1411, '聚落估位'],
];
world.places.push(...fieldPlaces);
const laneUpdates = {
  // East Fourth Road bridge design. Each line represents one carriageway.
  789257697: [3, '工程资料'],
  789257698: [3, '工程资料'],
  291266614: [2, '街景推定'],
  1241276307: [2, '街景推定'],
};
// Alias only the stretch beside the school. The same OSM ways extend into town.
function mapRoadName(id, base, x, z) {
  if (id === 763096784 && z < -1369) return '东六路';
  if ((id === 763096783 || id === 763096776) && x > 1020) return '凤凰东路 · 西宝中线';
  return base;
}
function laneCount(s) {
  if (s.kind === 7) return 0;
  return (
    laneUpdates[s.id]?.[0] ??
    extraData.lanes[s.id] ??
    (s.kind === 0 ? 4 : s.kind === 1 || s.width < 5.7 || (s.one && s.width < 7) ? 1 : s.width >= 14 ? 4 : 2)
  );
}
function laneBasis(s) {
  return s.kind === 7 ? '步行' : (laneUpdates[s.id]?.[1] ?? (extraData.lanes[s.id] ? 'OSM 标注' : '路幅推定'));
}
const localRoads = [];
const baseWays = new Map(world.roads.map((r) => [r[6], r]));
for (let r of world.roads) {
  const t = extraData.attrs[r[6]];
  if (t.oneway === '-1') {
    r[5].reverse();
    r[2] = 1;
  }
  if (t.oneway === 'no') r[2] = 0;
}
baseWays.get(1079584990)[1] = '西宝中线';
baseWays.get(1079584990)[4] = 10.4;
baseWays.get(763096826)[1] = '渭北东路';
function tie(id, x, z) {
  const way = baseWays.get(id)[5];
  const q = nearest(x, z, chain(way.map(([x, z]) => [x, z, 0])).arr);
  const p = directionAt(q.s, q.t);
  const j = way.findIndex(([X, Z]) => X === q.s.x && Z === q.s.z);
  if (q.t * q.s.len < 0.5) return way[j];
  if ((1 - q.t) * q.s.len < 0.5) return way[j + 1];
  const node = [p.x, p.z];
  way.splice(j + 1, 0, node);
  return node;
}
function linkRoad(id, n, w, ...points) {
  const r = [5, n, 0, 0, w, points, id];
  localRoads.push(r);
  baseWays.set(id, r);
  world.roads.push(r);
}
// Descriptive labels (not claims of official street names).
linkRoad(-101, '肖家村东巷', 5.2, [2352, -1908], [2344, -1852], [2336, -1808], tie(763096776, 2329, -1759));
linkRoad(-102, '肖家村西巷', 4.6, [2180, -1920], [2176, -1870], [2168, -1820], tie(763096776, 2160, -1772));
linkRoad(-103, '肖家村北巷', 4.5, [2100, -1929], [2180, -1920], [2352, -1908]);
linkRoad(-104, '肖家村中巷', 4.4, [2176, -1870], [2344, -1852]);
linkRoad(-105, '肖家村南巷', 4.5, [2168, -1820], [2336, -1808]);
linkRoad(-106, '龚刘村东巷', 5.5, tie(1079584990, 3055, -1705), [3066, -1770], [3082, -1857], [3093, -1904]);
linkRoad(-107, '龚刘村北巷', 4.7, tie(1234601157, 2956, -1921), [3093, -1904]);
linkRoad(
  -108,
  '龚刘村西巷',
  4.8,
  tie(1079584990, 2876, -1716),
  [2889, -1810],
  [2908, -1927],
  baseWays.get(-107)[5][0],
);
// The south approach already belongs to way 1234601157.
linkRoad(-110, '桃园村东巷', 5.2, tie(1079584990, 3828, -1610), [3790, -1453], [3778, -1409], [3759, -1331]);
linkRoad(-111, '桃园村西巷', 4.7, tie(1079584990, 3753, -1626), [3718, -1490], [3697, -1417]);

// Public street to gate only. Widths of the short drives are estimated.
linkRoad(-112, '蔡家坡第二小学入口', 7, tie(763096818, -3428, -2213), [-3422.35, -2176.4]);
linkRoad(-113, '蔡家坡高级中学南门入口', 9, tie(763096826, 1485, -1389), [1482, -1423]);
linkRoad(-114, '蔡家坡第一小学入口', 8, tie(763096830, -1409, -1567), [-1379.3, -1565.3]);
linkRoad(-115, '蔡家坡高级中学北门入口', 8, tie(763096783, 1439.7, -1808), [1438, -1781]);
linkRoad(-116, '龚刘小学入口', 8, tie(1079584990, 2800, -1723), [2798.3, -1706.5]);
// West of East 6th Rd. Keep a clear entrance away from the school across the road.
linkRoad(-117, '东六路加油站北入口', 8, tie(763096783, 1151, -1828), [1149, -1792]);
linkRoad(-118, '东六路加油站东入口', 8, tie(763096784, 1203, -1784), [1183, -1784]);
