'use strict';
// Real-data map scenes (Natural Earth + US Census TopoJSON via d3-geo).
const { C, rgba, roundRect, linear, star4 } = require('./theme');
const { TAU, clamp, lerp, easeInOutCubic, easeOutCubic, easeInOutSine, makeRng, pulse } = require('./motion');
const maps = require('./maps');
const core = require('./core');
const { dashedPath, mapAmbient, barcodeStrip, dustMotes } = core;
const { GEO } = maps;
const A = require('../assets');

function mixCam(a, b, e) { return { zoom: lerp(a.zoom, b.zoom, e), panX: lerp(a.panX || 0, b.panX || 0, e), panY: lerp(a.panY || 0, b.panY || 0, e) }; }

function camFor(cfg, e, p) {
  const kind = cfg.map, id = cfg.id, lt = p;
  const base = { zoom: 1 + 0.028 * easeInOutSine(p), panX: 0, panY: 0 };
  const focus = (ll, z) => mixCam(maps.cameraDefault(), maps.cameraFocus(kind, ll, z), easeInOutSine(clamp(p / 0.72)));
  if (id === 'S11a') return focus([-117.08, 32.98], 1.42);
  if (id === 'S10a') return focus(GEO.sanDiego, 1.16);
  if (id === 'S67') return focus(GEO.lakeHodges, 1.40);
  if (id === 'S68') return focus(GEO.lakeHodges, 1.34);
  if (id === 'S71') return focus(GEO.lakeHodges, 1.18);
  if (id === 'S72') return focus(GEO.lakeHodges, 1.28);
  if (id === 'S73') return focus(GEO.lakeHodges, 1.22);
  if (id === 'S155') return focus(GEO.lakeHodges, 1.28);
  if (id === 'S27' || id === 'S36') return focus([-55.5, -27.5], 1.10);
  if (id === 'S37') return focus([-27, 14], 1.40);
  if (id === 'S58') return focus([-15, 18], 1.34);
  if (id === 'S117') return focus([-55, -14], 1.34);
  if (id === 'S118') return focus([10, 16], 1.36);
  if (id === 'S119') return focus([108, 8], 1.40);
  if (id === 'S126') return focus([0, 24], 1.12);
  if (id === 'S127') return focus([-18, 26], 1.18);
  if (id === 'S93' || id === 'S94' || id === 'S95') return focus([-91, 39], 1.16);
  return base;
}

function ring(ctx, kind, cam, ll, radius, color, prog, t, o = {}) {
  return maps.drawRing(ctx, { kind, camera: cam, lonlat: ll, radius, color, progress: prog, pulse: o.pulse === undefined ? 0.6 : o.pulse, width: o.width || 5, fill: o.fill, t });
}
function arc(ctx, kind, cam, from, to, progress, color, t, o = {}) {
  return maps.drawArc(ctx, { kind, camera: cam, t, route: { from, to, progress, color, width: o.width || 5, bend: o.bend === undefined ? -0.22 : o.bend, alpha: o.alpha === undefined ? 0.85 : o.alpha, dashes: o.dashes !== false, arrow: o.arrow } });
}
function clamp01(x) { return clamp(x); }

