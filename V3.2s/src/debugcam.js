// QA-only fixed-camera rig. Normal play never calls it; probe/test tools reach it through
// window.__cam. World units are metres: +x east, +z south, +y up. yaw 0 faces north (-z),
// +PI/2 faces east (+x); pitch is positive looking up; fov is vertical degrees.
const qaRig = { on: false, hold: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 61, last: null };
function qaState() {
  const hood = view === 2;
  return {
    camera: {
      x: +camera.position.x.toFixed(3),
      y: +camera.position.y.toFixed(3),
      z: +camera.position.z.toFixed(3),
      yaw: +(-camera.rotation.y).toFixed(4),
      pitch: +camera.rotation.x.toFixed(4),
      fov: camera.fov,
      type: qaRig.on ? 'free' : P.mode >= 7 ? 'train' : P.mode === 0 ? 'walk' : P.mode >= 5 ? 'air' : 'vehicle',
      view: qaRig.on ? 'free' : hood ? 'first' : view === 1 ? 'far' : 'third',
    },
    player: {
      x: +P.x.toFixed(3),
      y: +P.y.toFixed(3),
      z: +P.z.toFixed(3),
      yaw: +P.yaw.toFixed(4),
      mode: P.mode,
      speed: +P.v.toFixed(3),
    },
    vehicle: ['步行', '跑车', '越野车', '货车', '快艇', '飞机', '滑翔伞', '普速列车', '高铁列车'][P.mode] || String(P.mode),
    pixelRatio: renderer.getPixelRatio(),
    viewport: [innerWidth, innerHeight],
    canvas: [renderer.domElement.width, renderer.domElement.height],
    clock: { index: clockIndex, label: palettes[clockIndex][0] },
    quality: low ? 'low' : 'high',
    seed: 867,
    prngState: seed,
    elapsed: +elapsed.toFixed(3),
    shadow: renderer.shadowMap.enabled,
  };
}
function qaCamApply() {
  if (qaRig.on) {
    camera.position.set(qaRig.x, qaRig.y, qaRig.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(qaRig.pitch, -qaRig.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    sun.target.position.set(qaRig.x, qaRig.y, qaRig.z);
    sun.position.copy(sun.target.position).addScaledVector(skyMat.uniforms.sunDir.value, 227);
  }
  qaRig.last = qaState();
}
// Active view point: the rig in free mode, otherwise the player.
const qaView = () => (qaRig.on ? qaRig : P);
window.__cam = {
  units: {
    length: 'm (1 world unit = 1 m)',
    east: '+x',
    south: '+z',
    up: '+y',
    yaw: 'rad, 0 faces north (-z), +PI/2 faces east (+x)',
    pitch: 'rad, positive looks up',
    fov: 'vertical degrees',
    origin: 'lon 107.635 E, lat 34.30 N (+x east 92100 m/deg, -z north 110930 m/deg)',
    height: 'y is up in metres from the 480 m project datum (absolute elevation = y + 480, see CX)',
    heading: 'yaw equals azimuth clockwise from north; forward = (sin yaw, -cos yaw) in scene x,z = (sin yaw, cos yaw) in E,N',
  },
  defaultFov: 61,
  get on() { return qaRig.on; },
  get hold() { return qaRig.hold; },
  get x() { return qaView().x; },
  get y() { return qaView().y; },
  get z() { return qaView().z; },
  state() { return qaRig.last || qaState(); },
  // free: absolute world camera. player: place the player (mode 0 walk, 1-3 cars) and let the
  // game's own camera frame produce third (view 0), far (view 1) or first (view 2) person views.
  set(pose) {
    qaRig.hold = !!pose.hold;
    if (pose.clock != null) changeTime(pose.clock);
    if (pose.kind === 'free') {
      qaRig.on = true;
      qaRig.x = pose.x;
      qaRig.y = pose.y;
      qaRig.z = pose.z;
      qaRig.yaw = pose.yaw ?? 0;
      qaRig.pitch = pose.pitch ?? 0;
      qaRig.fov = pose.fov ?? 61;
      camera.fov = qaRig.fov;
      camera.updateProjectionMatrix();
      lastArea = [1e6, 1e6];
      terrainDirty = true;
      return true;
    }
    qaRig.on = false;
    camera.fov = 61;
    camera.updateProjectionMatrix();
    if (pose.kind === 'player') {
      const mode = pose.mode ?? 0;
      enter(mode, { x: pose.x, z: pose.z, yaw: pose.yaw ?? 0, ...('y' in pose ? { y: pose.y } : {}) });
      view = pose.view ?? 0;
      orbit = pose.orbit ?? 0;
      tilt = pose.tilt ?? 0;
      zoom = pose.zoom ?? 1;
      snap = true;
      lastArea = [1e6, 1e6];
      terrainDirty = true;
      return true;
    }
    return false;
  },
  clear() {
    qaRig.on = false;
    qaRig.hold = false;
    camera.fov = 61;
    camera.updateProjectionMatrix();
  },
  // Deterministic stepping while qaRig.hold is true (the frame loop still renders).
  step(input = {}, ticks = 1, dt = 1 / 60) {
    for (const k of Object.keys(pressed)) pressed[k] = false;
    for (const k in input) pressed[k] = !!input[k];
    for (let i = 0; i < ticks; i++) {
      update(dt);
      elapsed += dt;
    }
    for (const k of Object.keys(pressed)) pressed[k] = false;
    terrainDirty = true;
    return qaState();
  },
  dyn() {
    return {
      elapsed: +elapsed.toFixed(3),
      cloudClock: +skyMat.uniforms.clock.value.toFixed(3),
      traffic: traffic.map((c) => [+c.n.toFixed(2), +c.route.at(c.n).x.toFixed(2), +c.route.at(c.n).z.toFixed(2), c.obj.visible ? 1 : 0, +c.route.len.toFixed(2)]),
    };
  },
  // Everything a screenshot depends on. Empty array means data, meshes, textures, fonts and
  // the target LOD around the active view point are all ready.
  pending() {
    const out = [],
      v = qaView();
    if (!heightmap || !world) out.push('data:terrain-or-town');
    if (!sat.image || !sat.image.width) out.push('texture:sentinel');
    if (!cover.image || !cover.image.width) out.push('texture:cover');
    if (document.fonts.status !== 'loaded') out.push('font:document.fonts');
    if (!renderer.info.render.calls) out.push('render:first-frame');
    if (!qaRig.last) out.push('camera:first-frame');
    const alt = v.y - ground(v.x, v.z),
      rB = alt > 160 ? 3050 : 1800,
      rS = alt > 160 ? 1720 : 970;
    let nb = 0,
      ns = 0,
      nt = 0;
    for (const ch of chunks.values()) {
      const d = hypot(ch.x - v.x, ch.z - v.z);
      if (d < rB && ch.houses.length && !ch.blocks) {
        nb++;
        if (out.length < 10) out.push('lod:blocks@' + ch.x + ',' + ch.z);
      }
      if (d < rS && ch.segments.length && !ch.street) {
        ns++;
        if (out.length < 14) out.push('lod:street@' + ch.x + ',' + ch.z);
      }
    }
    if (nb) out.push('lod:blocks-missing=' + nb);
    if (ns) out.push('lod:street-missing=' + ns);
    for (const h of horizonTiles)
      if (hypot(h.x + 400 - v.x, h.z + 400 - v.z) < 1550 + min(alt, 1800) && !h.near) nt++;
    if (nt) out.push('lod:terrain-near-missing=' + nt);
    if (elapsed < 0.3) out.push('clock:settle');
    return out;
  },
};
