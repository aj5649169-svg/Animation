'use strict';
// Unified scene dispatcher + label planning for every shot.
const { C, rgba } = require('./theme');
const { clamp, easeOutCubic } = require('./motion');
const plan = require('./plan');
const maps = require('./maps');
const { drawLabels } = require('./type');
const core = require('./core');
const yard = require('./scene-yard');
const garden = require('./scene-garden');
const water = require('./scene-water');
const field = require('./scene-field');
const mapScene = require('./scene-map');
const diagramScene = require('./scene-diagram');
const REG = require('../assets/registry');

const MAP_KINDS = new Set(['world', 'southAmerica', 'northAmerica', 'california', 'sanDiego']);

function buildSpecs(shot, t, info) {
  const cfg = shot.cfg, t0 = shot.startSec, lt = t - t0, dur = shot.endSec - shot.startSec, p = clamp(lt / dur);
  const specs = [];
  const kind = cfg.kind, mode = cfg.mode, id = cfg.id;
  const appearTitle = [t0 + 0.12, t0 + 0.72];
  const appearChip = [t0 + 0.42, t0 + 0.92];
  const appearFoot = [t0 + 0.25, t0 + 0.85];

  if (kind === 'endcard') {
    specs.push({ id: 'brand', text: 'DEBUNKER', role: 'brand', size: 112, plate: 'ink', accent: C.amber, anchor: 'custom', x: 960, y: 372, align: 'center', valign: 'middle', appear: [t0 + 0.12, t0 + 0.85], priority: 0, maxWidth: 1200 });
    specs.push({ id: 'handle', text: '@DEBUNKER69', role: 'label', size: 44, plate: 'chip', accent: C.cyan, anchor: 'custom', x: 960, y: 568, align: 'center', valign: 'middle', appear: [t0 + 0.45, t0 + 1.05], priority: 1, maxWidth: 700 });
    specs.push({ id: 'thanks', text: 'thanks for watching', role: 'note', size: 34, plate: 'ink', accent: C.amber, anchor: 'custom', x: 960, y: 676, align: 'center', valign: 'middle', appear: [t0 + 0.65, t0 + 1.25], priority: 3, maxWidth: 700 });
  } else if (id === 'S161') {
    specs.push({ id: 'title', text: cfg.title, sub: cfg.sub, role: 'title', size: 76, subSize: 46, plate: 'ink', accent: C.amber, anchor: 'custom', x: 960, y: 430, align: 'center', valign: 'middle', appear: [t0 + 0.2, t0 + 0.95], priority: 0, maxWidth: 1420 });
  } else if (cfg.title) {
    specs.push({ id: 'title', text: cfg.title, sub: cfg.sub, role: 'title', plate: 'ink', accent: kind === 'map' ? C.cyan : C.amber, anchor: 'tl', appear: appearTitle, priority: 0, subSize: 34, maxWidth: 1220 });
  }

  if (cfg.points) {
    cfg.points.forEach((pt, i) => {
      let sp = null;
      if (Array.isArray(pt.ll)) sp = info.map ? maps.screen(info.map.kind, pt.ll, info.map.camera) : null;
      else if (typeof pt.ll === 'string' && maps.GEO[pt.ll]) sp = info.map ? maps.screen(info.map.kind, maps.GEO[pt.ll], info.map.camera) : null;
      else if (pt.sx !== undefined && pt.sy !== undefined) sp = [pt.sx, pt.sy];
      if (!sp) return;
      const side = pt.side || 'right';
      const sides = side === 'left' ? ['left', 'above', 'below', 'right'] : side === 'above' ? ['above', 'right', 'left', 'below'] : side === 'below' ? ['below', 'right', 'left', 'above'] : ['right', 'above', 'below', 'left'];
      specs.push({
        id: 'pt' + i, text: pt.text, role: 'label', size: 40, plate: kind === 'map' ? 'paper' : 'paper', accent: C.cyan,
        anchor: 'point', point: sp, sides, leader: true, appear: [t0 + 0.55 + i * 0.16, t0 + 1.0 + i * 0.16], priority: 2,
        maxWidth: 600, offsetX: 72, offsetY: -34,
      });
    });
  }

  if (cfg.topNote) {
    specs.push({ id: 'topNote', text: cfg.topNote, role: 'note', size: 32, plate: 'ink', accent: C.cyan, anchor: 'tc', appear: [t0 + 0.5, t0 + 0.95], priority: 3, maxWidth: 900 });
  }
  if (cfg.chip) {
    specs.push({ id: 'chip', text: cfg.chip, role: 'label', size: 40, plate: 'chip', accent: C.amber, anchor: 'tr', appear: appearChip, priority: 2, maxWidth: 560, maxLines: 2 });
  }

  // extra labels (config overrides + scene-provided)
  let extras = (cfg.extraLabels || []).slice();
  if (id === 'S30') extras = cfg.extraLabels; // FOR SALE on the sign board
  if (id === 'S38') {
    extras = [
      { id: 'crate0', text: 'SUGAR', x: 430, y: 640 }, { id: 'crate1', text: 'COFFEE', x: 960, y: 632 }, { id: 'crate2', text: 'PRODUCE', x: 1490, y: 640 },
    ].map((e) => ({ ...e, role: 'note', size: 30, plate: 'paper', accent: C.amber, anchor: 'custom', align: 'center', maxWidth: 300 }));
  }
  if (id === 'S49') {
    extras = [
      { id: 'tubeCA', text: 'California', x: 620, y: 786, accent: C.cyan }, { id: 'tubeJP', text: 'Japan', x: 960, y: 786, accent: C.amber }, { id: 'tubeEU', text: 'Europe', x: 1300, y: 786, accent: C.amber },
    ].map((e) => ({ ...e, role: 'label', size: 40, plate: 'paper', anchor: 'custom', align: 'center', maxWidth: 320 }));
  }
  extras = extras.concat(info.extraLabels || []);
  extras.forEach((e, i) => {
    specs.push({
      id: e.id || 'extra' + i, text: e.text, role: e.role || 'note', size: e.size || 30, plate: e.plate || 'paper',
      accent: e.accent || C.amber, anchor: e.anchor || 'custom', x: e.x, y: e.y, align: e.align || 'left', valign: e.valign,
      appear: e.appear || [t0 + 0.6 + i * 0.1, t0 + 1.0 + i * 0.1], priority: e.priority === undefined ? 3 : e.priority, maxWidth: e.maxWidth || 360, maxLines: e.maxLines || 2,
    });
  });

  // dynamic tags from the scene (e.g. sample labels above three workers)
  if (info.tagPositions) {
    info.tagPositions.forEach(([x, y, text], i) => {
      specs.push({ id: 'tag' + i, text, role: 'label', size: 40, plate: 'paper', accent: i === 1 ? C.cyan : C.amber, anchor: 'custom', x, y, align: 'center', appear: [t0 + 0.5 + i * 0.12, t0 + 0.95 + i * 0.12], priority: 2, maxWidth: 220 });
    });
  } else if (info.tagPos && cfg.tag) {
    specs.push({ id: 'tag', text: cfg.tag, role: 'label', size: 40, plate: 'sign', accent: C.amber, anchor: 'custom', x: info.tagPos[0], y: info.tagPos[1], align: 'center', appear: [t0 + 0.55, t0 + 1.0], priority: 2, maxWidth: 220 });
  }

  if (cfg.foot) {
    specs.push({ id: 'foot', text: cfg.foot, role: 'note', size: 30, plate: 'ink', accent: C.cyan, anchor: 'bl', appear: appearFoot, priority: 4, maxWidth: 1220 });
  }
  return specs;
}