function drawMap(ctx, t, lt, p, cfg) {
  const kind = cfg.map, mode = cfg.mode, id = cfg.id;
  let extra = 0;
  const cam = camFor(cfg, null, p);
  const e = easeInOutSine(p);
  // highlight sets
  let highlight = [], palette = 'dark', caFill;
  if (kind === 'world') highlight = ['United States of America', 'Mexico', 'Brazil', 'Argentina', 'Chile', 'Uruguay', 'Paraguay', 'Spain', 'Portugal', 'France', 'Italy', 'United Kingdom', 'Japan', 'China', 'South Africa', 'Australia', 'New Zealand'];
  if (kind === 'northAmerica') highlight = ['United States of America'];
  if (mode === 'southAmerica' || mode === 'southAmericaFlood') highlight = ['Argentina', 'Brazil', 'Paraguay', 'Uruguay', 'Bolivia', 'Chile'];
  maps.drawBase(ctx, { kind, camera: cam, palette, highlight });
  const proj = (ll) => maps.screen(kind, ll, cam);
  const nb = mapAmbient(ctx, t, id, palette); extra += nb.fg;
  let extraLabels = [];

  if (mode === 'worldNetwork' || mode === 'worldSpread' || mode === 'worldDamage' || mode === 'worldPathogen') {
    const origin = GEO.buenosAires;
    const dests = mode === 'worldSpread'
      ? [GEO.california, GEO.europe, GEO.japan, GEO.southAfrica, GEO.australia, GEO.newZealand, GEO.china]
      : [GEO.california, GEO.europe, GEO.japan, GEO.southAfrica, GEO.australia, GEO.newZealand, GEO.china];
    // network arcs
    for (let i = 0; i < dests.length; i++) {
      const prog = easeOutCubic(clamp((p * 1.5 - i * 0.09)));
      if (prog <= 0) continue;
      const red = (mode === 'worldPathogen' && (id === 'S128' || (id === 'S127' && i < 3)));
      const col = red ? C.red : (mode === 'worldDamage' ? (i % 2 ? C.amber : '#E58A4A') : C.cyan);
      const a = arc(ctx, kind, cam, origin, dests[i], prog, col, t, { width: red ? 5.5 : 4.6, bend: i % 2 ? 0.2 : -0.22 }); extra++;
      const endPt = a.end; const dist = Math.hypot(endPt[0] - a.a[0], endPt[1] - a.a[1]);
      if (dist > 40) { star4(ctx, endPt[0], endPt[1], 10 + 3 * Math.sin(t * 4 + i), red ? '#FFD2C2' : '#E7FBF6', 0.55 + 0.25 * Math.sin(t * 3 + i)); extra++; }
      ring(ctx, kind, cam, dests[i], 22 + (i % 3) * 3, col, prog, t, { width: 4, pulse: 0.5 }); extra++;
    }
    ring(ctx, kind, cam, origin, 26, C.amber, clamp(p * 2.5), t, { fill: true, width: 5 }); extra++;
    if (id === 'S128') { ctx.fillStyle = 'rgba(170,40,28,0.14)'; ctx.fillRect(0, 0, 1920, 1080); extra++; }
    if (mode === 'worldSpread') {
      for (let i = 0; i < dests.length; i++) {
        const pt = proj(dests[i]); const prog = easeOutCubic(clamp(p * 1.5 - i * 0.09));
        if (prog > 0.2) {
          ctx.strokeStyle = rgba(C.amber, 0.9); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(pt[0], pt[1] - 16); ctx.lineTo(pt[0], pt[1] - 68); ctx.stroke();
          ctx.fillStyle = i % 2 ? C.amber : C.cyan; ctx.beginPath(); ctx.moveTo(pt[0], pt[1] - 68); ctx.lineTo(pt[0] + 44, pt[1] - 56); ctx.lineTo(pt[0], pt[1] - 44); ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.5); ctx.lineWidth = 2; ctx.stroke(); extra++;
        }
      }
    }
    if (mode === 'worldDamage') {
      for (const ll of [GEO.california, GEO.europe, GEO.japan, GEO.southAfrica, GEO.australia, GEO.newZealand, GEO.sanDiego]) {
        ring(ctx, kind, cam, ll, 34, '#E58A4A', clamp(p * 1.8), t, { width: 4, pulse: 1 }); extra++;
        const pt = proj(ll); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; ctx.strokeStyle = rgba(C.amber, 0.65); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(pt[0] + Math.cos(a) * 44, pt[1] + Math.sin(a) * 44); ctx.lineTo(pt[0] + Math.cos(a) * 62, pt[1] + Math.sin(a) * 62); ctx.stroke(); extra++; }
      }
    }
    if (mode === 'worldPathogen') {
      // spore clusters and target reticle
      const centers = id === 'S126' ? [GEO.europe] : (id === 'S127' ? [GEO.europe, GEO.california, GEO.southAfrica] : [GEO.europe, GEO.california, GEO.europe, GEO.japan, GEO.southAfrica, GEO.australia, GEO.newZealand, GEO.china]);
      centers.forEach((ll, i) => {
        const pt = proj(ll); const grow = clamp(p * 1.4 - i * 0.06);
        if (grow <= 0) return;
        if (id === 'S126') {
          // red target reticle
          ctx.strokeStyle = C.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(pt[0], pt[1], 66 + 6 * Math.sin(t * 4), 0, TAU); ctx.stroke();
          ctx.beginPath(); ctx.arc(pt[0], pt[1], 38, 0, TAU); ctx.stroke();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(pt[0] + dx * 22, pt[1] + dy * 22); ctx.lineTo(pt[0] + dx * 92, pt[1] + dy * 92); ctx.stroke(); }
          ctx.fillStyle = rgba(C.red, 0.3 + 0.15 * Math.sin(t * 5)); ctx.beginPath(); ctx.arc(pt[0], pt[1], 22, 0, TAU); ctx.fill(); extra += 4;
        } else {
          ctx.save();
          for (let k = 0; k < 3; k++) { const rr = (26 + k * 22) * grow + 8 * Math.sin(t * 3 + i + k); ctx.strokeStyle = rgba(C.red, 0.75 - k * 0.18); ctx.lineWidth = 5 - k; ctx.beginPath(); ctx.arc(pt[0], pt[1], rr, 0, TAU); ctx.stroke(); extra++; }
          const rng = makeRng('spore' + i + id);
          for (let k = 0; k < 7; k++) { const a = rng.range(0, TAU), len = (22 + rng.next() * 44) * grow; ctx.strokeStyle = rgba('#FFB58A', 0.7); ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pt[0] + Math.cos(a) * 10, pt[1] + Math.sin(a) * 10); ctx.lineTo(pt[0] + Math.cos(a + 0.3) * len * 0.6, pt[1] + Math.sin(a + 0.3) * len * 0.6); ctx.lineTo(pt[0] + Math.cos(a) * len, pt[1] + Math.sin(a) * len); ctx.stroke(); extra++; }
          ctx.fillStyle = rgba(C.red, 0.45); ctx.beginPath(); ctx.arc(pt[0], pt[1], 20 + 4 * Math.sin(t * 4 + i), 0, TAU); ctx.fill(); extra++;
          ctx.restore();
        }
      });
    }
    // S117/S118/S119 focus-flavour overlays
    if (id === 'S117') { ring(ctx, kind, cam, GEO.lakeHodges, 44, C.amber, clamp(p * 1.6), t, { width: 5, pulse: 1 }); extra++; }
    if (id === 'S118' || id === 'S119') { barcodeStrip(ctx, 1380, 350, 300, 70, { seed: 21, accent: id === 'S119' ? C.amber : C.cyan }); extra++; }
    if (id === 'S57' || id === 'S58') {
      // one shared outline pulse around network core
      for (let i = 0; i < 3; i++) { const rr = 60 + ((lt * 44 + i * 50) % 150); ctx.strokeStyle = rgba(C.cyan, 0.3 * (1 - rr / 220)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(proj(GEO.europe)[0], proj(GEO.europe)[1], rr * 2.6, 0, TAU); ctx.stroke(); extra++; }
    }
    if (id === 'S126' || id === 'S127' || id === 'S128') {
      // scenario warning corner motif (graphic, no text)
      ctx.strokeStyle = rgba(C.red, 0.65); ctx.lineWidth = 5; ctx.setLineDash([16, 12]); roundRect(ctx, 60, 60, 1800, 960, 26); ctx.stroke(); ctx.setLineDash([]); extra++;
    }
  } else if (mode === 'northAmerica' || mode === 'northAmericaAmazon') {
    const pa = proj(GEO.california), ps = proj(GEO.sanDiego);
    ring(ctx, kind, cam, GEO.california, 54, C.amber, clamp(p * 2.2), t, { fill: false, width: 5, pulse: 0.5 }); extra++;
    ring(ctx, kind, cam, GEO.sanDiego, 30, C.cyan, clamp(p * 2.6 - 0.2), t, { fill: true, width: 4, pulse: 0.8 }); extra++;
    // small locator arrow from county dot
    ctx.strokeStyle = rgba(C.cyan, 0.55); ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(ps[0], ps[1], 52 + 5 * Math.sin(t * 3), 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++;
    // California coastline glow arc
    ctx.strokeStyle = rgba(C.amber, 0.5); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pa[0] - 18, pa[1] - 46); ctx.quadraticCurveTo(pa[0] + 8, pa[1], pa[0] - 20, pa[1] + 44); ctx.stroke(); extra++;
    if (mode === 'northAmericaAmazon') {
      // inset card: real South America basin context
      const ix = 120, iy = 640, iw = 430, ih = 310;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
      roundRect(ctx, ix - 8, iy - 8, iw + 16, ih + 16, 22); ctx.fillStyle = 'rgba(6,24,28,0.92)'; ctx.fill(); ctx.restore();
      const icz = 2.15, icx = ix + iw / 2, icy = iy + ih / 2;
      const ipr = maps.project('southAmerica', GEO.paranaBasin);
      const insetCam = { zoom: icz, panX: icx - 960 - (ipr[0] - 960) * icz, panY: icy - 540 - (ipr[1] - 540) * icz };
      maps.drawBase(ctx, { kind: 'southAmerica', camera: insetCam, rect: { x: ix, y: iy, w: iw, h: ih, r: 16 }, palette: 'dark', highlight: ['Argentina', 'Brazil', 'Paraguay', 'Uruguay'], texture: false });
      maps.drawRing(ctx, { kind: 'southAmerica', camera: insetCam, lonlat: GEO.paranaBasin, radius: 40, color: C.amber, progress: 1, width: 4, pulse: 0.5, t, fill: true });
      roundRect(ctx, ix, iy, iw, ih, 16); ctx.strokeStyle = rgba(C.amber, 0.7); ctx.lineWidth = 3; ctx.stroke(); extra += 2;
      extraLabels.push({ id: 'insetCap', text: 'Amazon basin', role: 'note', size: 30, plate: 'paper', accent: C.amber, anchor: 'custom', x: ix + 6, y: iy - 52, maxWidth: 320, priority: 2 });
    }
  } else if (mode === 'california') {
    const ps = proj(GEO.sanDiego);
    ring(ctx, kind, cam, GEO.sanDiego, 44, C.cyan, clamp(p * 2.2), t, { fill: false, width: 5, pulse: 0.8 }); extra++;
    // state outline pulse at coast
    const sf = proj(GEO.sanFrancisco), la = proj(GEO.losAngeles);
    ctx.strokeStyle = rgba(C.amber, 0.45); ctx.lineWidth = 5; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -(t * 22);
    ctx.beginPath(); ctx.moveTo(sf[0], sf[1]); ctx.lineTo(la[0], la[1]); ctx.lineTo(ps[0], ps[1]); ctx.stroke(); ctx.setLineDash([]); extra++;
    for (let i = 0; i < 6; i++) { const u = ((lt * 0.3 + i * 0.17) % 1); const x = lerp(la[0], ps[0], u), y = lerp(la[1], ps[1], u) - 18; star4(ctx, x, y, 8, '#FFE3AC', 0.6 * (1 - u)); extra++; }
  } else if (mode === 'countyCorridor' || mode === 'countyZoom' || mode === 'countyBand' || mode === 'countyRegional' || mode === 'countySize' || mode === 'countyFracture' || mode === 'countyTarget' || mode === 'countyHodges' || mode === 'countyDrift') {
    const corridor = [GEO.oceanside, GEO.escondido, GEO.lakeHodges, GEO.elCajon, GEO.chulaVista];
    const cp = (id === 'S10b' || id === 'S11a') ? easeInOutCubic(clamp(p * 1.15)) : 1;
    const pts = corridor.map(proj);
    if (mode === 'countyRegional') {
      // buffer band around the front
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.strokeStyle = rgba(C.amber, 0.14); ctx.lineWidth = 150; ctx.stroke();
      ctx.strokeStyle = rgba(C.amber, 0.3); ctx.lineWidth = 72; ctx.setLineDash([24, 16]); ctx.stroke();
      ctx.restore(); extra += 2;
    }
    if (mode === 'countyBand') {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.strokeStyle = rgba(C.amber, 0.2); ctx.lineWidth = 26; ctx.stroke();
      ctx.restore(); extra++;
      // tiny bags at the coast
      A.drawAsset(ctx, 'f.prop.trashBag', { x: pts[0][0] - 28, y: pts[0][1] + 12, scale: 0.24, t }); extra++;
      if (id === 'S109') {
        const rng = makeRng('band-dots');
        for (let i = 0; i < 80; i++) { const seg = Math.min(pts.length - 2, Math.floor(rng.next() * (pts.length - 1))), u = rng.next(); const x = lerp(pts[seg][0], pts[seg + 1][0], u) + rng.range(-34, 34), y = lerp(pts[seg][1], pts[seg + 1][1], u) + rng.range(-34, 34); ctx.fillStyle = rgba(C.amber, rng.range(0.3, 0.8)); ctx.beginPath(); ctx.arc(x, y, rng.range(2, 5), 0, TAU); ctx.fill(); extra++; }
      }
    }
    const corridorColor = (mode === 'countyFracture' || mode === 'countyTarget') ? C.red : C.amber;
    maps.drawCorridor(ctx, { kind, camera: cam, points: corridor, progress: cp, color: corridorColor, width: mode === 'countyBand' ? 4 : 7, t }); extra++;
    // nodes along front
    for (let i = 0; i < pts.length; i++) { if (cp > i / (pts.length - 1)) { ring(ctx, kind, cam, corridor[i], 15, i === 1 ? C.cyan : C.amber, 1, t, { width: 3, pulse: 0.6 }); extra++; } }
    // directional arrows on both sides of the line (standoff) for corridor/target/regional
    if (mode === 'countyCorridor' || mode === 'countyTarget' || mode === 'countyRegional') {
      for (let k = 0; k < 3; k++) {
        const a = pts[k * 2 + 1] || pts[2];
        ctx.strokeStyle = rgba(C.cyan, 0.7); ctx.lineWidth = 4;
        const nx = 34, ny = -42;
        ctx.beginPath(); ctx.moveTo(a[0] - nx - 26, a[1] - ny); ctx.lineTo(a[0] - nx, a[1] - ny); ctx.lineTo(a[0] - nx - 10, a[1] - ny - 12); ctx.moveTo(a[0] - nx, a[1] - ny); ctx.lineTo(a[0] - nx - 10, a[1] - ny + 12); ctx.stroke(); extra++;
        ctx.strokeStyle = rgba(C.red, 0.65);
        ctx.beginPath(); ctx.moveTo(a[0] + nx + 26, a[1] - ny); ctx.lineTo(a[0] + nx, a[1] - ny); ctx.lineTo(a[0] + nx + 10, a[1] - ny - 12); ctx.moveTo(a[0] + nx, a[1] - ny); ctx.lineTo(a[0] + nx + 10, a[1] - ny + 12); ctx.stroke(); extra++;
      }
    }
    if (mode === 'countyZoom') {
      // zoom target boxes along corridor + distance bracket
      for (let k = 0; k < 3; k++) { const a = pts[k * 2]; ctx.strokeStyle = rgba(C.cyan, 0.45); ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.strokeRect(a[0] - 54, a[1] - 46, 108, 92); ctx.setLineDash([]); extra++; }
      const y = 900; ctx.strokeStyle = rgba(C.parchment, 0.7); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(pts[0][0], y); ctx.lineTo(pts[pts.length - 1][0], y); ctx.stroke();
      for (const p2 of [pts[0], pts[pts.length - 1]]) { ctx.beginPath(); ctx.moveTo(p2[0], y - 18); ctx.lineTo(p2[0], y + 18); ctx.stroke(); }
      for (let i = 0; i <= 30; i++) { const xx = lerp(pts[0][0], pts[pts.length - 1][0], i / 30); ctx.beginPath(); ctx.moveTo(xx, y - (i % 5 === 0 ? 14 : 7)); ctx.lineTo(xx, y + (i % 5 === 0 ? 14 : 7)); ctx.stroke(); extra++; }
    }
    if (mode === 'countyFracture' || mode === 'countyTarget') {
      // jagged fracture + reticle around Lake Hodges
      const lh = proj(GEO.lakeHodges), sd = proj(GEO.sanDiego);
      const rng = makeRng('fracture' + id);
      const N = 12; const fp = [];
      for (let i = 0; i <= N; i++) { const u = i / N; const px = lerp(lh[0], sd[0], u) + (i % 2 ? 20 : -20) * (0.4 + rng.next() * 0.5), py = lerp(lh[1], sd[1], u) + (i % 2 ? -18 : 18) * rng.next(); fp.push([px, py]); }
      dashedPath(ctx, fp, easeOutCubic(clamp(p * 1.6)), C.red, 5, [10, 8], t, true); extra++;
      ring(ctx, kind, cam, GEO.lakeHodges, 48, C.amber, clamp(p * 2), t, { fill: true, width: 5, pulse: 1 }); extra++;
      ring(ctx, kind, cam, GEO.sanDiego, 72, C.cyan, clamp(p * 2 - 0.3), t, { width: 4, pulse: 0.8 }); extra++;
      if (mode === 'countyTarget') {
        const lhf = proj(GEO.lakeHodges);
        ctx.strokeStyle = rgba(C.red, 0.85); ctx.lineWidth = 5;
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(lhf[0], lhf[1], 70 + 5 * Math.sin(t * 4 + k), k * 1.57 - 0.35, k * 1.57 + 0.35); ctx.stroke(); extra++; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(lhf[0] + dx * 46, lhf[1] + dy * 46); ctx.lineTo(lhf[0] + dx * 116, lhf[1] + dy * 116); ctx.stroke(); extra++; }
      }
    }
    if (mode === 'countyHodges' || mode === 'countyDrift' || mode === 'countySize') {
      const lh = proj(GEO.lakeHodges);
      ring(ctx, kind, cam, GEO.lakeHodges, mode === 'countySize' ? 96 : 54, C.amber, clamp(p * 2), t, { fill: true, width: 5, pulse: 1 }); extra++;
      // drift wave arcs / barcode offset
      for (let k = 0; k < 4; k++) { const rr = 86 + k * 34 + ((lt * 22) % 34); ctx.strokeStyle = rgba(C.amber, 0.5 * (1 - k / 5)); ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.arc(lh[0], lh[1], rr, -0.9, 0.9); ctx.stroke(); ctx.setLineDash([]); extra++; }
      barcodeStrip(ctx, 1420, 360, 330, 72, { seed: 31, accent: C.amber, shifted: mode === 'countyDrift' ? 1 : 0 }); extra++;
      if (mode === 'countySize') {
        const loop = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; const w = 1 + 0.08 * Math.sin(a * 3); loop.push([lh[0] + Math.cos(a) * 118 * w, lh[1] + Math.sin(a) * 84 * w]); }
        dashedPath(ctx, loop, clamp(p * 1.6), C.cyan, 5, [14, 10], t, true); extra++;
      }
    }
  } else if (mode === 'southAmerica' || mode === 'southAmericaFlood') {
    const riverPts = [[-51, -20], [-53.2, -23.5], [-55.2, -26.6], GEO.posadas, [-58.0, -31.4], [-59.8, -33.6], GEO.buenosAires];
    const rp = riverPts.map((ll) => proj(ll));
    // basin glow
    const bp = proj(GEO.paranaBasin);
    const g = ctx.createRadialGradient(bp[0], bp[1], 20, bp[0], bp[1], 340);
    g.addColorStop(0, rgba(C.cyan, 0.22)); g.addColorStop(0.6, rgba(C.cyan, 0.08)); g.addColorStop(1, rgba(C.cyan, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(bp[0], bp[1] + 10, 340, 250, -0.4, 0, TAU); ctx.fill(); extra++;
    dashedPath(ctx, rp, easeInOutCubic(clamp(p * 1.5 + 0.1)), C.cyan, 7, [16, 10], t, true); extra++;
    // river pulse dots moving downstream
    for (let i = 0; i < 7; i++) {
      const u = ((lt * 0.22 + i * 0.143) % 1); const seg = Math.min(rp.length - 2, Math.floor(u * (rp.length - 1))), f = u * (rp.length - 1) - seg;
      const x = lerp(rp[seg][0], rp[seg + 1][0], f), y = lerp(rp[seg][1], rp[seg + 1][1], f);
      star4(ctx, x, y, 8, '#E7FBF6', 0.55 + 0.25 * Math.sin(t * 4 + i)); extra++;
    }
    ring(ctx, kind, cam, GEO.paranaBasin, 116, C.amber, clamp(p * 2), t, { width: 4, pulse: 0.7 }); extra++;
    ring(ctx, kind, cam, GEO.buenosAires, 18, C.amber, clamp(p * 2.4), t, { fill: true, width: 4 }); extra++;
    if (mode === 'southAmericaFlood') {
      // flood water rises in the basin and rafts form
      const flood = easeInOutCubic(clamp(p * 1.05));
      ctx.save();
      ctx.beginPath(); ctx.ellipse(bp[0], bp[1] + 10, 300 * (0.6 + flood * 0.45), 210 * (0.6 + flood * 0.45), -0.4, 0, TAU); ctx.clip();
      ctx.fillStyle = rgba('#2E8C96', 0.42); ctx.fillRect(0, 0, 1920, 1080);
      for (let i = 0; i < 14; i++) { const yy = 380 + i * 26 + ((lt * 34) % 26); ctx.strokeStyle = rgba('#D4F2EC', 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1100, yy); ctx.quadraticCurveTo(1320, yy - 10, 1520, yy + 2); ctx.stroke(); extra++; }
      ctx.restore(); extra++;
      // rain over the basin
      for (let i = 0; i < 34; i++) { const rx = 1000 + ((i * 71 + lt * 160) % 620), ry = 120 + ((i * 139 + lt * 430) % 700); ctx.strokeStyle = 'rgba(196,238,232,0.4)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 10, ry + 30); ctx.stroke(); extra++; }
      // tiny living raft of 3 queens
      const rax = bp[0] + 40 + Math.sin(t * 0.8) * 16, ray = bp[1] + 36 + Math.cos(t * 0.7) * 10;
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.fillStyle = i % 2 ? '#E6A35E' : '#F2C27B'; ctx.beginPath(); ctx.ellipse(rax + Math.cos(a) * 34, ray + Math.sin(a) * 22, 7, 4, a, 0, TAU); ctx.fill(); extra++; }
      ctx.fillStyle = C.amber; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(rax + (i - 1) * 12, ray + (i % 2) * 5, 5, 0, TAU); ctx.fill(); extra++; }
      ctx.strokeStyle = rgba(C.cyan, 0.7); ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(rax, ray, 54 + 5 * Math.sin(t * 3), 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++;
    }
  } else if (mode === 'trade') {
    // Buenos Aires to Spain, ship & cargo
    const a = arc(ctx, kind, cam, GEO.buenosAires, GEO.spain, easeInOutSine(clamp((p - 0.08) / 0.72)), C.amber, t, { width: 6, bend: -0.26, arrow: false });
    extra++;
    const shipP = clamp((p - 0.08) / 0.72);
    const idx = Math.min(a.pts.length - 1, Math.max(0, Math.floor(easeInOutSine(shipP) * (a.pts.length - 1))));
    const sp = a.pts[idx];
    // waves along route
    const rng = makeRng('trade-waves');
    for (let i = 0; i < 24; i++) { const pt = a.pts[Math.min(a.pts.length - 1, i * 2)]; const ox = rng.range(-80, 80), oy = rng.range(-60, 60); ctx.strokeStyle = rgba('#BEE9E5', 0.38); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pt[0] + ox - 16, pt[1] + oy); ctx.quadraticCurveTo(pt[0] + ox, pt[1] + oy - 7, pt[0] + ox + 16, pt[1] + oy); ctx.stroke(); extra++; }
    A.drawAsset(ctx, 'f.prop.cargoShip', { x: sp[0], y: sp[1], scale: 0.5, t, dir: 1 }); extra++;
    // crates at the South American port
    const ba = proj(GEO.buenosAires);
    A.drawAsset(ctx, 'f.prop.crateSugar', { x: ba[0] - 74, y: ba[1] + 34, scale: 0.24, t }); extra++;
    A.drawAsset(ctx, 'f.prop.crateCoffee', { x: ba[0] - 30, y: ba[1] + 42, scale: 0.22, t }); extra++;
    A.drawAsset(ctx, 'f.prop.crateProduce', { x: ba[0] - 110, y: ba[1] + 74, scale: 0.2, t }); extra++;
    ring(ctx, kind, cam, GEO.buenosAires, 26, C.amber, 1, t, { width: 4, pulse: 0.7 }); extra++;
    ring(ctx, kind, cam, GEO.spain, 30, C.cyan, clamp(p * 2), t, { width: 4, pulse: 0.7, fill: true }); extra++;
    // sea birds (simple V strokes)
    for (let i = 0; i < 5; i++) { const bx = 200 + i * 280 + Math.sin(t * 0.6 + i) * 40, by = 240 + (i % 3) * 170 + Math.abs(Math.sin(t * 1.2 + i)) * -12; ctx.strokeStyle = rgba(C.parchment, 0.6); ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx - 16, by); ctx.quadraticCurveTo(bx - 6, by - 10, bx, by); ctx.quadraticCurveTo(bx + 6, by - 10, bx + 16, by); ctx.stroke(); extra++; }
  } else if (mode === 'worldTimeline') {
    // network in the background plus a century timeline
    for (let i = 0; i < 6; i++) {
      const dests = [GEO.california, GEO.europe, GEO.japan, GEO.southAfrica, GEO.australia, GEO.newZealand];
      arc(ctx, kind, cam, GEO.buenosAires, dests[i], 1, C.cyan, t, { width: 4, bend: i % 2 ? 0.2 : -0.22 }); extra++;
      ring(ctx, kind, cam, dests[i], 20, C.cyan, 1, t, { width: 3, pulse: 0.5 }); extra++;
    }
    ring(ctx, kind, cam, GEO.buenosAires, 24, C.amber, 1, t, { width: 4, fill: true }); extra++;
    // timeline card
    const tx = 300, tw = 1320, ty = 790;
    roundRect(ctx, tx - 34, ty - 38, tw + 68, 122, 20); ctx.fillStyle = 'rgba(5,22,26,0.86)'; ctx.fill(); ctx.strokeStyle = rgba(C.cyan, 0.45); ctx.lineWidth = 2.5; ctx.stroke(); extra++;
    ctx.strokeStyle = rgba(C.parchment, 0.65); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + tw, ty); ctx.stroke();
    const fill = easeOutCubic(clamp(p));
    ctx.strokeStyle = C.amber; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + tw * fill, ty); ctx.stroke(); extra += 2;
    for (let i = 0; i < 5; i++) { const xx = tx + tw * i / 4; ctx.fillStyle = i / 4 <= fill ? C.amber : 'rgba(246,232,200,0.28)'; ctx.beginPath(); ctx.arc(xx, ty, 11, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.5); ctx.lineWidth = 2.5; ctx.stroke(); const yy = ty - 22; ctx.beginPath(); ctx.moveTo(xx, ty - 16); ctx.lineTo(xx, ty - 42); ctx.stroke(); extra += 2; }
    barcodeStrip(ctx, 770, 700, 380, 46, { seed: 41, accent: C.cyan, card: false }); extra++;
    extraLabels.push({ id: 'tl0', text: '1850s', role: 'note', size: 30, plate: 'paper', accent: C.amber, anchor: 'custom', x: tx - 16, y: ty + 50, maxWidth: 200, priority: 2 });
    extraLabels.push({ id: 'tl1', text: 'today', role: 'note', size: 30, plate: 'paper', accent: C.amber, anchor: 'custom', x: tx + tw + 16, y: ty + 50, align: 'right', maxWidth: 200, priority: 2 });
  } else if (mode === 'worldRings' || mode === 'worldOceans') {
    const pts = [GEO.california, GEO.europe, GEO.japan];
    pts.forEach((ll, i) => { ring(ctx, kind, cam, ll, 58, i === 1 ? C.amber : C.cyan, clamp(p * 2.4 - i * 0.25), t, { fill: true, width: 5, pulse: 1 }); extra++; });
    if (mode === 'worldOceans') {
      // wide ocean bands showing separation
      const pairs = [[GEO.california, GEO.japan, 0.5, C.cyan], [GEO.california, GEO.europe, -0.3, C.amber]];
      pairs.forEach(([a, b, bend, col], i) => {
        const A1 = proj(a), B1 = proj(b); const mx = (A1[0] + B1[0]) / 2, my = (A1[1] + B1[1]) / 2 - 130 * (i ? -0.4 : 0.7);
        ctx.strokeStyle = rgba(col, 0.14); ctx.lineWidth = 64; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(A1[0], A1[1]); ctx.quadraticCurveTo(mx, my, B1[0], B1[1]); ctx.stroke();
        ctx.strokeStyle = rgba(col, 0.45); ctx.lineWidth = 4; ctx.setLineDash([12, 14]); ctx.lineDashOffset = -(t * 30); ctx.beginPath(); ctx.moveTo(A1[0], A1[1]); ctx.quadraticCurveTo(mx, my, B1[0], B1[1]); ctx.stroke(); ctx.setLineDash([]); extra++;
        for (let k = 1; k <= 7; k++) { const u = k / 8, v = 1 - u; const px = v * v * A1[0] + 2 * v * u * mx + u * u * B1[0], py = v * v * A1[1] + 2 * v * u * my + u * u * B1[1]; ctx.strokeStyle = rgba('#D4F2EC', 0.55); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(px - 15, py); ctx.quadraticCurveTo(px, py - 8, px + 15, py); ctx.stroke(); extra++; }
      });
    }
  } else if (mode === 'usScale' || mode === 'usScaleDay' || mode === 'usScaleYear') {
    const a = arc(ctx, kind, cam, GEO.newYork, GEO.chicago, easeInOutSine(clamp(p * 1.1 + 0.05)), C.amber, t, { width: 8, bend: 0.18, arrow: false }); extra++;
    ring(ctx, kind, cam, GEO.newYork, 30, C.cyan, 1, t, { fill: true, width: 4, pulse: 0.7 }); extra++;
    ring(ctx, kind, cam, GEO.chicago, 30, C.amber, 1, t, { fill: true, width: 4, pulse: 0.7 }); extra++;
    // pulses along the front every few frames
    for (let i = 0; i < 10; i++) { const k = (lt * 0.5 + i * 0.1) % 1; const idx = Math.floor(k * (a.pts.length - 1)); const pt = a.pts[idx]; star4(ctx, pt[0], pt[1], 9 + (i % 3) * 3, '#FFEFC4', 0.65 * Math.sin(k * Math.PI)); extra++; }
    if (mode === 'usScaleDay') {
      // day-night arc with sun and moon dots
      ctx.strokeStyle = rgba(C.cyan, 0.35); ctx.lineWidth = 4; ctx.setLineDash([12, 12]); ctx.beginPath(); ctx.arc(960, 980, 520, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); ctx.setLineDash([]); extra++;
      const ang = Math.PI * (1.14 + 0.72 * p); const sx = 960 + Math.cos(ang) * 520, sy = 980 + Math.sin(ang) * 520;
      ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(sx, sy, 24, 0, TAU); ctx.fill(); extra++;
      ctx.fillStyle = '#D8EEF0'; ctx.beginPath(); ctx.arc(1920 - sx, sy, 18, 0, TAU); ctx.fill(); extra++;
    }
    if (mode === 'usScaleYear') {
      // calendar ring top right with 12 ticks and a sweeping hand
      const cx = 1640, cy = 250, R = 96;
      roundRect(ctx, cx - 130, cy - 126, 260, 252, 24); ctx.fillStyle = 'rgba(5,22,26,0.82)'; ctx.fill(); ctx.strokeStyle = rgba(C.amber, 0.5); ctx.lineWidth = 2.5; ctx.stroke(); extra++;
      ctx.strokeStyle = rgba(C.parchment, 0.75); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); extra++;
      for (let i = 0; i < 12; i++) { const a2 = i / 12 * TAU; ctx.strokeStyle = i === 0 ? C.amber : rgba(C.parchment, 0.65); ctx.lineWidth = i === 0 ? 6 : 3.5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a2) * (R - 16), cy + Math.sin(a2) * (R - 16)); ctx.lineTo(cx + Math.cos(a2) * R, cy + Math.sin(a2) * R); ctx.stroke(); extra++; }
      const ha = -Math.PI / 2 + lt * 0.9; ctx.strokeStyle = C.amber; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * (R - 26), cy + Math.sin(ha) * (R - 26)); ctx.stroke(); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, TAU); ctx.fill(); extra += 2;
    }
  }
  // small regional locator ticks bottom right for maps with no other corner element
  if (kind === 'sanDiego' && !['S10b', 'S11a', 'S60', 'S67', 'S68', 'S71', 'S72', 'S73', 'S74', 'S75', 'S108', 'S109', 'S155', 'S159'].includes(id)) {
    ctx.strokeStyle = rgba(C.amber, 0.5); ctx.lineWidth = 3; ctx.strokeRect(1782, 902, 60, 60); extra++;
  }
  const isWorld = kind === 'world' || kind === 'northAmerica' || kind === 'southAmerica' || kind === 'california';
  const bgCount = isWorld ? maps.load().countries.features.length + 16 : maps.load().nearby.features.length + 60;
  return {
    counts: { bg: bgCount, fg: 70 + extra }, map: { kind, camera: cam }, extraLabels,
    avoid: [{ x: 0, y: 0, w: 0, h: 0 }],
  };
}

module.exports = { drawMap };
