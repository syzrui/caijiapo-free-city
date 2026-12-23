// Local integration checks, with no changes to the production build.
const { chromium } = require('playwright'),
  fs = require('node:fs'),
  path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
async function run() {
  const errors = [];
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const dir = path.resolve('.cache');
  fs.mkdirSync(dir, { recursive: true });
  let testPage = path.join(dir, 'test-world.html');
  const html = fs
    .readFileSync('index.html', 'utf8')
    .replace(
      /onresize\s*=\s*resize\b/,
      'window.test={P,visit,action,water,ground,update,roadAt,tracks,highway,renderer,stations,pressed,enter,travel,openPanel,closePanel,switchMode,roadById,camera,refreshHUD,nearRamp,blocked,streams,inPoly,world,shopCount,buildGrid};onresize=resize',
    );
  fs.writeFileSync(testPage, html);
  const capture = async (name) => {
    await page.waitForTimeout(240);
    await page.screenshot({ path: path.join(dir, name + '.jpg'), quality: 95 });
  };
  const key = (k) => page.keyboard.press(k);
  const mode = () => page.evaluate(() => test.P.mode);
  try {
    await page.goto(pathToFileURL(testPage).href);
    await page.waitForFunction(() => document.querySelector('#loading').hidden, null, { timeout: 30000 });
    await capture('drive');
    await key('f');
    assert.equal(await mode(), 0);
    await key('f');
    assert.equal(await mode(), 1);
    await key('v');
    await page.locator('[data-index="2"]').click();
    assert.equal(await mode(), 2);
    await key('3');
    assert.equal(await mode(), 3);
    await key('m');
    await page.locator('#layer').click();
    await page.locator('#relief').click();
    await capture('overview');
    await key('b');
    for (let i of [4, 5]) {
      await key('m');
      await page.locator('[data-spot="' + i + '"]').click();
      assert.equal(await mode(), 0);
      await capture('station-' + i);
      await key('f');
      assert.equal(await mode(), i + 3);
      await capture('train-' + i);
      await key('c');
      await key('c');
      // The camera and cabin overlay are committed on the next animation frame.
      await page.locator('#cabin').waitFor({ state: 'visible', timeout: 5000 });
      assert.equal(await page.locator('#cabin').isVisible(), true);
      await key('f');
      assert.equal(await mode(), 0);
    }
    await key('m');
    await page.locator('[data-spot="8"]').click();
    await capture('reservoir');
    assert.equal(await mode(), 4);
    await key('f');
    assert.equal(await mode(), 0);
    for (let i of [10, 11]) {
      await key('m');
      await page.locator('[data-spot="' + i + '"]').click();
      await capture(i === 10 ? 'parachute' : 'flight');
    }
    let result = await page.evaluate(() => {
      const {
        P,
        visit,
        action,
        water,
        ground,
        update,
        roadAt,
        tracks,
        highway,
        stations,
        pressed,
        blocked,
        streams,
        world,
        inPoly,
        shopCount,
        buildGrid,
      } = test;
      const step = (n) => {
        for (let j = 0; j < n; j++) update(1 / 60);
      };
      const rows = [];
      const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
      for (let i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
        visit(i);
        const prev = { ...P };
        pressed.w = true;
        step(200);
        pressed.w = false;
        rows.push([
          i,
          P.mode,
          Math.round(dist(prev, P)),
          water(P.x, P.z)?.name || '',
          !!blocked(P.x, P.z, 0.22, P.y),
        ]);
      }
      visit(2);
      action('g');
      step(4300);
      const route = [P.x, P.z, P.v, roadAt(P.x, P.z, P.y)?.s.name];
      const trains = [];
      for (let i = 0; i < 2; i++) {
        visit(4 + i);
        action('f');
        step(1200);
        trains.push([P.mode, P.v, P.train - stations[i].at]);
      }
      visit(11);
      const h = P.y;
      pressed.q = true;
      pressed.a = true;
      step(140);
      pressed.q = false;
      pressed.a = false;
      const flight = [P.y - h, P.yaw];
      const invalid = streams.slice(0, 2).map((r) => r.arr.filter((s) => !water(s.x, s.z)).length);
      const inTown = world.buildings.filter((b) => inPoly(b[0], b[1], world.border)).length;
      const overpass = highway.arr
        .filter((s) => s.len > 19 || Math.abs(s.y - s.endY) > 1.6)
        .map((s) => [s.x, s.z, s.len, s.endY - s.y]);
      return { rows, route, trains, flight, invalid, overpass: overpass.slice(0, 10), inTown, shopCount };
    });
    console.log(JSON.stringify(result, null, 1));
    assert(
      result.rows.every((a) => a[2] > 1),
      'movement at each spawn',
    );
    assert.equal(result.route[3], 'G30 连霍高速');
    assert(result.trains.every((a) => a[1] > 30 && a[2] > 400));
    assert(result.flight[0] > 20);
    assert.deepEqual(result.invalid, [0, 0]);
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    if (errors.length) console.error(errors);
    await browser.close();
    fs.unlinkSync(testPage);
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
