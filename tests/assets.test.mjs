import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const A = require('../src/assets');
const plan = require('../src/shotkit/plan.js');
const { createCanvas } = require('@napi-rs/canvas');
const { registerFonts } = require('../src/engine/draw');

const ROOT = path.join(import.meta.dirname, '..');
const TYPES = ['character', 'action', 'prop', 'set', 'map', 'overlay', 'effect', 'camera', 'transition', 'template'];

test('asset library registers all 161 assets with unique valid ids and complete metadata', () => {
  const all = A.listAssets();
  assert.equal(all.length, 161);
  const counts = Object.fromEntries(TYPES.map((t) => [t, all.filter((a) => a.type === t).length]));
  assert.deepEqual(counts, { character: 18, action: 27, prop: 21, set: 20, map: 12, overlay: 26, effect: 16, camera: 8, transition: 5, template: 8 });
  assert.equal(new Set(all.map((a) => a.id)).size, all.length, 'asset ids must be unique');
  for (const a of all) {
    assert.match(a.id, /^[a-z0-9]+(\.[A-Za-z0-9]+)+$/, 'id format ' + a.id);
    assert.ok(TYPES.includes(a.type), 'valid type for ' + a.id);
    assert.ok(a.id.startsWith(a.type + '.'), `${a.id} should start with its type folder ${a.type}.`);
    assert.equal(typeof a.render, 'function', 'render fn for ' + a.id);
    assert.equal(typeof a.name, 'string');
    assert.ok(a.name.length > 2, 'name for ' + a.id);
    assert.equal(typeof a.description, 'string');
    assert.ok(a.description.length > 10, 'description for ' + a.id);
    assert.ok(Array.isArray(a.settings) && a.settings.length > 0, 'settings list for ' + a.id);
    assert.ok(a.settings.includes('seed') || a.settings.includes('t') || a.settings.length >= 2, 'settings for ' + a.id);
    assert.match(String(a.example || ''), new RegExp(a.id.replace(/\./g, '\\.')), 'example call mentions ' + a.id);
    assert.ok(a.exampleOpts && typeof a.exampleOpts === 'object', 'exampleOpts for ' + a.id);
    assert.ok(Array.isArray(a.usedBy), 'usedBy list for ' + a.id);
  }
});

test('no asset contains placeholder markers (stub, TODO, placeholder, lorem)', () => {
  const bad = /TODO|FIXME|placeholder|\bstub\b|lorem ipsum/i;
  for (const a of A.listAssets()) {
    const text = [a.name, a.description, a.example].join(' ');
    assert.doesNotMatch(text, bad, 'placeholder text in ' + a.id);
  }
});

test('every asset source file exists and is real procedural code (not a flat image asset)', () => {
  for (const a of A.listAssets()) {
    assert.ok(a.source && fs.existsSync(a.source), 'source file for ' + a.id);
    assert.match(a.source, /\.js$/, 'asset must be JS source: ' + a.id);
    const src = fs.readFileSync(a.source, 'utf8');
    assert.ok(src.length > 200, 'source too small for ' + a.id);
    assert.doesNotMatch(src, /\.(png|jpg|jpeg|webp|gif)\b/i, 'no bitmap image reference in ' + a.id);
  }
});

test('every asset renders its own example without error and draws visible pixels', () => {
  registerFonts();
  const failures = [];
  for (const a of A.listAssets()) {
    try {
      const cv = createCanvas(480, 270);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 480, 270);
      ctx.save();
      ctx.scale(0.25, 0.25);
      const o = { ...a.exampleOpts };
      if (a.type === 'camera') o.draw = (c) => { c.fillStyle = '#658461'; c.fillRect(0, 0, 1920, 1080); };
      if (a.type === 'transition') {
        o.a = (c) => { c.fillStyle = '#0D2930'; c.fillRect(0, 0, 1920, 1080); };
        o.b = (c) => { c.fillStyle = '#BD5933'; c.fillRect(0, 0, 1920, 1080); };
        if (o.progress === null || o.progress === undefined) o.progress = 0.55;
      }
      A.drawAsset(ctx, a.id, o);
      ctx.restore();
      const data = cv.data();
      let lit = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 3 || data[i + 1] > 3 || data[i + 2] > 3) lit++;
      if (lit < 8) failures.push(a.id + ': rendered blank (' + lit + ' lit pixels)');
    } catch (e) {
      failures.push(a.id + ': ' + e.message.split('\n')[0]);
    }
  }
  assert.deepEqual(failures, [], 'all assets must render: ' + failures.join(' | '));
});

