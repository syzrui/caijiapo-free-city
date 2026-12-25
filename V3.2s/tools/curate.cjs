// B01: repeatable correction layer. Keeps raw sources (curated/sources.json), standard objects
// (resolved from world/ or synthetic baseFields), manual corrections (patches.json) and output
// (out/) in separate places. Never edits world/ or src/.
//   node tools/curate.cjs --dataset curated --out curated/out [--incoming file] [--reapply]
// Outputs: objects.json, migrations.json, conflicts.json, patches.log.json, semantic.json, summary.json
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const canon = (v) => {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]));
  return v;
};
const stable = (v) => JSON.stringify(canon(v));
const deepEq = (a, b) => stable(a === undefined ? null : a) === stable(b === undefined ? null : b);
const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const fileSha = (f) => sha(fs.readFileSync(f, 'utf8'));

function loadSources(file) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const m = new Map();
  for (const s of raw.sources) m.set(s.sourceId, s);
  return m;
}

function parseFieldPlaces() {
  const survey = fs.readFileSync(path.join(root, 'src/survey.js'), 'utf8');
  const map = new Map();
  for (const m of survey.matchAll(/\['([^']+)',\s*(-?[\d.]+),\s*(-?[\d.]+),\s*'([^']+)'\]/g))
    map.set(m[1], { x: +m[2], z: +m[3], grade: m[4] });
  return map;
}

// Standard objects come from the current game data (or from baseFields in synthetic fixtures).
function baseFieldsOf(entry, cache) {
  if (entry.baseFields) return clone(entry.baseFields);
  const ref = entry.locationRef;
  if (!ref) throw new Error('object ' + entry.id + ' needs baseFields or locationRef');
  const town = cache.town || (cache.town = JSON.parse(fs.readFileSync(path.join(root, 'world/town.json'), 'utf8')));
  if (ref.type === 'fieldPlace') {
    const fp = cache.fieldPlaces || (cache.fieldPlaces = parseFieldPlaces());
    const p = fp.get(ref.name);
    if (!p) throw new Error('fieldPlace not found: ' + ref.name);
    return { x: p.x, z: p.z, grade: p.grade, presentInTownJson: town.places.some((q) => q[0] === ref.name), identity: null, coordStatus: null, note: null };
  }
  if (ref.type === 'road') {
    const r = town.roads.find((q) => q[6] === ref.id);
    if (!r) throw new Error('road not found: ' + ref.id);
    let [kind, name, one, bridge, width] = r;
    if (ref.id === 1079584990) { name = '西宝中线'; width = 10.4; } // runtime overrides in src/survey.js:47-48
    return { kind, name, one: !!one, bridge: !!bridge, width, townName: r[1], points: r[5].length };
  }
  if (ref.type === 'building') {
    const b = town.buildings[ref.index];
    if (!b) throw new Error('building not found: ' + ref.index);
    return { x: b[0], z: b[1], w: b[2], l: b[3], angle: b[4], h: b[5], type: b[6], presentInTownJson: true, identity: null, note: null };
  }
  throw new Error('unknown ref type ' + ref.type);
}

function makeBaseObjects(datasetDir, sourceMap) {
  const ids = JSON.parse(fs.readFileSync(path.join(datasetDir, 'ids.json'), 'utf8'));
  const cache = {};
  const objects = ids.objects.map((e) => {
    const fields = baseFieldsOf(e, cache);
    const srcs = (e.sourceIds || []).map((id) => {
      if (!sourceMap.has(id)) throw new Error('unknown sourceId ' + id + ' on ' + e.id);
      return [id, sourceMap.get(id).version];
    });
    const baseVersion = sha(stable({ fields, sources: srcs }));
    return {
      id: e.id,
      kind: e.kind,
      name: e.name,
      externalId: e.externalId ?? null,
      manual: !!e.manual,
      status: 'active',
      ref: e.locationRef || (e.baseFields ? 'synthetic' : null),
      sourceIds: [...(e.sourceIds || [])],
      baseVersion,
      version: baseVersion,
      fields,
      appliedPatches: [],
      changes: [],
    };
  });
  return { sourceMap, objects };
}

const versionOf = (o) => sha(o.baseVersion + '|' + o.appliedPatches.join(',') + '|' + stable(o.fields));

