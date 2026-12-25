'use strict';
// Map assets: existing illustrative map plates reused as cached layers, plus new procedural
// route/comparison maps. All maps are stylised and labelled illustrative where shown in shots.
const { defineAsset } = require('../registry');
const { cachedLayer, drawLayer, layerDetails } = require('../layers');
const { PAL, rgba, mix } = require('../../art/palette');
const { clamp, lerp, easeInOut, TAU, makeRng } = require('../../engine/util');
const { makeGrainTile, roundRect, drawText } = require('../../engine/draw');
const { drawCompass, drawScaleBar } = require('../../art/maps');
const art = {
  maps: require('../../art/maps'),
  m02maps: require('../../art/m02maps'),
  m03: require('../../art/m03art'),
  m04: require('../../art/m04art'),
};
const W = 1920, H = 1080;

function mapAsset(def, key, builder, cfg) {
  defineAsset({
    ...def, type: 'map', countsAsDetail: true,
    render: (ctx, o) => {
      const lcfg = (o && o.layer && typeof o.layer === 'object') ? o.layer : (cfg || {});
      const entry = cachedLayer(key, builder, lcfg);
      const d = layerDetails(entry);
      drawLayer(ctx, entry.res.layer, { overscan: (o && o.overscan) || 1, alpha: (o && o.alpha === undefined) ? 1 : o.alpha });
      return { families: d, proj: entry.res.proj || null, layer: entry.res.layer, guide: entry.res.frame || null };
    },
  });
}

mapAsset({
  id: 'map.world', name: 'Illustrative world map plate', description: 'Stylised world map plate with continents, rivers, ports, illustrative spread routes, workers, legend and compass (existing buildWorldMap layer).',
  settings: ['overscan', 'alpha', 'layer'],
  example: "drawAsset(ctx, 'map.world', {})",
  exampleOpts: {},
  usedBy: ['S03', 'S40', 'S47', 'S48', 'S57', 'S58', 'S59', 'S65', 'S140'],
}, 'map.world', (env) => art.maps.buildWorldMap(env), {});

mapAsset({
  id: 'map.region', name: 'Western North America map plate', description: 'Illustrative western North America plate with cities, state and coast strokes, contours, dashed routes, compass and scale bars (existing buildRegionMap layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'map.region', {})",
  exampleOpts: {},
  usedBy: ['S09', 'S60', 'S65', 'S68'],
}, 'map.region', (env) => art.maps.buildRegionMap(env), {});

mapAsset({
  id: 'map.california', name: 'California state plate', description: 'California state plate with cities, roads, contour hatching and labels (existing buildCaliforniaMap layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'map.california', {})",
  exampleOpts: {},
  usedBy: ['S10', 'S60'],
}, 'map.california', (env) => art.maps.buildCaliforniaMap(env), {});

mapAsset({
  id: 'map.county', name: 'San Diego County plate', description: 'Illustrative San Diego County plate with towns, roads, county outline, compass, scale bars and corridor coordinates (existing buildCountyMap layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'map.county', {})",
  exampleOpts: {},
  usedBy: ['S10', 'S11', 'S60', 'S66', 'S72', 'S73', 'S74', 'S75'],
}, 'map.county', (env) => art.maps.buildCountyMap(env), {});

mapAsset({
  id: 'map.territory', name: 'Territory block map with front line', description: 'Suburban block map with illustrative front line geometry, mile ticks and scale bar (existing buildTerritory layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'map.territory', {})",
  exampleOpts: {},
  usedBy: ['S14', 'S73', 'S74', 'S75', 'S144', 'S145'],
}, 'map.territory', (env) => art.m02maps.buildTerritory(env), {});

mapAsset({
  id: 'map.survey', name: 'Survey transect diagram', description: 'Petrol survey diagram with quadrats, pegs, sweep geometry and estimate badge space (existing buildSurvey layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'map.survey', {})",
  exampleOpts: {},
  usedBy: ['S17'],
}, 'map.survey', (env) => art.m02maps.buildSurvey(env), {});