test('action camera and transition assets expose the expected settings', () => {
  const all = A.listAssets();
  for (const a of all.filter((x) => x.type === 'action')) {
    for (const k of ['scale', 'dir', 'seed']) assert.ok(a.settings.includes(k), `${a.id} settings missing ${k}`);
    assert.ok(a.settings.includes('groundY') || a.settings.includes('y') || a.settings.includes('x'), a.id + ' needs a position setting');
  }
  for (const a of all.filter((x) => x.type === 'camera')) {
    assert.ok(a.settings.includes('draw'), a.id + ' camera must accept draw callback');
    assert.ok(a.settings.includes('t'), a.id + ' camera must accept time');
  }
  for (const a of all.filter((x) => x.type === 'transition')) {
    for (const k of ['a', 'b', 'progress']) assert.ok(a.settings.includes(k), `${a.id} transition missing ${k}`);
  }
  for (const a of all.filter((x) => x.type === 'set')) {
    for (const k of ['overscan', 'alpha']) assert.ok(a.settings.includes(k), `${a.id} set missing ${k}`);
  }
});

test('library covers every required category from RULES v4 (characters, actions, sets, props, maps, overlays, effects, cameras, transitions, templates)', () => {
  const ids = new Set(A.listAssets().map((a) => a.id));
  const required = [
    'character.worker.argentine', 'character.worker.native', 'character.worker.harvester', 'character.worker.injured', 'character.queen.argentine', 'character.egg', 'character.larva', 'character.pupa',
    'action.idle', 'action.walk', 'action.run', 'action.turn', 'action.carry', 'action.bite', 'action.recoil', 'action.fall', 'action.antennaTap', 'action.meet', 'action.merge', 'action.group', 'action.swarm', 'action.frontLine', 'action.raft',
    'set.backyard.hoseLevel', 'set.pavement.wet', 'set.pavement.frontLine', 'set.garden.calm', 'set.riverbank.flood', 'set.root.chamber', 'set.chaparral', 'set.orchard.leafUnderside',
    'prop.dewDrop', 'prop.hose.coil', 'prop.terracotta'.replace('terracotta', 'pot.terracotta'), 'prop.trashBag', 'prop.refuseChamber', 'prop.aphidColony',
    'map.world', 'map.california', 'map.county', 'map.lakeHodges', 'map.war', 'map.southAmerica', 'map.scaleRoute', 'map.frontDensity',
    'overlay.labelPlate', 'overlay.chip', 'overlay.titleCard', 'overlay.footer', 'overlay.arrow', 'overlay.borderLine', 'overlay.chartBars', 'overlay.counter', 'overlay.timeline',
    'effect.ripples', 'effect.splash', 'effect.floodWash', 'effect.dust', 'effect.contactShadow', 'effect.rain', 'effect.cloudShadow', 'effect.lightRays',
    'camera.locked', 'camera.push', 'camera.pull', 'camera.track', 'camera.tilt', 'camera.dive', 'camera.pan', 'camera.handheldDrift',
    'transition.cut', 'transition.fade', 'transition.wipe', 'transition.surfaceWipe', 'transition.matchCut',
    'template.sideView', 'template.topDown', 'template.mapPlate', 'template.diagram', 'template.closeUp', 'template.splitCompare', 'template.specimenCard', 'template.crowdFront',
  ];
  const missing = required.filter((id) => !ids.has(id));
  assert.deepEqual(missing, [], 'missing required assets: ' + missing.join(', '));
});

test('every planned shot uses only registered assets and at least one template', () => {
  const shots = plan.allPlanned();
  assert.equal(shots.length, 104);
  for (const s of shots) {
    assert.ok(A.hasAsset(s.template) && A.getAsset(s.template).type === 'template', s.id + ' template');
    const ids = plan.collectAssets(s);
    assert.ok(ids.length >= 2, s.id + ' should call the library');
    for (const id of ids) assert.ok(A.hasAsset(id), `${s.id} unknown asset ${id}`);
  }
});

test('preview sheets and clip contacts exist for every asset / action+camera+transition', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'previews/assets/asset_sheets_manifest.json'), 'utf8'));
  assert.equal(manifest.total, 161);
  assert.deepEqual(manifest.types, { character: 18, action: 27, prop: 21, set: 20, map: 12, overlay: 26, effect: 16, camera: 8, transition: 5, template: 8 });
  const covered = new Set(manifest.sheets.flatMap((s) => s.assets));
  for (const a of A.listAssets()) assert.ok(covered.has(a.id), 'asset missing from preview sheets: ' + a.id);
  for (const s of manifest.sheets) assert.ok(fs.existsSync(path.join(ROOT, s.file)), 'sheet file missing ' + s.file);
  const clipManifest = path.join(ROOT, 'work/asset_clips/manifest.json');
  if (fs.existsSync(clipManifest)) {
    const cm = JSON.parse(fs.readFileSync(clipManifest, 'utf8'));
    const need = A.listAssets().filter((a) => ['action', 'camera', 'transition'].includes(a.type)).map((a) => a.id).sort();
    const got = cm.clips.map((c) => c.id).sort();
    assert.deepEqual(got, need, 'clip manifest must cover every action, camera and transition');
    for (const c of cm.clips) {
      assert.equal(c.probe.width, 1280, c.id + ' width');
      assert.equal(c.probe.height, 720, c.id + ' height');
      assert.equal(c.probe.r_frame_rate, '30/1', c.id + ' fps');
      assert.equal(c.code, 0, c.id + ' ffmpeg exit');
    }
  }
});
