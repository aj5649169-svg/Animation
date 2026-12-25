'use strict';
// Shot templates: reusable composition recipes that call the asset library with settings.
// A shot settings file names a template, a set/map asset, actors, effects, overlays and a camera
// move; no drawing code is copied into shot files.
const { defineAsset } = require('../registry');
const { clamp, TAU } = require('../../engine/util');

const W = 1920, H = 1080;

// Draw one asset layer entry with absolute time t merged into its settings.
function drawEntry(ctx, entry, t, extra = {}) {
  const { drawAsset } = require('../registry');
  const opts = { ...(entry.opts || {}), ...extra };
  if (entry.t !== false) opts.t = t;
  return drawAsset(ctx, entry.asset || entry.id, opts);
}

// Compose a frame: background set/map (+camera), actors, props, effects, overlays (+top camera).
// Split comparison panels (left/right) are clipped to their half and drawn with the same composer.
// Returns { families: { fg, bg } } for the assets that count as scene detail (sets, maps, props).
function mergeFamilies(list) {
  const fg = {}, bg = {};
  for (const f of list) {
    for (const [k, v] of Object.entries(f.fg || {})) fg[k] = (fg[k] || 0) + v;
    for (const [k, v] of Object.entries(f.bg || {})) bg[k] = (bg[k] || 0) + v;
  }
  return { fg, bg };
}

