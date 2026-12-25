'use strict';
// M05 scenes [14400, 18000) = 240.00-300.00 s: the old assumption (three separate supercolonies),
// the test (one ant each from California, Japan and Europe in a petri dish), the expected fight
// that never came, and the single interconnected megacolony. Design space 1920x1080.
// Authored only: not rendered, not QA'd, NOT PASS.
const { PAL, rgba } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, TAU, makeRng } = require('../engine/util');
const { drawText, roundRect, registerFonts } = require('../engine/draw');
const { AntRig } = require('../rig/ant');
const { createCanvas } = require('@napi-rs/canvas');
const art3 = require('../art/m03art');
const art4 = require('../art/m04art');
const scn3 = require('./m03_scenes');
const { plate, chip, motes } = scn3.helpers;
const { buildSwarm } = require('../art/swarm');

const W = 1920, H = 1080;
const cyan = PAL.overlayCyan, amber = PAL.overlayAmber, clay = '#BD5933';

function walkPose() {
  return { crouch: 2, lean: 0.34, mandible: 0.14, antNear: { base: 1.04, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } };
}
function tapPose(t, ph) {
  const s = Math.sin(TAU * 2.6 * t + ph);
  return { crouch: 2.4, lean: 0.24, brace: 0.25, mandible: 0.1, headTilt: 0.05 + 0.03 * s, antNear: { base: 0.78 + 0.06 * s, fun: 0.04 + 0.12 * s, curl: -0.2 }, antFar: { base: 0.66 + 0.05 * Math.sin(TAU * 2.2 * t + ph + 0.5), fun: 0.1 + 0.12 * s, curl: -0.24 } };
}
function fightPose(t, ph) {
  const s = Math.sin(TAU * 2.1 * t + ph);
  return { crouch: 3.2, lean: 0.42, brace: 0.34, mandible: 0.82 + 0.12 * s, headTilt: -0.04 + 0.04 * s, antNear: { base: 1.32 + 0.12 * s, fun: 0.16 + 0.08 * s, curl: -0.46 }, antFar: { base: 1.22 + 0.1 * Math.sin(TAU * 1.7 * t + ph + 0.6), fun: 0.18, curl: -0.42 } };
}

function garden(env, seed, grain) {
  return art3.buildGarden({ createCanvas, tracker: env.tracker }, { seed, groundY: 800, grainSeed: grain });
}
function clouds(ctx, t, t0, speed, alpha) {
  for (let i = 0; i < 2; i++) {
    const sx = ((t - t0) * speed + i * 1500) % 3000 - 400, sy = 300 + i * 290;
    const cg = ctx.createRadialGradient(sx, sy, 30, sx, sy, 340);
    cg.addColorStop(0, 'rgba(20,16,8,' + alpha + ')'); cg.addColorStop(0.6, 'rgba(20,16,8,' + (alpha * 0.5).toFixed(3) + ')'); cg.addColorStop(1, 'rgba(20,16,8,0)');
    ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.6); ctx.translate(-sx, -sy); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, 340, 0, TAU); ctx.fill(); ctx.restore();
  }
}
function mapShade(ctx, t, t0, speed, alpha) {
  for (let i = 0; i < 2; i++) {
    const sx = ((t - t0) * speed + i * 1500) % 3000 - 400, sy = 430 + i * 300;
    const cg = ctx.createRadialGradient(sx, sy, 40, sx, sy, 520);
    cg.addColorStop(0, 'rgba(6,20,24,' + alpha + ')'); cg.addColorStop(0.6, 'rgba(6,20,24,' + (alpha * 0.5).toFixed(3) + ')'); cg.addColorStop(1, 'rgba(6,20,24,0)');
    ctx.save(); ctx.translate(sx, sy); ctx.scale(1.1, 0.62); ctx.translate(-sx, -sy); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, 520, 0, TAU); ctx.fill(); ctx.restore();
  }
}
function scatter(ctx, items, t, color, r) {
  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    ctx.fillStyle = rgba(color, 0.55 + 0.2 * Math.sin(TAU * 0.7 * t + p.ph * 5));
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * p.k, r * 0.62 * p.k, 0.3, 0, TAU); ctx.fill();
  }
}
function scatterSet(seed, n, x0, x1, y0, y1) {
  const rng = makeRng(seed);
  return Array.from({ length: n }, () => ({ x: rng.range(x0, x1), y: rng.range(y0, y1), k: rng.range(0.6, 1.4), ph: rng.range(0, 1) }));
}
function waves(ctx, t, n, y0, y1) {
  for (let i = 0; i < n; i++) {
    const x = ((i * 211 + t * 70 + (i % 3) * 40) % 1900) + 10, y = y0 + ((i * 53) % (y1 - y0));
    const a = 0.32 + 0.16 * Math.sin(TAU * 0.5 * t + i);
    ctx.strokeStyle = rgba('#BFE3E0', a); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 14, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
}
function gull(ctx, x, y, t, ph) {
  const f = 0.5 + 0.5 * Math.sin(TAU * 1.3 * t + ph * 6);
  ctx.strokeStyle = 'rgba(240,236,220,0.85)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 16, y - 6 * f); ctx.quadraticCurveTo(x - 8, y - 10 - 6 * f, x, y); ctx.quadraticCurveTo(x + 8, y - 10 - 6 * f, x + 16, y - 6 * f); ctx.stroke();
}
function ringDashes(ctx, cx, cy, r, col, alpha, t, n, rot) {
  ctx.strokeStyle = rgba(col, alpha); ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a0 = rot + (i / n) * TAU, a1 = a0 + (TAU / n) * 0.55;
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.86, 0, a0, a1); ctx.stroke();
  }
  const pr = r + 14 + 8 * Math.sin(TAU * 0.9 * t);
  ctx.strokeStyle = rgba(col, alpha * 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, pr, pr * 0.86, 0, 0, TAU); ctx.stroke();
}
function ringTicks(ctx, cx, cy, r, n, col, alpha, rot) {
  ctx.strokeStyle = rgba(col, alpha); ctx.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r + 22), cy + Math.sin(a) * (r + 22) * 0.86); ctx.lineTo(cx + Math.cos(a) * (r + 34), cy + Math.sin(a) * (r + 34) * 0.86); ctx.stroke();
  }
}
function bez(p0, c, p1, u) {
  const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u;
  return { x: a * p0[0] + b * c[0] + d * p1[0], y: a * p0[1] + b * c[1] + d * p1[1] };
}
function arcDashes(ctx, p0, c, p1, prog, n, col, alpha, lineW) {
  ctx.strokeStyle = rgba(col, alpha); ctx.lineWidth = lineW || 4; ctx.lineCap = 'round';
  const upto = Math.floor(n * clamp(prog, 0, 1));
  for (let i = 0; i < upto; i++) {
    const u0 = i / n, u1 = u0 + 0.55 / n;
    const a = bez(p0, c, p1, u0), b = bez(p0, c, p1, u1);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}
// top-down petri dish (drawn in design space): rim ticks, agar specks, glare arcs
function petri(ctx, cx, cy, R, t, rot) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,24,26,0.35)'; ctx.beginPath(); ctx.ellipse(cx + 6, cy + 10, R + 10, R + 10, 0, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, 20, cx, cy, R);
  g.addColorStop(0, 'rgba(226,232,206,0.96)'); g.addColorStop(0.7, 'rgba(196,208,178,0.94)'); g.addColorStop(1, 'rgba(150,172,150,0.95)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R - 20, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(236,244,240,0.9)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, R - 12, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,140,136,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(214,232,226,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const a = rot + (i / 24) * TAU, a1 = a + (TAU / 24) * 0.5;
    ctx.beginPath(); ctx.arc(cx, cy, R - 32, a, a1); ctx.stroke();
  }
  // agar specks (20) and drops (8)
  const rng = makeRng('m05-agar');
  for (let i = 0; i < 20; i++) {
    const a = rng.range(0, TAU), rr = rng.range(0.18, 0.85) * R;
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, al = 0.35 + 0.2 * Math.sin(TAU * 0.8 * t + i);
    ctx.fillStyle = 'rgba(110,130,104,' + al.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, 2.6 + (i % 3), 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.3, rr = R * (0.42 + 0.1 * Math.sin(TAU * 0.6 * t + i));
    const x = cx + Math.cos(a + 0.2 * Math.sin(TAU * 0.4 * t + i)) * rr, y = cy + Math.sin(a) * rr;
    ctx.fillStyle = 'rgba(250,246,226,0.75)'; ctx.beginPath(); ctx.ellipse(x, y, 8 + 2 * Math.sin(TAU * 1.1 * t + i), 5, a, 0, TAU); ctx.fill();
  }
  // glare arcs (3)
  ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = rot * 0.5 + 3.6 + i * 0.42;
    ctx.beginPath(); ctx.arc(cx, cy, R - 46 - i * 16, a, a + 0.34); ctx.stroke();
  }
  ctx.restore();
}
function petriLabels(ctx, t, pts) {
  for (const p of pts) chip(ctx, p.x, p.y, p.label, cyan, smoothstep(p.t0, p.t0 + 0.5, t), 22);
}

