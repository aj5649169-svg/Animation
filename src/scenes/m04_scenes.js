'use strict';
// M04 scenes [10800, 14400) = 180.00-240.00 s: the living raft continues, the isolated basin, the
// late-1800s trade routes, cargo stowaways, new continents, perfect weather, no fighting, the
// supercolony, the queen chamber, the single swarm. Design space 1920x1080.
const { PAL, rgba } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeOutCubic, TAU, makeRng } = require('../engine/util');
const { drawText, roundRect, registerFonts } = require('../engine/draw');
const { AntRig } = require('../rig/ant');
const art3 = require('../art/m03art');
const art4 = require('../art/m04art');
const scn3 = require('./m03_scenes');
const { plate, chip, motes, rain } = scn3.helpers;

const W = 1920, H = 1080;
const cyan = PAL.overlayCyan, amber = PAL.overlayAmber;

function walkPose() {
  return { crouch: 2, lean: 0.34, mandible: 0.14, antNear: { base: 1.04, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } };
}
function tapPose(t, ph) {
  const s = Math.sin(TAU * 2.6 * t + ph);
  return { crouch: 2.4, lean: 0.24, brace: 0.25, mandible: 0.1, headTilt: 0.05 + 0.03 * s, antNear: { base: 0.78 + 0.06 * s, fun: 0.04 + 0.12 * s, curl: -0.2 }, antFar: { base: 0.66 + 0.05 * Math.sin(TAU * 2.2 * t + ph + 0.5), fun: 0.1 + 0.12 * s, curl: -0.24 } };
}

// ------------------------------------------------------------------------------------
// S35 [10800,11060) 180.00-184.33 — the raft holds; "genius. and deeply horrifying."
// Continuation of M03 S34: same top-down raft, queens safe inside. Adds the new statement.
// ------------------------------------------------------------------------------------
function buildS35(env) {
  const base = scn3.buildS34(env);
  env.tracker.add('fg', 'statement_chips', 1);
  return {
    id: 'S35', layer: base.layer, tracker: env.tracker,
    summary: 'Continuation of the top-down living raft: merged raft of workers with three queens inside; chip "turned off their aggression towards their own kind"',
    draw(ctx, t) {
      base.draw(ctx, t);
      chip(ctx, 960, 1010, 'turned off their aggression towards their own kind', cyan, smoothstep(181.8, 182.3, t) * (1 - smoothstep(184.05, 184.28, t)), 25);
    },
  };
}

// ------------------------------------------------------------------------------------
// S36 [11060,11400) 184.33-190.00 — isolated river basin: floods, then raft.
// ------------------------------------------------------------------------------------
function buildS36(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art3.buildSouthAmerica({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker });
  tracker.add('fg', 'rain_streaks', 28); tracker.add('fg', 'raft_bodies', 16); tracker.add('fg', 'raft_queens', 3);
  tracker.add('fg', 'flood_ripples', 12); tracker.add('fg', 'basin_pins', 4); tracker.add('fg', 'basin_wave_marks', 14);
  const rng = makeRng('m04-s36');
  const raftB = Array.from({ length: 16 }, (_, i) => { const a = i * 2.399, r = 8 + i * 2.6; return { dx: Math.cos(a) * r * 1.6, dy: Math.sin(a) * r * 0.7, ph: rng.range(0, 1) }; });
  const bx = 1404, by = 690;
  return {
    id: 'S36', layer: world.layer, tracker,
    summary: 'Illustrative South America chart: rain over the Paraná basin, floodwater rises inside the basin outline, a small raft of bodies with three queens floats on it',
    draw(ctx, t) {
      const z = 1 + 0.05 * clamp((t - 184.33) / 5.7, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // drifting cloud shadows
      for (let i = 0; i < 2; i++) {
        const sx = ((t - 184) * 170 + i * 1500) % 3000 - 400, sy = 330 + i * 320;
        const cg = ctx.createRadialGradient(sx, sy, 30, sx, sy, 350);
        cg.addColorStop(0, 'rgba(8,22,18,0.30)'); cg.addColorStop(0.6, 'rgba(8,22,18,0.15)'); cg.addColorStop(1, 'rgba(8,22,18,0)');
        ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.6); ctx.translate(-sx, -sy); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, 350, 0, TAU); ctx.fill(); ctx.restore();
      }
      // floodwater rising inside the basin outline (clipped to the basin polygon)
      const rise = easeInOut(clamp((t - 184.6) / 2.4, 0, 1));
      const wy = lerp(760, 600, rise);
      ctx.save();
      ctx.beginPath(); world.BASIN.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.clip();
      const wg = ctx.createLinearGradient(0, wy, 0, 860);
      wg.addColorStop(0, 'rgba(80,158,160,0.85)'); wg.addColorStop(1, 'rgba(18,62,72,0.92)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.moveTo(1100, 900);
      for (let x = 1100; x <= 1700; x += 24) ctx.lineTo(x, wy + Math.sin(TAU * 0.7 * t + x * 0.02) * 9);
      ctx.lineTo(1700, 900); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 8; i++) { ctx.strokeStyle = rgba('#D8F0EA', 0.4); ctx.lineWidth = 2.4; ctx.beginPath(); const yy = wy + 16 + i * 11; ctx.moveTo(1180, yy); ctx.quadraticCurveTo(1300, yy - 6, 1404, yy); ctx.quadraticCurveTo(1510, yy + 6, 1620, yy); ctx.stroke(); }
      ctx.restore();
      // raft of bodies + queens at the basin centre
      const rA = smoothstep(186.4, 186.9, t);
      ctx.save(); ctx.globalAlpha = rA;
      ctx.fillStyle = 'rgba(6,18,22,0.5)'; ctx.beginPath(); ctx.ellipse(bx, by + 4, 50, 24, 0, 0, TAU); ctx.fill();
      for (const b of raftB) { ctx.save(); ctx.translate(bx + b.dx, by + b.dy + 3 * Math.sin(TAU * 0.5 * t + b.ph)); ctx.rotate(b.ph * 3 + 0.2 * Math.sin(TAU * 0.9 * t + b.ph)); ctx.fillStyle = b.ph > 0.5 ? PAL.antMid : PAL.antDark; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.4, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      for (let k = 0; k < 3; k++) { ctx.fillStyle = PAL.clay || '#BD5933'; ctx.beginPath(); ctx.ellipse(bx - 14 + k * 14, by - 3 + (k % 2) * 6, 9, 5, 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba('#2A140C', 0.8); ctx.lineWidth = 1.4; ctx.stroke(); }
      ctx.restore();
      // expanding basin pulse rings
      for (let k = 0; k < 3; k++) { const ph = (((t - 184.5) * 0.7 + k / 3) % 1 + 1) % 1; ctx.strokeStyle = rgba(cyan, 0.7 * (1 - ph) * smoothstep(184.4, 184.8, t)); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(bx, by, 26 + 90 * ph, 0, TAU); ctx.stroke(); }
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.3; ctx.fillStyle = rgba('#BFE0DC', 0.35 + 0.2 * Math.sin(TAU * 0.8 * t + i)); ctx.beginPath(); ctx.arc(bx + Math.cos(a) * (106 + 8 * Math.sin(TAU * 0.6 * t + i)), by + Math.sin(a) * 56, 3.4, 0, TAU); ctx.fill(); }
      // rain over the right half of the chart
      ctx.save(); ctx.beginPath(); ctx.rect(1200, 60, 700, 960); ctx.clip(); rain(ctx, t, 28, 'm04-s36-rain', 0.55, 880); ctx.restore();
      for (let i = 0; i < 4; i++) { const px = 1180 + i * 18, py = 1120 - ((t * 40 + i * 30) % 120); ctx.fillStyle = rgba('#BFE0DC', 0.3); ctx.beginPath(); ctx.ellipse(px, py, 26 + 6 * Math.sin(TAU * 0.7 * t + i), 6, 0, 0, TAU); ctx.stroke ? null : null; ctx.fill(); }
      motes(ctx, t, 10, 'm04-s36-motes', 240, 880);
      ctx.restore();
      plate(ctx, 140, 140, 700, 94, 'an isolated river basin', 'floods wipe out the colony \u2014 unless it rafts', amber, smoothstep(184.55, 185.05, t));
      chip(ctx, 1436, 826, 'the colony floats', cyan, smoothstep(186.45, 186.95, t), 24);
      chip(ctx, 1456, 500, 'isolated: no escape by land', amber, smoothstep(187.6, 188.1, t), 23);
    },
  };
}

