#!/usr/bin/env node
'use strict';
// Regression checks for FIXES-M01-M04:
//   1. partial-black-band check on camera moves (FIXES item 1)
//   2. crowd blob / overlap check (FIXES items 2, 3, 9)
//   3. label-size check at 360 px wide and at 1080p (FIXES item 10)
//   4. empty-sky check on the listed side-view times (FIXES item 11)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { overlaps: crowdOverlaps, minPitch, ROW_MIN_GAP } = require('./engine/crowd');
const { MIN_LABEL_PX, CHECK_360_MIN_EM_PX, CHECK_1080_MIN_PX, beginLabelCapture, endLabelCapture, checkLabelLayout } = require('./engine/type');

// Shot ids per check, keyed by minute. Ranges are resolved from the minute's shot table.
const CAMERA_MOVE_SHOTS = {
  M01: ['S02'],
  M02: ['S20', 'S21', 'S22'],
  M03: ['S23', 'S24', 'S25', 'S33', 'S34'],
  M04: ['S35', 'S36', 'S41', 'S42', 'S43', 'S46'],
  M05: ['S47'],
};
const CROWD_SHOTS = {
  M01: ['S06', 'S07'],
  M02: ['S20', 'S21', 'S22'],
  M03: ['S23', 'S24', 'S25'],
  M04: ['S46'],
};
// Times listed in FIXES item 11 (absolute seconds).
const EMPTY_SKY_RANGES = {
  M02: [{ start: 118.0, end: 120.0 }],
  M03: [{ start: 120.0, end: 132.0 }],
  M04: [{ start: 208.0, end: 230.0 }],
};

const DEFAULTS = {
  blackBandMean: 16,       // an edge band darker than this (0..255) is black
  minContentCentre: 50,    // only count as partial band if the frame centre has real picture
  blobMaxFraction: 0.016,  // largest dark connected blob as a fraction of the ground band
  darkLuma: 58,
  skyMinEdgeFraction: 0.012,
  skyMinStd: 18,
  sampleWidth: 320,
  sampleHeight: 180,
};

function meanRect(gray, w, h, x0, y0, x1, y1) {
  let sum = 0, n = 0;
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) { sum += gray[y * w + x]; n++; }
  }
  return n ? sum / n : 0;
}

// 1. Partial black band: edge strips much darker than the picture centre.
function edgeBands(gray, w, h) {
  const bw = Math.max(2, Math.round(w * 0.05)), bh = Math.max(2, Math.round(h * 0.07));
  return {
    top: +meanRect(gray, w, h, 0, 0, w, bh).toFixed(2),
    bottom: +meanRect(gray, w, h, 0, h - bh, w, h).toFixed(2),
    left: +meanRect(gray, w, h, 0, 0, bw, h).toFixed(2),
    right: +meanRect(gray, w, h, w - bw, 0, w, h).toFixed(2),
    centre: +meanRect(gray, w, h, Math.round(w * 0.25), Math.round(h * 0.25), Math.round(w * 0.75), Math.round(h * 0.75)).toFixed(2),
  };
}

function partialBlackEdges(gray, w, h, opt = {}) {
  const minBand = opt.blackBandMean || DEFAULTS.blackBandMean;
  const minCentre = opt.minContentCentre || DEFAULTS.minContentCentre;
  const b = edgeBands(gray, w, h);
  const edges = [];
  if (b.centre >= minCentre) {
    for (const k of ['top', 'bottom', 'left', 'right']) if (b[k] < minBand) edges.push(k);
  }
  return { bands: b, edges };
}

// Evaluate sampled frames [{t, gray, w, h}] for the presence of a partial black band.
function evaluatePartialBlackBand(samples, opt = {}) {
  const hits = [];
  for (const s of samples) {
    const r = partialBlackEdges(s.gray, s.w, s.h, opt);
    if (r.edges.length) hits.push({ t: +s.t.toFixed(2), edges: r.edges, bands: r.bands });
  }
  return {
    pass: samples.length > 0 && hits.length === 0,
    framesChecked: samples.length,
    hits: hits.slice(0, 8),
    hitCount: hits.length,
  };
}

// 2a. Geometric crowd overlap: workers on the same depth row must keep the minimum pitch.
function checkCrowdOverlap(points, tolerance = 0.06) {
  const overlaps = crowdOverlaps(points, tolerance);
  return { pass: overlaps.length === 0 && points.length > 0, count: points.length, overlaps: overlaps.slice(0, 10), overlapCount: overlaps.length };
}