// ------------------------------------------------------------------------------------
// S47 [14400,14740) 240.00-245.67 — the old assumption: three separate supercolonies.
// ------------------------------------------------------------------------------------
function buildS47(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art4.buildTradeMap({ createCanvas, tracker });
  // Hand-off from M04 S46 (FIXES 240.0-241.7 s): the swarm march continues on screen for the
  // narration tail, then cross-dissolves into the world chart. Uses the same shared swarm asset as S46.
  const sw = buildSwarm({ createCanvas, tracker });
  tracker.add('fg', 'region_rings', 3); tracker.add('fg', 'ring_ticks', 24); tracker.add('fg', 'route_dashes', 36);
  tracker.add('fg', 'wave_marks', 14); tracker.add('fg', 'gulls', 8); tracker.add('fg', 'label_chips', 3); tracker.add('fg', 'tick_marks', 20);
  const spots = [{ p: [268, 300], r: 96, label: 'California', t0: 242.4 }, { p: [980, 330], r: 104, label: 'Europe', t0: 244.3 }, { p: [1630, 310], r: 92, label: 'Japan', t0: 245.1 }];
  const origin = [700, 640];
  const T_CHART = 241.73; // chart starts to appear after the S46 hand-off range
  return {
    id: 'S47', layer: world.layer, tracker,
    summary: 'Hand-off: S46 swarm march continues 240.0-241.7 s, then cross-dissolves to the illustrative world chart: three separate dashed rings around California, Europe and Japan, dashed sea arcs from South America; plate "a reasonable assumption"',
    crowdAt(t) { return t >= 240 && t < 241.72 ? sw.crowdAt(t) : []; },
    draw(ctx, t) {
      const chartA = smoothstep(241.42, 241.72, t);
      if (chartA < 1) sw.draw(ctx, t, { alpha: 1 - chartA });
      if (chartA > 0) {
        const z = 1 + 0.045 * clamp((t - T_CHART) / 3.94, 0, 1);
        ctx.save(); ctx.globalAlpha = chartA;
        ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
        ctx.drawImage(world.layer, 0, 0, W, H);
        waves(ctx, t, 14, 420, 920);
        mapShade(ctx, t, 240, 300, 0.26);
        for (let i = 0; i < 8; i++) gull(ctx, ((i * 271 + t * 34) % 1900) + 10, 150 + ((i * 67) % 220), t, i);
        for (let i = 0; i < 20; i++) { const x = 120 + i * 90, y = 990; ctx.strokeStyle = rgba('#F5DFAC', 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - (i % 2 ? 12 : 20)); ctx.stroke(); }
        for (let i = 0; i < spots.length; i++) {
          const s = spots[i], prog = smoothstep(241.8 + i * 0.5, 242.4 + i * 0.5, t);
          arcDashes(ctx, origin, [(origin[0] + s.p[0]) / 2, Math.min(origin[1], s.p[1]) - 90], s.p, prog, 12, cyan, 0.75, 4);
          ringDashes(ctx, s.p[0], s.p[1], s.r, amber, 0.9, t, 10, i * 0.4 + 0.1 * t);
          ringTicks(ctx, s.p[0], s.p[1], s.r, 8, amber, 0.8, 0.2 * t);
        }
        ctx.restore();
        plate(ctx, 140, 140, 820, 94, 'a reasonable assumption', 'three separate supercolonies, far apart', amber, smoothstep(241.85, 242.3, t));
        petriLabels(ctx, t, spots.map((s) => ({ x: s.p[0] - 60, y: s.p[1] + s.r + 18, label: s.label, t0: s.t0 })));
      }
    },
  };
}

