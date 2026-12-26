'use strict';
// Final asset library: real-data map cards and map scenes. 56 named assets.
// Data: Natural Earth via world-atlas; US Census via us-atlas. No hand-drawn coastlines.
const { defineAsset } = require('../registry');
const d3 = require('d3-geo');
const maps = require('../../final/maps');
const { C, rgba, roundRect, linear, drawGrain, drawVignette } = require('../../final/theme');
const { clamp } = require('../../final/motion');

const S = ['x', 'y', 'w', 'h', 'scale', 't', 'camera', 'palette'];
const E = { x: 60, y: 60, w: 1800, h: 960, t: 1.2 };

function cardBg(ctx, r, palette = 'dark') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  roundRect(ctx, r.x, r.y, r.w, r.h, 22);
  ctx.fillStyle = palette === 'paper' ? linear(ctx, r.x, r.y, r.x + r.w, r.y + r.h, [[0, '#F8EED4'], [1, '#DFCB9F']]) : linear(ctx, r.x, r.y, r.x + r.w, r.y + r.h, [[0, '#0F3940'], [1, '#071E24']]);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  roundRect(ctx, r.x, r.y, r.w, r.h, 22);
  ctx.strokeStyle = palette === 'paper' ? 'rgba(40,58,55,0.4)' : rgba(C.cyan, 0.45); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

