const cloudNoise = paint(256, 256, (ctx, w, h) => {
  let t = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) t.data.set([random() * 255, random() * 255, random() * 255, 255], 4 * i);
  ctx.putImageData(t, 0, 0);
});
cloudNoise.colorSpace = T.NoColorSpace;
const skyMat = new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  depthTest: false,
  uniforms: {
    noiseMap: { value: cloudNoise },
    clock: { value: 0 },
    high: { value: col('#3289cc') },
    low: { value: col('#d3e7ec') },
    cloud: { value: col('#fffdf4') },
    sunDir: { value: v3(0.6, 0.53, -0.48).normalize() },
  },
  vertexShader: `varying vec3 vDir;
 void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader: `uniform sampler2D noiseMap;uniform vec3 high,low,cloud,sunDir;uniform float clock;varying vec3 vDir;
 float fbm(vec2 p){float v=0.,a=.54;for(int i=0;i<6;i++){v+=texture2D(noiseMap,p/256.).x*a;p=mat2(1.7,1.17,-1.17,1.7)*p;a*=.485;}return v;}
 void main(){vec3 v=normalize(vDir);float h=max(0.,v.y);float s=max(dot(v,sunDir),0.);
 vec3 c=mix(low,high,pow(min(h*1.23,1.),.52));
 vec2 uv=v.xz/(h+.06)*2.9+vec2(clock*.007,15.);
 float f=fbm(uv);float dens=smoothstep(.49,.68,f)*smoothstep(.013,.21,h);
 c=mix(c,mix(cloud*.76,cloud,smoothstep(.52,.67,f)),dens*.93);
 c+=vec3(1.,.83,.56)*(.14*pow(s,6.)+.64*pow(s,90.)+1.4*smoothstep(.99955,.99993,s));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
});
const sky = mesh(new T.SphereGeometry(12000, 48, 28), skyMat, scene, 0, 0, 0, false);
sky.renderOrder = -100;
const groundMat = new T.MeshLambertMaterial({ map: sat, side: T.DoubleSide });
groundMat.onBeforeCompile = (s) => {
  s.uniforms.detailNoise = { value: cloudNoise };
  s.fragmentShader = 'uniform sampler2D detailNoise;\n' + s.fragmentShader;
  s.fragmentShader = s.fragmentShader.replace(
    '#include <map_fragment>',
    `
 vec3 texel=texture2D(map,vMapUv).rgb;
 float gray=dot(texel,vec3(.28,.55,.17));
 vec3 woods=vec3(.105,.205,.079)+gray*vec3(.48,.48,.27);
 float city=smoothstep(.052,.2,texel.b)*smoothstep(.09,.24,gray);
 vec3 soil=mix(woods,vec3(.265,.245,.198)+texel*.19,city);
 vec2 m=vMapUv*vec2(27200.,38400.);
 float fr=texture2D(detailNoise,m*.021).x*.36+texture2D(detailNoise,m*.0033).g*.34+texture2D(detailNoise,m*.00063).b*.30;
 float farAway=smoothstep(200.,1840.,length(vViewPosition));
 float mtn=smoothstep(15600.,21400.,38400.-m.y);
 vec3 hill=mix(vec3(.045,.122,.058),vec3(.20,.28,.11),fr)+texel*.21;
 soil=mix(soil,hill,mtn*.93);
 diffuseColor.rgb*=mix(soil,texel*vec3(.96,1.05,.88)+vec3(.01,.05,.01),farAway*.86)*(1.+(fr-.5)*(.84+mtn*.8));
 `,
  );
};
const detailTiles = new Map(),
  horizonTiles = [];
function landTile(x, z, step) {
  const X = min(east - x, 800),
    Z = min(south - z, 800);
  const g = new T.PlaneGeometry(X, Z, X / step, Z / step);
  g.rotateX(-PI / 2);
  const p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    let xx = x + p.getX(i) + X / 2,
      zz = z + p.getZ(i) + Z / 2;
    p.setXYZ(i, xx, ground(xx, zz), zz);
    uv.setXY(i, (xx - west) / 27200, (south - zz) / 38400);
  }
  // Drop a narrow skirt at LOD seams so coarse and detailed tiles meet on the ridges.
  const stride = X / step + 1,
    last = p.count - stride;
  const outline = [];
  for (let i = 0; i < stride; i++) outline.push(i);
  for (let i = 2 * stride - 1; i < p.count; i += stride) outline.push(i);
  for (let i = p.count - 2; i >= last; i--) outline.push(i);
  for (let i = last - stride; i > 0; i -= stride) outline.push(i);
  const vertices = [...p.array],
    coords = [...uv.array],
    indices = [...g.index.array];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i],
      j = (i + 1) % outline.length,
      b = outline[j];
    vertices.push(p.getX(a), p.getY(a) - 85, p.getZ(a));
    coords.push(uv.getX(a), uv.getY(a));
    indices.push(a, b, p.count + i, b, p.count + j, p.count + i);
  }
  g.setIndex(indices);
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return mesh(g, groundMat, scene, 0, 0, 0, false);
}
for (let x = west; x < east; x += 800)
  for (let z = north; z < south; z += 800) horizonTiles.push({ x, z, far: landTile(x, z, 100) });
