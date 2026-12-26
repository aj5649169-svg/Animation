'use strict';
// Real-data maps for the final film: Natural Earth (world-atlas) and US Census (us-atlas)
// TopoJSON projected with d3-geo. One projection per sequence:
//   world / trade / network : Equal Earth
//   northAmerica            : Albers conic (rotated to North America)
//   southAmerica            : Mercator fitted to the continent
//   california              : Mercator fitted to California
//   sanDiego                : Mercator fitted to San Diego County
const fs = require('fs');
const path = require('path');
const d3 = require('d3-geo');
const topojson = require('topojson-client');
const { C, rgba, roundRect, linear } = require('./theme');

const DATA_DIR = path.join(__dirname, '..', '..', 'assets', 'maps');
function readJson(name) { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')); }

let cache = null;
function load() {
  if (cache) return cache;
  const worldTopo = readJson('world-countries-110m.json');
  const usStatesTopo = readJson('us-states-10m.json');
  const usCountiesTopo = readJson('us-counties-10m.json');
  const usNationTopo = readJson('us-nation-10m.json');
  const countries = topojson.feature(worldTopo, worldTopo.objects.countries);
  const land = topojson.feature(worldTopo, worldTopo.objects.land);
  const states = topojson.feature(usStatesTopo, usStatesTopo.objects.states);
  const counties = topojson.feature(usCountiesTopo, usCountiesTopo.objects.counties);
  const nation = topojson.feature(usNationTopo, usNationTopo.objects.nation);

  const countryByName = (name) => countries.features.find((f) => (f.properties.name || '').toLowerCase() === name.toLowerCase())
    || countries.features.find((f) => (f.properties.name || '').toLowerCase().includes(name.toLowerCase()));
  const stateByName = (name) => states.features.find((f) => f.properties.name === name);
  const countyByName = (name) => counties.features.find((f) => f.properties.name === name);
  const california = stateByName('California');
  const sanDiego = countyByName('San Diego');

  // Counties around San Diego County (real boundaries for context)
  const sdBox = bboxOf(sanDiego);
  const nearby = {
    type: 'FeatureCollection',
    features: counties.features.filter((f) => {
      const b = bboxOf(f);
      return b[2] >= sdBox[0] - 1.4 && b[0] <= sdBox[2] + 1.4 && b[3] >= sdBox[1] - 1.2 && b[1] <= sdBox[3] + 1.2;
    }),
  };
  const caCounties = {
    type: 'FeatureCollection',
    features: counties.features.filter((f) => {
      const b = bboxOf(f);
      return b[2] >= -124.6 && b[0] <= -114.0 && b[3] >= 32.3 && b[1] <= 42.2;
    }),
  };

  const c = { worldTopo, countries, land, states, counties, nation, countryByName, stateByName, countyByName, california, sanDiego, nearby, caCounties };
  c.projections = buildProjections(c);
  cache = c;
  return c;
}

function bboxOf(feature) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const visit = (coords) => {
    if (typeof coords[0] === 'number') {
      x0 = Math.min(x0, coords[0]); x1 = Math.max(x1, coords[0]);
      y0 = Math.min(y0, coords[1]); y1 = Math.max(y1, coords[1]);
    } else for (const cc of coords) visit(cc);
  };
  visit(feature.geometry.coordinates);
  return [x0, y0, x1, y1];
}

function buildProjections(c) {
  const ext = [[70, 96], [1850, 1010]];
  const world = d3.geoEqualEarth().rotate([-11, 0]).fitExtent(ext, c.land);
  const southAmerica = d3.geoMercator().fitExtent([[430, 70], [1510, 1030]], c.countryByName('Argentina') && {
    type: 'FeatureCollection',
    features: ['Argentina', 'Brazil', 'Paraguay', 'Uruguay', 'Bolivia', 'Chile', 'Peru', 'Ecuador', 'Colombia', 'Venezuela', 'Guyana', 'Suriname', 'French Guiana'].map((n) => c.countryByName(n)).filter(Boolean),
  });
  const naFeatures = ['Canada', 'United States of America', 'Mexico'].map((n) => c.countryByName(n)).filter(Boolean);
  const northAmerica = d3.geoAlbers().rotate([96, 0]).parallels([20, 55]).fitExtent([[110, 96], [1810, 1000]], { type: 'FeatureCollection', features: naFeatures });
  const california = d3.geoMercator().fitExtent([[240, 150], [1680, 950]], c.california);
  const sanDiego = d3.geoMercator().fitExtent([[340, 180], [1580, 920]], c.sanDiego);
  return { world, southAmerica, northAmerica, california, sanDiego };
}