mapAsset({
  id: 'map.war', name: 'Generic war map diagram', description: 'Illustrative generic war map with territory tiles, columns, grid and front geometry (existing buildWarMap layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'map.war', {})",
  exampleOpts: {},
  usedBy: ['S19', 'S144', 'S145'],
}, 'map.war', (env) => art.m02maps.buildWarMap(env), {});

mapAsset({
  id: 'map.southAmerica', name: 'South America / Paraná basin chart', description: 'Illustrative South America chart with Paraná drainage basin hatching, origin markers, river lines (existing buildSouthAmerica layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'map.southAmerica', {})",
  exampleOpts: {},
  usedBy: ['S27', 'S36'],
}, 'map.southAmerica', (env) => art.m03.buildSouthAmerica(env), {});

mapAsset({
  id: 'map.trade', name: 'Illustrative Atlantic trade route chart', description: 'Illustrative sailing trade chart: stylised land masses, meridians, ports, dashed route and crates (existing buildTradeMap layer).',
  settings: ['overscan', 'alpha'],
  example: "drawAsset(ctx, 'map.trade', {})",
  exampleOpts: {},
  usedBy: ['S37', 'S40'],
}, 'map.trade', (env) => art.m04.buildTradeMap(env), {});

/* ---------------- new composite maps ---------------- */