function applyPatches(objects, sourceMap, patches, log, conflicts) {
  for (const p of patches) {
    const base = { patchId: p.patchId, targetId: p.targetId, field: p.field };
    const obj = objects.find((o) => o.id === p.targetId);
    if (!obj) {
      conflicts.push({ ...base, reason: 'target-missing', expected: p.expect ?? null, actual: null, kept: true });
      log.push({ ...base, status: 'conflict' });
      continue;
    }
    const cur = obj.fields[p.field] === undefined ? null : obj.fields[p.field];
    if (obj.appliedPatches.includes(p.patchId)) {
      if (deepEq(cur, p.value)) {
        log.push({ ...base, status: 'already-applied' });
      } else {
        conflicts.push({ ...base, reason: 'applied-value-changed', expected: p.value, actual: cur, kept: true });
        log.push({ ...base, status: 'conflict' });
      }
      continue;
    }
    let bad = null;
    if (obj.status !== 'active') bad = { reason: 'target-not-active', expected: p.expect ?? null, actual: cur };
    if (!bad && p.expectSourceVersions) {
      for (const [sid, ver] of Object.entries(p.expectSourceVersions)) {
        const s = sourceMap.get(sid);
        if (!s || s.version !== ver) bad = { reason: 'source-version-changed', sourceId: sid, expectedSourceVersion: ver, actualSourceVersion: s ? s.version : null, expected: p.expect ?? null, actual: cur };
      }
    }
    if (!bad && !deepEq(cur, p.expect === undefined ? null : p.expect)) bad = { reason: 'value-mismatch', expected: p.expect ?? null, actual: cur };
    if (bad) {
      conflicts.push({ ...base, ...bad, kept: true });
      log.push({ ...base, status: 'conflict' });
      continue;
    }
    if (p.value === undefined) {
      conflicts.push({ ...base, reason: 'invalid-patch-no-value', expected: p.expect ?? null, actual: cur, kept: true });
      log.push({ ...base, status: 'conflict' });
      continue;
    }
    obj.fields[p.field] = clone(p.value);
    obj.appliedPatches.push(p.patchId);
    obj.changes.push({ patchId: p.patchId, field: p.field, from: cur, to: clone(p.value), sourceIds: p.sourceIds || [] });
    obj.version = versionOf(obj);
    log.push({ ...base, status: 'applied', sourceIds: p.sourceIds || [] });
  }
}

function geomOf(o) {
  const f = o.fields || {};
  if (typeof f.x === 'number' && typeof f.z === 'number' && typeof f.w === 'number' && typeof f.l === 'number')
    return { x: f.x, z: f.z, w: f.w, l: f.l, angle: f.angle || 0 };
  return null;
}
// axis-aligned rectangle overlap fraction (enough for synthetic fixtures; real footprints with rotation use bbox)
function overlapFrac(a, b) {
  const ga = geomOf(a), gb = geomOf(b);
  if (!ga || !gb) return 0;
  const ax0 = ga.x - ga.w / 2, ax1 = ga.x + ga.w / 2, az0 = ga.z - ga.l / 2, az1 = ga.z + ga.l / 2;
  const bx0 = gb.x - gb.w / 2, bx1 = gb.x + gb.w / 2, bz0 = gb.z - gb.l / 2, bz1 = gb.z + gb.l / 2;
  const ix = Math.max(0, Math.min(ax1, bx1) - Math.max(ax0, bx0));
  const iz = Math.max(0, Math.min(az1, bz1) - Math.max(az0, bz0));
  const inter = ix * iz;
  return inter / Math.min(ga.w * ga.l, gb.w * gb.l);
}
const containsPoint = (o, x, z) => {
  const g = geomOf(o);
  if (!g) return false;
  return Math.abs(x - g.x) <= g.w / 2 + 0.01 && Math.abs(z - g.z) <= g.l / 2 + 0.01;
};