function getProjection(kind) {
  const c = load();
  const p = c.projections[kind];
  if (!p) throw new Error(`unknown map projection ${kind}`);
  return p;
}

function project(kind, lonlat) {
  return getProjection(kind)([lonlat[0], lonlat[1]]);
}

function cameraDefault() { return { zoom: 1, panX: 0, panY: 0 }; }

function applyCameraPoint(pt, cam) {
  const c = cam || cameraDefault();
  return [(pt[0] - 960) * c.zoom + 960 + (c.panX || 0), (pt[1] - 540) * c.zoom + 540 + (c.panY || 0)];
}

function screen(kind, lonlat, cam) {
  return applyCameraPoint(project(kind, lonlat), cam);
}

// Build a camera that puts lon/lat at centre at the given zoom.
function cameraFocus(kind, lonlat, zoom = 1) {
  const p = project(kind, lonlat);
  return { zoom, panX: -(p[0] - 960) * zoom, panY: -(p[1] - 540) * zoom };
}

function withMapTransform(ctx, cam, fn, clipRect) {
  const c = cam || cameraDefault();
  ctx.save();
  if (clipRect) {
    roundRect(ctx, clipRect.x, clipRect.y, clipRect.w, clipRect.h, clipRect.r || 18);
    ctx.clip();
  }
  ctx.translate(960 + (c.panX || 0), 540 + (c.panY || 0));
  ctx.scale(c.zoom || 1, c.zoom || 1);
  ctx.translate(-960, -540);
  try { fn(); } finally { ctx.restore(); }
}

function pathFor(ctx, projection) { return d3.geoPath(projection, ctx); }

function drawGraticule(ctx, projection, stroke = 'rgba(119,224,216,0.12)', step = 30) {
  const gr = d3.geoGraticule().step([step, step])();
  ctx.save();
  ctx.beginPath(); pathFor(ctx, projection)(gr);
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.restore();
}

const PALETTES = {
  dark: { ocean0: '#0B3038', ocean1: '#071E24', land: '#D9C59A', landAlt: '#C9B387', stroke: 'rgba(44,58,52,0.65)', coast: 'rgba(255,227,163,0.26)', hi: '#F2B35C', hiAlt: '#C96A3D', accent: C.cyan },
  paper: { ocean0: '#DCE7DB', ocean1: '#C6D9CF', land: '#F6E9C9', landAlt: '#E9D8B2', stroke: 'rgba(58,66,55,0.55)', coast: 'rgba(40,60,55,0.18)', hi: '#E9A34A', hiAlt: '#D27A4A', accent: '#1C6E72' },
  night: { ocean0: '#0A2B34', ocean1: '#05161B', land: '#173F43', landAlt: '#1C4B4D', stroke: 'rgba(119,224,216,0.35)', coast: 'rgba(255,227,163,0.22)', hi: '#FFB03B', hiAlt: '#77E0D8', accent: C.cyan },
};

/**
 * Draw the base map inside rect (default full frame) in one projection.
 * opts: { kind, camera, rect, palette:'dark'|'paper'|'night', highlight:[country/state names],
 *         lines:{states?:boolean,counties?:boolean}, texture?:boolean, selectedCounty?:'San Diego', darkCounty? }
 */
