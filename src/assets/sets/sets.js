'use strict';
// Set assets (backgrounds with foreground, middle and background layers).
// Existing art builders in src/art and src/scenes are reused as native-resolution cached layers;
// missing sets are new procedural vector code. Every set returns visible detail families (fg/bg)
// counted by family for the v4 rule (>= 60 each, target up to 100, main subject excluded).
const { defineAsset } = require('../registry');
const { cachedLayer, drawLayer, layerDetails } = require('../layers');
const { PAL, rgba, mix } = require('../../art/palette');
const { clamp, lerp, easeInOut, TAU, makeRng } = require('../../engine/util');
const { makeGrainTile, roundRect } = require('../../engine/draw');
const art = {
  pavement: require('../../art/pavement'),
  m03: require('../../art/m03art'),
  m04: require('../../art/m04art'),
  m02maps: require('../../art/m02maps'),
  maps: require('../../art/maps'),
};

const W = 1920, H = 1080;

function wrapped(def, key, builder, cfg) {
  defineAsset({
    ...def, type: 'set', countsAsDetail: true,
    render: (ctx, o) => {
      // o.layer holds layer settings (cache key); o.x/y/scale/overscan/alpha are draw settings.
      const lcfg = (o && o.layer && typeof o.layer === 'object') ? o.layer : (cfg || {});
      const entry = cachedLayer(key, builder, lcfg);
      const d = layerDetails(entry);
      const b = entry.res.bankX !== undefined ? { bankX: entry.res.bankX, bankTop: entry.res.bankTop, riverY: entry.res.riverY, groundY: entry.res.groundY } : entry.res.groundY !== undefined ? { groundY: entry.res.groundY } : null;
      ctx.save();
      if (typeof o.x === 'number' || typeof o.y === 'number' || typeof o.scale === 'number') {
        ctx.translate(o.x || 0, o.y || 0); if (o.scale) { ctx.translate(W / 2, H / 2); ctx.scale(o.scale, o.scale); ctx.translate(-W / 2, -H / 2); }
      }
      drawLayer(ctx, entry.res.layer, { overscan: o.overscan || 1, alpha: o.alpha === undefined ? 1 : o.alpha });
      ctx.restore();
      return { families: d, guide: b, layer: entry.res.layer };
    },
  });
}

/* ---------------- existing art turned into set assets ---------------- */
wrapped({
  id: 'set.backyard.hoseLevel', name: 'Backyard at hose height', description: 'Warm backyard at garden-hose height: fence slats, hedge, grass blades, terracotta pot, hose coil, puddle, central leaf with dew beads and sun shaft (existing S01 layer reused).',
  settings: ['overscan', 'alpha', 'x', 'y', 'scale', 'tint'],
  example: "drawAsset(ctx, 'set.backyard.hoseLevel', {})",
  exampleOpts: {},
  usedBy: ['S01', 'S150', 'S151'],
}, 'set.backyard.hoseLevel', (env) => require('../../scenes/s01_backyard').build(env), {});

wrapped({
  id: 'set.pavement.wet', name: 'Wet cracked pavement (ant height)', description: 'Wet pavement slabs, cracks, chips, husks, grass, fence and low sun at ant height (existing buildPavement wet variant).',
  settings: ['overscan', 'alpha', 'x', 'y', 'scale', 'wet', 'landmark', 'seed'],
  example: "drawAsset(ctx, 'set.pavement.wet', { wet: true })",
  exampleOpts: { wet: true },
  usedBy: ['S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S11', 'S12', 'S13'],
}, 'set.pavement.wet', (env, cfg) => art.pavement.buildPavement(env, { ...cfg, wet: true }), { wet: true });

wrapped({
  id: 'set.pavement.frontLine', name: 'Front-line pavement with landmark', description: 'Dry cracked pavement front line with landmark pebble, grass tufts, husks, fence and low sun (existing buildPavement dry landmark variant).',
  settings: ['overscan', 'alpha', 'seed', 'landmark'],
  example: "drawAsset(ctx, 'set.pavement.frontLine', { landmark: true })",
  exampleOpts: {},
  usedBy: ['S15', 'S16', 'S18', 'S20', 'S21', 'S22', 'S76', 'S90', 'S100', 'S101'],
}, 'set.pavement.frontLine', (env, cfg) => art.pavement.buildPavement(env, { seed: 'frontline-v1', wet: false, sunX: 430, crack: [[60, 980], [420, 900], [760, 936], [1080, 860], [1420, 904], [1800, 820]], landmark: Array.isArray(cfg.landmark) ? cfg.landmark : [640, 806, 86, 52], ...(cfg.layer || {}) }), {});

wrapped({
  id: 'set.sidewalk.topDown', name: 'Suburban sidewalk top-down', description: 'Human-scale top-down slab: hose coil, terracotta pot, grass wedges, long crack, pebbles, husks, leaf, dandelion (existing S08 layer reused).',
  settings: ['overscan', 'alpha', 'x', 'y', 'scale'],
  example: "drawAsset(ctx, 'set.sidewalk.topDown', {})",
  exampleOpts: {},
  usedBy: ['S08', 'S95', 'S96', 'S97', 'S98', 'S99', 'S110'],
}, 'set.sidewalk.topDown', (env) => require('../../scenes/s08_sidewalk').build(env), {});

wrapped({
  id: 'set.garden.calm', name: 'Calm sunny garden soil', description: 'Sunny garden floor with sky bands, soft clouds, distant hills, soil strata, pebbles, crumbs, grass tufts and leaf litter (existing buildGarden layer).',
  settings: ['overscan', 'alpha', 'seed', 'groundY'],
  example: "drawAsset(ctx, 'set.garden.calm', { seed: 'm03-garden-v1' })",
  exampleOpts: { seed: 'm03-garden-v1' },
  usedBy: ['S23', 'S24', 'S25', 'S32', 'S33', 'S41', 'S42', '43'],
}, 'set.garden.calm', (env, cfg) => art.m03.buildGarden(env, { ...cfg, seed: cfg.seed || 'm03-garden-v1', groundY: cfg.groundY || 800 }), {});

wrapped({
  id: 'set.garden.dry', name: 'Dry sunlit garden', description: 'Dry sunny garden floor with cracked soil, warm sky, distant dry hills, sparse grass; no rain or flood (existing buildGarden dry variant).',
  settings: ['overscan', 'alpha', 'seed', 'groundY'],
  example: "drawAsset(ctx, 'set.garden.dry', { seed: 'm04-dry-garden' })",
  exampleOpts: { seed: 'm04-dry-garden' },
  usedBy: ['S41', 'S42', 'S43', 'S44', 'S45', 'S46', 'S50', 'S51', 'S56', 'S100'],
}, 'set.garden.dry', (env, cfg) => art.m03.buildGarden(env, { ...cfg, seed: cfg.seed || 'm04-dry-garden', groundY: cfg.groundY || 812 }), { seed: 'm04-dry-garden' });

