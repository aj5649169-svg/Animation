'use strict';
// One-shot render helpers for the planned shot library.
// Every planned shot is a settings object drawn by its template asset; no drawing code lives here.
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
require('../assets');
const { drawAsset, getAsset } = require('../assets/registry');
const { registerFonts } = require('../engine/draw');
const { DetailTracker } = require('../engine/detail');
const { shotKey, BuildCache, CACHE_DIR } = require('./cache');
const { ROOT } = require('./plan');

let fontsReady = false;
function ensureFonts() { if (!fontsReady) { registerFonts(); fontsReady = true; } }

const DESIGN_W = 1920, DESIGN_H = 1080;

// Draw one shot at absolute time t into a canvas context (design space 1920x1080).
function renderFrame(ctx, shot, t, opts = {}) {
  ensureFonts();
  const w = opts.width || DESIGN_W, h = opts.height || DESIGN_H;
  ctx.save();
  ctx.scale(w / DESIGN_W, h / DESIGN_H);
  const res = drawAsset(ctx, shot.template, { ...shot.shot, t, t0: shot.shot.t0 !== undefined ? shot.shot.t0 : shot.start / 60, t1: shot.shot.t1 !== undefined ? shot.shot.t1 : shot.end / 60 });
  ctx.restore();
  return res;
}

function sampleTimes(shot, n = 3) {
  const m = shot.shot && shot.shot.t0 !== undefined && shot.shot.t1 !== undefined
    ? [shot.shot.t0, shot.shot.t1]
    : [shot.start / 60, shot.end / 60];
  const out = [];
  for (let i = 0; i < n; i++) out.push(m[0] + (m[1] - m[0]) * ((i + 0.5) / n));
  return out;
}

function detailFromFamilies(families) {
  const fg = families && families.fg ? families.fg : {};
  const bg = families && families.bg ? families.bg : {};
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const out = {
    rule: 'RULES v4 s.8', minPerLayer: DetailTracker.MIN_PER_LAYER, targetPerLayer: DetailTracker.TARGET_PER_LAYER,
    foreground: { total: sum(fg), families: fg }, background: { total: sum(bg), families: bg },
  };
  out.pass = out.foreground.total >= DetailTracker.MIN_PER_LAYER && out.background.total >= DetailTracker.MIN_PER_LAYER;
  return out;
}

// Render one shot at a preview size and return { detail, frame } (JPG buffer) for inspection.
function renderPreview(shot, t, width = 1280, height = 720) {
  ensureFonts();
  const cv = createCanvas(width, height);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#0D2930';
  ctx.fillRect(0, 0, width, height);
  const res = renderFrame(ctx, shot, t, { width, height });
  return { detail: detailFromFamilies(res && res.families), buffer: cv.toBuffer('image/jpeg', 88) };
}

// Build one planned shot: render three cache frames (1280x720 PNG) and a detail summary.
// Cached: if the shot key (settings + asset sources + shared files) is fresh, nothing renders.
function buildShot(shot, opts = {}) {
  ensureFonts();
  const cache = opts.cache || new BuildCache(opts.cacheDir || CACHE_DIR);
  const { key, assets } = shotKey(shot, opts);
  const times = sampleTimes(shot, 3);
  const outputs = times.map((_, i) => cache.entryPath(key, 'f' + i));
  if (!opts.noCache && cache.isFresh(key, outputs)) {
    const meta = cache.readMeta(key) || {};
    return { id: shot.id, key, cached: true, rendered: 0, detail: meta.detail, outputs, assets };
  }
  let detail = null;
  const cv = createCanvas(1280, 720);
  const ctx = cv.getContext('2d');
  for (let i = 0; i < times.length; i++) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 1280, 720);
    ctx.fillStyle = '#0D2930';
    ctx.fillRect(0, 0, 1280, 720);
    const res = renderFrame(ctx, shot, times[i], { width: 1280, height: 720 });
    if (i === 1) detail = detailFromFamilies(res && res.families);
    fs.mkdirSync(path.dirname(outputs[i]), { recursive: true });
    fs.writeFileSync(outputs[i], cv.toBuffer('image/png'));
  }
  const meta = { id: shot.id, minute: shot.minute, key, times, detail, assets, outputs, builtAt: new Date().toISOString(), version: 1 };
  cache.record(key, meta);
  return { id: shot.id, key, cached: false, rendered: 3, detail, outputs, assets };
}

// Write a 1280x720 preview JPG for one shot at its midpoint.
function previewShot(shot, outDir, opts = {}) {
  const mid = (shot.start + shot.end) / 2 / 60;
  const { detail, buffer } = renderPreview(shot, mid, 1280, 720);
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, shot.id + '.jpg');
  fs.writeFileSync(file, buffer);
  return { id: shot.id, file, detail, path: path.relative(ROOT, file) };
}

module.exports = { ensureFonts, renderFrame, sampleTimes, detailFromFamilies, renderPreview, buildShot, previewShot, DESIGN_W, DESIGN_H };
