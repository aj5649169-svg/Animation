'use strict';
// Asset registry for the Ant Wars v4 asset library.
// An asset is reusable vector/procedural code called with settings; it is never a screenshot,
// a flat exported image, or drawing code hidden inside a shot.
const path = require('path');

const assets = new Map();
const TYPES = new Set(['character', 'action', 'set', 'prop', 'map', 'overlay', 'effect', 'camera', 'transition', 'template']);

function defineAsset(def) {
  if (!def || typeof def !== 'object') throw new Error('asset definition must be an object');
  if (!/^[a-z0-9]+(\.[A-Za-z0-9]+)+$/.test(String(def.id || ''))) throw new Error(`asset id must be dotted type.name: ${JSON.stringify(def.id)}`);
  if (!TYPES.has(def.type)) throw new Error(`asset ${def.id}: unknown type ${JSON.stringify(def.type)}`);
  if (!def.name || !def.description) throw new Error(`asset ${def.id}: name and description are required`);
  if (!Array.isArray(def.settings) || def.settings.length === 0) throw new Error(`asset ${def.id}: settings list is required`);
  if (typeof def.render !== 'function') throw new Error(`asset ${def.id}: render(ctx, opts) is required`);
  if (!def.example || !def.exampleOpts) throw new Error(`asset ${def.id}: example call and exampleOpts are required`);
  if (assets.has(def.id)) throw new Error(`duplicate asset id ${def.id}`);
  const source = def.source || path.relative(path.join(__dirname, '..', '..'), callersFile());
  const entry = Object.freeze({
    id: def.id, name: def.name, type: def.type, description: def.description,
    settings: Object.freeze(def.settings.slice()), example: def.example, exampleOpts: def.exampleOpts,
    usedBy: Object.freeze((def.usedBy || []).slice()), layerPlane: def.layerPlane || null,
    countsAsDetail: def.countsAsDetail !== false, source, status: def.status || 'built', render: def.render,
  });
  assets.set(def.id, entry);
  return entry.id;
}

// Best-effort module path of the caller (used in the generated index and ASSET-LIST.md).
function callersFile() {
  const old = Error.prepareStackTrace;
  try {
    Error.prepareStackTrace = (_, stack) => stack;
    const stack = new Error().stack;
    for (const frame of stack) {
      const f = frame && frame.getFileName && frame.getFileName();
      if (f && f.includes(`${path.sep}src${path.sep}assets${path.sep}`) && !f.endsWith('registry.js')) return f;
    }
  } catch (e) { /* ignore */ } finally { Error.prepareStackTrace = old; }
  return path.join(__dirname, 'index.js');
}

function getAsset(id) {
  const a = assets.get(id);
  if (!a) throw new Error(`unknown asset "${id}"`);
  return a;
}
function hasAsset(id) { return assets.has(id); }
function listAssets() { return [...assets.values()]; }
function assetsByType(type) { return [...assets.values()].filter((a) => a.type === type); }
function drawAsset(ctx, id, opts = {}) {
  const a = getAsset(id);
  ctx.save();
  let out;
  try { out = a.render(ctx, opts) || null; } finally { ctx.restore(); }
  return out;
}
// Plain metadata for the generated index / ASSET-LIST.md (render functions omitted).
function manifest() {
  return [...assets.values()].map(({ render, ...meta }) => meta);
}
function clearRegistry() { assets.clear(); }

module.exports = { defineAsset, getAsset, hasAsset, listAssets, assetsByType, drawAsset, manifest, clearRegistry, TYPES };