wrapped({
  id: 'set.riverbank.storm', name: 'Storm riverbank cross-section', description: 'Storm sky and rain bands over a soil cross-section with nest chambers, roots, pebbles and a swollen river at right (existing buildFlood layer).',
  settings: ['overscan', 'alpha', 'seed', 'bankX', 'bankTop', 'riverY'],
  example: "drawAsset(ctx, 'set.riverbank.storm', {})",
  exampleOpts: {},
  usedBy: ['S28', 'S29'],
}, 'set.riverbank.storm', (env, cfg) => art.m03.buildFlood(env, cfg), {});

wrapped({
  id: 'set.riverbank.flood', name: 'Flooded riverbank cross-section', description: 'Same riverbank cross-section with a higher river stage and darker storm light (existing buildFlood layer, flood seed).',
  settings: ['overscan', 'alpha', 'seed', 'riverY'],
  example: "drawAsset(ctx, 'set.riverbank.flood', { seed: 'm03-bank-flood', riverY: 620 })",
  exampleOpts: { seed: 'm03-bank-flood', riverY: 620 },
  usedBy: ['S29', 'S30', 'S33'],
}, 'set.riverbank.flood', (env, cfg) => art.m03.buildFlood(env, { ...cfg, seed: cfg.seed || 'm03-bank-flood', riverY: cfg.riverY || 620 }), { seed: 'm03-bank-flood', riverY: 620 });

wrapped({
  id: 'set.raft.waterTop', name: 'Top-down dark water (raft)', description: 'Top-down deep water with caustic lines, ripples, floating leaf bits and debris for the living raft (existing buildRaftWater layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.raft.waterTop', {})",
  exampleOpts: {},
  usedBy: ['S33', 'S34', 'S35'],
}, 'set.raft.waterTop', (env) => art.m03.buildRaftWater(env), {});

wrapped({
  id: 'set.cargo.hold', name: 'Cargo ship hold', description: 'Timber cargo hold cross-section: hull ribs, plank floor, lantern light, porthole, cargo crates and rope (existing buildHold layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.cargo.hold', {})",
  exampleOpts: {},
  usedBy: ['S38', 'S39'],
}, 'set.cargo.hold', (env) => art.m04.buildHold(env), {});

wrapped({
  id: 'set.southAmerica.basin', name: 'South America / Paraná basin chart', description: 'Illustrative parchment chart of South America with Paraná drainage basin hatching, ocean, rivers and labels (existing buildSouthAmerica layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.southAmerica.basin', {})",
  exampleOpts: {},
  usedBy: ['S27', 'S36'],
}, 'set.southAmerica.basin', (env) => art.m03.buildSouthAmerica(env), {});

wrapped({
  id: 'set.title.backdrop', name: 'Petrol title backdrop', description: 'Dark petrol title backdrop with gold rays, specks and vignette for specimen cards and title beats (existing buildTitleBackdrop layer).',
  settings: ['overscan', 'alpha', 'seed'],
  example: "drawAsset(ctx, 'set.title.backdrop', { seed: 'm03-title-v1' })",
  exampleOpts: { seed: 'm03-title-v1' },
  usedBy: ['S26', 'S31'],
}, 'set.title.backdrop', (env, cfg) => art.m03.buildTitleBackdrop(env, cfg.seed || 'm03-title-v1'), { seed: 'm03-title-v1' });

/* ---------------- new procedural sets ---------------- */

// Puddle surface seen from above during the drop camera dive (new).
function buildPuddle(env, cfg) {
  const layer = env.createCanvas(3840, 2160), g = layer.getContext('2d'), tracker = env.tracker;
  g.save(); g.scale(2, 2);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3A5A52'); bg.addColorStop(0.45, '#6E8A66'); bg.addColorStop(1, '#203E3C');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 17), 'repeat');
  g.save(); g.globalAlpha = 0.4; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore(); tracker.add('bg', 'water_grain');
  // sky reflection bands
  for (let i = 0; i < 7; i++) { g.fillStyle = rgba(i % 2 ? '#F2DCA8' : '#D8C48E', 0.2); g.beginPath(); g.ellipse(W / 2 + Math.sin(i) * 240, 120 + i * 130, 900, 40 + i * 8, 0, 0, TAU); g.fill(); tracker.add('bg', 'reflection_band'); }
  // submerged grit
  const rng = makeRng('puddle');
  for (let i = 0; i < 42; i++) { g.fillStyle = rgba('#1A2E28', 0.35); g.beginPath(); g.arc(rng.range(60, W - 60), rng.range(60, H - 60), rng.range(3, 9), 0, TAU); g.fill(); tracker.add('bg', 'submerged_grit'); }
  // grass blade tips crossing the surface
  for (let i = 0; i < 26; i++) {
    const bx = rng.range(0, W), by = rng.chance(0.5) ? rng.range(-10, 130) : rng.range(H - 130, H + 10);
    g.strokeStyle = i % 2 ? PAL.leaf : PAL.leafDark; g.lineWidth = rng.range(5, 11); g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + rng.range(-40, 40), by + (by < H / 2 ? 90 : -90), bx + rng.range(-70, 70), by + (by < H / 2 ? 150 : -150)); g.stroke(); tracker.add('fg', 'grass_blades');
  }
  // surface scum flecks and pollen ring
  for (let i = 0; i < 30; i++) { g.fillStyle = rgba(PAL.goldPale, 0.4); g.beginPath(); g.ellipse(rng.range(80, W - 80), rng.range(80, H - 80), rng.range(4, 12), rng.range(2, 5), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('fg', 'surface_flecks'); }
  g.restore();
  return { layer };
}
wrapped({
  id: 'set.puddle.surface', name: 'Puddle surface (overhead)', description: 'Puddle surface seen from above: sky reflection bands, submerged grit, grass tips crossing the surface, scum flecks; used with the dive transition and ripples.',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.puddle.surface', {})",
  exampleOpts: {},
  usedBy: ['S02', 'S151'],
}, 'set.puddle.surface', buildPuddle, {});

