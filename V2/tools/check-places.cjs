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
        'window.test={P,landing,entries,byName,ground,blocked,water,pointsOfLife,walkers,shops,sites,allRoads,roadAt,renderer,signCache,roadById,laneCount,enter,visit,action,pressed,update};onresize=resize',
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
        1241276308, -10, 1241276303, 291266614, 291266608, 285872355, 763096818, 291266609, 789257698, 789257697,
        285872354, 285872359, 763096783, 763096776, 1241276307,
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
    const places = [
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
      if (file === 'pedestrian') {
        await page.locator('#results .dest button+button').first().click();
        await capture('search');
      }
      await page
        .locator('[data-name="' + n + '"]')
        .first()
        .click({ timeout: 5000 });
      await capture(file);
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
