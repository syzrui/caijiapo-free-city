// Scenic details around the principal shopping streets, independent of surveyed footprints.
const shopNames = [
  '西府面馆',
  '秦川汽修',
  '蔡家坡书店',
  '岐山臊子面',
  '家园便利',
  '宝鸡擀面皮',
  '鲜果超市',
  '西北茶社',
  '渭河饭店',
  '五丈原特产',
  '新华药房',
  '关中人家',
];
const shopPal = [
  '#963727',
  '#226d79',
  '#344763',
  '#b83929',
  '#348069',
  '#bc522b',
  '#53804c',
  '#826039',
  '#964837',
  '#734630',
  '#28696b',
  '#c93725',
];
const shopAtlas = paint(
  1024,
  3072,
  (c, w, h) => {
    for (let i = 0; i < 12; i++) {
      const y = i * 256;
      c.fillStyle = '#e4ddd0';
      c.fillRect(0, y, 1024, 256);
      c.fillStyle = shopPal[i];
      c.fillRect(5, y + 3, 1014, 84);
      c.fillStyle = '#fff5d3';
      c.font = '900 55px Microsoft YaHei';
      c.textAlign = 'center';
      for (let dx of [270, 770]) {
        let n =
          dx === 270
            ? shopNames[i]
            : [
                '烟酒副食',
                '轮胎服务',
                '文具用品',
                '肉夹馍',
                '粮油蔬菜',
                '豆花泡馍',
                '果蔬生鲜',
                '茗茶茶具',
                '农家菜馆',
                '定制家居',
                '便民诊所',
                '家常菜',
              ][i];
        if (dx > 300) {
          c.fillStyle = shopPal[(i + 3) % 12];
          c.fillRect(514, y + 3, 505, 84);
          c.fillStyle = '#fff3df';
        }
        c.fillText(n.split('').join(' '), dx, y + 62, 434);
      }
      for (let j = 0; j < 10; j++) {
        const x = 11 + j * 101;
        c.fillStyle = '#243845';
        c.fillRect(x, y + 94, 97, 162);
        let grad = c.createLinearGradient(0, y + 97, 0, y + 253);
        grad.addColorStop(0, '#334858');
        grad.addColorStop(0.48, '#6d93a1');
        grad.addColorStop(0.51, '#43565f');
        grad.addColorStop(1, '#223947');
        c.fillStyle = grad;
        c.fillRect(x + 6, y + 100, 85, 151);
        c.fillStyle = '#cbd5cf';
        c.fillRect(x + 1, y + 121, 95, 4);
        c.fillStyle = '#c1cfcb38';
        c.beginPath();
        c.moveTo(x + 9, y + 201);
        c.lineTo(x + 56, y + 127);
        c.lineTo(x + 89, y + 127);
        c.lineTo(x + 32, y + 222);
        c.fill();
        if (j % 3 === 0) {
          c.fillStyle = '#ebcf87';
          c.fillRect(x + 14, y + 157, 66, 38);
          c.fillStyle = shopPal[i];
          c.fillRect(x + 21, y + 165, 52, 5);
          c.fillRect(x + 21, y + 176, 39, 5);
        }
      }
    }
  },
  false,
);
const storeMat = new T.MeshLambertMaterial({ map: shopAtlas, side: T.DoubleSide });
let shopCount = 0;
for (const id of [291266608, 285872355, 763096818, 291266609, 763096783, 763096776, 291266614]) {
  const r = roadById.get(id);
  const block = new Batch(),
    fronts = new Batch();
  for (let l = 30; l < r.len - 22; l += 21) {
    const { x, z, yaw } = r.at(l),
      c = cos(yaw),
      s = sin(yaw),
      w = 20.74;
    const offset = id === 291266614 ? 12.7 : 11.45;
    const X = x + c * (offset + 4.3),
      Z = z + s * (offset + 4.3),
      y = ground(X, Z);
    if (reserved(X, Z, 21, 9, yaw - PI / 2) || nearStationPlaza(X, Z, 17) || hypot(X + 1612, Z + 856) < 45) continue;
    if (
      [-10, -5, 0, 5, 10].some((k) =>
        [offset + 0.1, offset + 4.3, offset + 8.5].some((a) => {
          const u = x + s * k + c * a,
            v = z - c * k + s * a;
          return !!roadAt(u, v) || !!blocked(u, v, 1.1) || abs(ground(u, v) - y) > 1.3;
        }),
      )
    )
      continue;
    const a = yaw - PI * 0.5;
    block.block(X, y - 1, Z, w, 5.63, 8.6, a, 0xd8cdc0, 0x97958e);
    block.block(X, y + 4.62, Z, w + 0.12, 0.21, 9.7, a, 0xe7e5d9);
    block.block(x + c * offset, y + 3.18, z + s * offset, w, 0.12, 0.87, a, 0x414449);
    block.block(x + c * (offset - 1.4), y - 0.64, z + s * (offset - 1.4), w, 0.74, 2.82, a, 0xb4ab9e, 0xd6cbb4);
    let j = floor(random() * 12);
    const at = (k, h) => [x + c * (offset - 0.05) + s * k, y + h, z + s * (offset - 0.05) - c * k];
    fronts.quad(
      at(-w / 2, 0),
      at(w / 2, 0),
      at(w / 2, 4.55),
      at(-w / 2, 4.55),
      0xffffff,
      -1,
      1 / 12,
      1,
      (11 - j) / 12,
    );
    buildGrid.insert({ x: X, z: Z, c: s, s: -c, w, d: 8.6, y, h: 4.7 }, X, Z, 14);
    shopCount++;
  }
  const g = group();
  block.finish(basicBatch, g);
  fronts.finish(storeMat, g, false);
}
// Street furniture and crossings. Trim back the verge at intersections.
const boulevard = new Batch(),
  hedge = new Batch(),
  crowd = [];