// High-water flood plain with sign post area and last grass tips (new, procedural).
function buildHighWater(env) {
  const layer = env.createCanvas(3840, 2160), g = layer.getContext('2d'), tracker = env.tracker, rng = makeRng('highwater');
  g.save(); g.scale(2, 2);
  const sky = g.createLinearGradient(0, 0, 0, 360); sky.addColorStop(0, '#3F5459'); sky.addColorStop(0.6, '#7E8C7A'); sky.addColorStop(1, '#D8BD8C');
  g.fillStyle = sky; g.fillRect(0, 0, W, 360);
  for (let i = 0; i < 6; i++) { g.fillStyle = rgba('#F5DFAC', 0.22); g.beginPath(); g.ellipse(rng.range(120, W - 120), rng.range(50, 250), rng.range(140, 280), rng.range(30, 54), 0, 0, TAU); g.fill(); tracker.add('bg', 'storm_clouds'); }
  // distant tree line
  g.fillStyle = '#31463B';
  for (let i = 0; i < 16; i++) { const tx = 30 + i * 122 + rng.range(-20, 20), th = rng.range(90, 170); g.beginPath(); g.ellipse(tx, 350 - th * 0.4, 58, th, 0, 0, TAU); g.fill(); tracker.add('bg', 'tree_line'); }
  g.fillStyle = rgba('#0D2930', 0.25); g.fillRect(0, 330, W, 60);
  // water body
  const wg = g.createLinearGradient(0, 360, 0, H); wg.addColorStop(0, '#4C7E7A'); wg.addColorStop(0.3, '#2F6068'); wg.addColorStop(1, '#123840');
  g.fillStyle = wg; g.fillRect(0, 360, W, H - 360);
  for (let i = 0; i < 40; i++) {
    const wy = 390 + i * 17, x0 = rng.range(0, W - 120), wl = rng.range(50, 190);
    g.strokeStyle = rgba(i % 2 ? '#BFE0DC' : '#0D2930', 0.22); g.lineWidth = rng.range(2, 4);
    g.beginPath(); g.moveTo(x0, wy); g.quadraticCurveTo(x0 + wl / 2, wy - 7, x0 + wl, wy); g.stroke();
    if (i < 14) tracker.add('bg', 'water_ripple');
  }
  // floating debris: twigs, leaves, husks
  for (let i = 0; i < 32; i++) {
    const dx = rng.range(60, W - 60), dy = rng.range(400, H - 80), rot = rng.range(-0.5, 0.5);
    g.save(); g.translate(dx, dy); g.rotate(rot);
    if (i % 3 === 0) { g.strokeStyle = '#7A5A38'; g.lineWidth = 5; g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 2); g.stroke(); }
    else { g.fillStyle = i % 2 ? rgba(PAL.leafDark, 0.9) : rgba(PAL.clay, 0.8); g.beginPath(); g.ellipse(0, 0, 18, 8, 0, 0, TAU); g.fill(); }
    g.restore(); tracker.add('fg', 'floating_debris');
  }
  // emergent grass tips (last high ground)
  for (let i = 0; i < 22; i++) {
    const bx = 80 + i * 86 + rng.range(-20, 20), by = 700 + (i % 4) * 70;
    g.strokeStyle = i % 2 ? PAL.leaf : PAL.leafLight; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx, by + 20); g.quadraticCurveTo(bx + 14, by - 40, bx + rng.range(-18, 24), by - 96); g.stroke();
    g.fillStyle = rgba(PAL.gold, 0.7); g.beginPath(); g.ellipse(bx, by + 26, 20, 6, 0, 0, TAU); g.fill();
    tracker.add('fg', 'grass_tips');
  }
  // foreground water highlights
  for (let i = 0; i < 12; i++) { g.fillStyle = rgba(PAL.goldPale, 0.25); g.beginPath(); g.ellipse(rng.range(100, W - 100), rng.range(820, H - 60), rng.range(40, 110), rng.range(5, 12), 0, 0, TAU); g.fill(); tracker.add('fg', 'water_glints'); }
  g.restore();
  return { layer };
}
wrapped({
  id: 'set.flood.highWater', name: 'High-water flood plain', description: 'Flooded plain under a storm sky: tree line, rippled water body, floating twigs and leaves, emergent grass tips and glints (new procedural).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.flood.highWater', {})",
  exampleOpts: {},
  usedBy: ['S30'],
}, 'set.flood.highWater', buildHighWater, {});

// Petri dish on garden soil (new procedural, uses the dish props).
function buildDishSet(env) {
  const layer = env.createCanvas(3840, 2160), g = layer.getContext('2d'), tracker = env.tracker, rng = makeRng('dishset');
  g.save(); g.scale(2, 2);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#D8BF8E'); bg.addColorStop(0.5, '#B79A6C'); bg.addColorStop(1, '#7E6644');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 41), 'repeat');
  g.save(); g.globalAlpha = 0.45; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore(); tracker.add('bg', 'soil_grain');
  // out-of-focus soil families around the dish
  for (let i = 0; i < 26; i++) { g.fillStyle = rgba('#5A4630', 0.35); g.beginPath(); g.ellipse(rng.range(40, W - 40), rng.range(40, H - 40), rng.range(8, 26), rng.range(5, 14), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'soil_granules'); }
  for (let i = 0; i < 18; i++) { g.strokeStyle = rgba(PAL.leafDark, 0.4); g.lineWidth = 4; const bx = rng.range(40, W - 40), by = rng.range(40, H - 40); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + rng.range(-26, 26), by - rng.range(18, 48)); g.stroke(); tracker.add('bg', 'moss_sprigs'); }
  for (let i = 0; i < 20; i++) { g.fillStyle = rgba(PAL.clayDark, 0.45); g.beginPath(); g.arc(rng.range(60, W - 60), rng.range(60, H - 60), rng.range(3, 8), 0, TAU); g.fill(); tracker.add('bg', 'grit_specks'); }
  // light shaft and bench shadow
  const lg = g.createLinearGradient(0, 0, W, H); lg.addColorStop(0, 'rgba(255,224,160,0.25)'); lg.addColorStop(0.5, 'rgba(255,224,160,0)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H); tracker.add('bg', 'light_shaft');
  g.restore();
  return { layer };
}
wrapped({
  id: 'set.garden.dish', name: 'Garden soil around petri dish', description: 'Top-down garden soil around the petri dish: soil grain, granules, moss sprigs, grit specks, warm light shaft (new procedural). Dish drawn by prop.petriDish.',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.garden.dish', {})",
  exampleOpts: {},
  usedBy: ['S52', 'S53', 'S54', 'S55'],
}, 'set.garden.dish', buildDishSet, {});