// ------------------------------------------------------------------------------------
// S48 [14740,15140) 245.67-252.33 — separated by literal oceans: it made sense.
// ------------------------------------------------------------------------------------
function buildS48(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art4.buildTradeMap({ createCanvas, tracker });
  tracker.add('fg', 'region_rings', 3); tracker.add('fg', 'ring_ticks', 24); tracker.add('fg', 'wave_crests', 16);
  tracker.add('fg', 'gulls', 8); tracker.add('fg', 'label_chips', 5); tracker.add('fg', 'tick_marks', 20); tracker.add('fg', 'ocean_bands', 2);
  tracker.add('fg', 'wave_marks', 14); tracker.add('fg', 'route_dashes', 18);
  const spots = [{ p: [268, 300], r: 96, label: 'supercolony' }, { p: [980, 330], r: 104, label: 'supercolony' }, { p: [1630, 310], r: 92, label: 'supercolony' }];
  const bands = [{ x: 520, y: 520, w: 420, h: 60, label: 'Atlantic' }, { x: 1240, y: 560, w: 480, h: 60, label: 'Pacific' }];
  return {
    id: 'S48', layer: world.layer, tracker,
    summary: 'Illustrative world chart: three separate supercolony rings with ocean bands labelled Atlantic and Pacific between them; plate "separated by literal oceans"',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 245.67) / 6.67, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      waves(ctx, t, 14, 420, 920);
      mapShade(ctx, t, 245.67, 300, 0.26);
      for (let i = 0; i < 8; i++) gull(ctx, ((i * 283 + t * 38) % 1900) + 10, 160 + ((i * 61) % 200), t, i + 9);
      for (let i = 0; i < 16; i++) {
        const x = ((i * 233 + t * 44) % 1900) + 10, y = 500 + ((i * 71) % 380);
        const a = 0.4 + 0.2 * Math.sin(TAU * 0.6 * t + i);
        ctx.strokeStyle = rgba('#CFEAE6', a); ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.quadraticCurveTo(x - 9, y - 12, x, y); ctx.quadraticCurveTo(x + 9, y - 12, x + 18, y); ctx.stroke();
      }
      for (let i = 0; i < 20; i++) { const x = 120 + i * 90, y = 990; ctx.strokeStyle = rgba('#F5DFAC', 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - (i % 2 ? 12 : 20)); ctx.stroke(); }
      for (let i = 0; i < bands.length; i++) {
        const b = bands[i], a = smoothstep(245.9 + i * 0.5, 246.5 + i * 0.5, t);
        ctx.save(); ctx.globalAlpha = 0.85 * a;
        ctx.fillStyle = 'rgba(13,41,48,0.55)'; roundRect(ctx, b.x, b.y + 6 * Math.sin(TAU * 0.4 * t + i), b.w, b.h, 30); ctx.fill();
        ctx.strokeStyle = rgba(cyan, 0.85); ctx.lineWidth = 4; roundRect(ctx, b.x, b.y + 6 * Math.sin(TAU * 0.4 * t + i), b.w, b.h, 30); ctx.stroke();
        drawText(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 6 * Math.sin(TAU * 0.4 * t + i), { font: '700 34px "Inter"', fill: '#EAF6F4', align: 'center' });
        ctx.restore();
      }
      const origin = [700, 640];
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i];
        arcDashes(ctx, origin, [(origin[0] + s.p[0]) / 2, Math.min(origin[1], s.p[1]) - 90], s.p, smoothstep(245.8 + i * 0.4, 246.8 + i * 0.4, t), 6, cyan, 0.6, 4);
        ringDashes(ctx, s.p[0], s.p[1], s.r, amber, 0.9, t, 10, i * 0.4 + 0.1 * t);
        ringTicks(ctx, s.p[0], s.p[1], s.r, 8, amber, 0.8, 0.2 * t);
      }
      ctx.restore();
      plate(ctx, 140, 140, 860, 94, 'separated by literal oceans', 'so three supercolonies made sense', amber, smoothstep(248.0, 248.5, t));
      for (let i = 0; i < spots.length; i++) chip(ctx, spots[i].p[0] - 88, spots[i].p[1] + spots[i].r + 20, 'different ' + spots[i].label, amber, smoothstep(246.6 + i * 0.8, 247.1 + i * 0.8, t), 22);
    },
  };
}