function sceneInfo(ctx, shot, t, lt, p) {
  const cfg = shot.cfg, id = cfg.id, kind = cfg.kind;
  if (kind === 'backyard') return yard.backyard(ctx, t, lt, p, cfg);
  if (kind === 'pavement') return yard.pavement(ctx, t, lt, p, cfg);
  if (kind === 'topdown') return garden.topdown(ctx, t, lt, p, cfg);
  if (kind === 'garden') return garden.garden(ctx, t, lt, p, cfg);
  if (kind === 'chamber') return garden.chamber(ctx, t, lt, p, cfg);
  if (kind === 'river') return water.river(ctx, t, lt, p, cfg);
  if (kind === 'water') return water.water(ctx, t, lt, p, cfg);
  if (kind === 'cargo') return water.cargo(ctx, t, lt, p, cfg);
  if (kind === 'bench') return water.bench(ctx, t, lt, p, cfg);
  if (kind === 'petri') return water.petri(ctx, t, lt, p, cfg);
  if (kind === 'chaparral') return field.chaparral(ctx, t, lt, p, cfg);
  if (kind === 'orchard') return field.orchard(ctx, t, lt, p, cfg);
  if (kind === 'specimen') return field.specimen(ctx, t, lt, p, cfg);
  if (kind === 'split') return field.split(ctx, t, lt, p, cfg);
  if (kind === 'endcard') return field.endcard(ctx, t, lt, p, cfg);
  if (kind === 'map') return mapScene.drawMap(ctx, t, lt, p, cfg);
  if (kind === 'diagram') return diagramScene.diagram(ctx, t, lt, p, cfg);
  throw new Error('unknown scene kind ' + kind + ' for ' + id);
}

