const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  { pathToFileURL } = require('url'),
  assert = require('node:assert/strict');
async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 } }),
    errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message, e.stack?.slice(0, 550));
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.error(m.text().slice(0, 600));
    }
  });
  fs.mkdirSync('.cache', { recursive: true });
  let temp = path.resolve('.cache/place-check.html');
  fs.writeFileSync(
    temp,
    fs
      .readFileSync('index.html', 'utf8')
      .replace(
        /onresize\s*=\s*resize\b/,
        'window.test={P,gongGate,localPoint,getLook:()=>[P.yaw,orbit,tilt],landing,entries,byName,ground,blocked,water,pointsOfLife,walkers,shops,sites,allRoads,roadAt,renderer,signCache,roadById,roadPieces,roadGrid,project,laneCount,laneBasis,localRoads,world,extraData,changeTime,freeIntervals,look:(t)=>{tilt=t;view=2;snap=true},enter,visit,action,pressed,update};onresize=resize',
      ),
  );
  try {
    await page.goto(pathToFileURL(temp).href);
    await page.waitForFunction(() => document.querySelector('#loading').hidden, null, { timeout: 40000 });
    const capture = async (name) => {
      await page.waitForTimeout(230);
      await page.screenshot({ path: '.cache/' + name + '.jpg', quality: 95 });
    };
    const key = (k) => page.keyboard.press(k);
    // No click or pointer lock before the first look. Driving orbits the
    // vehicle, walking turns the player. Panels must not move either.
    const initialDriver = await page.evaluate(() => ({ ...test.P }));
    const readLook = () => page.evaluate(() => test.getLook());
    await page.mouse.move(575, 420);
    const startLook = await readLook();
    await page.mouse.move(650, 390);
    const drivingLook = await readLook();
    assert.equal(startLook[0], drivingLook[0]);
    assert(drivingLook[1] > startLook[1] + 0.3 && drivingLook[2] < startLook[2]);
    await key('m');
    await page.mouse.move(390, 220);
    assert.deepEqual(await readLook(), drivingLook);
    await key('Escape');
    await page.mouse.move(411, 255);
    await page.evaluate(() => test.landing(test.byName('龚刘小学')));
    await page.mouse.move(481, 322);
    const footLook = await readLook();
    await page.mouse.move(571, 291);
    const upLook = await readLook();
    assert(upLook[0] > footLook[0] + 0.3 && upLook[2] > footLook[2]);
    assert.equal(upLook[1], 0);
    await page.keyboard.down('Alt');
    await page.mouse.move(310, 390);
    await page.keyboard.up('Alt');
    assert.deepEqual(await readLook(), upLook);
    await page.mouse.move(480, 370);
    assert.deepEqual(await readLook(), upLook, 'first mouse sample resets the origin');
    await page.mouse.move(502, 370);
    assert((await readLook())[0] > upLook[0]);
    // Touch move without a contact should be ignored. A drag should still turn.
    const beforeTouch = await readLook();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 325 }] : [] });
    await touch('touchStart', 460);
    await touch('touchMove', 540);
    await touch('touchEnd');
    assert((await readLook())[0] > beforeTouch[0] + 0.3);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await cdp.detach();
    await page.evaluate((pose) => test.enter(pose.mode, pose), initialDriver);
    console.log('mouse, map pause, Alt, touch OK');
    const catalogue = await page.evaluate(() =>
      test.entries.map((p) => [
        p.n,
        p.cat,
        p.grade,
        (107.635 + p.x / 92100).toFixed(6),
        (34.3 - p.z / 110930).toFixed(6),
        p.id || '',
        p.model?.type || '',
      ]),
    );
    fs.writeFileSync(
      'world/places.csv',
      '\ufeff地点,类别,位置或外观依据,场景参考经度,场景参考纬度,OSM地块编号,模型类型\r\n' +
        catalogue.map((a) => a.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n'),
    );
    const audit = await page.evaluate(() => {
      const { world, extraData, laneCount, laneBasis, roadById, localRoads, enter, P, update, pressed, blocked } =
        test;
      const origin = { ...P };
      const rows = world.roads.map(([kind, name, one, bridge, width, path, id], index) => {
        const t = extraData.attrs[id] || {},
          r = test.roadPieces[index],
          s = r.arr[0];
        return [
          id,
          name,
          t.highway ||
            (kind === 7 ? 'pedestrian' : id <= -117 ? '加油站入口推建' : id <= -112 ? '学校入口推建' : '村道推建'),
          r.len.toFixed(1),
          width,
          kind === 7 ? '步行' : one ? '单向' : '双向',
          t.oneway || '',
          extraData.lanes[id] || '',
          laneCount(s),
          laneBasis(s),
          t['lanes:forward'] || '',
          t['lanes:backward'] || '',
          t['turn:lanes'] || '',
          t['turn:lanes:forward'] || '',
          t['turn:lanes:backward'] || '',
          t.surface || '',
          t.service || '',
          bridge ? '桥' : '',
          id < 0 ? '人工估位' : 'OSM 含局部调整',
          JSON.stringify(path.map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)])),
        ];
      });
      const group = new Map();
      for (let r of world.roads)
        for (let p of r[5]) {
          const ids = group.get(p.join()) || new Set();
          ids.add(r[6]);
          group.set(p.join(), ids);
        }
      const seen = new Set(),
        front = localRoads.filter((r) => r[5].some((p) => [...group.get(p.join())].some((i) => i > 0)));
      while (front.length) {
        const cur = front.pop();
        if (seen.has(cur[6])) continue;
        seen.add(cur[6]);
        for (let r of localRoads) if (r[5].some((p) => group.get(p.join()).has(cur[6]))) front.push(r);
      }
      const drives = [],
        duplicates = [];
      for (let [, , , , , , id] of localRoads) {
        let parallel = 0;
        for (let s of roadById.get(id).arr) {
          const x = s.x + s.dx * s.len * 0.5,
            z = s.z + s.dz * s.len * 0.5;
          if (
            test.roadGrid
              .at(x, z)
              .some(
                (t) =>
                  t.id !== id &&
                  Math.abs(s.dx * t.dx + s.dz * t.dz) > 0.94 &&
                  Math.abs(t.y - s.y) < 1.6 &&
                  test.project(t, x, z).d < t.width * 0.5,
              )
          )
            parallel += s.len;
        }
        if (parallel > 16) duplicates.push([id, parallel]);
      }
      for (let [, , , , , , id] of localRoads) {
        if (id <= -112) continue;
        const first = roadById.get(id).at(7);
        enter(1, first);
        pressed.w = true;
        for (let j = 0; j < 179; j++) update(1 / 60);
        pressed.w = false;
        drives.push([id, Math.round(Math.hypot(P.x - first.x, P.z - first.z)), !!blocked(P.x, P.z, 1, P.y)]);
      }
      test.enter(origin.mode, origin);
      return { rows, drives, duplicates, connected: seen.size, total: localRoads.length };
    });
    console.log('village drives', JSON.stringify(audit.drives), 'connected', audit.connected);
    assert.deepEqual(audit.duplicates, []);
    assert.equal(audit.connected, audit.total);
    assert(audit.drives.every((d) => d[1] > 20 && !d[2]));
    fs.writeFileSync(
      'world/roads.csv',
      '\ufeff道路ID,路名或描述,道路类型,长度米,模拟路面宽米,行驶方向,原始单行标记,原始车道数,游戏车道数,车道依据,原始顺向数,原始逆向数,原始转向,顺向转向,逆向转向,铺面,服务类型,桥标记,线位来源,游戏中心线坐标米\r\n' +
        audit.rows.map((a) => a.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n'),
    );
    await capture('start');
    await key('l');
    assert.equal(await page.locator('#nametags').isVisible(), false);
    await key('l');
    const drives = await page.evaluate(() => {
      const { P, pressed, update, landing, byName, action, roadAt } = test;
      return ['自强路', '人民路商业步行街', '岐蔡大桥', '水寨渭河大桥'].map((n, i) => {
        if (i) landing(byName(n));
        const start = { ...P };
        pressed.w = true;
        for (let j = 0; j < (i === 1 ? 800 : i === 0 ? 310 : i === 2 ? 575 : 780); j++) update(1 / 60);
        pressed.w = false;
        return {
          n,
          mode: P.mode,
          travel: Math.round(Math.hypot(start.x - P.x, start.z - P.z)),
          road: roadAt(P.x, P.z, P.y)?.s.name,
        };
      });
    });
    console.log(drives);

    const gongChecks = await page.evaluate(() => {
      const { byName, roadById, landing, localPoint, gongGate, P, pressed, update, enter } = test;
      const station = byName('东六路加油站').model;
      const school = byName('蔡家坡高级中学').model;
      const road = roadById.get(763096784);
      const west = road.arr.find((s) => s.z <= station.z && s.z + s.dz * s.len >= station.z);
      const westOfJunction =
        station.x + station.w / 2 < west.x - west.width / 2 && west.x + west.width / 2 < school.x - school.w / 2;
      const advance = (ticks) => {
        const x = P.x,
          z = P.z;
        pressed.w = true;
        for (let i = 0; i < ticks; i++) update(1 / 60);
        pressed.w = false;
        return Math.round(Math.hypot(P.x - x, P.z - z));
      };
      landing(byName('龚刘小学'));
      const walk = advance(490);
      enter(0, { ...localPoint(gongGate, 0, 17), yaw: gongGate.a });
      const straight = advance(900);
      landing(byName('龚刘训练场'));
      const practice = P.mode === 1 ? advance(245) : 0;
      const fuelDrives = [-117, -118].map((id) => {
        enter(1, roadById.get(id).at(1));
        return advance(id === -117 ? 166 : 137);
      });
      return { westOfJunction, walk, straight, practice, fuelDrives };
    });
    console.log('Gongliu, fuel', gongChecks);
    assert(
      gongChecks.westOfJunction && gongChecks.walk >= 24 && gongChecks.straight >= 44 && gongChecks.practice > 37,
    );
    assert(gongChecks.fuelDrives[0] > 36 && gongChecks.fuelDrives[1] > 22);
    const approaches = await page.evaluate(() => {
      const { entries, landing, P, pressed, update, pointsOfLife } = test;
      if (pointsOfLife.some((p) => !Array.isArray(p.paths))) throw Error('A pedestrian route is not initialized');
      return ['蔡家坡第一小学', '蔡家坡第二小学', '岐星示范小学', '蔡家坡高级中学', '蔡家坡高级中学北门'].map((n) => {
        const p = test.byName(n);
        landing(p);
        const x = P.x,
          z = P.z;
        pressed.w = true;
        for (let j = 0; j < 927; j++) update(1 / 60);
        pressed.w = false;
        return [n, Math.round(Math.hypot(P.x - x, P.z - z))];
      });
    });
    console.log('gate walk', approaches);
    const report = await page.evaluate(() => {
      const { entries, landing, P, blocked, water, pointsOfLife, shops, signCache, roadById, laneCount, allRoads } =
        test;
      const bad = [],
        noPath = [],
        roadBlocked = [];
      for (let p of entries) {
        landing(p);
        if (
          !Number.isFinite(P.x + P.z + P.y + P.yaw) ||
          (P.mode < 4 && (blocked(P.x, P.z, 0.27, P.y) || (water(P.x, P.z) && !test.roadAt(P.x, P.z, P.y))))
        )
          bad.push([p.n, P.x, P.z]);
        if (p.cat === '村落' && !pointsOfLife.some((t) => Math.hypot(t.x - P.x, t.z - P.z) < 155 && t.paths.length))
          noPath.push(p.n);
      }
      for (let id of [
        1241276308,
        -10,
        1241276303,
        291266614,
        291266608,
        285872355,
        763096818,
        291266609,
        789257698,
        789257697,
        285872354,
        285872359,
        763096784,
        763096783,
        763096776,
        1241276307,
        1079584990,
        763096780,
        763096806,
        763096830,
        1131193179,
        1234601157,
        ...test.localRoads.map((r) => r[6]),
      ]) {
        const r = roadById.get(id);
        let count = 0,
          first;
        for (let i = 0; i < r.len; i += 1) {
          const p = r.at(i),
            b = blocked(p.x, p.z, 1.26, p.y);
          if (b) {
            count++;
            first ??= [~~p.x, ~~p.z, ~~b.x, ~~b.z, ~~b.w];
          }
        }
        if (count) roadBlocked.push([id, count, first]);
      }
      test.visit(0);
      return {
        bad,
        noPath,
        roadBlocked,
        count: entries.length,
        villages: entries.filter((p) => p.cat === '村落').length,
        shops: shops.length,
        signs: signCache.size,
        bridge: laneCount(roadById.get(789257697).arr[0]),
      };
    });
    console.log(JSON.stringify(report));
    await key('m');
    await capture('atlas');
    for (const [word, expected] of Object.entries({
      龚刘: '龚刘村',
      蔡家坡龚刘小学: '龚刘小学',
      龚刘兴雅: '兴雅超市',
      肖家: '肖家村',
      桃园: '桃园村',
      蔡一小: '蔡家坡第一小学',
      蔡二小: '蔡家坡第二小学',
      三塬村: '三塬',
      四原村: '四塬村',
      原星村: '五丈原村',
    })) {
      await page.fill('#findPlace', word);
      assert((await page.locator('#results [data-name="' + expected + '"]').count()) > 0, word);
    }
    const places = [
      ['龚刘小学', 'gongliu-school'],
      ['龚刘训练场', 'gongliu-driving'],
      ['宝鸡快速通汽车检测有限公司', 'gongliu-inspection'],
      ['东六路加油站', 'fuel-east'],
      ['怡轩居饭店', 'gongliu-north'],
      ['兴雅超市', 'gongliu-mart'],
      ['杨晓梅中医内科诊所', 'gongliu-clinic'],
      ['东六路', 'east6'],
      ['蔡家坡高级中学', 'campus'],
      ['蔡家坡高级中学北门', 'north-gate'],
      ['蔡家坡第一小学', 'first'],
      ['蔡家坡第二小学', 'second'],
      ['岐星示范小学', 'qixing'],
      ['岐山紫园酒店', 'ziyuan'],
      ['龚刘村', 'gongliu'],
      ['肖家村', 'xiaojia'],
      ['桃园村', 'taoyuan'],
      ['龚刘村民委员会', 'gongliu-hall'],
      ['桃园村公交站', 'taoyuan-bus'],
      ['西宝中线', 'xibao'],
      ['人民路商业步行街', 'pedestrian'],
      ['金三角商业步行街', 'triangle'],
      ['蔡家坡汽车客运站', 'bus'],
      ['蔡家坡站', 'old'],
      ['岐山站', 'fast'],
      ['水城三国小镇', 'town'],
      ['岐蔡大桥', 'bridge'],
      ['蔡家坡镇人民政府', 'gov'],
      ['时代天街', 'mall'],
      ['新纪元酒店', 'hotel'],
      ['盛世国际影城', 'cinema'],
      ['中国石油·岐山开发区站', 'fuel'],
      ['安乐村', 'village'],
      ['中国银行', 'bank'],
      ['凤凰现代城', 'estate'],
      ['蔡家坡文体中心', 'sports'],
      ['自强路', 'drive-old'],
    ];
    for (let [n, file] of places) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(file)) continue;
      if (!(await page.isVisible('#findPlace'))) await key('m');
      await page.fill('#findPlace', n);
      if (file === 'fuel-east' || file === 'gongliu-school') {
        await page.locator('#results .dest button+button').first().click();
        assert.match(await page.locator('#infoPlace').innerText(), new RegExp(n));
        await capture(file === 'fuel-east' ? 'fuel-corrected-map' : 'gongliu-map');
      }
      if (file === 'gongliu') {
        await page.locator('#results .dest button+button').first().click();
        const map = await page.locator('#big').boundingBox();
        await page.mouse.move(map.x + map.width / 2 + 148, map.y + map.height / 2 + 15);
        assert.match(await page.locator('#roadInfo').innerText({ timeout: 1500 }), /西宝中线.*2 车道.*OSM/);
        await capture('village-map');
      }
      if (file === 'pedestrian') {
        await page.locator('#results .dest button+button').first().click();
        await capture('search');
      }
      await page
        .locator('[data-name="' + n + '"]')
        .first()
        .click({ timeout: 5000 });
      if (file === 'taoyuan' || file === 'gongliu') {
        await key('l');
        await page.waitForFunction(() => !document.getElementById('notice').classList.contains('show'));
        await capture(file);
        await key('l');
        continue;
      }
      if (['gongliu-school', 'fuel-east', 'gongliu-north', 'gongliu-mart', 'gongliu-clinic'].includes(file)) {
        await key('Tab');
        await capture(file);
        await key('Tab');
        await capture(file + '-hud');
      } else if (file === 'first' || file === 'second' || file === 'ziyuan') {
        await key('l');
        await page.waitForFunction(() => !document.getElementById('notice').classList.contains('show'));
        await capture(file);
        await key('l');
      } else await capture(file);
      if (file === 'gongliu-school' || file === 'fuel-east') {
        assert.equal(await page.locator('#street').innerText(), n);
      }
      if (file === 'campus') {
        await key('l');
        await page.evaluate(() => {
          test.enter(5, { x: 1500, z: -1250, y: test.ground(1500, -1250) + 269, yaw: -0.245 });
          test.look(-0.786);
        });
        await capture('school-air');
        await key('l');
      }
      if (file === 'hotel') {
        for (let time of [1, 2]) {
          await page.evaluate((t) => test.changeTime(t), time);
          await capture('hour-' + time);
        }
        await page.evaluate(() => test.changeTime(0));
      }
      console.log(
        file,
        await page.evaluate(() => [
          ~~test.P.x,
          ~~test.P.z,
          test.walkers.filter((p) => p.visible).length,
          test.renderer.info.render.calls,
        ]),
      );
    }
    assert.equal(report.bridge, 3);
    assert(
      drives.every((d, i) => d.travel > [66, 23, 245, 245][i]),
      'New routes allow movement',
    );
    assert.deepEqual(report.bad, []);
    assert.deepEqual(report.noPath, []);
    assert.deepEqual(report.roadBlocked, []);
    assert(
      approaches.every((a) => a[1] > 43),
      'Gate and approach are passable on foot',
    );
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    await browser.close();
    fs.unlinkSync(temp);
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
