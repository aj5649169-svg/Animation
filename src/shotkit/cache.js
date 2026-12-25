'use strict';
// Per-shot build cache. The key is a hash of:
//  - the shot settings (template, camera, layers, overlays),
//  - the source code of every asset the shot calls (shared asset change -> all dependents stale),
//  - the shared renderer/engine files and RULES-v4.txt.
// Changing one shot settings file invalidates only that shot. Changing an asset file
// invalidates every shot that calls it.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getAsset } = require('../assets/registry');
const { collectAssets, ROOT } = require('./plan');

const CACHE_VERSION = 'shotkit-1';
const CACHE_DIR = path.join(ROOT, 'work', 'shot_cache');

function sha(str) { return crypto.createHash('sha256').update(str).digest('hex'); }
function shaFile(f) { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); }

function sharedFiles() {
  return [
    path.join(ROOT, 'src', 'assets', 'registry.js'),
    path.join(ROOT, 'src', 'assets', 'layers.js'),
    path.join(ROOT, 'src', 'assets', 'templates', 'templates.js'),
    path.join(ROOT, 'src', 'assets', 'camera', 'camera.js'),
    path.join(ROOT, 'src', 'engine', 'draw.js'),
    path.join(ROOT, 'src', 'engine', 'util.js'),
    path.join(ROOT, 'src', 'shotkit', 'cache.js'),
    path.join(ROOT, 'src', 'shotkit', 'render.js'),
    path.join(ROOT, 'docs', 'source', 'RULES-v4.txt'),
  ];
}

// Hash of one asset's source file (cached per process by mtime+size).
const assetHashMemo = new Map();
function assetHash(id, srcRoot = ROOT) {
  const a = getAsset(id);
  if (!a || !a.source) return sha('missing:' + id);
  let file = a.source;
  if (srcRoot !== ROOT) file = file.replace(ROOT, srcRoot);
  let st;
  try { st = fs.statSync(file); } catch (e) { return sha('nosource:' + id); }
  const memoKey = file + ':' + st.mtimeMs + ':' + st.size + ':' + st.ino;
  if (assetHashMemo.has(memoKey)) return assetHashMemo.get(memoKey);
  const h = shaFile(file);
  assetHashMemo.set(memoKey, h);
  return h;
}

function sharedHash() {
  return sharedFiles().map((f) => (fs.existsSync(f) ? shaFile(f) : 'missing:' + path.basename(f))).sort().join('|');
}

// Deterministic key for one shot: identical settings + identical asset sources -> identical key.
// Extra `layerOverrides` lets a caller prove that a changed shared asset re-keys dependents.
function shotKey(shot, opts = {}) {
  const assets = collectAssets(shot);
  const assetHashes = {};
  for (const id of assets) assetHashes[id] = opts.assetHash ? opts.assetHash(id) : assetHash(id, opts.srcRoot || ROOT);
  const payload = {
    v: CACHE_VERSION,
    shot: { id: shot.id, minute: shot.minute, start: shot.start, end: shot.end, template: shot.template, title: shot.title, shot: shot.shot },
    assets,
    assetHashes,
    shared: opts.sharedHash || sharedHash(),
  };
  return { key: sha(JSON.stringify(payload)), assets, assetHashes };
}

function keyFile(key) { return path.join(CACHE_DIR, 'keys', key + '.json'); }

class BuildCache {
  constructor(dir = CACHE_DIR) { this.dir = dir; this.hits = 0; this.misses = 0; }
  entryPath(key, kind) {
    const sub = kind === 'meta' ? 'keys' : 'frames';
    return path.join(this.dir, sub, key + (kind === 'meta' ? '.json' : '.' + (kind || 'png')));
  }
  isFresh(key, requiredFiles = []) {
    const metaFile = this.entryPath(key, 'meta');
    if (!fs.existsSync(metaFile)) return false;
    try {
      const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
      for (const f of requiredFiles) if (!fs.existsSync(f)) return false;
      if (Array.isArray(meta.outputs)) for (const f of meta.outputs) if (!fs.existsSync(f)) return false;
      return true;
    } catch (e) { return false; }
  }
  readMeta(key) {
    const f = this.entryPath(key, 'meta');
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  }
  record(key, meta) {
    const f = this.entryPath(key, 'meta');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(meta, null, 2));
  }
  clear() { fs.rmSync(this.dir, { recursive: true, force: true }); }
}

module.exports = { CACHE_VERSION, CACHE_DIR, sha, shaFile, sharedFiles, sharedHash, assetHash, shotKey, BuildCache };