// Merge a new source version: externalId match -> geometry overlap -> unique name match.
function ingestIncoming(objects, sourceMap, incoming, log, conflicts, migrations) {
  const src = sourceMap.get(incoming.sourceId);
  if (src) src.version = incoming.version;
  const accepted = [];
  const seenExt = new Set();
  for (const rec of incoming.records) {
    if (rec.externalId && seenExt.has(rec.externalId)) {
      log.push({ action: 'incoming-duplicate', recordId: rec.id || null, externalId: rec.externalId, reason: 'same externalId already ingested' });
      continue;
    }
    const dupGeom = accepted.find((a) => a.kind === rec.kind && overlapFrac({ fields: a.fields }, { fields: rec.fields }) > 0.98);
    if (dupGeom) {
      log.push({ action: 'incoming-duplicate', recordId: rec.id || null, reason: 'same geometry as ' + dupGeom.id, duplicateOf: dupGeom.id });
      continue;
    }
    if (rec.externalId) seenExt.add(rec.externalId);
    accepted.push(rec);
  }
  const active = () => objects.filter((o) => !o.manual && o.status === 'active');
  const matches = new Map(); // oldId -> [rec]
  const recMatch = new Map(); // rec.id -> [old]
  for (const rec of accepted) {
    let cand = [];
    if (rec.externalId) cand = active().filter((o) => o.externalId === rec.externalId);
    if (!cand.length) cand = active().filter((o) => o.kind === rec.kind && overlapFrac(o, { fields: rec.fields }) >= 0.35);
    if (!cand.length) {
      const sameName = active().filter((o) => o.kind === rec.kind && o.name === rec.name);
      if (sameName.length === 1) cand = sameName;
    }
    recMatch.set(rec.id, cand.map((o) => o.id));
    for (const o of cand) {
      if (!matches.has(o.id)) matches.set(o.id, []);
      matches.get(o.id).push(rec);
    }
  }
  // guard: a record matching >1 existing object is ambiguous
  for (const rec of accepted) {
    if ((recMatch.get(rec.id) || []).length > 1) {
      conflicts.push({ action: 'incoming', recordId: rec.id, reason: 'incoming-ambiguous-match', matches: recMatch.get(rec.id), kept: true });
    }
  }
  const created = new Map();
  const addObject = (rec) => {
    const fields = clone(rec.fields);
    const o = {
      id: rec.id,
      kind: rec.kind,
      name: rec.name,
      externalId: rec.externalId ?? null,
      manual: false,
      status: 'active',
      ref: 'incoming:' + incoming.sourceId + '@' + incoming.version,
      sourceIds: [incoming.sourceId],
      baseVersion: sha(stable({ fields, sources: [[incoming.sourceId, incoming.version]] })),
      version: '',
      fields,
      appliedPatches: [],
      changes: [],
    };
    o.version = versionOf(o);
    objects.push(o);
    created.set(rec.id, o);
    return o;
  };
  // split: old matched by >=2 records
  for (const [oldId, recs] of matches) {
    if (recs.length < 2) continue;
    const old = objects.find((o) => o.id === oldId);
    const newIds = [];
    for (const rec of recs) {
      if (created.has(rec.id)) continue;
      const o = addObject(rec);
      newIds.push(o.id);
    }
    old.status = 'split';
    old.supersededBy = newIds;
    old.changes.push({ patchId: 'split:' + oldId, field: 'supersededBy', from: null, to: newIds, sourceIds: [incoming.sourceId] });
    migrations.push({ from: oldId, to: newIds, reason: 'source-split', sourceId: incoming.sourceId, version: incoming.version });
    // keep manual children (entrances) attached to the part that contains them
    for (const m of objects.filter((o) => o.manual)) {
      if (m.fields.targetId !== oldId) continue;
      const parts = newIds.map((id) => objects.find((o) => o.id === id));
      const hit = parts.find((p) => containsPoint(p, m.fields.x, m.fields.z)) || parts[0];
      m.fields.targetId = hit.id;
      m.changes.push({ patchId: 'migration:' + incoming.sourceId, field: 'targetId', from: oldId, to: hit.id, sourceIds: [] });
      m.version = versionOf(m);
    }
  }
  // 1:1 updates or new objects
  for (const rec of accepted) {
    if (created.has(rec.id)) continue;
    const olds = recMatch.get(rec.id) || [];
    if (olds.length > 1) continue; // ambiguous, already reported
    if (olds.length === 0) {
      addObject(rec);
      continue;
    }
    const old = objects.find((o) => o.id === olds[0]);
    if (old.status !== 'active') {
      // old was split by this same incoming batch; create as new part under rec.id
      addObject(rec);
      continue;
    }
    if (!old.sourceIds.includes(incoming.sourceId)) old.sourceIds.push(incoming.sourceId);
    for (const [k, v] of Object.entries(rec.fields)) {
      if (k === 'targetId') continue;
      if (!deepEq(old.fields[k], v)) {
        old.changes.push({ patchId: 'incoming:' + incoming.version, field: k, from: old.fields[k] ?? null, to: clone(v), sourceIds: [incoming.sourceId] });
        old.fields[k] = clone(v);
      }
    }
    // refresh baseVersion to reflect the new source version, keeping applied patches and version monotonic
    const srcs = old.sourceIds.map((id) => [id, sourceMap.get(id)?.version ?? null]);
    old.baseVersion = sha(stable({ fields: old.fields, sources: srcs }));
    old.version = versionOf(old);
    log.push({ action: 'incoming-update', targetId: old.id, sourceId: incoming.sourceId, version: incoming.version });
  }
}

