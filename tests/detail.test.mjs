import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DetailTracker } = require('../src/engine/detail.js');
const { detailFromFamilies } = require('../src/shotkit/render.js');

function trackerWith(fg, bg) {
  const t = new DetailTracker('test');
  t.add('fg', 'family_a', fg);
  t.add('bg', 'family_b', bg);
  return t;
}

test('RULES v4 section 8 detail thresholds: minimum 60 per layer, target 100 per layer', () => {
  assert.equal(DetailTracker.MIN_PER_LAYER, 60);
  assert.equal(DetailTracker.TARGET_PER_LAYER, 100);
  const s = trackerWith(60, 60).summary();
  assert.equal(s.minPerLayer, 60);
  assert.equal(s.targetPerLayer, 100);
  assert.equal(s.rule, 'RULES v4 s.8');
  assert.equal(s.pass, true);
});

test('detail summary fails below 60 in either layer even when the other layer is at 100+', () => {
  assert.equal(trackerWith(59, 100).summary().pass, false);
  assert.equal(trackerWith(100, 59).summary().pass, false);
  assert.equal(trackerWith(59, 59).summary().pass, false);
  assert.equal(trackerWith(60, 59).summary().pass, false);
  assert.equal(trackerWith(60, 60).summary().pass, true);
  assert.equal(trackerWith(100, 100).summary().pass, true);
});

test('detail summary keeps per-family counts and can be over the 100 target without failing', () => {
  const t = new DetailTracker('S99');
  t.add('fg', 'cracks', 70); t.add('fg', 'chips', 45);
  t.add('bg', 'fence', 120);
  const s = t.summary();
  assert.equal(s.foreground.total, 115);
  assert.equal(s.background.total, 120);
  assert.deepEqual(s.foreground.families, { cracks: 70, chips: 45 });
  assert.equal(s.pass, true);
});

test('shotkit detailFromFamilies applies the same v4 minimum and target', () => {
  const ok = detailFromFamilies({ fg: { a: 60 }, bg: { b: 60 } });
  assert.equal(ok.pass, true);
  assert.equal(ok.minPerLayer, 60);
  assert.equal(ok.targetPerLayer, 100);
  assert.equal(detailFromFamilies({ fg: { a: 59 }, bg: { b: 80 } }).pass, false);
  assert.equal(detailFromFamilies({ fg: { a: 80 }, bg: {} }).pass, false);
  assert.equal(detailFromFamilies(null).pass, false);
});