function composeCore(ctx, o, t, fams) {
  const { drawAsset, getAsset } = require('../registry');
  const runLayers = (c, layers) => {
    for (const l of layers || []) {
      const id = l.asset || l.id;
      const r = drawEntry(c, l, t);
      const a = getAsset(id);
      if (r && r.families && a && a.countsAsDetail) fams.push(r.families);
    }
  };
  if (o.left || o.right) {
    for (const side of ['left', 'right']) {
      const layers = o[side] || [];
      ctx.save();
      ctx.beginPath();
      ctx.rect(side === 'left' ? 0 : W / 2, 0, W / 2, H);
      ctx.clip();
      if (o.camera) drawAsset(ctx, 'camera.' + (o.camera.type || 'locked'), { ...o.camera, t, draw: (c) => runLayers(c, layers) });
      else runLayers(ctx, layers);
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(245,223,172,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2, 70);
    ctx.lineTo(W / 2, H - 70);
    ctx.stroke();
  } else if (o.camera) {
    const camId = 'camera.' + (o.camera.type || 'locked');
    drawAsset(ctx, camId, { ...o.camera, t, t0: o.t0, t1: o.t1, draw: (c) => runLayers(c, o.layers || []) });
  } else {
    runLayers(ctx, o.layers || []);
  }
  // screen-space overlays above the camera so labels stay crisp
  for (const ov of o.overlays || []) {
    const opts = { ...(ov.opts || {}) };
    if (ov.t !== false) opts.t = t;
    if (ov.progressFrom && o.t0 !== undefined && o.t1 !== undefined) {
      const p = clamp((t - o.t0) / Math.max(1e-6, o.t1 - o.t0));
      if (opts.progress === undefined) opts.progress = p;
    }
    drawAsset(ctx, ov.asset || ov.id, opts);
  }
}

function compose(ctx, o, t) {
  const fams = [];
  composeCore(ctx, o, t, fams);
  return { families: mergeFamilies(fams) };
}

function templateAsset(def) {
  defineAsset({
    ...def, type: 'template', countsAsDetail: false,
    render: (ctx, o) => compose(ctx, o, o.t || 0),
  });
}

templateAsset({
  id: 'template.sideView', name: 'Side-view shot template', templateKind: 'sideView',
  description: 'Eye-level side view: full-frame set layer under a camera move, actors and props in 3 depth planes, effects, then screen-space overlays.',
  settings: ['t', 't0', 't1', 'camera', 'layers', 'overlays'],
  example: "drawAsset(ctx, 'template.sideView', { t, camera: { type: 'push', from: 1, to: 1.05 }, layers: [{ asset: 'set.garden.dry', opts: { overscan: 1.16 } }, { asset: 'action.walk', opts: { groundY: 800, scale: 2.4, dir: 1, startX: 400, endX: 1400, t0: 0, t1: 5 } }], overlays: [{ asset: 'overlay.labelPlate', opts: { x: 140, y: 120, title: 'new environments' } }] })",
  exampleOpts: { t: 0.6, t0: 0, t1: 4, camera: { type: 'push', from: 1.0, to: 1.05 }, layers: [{ asset: 'set.garden.dry', opts: { overscan: 1.16 } }, { asset: 'action.walk', opts: { groundY: 800, scale: 2.4, dir: 1, startX: 460, endX: 1380, t0: 0, t1: 4, seed: 3 } }, { asset: 'effect.motes', opts: { x: 420, y: 300, w: 1100, h: 480, count: 18 } }], overlays: [{ asset: 'overlay.labelPlate', opts: { x: 140, y: 120, w: 560, h: 96, title: 'new environments', sub: 'no massive floods' } }] },
  usedBy: ['S01', 'S04', 'S06', 'S23', 'S24', 'S41', 'S42', 'S43', 'S50', 'S51', 'S56', 'S100', 'S101'],
});
templateAsset({
  id: 'template.topDown', name: 'Top-down shot template', templateKind: 'topDown',
  description: 'Plan view: top-down set layer or map plate, top-down actors (raft, tiny streams, petri dish), effects and overlays.',
  settings: ['t', 't0', 't1', 'camera', 'layers', 'overlays'],
  example: "drawAsset(ctx, 'template.topDown', { t, camera: { type: 'push', from: 1, to: 1.04 }, layers: [{ asset: 'set.raft.waterTop', opts: { overscan: 1.1 } }, { asset: 'action.raft', opts: { x: 960, y: 560, scale: 1.6 } }] })",
  exampleOpts: { t: 0.6, t0: 0, t1: 4, camera: { type: 'push', from: 1.0, to: 1.04 }, layers: [{ asset: 'set.raft.waterTop', opts: { overscan: 1.1 } }, { asset: 'effect.ripples', opts: { x: 960, y: 560, r0: 220, r1: 420, count: 2, t: 0.5 } }, { asset: 'action.raft', opts: { x: 960, y: 560, scale: 1.5, cols: 6, rows: 4, queens: 3 } }, { asset: 'overlay.chip', opts: { x: 1280, y: 140, text: 'raft of linked workers', accent: '#6FD7D9' } }] },
  usedBy: ['S02', 'S08', 'S34', 'S35', 'S39', 'S52', 'S53', 'S54', 'S55'],
});
templateAsset({
  id: 'template.mapPlate', name: 'Map plate shot template', templateKind: 'mapPlate',
  description: 'Map shot: illustrative plate under a camera move, route/border/arrow overlays, marker flags and a label plate with illustrative footer.',
  settings: ['t', 't0', 't1', 'camera', 'layers', 'overlays'],
  example: "drawAsset(ctx, 'template.mapPlate', { t, camera: { type: 'pan', fromX: 80, toX: -80, scale: 1.1 }, layers: [{ asset: 'map.world', opts: { overscan: 1.16 } }, { asset: 'overlay.pathArc', opts: { color: PAL_overlay_color } }], overlays: [{ asset: 'overlay.footer', opts: { text: 'illustrative map' } }] })",
  exampleOpts: { t: 0.6, t0: 0, t1: 4, camera: { type: 'pan', fromX: 80, toX: -80, scale: 1.1 }, layers: [{ asset: 'map.world', opts: { overscan: 1.16 } }, { asset: 'overlay.pathArc', opts: { points: [[300, 760], [960, 220], [1600, 700]], color: '#6FD7D9', pulse: true, nodeDots: true } }], overlays: [{ asset: 'overlay.labelPlate', opts: { x: 140, y: 120, w: 600, h: 96, title: 'global spread', sub: 'illustrative routes, not traced' } }, { asset: 'overlay.footer', opts: { x: 960, y: 1020, text: 'illustrative · not traced' } }] },
  usedBy: ['S03', 'S09', 'S10', 'S14', 'S17', 'S19', 'S27', 'S36', 'S37', 'S40', 'S47', 'S48', 'S57', 'S58', 'S59', 'S60', 'S65', 'S66', 'S72', 'S103', 'S108', 'S109', 'S110'],
});
templateAsset({
  id: 'template.diagram', name: 'Diagram shot template', templateKind: 'diagram',
  description: 'Explanatory diagram: petrol or parchment diagram set, chart/meter/timeline/icon overlays and a concept label; conceptual items are labelled.',
  settings: ['t', 't0', 't1', 'camera', 'layers', 'overlays'],
  example: "drawAsset(ctx, 'template.diagram', { t, layers: [{ asset: 'set.title.backdrop', opts: {} }, { asset: 'overlay.chartBars', opts: { bars: [] } }], overlays: [] })",
  exampleOpts: { t: 0.6, t0: 0, t1: 4, camera: { type: 'handheldDrift', scale: 1.03 }, layers: [{ asset: 'set.title.backdrop', opts: { overscan: 1.06 } }, { asset: 'overlay.chartBars', opts: { x: 320, y: 280, w: 1280, h: 520, title: 'genetic diversity', bars: [{ label: 'normal population', value: 0.8 }, { label: 'mega colony', value: 0.1, accent: '#FFB03B', valueText: 'very low' }] } }], overlays: [{ asset: 'overlay.illustrativeTag', opts: { x: 96, y: 1004, text: 'conceptual diagram · illustrative' } }] },
  usedBy: ['S17', 'S19', 'S21', 'S59', 'S62', 'S63', 'S64', 'S69', 'S70', 'S73', 'S99', 'S102', 'S104', 'S106', 'S107', 'S109', 'S114', 'S116', 'S117', 'S118', 'S119', 'S120', 'S121', 'S144', 'S145', 'S146', 'S147', 'S157', 'S158'],
});
templateAsset({
  id: 'template.closeUp', name: 'Close-up shot template', templateKind: 'closeUp',
  description: 'Tight macro view: close set or backdrop, large-scale actors with full anatomy detail (LOD 2), shallow motes and one clear label.',
  settings: ['t', 't0', 't1', 'camera', 'layers', 'overlays'],
  example: "drawAsset(ctx, 'template.closeUp', { t, camera: { type: 'push', from: 1, to: 1.06 }, layers: [{ asset: 'set.pavement.wet', opts: { overscan: 1.16 } }, { asset: 'action.antennaTap', opts: { groundY: 780, scale: 3.0 } }], overlays: [{ asset: 'overlay.annotation', opts: { text: 'recognition is chemical' } }] })",
  exampleOpts: { t: 0.6, t0: 0, t1: 4, camera: { type: 'push', from: 1.0, to: 1.06 }, layers: [{ asset: 'set.pavement.wet', opts: { overscan: 1.16 } }, { asset: 'action.antennaTap', opts: { x: 960, groundY: 780, scale: 2.8, ring: true, seed: 5 } }, { asset: 'effect.motes', opts: { x: 500, y: 320, w: 920, h: 420, count: 14 } }], overlays: [{ asset: 'overlay.annotation', opts: { x: 960, y: 180, text: 'antennae tap: chemical recognition', sub: 'conceptual overlay', align: 'center' } }] },
  usedBy: ['S12', 'S61', 'S62', 'S63', 'S64', 'S80', 'S81', 'S101', 'S122', 'S126', 'S135', 'S137', 'S148', 'S159'],
});
templateAsset({
  id: 'template.splitCompare', name: 'Split comparison template', templateKind: 'splitCompare',
  description: 'Two-column comparison: left and right panels drawn from the same library with a divider and paired labels; used for match/mismatch, barcode and human-war vs ant-war contrasts.',
  settings: ['t', 't0', 't1', 'left', 'right', 'divider', 'overlays'],
  example: "drawAsset(ctx, 'template.splitCompare', { t, left: [{ asset: 'action.idle', opts: { x: 480, groundY: 800, scale: 2.2 } }], right: [{ asset: 'action.idle', opts: { x: 1440, groundY: 800, scale: 2.2, dir: -1 } }] })",
  exampleOpts: { t: 0.6, t0: 0, t1: 4, left: [{ asset: 'set.title.backdrop', opts: { overscan: 1.02 } }, { asset: 'action.idle', opts: { x: 480, groundY: 800, scale: 2.2, seed: 2 } }, { asset: 'overlay.barcode', opts: { x: 170, y: 300, w: 620, h: 120, pattern: 'main', label: 'barcode A' } }], right: [{ asset: 'set.title.backdrop', opts: { overscan: 1.02 } }, { asset: 'action.idle', opts: { x: 1440, groundY: 800, scale: 2.2, dir: -1, seed: 7 } }, { asset: 'overlay.barcode', opts: { x: 1130, y: 300, w: 620, h: 120, pattern: 'shifted', label: 'barcode B' } }], overlays: [{ asset: 'overlay.labelPlate', opts: { x: 720, y: 920, w: 480, h: 80, title: 'match = move on', sub: 'mismatch = attack' } }] },
  usedBy: ['S63', 'S64', 'S99', 'S105', 'S123', 'S144', 'S145', 'S150'],
});
templateAsset({
  id: 'template.specimenCard', name: 'Specimen card template', templateKind: 'specimenCard',
  description: 'Specimen presentation: petrol backdrop with rays, one large rig in a spotlight, specimen pin card and title lines.',
  settings: ['t', 't0', 't1', 'camera', 'layers', 'overlays'],
  example: "drawAsset(ctx, 'template.specimenCard', { t, camera: { type: 'push', from: 1, to: 1.03 }, layers: [{ asset: 'set.title.backdrop', opts: { overscan: 1.06 } }, { asset: 'character.worker.argentine', opts: { x: 960, groundY: 700, scale: 3.4, seed: 9 } }], overlays: [{ asset: 'overlay.titleCard', opts: { x: 140, y: 880, title: 'the Argentine ant', sub: 'Linepithema humile', kicker: 'species' } }] })",
  exampleOpts: { t: 0.6, t0: 0, t1: 4, camera: { type: 'push', from: 1.0, to: 1.03 }, layers: [{ asset: 'set.title.backdrop', opts: { overscan: 1.06 } }, { asset: 'character.worker.argentine', opts: { x: 960, groundY: 700, scale: 3.2, seed: 9, quality: 2, pose: { crouch: 1.8, lean: 0.12, mandible: 0.12 } } }, { asset: 'prop.specimenPin', opts: { x: 420, y: 760, scale: 1.6, line1: 'Linepithema humile', line2: 'worker · approx. 2.5 mm' } }], overlays: [{ asset: 'overlay.titleCard', opts: { x: 960, y: 200, title: 'THE COMBATANTS', sub: 'the Argentine ant', kicker: 'species card', align: 'center' } }] },
  usedBy: ['S26', 'S31', 'S49', 'S148', 'S159'],
});
templateAsset({
  id: 'template.crowdFront', name: 'Crowd / front-line template', templateKind: 'crowdFront',
  description: 'Wide crowd view: front-line pavement or garden set, frontLine/swarm/group actors in three depth planes, dust and motes, plates above.',
  settings: ['t', 't0', 't1', 'camera', 'layers', 'overlays'],
  example: "drawAsset(ctx, 'template.crowdFront', { t, camera: { type: 'track', fromX: -60, toX: 60, scale: 1.06 }, layers: [{ asset: 'set.pavement.frontLine', opts: { overscan: 1.14 } }, { asset: 'action.frontLine', opts: { x: 960, groundY: 800, scale: 1.8, perSide: 5, rows: 3 } }], overlays: [] })",
  exampleOpts: { t: 0.6, t0: 0, t1: 4, camera: { type: 'track', fromX: -60, toX: 60, scale: 1.06 }, layers: [{ asset: 'set.pavement.frontLine', opts: { overscan: 1.14 } }, { asset: 'action.frontLine', opts: { x: 960, groundY: 780, scale: 1.8, perSide: 5, rows: 3, line: true, seed: 4 } }, { asset: 'effect.dust', opts: { x: 340, y: 800, w: 1240, count: 10 } }, { asset: 'effect.motes', opts: { x: 420, y: 280, w: 1080, h: 460, count: 14 } }], overlays: [{ asset: 'overlay.labelPlate', opts: { x: 140, y: 120, w: 620, h: 96, title: 'the front line', sub: 'illustrative reconstruction' } }] },
  usedBy: ['S04', 'S06', 'S07', 'S15', 'S16', 'S20', 'S21', 'S22', 'S46', 'S74', 'S76', 'S77', 'S86', 'S90', 'S94', 'S100'],
});

module.exports = { compose, drawEntry };
