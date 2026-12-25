// Build a single offline page. Only Node's built-in modules are needed.
const fs = require('node:fs'),
  zlib = require('node:zlib');
const read = (p) => fs.readFileSync(p, 'utf8');
const packed = (p) => zlib.gzipSync(fs.readFileSync('world/' + p), { level: 9 }).toString('base64');
const [library, exportsText] = read('vendor/three.module.min.js').split(/export\s*\{/);
const names = exportsText
  .split('}')[0]
  .split(',')
  .map((s) => s.split(' as ').reverse().join(':'))
  .join(',');
const game = [
  'geo',
  'core',
  'models',
  'survey',
  'plan',
  'land',
  'streets',
  'architecture',
  'gongliu',
  'landmarks',
  'city',
  'neighborhoods',
  'interface',
  'guide',
  'relief',
  'game',
  'debugcam',
]
  .map((p) => read('src/' + p + '.js'))
  .join('\n');
const scripts = `/* ${read('CREDITS.md')}\n${read('vendor/LICENSE')} */\nconst T=(()=>{${library};return {${names}}})(); 
const terrainData="${packed('dem.bin')}",townData="${packed('town.json')}",satelliteURL="data:image/jpeg;base64,${fs.readFileSync('world/sentinel.jpg').toString('base64')}";
const extraData=${read('world/details.json')},coverURL="data:image/png;base64,${fs.readFileSync('world/cover.png').toString('base64')}";
(async()=>{ ${game} })().catch(e=>{console.error(e);document.getElementById('loading').innerText='场景启动失败 · '+e.message+'\\n请用支持 WebGL 2 的新版 Chrome 或 Edge 打开'})`;
fs.writeFileSync(
  'index.html',
  read('src/page.html')
    .replace('/*style*/', () => read('src/style.css'))
    .replace('/*app*/', () => scripts.replace(/<\/script/gi, '<\\/script')),
);
console.log('index.html', Math.round((fs.statSync('index.html').size / 1048576) * 10) / 10, 'MiB');