// Field lab bench with tray (new procedural).
function buildLabBench(env) {
  const layer = env.createCanvas(3840, 2160), g = layer.getContext('2d'), tracker = env.tracker, rng = makeRng('labbench');
  g.save(); g.scale(2, 2);
  const sky = g.createLinearGradient(0, 0, 0, 380); sky.addColorStop(0, '#F1D8A4'); sky.addColorStop(1, '#D8BF8E');
  g.fillStyle = sky; g.fillRect(0, 0, W, 380);
  for (let i = 0; i < 7; i++) { g.fillStyle = rgba(PAL.leafDeep, 0.25); g.beginPath(); g.ellipse(120 + i * 280 + rng.range(-40, 40), 160 + rng.range(-50, 60), rng.range(120, 190), rng.range(70, 120), 0, 0, TAU); g.fill(); tracker.add('bg', 'hedge_mass'); }
  // bench top
  const bgc = g.createLinearGradient(0, 380, 0, H); bgc.addColorStop(0, '#A97A48'); bgc.addColorStop(0.5, '#8A5F36'); bgc.addColorStop(1, '#5E3F24');
  g.fillStyle = bgc; g.fillRect(0, 480, W, H - 480);
  for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(58,41,23,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 500 + i * 66); g.lineTo(W, 498 + i * 66); g.stroke(); tracker.add('bg', 'bench_planks'); }
  // grain lines
  for (let i = 0; i < 24; i++) { const gy = 520 + (i % 8) * 66 + rng.range(-8, 8); g.strokeStyle = 'rgba(58,41,23,0.25)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(rng.range(0, 1500), gy); g.quadraticCurveTo(rng.range(300, 1500), gy + rng.range(-4, 4), rng.range(600, 1800), gy); g.stroke(); tracker.add('bg', 'wood_grain'); }
  // window/garden edge above the bench
  for (let i = 0; i < 24; i++) { const bx = 30 + i * 82 + rng.range(-20, 20), by = 400 + rng.range(-30, 60); g.strokeStyle = i % 2 ? PAL.leaf : PAL.leafDark; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by + 70); g.quadraticCurveTo(bx + 12, by, bx + rng.range(-20, 20), by - 60); g.stroke(); tracker.add('bg', 'grass_edge'); }
  // field tray (shallow wooden tray with rim and corner braces)
  g.save(); g.translate(960, 760);
  g.fillStyle = 'rgba(7,26,31,0.35)'; roundRect(g, -700, -190, 1440, 440, 26); g.fill();
  const tg = g.createLinearGradient(0, -210, 0, 230); tg.addColorStop(0, '#C79A5E'); tg.addColorStop(1, '#8A5F36');
  g.fillStyle = tg; roundRect(g, -720, -220, 1440, 440, 26); g.fill(); g.strokeStyle = '#3A2917'; g.lineWidth = 6; g.stroke();
  g.fillStyle = 'rgba(13,41,48,0.28)'; roundRect(g, -670, -172, 1340, 344, 16); g.fill();
  g.strokeStyle = 'rgba(58,41,23,0.45)'; g.lineWidth = 3; g.strokeRect(-640, -146, 1280, 292);
  for (let i = 0; i < 12; i++) { const hx = 60 + i * 100; g.fillStyle = 'rgba(58,41,23,0.35)'; g.beginPath(); g.ellipse(hx, -168, 14, 5, 0, 0, TAU); g.fill(); }
  g.restore(); tracker.add('fg', 'field_tray');
  // notebook, pencil, magnifier, vial rack, labels
  g.save(); g.translate(250, 860); g.rotate(-0.08);
  g.fillStyle = PAL.parchment; roundRect(g, -120, -150, 240, 300, 10); g.fill(); g.strokeStyle = PAL.clayDark; g.lineWidth = 4; g.stroke();
  g.strokeStyle = rgba(PAL.inkSoft, 0.4); g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-96, -116 + i * 28); g.lineTo(86, -116 + i * 28); g.stroke(); }
  g.fillStyle = PAL.clay; roundRect(g, 118, -8, 22, 180, 6); g.fill(); g.fillStyle = PAL.parchment; g.beginPath(); g.moveTo(118, 172); g.lineTo(129, 196); g.lineTo(140, 172); g.closePath(); g.fill();
  g.restore(); tracker.add('fg', 'notebook'); tracker.add('fg', 'pencil');
  g.save(); g.translate(1680, 880);
  g.fillStyle = '#C9973F'; g.beginPath(); g.arc(0, 0, 74, 0, TAU); g.fill(); g.strokeStyle = '#3D2A12'; g.lineWidth = 8; g.stroke();
  g.fillStyle = 'rgba(226,238,232,0.55)'; g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 44, -2.4, -1.4); g.stroke();
  g.fillStyle = '#6B4A2B'; roundRect(g, 58, -14, 120, 28, 12); g.fill(); g.strokeStyle = '#3A2917'; g.lineWidth = 3; g.stroke();
  g.restore(); tracker.add('fg', 'magnifier');
  g.restore();
  return { layer };
}
wrapped({
  id: 'set.lab.bench', name: 'Garden bench with field tray', description: 'Garden bench top with hedge and grass edge behind, wooden field tray with rim and braces, notebook, pencil, magnifier (new procedural). Sample tubes are prop.sampleTube.',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.lab.bench', {})",
  exampleOpts: {},
  usedBy: ['S49'],
}, 'set.lab.bench', buildLabBench, {});