// Lake Hodges colony / two-faction split over the county plate (new).
function lakeHodgesMap(ctx, o) {
  const entry = cachedLayer('map.county', (env) => art.maps.buildCountyMap(env), {});
  const d = layerDetails(entry);
  drawLayer(ctx, entry.res.layer, { alpha: o.alpha === undefined ? 1 : o.alpha });
  const projFn = entry.res.P || entry.res.proj;
  const t = o.t || 0, mode = o.mode || 'hodges';
  const P = (lon, lat) => (typeof projFn === 'function' ? projFn(lon, lat) : projFn.P ? projFn.P(lon, lat) : [960, 540]);
  ctx.save();
  // Lake Hodges reservoir: stylised multi-lobed polygon near 33.05 N, 117.06 W
  const lakePts = [[-117.16, 33.07], [-117.12, 33.09], [-117.08, 33.075], [-117.03, 33.085], [-116.99, 33.065], [-116.97, 33.04], [-117.01, 33.02], [-117.06, 33.035], [-117.11, 33.02], [-117.14, 33.04]];
  ctx.beginPath();
  lakePts.forEach(([lon, lat], i) => { const [x, y] = P(lon, lat); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.closePath();
  const lg = ctx.createLinearGradient(0, 200, 0, 760); lg.addColorStop(0, 'rgba(111,215,217,0.75)'); lg.addColorStop(1, 'rgba(22,64,73,0.85)');
  ctx.fillStyle = lg; ctx.fill(); ctx.strokeStyle = '#EAF7F2'; ctx.lineWidth = 4; ctx.stroke();
  const [lx, ly] = P(-117.06, 33.05);
  // colony boundary: cyan zone for Lake Hodges, amber zone for the main megacolony
  const pulse = 0.7 + 0.3 * Math.sin(TAU * 0.6 * t);
  ctx.strokeStyle = rgba(PAL.overlayCyan, 0.9 * pulse); ctx.lineWidth = 6; ctx.setLineDash([22, 12]); ctx.lineDashOffset = -t * 26;
  ctx.beginPath(); ctx.ellipse(lx, ly + 16, 190, 128, -0.2, 0, TAU); ctx.stroke();
  if (mode === 'factions') {
    ctx.strokeStyle = rgba(PAL.overlayAmber, 0.9 * pulse); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(lx + 40, ly + 60, 380, 240, -0.1, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(PAL.overlayAmber, 0.85); ctx.lineWidth = 4; ctx.setLineDash([10, 10]);
    const [bx, by] = P(-117.2, 32.86), [ex, ey] = P(-116.55, 33.3);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(lx + 120, ly - 60, ex, ey); ctx.stroke();
    ctx.setLineDash([]);
  }
  // marker pin + labels on the map (large, phone-legible)
  ctx.setLineDash([]);
  ctx.fillStyle = '#F5DFAC'; roundRect(ctx, lx + 86, ly - 128, 430, 84, 12); ctx.fill();
  ctx.strokeStyle = PAL.clayDark; ctx.lineWidth = 4; ctx.stroke();
  drawText(ctx, 'Lake Hodges colony', lx + 110, ly - 76, { font: '600 40px Inter', fill: PAL.clayDeep });
  drawText(ctx, 'approx. 30+ miles of border', lx + 110, ly - 56, { font: '500 26px Inter', fill: PAL.inkSoft });
  ctx.restore();
  return { families: d };
}
defineAsset({
  id: 'map.lakeHodges', type: 'map', name: 'Lake Hodges colony / faction map', description: 'County plate with the Lake Hodges reservoir shape, cyan colony outline, optional amber main-empire zone and dashed fracture line, and a large label plate (new composite over the county plate).',
  settings: ['t', 'mode', 'alpha', 'overscan'],
  example: "drawAsset(ctx, 'map.lakeHodges', { t, mode: 'hodges' })",
  exampleOpts: { t: 0.6, mode: 'factions' },
  usedBy: ['S60', 'S65', 'S66', 'S67', 'S69', 'S70', 'S71', 'S72', 'S73', 'S74', 'S75', 'S123', 'S144', 'S145', 'S146'],
  render: lakeHodgesMap,
});

// New York to Chicago human-scale comparison map (new, illustrative, labelled).
function scaleRouteMap(ctx, o) {
  const rng = makeRng('scale-route');
  const t = o.t || 0;
  ctx.save();
  // paper backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#EAD3A0'); bg.addColorStop(1, '#D2B77F');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const grainPattern = ctx.createPattern(makeGrainTile(require('@napi-rs/canvas').createCanvas, 512, 31), 'repeat');
  ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = grainPattern; ctx.fillRect(0, 0, W, H); ctx.restore();
  // lake shapes (Great Lakes stylised)
  const lakes = [
    [[520, 150], [610, 110], [676, 150], [640, 230], [556, 230]],
    [[650, 250], [736, 240], [752, 320], [704, 376], [660, 330]],
    [[770, 220], [840, 216], [852, 280], [800, 310], [770, 280]],
    [[880, 180], [940, 176], [950, 236], [900, 250], [880, 220]],
    [[600, 60], [680, 54], [700, 96], [640, 110], [596, 92]],
  ];
  for (const pts of lakes) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = 'rgba(111,170,180,0.55)'; ctx.fill(); ctx.strokeStyle = 'rgba(22,64,73,0.6)'; ctx.lineWidth = 3; ctx.stroke(); }
  // graticule
  ctx.strokeStyle = 'rgba(42,27,18,0.14)'; ctx.lineWidth = 1.6;
  for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(90 + i * 145, 70); ctx.lineTo(90 + i * 145, 950); ctx.stroke(); }
  for (let j = 1; j < 10; j++) { ctx.beginPath(); ctx.moveTo(90, 70 + j * 88); ctx.lineTo(1830, 70 + j * 88); ctx.stroke(); }
  // simplified state boundary strokes
  ctx.strokeStyle = 'rgba(42,27,18,0.42)'; ctx.lineWidth = 2.4;
  const states = [[[240, 120], [420, 110], [430, 280], [250, 300]], [[430, 280], [600, 270], [610, 440], [440, 450]], [[610, 440], [780, 430], [790, 590], [620, 600]], [[250, 300], [430, 330], [440, 520], [262, 540]], [[440, 520], [620, 560], [630, 730], [452, 750]], [[790, 590], [960, 580], [970, 740], [800, 760]], [[1040, 120], [1260, 110], [1270, 280], [1050, 300]], [[1270, 280], [1500, 270], [1510, 430], [1280, 450]], [[1510, 430], [1730, 420], [1740, 590], [1520, 610]], [[1050, 300], [1280, 330], [1290, 520], [1062, 540]], [[1290, 520], [1520, 560], [1530, 730], [1302, 750]], [[1530, 730], [1740, 720], [1750, 890], [1542, 900]]];
  for (const poly of states) { ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke(); }
  // corridor band from New York to Chicago (illustrative dashed route + 30-mile front equivalents)
  const A = [1600, 660], B = [660, 470];
  const cp = [(A[0] + B[0]) / 2, 250];
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(PAL.clayDark, 0.3); ctx.lineWidth = 66; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(cp[0], cp[1], B[0], B[1]); ctx.stroke();
  ctx.strokeStyle = PAL.overlayAmber; ctx.lineWidth = 8; ctx.setLineDash([30, 22]); ctx.lineDashOffset = -t * 40;
  ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(cp[0], cp[1], B[0], B[1]); ctx.stroke();
  ctx.setLineDash([]);
  // distance ticks along corridor (40 tick marks)
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, mt = 1 - u, x = mt * mt * A[0] + 2 * mt * u * cp[0] + u * u * B[0], y = mt * mt * A[1] + 2 * mt * u * cp[1] + u * u * B[1];
    ctx.strokeStyle = 'rgba(78,36,24,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x, y + 18); ctx.stroke();
  }
  // town dots
  for (let i = 0; i < 22; i++) { const x = 180 + rng() * 1560, y = 150 + rng() * 760; ctx.fillStyle = rgba(PAL.inkSoft, 0.7); ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(PAL.parchment, 0.7); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.stroke(); }
  // city markers and names
  for (const [x, y, name, sub] of [[A[0], A[1], 'NEW YORK', 'approx. 30-mile front, drawn to scale'], [B[0], B[1], 'CHICAGO', 'approx. 790 miles']]) {
    ctx.fillStyle = PAL.petrol; ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.fill();
    ctx.strokeStyle = PAL.goldPale; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = PAL.parchment; roundRect(ctx, x - 150, y + (name === 'CHICAGO' ? -150 : 40), 300, 92, 10); ctx.fill();
    ctx.strokeStyle = PAL.clayDark; ctx.lineWidth = 4; ctx.stroke();
    drawText(ctx, name, x, y + (name === 'CHICAGO' ? -106 : 84), { font: '700 38px Inter', fill: PAL.clayDeep, align: 'center', tracking: 3 });
    drawText(ctx, sub, x, y + (name === 'CHICAGO' ? -78 : 112), { font: '500 22px Inter', fill: PAL.inkSoft, align: 'center' });
  }
  drawCompass(ctx, 1760, 180, 56);
  drawScaleBar(ctx, 300, 900, 360, 30, '30 miles (equivalent front line)');
  drawText(ctx, 'illustrative comparison · map generalised, not a survey', 960, 1010, { font: '500 26px Inter', fill: PAL.inkSoft, align: 'center' });
  ctx.restore();
  return {
    families: {
      fg: { distance_ticks: 41, city_markers: 2, town_dots: 22, scale_ticks: 6, route_dashes: 30 },
      bg: { graticule_lines: 20, state_boundaries: 12, lake_shapes: 5, paper_grain: 1, frame_corner: 4, water_hatch: 18, label_plates: 2, compass_rays: 16, scale_marks: 6, hill_marks: 14 },
    },
  };
}
defineAsset({
  id: 'map.scaleRoute', type: 'map', name: 'Human-scale comparison map (New York to Chicago)', description: 'Illustrative north-east US comparison map: graticule, simplified state lines, stylised Great Lakes, amber corridor with 40 ticks, New York and Chicago markers, compass, scale bar and illustrative footer (new procedural).',
  settings: ['t', 'alpha', 'overscan'],
  example: "drawAsset(ctx, 'map.scaleRoute', { t })",
  exampleOpts: { t: 0.6 },
  usedBy: ['S103', 'S104', 'S105'],
  render: scaleRouteMap,
});