const southLane = roadById.get(291266608);
const flowerTex = paint(256, 128, (c, w, h) => {
  c.fillStyle = '#3f612d';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 3300; i++) {
    c.fillStyle = pick(['#496826', '#768a41', '#2e552a', '#657f32', '#3a6728', '#88a54b']);
    c.fillRect(random() * 256, random() * 128, 3 + random() * 8, 2 + random() * 6);
  }
});
const hedgeMat = new T.MeshLambertMaterial({ vertexColors: true, map: flowerTex, side: T.DoubleSide });
for (let l = 76; l < southLane.len - 100; l += 3) {
  const p = southLane.at(l),
    v = southLane.at(l + 3),
    a = p.yaw - PI / 2;
  const X = p.x - 5.95 * cos(p.yaw),
    Z = p.z - 5.95 * sin(p.yaw),
    y = ground(X, Z);
  if (roadAt(X, Z) || abs(Z + 1468) < 21 || abs(Z + 1226) < 13 || abs(Z + 875) < 26 || abs(Z + 1065) < 12) continue;
  boulevard.block(X, y - 0.24, Z, 3.1, 0.55, 1.22, a, 0xc5bba7);
  hedge.block(X, y + 0.26, Z, 3.05, 0.68, 1.08, a, 0xffffff);
}
for (let [i, n] of [
  [291266608, 3],
  [285872355, 3],
  [763096818, 3],
  [291266609, 3],
]) {
  let r = roadById.get(i);
  for (let j = 0; j < n; j++) {
    const dist = 235 + j * 426;
    if (dist > r.len - 100) continue;
    const a = r.at(dist);
    if (!blocked(a.x + cos(a.yaw) * 7.3, a.z + sin(a.yaw) * 7.3, 1))
      crowd.push({
        o: human(pick([0x648484, 0x445269, 0xa14346, 0xf2e1bc, 0x5879a0])),
        r,
        dist,
        dir: j % 2 ? 1 : -1,
      });
  }
}
function animatePeople(time) {
  for (let { o, r, dist, dir } of crowd) {
    const u = (time * 1.23 + dist * 0.25) % 100,
      pt = r.at(dist + (u < 50 ? u : 100 - u) * dir),
      yaw = pt.yaw;
    const x = pt.x + cos(yaw) * 7.17,
      z = pt.z + sin(yaw) * 7.17;
    o.visible = hypot(x - P.x, z - P.z) < 155;
    if (!o.visible) continue;
    o.position.set(x, pt.y + 0.12, z);
    o.rotation.y = -yaw + (dir * (u < 50 ? 1 : -1) < 0 ? PI : 0);
    o.scale.setScalar(0.94);
    for (let j = 0; j < 2; j++) {
      o.arms[j].rotation.x = 0.42 * sin(time * 4 + j * PI);
      o.legs[j].rotation.x = -o.arms[j].rotation.x;
    }
  }
}
for (let id of [291266608, 285872355, 763096818, 291266609, 291266614]) {
  for (let s of roadById.get(id).arr) {
    const { start, len, width: w } = s;
    if (start < 75 || len < 6 || floor(start / 66) === floor((start + len) / 66)) continue;
    const [x, y, z] = corner(s, 0.5, -w * 0.5 - 2.7);
    if (roadAt(x, z)) continue;
    const a = s.yaw - PI / 2;
    boulevard.block(x, y - 0.24, z, 0.118, 5.6, 0.118, a, 0x435263);
    boulevard.block(x, y + 2.82, z, 0.134, 2.52, 0.773, a, 0xac3429);
    boulevard.block(x, y + 3.1, z, 0.141, 0.18, 0.77, a, 0xf7c365);
    boulevard.block(x, y + 5.06, z, 0.141, 0.12, 0.77, a, 0xf7c365);
  }
}
for (const id of [291266608, 285872355]) {
  const r = roadById.get(id),
    a = nearest(-1906, -1466, r.arr),
    l = a.s.start + a.t * a.s.len;
  for (let sign of [-1, 1]) {
    const p = r.at(l + sign * 16);
    for (let i = -5; i <= 5; i++) {
      const x = p.x + cos(p.yaw) * i * 0.883,
        z = p.z + sin(p.yaw) * i * 0.883;
      boulevard.block(x, p.y + 0.012, z, 3.8, 0.028, 0.46, p.yaw - PI / 2, 0xecf0e9);
    }
  }
  const p = r.at(l + 21),
    a1 = p.yaw - PI / 2;
  const X = p.x + cos(p.yaw) * 5.59,
    Z = p.z + sin(p.yaw) * 5.59;
  boulevard.block(X, p.y, Z, 0.23, 7.4, 0.23, a1, 0x475460);
  boulevard.block(p.x, p.y + 7, p.z, 0.19, 0.19, 11.37, a1, 0x546470);
  boulevard.block(p.x, p.y + 6.26, p.z, 0.32, 1.44, 3.74, a1, 0x24313b);
  for (let j of [-1, 0, 1]) {
    let lx = p.x + cos(p.yaw) * j * 0.98 - sin(p.yaw) * 0.18,
      lz = p.z + sin(p.yaw) * j * 0.98 + cos(p.yaw) * 0.18;
    boulevard.block(lx, p.y + 6.71, lz, 0.1, 0.56, 0.56, a1, j === 1 ? 0x43e294 : 0x444949);
  }
}
boulevard.finish(basicBatch);
hedge.finish(hedgeMat);
// Highway direction boards on both sides of the interchange.
function gantry(id, n, text) {
  let r = roadById.get(id),
    p = r.at(n);
  const g = group(scene, p.x, p.y, p.z);
  g.rotation.y = -p.yaw;
  features.push(g);
  for (let side of [-1, 1]) box(g, 0x929ea7, side * 7.55, 4.55, 0, 0.28, 9.1, 0.28);
  box(g, 0x9eafb4, 0, 8.31, 0, 15.3, 0.45, 0.32);
  label(g, text, 0, 8.2, 0.22, 13.2, 3.46, '#176b47');
  box(g, 0x41655c, 0, 8.2, -0.32, 13.2, 3.46, 0.075);
}
gantry(181154202, 229, 'G30    西安  ↑    蔡家坡  ↗');
gantry(348353632, 745, 'G30     ↑   宝鸡    天水');
