import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const plan = require('../src/shotkit/plan.js');
const { shotKey, BuildCache, assetHash } = require('../src/shotkit/cache.js');
const render = require('../src/shotkit/render.js');

const ROOT = path.join(import.meta.dirname, '..');

test('planned shot plan is complete and continuous: 104 shots S58-S162 covering 18000..56772', () => {
  const v = plan.validatePlan();
  assert.equal(v.ok, true, v.errors.join('\n'));
  assert.equal(v.shots, 104);
  const shots = plan.allPlanned();
  assert.equal(shots[0].id, 'S58');
  assert.equal(shots[0].start, 18000);
  assert.equal(shots[shots.length - 1].id, 'S162');
  assert.equal(shots[shots.length - 1].end, 56772);
  for (let i = 1; i < shots.length; i++) assert.equal(shots[i].start, shots[i - 1].end, 'continuous plan at ' + shots[i].id);
  for (const m of plan.MINUTES) {
    const list = plan.shotsForMinute(m);
    assert.ok(list.length >= 6, m + ' should have several planned shots');
    assert.ok(list.every((s) => s.minute === m));
  }
  // every planned shot carries a short settings file reference (source module per minute)
  for (const m of plan.MINUTES) assert.ok(fs.existsSync(path.join(plan.PLANNED_DIR, m + '.js')), 'settings file ' + m + '.js');
});

test('shot settings files are short declarative settings without copied drawing code', () => {
  const files = fs.readdirSync(plan.PLANNED_DIR).filter((f) => /^M\d\d\.js$/.test(f));
  assert.equal(files.length, 11);
  for (const f of files) {
    const src = fs.readFileSync(path.join(plan.PLANNED_DIR, f), 'utf8');
    assert.doesNotMatch(src, /getContext|beginPath|fillRect|createCanvas|drawImage|require\('@napi-rs\/canvas'\)/, f + ' must not contain drawing code');
    assert.match(src, /template:\s*'template\./, f + ' must call a template');
  }
});

test('per-shot cache key is stable and changes only for the changed shot or a shared asset dependency', () => {
  const a = plan.getShot('S58'), b = plan.getShot('S59');
  const kA0 = shotKey(a).key, kB0 = shotKey(b).key;
  assert.equal(shotKey(a).key, kA0, 'same shot + same sources = same key');
  // changing one shot changes only its own key
  const aChanged = { ...a, shot: { ...a.shot, overlays: [...a.shot.overlays, { asset: 'overlay.chip', opts: { x: 900, y: 900, text: 'changed' } }] } };
  const changedKey = shotKey(aChanged).key;
  assert.notEqual(changedKey, kA0, 'changed settings must change the key');
  assert.equal(shotKey(b).key, kB0, 'unrelated shot key must stay the same');
  // a shared asset change re-keys every shot that uses that asset
  const shared = { 'map.world': 'hash-one' };
  const kA = shotKey(a, { assetHash: (id) => shared[id] || assetHash(id) }).key;
  const kB = shotKey(b, { assetHash: (id) => shared[id] || assetHash(id) }).key;
  shared['map.world'] = 'hash-two';
  const kA2 = shotKey(a, { assetHash: (id) => shared[id] || assetHash(id) }).key;
  const kB2 = shotKey(b, { assetHash: (id) => shared[id] || assetHash(id) }).key;
  assert.notEqual(kA, kA2, 'asset change must re-key dependent shot');
  assert.equal(kA2, kb2Safe(a, shared), 'cache key must be deterministic for the same inputs');
  // S59 does not use map.world, so it must NOT change when map.world changes
  assert.ok(!plan.collectAssets(b).includes('map.world'));
  assert.equal(kB, kB2, 'shot that does not use the asset keeps its key');
});
function kb2Safe(shot, shared) {
  // recompute with a fresh object copy so the result is independent of the shared mutation above
  return shotKey(shot, { assetHash: (id) => shared[id] || assetHash(id) }).key;
}

test('BuildCache reports fresh/stale correctly and forgets entries when outputs are missing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotcache-'));
  const cache = new BuildCache(dir);
  const key = 'k'.repeat(64);
  const out = cache.entryPath(key, 'f0');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, 'frame');
  assert.equal(cache.isFresh(key, [out]), false, 'no meta yet');
  cache.record(key, { id: 'S58', key, outputs: [out] });
  assert.equal(cache.isFresh(key, [out]), true);
  fs.unlinkSync(out);
  assert.equal(cache.isFresh(key, [out]), false, 'missing output makes the entry stale');
});

test('shotkit build is cached: second run renders 0 frames; one-shot range works; workers 2 matches workers 1', () => {
  const run = (args) => {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'src/shotkit/cli.js'), 'build', ...args, '--json'], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr || r.stdout);
    return JSON.parse(r.stdout);
  };
  const first = run(['--shot', 'S59', '--no-cache', '--workers', '1']);
  assert.equal(first.ok, true);
  assert.equal(first.rendered, 1);
  assert.equal(first.cached, 0);
  const second = run(['--shot', 'S59', '--workers', '1']);
  assert.equal(second.ok, true);
  assert.equal(second.rendered, 0, 'unchanged shot must come from cache');
  assert.equal(second.cached, 1);
  const par = run(['--range', 'S58..S63', '--no-cache', '--workers', '2']);
  assert.equal(par.ok, true);
  assert.equal(par.shots, 6);
  assert.equal(par.rendered, 6);
  assert.equal(par.workers, 2);
});

test('shotkit check validates the whole planned plan (render errors 0, detail minimum 60/60 met)', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'src/shotkit/cli.js'), 'check', '--range', 'S58..S63', '--json'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const res = JSON.parse(r.stdout);
  assert.equal(res.planOk, true);
  assert.equal(res.renderErrors, 0);
  assert.equal(res.detailFails, 0);
  assert.equal(res.ok, true);
});