function drawBase(ctx, opts = {}) {
  const c = load();
  const { kind = 'world', camera = cameraDefault(), rect = { x: 0, y: 0, w: 1920, h: 1080, r: 0 }, palette = 'dark' } = opts;
  const pal = PALETTES[palette] || PALETTES.dark;
  const proj = getProjection(kind);
  const path = pathFor(ctx, proj);

  // Ocean / panel background (drawn at screen coordinates)
  ctx.save();
  if (rect.r) { roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.r); ctx.clip(); }
  ctx.fillStyle = linear(ctx, rect.x, rect.y, rect.x, rect.y + rect.h, [[0, pal.ocean0], [0.55, pal.ocean1], [1, pal.ocean0]]);
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  // soft water-light wash
  const wash = ctx.createRadialGradient(rect.x + rect.w * 0.28, rect.y + rect.h * 0.25, 40, rect.x + rect.w * 0.28, rect.y + rect.h * 0.25, rect.w * 0.8);
  wash.addColorStop(0, rgba(C.cyan, palette === 'paper' ? 0.1 : 0.12));
  wash.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wash; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.restore();

  withMapTransform(ctx, camera, () => {
    // faint ocean contour arcs to give texture (not labels)
    if (opts.texture !== false) {
      ctx.save();
      ctx.strokeStyle = rgba(pal.accent, 0.09); ctx.lineWidth = 1.1;
      for (let i = 0; i < 7; i++) {
        const y = 240 + i * 100;
        ctx.beginPath();
        for (let x = -40; x <= 1960; x += 60) {
          const yy = y + Math.sin(x * 0.006 + i * 1.3) * 14;
          if (x === -40) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    drawGraticule(ctx, proj, rgba(pal.accent, palette === 'paper' ? 0.16 : 0.1), kind === 'sanDiego' ? 0.1 : kind === 'california' ? 0.5 : 20);

    // countries
    const highlight = new Set((opts.highlight || []).map((s) => s.toLowerCase()));
    ctx.save();
    ctx.beginPath(); path(c.land); ctx.fillStyle = pal.land; ctx.fill();
    ctx.restore();
    if (kind === 'world') {
      ctx.save();
      ctx.beginPath(); path(c.countries); ctx.fillStyle = pal.land; ctx.fill();
      ctx.strokeStyle = pal.stroke; ctx.lineWidth = 0.9; ctx.stroke();
      for (const f of c.countries.features) {
        const nm = (f.properties.name || '').toLowerCase();
        if (highlight.has(nm) || [...highlight].some((h) => nm.includes(h))) {
          ctx.beginPath(); path(f); ctx.fillStyle = opts.highlightFill || pal.hi; ctx.fill();
          ctx.strokeStyle = pal.hiAlt; ctx.lineWidth = 1.6; ctx.stroke();
        }
      }
      ctx.restore();
    } else if (kind === 'southAmerica' || kind === 'northAmerica') {
      // draw all countries for context, then focus region
      ctx.save();
      ctx.beginPath(); path(c.countries); ctx.fillStyle = pal.landAlt; ctx.fill();
      ctx.strokeStyle = pal.stroke; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.restore();
      const focusNames = kind === 'southAmerica'
        ? ['Argentina', 'Brazil', 'Paraguay', 'Uruguay', 'Bolivia', 'Chile', 'Peru', 'Ecuador', 'Colombia', 'Venezuela', 'Guyana', 'Suriname']
        : ['Canada', 'United States of America', 'Mexico'];
      for (const name of focusNames) {
        const f = c.countryByName(name); if (!f) continue;
        const hi = highlight.has(name.toLowerCase());
        ctx.beginPath(); path(f); ctx.fillStyle = hi ? pal.hi : pal.land; ctx.fill();
        ctx.strokeStyle = hi ? pal.hiAlt : pal.stroke; ctx.lineWidth = hi ? 2 : 1.1; ctx.stroke();
      }
      if (kind === 'northAmerica') {
        ctx.save();
        ctx.beginPath(); path(c.states); ctx.fillStyle = pal.land; ctx.fill();
        ctx.strokeStyle = pal.stroke; ctx.lineWidth = 1.2; ctx.stroke();
        const ca = c.stateByName('California');
        if (ca) {
          ctx.beginPath(); path(ca); ctx.fillStyle = opts.caFill || pal.hi; ctx.fill();
          ctx.strokeStyle = pal.hiAlt; ctx.lineWidth = 1.8; ctx.stroke();
        }
        ctx.restore();
      }
    } else if (kind === 'california') {
      // context states/counties
      ctx.save(); ctx.beginPath(); path(c.countries); ctx.fillStyle = pal.landAlt; ctx.fill();
      ctx.strokeStyle = pal.stroke; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); path(c.states); ctx.fillStyle = pal.land; ctx.fill();
      ctx.strokeStyle = pal.stroke; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); path(c.caCounties); ctx.fillStyle = rgba(C.parchment, 0.28); ctx.fill();
      ctx.strokeStyle = rgba(C.ink, 0.24); ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); path(c.california); ctx.fillStyle = opts.caFill || pal.land; ctx.fill();
      ctx.strokeStyle = palette === 'paper' ? opts.accent || '#1C6E72' : pal.accent; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      // highlight San Diego county inside California
      const sd = c.sanDiego;
      ctx.save(); ctx.beginPath(); path(sd); ctx.fillStyle = pal.hi; ctx.fill(); ctx.strokeStyle = pal.hiAlt; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
    } else if (kind === 'sanDiego') {
      ctx.save(); ctx.fillStyle = palette === 'paper' ? '#B9D2CA' : '#0B343B'; ctx.fillRect(-300, -300, 2600, 1800); ctx.restore();
      ctx.save(); ctx.beginPath(); path(c.nearby); ctx.fillStyle = pal.landAlt; ctx.fill();
      ctx.strokeStyle = rgba(C.ink, 0.35); ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); path(c.nearby); ctx.strokeStyle = pal.stroke; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
      // Mexico coast context
      const mex = c.countryByName('Mexico');
      if (mex) { ctx.save(); ctx.beginPath(); path(mex); ctx.fillStyle = pal.landAlt; ctx.fill(); ctx.strokeStyle = pal.stroke; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore(); }
      for (const f of c.nearby.features) {
        const sd = f.properties.name === 'San Diego';
        ctx.beginPath(); path(f);
        ctx.fillStyle = sd ? (opts.sdFill || pal.hi) : pal.land;
        ctx.fill();
        ctx.strokeStyle = sd ? pal.hiAlt : rgba(C.ink, 0.42); ctx.lineWidth = sd ? 3.2 : 1.8; ctx.stroke();
      }
      // Lake Hodges (real reservoir) as a small blue shape near 33.06N, 117.08W
      const lh = proj([-117.085, 33.058]);
      if (lh) {
        ctx.save();
        ctx.translate(lh[0], lh[1]);
        ctx.fillStyle = palette === 'paper' ? '#3D9BB0' : '#7BD5D2';
        ctx.beginPath();
        ctx.moveTo(-34, -6); ctx.bezierCurveTo(-18, -20, 8, -14, 18, -6);
        ctx.bezierCurveTo(34, -2, 42, 8, 24, 10); ctx.bezierCurveTo(10, 14, -2, 8, -14, 12);
        ctx.bezierCurveTo(-28, 8, -40, 2, -34, -6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = rgba(C.ink, 0.45); ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
      }
    }
  }, rect);

  // edge frame
  ctx.save();
  if (rect.r) {
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.r);
    ctx.strokeStyle = rgba(pal.accent, 0.5); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