// Root chamber cross-section (new procedural).
function buildRootChamber(env) {
  const layer = env.createCanvas(3840, 2160), g = layer.getContext('2d'), tracker = env.tracker, rng = makeRng('rootchamber');
  g.save(); g.scale(2, 2);
  const soil = g.createLinearGradient(0, 0, 0, H); soil.addColorStop(0, '#6B4A2C'); soil.addColorStop(0.5, '#4C3320'); soil.addColorStop(1, '#2C1D12');
  g.fillStyle = soil; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 57), 'repeat');
  g.save(); g.globalAlpha = 0.5; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore(); tracker.add('bg', 'soil_grain');
  // strata
  for (let i = 0; i < 8; i++) { const y = 90 + i * 124; g.strokeStyle = rgba(i % 2 ? '#2A1B12' : '#8A6238', 0.45); g.lineWidth = 6 + (i % 3) * 3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 120) g.lineTo(x, y + Math.sin(x * 0.004 + i) * 22); g.stroke(); tracker.add('bg', 'soil_strata'); }
  // pebbles in soil
  for (let i = 0; i < 34; i++) { const px = rng.range(40, W - 40), py = rng.range(50, H - 50), pr = rng.range(6, 20); g.fillStyle = i % 2 ? rgba('#C9B48C', 0.55) : rgba('#8A7450', 0.6); g.beginPath(); g.ellipse(px, py, pr, pr * 0.7, rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'pebbles'); }
  // root fibres
  for (let i = 0; i < 26; i++) {
    const rx = rng.range(40, W - 40), ry = rng.range(20, 420), len = rng.range(90, 320);
    g.strokeStyle = rgba(PAL.parchmentDim, 0.4); g.lineWidth = rng.range(3, 7); g.lineCap = 'round';
    g.beginPath(); g.moveTo(rx, ry); g.bezierCurveTo(rx + rng.range(-50, 50), ry + len * 0.3, rx + rng.range(-70, 70), ry + len * 0.7, rx + rng.range(-90, 90), ry + len); g.stroke(); tracker.add('fg', 'root_fibres');
  }
  // chamber cavity with warm glow
  const cg = g.createRadialGradient(960, 640, 40, 960, 640, 560);
  cg.addColorStop(0, 'rgba(255,188,83,0.34)'); cg.addColorStop(0.5, 'rgba(189,89,51,0.25)'); cg.addColorStop(1, 'rgba(13,41,48,0)');
  g.fillStyle = cg; g.beginPath(); g.ellipse(960, 640, 560, 300, 0, 0, TAU); g.fill();
  const cav = g.createRadialGradient(960, 600, 60, 960, 640, 480);
  cav.addColorStop(0, '#3A2617'); cav.addColorStop(0.7, '#1B120C'); cav.addColorStop(1, '#0C181A');
  g.fillStyle = cav; g.beginPath(); g.ellipse(960, 640, 470, 250, 0, 0, TAU); g.fill();
  g.strokeStyle = rgba(PAL.gold, 0.35); g.lineWidth = 7; g.stroke();
  // buried root nodules, leaf fragments, mineral veins and extra pebbles in the soil (bg)
  for (let i = 0; i < 10; i++) { const nx = rng.range(80, W - 80), ny = rng.range(60, H - 80), nr = rng.range(7, 15); g.fillStyle = rgba('#D8C49A', 0.5); g.beginPath(); g.ellipse(nx, ny, nr, nr * 0.7, rng.range(0, 3), 0, TAU); g.fill(); g.strokeStyle = 'rgba(42,27,18,0.4)'; g.lineWidth = 2; g.stroke(); tracker.add('bg', 'root_nodules'); }
  for (let i = 0; i < 8; i++) { const lx = rng.range(100, W - 100), ly = rng.range(100, H - 100); g.save(); g.translate(lx, ly); g.rotate(rng.range(-0.8, 0.8)); g.fillStyle = rgba(PAL.leafDark, 0.45); g.beginPath(); g.ellipse(0, 0, rng.range(18, 36), rng.range(6, 11), 0, 0, TAU); g.fill(); g.restore(); tracker.add('bg', 'buried_leaf_fragments'); }
  for (let i = 0; i < 6; i++) { const vx = rng.range(60, W - 160), vy = rng.range(120, H - 120); g.strokeStyle = rgba('#E2D2AC', 0.3); g.lineWidth = rng.range(4, 8); g.beginPath(); g.moveTo(vx, vy); g.quadraticCurveTo(vx + 80, vy + rng.range(-30, 30), vx + rng.range(140, 260), vy + rng.range(-40, 40)); g.stroke(); tracker.add('bg', 'mineral_veins'); }
  for (let i = 0; i < 14; i++) { const px = rng.range(40, W - 40), py = rng.range(60, H - 60), pr = rng.range(6, 16); g.fillStyle = i % 2 ? rgba('#D8C8A4', 0.5) : rgba('#7E6C4C', 0.55); g.beginPath(); g.ellipse(px, py, pr, pr * 0.65, rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'pebbles'); }
  // chamber wall pebbles, hanging root tips and tunnel-mouth roots (fg)
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; const px = 960 + Math.cos(a) * 470, py = 640 + Math.sin(a) * 250; g.fillStyle = rgba('#B7A27A', 0.65); g.beginPath(); g.ellipse(px, py, rng.range(8, 15), rng.range(5, 9), a, 0, TAU); g.fill(); tracker.add('fg', 'chamber_wall_pebbles'); }
  for (let i = 0; i < 10; i++) { const hx = 620 + i * 72 + rng.range(-16, 16), hy = 390 + rng.range(-18, 24), hl = rng.range(46, 110); g.strokeStyle = rgba(PAL.parchmentDim, 0.6); g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + rng.range(-14, 14), hy + hl * 0.5, hx + rng.range(-20, 20), hy + hl); g.stroke(); tracker.add('fg', 'hanging_root_tips'); }
  for (let i = 0; i < 6; i++) { const tx = i < 3 ? 230 + rng.range(-40, 40) : 1700 + rng.range(-40, 40); const ty = 690 + rng.range(-20, 24); g.strokeStyle = rgba(PAL.parchmentDim, 0.55); g.lineWidth = 3.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + rng.range(-18, 18), ty - 26, tx + rng.range(-26, 26), ty - rng.range(42, 70)); g.stroke(); tracker.add('fg', 'tunnel_roots'); }
  // chamber floor crumb mound and debris
  for (let i = 0; i < 24; i++) { const px = 560 + rng() * 800, py = 860 + rng() * 26; g.fillStyle = rgba('#C9A76B', 0.6); g.beginPath(); g.ellipse(px, py, rng.range(4, 12), rng.range(3, 6), 0, 0, TAU); g.fill(); if (i < 14) tracker.add('fg', 'chamber_crumbs'); }
  // side tunnels
  g.fillStyle = '#1A110C'; g.beginPath(); g.ellipse(230, 700, 150, 70, -0.4, 0, TAU); g.fill(); tracker.add('fg', 'tunnel');
  g.beginPath(); g.ellipse(1700, 720, 160, 72, 0.35, 0, TAU); g.fill(); tracker.add('fg', 'tunnel');
  g.restore();
  return { layer };
}
wrapped({
  id: 'set.root.chamber', name: 'Root chamber cross-section', description: 'Underground soil cross-section with strata, pebbles, root fibres, warm-lit queen chamber, chamber floor crumbs and side tunnels (new procedural).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.root.chamber', {})",
  exampleOpts: {},
  usedBy: ['S45', 'S104'],
}, 'set.root.chamber', buildRootChamber, {});