function terrainLOD(x, z, height) {
  for (let t of horizonTiles) {
    const d = hypot(t.x + 400 - x, t.z + 400 - z);
    let near = d < 1550 + min(height, 1800);
    t.far.visible = !near && d < (height > 300 ? 18200 : 7500);
    if (near && !t.near) {
      t.near = landTile(t.x, t.z, 20);
      detailTiles.set(t, 1);
    }
    if (t.near) t.near.visible = near;
  }
  for (let [t] of detailTiles)
    if (!t.near.visible && detailTiles.size > 118) {
      t.near.geometry.dispose();
      scene.remove(t.near);
      t.near = null;
      detailTiles.delete(t);
    }
}
const waterMat = new T.MeshPhongMaterial({ color: 0x288c99, specular: 0xa0e2eb, shininess: 53, side: T.DoubleSide });
const waterTime = { value: 0 };
waterMat.onBeforeCompile = (s) => {
  s.uniforms.ripples = cloudUniform;
  s.uniforms.secs = waterTime;
  s.vertexShader =
    'varying vec3 lakePos;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n lakePos=position;');
  s.fragmentShader =
    'uniform sampler2D ripples;uniform float secs;varying vec3 lakePos;\n' +
    s.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `
 vec2 at=lakePos.xz*vec2(.017,.051);
 vec2 r=texture2D(ripples,at+vec2(.0,.035)*secs).rg+texture2D(ripples,at.yx*.43+vec2(.012,0.)*secs).rg-1.;
 normal=normalize(normal+vec3(r*.27,0.));
 float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.75,.88),fres*.72);
 `,
    );
};
const cloudUniform = { value: cloudNoise };
const lakeshape = new T.Shape(world.lake.map(([x, z]) => new T.Vector2(x, -z)));
const lg = new T.ShapeGeometry(lakeshape);
lg.rotateX(-PI / 2);
mesh(lg, waterMat, scene, 0, 295.5, 0, false);
const streams = [];
for (const [id, p] of world.rivers.entries()) {
  const b = new Batch(),
    banks = new Batch();
  let prev;
  for (let i = 0; i < p.length; i++) {
    let [x, z, y, w] = p[i],
      s = segment(p[max(i - 1, 0)], p[min(i + 1, p.length - 1)]);
    const pt = (r, h) => [x + s.dz * r, y + h, z - s.dx * r];
    const row = [pt(-w / 2 - 11, 0), pt(w / 2 + 11, 0), pt(-w / 2 - 24, 2.1), pt(w / 2 + 24, 2.1)];
    if (prev) {
      const q = segment(p[i - 1], p[i]);
      q.width = w;
      q.id = id;
      waterGrid.insert(q, x, z, w * 0.5 + 36);
      b.quad(prev[0], prev[1], row[1], row[0], 0xffffff);
      banks.quad(prev[2], prev[0], row[0], row[2], 0xb4a777);
      banks.quad(prev[1], prev[3], row[3], row[1], 0xb4a777);
    }
    prev = row;
  }
  b.finish(waterMat, scene, false);
  banks.finish(basicBatch, scene, false);
  streams.push(chain(p));
}
// Repeating facade atlases with recessed glazing, balconies and floor bands.
function facade(type) {
  const colors = [
    ['#ddd6c7', '#f3ebdb', '#a6a8a5'],
    ['#e9ded0', '#ffedde', '#966654'],
    ['#8da4ae', '#d2dae0', '#3d535f'],
    ['#c0c7c4', '#e1e6e2', '#537788'],
  ][type];
  let tex = paint(512, 512, (c, w, h) => {
    c.fillStyle = colors[0];
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++) {
        const x = (i * w) / 6,
          y = (j * h) / 5,
          b = type === 2 || type === 3;
        const fill = (color, X, Y, W, H) => {
          c.fillStyle = color;
          c.fillRect(x + X, y + Y, W, H);
        };
        fill(colors[1], 0, 0, 85.34, 5);
        fill('#0002', 0, 5, 86, 4);
        if (i % 3 === 0) fill(colors[2], 0, 0, 9, 102.5);
        const l = b ? 4 : 16,
          r = b ? 77 : 55,
          t = b ? 8 : 19,
          f = b ? 80 : 58;
        fill('#fff9', l - 2, t - 1, r + 5, f + 5);
        fill('#344752', l, t, r, f);
        let g = c.createLinearGradient(0, y + t, 0, y + f + t);
        g.addColorStop(0, pick(['#335164', '#496678', '#557288', '#314b62']));
        g.addColorStop(1, pick(['#7897a7', '#91b3c5', '#243849', '#4c6a80']));
        fill(g, l + 3, t + 4, r - 5, f - 7);
        fill('#dbe3e1', l + r * 0.56, t, 2, f);
        fill('#22304088', l, t, r, 6);
        fill('#c2c6be', l, t + f * 0.32, r, 2);
        if (!b && random() < 0.58) {
          fill('#e3dccebc', l + 3, t + 6, 10 + random() * 14, f - 9);
          fill('#c6bda8', l + r - 10, t + 6, 8, f - 9);
        }
        if (type === 1 && i % 3) {
          fill('#324b5f99', 9, 57, 76, 20);
          fill('#fffcdf', 7, 76, 78, 6);
          fill('#0003', 7, 82, 78, 10);
          fill('#283645', 9, 57, 76, 2);
        }
        if (type === 0 && random() < 0.46) {
          fill('#655d52', 59, 81, 22, 15);
          fill('#eae5db', 58, 80, 21, 13);
          fill('#9b9e98', 61, 82, 10, 9);
        }
      }
  });
  return new T.MeshLambertMaterial({ map: tex, vertexColors: true, side: T.DoubleSide });
}
const skins = [0, 1, 2, 3].map(facade);
const chunks = new Map();
function district(x, z) {
  const i = floor(x / 400),
    j = floor(z / 400),
    k = i * 1000 + j;
  if (!chunks.has(k)) chunks.set(k, { x: i * 400 + 200, z: j * 400 + 200, houses: [], segments: [], trees: [] });
  return chunks.get(k);
}
function registerBuilding(x, z, w, d, a, h, type) {
  const b = { x, z, w, d, a, h, type, y: ground(x, z), c: cos(a), s: sin(a) };
  district(x, z).houses.push(b);
  buildGrid.insert(b, x, z, hypot(w, d) * 0.5 + 2);
}
function nearStationPlaza(x, z, r = 0) {
  for (let [cx, cz, a] of [
    [-3810, -2474, -0.28747],
    [-2456, 2745, 0.22635],
  ]) {
    const dx = x - cx,
      dz = z - cz,
      along = dx * cos(a) + dz * sin(a),
      across = dz * cos(a) - dx * sin(a);
    if (abs(along) < 99 + r && across > -108 - r && across < 12 + r) return true;
  }
  return false;
}
for (let r of world.buildings) if (!nearStationPlaza(r[0], r[1], r[3] * 0.4)) registerBuilding(...r);
function makeBlocks(t) {
  const detail = new Batch(),
    walls = skins.map(() => new Batch());
  for (const { x, y, z, w, h, d, a, c, s, type } of t.houses) {
    const n = type === 2 ? 3 : type === 1 ? 2 : random() < 0.36 ? 1 : 0;
    const tint = col(pick([0xfff6eb, 0xfdfdfb, 0xe2e2e3, 0xffead4, 0xebdfcd, 0xf2f5f4]));
    const foot = [
      [1, -1],
      [-1, -1],
      [-1, 1],
      [1, 1],
    ].map(([i, j]) => [x + (i * w * c) / 2 - (j * d * s) / 2, y - 3, z + (j * d * c) / 2 + (i * w * s) / 2]);
    const top = foot.map(([X, Y, Z]) => [X, y + h, Z]);
    const roof =
      type === 2
        ? pick([0x4269a1, 0x4d8aaa, 0x9eaab0, 0xb5c7de])
        : pick([0xaba9a1, 0x878b87, 0xad9d90, 0x96999a, 0xb3a799]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      walls[n].quad(
        foot[i],
        foot[j],
        top[j],
        top[i],
        tint,
        max(1, round((i % 2 ? d : w) / 3.3)) / 6,
        (h + 3) / (n === 3 ? 24 : 16.4),
      );
    }
    detail.quad(...top, roof);
    if (h > 9) {
      detail.block(x, y + h - 0.28, z, w + 0.44, 0.42, d + 0.44, a, 0xe6ded0, roof);
      detail.block(x, y + h + 0.12, z, min(w * 0.45, 9), 1.8, min(d * 0.53, 6), a, 0xd2ccbc, 0xc5beb6);
    }
  }
  const parent = group();
  walls.forEach((b, i) => b.finish(skins[i], parent));
  detail.finish(basicBatch, parent);
  return parent;
}
function release(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    if (o.isMesh && o.geometry !== unitPlane && o.geometry !== cube && o.geometry !== sphere) o.geometry.dispose();
  });
  obj.removeFromParent();
}