// Draw a curved route between lon/lat points on the map with animated progress and flowing dashes.
// route: { from:[lon,lat], to:[lon,lat], progress:0..1, color, width, bend, dashes, arrow, label? }
function drawArc(ctx, opts) {
  const { kind = 'world', camera = cameraDefault(), route } = opts;
  const a = screen(kind, route.from, camera);
  const b = screen(kind, route.to, camera);
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const bend = route.bend === undefined ? -0.2 : route.bend;
  const ctrl = [(a[0] + b[0]) / 2 - dy / len * len * bend, (a[1] + b[1]) / 2 + dx / len * len * bend];
  const p = Math.max(0, Math.min(1, route.progress === undefined ? 1 : route.progress));
  const pts = [];
  const N = 44;
  for (let i = 0; i <= N; i++) {
    const u = i / N, v = 1 - u;
    pts.push([v * v * a[0] + 2 * v * u * ctrl[0] + u * u * b[0], v * v * a[1] + 2 * v * u * ctrl[1] + u * u * b[1]]);
  }
  const color = route.color || C.cyan;
  ctx.save();
  // faint full arc
  ctx.strokeStyle = rgba(color, route.alpha === undefined ? 0.3 : route.alpha * 0.35);
  ctx.lineWidth = Math.max(2, route.width || 5);
  ctx.setLineDash([10, 14]); ctx.lineDashOffset = -((opts.t || 0) * 40);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(ctrl[0], ctrl[1], b[0], b[1]); ctx.stroke();
  ctx.setLineDash([]);
  // progress portion
  const count = Math.max(2, Math.ceil(p * N));
  ctx.strokeStyle = color; ctx.lineWidth = route.width || 5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= count; i++) { const pt = pts[Math.min(N, i)]; if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]); }
  ctx.stroke();
  ctx.strokeStyle = rgba(C.white, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
  // moving dash highlight when complete
  if (p >= 0.999 && route.dashes !== false) {
    ctx.strokeStyle = rgba(C.white, 0.7); ctx.lineWidth = 2.4; ctx.setLineDash([5, 22]); ctx.lineDashOffset = -((opts.t || 0) * 48);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(ctrl[0], ctrl[1], b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
  }
  if (route.arrow) {
    const end = pts[count], prev = pts[Math.max(0, count - 3)];
    const ang = Math.atan2(end[1] - prev[1], end[0] - prev[0]);
    ctx.save(); ctx.translate(end[0], end[1]); ctx.rotate(ang);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-12, -8); ctx.lineTo(-12, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  return { a, b, ctrl, pts, end: pts[count] };
}

// Small circular ring at a projected lon/lat with optional pulse.
function drawRing(ctx, opts) {
  const { kind = 'world', camera = cameraDefault(), lonlat, radius = 40, color = C.cyan, progress = 1, pulse = 0, width = 5, fill = false, t = 0 } = opts;
  const p = screen(kind, lonlat, camera);
  const r = radius * (0.85 + 0.15 * progress) + Math.sin(t * 4.2) * pulse * 4;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, progress * 1.2));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -((t || 0) * 30);
  ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  if (fill) { ctx.fillStyle = rgba(color, 0.16); ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(5, width + 2), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = rgba(C.ink, 0.65); ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  return p;
}

// Jagged illustrative front line across a county corridor / territory block. Returns anchor points.
function drawCorridor(ctx, opts) {
  const { kind = 'sanDiego', camera = cameraDefault(), points, progress = 1, color = C.amber, width = 7, t = 0, dashed = true } = opts;
  const pts = points.map((ll) => screen(kind, ll, camera));
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const total = pts.length - 1;
  const upto = progress * total;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.min(1, Math.max(0, upto - (i - 1)));
    if (seg <= 0) break;
    const px = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * seg;
    const py = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * seg;
    ctx.lineTo(px, py);
  }
  ctx.strokeStyle = rgba(C.petrolDeep, 0.6); ctx.lineWidth = width + 7; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = width; if (dashed) { ctx.setLineDash([16, 10]); ctx.lineDashOffset = -(t * 26); }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = rgba(C.white, 0.5); ctx.lineWidth = 2; ctx.stroke();
  // battle ticks perpendicular along the corridor
  ctx.strokeStyle = rgba(C.parchment, 0.8); ctx.lineWidth = 3;
  for (const i of [0, Math.floor(pts.length / 2), pts.length - 1]) {
    if (progress > i / total) {
      const p = pts[i];
      ctx.beginPath(); ctx.moveTo(p[0] - 11, p[1] - 15); ctx.lineTo(p[0] + 11, p[1] + 15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p[0] - 11, p[1] + 15); ctx.lineTo(p[0] + 11, p[1] - 15); ctx.stroke();
    }
  }
  ctx.restore();
  return pts;
}