// ------------------------------------------------------------------------------------
// S49 [15140,15440) 252.33-257.33 — a few years ago, researchers decided to test it.
// ------------------------------------------------------------------------------------
function buildS49(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = garden(env, 'm05-g1', 201);
  tracker.add('fg', 'sample_tubes', 3); tracker.add('fg', 'tube_ants', 3); tracker.add('fg', 'tray_stitches', 24);
  tracker.add('fg', 'tray_spots', 16); tracker.add('fg', 'pebbles', 20); tracker.add('fg', 'crumbs', 14);
  tracker.add('fg', 'motes', 16); tracker.add('fg', 'label_chips', 3); tracker.add('fg', 'contact_shadows', 3);
  const pebbles = scatterSet('m05-s49-peb', 20, 100, 1820, 822, 1000);
  const crumbs = scatterSet('m05-s49-crumb', 14, 200, 1720, 820, 1010);
  const spots = scatterSet('m05-s49-spot', 16, 540, 1380, 470, 620);
  const tubes = [{ x: 640, y: 590, label: 'California' }, { x: 960, y: 570, label: 'Japan' }, { x: 1280, y: 590, label: 'Europe' }];
  return {
    id: 'S49', layer: world.layer, tracker,
    summary: 'Garden bench with a field tray: three glass sample tubes labelled California, Japan and Europe, one ant inside each; plate "time to test it"',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 252.33) / 5, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      clouds(ctx, t, 252.33, 185, 0.3);
      // field tray cloth
      ctx.fillStyle = 'rgba(245,223,172,0.92)'; roundRect(ctx, 480, 400, 960, 300, 26); ctx.fill();
      ctx.strokeStyle = 'rgba(150,110,64,0.8)'; ctx.lineWidth = 5; roundRect(ctx, 480, 400, 960, 300, 26); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,88,52,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 24; i++) {
        const along = i < 12 ? 500 + i * 78 : 500 + (i - 12) * 78, y = i < 12 ? 416 : 684;
        ctx.beginPath(); ctx.moveTo(along, y); ctx.lineTo(along + 26, y); ctx.stroke();
      }
      for (const s of spots) { ctx.fillStyle = rgba(clay, 0.4 + 0.15 * Math.sin(TAU * 0.7 * t + s.ph * 4)); ctx.beginPath(); ctx.arc(s.x, s.y, 5 * s.k, 0, TAU); ctx.fill(); }
      // tubes with one ant in each
      for (let i = 0; i < tubes.length; i++) {
        const tb = tubes[i], bob = 3 * Math.sin(TAU * 0.8 * t + i * 2);
        ctx.fillStyle = 'rgba(16,24,26,0.3)'; ctx.beginPath(); ctx.ellipse(tb.x + 8, 650, 62, 16, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(214,236,230,0.85)'; roundRect(ctx, tb.x - 46, tb.y - 150 + bob, 92, 150, 24); ctx.fill();
        ctx.strokeStyle = 'rgba(240,248,244,0.95)'; ctx.lineWidth = 6; roundRect(ctx, tb.x - 46, tb.y - 150 + bob, 92, 150, 24); ctx.stroke();
        ctx.fillStyle = 'rgba(189,89,51,0.94)'; roundRect(ctx, tb.x - 46, tb.y - 66 + bob, 92, 10, 4); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; roundRect(ctx, tb.x - 30, tb.y - 138 + bob, 12, 96, 6); ctx.fill();
        // tiny ant silhouette inside each tube
        const ax = tb.x + 6 * Math.sin(TAU * 0.5 * t + i * 1.7), ay = tb.y - 34 + bob + 3 * Math.cos(TAU * 0.6 * t + i);
        ctx.fillStyle = '#3A1E14';
        ctx.beginPath(); ctx.ellipse(ax + 12, ay, 12, 8, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(ax - 2, ay, 7, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(ax - 15, ay - 1, 6, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#3A1E14'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(ax - 19, ay - 4); ctx.lineTo(ax - 28, ay - 12 - 3 * Math.sin(TAU * 2.2 * t + i)); ctx.moveTo(ax - 8, ay + 4); ctx.lineTo(ax - 14, ay + 12); ctx.moveTo(ax + 4, ay + 4); ctx.lineTo(ax + 10, ay + 12); ctx.stroke();
      }
      scatter(ctx, pebbles, t, '#8A7658', 7);
      scatter(ctx, crumbs, t, '#C9A06A', 4);
      motes(ctx, t, 16, 'm05-s49-motes', 380, 860);
      ctx.restore();
      plate(ctx, 140, 140, 820, 94, 'time to test it', 'one ant from each nest, face to face', amber, smoothstep(252.6, 253.1, t));
      for (let i = 0; i < tubes.length; i++) chip(ctx, tubes[i].x - 76, 760 + (i % 2) * 54, tubes[i].label, cyan, smoothstep(253.6 + i * 0.9, 254.1 + i * 0.9, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S50 [15440,15740) 257.33-262.33 — an ant from a nest in California.
// ------------------------------------------------------------------------------------
function buildS50(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = garden(env, 'm05-g2', 203);
  tracker.add('fg', 'worker', 1); tracker.add('fg', 'cloud_shadows', 2); tracker.add('fg', 'pebbles', 20);
  tracker.add('fg', 'crumbs', 16); tracker.add('fg', 'motes', 16); tracker.add('fg', 'footprints', 12);
  tracker.add('fg', 'label_chips', 2); tracker.add('fg', 'dust', 10); tracker.add('fg', 'seed_husks', 14);
  tracker.add('fg', 'clover', 12); tracker.add('fg', 'sample_tag', 1); tracker.add('fg', 'shadow_blobs', 1);
  const rig = new AntRig(4701);
  const pebbles = scatterSet('m05-s50-peb', 20, 100, 1820, 824, 1000);
  const crumbs = scatterSet('m05-s50-crumb', 16, 150, 1780, 824, 1010);
  const husks = scatterSet('m05-s50-husk', 14, 120, 1800, 820, 1010);
  const clover = scatterSet('m05-s50-clov', 12, 120, 1800, 410, 520);
  return {
    id: 'S50', layer: world.layer, tracker,
    summary: 'Sunny garden ground: one worker walks in from the left under drifting cloud shadows; plate "sample 1: California", chip "scooped up"',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 257.33) / 5, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      clouds(ctx, t, 257.33, 195, 0.32);
      for (let i = 0; i < 12; i++) { const cx = 120 + ((i * 149 + t * 8) % 1700), cy = 500 + ((i * 37) % 80); ctx.fillStyle = 'rgba(101,132,97,0.85)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx + Math.cos(k * 2.1) * 9, cy + Math.sin(k * 2.1) * 7, 7, 0, TAU); ctx.fill(); } }
      const x = 360 + 180 * (t - 257.33);
      // footprints
      for (let i = 0; i < 12; i++) { const fx = x - 70 - i * 58, a = 0.28 * (1 - i / 14); if (fx > 60) { ctx.fillStyle = 'rgba(60,38,22,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(fx, 832 + (i % 2) * 8, 10, 5, 0, 0, TAU); ctx.fill(); } }
      // dust behind
      for (let i = 0; i < 10; i++) { const dx = x - 60 - ((t * 150 + i * 47) % 260), dy = 800 + (i % 4) * 10; ctx.fillStyle = 'rgba(232,210,166,' + (0.22 + 0.1 * Math.sin(TAU * 1.2 * t + i)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(dx, dy, 6 + (i % 3) * 3, 0, TAU); ctx.fill(); }
      rig.draw(ctx, { x, groundY: 836, scale: 2.0, dir: 1, t, dist: (t - 257.33) * 180 / 2.0 + 8, quality: 0, bodyHeight: 33 * 2.0, shadow: true, walk: true, pose: walkPose() });
      // sample tag fluttering on a pin near the ant
      const tx = x + 96, ty = 728 + 4 * Math.sin(TAU * 1.1 * t);
      ctx.strokeStyle = 'rgba(230,220,196,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx - 34, 836); ctx.lineTo(tx - 34, ty); ctx.stroke();
      ctx.fillStyle = 'rgba(245,223,172,0.95)'; roundRect(ctx, tx - 34, ty - 14, 66, 30, 6); ctx.fill();
      ctx.strokeStyle = rgba(clay, 0.9); ctx.lineWidth = 3; roundRect(ctx, tx - 34, ty - 14, 66, 30, 6); ctx.stroke();
      ctx.fillStyle = '#5C3A1E'; drawText(ctx, 'CA', tx - 1, ty + 8, { font: '700 22px "Inter"', fill: '#5C3A1E', align: 'center' });
      scatter(ctx, pebbles, t, '#8A7658', 7);
      scatter(ctx, crumbs, t, '#C9A06A', 4);
      scatter(ctx, husks, t, '#B08A52', 5);
      motes(ctx, t, 16, 'm05-s50-motes', 360, 860);
      ctx.restore();
      plate(ctx, 140, 140, 800, 94, 'sample 1: California', 'an Argentine ant from a nest', amber, smoothstep(257.6, 258.1, t));
      chip(ctx, 1520, 330, 'scooped up', cyan, smoothstep(259.2, 259.7, t), 26);
    },
  };
}

// ------------------------------------------------------------------------------------
// S51 [15740,16040) 262.33-267.33 — one from Japan, one from the Mediterranean coast in Europe.
// ------------------------------------------------------------------------------------
function buildS51(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = garden(env, 'm05-g3', 205);
  tracker.add('fg', 'workers', 3); tracker.add('fg', 'cloud_shadows', 2); tracker.add('fg', 'pebbles', 20);
  tracker.add('fg', 'crumbs', 16); tracker.add('fg', 'motes', 16); tracker.add('fg', 'footprints', 12);
  tracker.add('fg', 'label_chips', 3); tracker.add('fg', 'dust', 8); tracker.add('fg', 'seed_husks', 12);
  tracker.add('fg', 'clover', 10); tracker.add('fg', 'sample_tags', 3); tracker.add('fg', 'contact_shadows', 3);
  const rigCA = new AntRig(4711), rigJP = new AntRig(4712), rigEU = new AntRig(4713);
  const pebbles = scatterSet('m05-s51-peb', 20, 100, 1820, 824, 1000);
  const crumbs = scatterSet('m05-s51-crumb', 16, 150, 1780, 824, 1010);
  const husks = scatterSet('m05-s51-husk', 12, 120, 1800, 820, 1010);
  const clover = scatterSet('m05-s51-clov', 10, 120, 1800, 410, 520);
  return {
    id: 'S51', layer: world.layer, tracker,
    summary: 'Sunny garden ground: a worker from California waits at centre while one from Japan walks in from the right and one from Europe from the left; plate "three nests, three continents"',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 262.33) / 5, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      clouds(ctx, t, 262.33, 195, 0.32);
      for (let i = 0; i < 10; i++) { const cx = 120 + ((i * 169 + t * 8) % 1700), cy = 500 + ((i * 41) % 80); ctx.fillStyle = 'rgba(101,132,97,0.85)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx + Math.cos(k * 2.1) * 9, cy + Math.sin(k * 2.1) * 7, 7, 0, TAU); ctx.fill(); } }
      const dt = t - 262.33;
      const xCA = 870, xJP = Math.max(1180, 1720 - 170 * dt), xEU = Math.min(1010, 280 + 185 * dt);
      const arrivedJP = t >= 265.5, arrivedEU = t >= 266.3;
      rigCA.draw(ctx, { x: xCA + 4 * Math.sin(TAU * 0.7 * t), groundY: 830, scale: 1.9, dir: 1, t, dist: 10, quality: 0, bodyHeight: 33 * 1.9, shadow: true, walk: false, pose: arrivedJP ? tapPose(t, 1.1) : walkPose() });
      rigJP.draw(ctx, { x: xJP, groundY: 842, scale: 1.95, dir: -1, t, dist: Math.abs(1720 - xJP) / 1.95 + 8, quality: 0, bodyHeight: 33 * 1.95, shadow: true, walk: !arrivedJP, pose: arrivedJP ? tapPose(t, 2.2) : walkPose() });
      rigEU.draw(ctx, { x: xEU, groundY: 838, scale: 1.92, dir: 1, t, dist: Math.abs(xEU - 280) / 1.92 + 8, quality: 0, bodyHeight: 33 * 1.92, shadow: true, walk: !arrivedEU, pose: arrivedEU ? tapPose(t, 3.3) : walkPose() });
      for (let i = 0; i < 12; i++) { const fx = 280 + i * 60 + 60; const a = 0.22; ctx.fillStyle = 'rgba(60,38,22,' + a + ')'; ctx.beginPath(); ctx.ellipse(fx, 846 + (i % 2) * 8, 9, 5, 0, 0, TAU); ctx.fill(); }
      for (let i = 0; i < 8; i++) { const dx = ((t * 140 + i * 61) % 1900) + 10, dy = 800 + (i % 4) * 10; ctx.fillStyle = 'rgba(232,210,166,' + (0.2 + 0.1 * Math.sin(TAU * 1.2 * t + i)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(dx, dy, 7 + (i % 3) * 3, 0, TAU); ctx.fill(); }
      scatter(ctx, pebbles, t, '#8A7658', 7);
      scatter(ctx, crumbs, t, '#C9A06A', 4);
      scatter(ctx, husks, t, '#B08A52', 5);
      motes(ctx, t, 16, 'm05-s51-motes', 360, 860);
      // sample tags beside each ant
      const tags = [{ x: xCA + 86, y: 724, s: 'CA' }, { x: xJP + 60, y: 716, s: 'JP' }, { x: xEU - 76, y: 720, s: 'EU' }];
      for (const tg of tags) {
        ctx.strokeStyle = 'rgba(230,220,196,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tg.x, 836); ctx.lineTo(tg.x, tg.y + 4 * Math.sin(TAU * 1.1 * t + tg.x)); ctx.stroke();
        ctx.fillStyle = 'rgba(245,223,172,0.95)'; roundRect(ctx, tg.x - 28, tg.y - 14, 56, 28, 6); ctx.fill();
        ctx.strokeStyle = rgba(clay, 0.9); ctx.lineWidth = 3; roundRect(ctx, tg.x - 28, tg.y - 14, 56, 28, 6); ctx.stroke();
        drawText(ctx, tg.s, tg.x, tg.y + 8, { font: '700 22px "Inter"', fill: '#5C3A1E', align: 'center' });
      }
      ctx.restore();
      plate(ctx, 140, 140, 860, 94, 'three nests, three continents', 'one ant from each, brought together', amber, smoothstep(262.6, 263.1, t));
      chip(ctx, 1420, 320, 'California', cyan, smoothstep(263.0, 263.5, t), 24);
      chip(ctx, 200, 320, 'Europe', cyan, smoothstep(265.2, 265.7, t), 24);
      chip(ctx, 1560, 1010, 'Japan', cyan, smoothstep(264.2, 264.7, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S52 [16040,16300) 267.33-271.67 — all together in a petri dish.
// ------------------------------------------------------------------------------------
function buildS52(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = garden(env, 'm05-g4', 207);
  tracker.add('fg', 'petri_rim_ticks', 24); tracker.add('fg', 'agar_specks', 20); tracker.add('fg', 'petri_glare', 3);
  tracker.add('fg', 'workers', 3); tracker.add('fg', 'label_chips', 3); tracker.add('fg', 'motes', 14);
  tracker.add('fg', 'pebbles', 16); tracker.add('fg', 'crumbs', 12); tracker.add('fg', 'cloud_shadows', 2); tracker.add('fg', 'clover', 8);
  tracker.add('fg', 'agar_drops', 8);
  const rigs = [new AntRig(4721), new AntRig(4722), new AntRig(4723)];
  const pebbles = scatterSet('m05-s52-peb', 16, 100, 1820, 900, 1040);
  const crumbs = scatterSet('m05-s52-crumb', 12, 200, 1720, 900, 1050);
  const clover = scatterSet('m05-s52-clov', 8, 120, 1800, 300, 380);
  return {
    id: 'S52', layer: world.layer, tracker,
    summary: 'Petri dish on garden soil seen from above: three workers from California, Japan and Europe walk toward the centre of the agar; plate "all together in a petri dish"',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 267.33) / 4.33, 0, 1);
      ctx.save(); ctx.translate(960, 600); ctx.scale(z, z); ctx.translate(-960, -600);
      ctx.drawImage(world.layer, 0, 0, W, H);
      clouds(ctx, t, 267.33, 190, 0.3);
      for (let i = 0; i < 8; i++) { const cx = 120 + ((i * 199 + t * 8) % 1700), cy = 330 + ((i * 31) % 50); ctx.fillStyle = 'rgba(101,132,97,0.85)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx + Math.cos(k * 2.1) * 9, cy + Math.sin(k * 2.1) * 7, 7, 0, TAU); ctx.fill(); } }
      petri(ctx, 960, 590, 330, t, 0.1 * t);
      const dt = t - 267.33;
      const xs = [{ x: 780 + 40 * dt, y: 650, dir: 1, ph: 0.3 }, { x: 1150 - 38 * dt, y: 700, dir: -1, ph: 1.7 }, { x: 960 + 10 * Math.sin(TAU * 0.4 * t), y: 760, dir: 1, ph: 2.9 }];
      for (let i = 0; i < 3; i++) {
        rigs[i].draw(ctx, { x: xs[i].x, groundY: xs[i].y, scale: 1.55, dir: xs[i].dir, t, dist: dt * 40 / 1.55 + 10, quality: 0, bodyHeight: 33 * 1.55, shadow: true, walk: true, pose: walkPose() });
      }
      scatter(ctx, pebbles, t, '#8A7658', 7);
      scatter(ctx, crumbs, t, '#C9A06A', 4);
      motes(ctx, t, 14, 'm05-s52-motes', 300, 860);
      ctx.restore();
      plate(ctx, 140, 140, 860, 94, 'all together in a petri dish', 'to see what would happen', amber, smoothstep(267.7, 268.2, t));
      petriLabels(ctx, t, [{ x: 200, y: 470, label: 'California', t0: 268.6 }, { x: 1420, y: 900, label: 'Japan', t0: 269.4 }, { x: 240, y: 930, label: 'Europe', t0: 270.2 }]);
    },
  };
}

// ------------------------------------------------------------------------------------
// S53 [16300,16560) 271.67-276.00 — normally two nests fight; here the expected fight.
// ------------------------------------------------------------------------------------
function buildS53(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = garden(env, 'm05-g4', 207);
  tracker.add('fg', 'petri_rim_ticks', 24); tracker.add('fg', 'agar_specks', 20); tracker.add('fg', 'workers', 2);
  tracker.add('fg', 'warning_sparks', 10); tracker.add('fg', 'label_chips', 2); tracker.add('fg', 'motes', 14);
  tracker.add('fg', 'pebbles', 16); tracker.add('fg', 'crumbs', 12); tracker.add('fg', 'cloud_shadows', 2);
  tracker.add('fg', 'aggression_ticks', 12); tracker.add('fg', 'agar_drops', 8); tracker.add('fg', 'petri_glare', 3);
  const rigL = new AntRig(4731), rigR = new AntRig(4732);
  const pebbles = scatterSet('m05-s53-peb', 16, 100, 1820, 900, 1040);
  const crumbs = scatterSet('m05-s53-crumb', 12, 200, 1720, 900, 1050);
  return {
    id: 'S53', layer: world.layer, tracker,
    summary: 'Petri dish: two workers face each other with open mandibles and raised front legs, red warning sparks between them; plate "normally: two nests fight"',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 271.67) / 4.33, 0, 1);
      ctx.save(); ctx.translate(960, 600); ctx.scale(z, z); ctx.translate(-960, -600);
      ctx.drawImage(world.layer, 0, 0, W, H);
      clouds(ctx, t, 271.67, 190, 0.3);
      petri(ctx, 960, 590, 330, t, 0.1 * t);
      const dt = clamp((t - 271.67) / 1.6, 0, 1);
      const lx = 770 + 130 * easeInOut(dt) + 6 * Math.sin(TAU * 1.9 * t), rx = 1150 - 130 * easeInOut(dt) - 6 * Math.sin(TAU * 1.9 * t + 0.7);
      rigL.draw(ctx, { x: lx, groundY: 664, scale: 1.6, dir: 1, t, dist: 8, quality: 0, bodyHeight: 33 * 1.6, shadow: true, walk: false, pose: fightPose(t, 0.4) });
      rigR.draw(ctx, { x: rx, groundY: 672, scale: 1.6, dir: -1, t, dist: 8, quality: 0, bodyHeight: 33 * 1.6, shadow: true, walk: false, pose: fightPose(t, 1.9) });
      const cx = (lx + rx) / 2, cy = 600;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + 0.4 * t, r = 46 + 12 * Math.sin(TAU * 2.3 * t + i);
        const al = 0.5 + 0.45 * Math.sin(TAU * 2.7 * t + i * 1.3);
        ctx.fillStyle = rgba('#FF6A4A', Math.max(0, al)); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6, 6 + (i % 3), 0, TAU); ctx.fill();
      }
      ctx.strokeStyle = rgba('#FF6A4A', 0.85); ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + 0.2 * Math.sin(TAU * 1.5 * t + i), r0 = 86 + 8 * Math.sin(TAU * 1.9 * t + i), r1 = r0 + 22 + 6 * Math.sin(TAU * 2.4 * t + i * 2);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.62); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.62); ctx.stroke();
      }
      scatter(ctx, pebbles, t, '#8A7658', 7);
      scatter(ctx, crumbs, t, '#C9A06A', 4);
      motes(ctx, t, 14, 'm05-s53-motes', 300, 860);
      ctx.restore();
      plate(ctx, 140, 140, 860, 94, 'normally: two nests fight', 'they tear each other apart', amber, smoothstep(271.9, 272.4, t));
      chip(ctx, 1520, 330, 'different nests', amber, smoothstep(273.4, 273.9, t), 24);
      chip(ctx, 220, 950, 'expected: war', '#FF8A6A', smoothstep(274.4, 274.9, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S54 [16560,16920) 276.00-282.00 — they did not fight; they tapped antennae.
// ------------------------------------------------------------------------------------
function buildS54(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = garden(env, 'm05-g4', 207);
  tracker.add('fg', 'petri_rim_ticks', 24); tracker.add('fg', 'agar_specks', 20); tracker.add('fg', 'workers', 2);
  tracker.add('fg', 'contact_glint', 1); tracker.add('fg', 'motes', 14); tracker.add('fg', 'pebbles', 16);
  tracker.add('fg', 'crumbs', 12); tracker.add('fg', 'cloud_shadows', 2); tracker.add('fg', 'calm_rings', 6);
  tracker.add('fg', 'label_chips', 2); tracker.add('fg', 'agar_drops', 8); tracker.add('fg', 'petri_glare', 3);
  const rigL = new AntRig(4731), rigR = new AntRig(4732);
  const pebbles = scatterSet('m05-s54-peb', 16, 100, 1820, 900, 1040);
  const crumbs = scatterSet('m05-s54-crumb', 12, 200, 1720, 900, 1050);
  const tMeet = 277.7;
  return {
    id: 'S54', layer: world.layer, tracker,
    summary: 'Petri dish: the two workers walk up, tap antennae gently and stay side by side under a cyan contact glint; plate "they did not fight"',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 276) / 6, 0, 1);
      ctx.save(); ctx.translate(960, 600); ctx.scale(z, z); ctx.translate(-960, -600);
      ctx.drawImage(world.layer, 0, 0, W, H);
      clouds(ctx, t, 276, 190, 0.3);
      petri(ctx, 960, 590, 330, t, 0.1 * t);
      const meet = t >= tMeet;
      const xl = meet ? 900 + 8 * easeInOut(clamp((t - tMeet - 0.2) / 1.6, 0, 1)) : 770 + 60 * (t - 276) + 4 * Math.sin(TAU * 1.4 * t);
      const xr = meet ? 1014 - 8 * easeInOut(clamp((t - tMeet - 0.2) / 1.6, 0, 1)) : 1150 - 56 * (t - 276) - 4 * Math.sin(TAU * 1.4 * t + 0.6);
      rigL.draw(ctx, { x: xl, groundY: 664, scale: 1.6, dir: 1, t, dist: Math.abs(xl - 770) / 1.6 + 6, quality: 0, bodyHeight: 33 * 1.6, shadow: true, walk: !meet, pose: meet ? tapPose(t, 0.5) : walkPose() });
      rigR.draw(ctx, { x: xr, groundY: 672, scale: 1.6, dir: -1, t, dist: Math.abs(1150 - xr) / 1.6 + 6, quality: 0, bodyHeight: 33 * 1.6, shadow: true, walk: !meet, pose: meet ? tapPose(t, 2.1) : walkPose() });
      const gl = smoothstep(tMeet, tMeet + 0.15, t) * (0.75 + 0.25 * Math.sin(TAU * 2.2 * t));
      if (gl > 0.01) {
        const r = 12 + 5 * Math.sin(TAU * 2.2 * t);
        ctx.strokeStyle = rgba(cyan, 0.9 * gl); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(957, 600, r + 14, 0, TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(223,246,244,' + (0.9 * gl).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(957, 600, r * 0.55, 0, TAU); ctx.fill();
      }
      for (let i = 0; i < 6; i++) {
        const pr = smoothstep(tMeet + 0.1 + i * 0.35, tMeet + 0.5 + i * 0.35, t) * (1 - smoothstep(tMeet + 1.2 + i * 0.55, tMeet + 1.9 + i * 0.55, t));
        if (pr > 0.01) { ctx.strokeStyle = rgba(cyan, 0.55 * pr); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(957, 620, 40 + i * 26, 26 + i * 15, 0, 0, TAU); ctx.stroke(); }
      }
      scatter(ctx, pebbles, t, '#8A7658', 7);
      scatter(ctx, crumbs, t, '#C9A06A', 4);
      motes(ctx, t, 14, 'm05-s54-motes', 300, 860);
      ctx.restore();
      plate(ctx, 140, 140, 820, 94, 'they did not fight', 'they walked up and tapped antennae', cyan, smoothstep(276.3, 276.8, t));
      chip(ctx, 1500, 360, 'antennae tap', cyan, smoothstep(278.4, 278.9, t), 26);
    },
  };
}

// ------------------------------------------------------------------------------------
// S55 [16920,17280) 282.00-288.00 — no biting, no dismemberment, just a meet and greet.
// ------------------------------------------------------------------------------------
function buildS55(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = garden(env, 'm05-g4', 207);
  tracker.add('fg', 'petri_rim_ticks', 24); tracker.add('fg', 'agar_specks', 20); tracker.add('fg', 'workers', 3);
  tracker.add('fg', 'motes', 14); tracker.add('fg', 'pebbles', 16); tracker.add('fg', 'crumbs', 12);
  tracker.add('fg', 'cloud_shadows', 2); tracker.add('fg', 'calm_rings', 6); tracker.add('fg', 'label_chips', 2);
  tracker.add('fg', 'agar_drops', 8); tracker.add('fg', 'petri_glare', 3); tracker.add('fg', 'alliance_arcs', 6);
  const rigs = [new AntRig(4741), new AntRig(4742), new AntRig(4743)];
  const pebbles = scatterSet('m05-s55-peb', 16, 100, 1820, 900, 1040);
  const crumbs = scatterSet('m05-s55-crumb', 12, 200, 1720, 900, 1050);
  return {
    id: 'S55', layer: world.layer, tracker,
    summary: 'Petri dish: three workers from the three nests stand calmly side by side, antennae touching, no mandibles open, cyan alliance arcs above them; plate "no biting, no dismemberment"',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 282) / 6, 0, 1);
      ctx.save(); ctx.translate(960, 600); ctx.scale(z, z); ctx.translate(-960, -600);
      ctx.drawImage(world.layer, 0, 0, W, H);
      clouds(ctx, t, 282, 190, 0.3);
      petri(ctx, 960, 590, 330, t, 0.1 * t);
      const xs = [{ x: 806 + 10 * Math.sin(TAU * 0.3 * t), y: 664, dir: 1, ph: 0.4 }, { x: 960 + 8 * Math.sin(TAU * 0.35 * t + 1), y: 706, dir: 1, ph: 1.6 }, { x: 1112 + 10 * Math.sin(TAU * 0.3 * t + 2), y: 668, dir: -1, ph: 2.8 }];
      for (let i = 0; i < 3; i++) rigs[i].draw(ctx, { x: xs[i].x, groundY: xs[i].y, scale: 1.5, dir: xs[i].dir, t, dist: 10 + 2 * Math.sin(TAU * 0.3 * t + i), quality: 0, bodyHeight: 33 * 1.5, shadow: true, walk: false, pose: tapPose(t, xs[i].ph) });
      for (let i = 0; i < 6; i++) {
        const cx = 840 + (i % 3) * 118, cy = 560 - (i < 3 ? 0 : 34);
        const pr = 0.4 + 0.35 * Math.sin(TAU * 0.8 * t + i * 1.1);
        ctx.strokeStyle = rgba(cyan, Math.max(0, pr)); ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy, 26 + 5 * Math.sin(TAU * 0.9 * t + i), Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const pr = 0.25 + 0.2 * Math.sin(TAU * 0.6 * t + i * 0.9);
        ctx.strokeStyle = rgba(cyan, pr); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(960, 630, 150 + i * 24, 90 + i * 15, 0, 0, TAU); ctx.stroke();
      }
      scatter(ctx, pebbles, t, '#8A7658', 7);
      scatter(ctx, crumbs, t, '#C9A06A', 4);
      motes(ctx, t, 14, 'm05-s55-motes', 300, 860);
      ctx.restore();
      plate(ctx, 140, 140, 880, 94, 'no biting, no dismemberment', 'just a casual meet and greet', cyan, smoothstep(282.3, 282.8, t));
      chip(ctx, 1480, 350, 'meet and greet', cyan, smoothstep(284.2, 284.7, t), 26);
      chip(ctx, 220, 950, 'they recognize each other as allies', cyan, smoothstep(286.3, 286.8, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S56 [17280,17580) 288.00-293.00 — allies; the old model of separate colonies breaks.
// ------------------------------------------------------------------------------------
function buildS56(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = garden(env, 'm05-g5', 213);
  tracker.add('fg', 'old_borders', 3); tracker.add('fg', 'cross_slashes', 6); tracker.add('fg', 'workers', 3);
  tracker.add('fg', 'pebbles', 20); tracker.add('fg', 'crumbs', 14); tracker.add('fg', 'motes', 16);
  tracker.add('fg', 'cloud_shadows', 2); tracker.add('fg', 'label_chips', 2); tracker.add('fg', 'calm_rings', 6);
  tracker.add('fg', 'clover', 10); tracker.add('fg', 'seed_husks', 14); tracker.add('fg', 'unity_dashes', 18);
  const rigs = [new AntRig(4751), new AntRig(4752), new AntRig(4753)];
  const pebbles = scatterSet('m05-s56-peb', 20, 100, 1820, 824, 1000);
  const crumbs = scatterSet('m05-s56-crumb', 14, 150, 1780, 824, 1010);
  const husks = scatterSet('m05-s56-husk', 14, 120, 1800, 820, 1010);
  const clover = scatterSet('m05-s56-clov', 10, 120, 1800, 410, 520);
  const oldR = [{ x: 520, y: 640, r: 170 }, { x: 960, y: 560, r: 180 }, { x: 1400, y: 640, r: 170 }];
  return {
    id: 'S56', layer: world.layer, tracker,
    summary: 'Garden soil: three old dashed nest borders are crossed out one by one while one cyan boundary grows around all three and their workers walk in to meet; plate "allies, not rivals"',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 288) / 5, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      clouds(ctx, t, 288, 270, 0.44);
      for (let i = 0; i < 10; i++) { const cx = 120 + ((i * 159 + t * 8) % 1700), cy = 500 + ((i * 43) % 70); ctx.fillStyle = 'rgba(101,132,97,0.85)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx + Math.cos(k * 2.1) * 9, cy + Math.sin(k * 2.1) * 7, 7, 0, TAU); ctx.fill(); } }
      // old separate borders, each crossed out
      for (let i = 0; i < 3; i++) {
        const o = oldR[i], a = 0.85;
        ringDashes(ctx, o.x, o.y, o.r, amber, a, t, 9, 0.1 * t + i * 0.5);
        const xp = smoothstep(288.3 + i * 0.9, 288.9 + i * 0.9, t);
        if (xp > 0.01) {
          ctx.strokeStyle = rgba('#FF6A4A', 0.9 * xp); ctx.lineWidth = 9; ctx.lineCap = 'round';
          for (let k = 0; k < 2; k++) { const s = k === 0 ? 1 : -1; ctx.beginPath(); ctx.moveTo(o.x - s * 60, o.y - 60); ctx.lineTo(o.x + s * 60, o.y + 60); ctx.stroke(); }
        }
      }
      // new single boundary growing around all three
      const u = smoothstep(290.2, 291.6, t);
      ctx.strokeStyle = rgba(cyan, 0.9); ctx.lineWidth = 6; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.ellipse(960, 630, 760 * u, 300 * u, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + 0.15 * t, rr = 0.92 + 0.06 * Math.sin(TAU * 1.2 * t + i);
        ctx.fillStyle = rgba(cyan, 0.65); ctx.beginPath(); ctx.arc(960 + Math.cos(a) * 760 * u * rr, 630 + Math.sin(a) * 300 * u * rr, 6, 0, TAU); ctx.fill();
      }
      // three workers walk to the middle and meet
      const meet = 520 + 150 * easeInOut(clamp((t - 288.2) / 2.6, 0, 1));
      const xs = [meet, 960 + 8 * Math.sin(TAU * 0.4 * t), 1400 - 150 * easeInOut(clamp((t - 288.2) / 2.6, 0, 1))];
      for (let i = 0; i < 3; i++) {
        const arrived = t > 290.9;
        rigs[i].draw(ctx, { x: xs[i], groundY: 836 + i * 6, scale: 1.55, dir: i === 2 ? -1 : 1, t, dist: Math.abs(xs[i] - [520, 960, 1400][i]) / 1.55 + 8, quality: 0, bodyHeight: 33 * 1.55, shadow: true, walk: !arrived, pose: arrived ? tapPose(t, i * 1.2) : walkPose() });
      }
      for (let i = 0; i < 6; i++) {
        const pr = 0.35 + 0.3 * Math.sin(TAU * 0.8 * t + i * 1.1);
        ctx.strokeStyle = rgba(cyan, Math.max(0, pr)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(960, 700, 90 + i * 30 + 8 * Math.sin(TAU * 0.9 * t + i), Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      }
      scatter(ctx, pebbles, t, '#8A7658', 7);
      scatter(ctx, crumbs, t, '#C9A06A', 4);
      scatter(ctx, husks, t, '#B08A52', 5);
      motes(ctx, t, 16, 'm05-s56-motes', 360, 860);
      ctx.restore();
      plate(ctx, 140, 140, 820, 94, 'allies, not rivals', 'the old model of separate colonies breaks', cyan, smoothstep(288.4, 288.9, t));
      chip(ctx, 1480, 330, 'one colony, not three', cyan, smoothstep(291.6, 292.1, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S57 [17580,18000) 293.00-300.00 — one interconnected megacolony across six continents.
// ------------------------------------------------------------------------------------
function buildS57(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art4.buildTradeMap({ createCanvas, tracker });
  tracker.add('fg', 'network_dashes', 48); tracker.add('fg', 'nodes', 7); tracker.add('fg', 'pulse_rings', 7);
  tracker.add('fg', 'wave_marks', 14); tracker.add('fg', 'gulls', 8); tracker.add('fg', 'label_chips', 3); tracker.add('fg', 'tick_marks', 20);
  const origin = [620, 700];
  const nodes = [
    { p: [268, 300], label: 'North America' }, { p: [760, 470], label: '' }, { p: [980, 330], label: 'Europe' },
    { p: [1630, 310], label: 'Asia' }, { p: [1040, 790], label: 'Africa' }, { p: [1610, 770], label: 'Australia' }, { p: [origin[0], origin[1]], label: 'South America' },
  ];
  const links = [
    [origin, [268, 300], [480, 500]], [origin, [760, 470], [700, 590]], [[760, 470], [980, 330], [870, 400]],
    [origin, [980, 330], [790, 520]], [[980, 330], [1630, 310], [1300, 300]], [origin, [1630, 310], [1150, 540]],
    [origin, [1040, 790], [830, 760]], [[1040, 790], [1610, 770], [1320, 800]],
  ];
  return {
    id: 'S57', layer: world.layer, tracker,
    summary: 'Illustrative world chart: seven nodes on six continents linked by nine dashed cyan arcs with travelling pulses; plate "not isolated supercolonies" and "one interconnected megacolony"',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 293) / 7, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      waves(ctx, t, 14, 420, 920);
      mapShade(ctx, t, 293, 300, 0.24);
      for (let i = 0; i < 8; i++) gull(ctx, ((i * 263 + t * 36) % 1900) + 10, 150 + ((i * 59) % 210), t, i + 3);
      for (let i = 0; i < 20; i++) { const x = 120 + i * 90, y = 990; ctx.strokeStyle = rgba('#F5DFAC', 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - (i % 2 ? 12 : 20)); ctx.stroke(); }
      for (let i = 0; i < links.length; i++) {
        const L = links[i], prog = smoothstep(293.1 + i * 0.35, 294.2 + i * 0.35, t);
        arcDashes(ctx, L[0], L[2], L[1], prog, 6, cyan, 0.85, 5);
        if (prog > 0.2) {
          const u = ((t * 0.45 + i * 0.19) % 1);
          const pt = bez(L[0], L[2], L[1], u);
          ctx.fillStyle = 'rgba(223,246,244,0.95)'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 9 + 2 * Math.sin(TAU * 2 * t + i), 0, TAU); ctx.fill();
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i], a = smoothstep(293.0 + i * 0.2, 293.5 + i * 0.2, t);
        const pr = 22 + 10 * Math.sin(TAU * 0.9 * t + i);
        ctx.strokeStyle = rgba(cyan, 0.8 * a); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(n.p[0], n.p[1], pr, 0, TAU); ctx.stroke();
        ctx.fillStyle = rgba('#DFF6F4', 0.95 * a); ctx.beginPath(); ctx.arc(n.p[0], n.p[1], 11, 0, TAU); ctx.fill();
        ctx.fillStyle = rgba(amber, 0.95 * a); ctx.beginPath(); ctx.arc(n.p[0], n.p[1], 6, 0, TAU); ctx.fill();
      }
      ctx.restore();
      plate(ctx, 140, 140, 900, 94, 'not isolated supercolonies', 'one interconnected megacolony', cyan, smoothstep(293.3, 293.8, t));
      chip(ctx, 360, 870, 'six continents', cyan, smoothstep(296.6, 297.1, t), 26);
      chip(ctx, 1420, 940, 'trillions of ants', amber, smoothstep(298.2, 298.7, t), 26);
    },
  };
}

module.exports = { buildS47, buildS48, buildS49, buildS50, buildS51, buildS52, buildS53, buildS54, buildS55, buildS56, buildS57 };