// 2a-bis. Row-grouped scene layout check used by the QA pass: workers explicitly tagged with a
// depth row must keep minPitch inside the row, and adjacent depth rows must stay ROW_MIN_GAP apart.
function checkCrowdRows(points, tolerance = 0.06) {
  const groups = new Map();
  for (const p of points) {
    const row = p.row === undefined ? 0 : p.row;
    if (!groups.has(row)) groups.set(row, []);
    groups.get(row).push(p);
  }
  const overlaps = [];
  for (const [row, arr] of groups) {
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const need = minPitch(Math.min(arr[i].s, arr[j].s));
        const dx = Math.abs(arr[i].x - arr[j].x);
        if (dx < need * (1 - tolerance)) overlaps.push({ row, i, j, dx: +dx.toFixed(1), need: +need.toFixed(1) });
      }
    }
  }
  const rowList = Array.from(groups.keys()).filter((r) => typeof r === 'number').sort((a, b) => a - b);
  const rowGaps = [];
  for (let i = 0; i < rowList.length; i++) {
    for (let j = i + 1; j < rowList.length; j++) {
      const ya = groups.get(rowList[i]).reduce((s, p) => s + p.y, 0) / groups.get(rowList[i]).length;
      const yb = groups.get(rowList[j]).reduce((s, p) => s + p.y, 0) / groups.get(rowList[j]).length;
      // only rows that share horizontal space need the depth gap
      const share = groups.get(rowList[i]).some((a) => groups.get(rowList[j]).some((b) => Math.abs(a.x - b.x) < minPitch(Math.min(a.s, b.s))));
      if (share && Math.abs(yb - ya) < ROW_MIN_GAP - 0.01) rowGaps.push({ rows: [rowList[i], rowList[j]], gap: +Math.abs(yb - ya).toFixed(1) });
    }
  }
  return {
    pass: points.length > 0 && overlaps.length === 0 && rowGaps.length === 0,
    count: points.length, rows: groups.size, overlapCount: overlaps.length, overlaps: overlaps.slice(0, 8), rowGaps,
  };
}

// 2b. Frame blob check: largest connected dark component inside the ground band.
function largestDarkBlob(gray, w, h, opt = {}) {
  const dark = opt.darkLuma !== undefined ? opt.darkLuma : DEFAULTS.darkLuma;
  const y0 = Math.round(h * 0.52), y1 = Math.round(h * 0.97);
  const x0 = Math.round(w * 0.03), x1 = Math.round(w * 0.97);
  const bw = x1 - x0, bh = y1 - y0;
  const mask = new Uint8Array(w * h);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (gray[y * w + x] < dark) mask[y * w + x] = 1;
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let largest = 0, darkCount = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = y * w + x;
      if (!mask[idx] || seen[idx]) continue;
      let sp = 0; stack[sp++] = idx; seen[idx] = 1; let area = 0;
      while (sp) {
        const p = stack[--sp]; area++; darkCount++;
        const px = p % w, py = (p / w) | 0;
        const nb = [p - 1, p + 1, p - w, p + w];
        const nx = [px - 1, px + 1, px, px];
        const ny = [py, py, py - 1, py + 1];
        for (let k = 0; k < 4; k++) {
          if (nx[k] < x0 || nx[k] >= x1 || ny[k] < y0 || ny[k] >= y1) continue;
          const q = nb[k];
          if (mask[q] && !seen[q]) { seen[q] = 1; stack[sp++] = q; }
        }
      }
      if (area > largest) largest = area;
    }
  }
  return { largest, largestFraction: +(largest / Math.max(1, bw * bh)).toFixed(4), darkFraction: +(darkCount / Math.max(1, bw * bh)).toFixed(4), band: [x0, y0, x1, y1] };
}

function evaluateCrowdBlob(samples, opt = {}) {
  const max = opt.blobMaxFraction !== undefined ? opt.blobMaxFraction : DEFAULTS.blobMaxFraction;
  const hits = [];
  let worst = 0;
  for (const s of samples) {
    const m = largestDarkBlob(s.gray, s.w, s.h, opt);
    worst = Math.max(worst, m.largestFraction);
    if (m.largestFraction > max) hits.push({ t: +s.t.toFixed(2), largestFraction: m.largestFraction, largest: m.largest });
  }
  return {
    pass: samples.length > 0 && hits.length === 0,
    framesChecked: samples.length,
    worstBlobFraction: +worst.toFixed(4),
    maxAllowed: max,
    hits: hits.slice(0, 8),
    hitCount: hits.length,
  };
}