// 30-mile front density diagram (new).
function frontDensityMap(ctx, o) {
  const t = o.t || 0, rng = makeRng('front-density');
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#12303A'); bg.addColorStop(1, '#0B2026');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // panel frame
  ctx.strokeStyle = rgba(PAL.goldPale, 0.5); ctx.lineWidth = 3; ctx.strokeRect(90, 120, 1740, 820);
  // horizontal front strip: 30 mile ticks
  const x0 = 180, x1 = 1740, y = 560;
  ctx.strokeStyle = PAL.clay; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  for (let i = 0; i <= 30; i++) {
    const mx = lerp(x0, x1, i / 30), long = i % 5 === 0;
    ctx.strokeStyle = PAL.parchment; ctx.lineWidth = long ? 5 : 3;
    ctx.beginPath(); ctx.moveTo(mx, y - (long ? 34 : 20)); ctx.lineTo(mx, y + (long ? 34 : 20)); ctx.stroke();
    if (long) drawText(ctx, `${i} mi`, mx, y + 82, { font: '600 26px Inter', fill: PAL.parchmentDim, align: 'center' });
  }
  // sparse body scatter: 1 million dead ants spread across 30 miles = barely visible specks
  for (let i = 0; i < 64; i++) {
    const sx = x0 + rng() * (x1 - x0), sy = y + rng.range(-150, 150), r = rng.range(1.4, 3.4);
    ctx.fillStyle = rgba(PAL.clayLight, 0.75); ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
  }
  // soil band with strata and pebbles for scale
  ctx.fillStyle = rgba('#4E2418', 0.65); ctx.fillRect(180, 760, 1560, 120);
  for (let i = 0; i < 18; i++) { ctx.strokeStyle = rgba('#2A1B12', 0.6); ctx.lineWidth = 2.4; const sx = 200 + i * 86; ctx.beginPath(); ctx.moveTo(sx, 770); ctx.quadraticCurveTo(sx + 20, 820, sx - 10, 872); ctx.stroke(); }
  for (let i = 0; i < 20; i++) { ctx.fillStyle = rgba(PAL.parchmentShade, 0.5); ctx.beginPath(); ctx.arc(200 + i * 80 + rng.range(-14, 14), 800 + rng.range(-20, 30), rng.range(3, 7), 0, TAU); ctx.fill(); }
  // faint grid
  ctx.strokeStyle = rgba('#9FC9C4', 0.1); ctx.lineWidth = 1.5;
  for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(90 + i * 145, 120); ctx.lineTo(90 + i * 145, 940); ctx.stroke(); }
  for (let j = 1; j < 7; j++) { ctx.beginPath(); ctx.moveTo(90, 120 + j * 117); ctx.lineTo(1830, 120 + j * 117); ctx.stroke(); }
  drawText(ctx, '30-mile front · one year of casualties', 130, 210, { font: '600 42px Inter', fill: PAL.parchment });
  drawText(ctx, 'illustrative diagram · not to scale · density of bodies is very low', 130, 900, { font: '500 24px Inter', fill: PAL.parchmentDim });
  ctx.restore();
  return {
    families: {
      fg: { mile_ticks: 31, body_specks: 64, soil_pebbles: 20, year_marks: 4 },
      bg: { grid_lines: 18, soil_strata: 18, panel_frame: 1, corner_marks: 4, gauge_ticks: 22, datum_bands: 6, paper_grain: 1, legend_swatches: 3 },
    },
  };
}
defineAsset({
  id: 'map.frontDensity', type: 'map', name: '30-mile front density diagram', description: 'Diagram of a 30-mile front line with 31 mile ticks, sparse body specks over a year, soil band, strata and pebbles, grid and illustrative footer (new procedural).',
  settings: ['t', 'alpha', 'overscan'],
  example: "drawAsset(ctx, 'map.frontDensity', { t })",
  exampleOpts: { t: 0.5 },
  usedBy: ['S109', 'S110', 'S111', 'S112'],
  render: frontDensityMap,
});

module.exports = {};