// Leaf underside / orchard canopy (new procedural).
function buildLeafUnderside(env) {
  const layer = env.createCanvas(3840, 2160), g = layer.getContext('2d'), tracker = env.tracker, rng = makeRng('leafunderside');
  g.save(); g.scale(2, 2);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#DCE6B8'); bg.addColorStop(0.35, '#9DBB8A'); bg.addColorStop(1, '#55755A');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 67), 'repeat');
  g.save(); g.globalAlpha = 0.35; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore(); tracker.add('bg', 'leaf_grain');
  // canopy gaps and distant light
  for (let i = 0; i < 9; i++) { g.fillStyle = rgba(PAL.goldPale, 0.28); g.beginPath(); g.ellipse(rng.range(120, W - 120), rng.range(80, 380), rng.range(90, 210), rng.range(40, 90), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'canopy_light'); }
  // background canopy: shadow leaves, twig silhouettes, hanging leaf tips, bokeh discs, small gaps (bg)
  for (let i = 0; i < 16; i++) { const lx = rng.range(60, W - 60), ly = rng.range(40, 380); g.save(); g.translate(lx, ly); g.rotate(rng.range(-0.7, 0.7)); g.fillStyle = rgba(i % 2 ? '#6E8C62' : '#58755A', 0.5); g.beginPath(); g.ellipse(0, 0, rng.range(56, 130), rng.range(20, 46), 0, 0, TAU); g.fill(); g.restore(); tracker.add('bg', 'background_leaves'); }
  for (let i = 0; i < 8; i++) { const tx = rng.range(80, W - 120), ty = rng.range(30, 320); g.strokeStyle = rgba('#5E4A30', 0.45); g.lineWidth = rng.range(4, 8); g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + 90, ty + rng.range(-24, 24), tx + rng.range(160, 260), ty + rng.range(-36, 36)); g.stroke(); tracker.add('bg', 'canopy_twigs'); }
  for (let i = 0; i < 6; i++) { const hx = rng.range(80, W - 80), hy = rng.range(20, 200); g.fillStyle = rgba('#4F6E52', 0.55); g.beginPath(); g.ellipse(hx, hy, rng.range(18, 34), rng.range(44, 80), rng.range(-0.3, 0.3), 0, TAU); g.fill(); tracker.add('bg', 'hanging_leaves'); }
  for (let i = 0; i < 8; i++) { g.fillStyle = rgba(PAL.goldPale, 0.16); g.beginPath(); g.arc(rng.range(100, W - 100), rng.range(60, 360), rng.range(18, 46), 0, TAU); g.fill(); tracker.add('bg', 'bokeh_discs'); }
  for (let i = 0; i < 12; i++) { g.fillStyle = rgba('#F6E7BC', 0.22); g.beginPath(); g.ellipse(rng.range(100, W - 100), rng.range(50, 340), rng.range(26, 60), rng.range(12, 24), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'canopy_gaps'); }
  // main leaf blade underside (big, filling lower frame)
  g.save(); g.translate(960, 700); g.rotate(-0.06);
  const leaf = g.createLinearGradient(0, -460, 0, 340); leaf.addColorStop(0, '#A9C48E'); leaf.addColorStop(0.55, '#7FA070'); leaf.addColorStop(1, '#4F6E52');
  g.fillStyle = leaf; g.beginPath(); g.moveTo(-980, 120); g.bezierCurveTo(-700, -420, 500, -460, 980, 40); g.bezierCurveTo(560, 360, -520, 400, -980, 120); g.closePath(); g.fill();
  g.strokeStyle = PAL.leafDeep; g.lineWidth = 7; g.stroke();
  // midrib and side veins
  g.strokeStyle = rgba(PAL.leafDeep, 0.8); g.lineWidth = 9; g.beginPath(); g.moveTo(-960, 110); g.quadraticCurveTo(0, 0, 968, 36); g.stroke(); tracker.add('fg', 'midrib');
  for (let i = 0; i < 22; i++) {
    const u = i / 21, vx = -900 + u * 1780, vy = 96 - u * 60, up = -Math.sin(u * Math.PI) * 300 - 60, dn = Math.sin(u * Math.PI) * 240 + 40;
    g.strokeStyle = rgba(PAL.leafDeep, 0.5); g.lineWidth = 4;
    g.beginPath(); g.moveTo(vx, vy); g.quadraticCurveTo(vx + 40, vy + up * 0.5, vx + 90, vy + up); g.stroke();
    g.beginPath(); g.moveTo(vx, vy); g.quadraticCurveTo(vx + 40, vy + dn * 0.5, vx + 90, vy + dn); g.stroke();
    tracker.add('fg', 'leaf_veins');
  }
  // fine hairs along the underside veins
  for (let i = 0; i < 40; i++) {
    const hx = rng.range(-860, 880), hy = rng.range(-140, 240);
    g.strokeStyle = rgba(PAL.white, 0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + rng.range(-8, 8), hy - rng.range(10, 24)); g.stroke();
    if (i < 34) tracker.add('fg', 'leaf_hairs');
  }
  // fine teeth along the leaf margin (fg)
  for (let i = 0; i < 5; i++) { const u = 0.12 + i * 0.18, mx = -900 + u * 1780, my = 120 - Math.sin(u * Math.PI) * 250 - 90; g.fillStyle = rgba('#6E8C62', 0.75); g.beginPath(); g.moveTo(mx - 20, my + 20); g.lineTo(mx + 4, my - 16); g.lineTo(mx + 22, my + 18); g.closePath(); g.fill(); tracker.add('fg', 'margin_teeth'); }
  // stem at left
  g.strokeStyle = '#6C8A5A'; g.lineWidth = 40; g.lineCap = 'round'; g.beginPath(); g.moveTo(-980, 130); g.quadraticCurveTo(-1120, 200, -1240, 340); g.stroke(); tracker.add('fg', 'stem');
  g.restore();
  g.restore();
  return { layer };
}
wrapped({
  id: 'set.orchard.leafUnderside', name: 'Leaf underside (orchard canopy)', description: 'Orchard leaf underside: canopy light gaps, large pale leaf blade with midrib, 44 side veins, fine hairs, stem (new procedural).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.orchard.leafUnderside', {})",
  exampleOpts: {},
  usedBy: ['S122', 'S123', 'S124', 'S125', 'S126', 'S127', 'S128', 'S129', 'S130', 'S131'],
}, 'set.orchard.leafUnderside', buildLeafUnderside, {});

