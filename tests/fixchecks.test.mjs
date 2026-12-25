import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const fix = require('../src/qa_fixchecks.js');
const { minPitch } = require('../src/engine/crowd.js');
const { clampFont, drawChip, beginLabelCapture, endLabelCapture } = require('../src/engine/type.js');
const { createCanvas } = require('@napi-rs/canvas');

function gray(w, h, fn) {
  const b = Buffer.alloc(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b[y * w + x] = fn(x, y, w, h);
  return b;
}

test('partial black band: clean frame passes, dark bottom band fails, full black is not a partial band', () => {
  const w = 160, h = 90;
  const clean = gray(w, h, (x, y) => 110 + (x % 40));
  const bottomBlack = gray(w, h, (x, y) => (y > h - 8 ? 2 : 110 + (x % 40)));
  const topBlack = gray(w, h, (x, y) => (y < 6 ? 0 : 120));
  const leftBlack = gray(w, h, (x, y) => (x < 8 ? 3 : 120));
  const allBlack = gray(w, h, () => 2);
  assert.equal(fix.partialBlackEdges(clean, w, h).edges.length, 0);
  assert.deepEqual(fix.partialBlackEdges(bottomBlack, w, h).edges, ['bottom']);
  assert.deepEqual(fix.partialBlackEdges(topBlack, w, h).edges, ['top']);
  assert.deepEqual(fix.partialBlackEdges(leftBlack, w, h).edges, ['left']);
  assert.equal(fix.partialBlackEdges(allBlack, w, h).edges.length, 0, 'a full black frame is a black-frame issue, not a partial band');
  const ev = fix.evaluatePartialBlackBand([
    { t: 0.5, gray: clean, w, h },
    { t: 1.0, gray: bottomBlack, w, h },
  ]);
  assert.equal(ev.pass, false);
  assert.equal(ev.hitCount, 1);
  assert.equal(ev.hits[0].edges[0], 'bottom');
  const ok = fix.evaluatePartialBlackBand([{ t: 0.5, gray: clean, w, h }]);
  assert.equal(ok.pass, true);
});

test('crowd overlap: staggered rows pass, two workers below minimum pitch on one row fail', () => {
  const s = 1.4, need = minPitch(s);
  const spread = [
    { x: 200, y: 800, s }, { x: 200 + need + 10, y: 800, s },
    { x: 260, y: 800 + 40, s }, { x: 260 + need + 30, y: 800 + 40, s },
  ];
  const ok = fix.checkCrowdOverlap(spread);
  assert.equal(ok.pass, true);
  assert.equal(ok.overlapCount, 0);
  const crowded = [{ x: 400, y: 820, s }, { x: 400 + need * 0.5, y: 822, s }];
  const bad = fix.checkCrowdOverlap(crowded);
  assert.equal(bad.pass, false);
  assert.equal(bad.overlapCount, 1);
  // different depth rows are allowed to sit close horizontally
  const rows = [{ x: 400, y: 800, s }, { x: 410, y: 850, s }];
  assert.equal(fix.checkCrowdOverlap(rows).pass, true);
});

test('crowd rows: row-tagged workers keep minPitch inside a row and row gap between rows', () => {
  const s = 1.4, need = minPitch(s);
  const good = [
    { x: 200, y: 800, s, row: 0 }, { x: 200 + need + 8, y: 800, s, row: 0 },
    { x: 240, y: 840, s, row: 1 }, { x: 240 + need + 8, y: 840, s, row: 1 },
  ];
  const ok = fix.checkCrowdRows(good);
  assert.equal(ok.pass, true);
  assert.equal(ok.overlapCount, 0);
  const tightRow = [{ x: 400, y: 800, s, row: 0 }, { x: 400 + need * 0.6, y: 800, s, row: 0 }];
  const badRow = fix.checkCrowdRows(tightRow);
  assert.equal(badRow.pass, false);
  assert.equal(badRow.overlapCount, 1);
  const tightRows = [
    { x: 400, y: 800, s, row: 0 }, { x: 400 + need + 10, y: 800, s, row: 0 },
    { x: 430, y: 806, s, row: 1 }, { x: 430 + need + 10, y: 806, s, row: 1 },
  ];
  const badRows = fix.checkCrowdRows(tightRows);
  assert.equal(badRows.pass, false);
  assert.equal(badRows.rowGaps.length, 1);
});

test('crowd blob: one dense dark cluster fails, separated dark bodies pass', () => {
  const w = 320, h = 180;
  const ground = (x, y) => (y > h * 0.55 ? 150 : 190);
  const blob = gray(w, h, (x, y) => (x > 130 && x < 190 && y > 120 && y < 158 ? 20 : ground(x, y)));
  const spread = gray(w, h, (x, y) => {
    if (y <= 122 || y >= 160) return ground(x, y);
    for (let k = 0; k < 8; k++) {
      const cx = 40 + k * 32, cy = 140;
      if (((x - cx) ** 2) / 36 + ((y - cy) ** 2) / 9 < 1) return 25;
    }
    return ground(x, y);
  });
  const bad = fix.evaluateCrowdBlob([{ t: 1, gray: blob, w, h }]);
  assert.equal(bad.pass, false);
  assert.ok(bad.worstBlobFraction > fix.DEFAULTS.blobMaxFraction);
  const ok = fix.evaluateCrowdBlob([{ t: 1, gray: spread, w, h }]);
  assert.equal(ok.pass, true);
  assert.ok(ok.worstBlobFraction < fix.DEFAULTS.blobMaxFraction);
});

test('label size: 56 px design passes 360-wide and 1080p; 30 px design fails both', () => {
  const good = fix.checkLabelSizes([{ text: 'a single swarm', designPx: 56 }, { text: 'workers acting as one', designPx: 64 }]);
  assert.equal(good.pass, true);
  assert.equal(good.minDesignPx, 56);
  assert.ok(good.minAt360EmPx >= 10);
  const bad = fix.checkLabelSizes([{ text: 'a single swarm', designPx: 30 }]);
  assert.equal(bad.pass, false);
  assert.equal(bad.violationCount, 1);
  assert.ok(bad.violations[0].at360EmPx < 10);
  // shared typography helper clamps small fonts and chip text up to 56 px
  assert.match(clampFont('600 28px "Inter"'), /56px/);
  const canvas = createCanvas(1920, 1080);
  const ctx = canvas.getContext('2d');
  beginLabelCapture();
  drawChip(ctx, 960, 540, 'tiny chip', '#E8B45C', 1, 18);
  const labels = endLabelCapture();
  assert.ok(labels.length > 0);
  assert.ok(labels.every((l) => l.designPx >= 56));
  assert.ok(labels.every((l) => l.at360EmPx >= 10));
  assert.equal(fix.checkLabelSizes(labels).pass, true);
});

test('empty sky: flat gradient sky fails, sky with clouds/trees passes', () => {
  const w = 480, h = 270;
  const flat = gray(w, h, (x, y) => Math.round(180 + (y / h) * 30));
  const rich = gray(w, h, (x, y) => {
    const v = Math.round(180 + (y / h) * 30);
    const cx = 330, cy = 28, r = 22 + 10 * Math.sin(x * 0.05);
    if (((x - cx) ** 2) / 1600 + ((y - cy) ** 2) / 400 < 1) return 245;
    if (x > 230 && x < 470 && y > 30 && y < 46) return 70 + ((x * 7 + y * 3) % 35);
    return v;
  });
  assert.equal(fix.evaluateEmptySky([{ t: 1, gray: flat, w, h }]).pass, false);
  assert.equal(fix.evaluateEmptySky([{ t: 1, gray: rich, w, h }]).pass, true);
});

test('drawText: non-object 5th argument throws (old positional signature is rejected)', () => {
  const { drawText } = require('../src/engine/draw.js');
  const ctx = createCanvas(64, 64).getContext('2d');
  assert.throws(() => drawText(ctx, 'label', 10, 20, '700 34px "Inter"'), /options object as the 5th argument/);
  assert.throws(() => drawText(ctx, 'label', 10, 20, '#EAF6F4'), /options object as the 5th argument/);
  assert.throws(() => drawText(ctx, 'label', 10, 20, null), /options object as the 5th argument/);
  assert.throws(() => drawText(ctx, 'label', 10, 20, ['x']), /options object as the 5th argument/);
  assert.doesNotThrow(() => drawText(ctx, 'label', 10, 20, { font: '700 20px "Inter"', fill: '#000' }));
});

test('drawText: every call in src/ passes an options object as the 5th argument', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const files = [];
  (function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p); else if (ent.name.endsWith('.js')) files.push(p);
    }
  })(path.join(process.cwd(), 'src'));
  const bad = [];
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    let i = 0;
    while ((i = s.indexOf('drawText(', i)) >= 0) {
      if (/function\s+$/.test(s.slice(Math.max(0, i - 12), i))) { i += 9; continue; }
      let j = i + 9, depth = 1, cur = '', q = null; const args = [];
      for (; j < s.length && depth > 0; j++) {
        const c = s[j];
        if (q) { cur += c; if (c === '\\') { cur += s[++j]; continue; } if (c === q) q = null; continue; }
        if (c === "'" || c === '"' || c === '`') { q = c; cur += c; continue; }
        if (c === '(' || c === '[' || c === '{') { depth++; cur += c; continue; }
        if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) { args.push(cur.trim()); break; } cur += c; continue; }
        if (c === ',' && depth === 1) { args.push(cur.trim()); cur = ''; continue; }
        cur += c;
      }
      if (args.length >= 5) {
        const a5 = args[4];
        if (!(a5.startsWith('{') || a5.startsWith('...') || a5 === 'undefined' || a5 === 'opt')) {
          bad.push(`${path.relative(process.cwd(), f)}: ${a5.slice(0, 40)}`);
        }
      }
      i = j;
    }
  }
  assert.deepEqual(bad, []);
});