// Real geographic anchors used by labels and scenes.
const GEO = {
  parana: [-58.4, -34.0],
  paranaDelta: [-58.5, -34.4],
  paranaBasin: [-54.5, -27.0],
  posadas: [-55.9, -27.4],
  buenosAires: [-58.38, -34.6],
  saoPaulo: [-46.63, -23.55],
  southAmericaCenter: [-58, -24],
  argentina: [-65, -35],
  california: [-119.4, 37.2],
  sanFrancisco: [-122.42, 37.77],
  losAngeles: [-118.24, 34.05],
  sanDiego: [-117.16, 32.72],
  lakeHodges: [-117.085, 33.058],
  escondido: [-117.09, 33.12],
  oceanside: [-117.38, 33.2],
  chulaVista: [-117.08, 32.64],
  elCajon: [-116.96, 32.79],
  encinitas: [-117.29, 33.04],
  newYork: [-74.0, 40.71],
  chicago: [-87.63, 41.88],
  europe: [2.35, 48.86],
  spain: [-3.7, 40.4],
  japan: [139.69, 35.68],
  tokyo: [139.69, 35.68],
  southAfrica: [28.05, -26.2],
  capeTown: [18.42, -33.92],
  china: [116.4, 39.9],
  australia: [133.8, -25.3],
  newZealand: [174.8, -41.3],
  britain: [-1.5, 52.5],
  atlanticCenter: [-32, 18],
  usaCenter: [-98, 39],
  northAmericaCenter: [-102, 42],
};

// All sequences use one projection for all their shots. Exposed for tests.
const SEQUENCE_PROJECTION = {
  world: 'world', trade: 'world', network: 'world', atlantic: 'world',
  northAmerica: 'northAmerica', southAmerica: 'southAmerica',
  california: 'california', sanDiego: 'sanDiego',
};

module.exports = {
  load, getProjection, project, screen, cameraDefault, cameraFocus, applyCameraPoint,
  withMapTransform, drawBase, drawArc, drawRing, drawCorridor, drawGraticule, GEO,
  SEQUENCE_PROJECTION, PALETTES, bboxOf,
};