// Dry chaparral / Lake Hodges ground (new procedural).
function buildChaparral(env) {
  const layer = env.createCanvas(3840, 2160), g = layer.getContext('2d'), tracker = env.tracker, rng = makeRng('chaparral');
  g.save(); g.scale(2, 2);
  const sky = g.createLinearGradient(0, 0, 0, 420); sky.addColorStop(0, '#F6DCA8'); sky.addColorStop(0.6, '#EFD3A0'); sky.addColorStop(1, '#DCC08C');
  g.fillStyle = sky; g.fillRect(0, 0, W, 420);
  for (let i = 0; i < 6; i++) { g.fillStyle = rgba('#FFF2D2', 0.35); g.beginPath(); g.ellipse(rng.range(150, W - 150), rng.range(40, 230), rng.range(120, 240), rng.range(22, 44), 0, 0, TAU); g.fill(); tracker.add('bg', 'soft_clouds'); }
  // distant chaparral hills
  for (let b = 0; b < 3; b++) {
    g.fillStyle = ['#B9A274', '#A89165', '#8C7A52'][b]; g.beginPath(); g.moveTo(0, 460 + b * 34);
    for (let x = 0; x <= W; x += 60) g.lineTo(x, 400 + b * 34 + Math.sin(x * 0.004 + b * 1.7) * 26);
    g.lineTo(W, 520 + b * 30); g.lineTo(0, 520 + b * 30); g.closePath(); g.fill(); tracker.add('bg', 'hills');
  }
  // distant scrub silhouettes, horizon rocks, dry stalks and erosion lines on the hills (bg)
  for (let i = 0; i < 10; i++) { const sx = 80 + i * 176 + rng.range(-30, 30), sy = 470 + rng.range(-14, 20); for (let k = 0; k < 4; k++) { g.fillStyle = i % 2 ? '#7E7450' : '#6B6344'; g.beginPath(); g.ellipse(sx + (k - 1.5) * 16, sy - k * 4, 24, 12, 0.15, 0, TAU); g.fill(); } tracker.add('bg', 'distant_scrub'); }
  for (let i = 0; i < 8; i++) { const rx = 100 + i * 226 + rng.range(-40, 40), ry = 492 + rng.range(-10, 14); g.fillStyle = '#8A7A56'; g.beginPath(); g.ellipse(rx, ry, rng.range(14, 28), rng.range(7, 12), 0, 0, TAU); g.fill(); tracker.add('bg', 'horizon_rocks'); }
  for (let i = 0; i < 10; i++) { const bx = rng.range(50, W - 50), by = 500 + rng.range(-10, 40); for (let k = 0; k < 3; k++) { g.strokeStyle = k % 2 ? '#B39A66' : '#9A8454'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx + k * 4, by); g.quadraticCurveTo(bx + k * 5, by - 22, bx + (k - 1) * 8, by - rng.range(34, 52)); g.stroke(); } tracker.add('bg', 'distant_stalks'); }
  for (let i = 0; i < 8; i++) { let ex = rng.range(60, W - 100), ey = rng.range(430, 480); g.strokeStyle = 'rgba(110,92,60,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(ex, ey); for (let k = 0; k < 3; k++) { ex += rng.range(20, 50); ey += rng.range(-6, 8); g.lineTo(ex, ey); } g.stroke(); tracker.add('bg', 'erosion_lines'); }
  // dry ground
  const gr = g.createLinearGradient(0, 420, 0, H); gr.addColorStop(0, '#B99662'); gr.addColorStop(0.4, '#9A774A'); gr.addColorStop(1, '#5E4428');
  g.fillStyle = gr; g.fillRect(0, 420, W, H - 420);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 89), 'repeat');
  g.save(); g.globalAlpha = 0.45; g.fillStyle = grain; g.fillRect(0, 420, W, H - 420); g.restore(); tracker.add('bg', 'soil_grain');
  // mid-distance soil tone patches and pebble drifts (bg)
  for (let i = 0; i < 12; i++) { g.fillStyle = rgba(i % 2 ? '#A88252' : '#7E6038', 0.3); g.beginPath(); g.ellipse(rng.range(80, W - 80), rng.range(470, 660), rng.range(60, 160), rng.range(16, 40), rng.range(-0.3, 0.3), 0, TAU); g.fill(); tracker.add('bg', 'soil_patches'); }
  for (let i = 0; i < 10; i++) { const dx = rng.range(60, W - 60), dy = rng.range(480, 660); for (let k = 0; k < 3; k++) { g.fillStyle = rgba('#C9B48C', 0.5); g.beginPath(); g.ellipse(dx + k * 14 + rng.range(-4, 4), dy + rng.range(-6, 6), rng.range(5, 10), rng.range(3, 6), 0, 0, TAU); g.fill(); } tracker.add('bg', 'pebble_drifts'); }
  // dry grass tufts
  for (let i = 0; i < 30; i++) {
    const bx = rng.range(30, W - 30), by = rng.range(470, H - 40), n = 6;
    for (let k = 0; k < n; k++) { g.strokeStyle = k % 2 ? '#C9A76B' : '#A9874E'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + (k - n / 2) * 6, by - 28, bx + (k - n / 2) * 14, by - rng.range(34, 70)); g.stroke(); }
    tracker.add('fg', 'dry_grass');
  }
  // stones and pebbles
  for (let i = 0; i < 26; i++) { const px = rng.range(40, W - 40), py = rng.range(500, H - 40), pr = rng.range(8, 26); g.fillStyle = i % 2 ? '#B7A27A' : '#8A7450'; g.beginPath(); g.ellipse(px, py, pr, pr * 0.55, rng.range(-0.4, 0.4), 0, TAU); g.fill(); g.strokeStyle = 'rgba(42,27,18,0.4)'; g.lineWidth = 1.6; g.stroke(); tracker.add('fg', 'stones'); }
  // low shrubs
  for (let i = 0; i < 10; i++) {
    const sx = rng.range(100, W - 100), sy = rng.range(520, 660);
    for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#5B7452' : '#465C44'; g.beginPath(); g.ellipse(sx + (k - 2) * 24, sy - k * 8, 44, 22, 0.2, 0, TAU); g.fill(); }
    tracker.add('fg', 'shrubs');
  }
  // cracked earth lines
  for (let i = 0; i < 16; i++) {
    let cx = rng.range(60, W - 60), cy = rng.range(520, H - 60);
    g.strokeStyle = 'rgba(42,27,18,0.45)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx, cy);
    for (let k = 0; k < 4; k++) { cx += rng.range(-46, 46); cy += rng.range(8, 30); g.lineTo(cx, cy); }
    g.stroke(); tracker.add('fg', 'crack_lines');
  }
  g.restore();
  return { layer };
}
wrapped({
  id: 'set.chaparral', name: 'Dry chaparral ground (Lake Hodges)', description: 'Dry California chaparral: warm sky, soft clouds, three hill bands, dry soil, grass tufts, stones, low shrubs, cracked earth (new procedural).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.chaparral', {})",
  exampleOpts: {},
  usedBy: ['S60', 'S65', 'S66', 'S67', 'S72', 'S133', 'S134', 'S135', 'S136', 'S137', 'S139', 'S140'],
}, 'set.chaparral', buildChaparral, {});

