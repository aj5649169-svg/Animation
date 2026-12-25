'use strict';
// Native-resolution cached layer helper for set/map assets.
// Existing art builders in src/art and src/scenes are reused unchanged: each builder receives
// env { createCanvas, tracker } and returns { layer (3840x2160 canvas), ... }.
// Layers are cached with a small LRU so one 4K layer (33 MB) is never built twice in a row.
const { createCanvas } = require('@napi-rs/canvas');
const { DetailTracker } = require('../engine/detail');

const CACHE_MAX = 5;
const cache = new Map(); // key -> { res, tracker }

function cachedLayer(key, builder, cfg = {}) {
  const ck = `${key}::${JSON.stringify(cfg)}`;
  if (cache.has(ck)) {
    const hit = cache.get(ck);
    cache.delete(ck); cache.set(ck, hit);
    return hit;
  }
  const tracker = new DetailTracker(key);
  const env = { createCanvas, tracker, trackerOverride: tracker };
  const res = builder(env, cfg);
  if (!res || !res.layer || typeof res.layer.getContext !== 'function') {
    throw new Error(`layer builder for ${key} did not return { layer }`);
  }
  const entry = { res, tracker, scale: 2 };
  cache.set(ck, entry);
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return entry;
}

// Draw a cached 3840x2160 layer (built in 1920x1080 design units at 2x) into the current
// 1920x1080 design-space context. overscan > 1 scales the layer past the frame so camera
// moves never expose a blank edge.
function drawLayer(ctx, layer, opts = {}) {
  const { x = 0, y = 0, w = 1920, h = 1080, overscan = 1, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  const dw = w * overscan, dh = h * overscan;
  ctx.drawImage(layer, x - (dw - w) / 2, y - (dh - h) / 2, dw, dh);
  ctx.restore();
}

function layerDetails(entry) {
  const s = entry.tracker.summary();
  return { fg: { ...s.foreground.families }, bg: { ...s.background.families } };
}

function clearLayerCache() { cache.clear(); }

module.exports = { cachedLayer, drawLayer, layerDetails, clearLayerCache };