function drawRegionCard(ctx, feature, opts = {}) {
  const r = { x: opts.x ?? E.x, y: opts.y ?? E.y, w: opts.w ?? E.w, h: opts.h ?? E.h };
  const palette = opts.palette || 'dark';
  cardBg(ctx, r, palette);
  const pad = 46;
  let proj;
  if (feature.__kind === 'usStates') proj = d3.geoAlbersUsa();
  else proj = d3.geoMercator();
  try {
    proj.fitExtent([[r.x + pad, r.y + pad], [r.x + r.w - pad, r.y + r.h - pad]], feature);
  } catch (e) { proj = d3.geoMercator().fitExtent([[r.x + pad, r.y + pad], [r.x + r.w - pad, r.y + r.h - pad]], feature); }
  const path = d3.geoPath(proj, ctx);
  // ocean graticule + texture
  ctx.save();
  roundRect(ctx, r.x, r.y, r.w, r.h, 22); ctx.clip();
  const step = feature.__kind === 'county' ? 0.25 : feature.__kind === 'state' ? 1 : 10;
  ctx.strokeStyle = palette === 'paper' ? 'rgba(40,70,64,0.14)' : rgba(C.cyan, 0.12); ctx.lineWidth = 1.4;
  ctx.beginPath(); path(d3.geoGraticule().step([step, step])()); ctx.stroke();
  // soft halo shadow under land
  ctx.save(); ctx.translate(0, 10); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); path(feature); ctx.fill(); ctx.restore();
  const lf = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  if (palette === 'paper') { lf.addColorStop(0, '#E9B665'); lf.addColorStop(1, '#C8783F'); }
  else { lf.addColorStop(0, '#F2C177'); lf.addColorStop(0.55, '#D69A55'); lf.addColorStop(1, '#B16A3B'); }
  ctx.beginPath(); path(feature); ctx.fillStyle = lf; ctx.fill();
  ctx.strokeStyle = palette === 'paper' ? '#354B45' : rgba(C.cyanSoft, 0.85); ctx.lineWidth = 3; ctx.stroke();
  // subtle interior contour hatch inside land
  ctx.save(); ctx.beginPath(); path(feature); ctx.clip();
  ctx.strokeStyle = 'rgba(70,40,20,0.18)'; ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) { const yy = r.y + 20 + i * (r.h / 22); ctx.beginPath(); ctx.moveTo(r.x + 10, yy); ctx.lineTo(r.x + r.w - 10, yy + 18); ctx.stroke(); }
  ctx.restore();
  // corner locator dot and rule
  ctx.strokeStyle = rgba(C.cyan, 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x + 34, r.y + r.h - 38); ctx.lineTo(r.x + r.w - 34, r.y + r.h - 38); ctx.stroke();
  ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(r.x + 34, r.y + 34, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// wrap feature with kind tag
function tag(feature, kind) { return Object.assign(Object.create(Object.getPrototypeOf(feature)), feature, { __kind: kind }); }
// use a plain copy so prototypes stay standard
function asFeature(feature, kind) { return { type: 'Feature', id: feature.id, properties: feature.properties, geometry: feature.geometry, __kind: kind }; }

const COUNTRIES = [
  ['argentina', 'Argentina', 'Argentina'], ['brazil', 'Brazil', 'Brazil'], ['paraguay', 'Paraguay', 'Paraguay'],
  ['uruguay', 'Uruguay', 'Uruguay'], ['bolivia', 'Bolivia', 'Bolivia'], ['chile', 'Chile', 'Chile'], ['peru', 'Peru', 'Peru'],
  ['ecuador', 'Ecuador', 'Ecuador'], ['colombia', 'Colombia', 'Colombia'], ['venezuela', 'Venezuela', 'Venezuela'],
  ['usa', 'United States', 'United States of America'], ['canada', 'Canada', 'Canada'], ['mexico', 'Mexico', 'Mexico'],
  ['japan', 'Japan', 'Japan'], ['southAfrica', 'South Africa', 'South Africa'], ['spain', 'Spain', 'Spain'],
  ['france', 'France', 'France'], ['uk', 'United Kingdom', 'United Kingdom'], ['italy', 'Italy', 'Italy'],
  ['portugal', 'Portugal', 'Portugal'], ['germany', 'Germany', 'Germany'], ['china', 'China', 'China'],
  ['australia', 'Australia', 'Australia'], ['newZealand', 'New Zealand', 'New Zealand'], ['india', 'India', 'India'],
  ['indonesia', 'Indonesia', 'Indonesia'],
];
const STATES = ['California', 'Texas', 'Florida', 'New York', 'Arizona', 'Oregon', 'Washington', 'Nevada', 'Colorado', 'Utah', 'Hawaii', 'Illinois'];
const COUNTIES = ['San Diego', 'Los Angeles', 'Orange', 'Riverside', 'Imperial', 'Kern'];

function registerMap() {
  const c = maps.load();
  for (const [key, name, sourceName] of COUNTRIES) {
    const feature = c.countryByName(sourceName);
    if (!feature) throw new Error(`country missing ${sourceName}`);
    defineAsset({
      id: `f.map.country.${key}`, type: 'map', name: `${name} map card`, description: `Real Natural Earth outline of ${name} on a data card`, settings: S,
      example: `drawAsset(ctx, 'f.map.country.${key}', exampleOpts)`, exampleOpts: { ...E, palette: 'dark' },
      render(ctx, opts = {}) { drawRegionCard(ctx, asFeature(feature, 'country'), { ...E, ...opts }); },
    });
  }
  for (const name of STATES) {
    const feature = c.stateByName(name); if (!feature) throw new Error(`state missing ${name}`);
    const key = name.toLowerCase().replace(/\s+/g, '');
    defineAsset({
      id: `f.map.state.${key}`, type: 'map', name: `${name} state map card`, description: `Real US Census outline of ${name}`, settings: S,
      example: `drawAsset(ctx, 'f.map.state.${key}', exampleOpts)`, exampleOpts: { ...E, palette: 'dark' },
      render(ctx, opts = {}) { drawRegionCard(ctx, asFeature(feature, 'usStates'), { ...E, ...opts }); },
    });
  }
  for (const name of COUNTIES) {
    const feature = c.countyByName(name); if (!feature) throw new Error(`county missing ${name}`);
    const key = name.toLowerCase().replace(/\s+/g, '');
    defineAsset({
      id: `f.map.county.${key}`, type: 'map', name: `${name} County map card`, description: `Real US Census boundary of ${name} County`, settings: S,
      example: `drawAsset(ctx, 'f.map.county.${key}', exampleOpts)`, exampleOpts: { ...E, palette: 'dark' },
      render(ctx, opts = {}) { drawRegionCard(ctx, asFeature(feature, 'county'), { ...E, ...opts }); },
    });
  }
}
registerMap();

function mapScene(ctx, opts, cfg) {
  const t = opts.t ?? 0;
  maps.drawBase(ctx, { kind: cfg.kind, camera: cfg.camera || maps.cameraDefault(), palette: cfg.palette || 'dark', highlight: cfg.highlight || [], caFill: cfg.caFill, accent: cfg.accent });
  if (cfg.routes) for (const r of cfg.routes) maps.drawArc(ctx, { kind: cfg.kind, camera: cfg.camera, route: { ...r, progress: r.progress === undefined ? 1 : r.progress }, t });
  if (cfg.rings) for (const r of cfg.rings) maps.drawRing(ctx, { kind: cfg.kind, camera: cfg.camera, lonlat: r.lonlat, radius: r.radius || 48, color: r.color || C.cyan, fill: r.fill, t, pulse: 0.3 });
  if (cfg.corridor) maps.drawCorridor(ctx, { kind: cfg.kind, camera: cfg.camera, points: cfg.corridor, progress: 1, t });
}

const mapSceneDefs = [
  ['f.map.scene.worldDark', 'World map, dark', 'Equal Earth world with graticule and real country borders', (ctx, o) => mapScene(ctx, o, { kind: 'world', palette: 'dark', highlight: ['Argentina', 'Brazil'] })],
  ['f.map.scene.worldPaper', 'World map, paper', 'Paper-style Equal Earth world map', (ctx, o) => mapScene(ctx, o, { kind: 'world', palette: 'paper', highlight: ['Argentina'] })],
  ['f.map.scene.worldNetwork', 'World network map', 'World map with three illustrative spread arcs', (ctx, o) => mapScene(ctx, o, { kind: 'world', palette: 'dark', highlight: ['Argentina', 'Brazil', 'United States of America', 'Japan', 'South Africa'], routes: [{ from: maps.GEO.paranaDelta, to: maps.GEO.california, bend: -0.24, color: C.cyan }, { from: maps.GEO.paranaDelta, to: maps.GEO.europe, bend: 0.2, color: C.amber }, { from: maps.GEO.paranaDelta, to: maps.GEO.japan, bend: 0.16, color: C.cyan }] })],
  ['f.map.scene.worldTrade', 'Atlantic trade chart', 'World map focused on the South Atlantic trade route', (ctx, o) => mapScene(ctx, o, { kind: 'world', palette: 'dark', camera: maps.cameraFocus('world', [-32, 12], 1.52), highlight: ['Argentina', 'Brazil', 'Spain', 'Portugal'], routes: [{ from: maps.GEO.buenosAires, to: maps.GEO.spain, bend: 0.22, color: C.amber }] })],
  ['f.map.scene.southAmericaBasin', 'South America and Parana basin', 'Mercator South America with Parana basin highlight and ring', (ctx, o) => mapScene(ctx, o, { kind: 'southAmerica', palette: 'dark', highlight: ['Argentina', 'Brazil', 'Paraguay', 'Uruguay'], rings: [{ lonlat: maps.GEO.paranaBasin, radius: 80, color: C.amber, fill: true }] })],
  ['f.map.scene.northAmericaWest', 'Western North America', 'Albers North America with California highlighted', (ctx, o) => mapScene(ctx, o, { kind: 'northAmerica', palette: 'dark', highlight: ['United States of America', 'Mexico'] })],
  ['f.map.scene.californiaHighlight', 'California state map', 'Mercator California with real county lines and highlighted San Diego', (ctx, o) => mapScene(ctx, o, { kind: 'california', palette: 'dark' })],
  ['f.map.scene.sanDiegoCounty', 'San Diego County map', 'Mercator San Diego County with real neighbours, Lake Hodges and corridor', (ctx, o) => mapScene(ctx, o, { kind: 'sanDiego', palette: 'dark', corridor: [maps.GEO.oceanside, maps.GEO.escondido, maps.GEO.lakeHodges, maps.GEO.elCajon, maps.GEO.chulaVista] })],
];
for (const [id, name, desc, render] of mapSceneDefs) {
  defineAsset({ id, type: 'map', name, description: desc, settings: S, example: `drawAsset(ctx, '${id}', exampleOpts)`, exampleOpts: { t: 1.2 }, render: (ctx, opts = {}) => render(ctx, opts) });
}

const featureDefs = [
  ['f.map.feature.paranaRiver', 'Parana River overlay', 'South America map with the Parana River drawn through the basin', (ctx, o) => {
    maps.drawBase(ctx, { kind: 'southAmerica', highlight: ['Argentina', 'Brazil', 'Paraguay', 'Uruguay'], palette: 'dark' });
    ctx.save(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const river = [[-48.5, -20.5], [-51.2, -22.8], [-52.8, -24.6], [-54.2, -25.8], [-54.9, -27.5], [-56.4, -29.3], [-57.8, -31.2], [-58.6, -33.2], [-58.5, -34.4]];
    ctx.beginPath(); river.forEach((ll, i) => { const p = maps.project('southAmerica', ll); if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }); ctx.stroke();
    ctx.strokeStyle = rgba(C.white, 0.5); ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
  }],
  ['f.map.feature.lakeHodges', 'Lake Hodges county overlay', 'San Diego County map with Lake Hodges lake and target ring', (ctx, o) => {
    maps.drawBase(ctx, { kind: 'sanDiego', palette: 'dark' });
    maps.drawRing(ctx, { kind: 'sanDiego', lonlat: maps.GEO.lakeHodges, radius: 62, color: C.cyan, fill: true, t: o.t || 0 });
    const p = maps.project('sanDiego', maps.GEO.lakeHodges);
    ctx.save(); ctx.fillStyle = '#7BD5D2'; ctx.beginPath(); ctx.arc(p[0], p[1], 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }],
  ['f.map.feature.sanDiegoCorridor', 'San Diego combat corridor', 'San Diego County with illustrative combat corridor along the coast and foothills', (ctx, o) => {
    maps.drawBase(ctx, { kind: 'sanDiego', palette: 'dark' });
    maps.drawCorridor(ctx, { kind: 'sanDiego', points: [maps.GEO.oceanside, maps.GEO.escondido, maps.GEO.lakeHodges, maps.GEO.elCajon, maps.GEO.chulaVista], progress: 1, t: o.t || 0 });
  }],
  ['f.map.feature.usScaleLine', 'US scale comparison line', 'United States Albers map with a line from New York to Chicago', (ctx, o) => {
    maps.drawBase(ctx, { kind: 'northAmerica', palette: 'dark', highlight: ['United States of America'], caFill: '#D9C59A' });
    maps.drawArc(ctx, { kind: 'northAmerica', route: { from: maps.GEO.newYork, to: maps.GEO.chicago, bend: 0.1, color: C.amber, width: 7, arrow: true }, t: o.t || 0 });
  }],
];
for (const [id, name, desc, render] of featureDefs) {
  defineAsset({ id, type: 'map', name, description: desc, settings: S, example: `drawAsset(ctx, '${id}', exampleOpts)`, exampleOpts: { t: 1.2 }, render: (ctx, opts = {}) => render(ctx, opts) });
}

module.exports = { drawRegionCard, COUNTRIES, STATES, COUNTIES, mapSceneDefs, featureDefs };