function build({ datasetDir, outDir, incomingPath = null, reapply = false }) {
  const sourcesFile = path.join(datasetDir, 'sources.json');
  const sourceMap = loadSources(sourcesFile);
  const { objects } = makeBaseObjects(datasetDir, sourceMap);
  const patches = JSON.parse(fs.readFileSync(path.join(datasetDir, 'patches.json'), 'utf8')).patches;
  const patchLog = [];
  const conflicts = [];
  const migrations = [];
  if (incomingPath) {
    const incoming = JSON.parse(fs.readFileSync(incomingPath, 'utf8'));
    ingestIncoming(objects, sourceMap, incoming, patchLog, conflicts, migrations);
  }
  applyPatches(objects, sourceMap, patches, patchLog, conflicts);
  if (reapply) applyPatches(objects, sourceMap, patches, patchLog, conflicts);

  objects.sort((a, b) => a.id.localeCompare(b.id));
  migrations.sort((a, b) => a.from.localeCompare(b.from));
  const semantic = { dataset: path.basename(datasetDir), objects, migrations, conflicts, patches: patchLog };
  const semanticHash = sha(stable(semantic));
  fs.mkdirSync(outDir, { recursive: true });
  const w = (name, data) => fs.writeFileSync(path.join(outDir, name), JSON.stringify(data, null, 2) + '\n');
  w('objects.json', objects);
  w('migrations.json', migrations);
  w('conflicts.json', conflicts);
  w('patches.log.json', patchLog);
  fs.writeFileSync(path.join(outDir, 'semantic.json'), stable(semantic));
  const inputs = {
    sources: fileSha(sourcesFile),
    ids: fileSha(path.join(datasetDir, 'ids.json')),
    patches: fileSha(path.join(datasetDir, 'patches.json')),
    incoming: incomingPath ? fileSha(incomingPath) : null,
  };
  const summary = {
    dataset: path.basename(datasetDir),
    inputs,
    sourceVersions: Object.fromEntries([...sourceMap.values()].map((s) => [s.sourceId, s.version])),
    counts: {
      objects: objects.length,
      active: objects.filter((o) => o.status === 'active').length,
      split: objects.filter((o) => o.status === 'split').length,
      manual: objects.filter((o) => o.manual).length,
      patches: patches.length,
      applied: patchLog.filter((l) => l.status === 'applied').length,
      alreadyApplied: patchLog.filter((l) => l.status === 'already-applied').length,
      conflicts: conflicts.length,
      migrations: migrations.length,
    },
    semanticHash,
  };
  w('summary.json', summary);
  return { summary, semantic };
}

module.exports = { build, applyPatches, makeBaseObjects, loadSources, stable, sha, deepEq };

if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name, def = null) => {
    const i = args.indexOf('--' + name);
    return i >= 0 ? args[i + 1] : def;
  };
  const datasetDir = path.resolve(root, opt('dataset', 'curated'));
  const outDir = path.resolve(root, opt('out', path.join(opt('dataset', 'curated'), 'out')));
  const inc = opt('incoming', null);
  const incomingPath = inc ? path.resolve(root, inc) : null;
  const res = build({ datasetDir, outDir, incomingPath, reapply: args.includes('--reapply') });
  console.log(JSON.stringify(res.summary, null, 1));
  console.log('conflicts:', res.semantic.conflicts.map((c) => c.patchId + ':' + c.reason).join(', ') || 'none');
}