// 3. Label sizes: design px >= 56, so >= 10 px em at 360 px wide and >= 56 px at 1080p.
function checkLabelSizes(labels, opt = {}) {
  const minDesign = opt.minDesignPx || MIN_LABEL_PX;
  const min360 = opt.min360EmPx || CHECK_360_MIN_EM_PX;
  const min1080 = opt.min1080Px || CHECK_1080_MIN_PX;
  const violations = [];
  let minDesignSeen = Infinity, min360Seen = Infinity, min1080Seen = Infinity;
  for (const l of labels) {
    const at360 = +(l.designPx * 360 / 1920).toFixed(2);
    minDesignSeen = Math.min(minDesignSeen, l.designPx);
    min360Seen = Math.min(min360Seen, at360);
    min1080Seen = Math.min(min1080Seen, l.designPx);
    if (l.designPx < minDesign || at360 < min360 || l.designPx < min1080) {
      violations.push({ text: String(l.text).slice(0, 60), designPx: l.designPx, at360EmPx: at360, at1080Px: l.designPx });
    }
  }
  return {
    pass: labels.length > 0 && violations.length === 0,
    checked: labels.length,
    minDesignPx: minDesignSeen === Infinity ? null : minDesignSeen,
    minAt360EmPx: min360Seen === Infinity ? null : min360Seen,
    minAt1080Px: min1080Seen === Infinity ? null : min1080Seen,
    violations: violations.slice(0, 12),
    violationCount: violations.length,
  };
}

// 4. Empty-sky check: the upper-right sky band must hold real detail (clouds, trees, fence).
function skyBandMetrics(gray, w, h) {
  const x0 = Math.round(w * 0.46), x1 = Math.round(w * 0.98), y0 = Math.round(h * 0.01), y1 = Math.round(h * 0.17);
  let n = 0, sum = 0, sum2 = 0, edges = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const v = gray[y * w + x];
      n++; sum += v; sum2 += v * v;
      if (x + 1 < x1) {
        const gx = Math.abs(v - gray[y * w + x + 1]);
        const gy = y + 1 < y1 ? Math.abs(v - gray[(y + 1) * w + x]) : 0;
        if (gx + gy >= 14) edges++;
      }
    }
  }
  const mean = sum / Math.max(1, n);
  const std = Math.sqrt(Math.max(0, sum2 / Math.max(1, n) - mean * mean));
  return { mean: +mean.toFixed(2), std: +std.toFixed(2), edgeFraction: +(edges / Math.max(1, n)).toFixed(4) };
}

function evaluateEmptySky(samples, opt = {}) {
  const minEdge = opt.skyMinEdgeFraction !== undefined ? opt.skyMinEdgeFraction : DEFAULTS.skyMinEdgeFraction;
  const minStd = opt.skyMinStd !== undefined ? opt.skyMinStd : DEFAULTS.skyMinStd;
  const per = samples.map((s) => Object.assign({ t: +s.t.toFixed(2) }, skyBandMetrics(s.gray, s.w, s.h)));
  const flagged = per.filter((p) => p.edgeFraction < minEdge && p.std < minStd);
  return {
    pass: samples.length > 0 && flagged.length === 0,
    framesChecked: samples.length,
    minStdAllowed: minStd,
    minEdgeAllowed: minEdge,
    worst: per.slice().sort((a, b) => a.edgeFraction - b.edgeFraction)[0] || null,
    flagged: flagged.slice(0, 8),
    flaggedCount: flagged.length,
  };
}

// ---- frame sampling (ffmpeg) ----

