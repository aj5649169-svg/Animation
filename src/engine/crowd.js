'use strict';
// Crowd spacing helper (FIXES items 2, 3, 9): walking workers must not pile into a blob.
// The ant rig draws a worker about 58*s design units long (with legs and antennae ~72*s).
// Horizontal pitch inside one depth row must be at least PITCH_PER_SCALE * s, and rows must be
// at least ROW_MIN_GAP design units apart to keep four depth planes readable.
const PITCH_PER_SCALE = 78;
const ROW_MIN_GAP = 24;

function minPitch(scale) { return PITCH_PER_SCALE * scale; }

function rowPitch(scale, count, span) {
  const need = Math.max(minPitch(scale) * count, count * minPitch(scale));
  return Math.max(minPitch(scale), span ? span / Math.max(1, count) : need / Math.max(1, count));
}

// Validate a list of crowd workers [{x, y, s}] (x in design px at the sampled time).
// Returns overlaps: pairs on the same depth row (|dy| < ROW_MIN_GAP) whose horizontal distance is
// below minPitch(min scale). A small contact tolerance (0.06) is allowed for deliberate fights.
function overlaps(items, tolerance = 0.06) {
  const out = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (Math.abs(a.y - b.y) >= ROW_MIN_GAP) continue;
      const need = minPitch(Math.min(a.s, b.s));
      const dx = Math.abs(a.x - b.x);
      if (dx < need * (1 - tolerance)) out.push({ i, j, dx: +dx.toFixed(1), need: +need.toFixed(1) });
    }
  }
  return out;
}

// Split a crowd count across nRows depth rows, returning row descriptors with safe pitch.
function depthRows(rows) {
  return rows.map((r) => ({ ...r, pitch: r.pitch || minPitch(r.s) }));
}

function layoutRows(config) {
  // config: [{ y, s, count, offset, pitch }]; returns workers with x spaced by safe pitch.
  const out = [];
  for (const row of config) {
    const pitch = row.pitch || minPitch(row.s);
    for (let i = 0; i < row.count; i++) {
      out.push({ x: (row.offset || 0) + i * pitch, y: row.y, s: row.s, row: row.name || '' });
    }
  }
  return out;
}

module.exports = { PITCH_PER_SCALE, ROW_MIN_GAP, minPitch, rowPitch, overlaps, depthRows, layoutRows };