// Human-scale sidewalk slab top-down with sparse colony line (new procedural, M10/M11/M15).
function buildHumanSidewalk(env) {
  const layer = env.createCanvas(3840, 2160), g = layer.getContext('2d'), tracker = env.tracker, rng = makeRng('humansidewalk');
  g.save(); g.scale(2, 2);
  const base = g.createLinearGradient(0, 0, W, H); base.addColorStop(0, '#B7AC94'); base.addColorStop(0.5, '#A2987E'); base.addColorStop(1, '#857B64');
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 97), 'repeat');
  g.save(); g.globalAlpha = 0.55; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore(); tracker.add('bg', 'concrete_grain');
  // slab seams
  g.strokeStyle = 'rgba(58,52,40,0.5)'; g.lineWidth = 7;
  for (let i = 0; i < 4; i++) { const sx = 60 + i * 600; g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx + 20, H); g.stroke(); tracker.add('bg', 'slab_seams'); }
  g.beginPath(); g.moveTo(0, 520); g.lineTo(W, 500); g.stroke(); tracker.add('bg', 'slab_seams');
  // main crack spine with branching hairline cracks
  g.strokeStyle = '#3A3328'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(70, 560); g.bezierCurveTo(520, 540, 760, 620, 1040, 600); g.bezierCurveTo(1340, 580, 1600, 660, 1860, 620); g.stroke(); tracker.add('fg', 'crack_spine');
  // far-side slab details (bg): aggregate patches, upper hairline cracks, seam moss, old gum spots,
  // faded stains and seam weeds keep the top half of the slab as designed as the crack zone.
  for (let i = 0; i < 16; i++) { const px = rng.range(40, W - 40), py = rng.range(36, 470), pr = rng.range(16, 46); g.fillStyle = rgba(i % 2 ? '#9C927A' : '#C6BCA2', 0.4); g.beginPath(); g.ellipse(px, py, pr, pr * rng.range(0.4, 0.7), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'aggregate_patches'); }
  for (let i = 0; i < 12; i++) { let bx = rng.range(60, W - 60), by = rng.range(30, 460); g.strokeStyle = 'rgba(58,52,40,0.55)'; g.lineWidth = rng.range(1.4, 2.8); g.beginPath(); g.moveTo(bx, by); for (let k = 0; k < 3; k++) { bx += rng.range(-34, 34); by += rng.range(10, 30); g.lineTo(bx, by); } g.stroke(); tracker.add('bg', 'upper_hairlines'); }
  for (let i = 0; i < 10; i++) { const sx = 60 + (i % 4) * 600 + (i % 2 ? 20 : 0); const my = 90 + (i % 5) * 82; g.fillStyle = rgba(i % 2 ? '#5E7A53' : '#44603F', 0.75); for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(sx + k * 6 - 9 + rng.range(-2, 2), my + rng.range(-3, 3), 6 + rng.range(0, 4), 3 + rng.range(0, 2), 0, 0, TAU); g.fill(); } tracker.add('bg', 'seam_moss'); }
  for (let i = 0; i < 8; i++) { g.fillStyle = rgba('#4A4436', 0.4); g.beginPath(); g.ellipse(rng.range(80, W - 80), rng.range(60, 440), rng.range(9, 18), rng.range(7, 13), 0, 0, TAU); g.fill(); tracker.add('bg', 'gum_spots'); }
  for (let i = 0; i < 8; i++) { g.fillStyle = rgba('#5A523F', 0.18); g.beginPath(); g.ellipse(rng.range(80, W - 80), rng.range(60, 460), rng.range(50, 130), rng.range(18, 40), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'slab_stains'); }
  for (let i = 0; i < 6; i++) { const wx = 60 + (i % 4) * 600 + 20 + rng.range(-14, 14), wy = 110 + Math.floor(i / 4) * 230 + rng.range(-30, 30); for (let k = 0; k < 4; k++) { g.strokeStyle = k % 2 ? PAL.leaf : PAL.leafDark; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + (k - 1.5) * 7, wy - 18, wx + (k - 1.5) * 14, wy - rng.range(24, 46)); g.stroke(); } tracker.add('bg', 'seam_weeds'); }
  for (let i = 0; i < 18; i++) {
    const bx = 100 + i * 98, by = 580 + Math.sin(i * 0.7) * 34 + rng.range(-16, 16), len = rng.range(40, 120), a = rng.range(-0.9, 0.9);
    g.strokeStyle = 'rgba(58,52,40,0.75)'; g.lineWidth = rng.range(2, 4.4);
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a) * len, by + Math.sin(a) * len); g.stroke(); tracker.add('fg', 'hairline_cracks');
  }
  // weeds in the seams, chips, pebbles, husks, leaf litter, stains
  for (let i = 0; i < 21; i++) {
    const wx = rng.range(30, W - 30), wy = rng.chance(0.5) ? rng.range(500, 540) : rng.range(560, 640);
    for (let k = 0; k < 4; k++) { g.strokeStyle = k % 2 ? PAL.leaf : PAL.leafDark; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + (k - 1.5) * 8, wy - 22, wx + (k - 1.5) * 16, wy - rng.range(30, 58)); g.stroke(); }
    tracker.add('fg', 'weeds');
  }
  for (let i = 0; i < 30; i++) { const px = rng.range(30, W - 30), py = rng.range(540, H - 30); g.fillStyle = rgba(i % 2 ? '#D8CCB0' : '#6B6250', 0.55); g.beginPath(); g.ellipse(px, py, rng.range(3, 9), rng.range(2, 5), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('fg', 'mineral_chips'); }
  for (let i = 0; i < 22; i++) { const px = rng.range(40, W - 40), py = rng.range(680, H - 40); g.fillStyle = i % 2 ? rgba(PAL.clay, 0.6) : rgba(PAL.clayDark, 0.55); g.beginPath(); g.ellipse(px, py, rng.range(8, 18), rng.range(4, 8), rng.range(-0.5, 0.5), 0, TAU); g.fill(); tracker.add('fg', 'leaf_litter'); }
  for (let i = 0; i < 8; i++) { g.fillStyle = rgba('#5A523F', 0.2); g.beginPath(); g.ellipse(rng.range(100, W - 100), rng.range(100, H - 100), rng.range(40, 120), rng.range(20, 50), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('fg', 'damp_stains'); }
  // landmark pebble near the crack
  g.fillStyle = 'rgba(7,26,31,0.3)'; g.beginPath(); g.ellipse(1014, 678, 44, 18, 0, 0, TAU); g.fill();
  const pg = g.createLinearGradient(980, 620, 1050, 680); pg.addColorStop(0, '#D8C8A4'); pg.addColorStop(1, '#7E6C4C');
  g.fillStyle = pg; g.beginPath(); g.ellipse(1004, 652, 40, 24, 0.1, 0, TAU); g.fill(); g.strokeStyle = 'rgba(42,27,18,0.55)'; g.lineWidth = 3; g.stroke(); tracker.add('fg', 'landmark_pebble');
  g.restore();
  return { layer };
}
wrapped({
  id: 'set.human.sidewalk', name: 'Human-scale sidewalk slab top-down', description: 'Top-down suburban sidewalk slab with seams, crack spine, hairline cracks, weeds, mineral chips, leaf litter, damp stains and landmark pebble (new procedural).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'set.human.sidewalk', {})",
  exampleOpts: {},
  usedBy: ['S95', 'S96', 'S97', 'S98', 'S99', 'S110', 'S145', 'S150', 'S151'],
}, 'set.human.sidewalk', buildHumanSidewalk, {});

module.exports = {};