function sampleGrayRange(file, startSec, endSec, opt = {}) {
  const w = opt.width || DEFAULTS.sampleWidth, h = opt.height || DEFAULTS.sampleHeight;
  const fps = opt.fps || 2;
  const dur = Math.max(0.1, endSec - startSec);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(Math.max(0, startSec)), '-t', String(dur), '-i', file,
    '-vf', `fps=${fps},scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', 'pipe:1'], { maxBuffer: 512 * 1024 * 1024, encoding: 'buffer' });
  if (r.status !== 0) throw new Error('ffmpeg sample failed: ' + String(r.stderr || '').slice(-400));
  const buf = r.stdout, fsize = w * h, n = Math.floor(buf.length / fsize);
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({ t: startSec + i / fps, gray: buf.subarray(i * fsize, (i + 1) * fsize), w, h });
  }
  return out;
}

function shotRange(shots, id) {
  const s = shots.find((x) => x.id === id);
  return s ? { id, start: s.start / 60, end: s.end / 60 } : null;
}

// Render-time audit: draw sampled frames of every shot, record every label and sample each
// scene's crowd layout (scene.crowdAt) for the crowd overlap check.
function sampleMinuteAudit(minute) {
  const { Renderer, FPS, shotsForMinute } = require('./shots/m01');
  const { createCanvas } = require('@napi-rs/canvas');
  const r = new Renderer(minute);
  const canvas = createCanvas(1920, 1080);
  const ctx = canvas.getContext('2d');
  const seen = new Map();
  const crowds = [];
  const framesAudit = [];
  let framesDrawn = 0;
  for (const shot of shotsForMinute(minute)) {
    const span = shot.end - shot.start;
    const frames = [Math.round(shot.start + span * 0.3), Math.round(shot.start + span * 0.62), Math.round(shot.start + span * 0.88)];
    if (minute === 'M05' && shot.id === 'S47') frames.push(Math.round(240.3 * 60), Math.round(240.9 * 60), Math.round(241.4 * 60));
    const scene = r.ensure(shot);
    if (scene.crowdAt) {
      for (const f of frames) {
        let pts = [];
        try { pts = scene.crowdAt(f / FPS) || []; } catch (e) { pts = []; }
        if (pts.length) crowds.push({ shot: shot.id, t: +(f / FPS).toFixed(2), points: pts });
      }
    }
    for (const f of frames) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 1920, 1080);
      // text metrics measured at design scale (labels are design-space sizes)
      beginLabelCapture();
      try { scene.draw(ctx, f / FPS, f); } catch (e) { /* draw failure reported by other checks */ }
      const labels = endLabelCapture();
      ctx.restore();
      framesDrawn++;
      framesAudit.push({ shot: shot.id, t: +(f / FPS).toFixed(2), labels });
      for (const l of labels) {
        const key = l.text + '|' + l.designPx;
        if (!seen.has(key)) seen.set(key, Object.assign({ shot: shot.id }, l));
      }
    }
  }
  return { labels: Array.from(seen.values()), crowds, frames: framesAudit, framesDrawn };
}

function runMinuteChecks(minute, file, shots, opt = {}) {
  const out = { thresholds: DEFAULTS };
  // Master files are minute-local (0..60 s); shot tables use absolute timeline seconds.
  const { MINUTES } = require('./shots/m01');
  const minuteStart = MINUTES[minute].start / 60;
  // 1. camera-move black band
  let camRanges = (CAMERA_MOVE_SHOTS[minute] || []).map((id) => shotRange(shots, id)).filter(Boolean);
  if (!CAMERA_MOVE_SHOTS[minute] && minute !== 'M05') {
    // Planned minutes (M06-M16): every shot with a non-locked camera move is sampled.
    camRanges = shots.filter((sh) => sh.shot && sh.shot.camera && sh.shot.camera.type && sh.shot.camera.type !== 'locked')
      .map((sh) => ({ id: sh.id, start: sh.start / 60, end: sh.end / 60 })).filter((r) => r.end > r.start);
  }
  // S47 hand-off range is checked explicitly at 240.0-241.7
  if (minute === 'M05') camRanges.push({ id: 'S47-handoff', start: 240.0, end: 241.7 });
  const camSamples = [];
  for (const rg of camRanges) {
    for (const s of sampleGrayRange(file, rg.start - minuteStart, rg.end - minuteStart, { fps: 2 })) camSamples.push(Object.assign({ range: rg.id }, s));
  }
  out.partialBlackBand = evaluatePartialBlackBand(camSamples, opt);
  out.partialBlackBand.ranges = camRanges.map((r) => `${r.id} ${r.start.toFixed(2)}-${r.end.toFixed(2)}`);

  // 2. crowd overlap / blob check from live scene layouts (FIXES items 2, 3, 9)
  let audit = null, auditError = null;
  try { audit = sampleMinuteAudit(minute); } catch (e) { auditError = String(e && e.message || e); }
  const crowdShotSet = new Set(CROWD_SHOTS[minute] || []);
  if (minute === 'M05') crowdShotSet.add('S47');
  const crowdSamples = audit ? audit.crowds.filter((c) => crowdShotSet.has(c.shot) && (minute !== 'M05' || c.shot !== 'S47' || (c.t >= 240 && c.t < 241.72))) : [];
  const crowdHits = [], crowdDetails = [];
  let crowdWorkers = 0;
  for (const smp of crowdSamples) {
    const r = checkCrowdRows(smp.points, opt.crowdTolerance);
    crowdWorkers = Math.max(crowdWorkers, smp.points.length);
    crowdDetails.push({ shot: smp.shot, t: smp.t, count: smp.points.length, pass: r.pass });
    if (!r.pass) crowdHits.push({ shot: smp.shot, t: smp.t, overlaps: r.overlaps, rowGaps: r.rowGaps });
  }
  const crowdNotApplicable = !CROWD_SHOTS[minute] && minute !== 'M05' && crowdShotSet.size === 0;
  out.crowdLayout = {
    pass: crowdNotApplicable ? !!audit && crowdSamples.length === 0 : !!audit && crowdSamples.length > 0 && crowdHits.length === 0,
    skipped: crowdNotApplicable || undefined,
    error: auditError,
    shots: Array.from(crowdShotSet),
    samplesChecked: crowdSamples.length,
    maxWorkers: crowdWorkers,
    sampled: crowdDetails,
    hits: crowdHits.slice(0, 8),
    hitCount: crowdHits.length,
    note: crowdNotApplicable ? 'Planned shot templates draw multi-ant actions through shared assets and do not expose crowdAt; no crowd layout assertion for this minute.' : 'Scene crowdAt layouts: minPitch inside each depth row, ROW_MIN_GAP between rows sharing horizontal space.',
  };

  // 3. label sizes from the live capture pass
  if (audit) {
    out.labelSize = checkLabelSizes(audit.labels, opt);
    out.labelSize.framesDrawn = audit.framesDrawn;
    // Planned minutes (M06-M16): labels must also stay inside the frame and not overlap.
    if (!CROWD_SHOTS[minute] && minute !== 'M05') {
      const overflow = [], overlaps = [];
      let checked = 0, framesWith = 0;
      for (const fr of audit.frames || []) {
        const r = checkLabelLayout(fr.labels);
        checked += r.checked;
        if (r.checked > 0) framesWith++;
        for (const o of r.overflow) overflow.push(Object.assign({ shot: fr.shot, t: fr.t }, o));
        for (const o of r.overlaps) overlaps.push(Object.assign({ shot: fr.shot, t: fr.t }, o));
      }
      out.labelLayout = {
        pass: framesWith > 0 && overflow.length === 0 && overlaps.length === 0,
        checked, framesChecked: framesWith,
        overflowCount: overflow.length, overlapCount: overlaps.length,
        overflow: overflow.slice(0, 8), overlaps: overlaps.slice(0, 10),
        note: 'Per sampled frame: every label box stays inside 1920x1080 (5 px margin) and no two labels overlap by more than 25% of the smaller box.',
      };
      out.labelLayout.framesDrawn = audit.framesDrawn;
    } else {
      out.labelLayout = { pass: true, skipped: true, reason: 'label layout check applies to planned minutes M06-M16' };
    }
  } else {
    out.labelSize = { pass: false, error: auditError };
    out.labelLayout = { pass: false, error: auditError };
  }

  // 4. empty sky
  const skyRanges = EMPTY_SKY_RANGES[minute] || [];
  const skySamples = [];
  for (const rg of skyRanges) for (const s of sampleGrayRange(file, rg.start - minuteStart, rg.end - minuteStart, { fps: 1, width: 480, height: 270 })) skySamples.push(s);
  if (skyRanges.length) {
    out.emptySky = evaluateEmptySky(skySamples, opt);
    out.emptySky.ranges = skyRanges.map((r) => `${r.start.toFixed(2)}-${r.end.toFixed(2)}`);
  } else {
    out.emptySky = { pass: true, skipped: true, reason: 'no item-11 times in this minute' };
  }
  out.pass = !!(out.partialBlackBand.pass && out.crowdLayout.pass && out.labelSize.pass && out.emptySky.pass && out.labelLayout.pass);
  return out;
}

function main() {
  const args = {};
  const av = process.argv.slice(2);
  for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { args[av[i].slice(2)] = av[i + 1] && !av[i + 1].startsWith('--') ? av[++i] : true; }
  const minute = args.minute || 'M01';
  const { shotsForMinute } = require('./shots/m01');
  const file = args.file || path.join(__dirname, '..', 'out', minute, `${minute}.mp4`);
  const res = runMinuteChecks(minute, file, shotsForMinute(minute));
  if (args.out) fs.writeFileSync(args.out, JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = {
  DEFAULTS, CAMERA_MOVE_SHOTS, CROWD_SHOTS, EMPTY_SKY_RANGES,
  edgeBands, partialBlackEdges, evaluatePartialBlackBand,
  checkCrowdOverlap, checkCrowdRows, largestDarkBlob, evaluateCrowdBlob,
  checkLabelSizes, skyBandMetrics, evaluateEmptySky,
  sampleGrayRange, sampleMinuteAudit, runMinuteChecks,
};

if (require.main === module) main();