// ------------------------------------------------------------------------------------
// S37 [11400,11744) 190.00-195.73 — the late 1800s: sailing trade routes from South America.
// ------------------------------------------------------------------------------------
function buildS37(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art4.buildTradeMap({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker });
  tracker.add('fg', 'ship_parts', 12); tracker.add('fg', 'route_dashes', 26); tracker.add('fg', 'bow_waves', 10); tracker.add('fg', 'buoys', 10); tracker.add('fg', 'wake_foam', 8);
  tracker.add('fg', 'gulls', 8); tracker.add('fg', 'cargo_crates', 6); tracker.add('fg', 'smoke_puffs', 8); tracker.add('fg', 'wave_crests', 12);
  const route = world.route;
  function along(p) { // p in 0..1 along the polyline
    let L = 0; const seg = []; for (let i = 1; i < route.length; i++) { const d = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); seg.push(d); L += d; }
    let rem = clamp(p, 0, 1) * L;
    for (let i = 0; i < seg.length; i++) { if (rem <= seg[i]) { const u = rem / seg[i]; return [lerp(route[i][0], route[i + 1][0], u), lerp(route[i][1], route[i + 1][1], u)]; } rem -= seg[i]; }
    return route[route.length - 1];
  }
  function ship(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(TAU * 0.7 * t) * 3); ctx.rotate(Math.sin(TAU * 0.5 * t) * 0.05); ctx.scale(s, s);
    ctx.fillStyle = '#3A2416'; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(0, 26, 52, 0); ctx.lineTo(36, 14); ctx.lineTo(-34, 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1F130C'; ctx.lineWidth = 3; ctx.stroke();
    for (let k = 0; k < 3; k++) { // masts and sails
      const mx = -26 + k * 26, mh = 58 + k * 8;
      ctx.strokeStyle = '#2B1B10'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, -mh); ctx.stroke();
      ctx.fillStyle = k === 1 ? '#F5DFAC' : '#EAD3A2'; ctx.beginPath(); ctx.moveTo(mx + 3, -mh + 8); ctx.quadraticCurveTo(mx + 26, -mh * 0.55, mx + 4, -14); ctx.lineTo(mx, -14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(58,42,24,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = PAL.overlayAmber; ctx.beginPath(); ctx.moveTo(26, -66); ctx.lineTo(44, -60); ctx.lineTo(26, -54); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  return {
    id: 'S37', layer: world.layer, tracker,
    summary: 'Illustrative Atlantic trade chart: a sailing cargo ship follows the dashed route from South America toward Europe; crates stack on the coast; "the late 1800s / massive trade routes"',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 190) / 5.73, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // clouds over the chart
      for (let i = 0; i < 2; i++) { const sx = ((t - 190) * 150 + i * 1500) % 3000 - 400, sy = 240 + i * 420; const cg = ctx.createRadialGradient(sx, sy, 30, sx, sy, 320); cg.addColorStop(0, 'rgba(6,18,22,0.26)'); cg.addColorStop(1, 'rgba(6,18,22,0)'); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, 320, 0, TAU); ctx.fill(); }
      // route draw-on
      const rp = clamp((t - 190.25) / 2.6, 0, 1);
      if (rp > 0.01) {
        ctx.save(); ctx.strokeStyle = rgba(amber, 0.9); ctx.lineWidth = 5; ctx.setLineDash([14, 14]); ctx.lineDashOffset = -t * 40; ctx.lineCap = 'round';
        ctx.beginPath(); const n = Math.floor(rp * 60);
        for (let i = 0; i <= n; i++) { const p = along(i / 60); if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }
        ctx.stroke(); ctx.restore();
        for (let i = 0; i < 26; i++) { const p = along(i / 26); if (i / 26 > rp) break; ctx.fillStyle = rgba('#FFE6B0', 0.75); ctx.beginPath(); ctx.arc(p[0], p[1] + 10, 3.4, 0, TAU); ctx.fill(); }
      }
      // wave crests along coasts
      for (let i = 0; i < 12; i++) { const p = along((i + 0.5) / 12); const a = t * 1.4 + i; ctx.strokeStyle = rgba('#D8F0EA', 0.4 + 0.2 * Math.sin(a)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p[0] + 16, p[1] + 26, 12 + 3 * Math.sin(a), 0.2, 2.6); ctx.stroke(); }
      // crates stacking at the South America dock
      for (let i = 0; i < 6; i++) { const ap = smoothstep(190.3 + i * 0.22, 190.7 + i * 0.22, t); if (ap <= 0.01) continue; const cx = 720 + (i % 3) * 44, cy = 700 - Math.floor(i / 3) * 36 - (1 - ap) * 70; ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = '#B0824C'; ctx.strokeStyle = '#2B1B10'; ctx.lineWidth = 2.6; roundRect(ctx, cx, cy, 38, 32, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + 4, cy + 6); ctx.lineTo(cx + 34, cy + 26); ctx.stroke(); ctx.restore(); }
      // ship along the route with wake, smoke and gulls
      const sp = clamp((t - 190.4) / 5.0, 0, 1);
      const pos = along(0.06 + sp * 0.34);
      ship(ctx, pos[0], pos[1] - 16, 1.0, t);
      for (let k = 1; k <= 5; k++) { const w = along(Math.max(0, 0.06 + sp * 0.34 - k * 0.012)); ctx.strokeStyle = rgba('#D8F0EA', 0.5 - k * 0.08); ctx.lineWidth = 4 - k * 0.4; ctx.beginPath(); ctx.moveTo(w[0] - 26, w[1] - 4 + k * 3); ctx.quadraticCurveTo(w[0] - 46, w[1] - 12 + k * 3, w[0] - 70, w[1] - 2 + k * 3); ctx.stroke(); }
      const bow = along(Math.min(1, 0.06 + sp * 0.34 + 0.012)); for (let k = 0; k < 3; k++) { ctx.strokeStyle = rgba('#E6F6F2', 0.55 - k * 0.12); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(bow[0] + 8, bow[1] - 8, 16 + k * 9 + 3 * Math.sin(TAU * 1.4 * t + k), 0.4, 2.4); ctx.stroke(); }
      for (let k = 0; k < 8; k++) { const age = ((t * 0.5 + k * 0.13) % 1); const px = pos[0] - 28 - age * 80, py = pos[1] - 66 - age * 46; ctx.fillStyle = rgba('#E8DCC0', 0.5 * (1 - age)); ctx.beginPath(); ctx.arc(px, py, 8 + age * 18, 0, TAU); ctx.fill(); }
      for (let k = 0; k < 8; k++) { const gx = ((k * 211 + t * 46) % (W - 180)) + 90, gy = 300 + ((k * 97) % 240) + 12 * Math.sin(TAU * 0.8 * t + k); ctx.strokeStyle = rgba('#F5DFAC', 0.7); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx - 12, gy); ctx.quadraticCurveTo(gx - 4, gy - 9, gx + 4, gy); ctx.quadraticCurveTo(gx + 10, gy - 8, gx + 16, gy); ctx.stroke(); }
      // channel buoys and foam flecks along the sailed route
      for (let i = 0; i < 10; i++) { const p = along(0.02 + i * 0.035); const bobY = p[1] + 34 + 4 * Math.sin(TAU * 1.1 * t + i); ctx.fillStyle = i % 2 ? PAL.overlayAmber : '#D8E8E0'; ctx.strokeStyle = '#1A100A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p[0], bobY, 8, 6, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      for (let i = 0; i < 8; i++) { const p = along(0.08 + i * 0.036); const a = 0.4 + 0.3 * Math.sin(TAU * 1.3 * t + i); ctx.strokeStyle = rgba('#E6F6F2', a); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p[0] - 30 - (i % 3) * 14, p[1] + 30 + (i % 2) * 12, 10 + (i % 3) * 4, 0.2, 2.6); ctx.stroke(); }
      motes(ctx, t, 10, 'm04-s37-motes', 260, 820);
      ctx.restore();
      plate(ctx, 140, 140, 640, 94, 'the late 1800s', 'massive trade routes', amber, smoothstep(190.2, 190.65, t));
      chip(ctx, 1600, 250, 'routes illustrative', cyan, smoothstep(190.6, 191.0, t), 23);
    },
  };
}