function drawAtmosphere(ctx, cfg, t) {
  const cool = cfg.kind === 'map' || cfg.kind === 'diagram' || cfg.kind === 'specimen' || cfg.kind === 'endcard';
  const sx = 960 + Math.sin(t * 0.42) * 300;
  const lg = ctx.createRadialGradient(sx, 360, 30, sx, 360, 1300);
  lg.addColorStop(0, cool ? 'rgba(150,235,225,0.05)' : 'rgba(255,236,190,0.06)');
  lg.addColorStop(0.5, cool ? 'rgba(150,235,225,0.018)' : 'rgba(255,220,170,0.022)');
  lg.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, 1920, 1080);
  const n = 96;
  for (let i = 0; i < n; i++) {
    const s1 = Math.sin(i * 12.9898 + 1.234) * 43758.5453; const s2 = Math.sin(i * 4.1414 + 2.718) * 24634.6345;
    const bx = s1 - Math.floor(s1), by = s2 - Math.floor(s2);
    const big = i % 4 === 0;
    const sp = big ? 58 + (i % 7) * 10 : 30 + (i % 7) * 8;
    const x = (((bx * 1980 + t * sp * (0.55 + 0.45 * Math.sin(i + t * 0.35)) + 46 * Math.sin(t * 0.8 + i)) % 1980) + 1980) % 1980 - 30;
    const y = (((by * 1140 - t * sp * 0.5 + 34 * Math.sin(t * 1.05 + i * 1.3)) % 1140) + 1140) % 1140 - 30;
    const r = big ? 4.6 + (i % 5) * 1.4 : 2.2 + (i % 4) * 0.8;
    const a = big ? 0.44 + 0.16 * Math.sin(t * 1.3 + i) : 0.20 + 0.24 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.1));
    // soft dark rim + bright core: visible on dark, mid and pale backgrounds alike
    ctx.fillStyle = cool ? `rgba(6,34,42,${(a * 0.34).toFixed(3)})` : `rgba(70,48,24,${(a * 0.34).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, r + 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cool ? `rgba(226,255,250,${(Math.min(0.85, a * 1.15)).toFixed(3)})` : `rgba(255,248,226,${(Math.min(0.85, a * 1.15)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

// Draw one complete frame (scene + measured labels) into ctx.
function renderFrame(ctx, frame, opts = {}) {
  const shot = plan.shotAtFrame(frame);
  const t = frame / plan.FPS;
  const t0 = shot.startSec, lt = t - t0, dur = shot.endSec - t0, p = clamp(lt / dur);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  ctx.fillStyle = '#071E24'; ctx.fillRect(0, 0, 1920, 1080);
  let info;
  try {
    info = sceneInfo(ctx, shot, t, lt, p) || { counts: { bg: 0, fg: 0 } };
  } finally {
    // Defensive reset in case a sub-renderer left a clip/transform open.
    ctx.restore();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
    ctx.setLineDash([]);
  }
  // Global atmosphere pass: breathing light and drifting motes keep every shot alive
  // (depth + lighting; also prevents frozen runs in calm establishing shots).
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  drawAtmosphere(ctx, shot.cfg, t);
  ctx.restore();
  // labels are drawn in a clean transform so camera pushes never move text
  const specs = buildSpecs(shot, t, info);
  let labelRes;
  if (opts.labels === false) labelRes = { checked: 0, labels: [], boxes: [] };
  else {
    try {
      labelRes = drawLabels(ctx, specs, t, { safe: true });
    } catch (e) {
      e.message = `[${shot.id} frame ${frame} t=${t.toFixed(2)}] ` + e.message;
      throw e;
    }
  }
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  const counts = info.counts || { bg: 0, fg: 0 };
  const shotIdx = plan.load().shots.indexOf(shot);
  return {
    shot: shot.id, shotIdx, minute: shot.minute, frame, t, lt, p, counts,
    labels: labelRes.labels || [], labelIssues: labelRes.issues || [],
    labelMinCount: Math.min(counts.bg || 0, counts.fg || 0),
  };
}

module.exports = { renderFrame, buildSpecs, sceneInfo, MAP_KINDS };