// ------------------------------------------------------------------------------------
// S38 [11744,12060) 195.73-201.00 — cargo hold: sugar, coffee, produce; ants crawl into the crates.
// ------------------------------------------------------------------------------------
function buildS38(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art4.buildHold({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker });
  tracker.add('fg', 'workers', 8); tracker.add('fg', 'straw_foreground', 20); tracker.add('fg', 'flying_beans', 10);
  tracker.add('fg', 'crate_dust', 12); tracker.add('fg', 'hemp_fibres', 16); tracker.add('fg', 'label_chips', 3); tracker.add('fg', 'wood_chips', 8); tracker.add('fg', 'rope_knots', 8);
  const rigs = Array.from({ length: 8 }, (_, i) => ({ rig: new AntRig(4300 + i), x0: 1620 - (i % 4) * 70 - Math.floor(i / 4) * 46, y: 856 + (i % 4) * 20, s: 1.32, ph: i * 0.9, t0: 196.0 + i * 0.26, dx: 15 + i * 22 }));
  const rng = makeRng('m04-s38');
  const dust = Array.from({ length: 12 }, (_, i) => ({ x: rng.range(240, 1600), y: rng.range(560, 900), ph: rng.range(0, 1), r: rng.range(3, 7) }));
  const fib = Array.from({ length: 16 }, () => ({ x: rng.range(200, 1680), y: rng.range(560, 640), a: rng.range(-0.5, 0.5), l: rng.range(24, 54), ph: rng.range(0, 1) }));
  return {
    id: 'S38', layer: world.layer, tracker,
    summary: 'Cargo hold cross-section: sugared, coffee and produce crates sway; workers crawl up the crate faces and into the gaps; labels sugar, coffee, produce',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 195.73) / 5.27, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.save(); ctx.translate(960, 700); ctx.rotate(Math.sin(TAU * 0.32 * t) * 0.012); ctx.translate(-960, -700);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // lantern light breathing over the hold
      const lg = ctx.createRadialGradient(90, 240, 20, 90, 240, 900);
      lg.addColorStop(0, 'rgba(255,196,110,' + (0.16 + 0.05 * Math.sin(TAU * 0.8 * t)).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(255,196,110,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
      // crate stencil labels drawn live in the registered font (the layer holds the dark bands)
      for (const c of world.crates) drawText(ctx, c.label, c.x + c.w / 2, c.y + 168, { font: '700 50px "Inter"', fill: '#F5DFAC', align: 'center', tracking: 4 });
      // moving straw fibres on the foreground plane
      for (let i = 0; i < 20; i++) { const x = 200 + i * 78 + 10 * Math.sin(TAU * 0.6 * t + i), y = 1040 + 8 * Math.sin(TAU * 0.9 * t + i * 1.7); ctx.strokeStyle = rgba('#F2DCA8', 0.7); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 * Math.cos(i * 0.7 + 0.2 * Math.sin(TAU * 0.5 * t + i)), y - 10); ctx.stroke(); }
      // hemp fibres hanging from the shelf
      for (const f of fib) { ctx.strokeStyle = rgba('#D9BE8A', 0.55); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(f.x, 402); ctx.quadraticCurveTo(f.x + 8 * Math.sin(TAU * 0.7 * t + f.ph), 402 + f.l * 0.6, f.x + 16 * Math.sin(TAU * 0.5 * t + f.ph), 402 + f.l); ctx.stroke(); }
      // dust drifting in the lantern cone
      for (const d of dust) { const px = d.x + 22 * Math.sin(TAU * 0.3 * t + d.ph * 5), py = d.y + 12 * Math.sin(TAU * 0.4 * t + d.ph * 8); ctx.fillStyle = rgba('#FFE2B0', 0.3 + 0.2 * Math.sin(TAU * 0.7 * t + d.ph * 9)); ctx.beginPath(); ctx.arc(px, py, d.r, 0, TAU); ctx.fill(); }
      // flying beans shaken loose by the sway
      for (let i = 0; i < 10; i++) { const ph = ((t * 0.55 + i * 0.11) % 1); const bx = 320 + i * 34 + ph * 40, by = 950 - 120 * Math.sin(Math.PI * ph) - (i % 3) * 8; ctx.save(); ctx.translate(bx, by); ctx.rotate(ph * 6 + i); ctx.fillStyle = '#5A3520'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      // eight workers climb the crates and slip into the gaps
      for (const r of rigs) {
        const u = clamp((t - r.t0) / 2.6, 0, 1);
        const x = r.x0 - (190 + r.dx) * easeInOut(u) + 6 * Math.sin(TAU * 1.4 * t + r.ph);
        const up = clamp((t - r.t0 - 1.3) / 1.6, 0, 1);
        const y = r.y - 46 * easeInOut(up);
        r.rig.draw(ctx, { x, groundY: y, scale: r.s, dir: -1, t, dist: 12 + r.ph * 8, quality: 0, bodyHeight: 33 * r.s, shadow: true, walk: up < 0.95, pose: up > 0.9 ? tapPose(t, r.ph) : walkPose() });
      }
      // wood chips and rope knots on the hold floor
      for (let i = 0; i < 8; i++) { const cx = 260 + i * 190 + 8 * Math.sin(TAU * 0.7 * t + i), cy = 908 + (i % 3) * 22; ctx.save(); ctx.translate(cx, cy); ctx.rotate(i * 0.8 + 0.2 * Math.sin(TAU * 0.5 * t + i)); ctx.fillStyle = i % 2 ? '#C9A46A' : '#A97C48'; ctx.strokeStyle = '#2B1B10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -5); ctx.lineTo(14, -2); ctx.lineTo(10, 7); ctx.lineTo(-12, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
      for (let i = 0; i < 8; i++) { const kx = 240 + i * 200, ky = 470 + (i % 2) * 12; ctx.strokeStyle = '#C9A46A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(kx, ky, 9 + 2 * Math.sin(TAU * 0.8 * t + i), 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(kx + 8, ky); ctx.lineTo(kx + 22, ky + 6 * Math.sin(TAU * 0.9 * t + i)); ctx.stroke(); }
      // chips under each crate (already on the layer, reinforce with live labels)
      ctx.restore();
      motes(ctx, t, 10, 'm04-s38-motes', 200, 900);
      ctx.restore();
      plate(ctx, 140, 140, 720, 94, 'cargo from South America', 'sugar \u00b7 coffee \u00b7 produce', amber, smoothstep(196.1, 196.6, t));
      chip(ctx, 470, 1024, 'sugar', amber, smoothstep(196.6, 197.0, t), 24);
      chip(ctx, 920, 1024, 'coffee', amber, smoothstep(197.0, 197.4, t), 24);
      chip(ctx, 1400, 1024, 'produce', amber, smoothstep(197.4, 197.8, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S39 [12060,12348) 201.00-205.80 — stowaways: a crate packed with ants, loaded and shipped.
// ------------------------------------------------------------------------------------
function buildS39(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art4.buildHold({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker });
  tracker.add('fg', 'stowaway_ants', 30); tracker.add('fg', 'nest_straw', 16); tracker.add('fg', 'crate_slats', 8);
  tracker.add('fg', 'crumb_specks', 16); tracker.add('fg', 'glint_marks', 6); tracker.add('fg', 'label_chips', 2); tracker.add('fg', 'lid_nails', 6);
  const rng = makeRng('m04-s39');
  const ants = Array.from({ length: 30 }, (_, i) => ({ x: rng.range(-300, 300), y: rng.range(-120, 150), ph: rng.range(0, 1), r: rng.range(0, TAU), sx: rng.range(0.7, 1.15) }));
  const straw = Array.from({ length: 16 }, () => ({ x: rng.range(-330, 330), y: rng.range(-140, 170), a: rng.range(0, 3), l: rng.range(30, 70) }));
  return {
    id: 'S39', layer: world.layer, tracker,
    summary: 'Cargo hold with an open crate seen from above: thirty workers crawl through straw and crumbs inside the crate; the crate is nailed shut and stacked with the cargo',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 201) / 4.8, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.save(); ctx.translate(960, 700); ctx.rotate(Math.sin(TAU * 0.34 * t) * 0.014); ctx.translate(-960, -700);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // darken the hold behind the open crate
      ctx.fillStyle = 'rgba(8,14,14,0.30)'; ctx.fillRect(0, 0, W, H);
      // open crate box, top-down, slight sway
      const lid = smoothstep(203.9, 204.9, t);
      ctx.save(); ctx.translate(960, 640); ctx.rotate(0.02 * Math.sin(TAU * 0.5 * t));
      ctx.fillStyle = 'rgba(6,10,8,0.5)'; ctx.beginPath(); ctx.ellipse(8, 300, 470, 60, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2B1A0E'; ctx.strokeStyle = '#120C07'; ctx.lineWidth = 8; roundRect(ctx, -420, -260, 840, 520, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#C9A46A'; ctx.strokeStyle = '#3A2A18'; ctx.lineWidth = 6; roundRect(ctx, -392, -232, 784, 464, 6); ctx.fill(); ctx.stroke();
      // inner straw
      ctx.save(); roundRect(ctx, -376, -216, 752, 432, 4); ctx.clip();
      for (const s of straw) { const wob = 0.2 * Math.sin(TAU * 0.6 * t + s.x); ctx.strokeStyle = s.x > 0 ? 'rgba(240,220,160,0.85)' : 'rgba(214,186,120,0.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(s.a + wob) * s.l, s.y + Math.sin(s.a + wob) * s.l); ctx.stroke(); }
      // crumbs
      for (let i = 0; i < 16; i++) { const cx = -300 + i * 40 + 8 * Math.sin(TAU * 0.4 * t + i), cy = ((i * 137) % 360) - 180 + 6 * Math.cos(TAU * 0.5 * t + i); ctx.fillStyle = 'rgba(110,72,38,0.9)'; ctx.beginPath(); ctx.arc(cx, cy, 5 + (i % 3), 0, TAU); ctx.fill(); }
      // thirty workers crawling in the straw
      for (const a of ants) {
        const px = a.x + 26 * Math.sin(TAU * 0.55 * t + a.ph * 6), py = a.y + 14 * Math.cos(TAU * 0.7 * t + a.ph * 5);
        ctx.save(); ctx.translate(px, py); ctx.rotate(a.r + 0.4 * Math.sin(TAU * 0.8 * t + a.ph * 4)); ctx.scale(a.sx, a.sx);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 6, 18, 5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#26150D'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) { const wig = Math.sin(TAU * 2.2 * t + a.ph * 9 + k) * 4; ctx.beginPath(); ctx.moveTo(-6 + k * 6, -4); ctx.lineTo(-10 + k * 6 + wig, -15); ctx.moveTo(-6 + k * 6, 4); ctx.lineTo(-2 + k * 6 - wig, 15); ctx.stroke(); }
        ctx.fillStyle = PAL.antMid; ctx.beginPath(); ctx.ellipse(-8, 0, 12, 7.4, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = PAL.antLight; ctx.beginPath(); ctx.ellipse(4, -1, 7, 5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = PAL.antDark; ctx.beginPath(); ctx.ellipse(13, 0, 6, 5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#E8D2A6'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(16, -3); ctx.quadraticCurveTo(24, -10, 30, -6); ctx.stroke();
        ctx.restore();
      }
      // lid slides on and darkens as the crate is closed
      if (lid > 0.01) {
        ctx.save(); ctx.globalAlpha = lid * 0.94; ctx.fillStyle = '#B98F58'; ctx.strokeStyle = '#3A2A18'; ctx.lineWidth = 8; roundRect(ctx, -420, -260, 840, 520, 10); ctx.fill(); ctx.stroke();
        for (let k = 0; k < 8; k++) { ctx.strokeStyle = 'rgba(58,42,24,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-410, -250 + k * 65); ctx.lineTo(410, -250 + k * 65); ctx.stroke(); }
        for (let k = 0; k < 6; k++) { const nx = -390 + k * 156, ny = k % 2 ? 236 : -236; ctx.fillStyle = '#3A2A18'; ctx.beginPath(); ctx.arc(nx, ny, 8, 0, TAU); ctx.fill(); ctx.fillStyle = rgba('#FFE6B0', 0.5); ctx.beginPath(); ctx.arc(nx - 2, ny - 2, 2.6, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      // closing glints
      for (let k = 0; k < 6; k++) { const gA = smoothstep(203.7 + k * 0.08, 204.0 + k * 0.08, t); if (gA <= 0.01) continue; const gx = -350 + k * 140, gy = -260 + (k % 2) * 520; ctx.strokeStyle = rgba('#FFE6B0', gA * 0.9); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx - 12, gy); ctx.lineTo(gx + 12, gy); ctx.moveTo(gx, gy - 12); ctx.lineTo(gx, gy + 12); ctx.stroke(); }
      ctx.restore();
      motes(ctx, t, 10, 'm04-s39-motes', 200, 900);
      ctx.restore();
      plate(ctx, 140, 140, 680, 94, 'stowaways', 'thousands of ants in the cargo', amber, smoothstep(201.35, 201.85, t));
      chip(ctx, 1580, 250, 'inadvertently loaded', cyan, smoothstep(202.2, 202.7, t) * (1 - smoothstep(203.7, 204.0, t)), 24);
      chip(ctx, 1580, 250, 'crate sealed for the voyage', cyan, smoothstep(204.35, 204.85, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S40 [12348,12660) 205.80-211.00 — dropped off in California, Europe, Japan, South Africa.
// ------------------------------------------------------------------------------------
function buildS40(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art4.buildTradeMap({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker });
  tracker.add('fg', 'arc_dashes', 24); tracker.add('fg', 'dest_pins', 4); tracker.add('fg', 'pin_rings', 8); tracker.add('fg', 'route_ticks', 20); tracker.add('fg', 'gulls', 8); tracker.add('fg', 'wave_marks', 12);
  tracker.add('fg', 'flags', 4); tracker.add('fg', 'spark_marks', 10); tracker.add('fg', 'ship_parts', 8); tracker.add('fg', 'label_chips', 4);
  const sa = [600, 640];
  const dests = [
    { name: 'California', x: 268, y: 300, t0: 206.2, cx: 300, cy: 520 },
    { name: 'Europe', x: 980, y: 330, t0: 207.2, cx: 780, cy: 430 },
    { name: 'Japan', x: 1630, y: 310, t0: 208.2, cx: 1260, cy: 380 },
    { name: 'South Africa', x: 1040, y: 790, t0: 209.2, cx: 840, cy: 820 },
  ];
  return {
    id: 'S40', layer: world.layer, tracker,
    summary: 'Illustrative world chart: four dashed arcs leave South America and plant flagged pins at California, Europe, Japan and South Africa with in-scene name chips',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 205.8) / 5.2, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      for (let i = 0; i < 2; i++) { const sx = ((t - 205) * 160 + i * 1500) % 3000 - 400, sy = 250 + i * 420; const cg = ctx.createRadialGradient(sx, sy, 30, sx, sy, 320); cg.addColorStop(0, 'rgba(6,18,22,0.26)'); cg.addColorStop(1, 'rgba(6,18,22,0)'); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, 320, 0, TAU); ctx.fill(); }
      // origin pin pulse
      for (let k = 0; k < 2; k++) { const ph = ((t * 0.8 + k / 2) % 1); ctx.strokeStyle = rgba(amber, 0.75 * (1 - ph)); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(sa[0], sa[1], 20 + 70 * ph, 0, TAU); ctx.stroke(); }
      for (const d of dests) {
        const u = easeInOut(clamp((t - d.t0) / 1.15, 0, 1));
        if (u > 0.01) {
          const pts = [];
          for (let i = 0; i <= 30; i++) { const q = (i / 30) * u; const x = (1 - q) * (1 - q) * sa[0] + 2 * (1 - q) * q * d.cx + q * q * d.x; const y = (1 - q) * (1 - q) * sa[1] + 2 * (1 - q) * q * d.cy + q * q * d.y; pts.push([x, y]); }
          ctx.strokeStyle = rgba(cyan, 0.9); ctx.lineWidth = 4; ctx.setLineDash([10, 12]); ctx.lineDashOffset = -t * 46; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]);
          for (let i = 0; i < 6; i++) { const pi = Math.min(pts.length - 1, Math.floor((i / 6) * pts.length)); const p = pts[pi]; ctx.fillStyle = rgba('#DFF6F4', 0.8); ctx.beginPath(); ctx.arc(p[0] + 8, p[1] + 10, 3.2, 0, TAU); ctx.fill(); }
          for (let k = 0; k < 2; k++) { const ph = ((t * 1.1 + k / 2 + d.t0) % 1); ctx.strokeStyle = rgba(cyan, 0.8 * (1 - ph)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(d.x, d.y, 10 + 40 * ph, 0, TAU); ctx.stroke(); }
        }
        const pA = smoothstep(d.t0 + 0.85, d.t0 + 1.15, t);
        if (pA > 0.01) {
          ctx.save(); ctx.globalAlpha = pA;
          ctx.strokeStyle = '#1A100A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y - 46); ctx.stroke();
          ctx.fillStyle = cyan; ctx.beginPath(); ctx.moveTo(d.x, d.y - 46); ctx.lineTo(d.x + 30, d.y - 38); ctx.lineTo(d.x, d.y - 28); ctx.closePath(); ctx.fill();
          ctx.restore();
          for (let k = 0; k < 2; k++) { const a = t * 2 + k * Math.PI + d.t0; ctx.fillStyle = rgba('#FFE6B0', 0.85 * pA); ctx.beginPath(); ctx.arc(d.x - 14, d.y - 54 + Math.sin(a) * 4, 3, 0, TAU); ctx.fill(); }
        }
      }
      // route ticks on completed arcs
      for (let i = 0; i < 20; i++) { const d = dests[i % 4]; const alive = smoothstep(d.t0 + 1.0, d.t0 + 1.3, t); if (alive <= 0.01) continue; const u = (i * 0.07 + 0.1) % 0.9; const x = (1 - u) * (1 - u) * sa[0] + 2 * (1 - u) * u * d.cx + u * u * d.x, y = (1 - u) * (1 - u) * sa[1] + 2 * (1 - u) * u * d.cy + u * u * d.y; ctx.fillStyle = rgba('#FFE6B0', 0.75 * alive); ctx.beginPath(); ctx.arc(x, y + 10 + 3 * Math.sin(TAU * 1.2 * t + i), 4, 0, TAU); ctx.fill(); }
      // gulls and wave marks over the oceans
      for (let k = 0; k < 8; k++) { const gx = ((k * 211 + t * 46) % (W - 180)) + 90, gy = 210 + ((k * 97) % 260) + 12 * Math.sin(TAU * 0.8 * t + k); ctx.strokeStyle = rgba('#F5DFAC', 0.7); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx - 12, gy); ctx.quadraticCurveTo(gx - 4, gy - 9, gx + 4, gy); ctx.quadraticCurveTo(gx + 10, gy - 8, gx + 16, gy); ctx.stroke(); }
      for (let k = 0; k < 12; k++) { const wx = 200 + k * 138 + 8 * Math.sin(TAU * 0.6 * t + k), wy = 540 + (k % 4) * 96 + 6 * Math.sin(TAU * 0.9 * t + k * 1.3); ctx.strokeStyle = rgba('#BFE0DC', 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 16, wy - 7, wx + 32, wy); ctx.stroke(); }
      // small ship symbol still sailing in the Atlantic
      const sx = 760 + 40 * Math.sin(TAU * 0.25 * t), sy = 520 + 8 * Math.sin(TAU * 0.6 * t);
      ctx.save(); ctx.translate(sx, sy); ctx.fillStyle = '#3A2416'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.quadraticCurveTo(0, 10, 20, 0); ctx.lineTo(14, 6); ctx.lineTo(-14, 6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#EAD3A2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.lineTo(12, -8); ctx.lineTo(0, -8); ctx.stroke(); ctx.restore();
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = rgba('#D8F0EA', 0.45); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx - 22 - i * 8, sy + 4, 6 + i * 2, 0.3, 2.5); ctx.stroke(); }
      motes(ctx, t, 10, 'm04-s40-motes', 240, 860);
      ctx.restore();
      plate(ctx, 140, 140, 700, 94, 'new continents', 'dropped off far from home', amber, smoothstep(205.95, 206.4, t));
      const ca = (d) => smoothstep(d.t0 + 0.8, d.t0 + 1.1, t);
      chip(ctx, 270, 396, 'California', cyan, ca(dests[0]), 26);
      chip(ctx, 986, 196, 'Europe', cyan, ca(dests[1]), 26);
      chip(ctx, 1636, 206, 'Japan', cyan, ca(dests[2]), 26);
      chip(ctx, 1064, 906, 'South Africa', cyan, ca(dests[3]), 26);
    },
  };
}

// ------------------------------------------------------------------------------------
// S41 [12660,12960) 211.00-216.00 — new environments: dry, sunny garden, no floods.
// ------------------------------------------------------------------------------------
function buildS41(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art3.buildGarden({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker }, { seed: 'm04-g1', groundY: 800, grainSeed: 101 });
  const rig = new AntRig(4310);
  tracker.add('fg', 'workers', 1); tracker.add('fg', 'sun_rays', 12); tracker.add('fg', 'heat_shimmer', 8); tracker.add('fg', 'soil_cracks', 12); tracker.add('fg', 'label_chips', 2);
  return {
    id: 'S41', layer: world.layer, tracker,
    summary: 'Dry sunlit garden soil: big sun with twelve rays, dry soil cracks, heat shimmer; one worker walks across open ground with no rain and no flood',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 211) / 5, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // sun disc and rays
      const sx = 1580, sy = 196, sr = 84 + 4 * Math.sin(TAU * 0.5 * t);
      const sg = ctx.createRadialGradient(sx, sy, 20, sx, sy, 300);
      sg.addColorStop(0, 'rgba(255,236,180,0.85)'); sg.addColorStop(0.35, 'rgba(255,200,110,0.35)'); sg.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 300, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFE8B4'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.12; const r1 = sr + 14, r2 = sr + 46 + 8 * Math.sin(TAU * 0.9 * t + i); ctx.strokeStyle = rgba('#FFE8B4', 0.8); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * r1, sy + Math.sin(a) * r1); ctx.lineTo(sx + Math.cos(a) * r2, sy + Math.sin(a) * r2); ctx.stroke(); }
      // heat shimmer over the horizon
      for (let i = 0; i < 8; i++) { const y = 470 + i * 14; ctx.strokeStyle = rgba('#FFF0C8', 0.16); ctx.lineWidth = 3; ctx.beginPath(); for (let x = 100; x <= 1820; x += 40) { const yy = y + Math.sin(TAU * 1.1 * t + x * 0.02 + i) * 4; if (x === 100) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); } ctx.stroke(); }
      // dry cracks in the soil foreground
      for (let i = 0; i < 12; i++) { const cx = 150 + i * 148, cy = 930 + (i % 3) * 34; ctx.strokeStyle = 'rgba(18,10,6,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 34, cy + 12); ctx.lineTo(cx + 52, cy - 6); ctx.lineTo(cx + 82, cy + 10); ctx.stroke(); }
      // the lone worker walking across dry ground
      const wx = 380 + 118 * (t - 211);
      rig.draw(ctx, { x: wx, groundY: 812, scale: 1.5, dir: 1, t, dist: (wx - 380) / 1.5 + 6, quality: 0, bodyHeight: 33 * 1.5, shadow: true, walk: true, pose: walkPose() });
      motes(ctx, t, 12, 'm04-s41-motes', 300, 860);
      ctx.restore();
      plate(ctx, 140, 140, 680, 94, 'new environments', 'no massive floods', amber, smoothstep(211.3, 211.8, t));
      chip(ctx, 1440, 330, 'nothing to wipe them out', amber, smoothstep(213.1, 213.6, t), 24);
      chip(ctx, 470, 330, 'dry, warm, open ground', cyan, smoothstep(214.2, 214.7, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S42 [12960,13260) 216.00-221.00 — perfect weather, endless food, native ants unprepared.
// ------------------------------------------------------------------------------------
function buildS42(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art3.buildGarden({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker }, { seed: 'm04-g2', groundY: 800, grainSeed: 103 });
  tracker.add('fg', 'food_crumbs', 20); tracker.add('fg', 'seeds', 10); tracker.add('fg', 'honey_drops', 6);
  tracker.add('fg', 'native_workers', 3); tracker.add('fg', 'argentine_workers', 2); tracker.add('fg', 'label_chips', 2);
  const rng = makeRng('m04-s42-food');
  const crumbs = Array.from({ length: 20 }, () => ({ x: 960 + rng.range(-150, 150), y: 838 + rng.range(-26, 26), r: rng.range(5, 11), a: rng.range(0, 3) }));
  const seeds = Array.from({ length: 10 }, () => ({ x: 960 + rng.range(-120, 120), y: 834 + rng.range(-18, 18), r: rng.range(5, 8), a: rng.range(0, 3) }));
  const natives = [{ rig: new AntRig(4321), x0: 420, y: 816, s: 0.8, ph: 0.2 }, { rig: new AntRig(4322), x0: 330, y: 828, s: 0.84, ph: 0.7 }, { rig: new AntRig(4323), x0: 460, y: 836, s: 0.78, ph: 1.1 }];
  const arg = [{ rig: new AntRig(4331), x0: 1620, y: 818, s: 1.36, ph: 0.4 }, { rig: new AntRig(4332), x0: 1700, y: 832, s: 1.3, ph: 0.9 }];
  return {
    id: 'S42', layer: world.layer, tracker,
    summary: 'Sunny garden floor: a pile of crumbs, seeds and honeydew drops at centre; three small native ants approach from the left, two larger Argentine workers advance from the right',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 216) / 5, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // drifting cloud shadows (large soft motion across the whole shot, incl. 220.2-221.0)
      for (let i = 0; i < 2; i++) {
        const sx = ((t - 216) * 195 + i * 1500) % 3000 - 400, sy = 300 + i * 290;
        const cg = ctx.createRadialGradient(sx, sy, 30, sx, sy, 340);
        cg.addColorStop(0, 'rgba(20,16,8,0.34)'); cg.addColorStop(0.6, 'rgba(20,16,8,0.17)'); cg.addColorStop(1, 'rgba(20,16,8,0)');
        ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.6); ctx.translate(-sx, -sy); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, 340, 0, TAU); ctx.fill(); ctx.restore();
      }
      // warm sunlight pool over the food pile
      const lg = ctx.createRadialGradient(960, 830, 20, 960, 830, 420);
      lg.addColorStop(0, 'rgba(255,232,170,' + (0.28 + 0.06 * Math.sin(TAU * 0.6 * t)).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(255,232,170,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 300, W, 700);
      // food pile: crumbs, seeds, honeydew drops (shimmer)
      for (const c of crumbs) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.fillStyle = '#C89A5C'; ctx.strokeStyle = 'rgba(50,32,16,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, c.r, c.r * 0.62, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
      for (const s of seeds) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a + 0.1 * Math.sin(TAU * 0.5 * t + s.x)); ctx.fillStyle = '#7A5A30'; ctx.beginPath(); ctx.ellipse(0, 0, s.r * 1.3, s.r * 0.7, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(240,220,170,0.5)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); }
      for (let i = 0; i < 6; i++) { const dx = 900 + i * 26, dy = 852 + (i % 2) * 10; const r = 7 + 2 * Math.sin(TAU * 0.8 * t + i); ctx.fillStyle = 'rgba(255,214,120,0.9)'; ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,250,230,0.85)'; ctx.beginPath(); ctx.arc(dx - 2, dy - 2, r * 0.34, 0, TAU); ctx.fill(); }
      // native workers: small, stop short of the pile and hesitate
      for (const n of natives) {
        const u = clamp((t - 216.1) / 2.6, 0, 1);
        const x = n.x0 + (660 - n.x0) * easeOutCubic(u) + 3 * Math.sin(TAU * 1.2 * t + n.ph * 4);
        const hes = u > 0.95;
        n.rig.draw(ctx, { x, groundY: n.y, scale: n.s, dir: 1, t, dist: (x - n.x0) / n.s + 5, quality: 0, bodyHeight: 33 * n.s, shadow: true, walk: u < 0.95, pose: hes ? { crouch: 2.8, lean: 0.18, mandible: 0.08, headTilt: 0.08 + 0.04 * Math.sin(TAU * 2.6 * t + n.ph * 3), antNear: { base: 0.9 + 0.08 * Math.sin(TAU * 2.4 * t + n.ph), fun: 0.1 + 0.14 * Math.sin(TAU * 2.8 * t + n.ph * 2), curl: -0.24 }, antFar: { base: 0.76, fun: 0.14, curl: -0.28 } } : walkPose() });
      }
      // Argentine workers: larger, stride in from the right
      for (const a of arg) {
        const u = clamp((t - 216.2) / 2.4, 0, 1);
        const x = a.x0 - (a.x0 - 1280) * easeInOut(u) + 4 * Math.sin(TAU * 1.5 * t + a.ph * 5);
        a.rig.draw(ctx, { x, groundY: a.y, scale: a.s, dir: -1, t, dist: (a.x0 - x) / a.s + 6, quality: 0, bodyHeight: 33 * a.s, shadow: true, walk: u < 0.96, pose: u > 0.96 ? { crouch: 2.2, lean: 0.36, mandible: 0.3 + 0.12 * Math.sin(TAU * 2.4 * t + a.ph), headTilt: 0.04 * Math.sin(TAU * 1.6 * t), antNear: { base: 1.06 + 0.08 * Math.sin(TAU * 1.8 * t + a.ph), fun: 0.16 + 0.1 * Math.sin(TAU * 2.2 * t), curl: -0.28 }, antFar: { base: 0.92, fun: 0.22, curl: -0.32 } } : walkPose() });
      }
      motes(ctx, t, 12, 'm04-s42-motes', 280, 860);
      ctx.restore();
      plate(ctx, 140, 140, 720, 94, 'perfect weather, endless food', 'native ants: completely unprepared', amber, smoothstep(216.2, 216.7, t));
      chip(ctx, 470, 340, 'native ants', amber, smoothstep(217.4, 217.9, t), 25);
      chip(ctx, 1470, 340, 'Argentine ants', cyan, smoothstep(218.4, 218.9, t), 25);
    },
  };
}

// ------------------------------------------------------------------------------------
// S43 [13260,13620) 221.00-227.00 — Argentine ants did not fight each other; they merge.
// ------------------------------------------------------------------------------------
function buildS43(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art3.buildGarden({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker }, { seed: 'm04-g3', groundY: 800, grainSeed: 105 });
  tracker.add('fg', 'argentine_workers', 2); tracker.add('fg', 'contact_glint', 1); tracker.add('fg', 'label_chips', 1);
  const rigL = new AntRig(4341), rigR = new AntRig(4342);
  const tMeet = 223.7;
  return {
    id: 'S43', layer: world.layer, tracker,
    summary: 'Two workers from neighbouring nests walk toward each other across open soil, touch antennae without fighting and stay side by side under a cyan contact glint',
    draw(ctx, t) {
      const z = 1 + 0.05 * clamp((t - 221) / 6, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      const meet = t >= tMeet;
      const lx = meet ? 916 + 10 * easeInOut(clamp((t - tMeet - 0.3) / 1.4, 0, 1)) : 420 + 120 * (t - 221);
      const rx = meet ? 1006 - 10 * easeInOut(clamp((t - tMeet - 0.3) / 1.4, 0, 1)) : 1500 - 120 * (t - 221);
      const tap = Math.sin(TAU * 3 * t);
      rigL.draw(ctx, { x: lx + (meet ? 5 * Math.sin(TAU * 1.5 * t) : 0), groundY: 812, scale: 1.95, dir: 1, t, dist: Math.abs(lx - 420) / 1.95 + 6, quality: 0, bodyHeight: 33 * 1.95, shadow: true, walk: !meet, pose: meet ? { crouch: 2.4, lean: 0.24, brace: 0.22, mandible: 0.08, headTilt: 0.05 + 0.03 * tap, antNear: { base: 0.78 + 0.06 * tap, fun: 0.03 + 0.12 * tap, curl: -0.2 }, antFar: { base: 0.66, fun: 0.1 + 0.1 * tap, curl: -0.24 } } : walkPose() });
      rigR.draw(ctx, { x: rx - (meet ? 5 * Math.sin(TAU * 1.5 * t) : 0), groundY: 818, scale: 1.9, dir: -1, t, dist: Math.abs(1500 - rx) / 1.9 + 6, quality: 0, bodyHeight: 33 * 1.9, shadow: true, walk: !meet, pose: meet ? { crouch: 2.4, lean: 0.24, brace: 0.22, mandible: 0.08, headTilt: 0.05 + 0.03 * Math.sin(TAU * 3 * t + 0.8), antNear: { base: 0.78 + 0.06 * Math.sin(TAU * 3 * t + 0.8), fun: 0.03 + 0.12 * Math.sin(TAU * 3 * t + 0.8), curl: -0.2 }, antFar: { base: 0.66 + 0.04 * Math.sin(TAU * 2.2 * t + 0.5), fun: 0.1 + 0.1 * Math.sin(TAU * 3 * t + 0.8), curl: -0.24 } } : walkPose() });
      const gl = smoothstep(tMeet, tMeet + 0.15, t) * (0.75 + 0.25 * Math.sin(TAU * 2.2 * t));
      if (gl > 0.01) { const r = 12 + 5 * Math.sin(TAU * 2.2 * t); ctx.strokeStyle = rgba(cyan, 0.9 * gl); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(960, 768, r + 14, 0, TAU); ctx.stroke(); ctx.fillStyle = rgba('#DFF6F4', 0.9 * gl); ctx.beginPath(); ctx.arc(960, 768, 7, 0, TAU); ctx.fill(); }
      motes(ctx, t, 12, 'm04-s43-motes', 280, 880);
      ctx.restore();
      plate(ctx, 140, 140, 820, 94, "the Argentine ants didn't fight each other", 'one species: no border between their colonies', cyan, smoothstep(221.5, 222.0, t));
      chip(ctx, 960, 340, 'they merge instead', cyan, smoothstep(224.3, 224.8, t), 26);
    },
  };
}

// ------------------------------------------------------------------------------------
// S44 [13620,13920) 227.00-232.00 — supercolonies: many nests, one colony, no borders.
// ------------------------------------------------------------------------------------
function buildS44(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art3.buildGarden({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker }, { seed: 'm04-g4', groundY: 800, grainSeed: 107 });
  tracker.add('fg', 'nest_entrances', 12); tracker.add('fg', 'trail_links', 24); tracker.add('fg', 'trail_workers', 30);
  tracker.add('fg', 'boundary_dashes', 14); tracker.add('fg', 'label_chips', 2);
  const rng = makeRng('m04-s44');
  const nests = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU + 0.3, r = 300 + (i % 3) * 46; return { x: 960 + Math.cos(a) * r * 1.55, y: 800 + Math.sin(a) * r * 0.42, ph: rng.range(0, 1), r: 26 + (i % 3) * 4 }; });
  const links = [];
  for (let i = 0; i < 12; i++) { links.push([i, (i + 1) % 12]); links.push([i, (i + 5) % 12]); }
  return {
    id: 'S44', layer: world.layer, tracker,
    summary: 'Garden soil top-down: twelve nest entrances joined by twenty-four moving trails; workers travel between nests; one cyan dashed boundary encloses them all as a single supercolony',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 227) / 5, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // soft map wash over the soil so the network reads on a phone
      const wg = ctx.createRadialGradient(960, 800, 60, 960, 800, 760);
      wg.addColorStop(0, 'rgba(10,26,26,0.50)'); wg.addColorStop(1, 'rgba(10,26,26,0.18)');
      ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(960, 800, 900, 300, 0, 0, TAU); ctx.fill();
      // trail links: curved dashes between nests
      const la = smoothstep(227.15, 227.8, t);
      let li = 0;
      for (const [a, b] of links) {
        const A = nests[a], B = nests[b];
        const mx = (A.x + B.x) / 2 + 22 * Math.sin(li * 1.7), my = (A.y + B.y) / 2 - 34 + 16 * Math.cos(li * 2.1);
        const p = clamp(la * 1.4 - (li / 24) * 0.4, 0, 1);
        if (p > 0.01) {
          ctx.strokeStyle = rgba('#8A6A3E', 0.85); ctx.lineWidth = 7; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -t * 30;
          ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo(mx, my, lerp(A.x, B.x, p) + (mx - (A.x + B.x) / 2) * 2 * p * (1 - p), lerp(A.y, B.y, p) + (my - (A.y + B.y) / 2) * 2 * p * (1 - p)); ctx.stroke();
        }
        li++;
      }
      ctx.setLineDash([]);
      // thirty workers walking along the trails
      for (let i = 0; i < 30; i++) {
        const l = links[(i * 7) % links.length]; const A = nests[l[0]], B = nests[l[1]];
        const u = ((t * 0.22 + i * 0.137) % 1 + 1) % 1;
        const mx = (A.x + B.x) / 2 + 22 * Math.sin(((i * 7) % links.length) * 1.7), my = (A.y + B.y) / 2 - 34 + 16 * Math.cos(((i * 7) % links.length) * 2.1);
        const x = (1 - u) * (1 - u) * A.x + 2 * (1 - u) * u * mx + u * u * B.x, y = (1 - u) * (1 - u) * A.y + 2 * (1 - u) * u * my + u * u * B.y;
        const dx = 2 * (1 - u) * (mx - A.x) + 2 * u * (B.x - mx), dy = 2 * (1 - u) * (my - A.y) + 2 * u * (B.y - my);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx));
        ctx.strokeStyle = '#23130C'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) { const wig = Math.sin(TAU * 3 * t + i + k) * 3; ctx.beginPath(); ctx.moveTo(-4 + k * 5, -2); ctx.lineTo(-7 + k * 5 + wig, -10); ctx.moveTo(-4 + k * 5, 2); ctx.lineTo(-1 + k * 5 - wig, 10); ctx.stroke(); }
        ctx.fillStyle = PAL.antMid; ctx.beginPath(); ctx.ellipse(-5, 0, 8, 5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = PAL.antDark; ctx.beginPath(); ctx.ellipse(4, 0, 6, 4, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
      // twelve nest entrances
      for (const n of nests) {
        ctx.fillStyle = 'rgba(8,5,3,0.5)'; ctx.beginPath(); ctx.ellipse(n.x, n.y, n.r * 1.5, n.r * 0.8, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#C9A46A'; ctx.strokeStyle = '#3A2A18'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(n.x, n.y, n.r, n.r * 0.62, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1A100A'; ctx.beginPath(); ctx.ellipse(n.x, n.y, n.r * 0.5, n.r * 0.3, 0, 0, TAU); ctx.fill();
      }
      // one dashed cyan boundary around the whole network
      const ba = smoothstep(229.0, 229.6, t);
      if (ba > 0.01) { ctx.save(); ctx.globalAlpha = ba; ctx.strokeStyle = cyan; ctx.lineWidth = 5; ctx.setLineDash([26, 18]); ctx.lineDashOffset = -t * 34; ctx.beginPath(); ctx.ellipse(960, 800, 760, 322, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
      motes(ctx, t, 10, 'm04-s44-motes', 260, 860);
      ctx.restore();
      plate(ctx, 140, 140, 760, 94, 'no normal nests, no borders', 'supercolonies: many nests, one colony', amber, smoothstep(227.3, 227.8, t));
      chip(ctx, 960, 1034, 'many nests \u00b7 one colony', cyan, smoothstep(229.05, 229.55, t), 25);
      chip(ctx, 960, 340, 'no border between nests', amber, smoothstep(230.4, 230.9, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S45 [13920,14160) 232.00-236.00 — queen chamber: many queens, eggs, nurses.
// ------------------------------------------------------------------------------------
function buildS45(env) {
  registerFonts();
  const tracker = env.tracker;
  const layer = env.createCanvas(3840, 2160); const g = layer.getContext('2d');
  const rng = makeRng('m04-s45');
  g.save(); g.scale(2, 2);
  const soil = g.createLinearGradient(0, 0, 0, H);
  soil.addColorStop(0, '#2A1A10'); soil.addColorStop(0.5, '#3A2415'); soil.addColorStop(1, '#1E120B');
  g.fillStyle = soil; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(require('../engine/draw').makeGrainTile(env.createCanvas, 512, 109), 'repeat');
  g.save(); g.globalAlpha = 0.45; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore(); tracker.add('bg', 'paper_grain');
  // soil strata: 18 wavy lines
  for (let i = 0; i < 18; i++) { const y = 40 + i * 60; g.strokeStyle = rgba(i % 2 ? '#5A3A22' : '#160D07', 0.5); g.lineWidth = i % 3 ? 3 : 6; g.beginPath(); for (let x = 0; x <= W; x += 60) { const yy = y + Math.sin(x * 0.004 + i) * 12; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke(); tracker.add('bg', 'soil_strata'); }
  // root fibres: 20
  for (let i = 0; i < 20; i++) { const x = 60 + i * 96 + rng.range(-20, 20), l = rng.range(70, 170); g.strokeStyle = rgba('#B08A54', 0.4); g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + rng.range(-30, 30), l * 0.5, x + rng.range(-40, 40), l); g.stroke(); tracker.add('bg', 'root_fibres'); }
  // pebbles: 16
  for (let i = 0; i < 16; i++) { const x = rng.range(70, W - 70), y = rng.range(80, H - 80); g.fillStyle = rgba('#8C7A62', 0.5); g.beginPath(); g.ellipse(x, y, rng.range(5, 13), rng.range(4, 8), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'soil_pebbles'); }
  // small unused holes: 10
  for (let i = 0; i < 10; i++) { const x = 120 + i * 176, y = 130 + (i % 3) * 300; g.fillStyle = 'rgba(10,6,4,0.6)'; g.beginPath(); g.ellipse(x, y, 22, 10, 0, 0, TAU); g.fill(); tracker.add('bg', 'old_holes'); }
  // chamber: large rounded hollow, rim stones 14
  g.fillStyle = '#150D08'; g.beginPath(); g.ellipse(960, 660, 700, 300, 0, 0, TAU); g.fill();
  g.fillStyle = '#4A2E1A'; g.beginPath(); g.ellipse(960, 640, 672, 278, 0, 0, TAU); g.fill();
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2; const x = 960 + Math.cos(a) * 678, y = 640 + Math.sin(a) * 282; g.fillStyle = i % 2 ? '#8A6A44' : '#6E5434'; g.strokeStyle = '#2A1B10'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 30, 16, a + Math.PI / 2, 0, TAU); g.fill(); g.stroke(); tracker.add('bg', 'chamber_rim_stones'); }
  // fine root hairs, small stones and old tunnel marks in the soil around the chamber
  for (let i = 0; i < 12; i++) { const x = 120 + i * 150, y = 900 + (i % 3) * 44; g.strokeStyle = rgba('#B08A54', 0.45); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + 16, x + 4, y + 34); g.stroke(); tracker.add('bg', 'root_hairs'); }
  for (let i = 0; i < 12; i++) { const x = 150 + i * 150 + rng.range(-22, 22), y = 980 + (i % 2) * 40; g.fillStyle = rgba('#8C7A62', 0.55); g.beginPath(); g.ellipse(x, y, rng.range(5, 9), rng.range(3, 6), rng.range(0, 3), 0, TAU); g.fill(); tracker.add('bg', 'small_stones'); }
  for (let i = 0; i < 8; i++) { const x = 110 + (i % 2) * 1660, y = 120 + Math.floor(i / 2) * 190; g.strokeStyle = 'rgba(120,86,52,0.5)'; g.lineWidth = 5; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 20, x + 90, y); g.stroke(); g.setLineDash([]); tracker.add('bg', 'old_tunnels'); }
  g.restore();
  tracker.add('fg', 'queens', 8); tracker.add('fg', 'nurses', 6); tracker.add('fg', 'eggs', 50); tracker.add('fg', 'larvae', 18);
  tracker.add('fg', 'jelly_drops', 8); tracker.add('fg', 'egg_piles', 6); tracker.add('fg', 'egg_shimmer', 6); tracker.add('fg', 'label_chips', 1);
  const queens = Array.from({ length: 8 }, (_, i) => ({ rig: new AntRig(4400 + i), x: 540 + (i % 4) * 280 + (i > 3 ? 60 : 0), y: 742 + Math.floor(i / 4) * 56, s: 2.05, ph: i * 0.8 }));
  const nurses = Array.from({ length: 6 }, (_, i) => ({ rig: new AntRig(4410 + i), x: 470 + i * 204, y: 862 + (i % 2) * 26, s: 1.0, ph: i * 0.6 + 0.3 }));
  const eggs = Array.from({ length: 50 }, () => ({ x: rng.range(360, 1560), y: rng.range(620, 910), r: rng.range(5, 8), a: rng.range(0, 3), ph: rng.range(0, 1) }));
  const larvae = Array.from({ length: 18 }, () => ({ x: rng.range(420, 1500), y: rng.range(760, 930), a: rng.range(0, 3), ph: rng.range(0, 1) }));
  const piles = [{ x: 620, y: 790 }, { x: 1280, y: 782 }, { x: 960, y: 792 }, { x: 760, y: 896 }, { x: 1180, y: 900 }, { x: 1420, y: 860 }];
  return {
    id: 'S45', layer, tracker,
    summary: 'Queen chamber cross-section: eight large queens stand over six egg piles while six nurses tend fifty eggs and larvae; a breathing warm glow; "hundreds of thousands of queens"',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 232) / 4, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(layer, 0, 0, W, H);
      // warm glow inside the chamber
      const gg = ctx.createRadialGradient(960, 720, 40, 960, 720, 640);
      gg.addColorStop(0, 'rgba(255,196,110,' + (0.20 + 0.06 * Math.sin(TAU * 0.7 * t)).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(255,196,110,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(960, 720, 640, 280, 0, 0, TAU); ctx.fill();
      // egg piles
      for (const p of piles) { ctx.fillStyle = 'rgba(240,226,190,0.9)'; ctx.strokeStyle = 'rgba(120,96,60,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, 62, 24, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      // eggs
      for (const e of eggs) { const w = 1 + 0.06 * Math.sin(TAU * 1.3 * t + e.ph * 7); ctx.save(); ctx.translate(e.x + 4 * Math.sin(TAU * 0.5 * t + e.ph * 5), e.y + 3 * Math.cos(TAU * 0.6 * t + e.ph * 4)); ctx.rotate(e.a); ctx.fillStyle = '#F2E4C2'; ctx.beginPath(); ctx.ellipse(0, 0, e.r * 1.3 * w, e.r * 0.85 * w, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(120,96,60,0.55)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
      // larvae
      for (const l of larvae) { ctx.save(); ctx.translate(l.x + 5 * Math.sin(TAU * 0.6 * t + l.ph * 6), l.y + 4 * Math.sin(TAU * 0.8 * t + l.ph * 5)); ctx.rotate(l.a + 0.2 * Math.sin(TAU * 0.9 * t + l.ph * 4)); ctx.fillStyle = '#EBD9B4'; ctx.beginPath(); ctx.ellipse(0, 0, 17, 7, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(120,96,60,0.6)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); }
      // jelly drops + shimmer marks
      for (let i = 0; i < 8; i++) { const jx = 470 + i * 140, jy = 700 + (i % 2) * 12; const r = 6 + 2 * Math.sin(TAU * 0.9 * t + i); ctx.fillStyle = 'rgba(255,220,130,0.9)'; ctx.beginPath(); ctx.arc(jx, jy, r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,250,230,0.85)'; ctx.beginPath(); ctx.arc(jx - 2, jy - 2, r * 0.34, 0, TAU); ctx.fill(); }
      for (let i = 0; i < 6; i++) { const sx = 520 + i * 168, sy = 640 + 10 * Math.sin(TAU * 0.7 * t + i); const a = 0.5 + 0.5 * Math.sin(TAU * 1.5 * t + i * 2); ctx.strokeStyle = rgba('#FFE8B4', 0.7 * a); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(sx - 8, sy); ctx.lineTo(sx + 8, sy); ctx.moveTo(sx, sy - 8); ctx.lineTo(sx, sy + 8); ctx.stroke(); }
      // nurses
      for (const n of nurses) {
        n.rig.draw(ctx, { x: n.x + 60 * Math.sin(TAU * 0.14 * t + n.ph), groundY: n.y, scale: n.s, dir: Math.cos(TAU * 0.14 * t + n.ph) >= 0 ? 1 : -1, t, dist: 10 + n.ph * 8, quality: 0, bodyHeight: 33 * n.s, shadow: true, walk: true, pose: walkPose() });
      }
      // queens: large, glowing, tending the piles
      for (const q of queens) {
        const pod = 0.5 + 0.5 * Math.sin(TAU * 0.5 * t + q.ph);
        q.rig.draw(ctx, { x: q.x + 8 * Math.sin(TAU * 0.3 * t + q.ph), groundY: q.y, scale: q.s, dir: (q.ph % 2) < 1 ? 1 : -1, t, dist: 12 + q.ph * 5, quality: 0, bodyHeight: 33 * q.s, shadow: true, walk: false, pose: { crouch: 2 + pod * 0.8, lean: 0.2 + 0.04 * pod, mandible: 0.12 + 0.06 * Math.sin(TAU * 1.2 * t + q.ph), headTilt: 0.04 * Math.sin(TAU * 0.9 * t + q.ph), antNear: { base: 1.0 + 0.2 * Math.sin(TAU * 1.0 * t + q.ph), fun: 0.14 + 0.16 * Math.sin(TAU * 1.4 * t + q.ph), curl: -0.24 }, antFar: { base: 0.86 + 0.16 * Math.sin(TAU * 1.0 * t + q.ph + 0.5), fun: 0.18 + 0.14 * Math.sin(TAU * 1.3 * t + q.ph + 1), curl: -0.3 } } });
      }
      motes(ctx, t, 12, 'm04-s45-motes', 380, 920);
      ctx.restore();
      plate(ctx, 140, 140, 760, 94, 'hundreds of thousands of queens', 'all living in complete harmony', amber, smoothstep(232.3, 232.8, t));
      chip(ctx, 1530, 330, 'billions of workers', cyan, smoothstep(234.3, 234.8, t), 24);
    },
  };
}

// ------------------------------------------------------------------------------------
// S46 [14160,14400) 236.00-240.00 — one swarm sweeping across the ground.
// ------------------------------------------------------------------------------------
function buildS46(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art3.buildGarden({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker }, { seed: 'm04-g5', groundY: 800, grainSeed: 111 });
  tracker.add('fg', 'swarm_workers', 46); tracker.add('fg', 'dust_puffs', 14); tracker.add('fg', 'label_chips', 1);
  const rng = makeRng('m04-s46');
  const rows = [{ y: 806, s: 1.16, sp: 150 }, { y: 822, s: 1.28, sp: 165 }, { y: 842, s: 1.42, sp: 182 }];
  const swarm = [];
  for (let i = 0; i < 46; i++) { const row = rows[i % 3]; const ph = rng.range(0, 1); swarm.push({ rig: new AntRig(4500 + i), y: row.y + rng.range(-4, 4), s: row.s * rng.range(0.95, 1.05), sp: row.sp * rng.range(0.95, 1.06), off: ph * 2500, ph }); }
  const dust = Array.from({ length: 14 }, (_, i) => ({ y: 798 + (i % 4) * 18, ph: rng.range(0, 1), r: rng.range(6, 13) }));
  return {
    id: 'S46', layer: world.layer, tracker,
    summary: 'Wide garden ground: forty-six workers march right in one dense column, dust rolling behind them; slow pull-back; "a single swarm / workers acting as one"',
    draw(ctx, t) {
      const z = 1.12 - 0.10 * clamp((t - 236) / 4, 0, 1);
      ctx.save(); ctx.translate(960, 620); ctx.scale(z, z); ctx.translate(-960, -620);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // dust rolling behind the column
      for (const d of dust) { const dx = ((t * 210 + d.ph * 2400) % 2400) - 240; ctx.fillStyle = rgba('#E8D2A6', 0.26 + 0.1 * Math.sin(TAU * 1.1 * t + d.ph * 7)); ctx.beginPath(); ctx.arc(dx, d.y, d.r, 0, TAU); ctx.fill(); }
      // marching column
      for (const w of swarm) {
        const x = ((w.off + t * w.sp) % 2500) - 260;
        w.rig.draw(ctx, { x, groundY: w.y, scale: w.s, dir: 1, t, dist: (t - 236) * w.sp / w.s + w.ph * 30, quality: 0, bodyHeight: 33 * w.s, shadow: true, walk: true, pose: walkPose() });
      }
      motes(ctx, t, 10, 'm04-s46-motes', 300, 860);
      ctx.restore();
      plate(ctx, 140, 140, 680, 94, 'a single swarm', 'workers acting as one', amber, smoothstep(236.4, 236.9, t));
      chip(ctx, 1580, 1010, 'sweeping across continents', cyan, smoothstep(238.0, 238.5, t), 24);
    },
  };
}

module.exports = { buildS35, buildS36, buildS37, buildS38, buildS39, buildS40, buildS41, buildS42, buildS43, buildS44, buildS45, buildS46 };
