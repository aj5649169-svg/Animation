'use strict';
// M03 scenes [7200, 10800) = 120.00-180.00 s: normal ants, species reveal, origin, flooding,
// adaptation, cooperation, living raft. Design space 1920x1080.
const { PAL, rgba } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeOutCubic, easeInCubic, TAU, makeRng } = require('../engine/util');
const { drawText, roundRect, registerFonts } = require('../engine/draw');
const { DetailTracker } = require('../engine/detail');
const { AntRig, drawFallenWorkerSmall } = require('../rig/ant');
const { createCanvas } = require('@napi-rs/canvas');
const art = require('../art/m03art');

const W = 1920, H = 1080;

function plate(ctx, x, y, w, h, title, sub, accent, alpha) {
  if (alpha <= 0.004) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = 'rgba(10,32,38,0.86)'; ctx.strokeStyle = rgba(accent, 0.75); ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = accent; roundRect(ctx, x, y + 10, 5, h - 20, 2); ctx.fill();
  drawText(ctx, title, x + 22, y + (sub ? h * 0.40 : h * 0.58), { font: '600 28px "Inter"', fill: PAL.parchment, baseline: 'middle' });
  if (sub) drawText(ctx, sub, x + 22, y + h * 0.74, { font: 'italic 500 21px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.82), baseline: 'middle' });
  ctx.restore();
}
function chip(ctx, cx, cy, text, accent, alpha, size) {
  if (alpha <= 0.004) return;
  size = size || 23;
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.font = `600 ${size}px "Inter"`;
  const w = ctx.measureText(text).width + 36, h = size + 24;
  ctx.fillStyle = 'rgba(10,32,38,0.88)'; ctx.strokeStyle = rgba(accent, 0.82); ctx.lineWidth = 1.8;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 7); ctx.fill(); ctx.stroke();
  drawText(ctx, text, cx, cy + 1, { font: `600 ${size}px "Inter"`, fill: PAL.parchment, align: 'center', baseline: 'middle' });
  ctx.restore();
}
function drawFallen(ctx, x, y, s, rot, alpha, marks) {
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(x, y - 7 * s); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(10,8,6,0.25)'; ctx.beginPath(); ctx.ellipse(-2, 13, 22, 5, 0, 0, TAU); ctx.fill();
  drawFallenWorkerSmall(ctx, { rot, marks: marks || 0 }, 1);
  ctx.restore();
}
function motes(ctx, t, n, seed, yMin, yMax) {
  const rng = makeRng(seed);
  for (let i = 0; i < n; i++) {
    const bx = rng.range(110, W - 110), by = rng.range(yMin, yMax), ph = rng.range(0, 1), sp = rng.range(8, 22), r = rng.range(1.8, 4.4);
    const p = ((t * 0.2 * sp / 20 + ph) % 1 + 1) % 1;
    ctx.fillStyle = rgba('#FFE6B0', Math.sin(Math.PI * p) * 0.55);
    ctx.beginPath(); ctx.arc(bx + Math.sin((p + ph) * TAU) * 28, lerp(by, by - 140, p), r, 0, TAU); ctx.fill();
  }
}
// rain streaks: diagonal, wrapping, fade near the ends so nothing pops
function rain(ctx, t, n, seed, amount, yMax) {
  const rng = makeRng(seed);
  for (let i = 0; i < n; i++) {
    const x0 = rng.range(-60, W + 160), ph = rng.range(0, 1), sp = rng.range(1500, 2100), len = rng.range(26, 54);
    const yTop = 0, span = (yMax || H) + 80;
    const y = ((t * sp + ph * span) % span) - 40;
    const x = x0 - (y / span) * 120;
    const a = amount * Math.sin(Math.PI * clamp(y / span, 0, 1));
    ctx.strokeStyle = rgba('#CFE8E2', 0.34 * a); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * 0.22, y + len); ctx.stroke();
  }
}
// water body overlay below level yW with a wavy surface
function waterBody(ctx, t, yW, bankX, opt) {
  opt = opt || {};
  const x0 = opt.x0 !== undefined ? opt.x0 : 0, x1 = opt.x1 !== undefined ? opt.x1 : W;
  const g = ctx.createLinearGradient(0, yW - 8, 0, H);
  g.addColorStop(0, `rgba(86,140,150,${0.50 * opt.alpha})`);
  g.addColorStop(0.25, `rgba(38,86,98,${0.66 * opt.alpha})`);
  g.addColorStop(1, `rgba(12,40,50,${0.82 * opt.alpha})`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x0, yW);
  for (let x = x0; x <= x1; x += 24) ctx.lineTo(x, yW + Math.sin(x * 0.012 + t * 2.2) * 5 + Math.sin(x * 0.031 - t * 3.1) * 2.4);
  ctx.lineTo(x1, H); ctx.lineTo(x0, H); ctx.closePath(); ctx.fill();
  // surface line + glints
  ctx.strokeStyle = rgba('#D8F0EA', 0.65 * opt.alpha); ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 24) { const y = yW + Math.sin(x * 0.012 + t * 2.2) * 5 + Math.sin(x * 0.031 - t * 3.1) * 2.4; if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke();
  const rng = makeRng('m03-glints-' + (opt.seed || 'w'));
  for (let i = 0; i < 14; i++) {
    const gx = x0 + ((rng.range(0, x1 - x0) + t * 26 * (i % 2 ? 1 : -1)) % (x1 - x0) + (x1 - x0)) % (x1 - x0) + x0;
    const gy = yW + 12 + (i % 7) * 26;
    const a = 0.20 + 0.16 * Math.sin(TAU * (0.5 + (i % 4) * 0.14) * t + i);
    ctx.strokeStyle = rgba('#E6F6F0', a * opt.alpha); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 26 + (i % 3) * 10, gy + 2); ctx.stroke();
  }
}
function bubbles(ctx, t, list, yW, alpha) {
  for (const b of list) {
    const p = ((t * b.sp + b.ph) % 1 + 1) % 1;
    const y = lerp(b.y0, Math.min(yW - 4, b.y0 - 260), p);
    if (y > yW) continue;
    ctx.strokeStyle = rgba('#CFE8E2', 0.6 * alpha * Math.sin(Math.PI * p)); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x + Math.sin(y * 0.05 + b.ph * 9) * 5, y, b.r, 0, TAU); ctx.stroke();
  }
}

// flood sheet over the land cross-section: water fills from the top downwards to yF
function landFlood(ctx, t, yTop, yF, x1, alpha) {
  alpha = alpha === undefined ? 0.8 : alpha;
  if (yF <= yTop + 2) return;
  const g = ctx.createLinearGradient(0, yTop, 0, yF);
  g.addColorStop(0, `rgba(92,150,158,${0.50 * alpha})`);
  g.addColorStop(0.45, `rgba(46,98,112,${0.62 * alpha})`);
  g.addColorStop(1, `rgba(20,58,72,${0.74 * alpha})`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-2, yTop);
  for (let x = -2; x <= x1; x += 24) ctx.lineTo(x, yTop + Math.sin(x * 0.014 + t * 2.2) * 3.5);
  ctx.lineTo(x1, yF - 6);
  for (let x = x1; x >= -2; x -= 24) ctx.lineTo(x, yF + Math.sin(x * 0.013 - t * 2.6) * 7 + Math.sin(x * 0.031 + t * 1.7) * 3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba('#D8F0EA', 0.7 * alpha); ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = -2; x <= x1; x += 24) { const y = yF + Math.sin(x * 0.013 - t * 2.6) * 7 + Math.sin(x * 0.031 + t * 1.7) * 3; if (x < 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke();
  const rng = makeRng('m03-landflood');
  for (let i = 0; i < 10; i++) {
    const gx = x1 * (0.08 + 0.84 * rng()), spanY = Math.max(20, yF - yTop - 30), gy = yTop + 18 + ((rng() * spanY) + t * 14 * (i % 2 ? 1 : -1) + spanY * 4) % spanY;
    ctx.strokeStyle = rgba('#E6F6F0', (0.16 + 0.12 * Math.sin(TAU * (0.5 + (i % 4) * 0.13) * t + i)) * alpha); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 22 + (i % 3) * 9, gy + 2); ctx.stroke();
  }
}

// =====================================================================================
// S23 [7200,7380) 120.00-123.00 — a calm, ordinary ant on garden soil.
// =====================================================================================
function buildS23(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildGarden({ createCanvas, tracker }, { seed: 'm03-g1', groundY: 790, grainSeed: 61 });
  const rig = new AntRig(3201);
  tracker.add('fg', 'drifting_motes', 12); tracker.add('fg', 'walking_worker', 1);
  return {
    id: 'S23', layer: world.layer, tracker,
    summary: 'Calm garden soil: one ordinary worker walks alone in warm light; drifting pollen; "ordinary ants" plate',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 120) / 3, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      const x = 360 + 84 * (t - 120);
      rig.draw(ctx, { x, groundY: 806, scale: 1.92, dir: 1, t, dist: (x - 360) / 1.92 + 6, quality: 0, bodyHeight: 33 * 1.92, shadow: true, walk: true,
        pose: { crouch: 1.5, lean: 0.28, mandible: 0.08, headTilt: 0.03 * Math.sin(TAU * 1.6 * t), antNear: { base: 1.08 + 0.06 * Math.sin(TAU * 1.9 * t), fun: 0.2, curl: -0.3 }, antFar: { base: 0.94, fun: 0.24, curl: -0.34 } } });
      motes(ctx, t, 12, 'm03-s23-motes', 600, 880);
      ctx.restore();
      // warm sun shafts
      const sun = ctx.createLinearGradient(0, 0, 900, 1000);
      sun.addColorStop(0, 'rgba(255,224,160,0.16)'); sun.addColorStop(1, 'rgba(255,224,160,0)');
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
      plate(ctx, 140, 140, 560, 94, 'ordinary ants', 'a quiet walk across the soil', PAL.overlayCyan, smoothstep(120.3, 120.8, t) * (1 - smoothstep(122.75, 122.98, t)));
      chip(ctx, 1560, 300, 'no armies here', PAL.overlayCyan, smoothstep(121.2, 121.6, t) * (1 - smoothstep(122.75, 122.98, t)), 24);
    },
  };
}

// =====================================================================================
// S24 [7380,7680) 123.00-128.00 — two ordinary colonies fight over a dead caterpillar.
// =====================================================================================
function buildS24(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildGarden({ createCanvas, tracker }, { seed: 'm03-g2', groundY: 796, grainSeed: 67 });
  const rng = makeRng('m03-cat');
  const cat = { baseX: 960, y: 812, segs: [], len: 210 };
  for (let i = 0; i < 10; i++) cat.segs.push({ dx: -cat.len / 2 + i * (cat.len / 9), r: 21 - Math.abs(i - 4.5) * 1.6, ph: rng.range(0, 1) });
  const rigL = new AntRig(3211), rigR = new AntRig(3212);
  tracker.add('fg', 'caterpillar_segments', 12);
  tracker.add('fg', 'walking_workers', 2);
  tracker.add('fg', 'drifting_motes', 10);
  function cater(ctx, t) {
    const drag = easeInOut(clamp((t - 126.55) / 1.3, 0, 1));
    const cx = cat.baseX - 205 * drag, cy = cat.y + Math.sin(TAU * 1.2 * t) * 2;
    ctx.save();
    ctx.fillStyle = 'rgba(12,8,5,0.3)'; ctx.beginPath(); ctx.ellipse(cx + 4, cy + 26, 122, 12, 0, 0, TAU); ctx.fill();
    // legs + fuzz first
    for (let i = 0; i < 11; i++) {
      const px = cx - 104 + i * 20.8, wig = Math.sin(TAU * (1.6 + (i % 3) * 0.3) * t + i) * 4;
      ctx.strokeStyle = '#3A2A1C'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, cy + 14); ctx.lineTo(px + wig, cy + 28); ctx.stroke();
      ctx.strokeStyle = rgba('#E3C68A', 0.6); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px - 6, cy - 16); ctx.lineTo(px - 8 + wig * 0.4, cy - 26); ctx.moveTo(px + 4, cy - 17); ctx.lineTo(px + 6 - wig * 0.4, cy - 27); ctx.stroke();
    }
    for (let i = cat.segs.length - 1; i >= 0; i--) {
      const s = cat.segs[i], px = cx + s.dx, py = cy + Math.sin(i * 0.7 + t * 2.0) * 3 - Math.abs(i - 4.5) * 1.5;
      const g = ctx.createLinearGradient(0, py - 20, 0, py + 20);
      g.addColorStop(0, '#8FA766'); g.addColorStop(1, '#4E6540');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, s.r * 1.08, s.r * 0.86, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(22,32,18,0.75)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = rgba('#2F4028', 0.6); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(px - s.r * 0.3, py - s.r * 0.2, s.r * 0.5, -1.2, 0.6); ctx.stroke();
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(20,28,16,0.5)'; ctx.beginPath(); ctx.arc(px + 4, py - 2, 2.2, 0, TAU); ctx.fill(); }
    }
    // head at right end
    const hx = cx + cat.len / 2 + 8, hy = cy - 2 + Math.sin(t * 2.2) * 2;
    ctx.fillStyle = '#5E7A4C'; ctx.beginPath(); ctx.ellipse(hx, hy, 20, 17, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(22,32,18,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#2F4028'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx - 4, hy - 14); ctx.lineTo(hx - 10, hy - 28); ctx.moveTo(hx + 6, hy - 14); ctx.lineTo(hx + 12, hy - 26); ctx.stroke();
    ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(hx + 10, hy - 4, 3, 0, TAU); ctx.fill();
    ctx.restore();
    return { cx, cy };
  }
  return {
    id: 'S24', layer: world.layer, tracker,
    summary: 'Garden: two ordinary workers walk in from opposite sides, tussle over a dead caterpillar at centre, then one drags it away and the other follows',
    draw(ctx, t) {
      const z = 1 + 0.035 * clamp((t - 123) / 5, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      const catP = cater(ctx, t);
      // left worker: walks right to the caterpillar, tussles, then drags it left (turns at 126.55)
      const drag = clamp((t - 126.55) / 1.25, 0, 1);
      const tA = 125.35;
      let lx, ldir = 1, lmoving = true;
      if (t < tA) { lx = 690 + 78 * (t - 123.0); }
      else if (t < 126.55) { lx = 690 + 78 * (tA - 123.0) - 8 + (0.5 - 0.5 * Math.cos(TAU * 1.5 * (t - tA))) * -10; lmoving = t < tA + 0.2; }
      else { ldir = -1; lx = catP.cx - 150 - 0 + 0; lx = catP.cx - 148; }
      // caterpillar head is at catP.cx + 113; the left ant grips the body's left flank and walks left with it
      const wave = Math.sin(TAU * 1.5 * t);
      const tussle = t >= tA && t < 126.55 ? 1 : 0;
      const poseL = lmoving && !tussle
        ? { crouch: 2, lean: 0.32, mandible: 0.14, antNear: { base: 1.04, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } }
        : (ldir > 0
          ? { crouch: 3.5, lean: 0.42 + 0.12 * wave, brace: 0.8, mandible: 0.55 + 0.25 * (0.5 + 0.5 * Math.sin(TAU * 3 * t)), headTilt: 0.05 * wave, antNear: { base: 0.78 + 0.05 * wave, fun: 0.05 + 0.08 * Math.sin(TAU * 3.2 * t), curl: -0.24 }, antFar: { base: 0.66, fun: 0.14, curl: -0.28 } }
          : { crouch: 4.5, lean: -0.18, brace: 0.5, mandible: 0.62, headTilt: -0.04, antNear: { base: 0.86, fun: 0.08, curl: -0.26 }, antFar: { base: 0.72, fun: 0.14, curl: -0.3 } });
      rigL.draw(ctx, { x: lx, groundY: 824, scale: 2.0, dir: ldir, t, dist: (t < 126.55 ? Math.abs(lx - 690) : (t - 126.55) * 168) / 2.0 + 8, quality: 0, bodyHeight: 33 * 2.0, shadow: true, pose: poseL, walk: lmoving && !tussle });
      // right worker: walks left in, tussles, then follows slowly as the caterpillar is dragged away
      let rx, rdir = -1, rmoving = true;
      const rArr = 125.30;
      if (t < rArr) rx = 1230 - 78 * (t - 123.0);
      else if (t < 126.9) { rx = 1230 - 78 * (rArr - 123.0) + 8 + (0.5 - 0.5 * Math.cos(TAU * 1.5 * (t - tA))) * 10; rmoving = t < rArr + 0.2; }
      else { rx = Math.max(catP.cx + 150, 1068 - 46 * (t - 126.9)); }
      const rTus = t >= rArr && t < 126.9;
      const poseR = rmoving && !rTus
        ? { crouch: 2, lean: 0.32, mandible: 0.14, antNear: { base: 1.04, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } }
        : { crouch: 3.5, lean: 0.34 + 0.1 * -wave, brace: 0.7, mandible: 0.44 + 0.22 * (0.5 + 0.5 * Math.sin(TAU * 3 * t + 1)), headTilt: -0.04 * wave, antNear: { base: 0.8 + 0.05 * wave, fun: 0.04 + 0.07 * Math.sin(TAU * 3 * t), curl: -0.24 }, antFar: { base: 0.68, fun: 0.13, curl: -0.28 } };
      rigR.draw(ctx, { x: rx, groundY: 838, scale: 1.9, dir: rdir, t, dist: (t < 126.9 ? Math.abs(rx - 1230) : (t - 126.9) * 46) / 1.9 + 8, quality: 0, bodyHeight: 33 * 1.9, shadow: true, pose: poseR, walk: rmoving && !rTus });
      motes(ctx, t, 10, 'm03-s24-motes', 600, 880);
      ctx.restore();
      plate(ctx, 140, 140, 600, 94, 'a normal ant colony', 'meets another normal colony', PAL.overlayCyan, smoothstep(123.3, 123.8, t) * (1 - smoothstep(127.75, 127.98, t)));
      chip(ctx, 1000, 190, 'a dead caterpillar', PAL.overlayAmber, smoothstep(125.4, 125.8, t) * (1 - smoothstep(127.75, 127.98, t)), 24);
    },
  };
}

// =====================================================================================
// S25 [7680,8040) 128.00-134.00 — a local quarrel, not a 30-mile militarised border.
// =====================================================================================
function buildS25(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildGarden({ createCanvas, tracker }, { seed: 'm03-g3', groundY: 800, grainSeed: 71 });
  const rng = makeRng('m03-s25');
  const scuff = [];
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    scuff.push({ rig: new AntRig(3220 + i), side, dir: side, x: 960 + side * (52 + (i % 4) * 26), y: 806 + (i % 3) * 22, s: 1.34 - (i % 3) * 0.06, ph: i * 1.2 });
  }
  const moundAnts = [];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    moundAnts.push({ rig: new AntRig(3230 + i), side, dir: side === 1 ? -1 : 1, y: 808 + (i % 2) * 14, s: 1.3, x0: side === 1 ? 1560 + (i % 3) * 30 : 360 - (i % 3) * 30, ph: i * 0.8 });
  }
  tracker.add('fg', 'nest_mounds', 2); tracker.add('fg', 'scuffling_workers', scuff.length); tracker.add('fg', 'mound_workers', moundAnts.length);
  tracker.add('fg', 'tape_ticks', 20); tracker.add('fg', 'drifting_motes', 10);
  function mound(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(10,7,5,0.3)'; ctx.beginPath(); ctx.ellipse(4, 6, 96, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6B4A2E'; ctx.beginPath(); ctx.moveTo(-96, 6); ctx.quadraticCurveTo(-60, -54, 0, -58); ctx.quadraticCurveTo(62, -54, 96, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(PAL.ink, 0.7); ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(28,18,12,0.9)'; ctx.beginPath(); ctx.ellipse(0, -30, 22, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(150,116,78,0.55)'; ctx.beginPath(); ctx.ellipse(-24, -18, 34, 10, -0.4, 0, TAU); ctx.fill();
    ctx.restore();
  }
  return {
    id: 'S25', layer: world.layer, tracker,
    summary: 'Garden: two nest mounds at far left and right; a small scuffle between neighbours in the middle; a measuring tape draws across and is struck through: not a 30-mile border',
    draw(ctx, t) {
      const z = 1 + 0.03 * clamp((t - 128) / 6, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      mound(ctx, 290, 806, 1); mound(ctx, 1630, 806, 1);
      for (const a of moundAnts) {
        const wig = Math.sin(TAU * 1.2 * t + a.ph);
        const x = a.x0 - a.dir * (30 + 14 * Math.sin(TAU * 0.5 * (t - 128) + a.ph));
        a.rig.draw(ctx, { x, groundY: a.y, scale: a.s, dir: a.dir, t, dist: 12 + a.ph * 5, quality: 0, bodyHeight: 33 * a.s, shadow: true, walk: true,
          pose: { crouch: 2, lean: 0.3, mandible: 0.15, antNear: { base: 1.0 + 0.05 * wig, fun: 0.18, curl: -0.3 }, antFar: { base: 0.88, fun: 0.24, curl: -0.34 } } });
      }
      // scuffle cluster
      const aSc = smoothstep(128.4, 129.0, t) * (1 - smoothstep(130.9, 131.5, t));
      for (const a of scuff) {
        const wave = Math.sin(TAU * 1.6 * t + a.ph);
        a.rig.draw(ctx, { x: a.x + a.dir * (6 * wave + 4 * aSc), groundY: a.y, scale: a.s, dir: a.dir, t, dist: 20 + a.ph * 4, quality: 0, bodyHeight: 33 * a.s, shadow: true, walk: false,
          pose: { crouch: 3 + 1.5 * aSc, lean: 0.3 + 0.16 * wave * aSc, brace: 0.6 * aSc + 0.2, mandible: 0.2 + 0.4 * aSc * (0.5 + 0.5 * Math.sin(TAU * 3 * t + a.ph)), headTilt: 0.05 * wave,
            antNear: { base: 0.86 + 0.05 * wave, fun: 0.06 + 0.08 * Math.sin(TAU * 3.2 * t + a.ph), curl: -0.26 }, antFar: { base: 0.72, fun: 0.14, curl: -0.3 } } });
      }
      // local dispute ring around the scuffle
      const ringA = smoothstep(129.0, 129.5, t) * (1 - smoothstep(131.2, 131.6, t));
      if (ringA > 0.01) {
        ctx.save(); ctx.globalAlpha = ringA; ctx.strokeStyle = rgba(PAL.overlayCyan, 0.85); ctx.lineWidth = 4; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -t * 26;
        ctx.beginPath(); ctx.ellipse(960, 824, 200, 74, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      }
      // measuring tape drawing across the top, then struck through
      const tapeP = clamp((t - 129.9) / 1.1, 0, 1);
      if (tapeP > 0) {
        ctx.save(); ctx.globalAlpha = 1 - smoothstep(132.9, 133.75, t);
        const tapeDrop = 520 * Math.pow(clamp((t - 131.6) / 1.3, 0, 1), 2);
        const x0 = 290, x1 = 1630, ty = 470 + tapeDrop, xe = lerp(x0, x1, tapeP);
        ctx.strokeStyle = rgba(PAL.ink, 0.55); ctx.lineWidth = 14; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, ty + 5); ctx.lineTo(xe, ty + 5); ctx.stroke();
        ctx.strokeStyle = '#F2DCA8'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x0, ty); ctx.lineTo(xe, ty); ctx.stroke();
        for (let i = 0; i < 20; i++) {
          const tx = x0 + (i / 19) * (x1 - x0);
          if (tx > xe) break;
          ctx.strokeStyle = rgba(PAL.ink, 0.8); ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(tx, ty - (i % 5 === 0 ? 14 : 8)); ctx.lineTo(tx, ty + (i % 5 === 0 ? 14 : 8)); ctx.stroke();
        }
        const strike = easeOutCubic(clamp((t - 131.05) / 0.45, 0, 1));
        if (strike > 0) {
          ctx.strokeStyle = rgba(PAL.overlayAmber, 0.95); ctx.lineWidth = 12; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(lerp(x0 - 20, 560, 0), ty); const sxEnd = lerp(520, 1420, strike);
          ctx.moveTo(500, ty + 46); ctx.lineTo(sxEnd, ty - 46); ctx.stroke();
        }
        ctx.restore();
      }
      // dust puffs kicked up by the strike (keeps the tail moving to the cut)
      { const rngDu = makeRng('m03-s25-dust');
        for (let i = 0; i < 18; i++) {
          const x0p = rngDu.range(540, 1400), vx = rngDu.range(-150, 150), vy = rngDu.range(-210, -60), rr = rngDu.range(5, 11), life = rngDu.range(2.2, 2.8);
          const age = t - 131.45; if (age < 0 || age > life) continue;
          const px = x0p + vx * age, py = 470 + vy * age + 130 * age * age;
          const al = 0.8 * Math.min(1, age / 0.08) * Math.min(1, (life - age) / 0.5);
          ctx.fillStyle = rgba('#E8D2A6', al); ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fill();
        }
      }
      motes(ctx, t, 10, 'm03-s25-motes', 600, 900);
      ctx.restore();
      plate(ctx, 140, 140, 600, 94, 'a local quarrel', 'normal colonies, a few metres apart', PAL.overlayCyan, smoothstep(128.3, 128.8, t));
      chip(ctx, 960, 336, 'not a 30-mile militarized border', PAL.overlayAmber, smoothstep(131.1, 131.5, t), 27);
    },
  };
}

// =====================================================================================
// S26 [8040,8220) 134.00-137.00 — species card: the Argentine ant.
// =====================================================================================
function buildS26(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildTitleBackdrop({ createCanvas, tracker }, 'm03-s26');
  const rig = new AntRig(3241);
  tracker.add('fg', 'drifting_motes', 12);
  return {
    id: 'S26', layer: world.layer, tracker,
    summary: 'Petrol title backdrop with spotlight: large stylised ant specimen; THE COMBATANTS IN THIS ENDLESS WAR / Argentine ant / Linepithema humile',
    draw(ctx, t) {
      const z = 1 + 0.045 * clamp((t - 134) / 3, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // spotlight
      const sp = ctx.createRadialGradient(960, 640, 40, 960, 640, 620);
      sp.addColorStop(0, 'rgba(255,224,160,0.22)'); sp.addColorStop(0.6, 'rgba(255,224,160,0.06)'); sp.addColorStop(1, 'rgba(255,224,160,0)');
      ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = rgba(PAL.goldPale, 0.4); ctx.lineWidth = 2.5; ctx.setLineDash([10, 12]); ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.ellipse(960, 664, 520 + 8 * Math.sin(TAU * 0.7 * t), 250, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      // specimen
      const antIn = smoothstep(134.1, 134.8, t);
      const ay = 690 + 10 * easeOutCubic(clamp((t - 134) / 1.1, 0, 1)) - 6 * Math.sin(TAU * 0.9 * (t - 134));
      rig.draw(ctx, { x: 960, groundY: ay, scale: 4.3 * (0.94 + 0.06 * antIn), dir: 1, t, dist: 14, quality: 0, bodyHeight: 33 * 4.3, shadow: true, walk: false,
        pose: { crouch: 1, lean: 0.1, mandible: 0.1 + 0.06 * Math.sin(TAU * 1.1 * t), headTilt: 0.03 * Math.sin(TAU * 0.8 * t),
          antNear: { base: 1.1 + 0.16 * Math.sin(TAU * 0.95 * t), fun: 0.12 + 0.2 * Math.sin(TAU * 1.4 * t + 0.6), curl: -0.25 + 0.1 * Math.sin(TAU * 0.7 * t) },
          antFar: { base: 0.96 + 0.14 * Math.sin(TAU * 0.95 * t + 0.5), fun: 0.18 + 0.2 * Math.sin(TAU * 1.3 * t + 1.2), curl: -0.3 + 0.1 * Math.sin(TAU * 0.75 * t + 0.4) } } });
      motes(ctx, t, 12, 'm03-s26-motes', 240, 900);
      ctx.restore();
      // titles (screen space)
      const a1 = smoothstep(134.1, 134.5, t), a2 = smoothstep(135.1, 135.55, t), a3 = smoothstep(135.55, 135.95, t);
      drawText(ctx, 'THE COMBATANTS IN THIS ENDLESS WAR', 960, 150, { font: '600 26px "Inter"', fill: rgba(PAL.parchment, 0.78 * a1), align: 'center', tracking: 5 });
      drawText(ctx, 'the Argentine ant', 960, 262, { font: '600 108px "EB Garamond"', fill: rgba(PAL.goldPale, a2), align: 'center' });
      drawText(ctx, 'Linepithema humile', 960, 320, { font: 'italic 500 36px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.85 * a3), align: 'center' });
      chip(ctx, 960, 976, 'the species behind the 30-mile fronts', PAL.overlayCyan, smoothstep(135.9, 136.3, t), 24);
    },
  };
}

// =====================================================================================
// S27 [8220,8520) 137.00-142.00 — origin: Paraná River drainage basin, South America.
// =====================================================================================
function buildS27(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildSouthAmerica({ createCanvas, tracker });
  tracker.add('fg', 'drifting_motes', 10);
  function pathLen(pts) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; } return { L, seg }; }
  function partial(pts, prog) {
    const { L, seg } = pathLen(pts); let rem = prog * L; const out = [pts[0]];
    for (let i = 0; i < seg.length; i++) {
      if (rem <= seg[i]) { const u = rem / seg[i]; out.push([lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]); return out; }
      out.push(pts[i + 1]); rem -= seg[i];
    }
    return out;
  }
  return {
    id: 'S27', layer: world.layer, tracker,
    summary: 'Illustrative South America map: Paraná River draws on with a flowing glow through the hatched drainage basin; labels for origin and flood-prone lowlands',
    draw(ctx, t) {
      const cu = clamp((t - 137) / 5, 0, 1);
      const z = 1 + 0.06 * cu;
      let cx = 960 + 170 * cu, cy = 540 + 26 * cu;
      const hw = 960 / z, hh = 540 / z; cx = clamp(cx, hw, W - hw); cy = clamp(cy, hh, H - hh);
      ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-cx, -cy);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // drifting cloud shadows keep the whole shot alive, including head and tail
      for (let i = 0; i < 2; i++) {
        const sx = ((t - 137) * 150 + i * 1500) % 3000 - 400, sy = 360 + i * 330;
        const cg = ctx.createRadialGradient(sx, sy, 30, sx, sy, 360);
        cg.addColorStop(0, 'rgba(8,22,18,0.22)'); cg.addColorStop(0.6, 'rgba(8,22,18,0.11)'); cg.addColorStop(1, 'rgba(8,22,18,0)');
        ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.6); ctx.translate(-sx, -sy); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, 360, 0, TAU); ctx.fill(); ctx.restore();
      }
      // basin target pulse from the first frame
      const pp = (((t - 137) * 1.5) % 1 + 1) % 1;
      ctx.save(); ctx.globalAlpha = (1 - pp) * 0.85; ctx.strokeStyle = PAL.overlayCyan; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1400, 640, 18 + 84 * pp, 0, TAU); ctx.stroke(); ctx.restore();
      const prog = clamp((t - 137.02) / 2.05, 0, 1);
      if (prog > 0) {
        const pts = partial(world.RIVER, prog);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.28 + 0.06 * Math.sin(TAU * 0.8 * t)); ctx.lineWidth = 26;
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
        ctx.strokeStyle = PAL.overlayCyan; ctx.lineWidth = 8;
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
        if (prog < 1) {
          const h = pts[pts.length - 1], r = 16 + 7 * Math.sin(TAU * 2 * t);
          ctx.fillStyle = rgba('#FFF3D2', 0.9); ctx.beginPath(); ctx.arc(h[0], h[1], 9, 0, TAU); ctx.fill();
          ctx.strokeStyle = PAL.overlayCyan; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h[0], h[1], r + 10, 0, TAU); ctx.stroke();
        }
      }
      // flowing dashes along the river after it is drawn
      if (t > 139.05) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,243,210,0.85)'; ctx.lineWidth = 3.4; ctx.setLineDash([10, 26]); ctx.lineDashOffset = -t * 90; ctx.lineCap = 'round';
        ctx.beginPath(); world.RIVER.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore();
      }
      // basin boundary glow + pin pulses
      const bp = clamp((t - 138.0) / 1.4, 0, 1);
      if (bp > 0) {
        ctx.save(); ctx.strokeStyle = rgba(PAL.overlayAmber, 0.35 + 0.12 * Math.sin(TAU * 1.1 * t)); ctx.lineWidth = 12; ctx.setLineDash([14, 9]); ctx.lineDashOffset = -t * 24;
        ctx.beginPath(); world.BASIN.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke(); ctx.restore();
      }
      for (const [px, py] of [[1400, 640], [1440, 600], [1360, 700], [1470, 680], [1330, 730], [1254, 780]]) {
        const pr = 8 + 6 * (0.5 + 0.5 * Math.sin(TAU * 1.4 * t + px * 0.01));
        ctx.strokeStyle = rgba(PAL.overlayAmber, 0.7); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(px, py, pr + 5, 0, TAU); ctx.stroke();
      }
      motes(ctx, t, 10, 'm03-s27-motes', 300, 900);
      ctx.restore();
      plate(ctx, 140, 140, 660, 94, 'originally found only here', 'the Paran\u00e1 River drainage basin, South America', PAL.overlayAmber, smoothstep(137.5, 138.0, t));
      chip(ctx, 960, 978, 'flood-prone lowlands', PAL.overlayAmber, smoothstep(141.0, 141.4, t), 25);
      // leader tag pointing at the basin (screen space from the world pin)
      const pA = smoothstep(138.4, 138.9, t);
      if (pA > 0.01) {
        const bx = (1400 - cx) * z + 960, by = (640 - cy) * z + 540;
        ctx.save(); ctx.globalAlpha = pA;
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.85); ctx.lineWidth = 2.6; ctx.setLineDash([8, 7]);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 250, by + 170); ctx.lineTo(bx - 500, by + 170); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = PAL.overlayCyan; ctx.beginPath(); ctx.arc(bx, by, 6 + 2 * Math.sin(TAU * 1.6 * t), 0, TAU); ctx.fill();
        ctx.restore();
        chip(ctx, clamp(bx - 380, 240, 1500), clamp(by + 170, 300, 960), 'Paran\u00e1 basin', PAL.overlayCyan, pA, 22);
      }
    },
  };
}

// =====================================================================================
// Flood helper: shared overlay pieces for S28 (rising river), S29 (submerged nest), S30 (for sale), S33 (cooperate)
// =====================================================================================
function chamberWorkers(tracker, rigBase, list, n) {
  for (let i = 0; i < n; i++) { const c = list[i % list.length]; tracker.add('fg', 'chamber_workers', 1); }
}

// =====================================================================================
// S28 [8520,8760) 142.00-146.00 — harsh, flood-prone land: storm rain, river rising.
// =====================================================================================
function buildS28(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildFlood({ createCanvas, tracker }, { seed: 'm03-bank1', grainSeed: 73 });
  const rigs = world.chambers.slice(0, 10).map((c, i) => ({ rig: new AntRig(3300 + i), c, ph: i * 1.1, dir: i % 2 ? 1 : -1 }));
  tracker.add('fg', 'chamber_workers', rigs.length);
  tracker.add('fg', 'rain_streaks', 46); tracker.add('fg', 'splash_rings', 24); tracker.add('fg', 'silt_dots', 16); tracker.add('fg', 'surface_glints', 14);
  const rngS = makeRng('m03-s28-spl');
  const spl = Array.from({ length: 24 }, (_, i) => (i < 14
    ? { x: rngS.range(world.bankX + 24, W - 60), y: rngS.range(360, 1040), ph: rngS.range(0, 1), r: rngS.range(6, 16) }
    : { x: rngS.range(60, world.bankX - 60), y: rngS.range(430, 1040), ph: rngS.range(0, 1), r: rngS.range(6, 15) }));
  return {
    id: 'S28', layer: world.layer, tracker,
    summary: 'Storm over the riverbank: diagonal rain, river rises over the bank edge, chamber workers stir in the soil cross-section; "harsh, flood-prone" plates',
    draw(ctx, t) {
      const z = 1 + 0.035 * clamp((t - 142) / 4, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // chamber workers before the water overlay so submerged ones are seen through it
      for (const r of rigs) {
        const wave = Math.sin(TAU * 1.5 * t + r.ph);
        r.rig.draw(ctx, { x: r.c.x + 6 * wave, groundY: r.c.y + r.c.ry * 0.32, scale: 0.92, dir: r.dir, t, dist: 18 + r.ph * 4, quality: 0, bodyHeight: 33 * 0.92, shadow: false, walk: false,
          pose: { crouch: 3, lean: 0.2 + 0.1 * wave, mandible: 0.25 + 0.2 * (0.5 + 0.5 * Math.sin(TAU * 2.6 * t + r.ph)), headTilt: 0.08 * wave, antNear: { base: 0.95, fun: 0.12 + 0.16 * Math.sin(TAU * 3 * t + r.ph), curl: -0.22 }, antFar: { base: 0.82, fun: 0.16, curl: -0.26 } } });
      }
      // river on the right rises toward the bank top (surface moves up: 420 -> 356)
      const rise = easeInOut(clamp((t - 142.25) / 3.5, 0, 1));
      const yW = lerp(world.riverY, 356, rise);
      waterBody(ctx, t, yW, world.bankX, { alpha: 0.95, seed: 's28', x0: world.bankX - 12, x1: W });
      // at the end a thin sheet spills over the bank top and starts filling the soil from above
      const yF = 402 + 34 * easeInOut(clamp((t - 144.8) / 1.1, 0, 1));
      landFlood(ctx, t, 401, yF, world.bankX - 4, 0.85);
      // splash rings on the river surface, silt rings on the soil
      for (const s of spl) {
        const ph = ((t * 1.7 + s.ph) % 1 + 1) % 1;
        if (s.x > world.bankX && s.y > yW + 8) { ctx.strokeStyle = rgba('#D8F0EA', 0.5 * (1 - ph)); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * (0.4 + ph), s.r * 0.42 * (0.4 + ph), 0, 0, TAU); ctx.stroke(); }
        else { ctx.strokeStyle = rgba('#E6D3A4', 0.4 * (1 - ph)); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * (0.5 + ph), s.r * 0.4 * (0.5 + ph), 0, 0, TAU); ctx.stroke(); }
      }
      const rng = makeRng('m03-s28-silt');
      for (let i = 0; i < 16; i++) {
        const sx = rng.range(60, W - 60), sy = rng.range(480, 1020) + Math.sin(TAU * 0.6 * t + i) * 8;
        ctx.fillStyle = rgba('#E3C68A', 0.35 + 0.2 * Math.sin(TAU * 0.9 * t + i)); ctx.beginPath(); ctx.arc(sx, sy, rng.range(2, 4.2), 0, TAU); ctx.fill();
      }
      rain(ctx, t, 46, 'm03-s28-rain', 1, H);
      // gloom overlay
      ctx.fillStyle = 'rgba(8,20,26,0.18)'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
      plate(ctx, 140, 140, 640, 94, 'a harsh, flood-prone homeland', 'the river floods the lowlands', PAL.overlayAmber, smoothstep(142.35, 142.85, t));
      chip(ctx, 1560, 300, 'severe flooding', PAL.overlayCyan, smoothstep(143.5, 143.9, t), 25);
    },
  };
}

// =====================================================================================
// S29 [8760,9120) 146.00-152.00 — a flood means the colony drowns: tunnels fill, workers climb.
// =====================================================================================
function buildS29(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildFlood({ createCanvas, tracker }, { seed: 'm03-bank1', grainSeed: 73 });
  // 6 workers stay in chambers, 8 climb upward through the soil toward the surface
  const stay = world.chambers.slice(0, 6).map((c, i) => ({ rig: new AntRig(3320 + i), c, ph: i * 1.3, dir: i % 2 ? 1 : -1 }));
  const climb = [];
  for (let i = 0; i < 8; i++) {
    const c = world.chambers[(i * 2 + 1) % world.chambers.length];
    climb.push({ rig: new AntRig(3340 + i), x0: c.x + (i % 2 ? 30 : -30), y0: c.y + 8, x1: c.x + (i % 2 ? 64 : -64) + (i - 4) * 14, y1: 448 + (i % 3) * 24, ph: i * 0.9, dir: i % 2 ? 1 : -1, t0: 146.25 + i * 0.42, dur: 2.6 + (i % 3) * 0.5 });
  }
  tracker.add('fg', 'chamber_workers', stay.length); tracker.add('fg', 'climbing_workers', climb.length);
  tracker.add('fg', 'rain_streaks', 46); tracker.add('fg', 'splash_rings', 24); tracker.add('fg', 'bubbles', 20); tracker.add('fg', 'silt_dots', 16); tracker.add('fg', 'surface_glints', 14);
  const rngB = makeRng('m03-bubbles');
  const bub = Array.from({ length: 20 }, (_, i) => ({ x: rngB.range(140, world.bankX - 60), y0: rngB.range(600, 1000), ph: rngB.range(0, 1), sp: rngB.range(0.35, 0.8), r: rngB.range(4, 9) }));
  const rngS = makeRng('m03-s29-spl');
  const spl = Array.from({ length: 24 }, (_, i) => ({ x: rngS.range(world.bankX + 24, W - 60), y: rngS.range(290, 1040), ph: rngS.range(0, 1), r: rngS.range(6, 16) }));
  return {
    id: 'S29', layer: world.layer, tracker,
    summary: 'Same bank cross-section: floodwater climbs to 930 and submerges the nest chambers; workers climb up through the soil, bubbles rise, rain keeps falling; "a flood means the colony drowns"',
    draw(ctx, t) {
      const z = 1 + 0.05 * clamp((t - 146) / 6, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      const rise = easeInOut(clamp((t - 146.0) / 5.2, 0, 1));
      const yF = lerp(436, 1000, rise);
      // stay-behind workers (submerged as the water passes)
      for (const r of stay) {
        const wave = Math.sin(TAU * 1.7 * t + r.ph);
        r.rig.draw(ctx, { x: r.c.x + 8 * wave, groundY: r.c.y + r.c.ry * 0.3, scale: 0.92, dir: r.dir, t, dist: 16 + r.ph * 4, quality: 0, bodyHeight: 33 * 0.92, shadow: false, walk: false,
          pose: { crouch: 3.5 + 1.5 * rise, lean: 0.2 + 0.12 * wave, mandible: 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(TAU * 3 * t + r.ph)), headTilt: 0.1 * wave, antNear: { base: 0.95, fun: 0.12 + 0.2 * Math.sin(TAU * 3.4 * t + r.ph), curl: -0.2 }, antFar: { base: 0.82, fun: 0.16 + 0.16 * Math.sin(TAU * 3 * t + r.ph), curl: -0.24 } } });
      }
      // climbing workers: move up through the soil along tunnel-like diagonal paths, feet scrabbling
      for (const w of climb) {
        const u = clamp((t - w.t0) / w.dur, 0, 1);
        const e = easeInOut(u);
        const x = lerp(w.x0, w.x1, e) + Math.sin(TAU * 2.6 * t + w.ph) * 5 * (u > 0 && u < 1 ? 1 : 0.3);
        const y = lerp(w.y0, w.y1, e);
        const dist = (u > 0 && u < 1) ? (t - w.t0) * 40 : 16;
        w.rig.draw(ctx, { x, groundY: y, scale: 0.94, dir: w.dir, t, dist, quality: 0, bodyHeight: 33 * 0.94, shadow: false, walk: u > 0 && u < 1,
          pose: { crouch: 2, lean: 0.5 + 0.1 * Math.sin(TAU * 2 * t + w.ph), mandible: 0.3 + 0.2 * (0.5 + 0.5 * Math.sin(TAU * 2.8 * t + w.ph)), headTilt: -0.25, brace: 0.3,
            antNear: { base: 1.0 + 0.08 * Math.sin(TAU * 2.4 * t + w.ph), fun: 0.2, curl: -0.2 }, antFar: { base: 0.88, fun: 0.24, curl: -0.24 } } });
      }
      // river stays on the right and rises (surface 356 -> 250); the land floods from the top down to yF
      const riverY2 = lerp(356, 250, easeInOut(clamp((t - 146.0) / 5.2, 0, 1)));
      waterBody(ctx, t, riverY2, world.bankX, { alpha: 0.95, seed: 's29', x0: world.bankX - 12, x1: W });
      landFlood(ctx, t, riverY2 + 6, yF, world.bankX - 4, 0.9);
      // glints on the river
      const rngG = makeRng('m03-s29-gl'), spanR = W - world.bankX - 60;
      for (let i = 0; i < 14; i++) {
        const gx = world.bankX + 20 + ((rngG.range(0, spanR) + t * 30 * (i % 2 ? 1 : -1)) % spanR + spanR) % spanR, gy = riverY2 + 14 + (i % 7) * 24;
        ctx.strokeStyle = rgba('#E6F6F0', 0.22 + 0.16 * Math.sin(TAU * (0.5 + (i % 4) * 0.13) * t + i)); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 28 + (i % 3) * 10, gy + 2); ctx.stroke();
      }
      bubbles(ctx, t, bub, yF, 1);
      for (const s of spl) {
        const ph = ((t * 1.7 + s.ph) % 1 + 1) % 1;
        if (s.x > world.bankX && s.y > riverY2 + 10) { ctx.strokeStyle = rgba('#D8F0EA', 0.5 * (1 - ph)); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * (0.4 + ph), s.r * 0.42 * (0.4 + ph), 0, 0, TAU); ctx.stroke(); }
      }
      const rng = makeRng('m03-s29-silt');
      for (let i = 0; i < 16; i++) {
        const sx = rng.range(60, world.bankX - 40), sy = rng.range(0, 1) * 0 + (riverY2 + 40 + rng() * Math.max(20, yF - riverY2 - 70)) + Math.sin(TAU * 0.6 * t + i) * 8;
        ctx.fillStyle = rgba('#E3C68A', 0.3 + 0.2 * Math.sin(TAU * 0.9 * t + i)); ctx.beginPath(); ctx.arc(sx, sy, rng.range(2, 4.2), 0, TAU); ctx.fill();
      }
      rain(ctx, t, 46, 'm03-s29-rain', 1, H);
      ctx.fillStyle = 'rgba(6,18,24,0.16)'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
      plate(ctx, 140, 140, 680, 94, 'a colony living in the dirt', 'a flood means the colony drowns', PAL.overlayAmber, smoothstep(146.35, 146.85, t));
      chip(ctx, 1560, 300, 'the tunnels fill', PAL.overlayCyan, smoothstep(148.2, 148.6, t), 24);
    },
  };
}

// =====================================================================================
// S30 [9120,9360) 152.00-156.00 — "not exactly great for real estate".
// =====================================================================================
function buildS30(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildFlood({ createCanvas, tracker }, { seed: 'm03-bank1', grainSeed: 73 });
  const rigs = world.chambers.slice(0, 3).map((c, i) => ({ rig: new AntRig(3360 + i), ph: i * 1.4 }));
  tracker.add('fg', 'rain_streaks', 26); tracker.add('fg', 'splash_rings', 12); tracker.add('fg', 'bubbles', 12); tracker.add('fg', 'silt_dots', 16); tracker.add('fg', 'surface_glints', 10); tracker.add('fg', 'floating_debris', 8);
  tracker.add('fg', 'sign_parts', 5); tracker.add('fg', 'clinging_workers', 3); tracker.add('fg', 'drifting_motes', 6); tracker.add('fg', 'waterline_splashes', 10);
  const rngB = makeRng('m03-s30-bub');
  const bub = Array.from({ length: 12 }, (_, i) => ({ x: 300 + i * 34, y0: 860 + (i % 3) * 30, ph: rngB.range(0, 1), sp: rngB.range(0.4, 0.8), r: rngB.range(4, 8) }));
  const rngS = makeRng('m03-s30-spl');
  const spl = Array.from({ length: 12 }, (_, i) => ({ x: rngS.range(80, W - 80), y: rngS.range(470, 1020), ph: rngS.range(0, 1), r: rngS.range(6, 15) }));
  return {
    id: 'S30', layer: world.layer, tracker,
    summary: 'High water over the drowned bank: a bobbing FOR SALE sign stands in the flood, bubbles rise from the submerged mound, three workers cling to the last grass tips; "not great for real estate"',
    draw(ctx, t) {
      const z = 1 + 0.035 * clamp((t - 152) / 4, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // flood covers the whole lowland: surface at ~436 on the left and on the river
      const yW = 436 + Math.sin(TAU * 0.3 * t) * 5;
      waterBody(ctx, t, yW, world.bankX, { alpha: 0.95, seed: 's30', x0: world.bankX - 12, x1: W });
      landFlood(ctx, t, yW + 2, 1010, world.bankX - 4, 0.92);
      // the last dry hump of the nest sticking out of the water, with three clinging workers
      const humpY = 386;
      ctx.fillStyle = '#5E4029'; ctx.beginPath(); ctx.moveTo(226, yW + 18); ctx.quadraticCurveTo(250, humpY + 14, 330, humpY); ctx.quadraticCurveTo(410, humpY + 14, 436, yW + 18); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(PAL.ink, 0.75); ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = 'rgba(150,116,78,0.5)'; ctx.beginPath(); ctx.ellipse(304, humpY + 20, 40, 9, -0.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba('#D8F0EA', 0.6); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(331, yW + 12, 120 + 4 * Math.sin(TAU * 0.4 * t), 12, 0, 0, TAU); ctx.stroke();
      const floatY = 10 * Math.sin(TAU * 0.5 * t);
      for (let i = 0; i < 3; i++) {
        const w = rigs[i];
        const wave = Math.sin(TAU * 1.6 * t + w.ph);
        w.rig.draw(ctx, { x: 286 + i * 42 + 4 * wave, groundY: humpY + (i === 1 ? 2 : 12) + floatY * 0.2, scale: 0.96, dir: i === 1 ? -1 : 1, t, dist: 16 + w.ph * 4, quality: 0, bodyHeight: 33 * 0.96, shadow: false, walk: false,
          pose: { crouch: 3, lean: 0.25, mandible: 0.25 + 0.2 * (0.5 + 0.5 * Math.sin(TAU * 2.8 * t + w.ph)), headTilt: 0.08 * wave, antNear: { base: 0.92, fun: 0.14 + 0.14 * Math.sin(TAU * 3 * t + w.ph), curl: -0.22 }, antFar: { base: 0.8, fun: 0.18, curl: -0.26 } } });
      }
      // bobbing ripples around the sign post
      const bob = Math.sin(TAU * 0.42 * t) * 8, tilt = Math.sin(TAU * 0.33 * t + 0.6) * 0.035;
      const px = 1060, py = yW + 16;
      for (let i = 0; i < 4; i++) {
        const rp = ((t * 0.5 + i / 4) % 1 + 1) % 1;
        ctx.strokeStyle = rgba('#D8F0EA', 0.5 * (1 - rp)); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(px, py + 10, 40 + rp * 150, 10 + rp * 34, 0, 0, TAU); ctx.stroke();
      }
      // FOR SALE sign
      ctx.save(); ctx.translate(px, py); ctx.rotate(tilt);
      ctx.fillStyle = '#5A3B24'; ctx.strokeStyle = rgba(PAL.ink, 0.85); ctx.lineWidth = 3;
      roundRect(ctx, -9, -136 + bob, 18, 146, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(10,7,5,0.3)'; roundRect(ctx, -186, -324 + bob, 400, 206, 12); ctx.fill();
      ctx.fillStyle = '#F2DCA8'; roundRect(ctx, -196, -334 + bob, 400, 206, 12); ctx.fill();
      ctx.strokeStyle = '#7E3824'; ctx.lineWidth = 8; roundRect(ctx, -196, -334 + bob, 400, 206, 12); ctx.stroke();
      ctx.strokeStyle = rgba(PAL.ink, 0.6); ctx.lineWidth = 2; roundRect(ctx, -183, -321 + bob, 374, 180, 8); ctx.stroke();
      drawText(ctx, 'FOR SALE', 8, -246 + bob, { font: '700 58px "Inter"', fill: '#7E3824', align: 'center', baseline: 'middle' });
      drawText(ctx, 'waterfront dirt \u00b7 floods often', 8, -190 + bob, { font: 'italic 500 25px "EB Garamond Italic"', fill: '#4A3324', align: 'center', baseline: 'middle' });
      drawText(ctx, 'LOT 1 \u00b7 no viewers yet', 8, -158 + bob, { font: '600 17px "Inter"', fill: rgba(PAL.inkSoft, 0.85), align: 'center', baseline: 'middle' });
      ctx.restore();
      // small splash rings around the waterline by the grass tip (10)
      for (let i = 0; i < 10; i++) {
        const sp2 = ((t * 1.3 + i * 0.37) % 1 + 1) % 1, sx2 = 230 + (i * 53) % 420, sy2 = yW + 26 + (i % 3) * 24;
        ctx.strokeStyle = rgba('#D8F0EA', 0.5 * (1 - sp2)); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(sx2, sy2, 10 + 26 * sp2, 4 + 9 * sp2, 0, 0, TAU); ctx.stroke();
      }
      // bubbles from the drowned nest + floating debris
      bubbles(ctx, t, bub, 1010, 1);
      const rngD = makeRng('m03-s30-deb');
      for (let i = 0; i < 8; i++) {
        const dx = ((rngD.range(60, W - 60) + t * 22) % (W - 120)) + 60, dy = yW + 30 + (i % 4) * 34 + Math.sin(TAU * 0.4 * t + i) * 4;
        ctx.fillStyle = rgba('#6E7A46', 0.8); ctx.save(); ctx.translate(dx, dy); ctx.rotate(i * 0.7 + t * 0.1); ctx.beginPath(); ctx.ellipse(0, 0, 12, 5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(18,24,14,0.8)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
      }
      for (const s of spl) {
        const ph = ((t * 1.5 + s.ph) % 1 + 1) % 1;
        ctx.strokeStyle = rgba('#D8F0EA', 0.42 * (1 - ph)); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, Math.max(yW + 24, s.y), s.r * (0.4 + ph), s.r * 0.4 * (0.4 + ph), 0, 0, TAU); ctx.stroke();
      }
      rain(ctx, t, 26, 'm03-s30-rain', 0.7, H);
      motes(ctx, t, 6, 'm03-s30-motes', 300, 620);
      ctx.restore();
      plate(ctx, 140, 140, 620, 94, 'not great for real estate', 'the nest is under water', PAL.overlayAmber, smoothstep(152.35, 152.85, t));
      chip(ctx, 330, 320, 'a flood means the colony drowns', PAL.overlayCyan, smoothstep(153.4, 153.8, t) * (1 - smoothstep(155.7, 155.95, t)), 23);
    },
  };
}

// =====================================================================================
// S31 [9360,9540) 156.00-159.00 — "to survive, they had to adapt".
// =====================================================================================
function buildS31(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildTitleBackdrop({ createCanvas, tracker }, 'm03-s31');
  const rig = new AntRig(3261);
  tracker.add('fg', 'drifting_motes', 12); tracker.add('fg', 'rain_streaks', 34);
  return {
    id: 'S31', layer: world.layer, tracker,
    summary: 'Petrol beat: ant specimen rim-lit in amber beside "TO SURVIVE / they had to adapt"; underline draws on; light rain begins',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 156) / 3, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      const sp = ctx.createRadialGradient(640, 640, 40, 640, 640, 620);
      sp.addColorStop(0, 'rgba(255,176,59,' + (0.2 + 0.08 * Math.sin(TAU * 0.8 * t)).toFixed(3) + ')'); sp.addColorStop(0.6, 'rgba(255,176,59,0.06)'); sp.addColorStop(1, 'rgba(255,176,59,0)');
      ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);
      rig.draw(ctx, { x: 620, groundY: 700, scale: 3.7, dir: 1, t, dist: 14, quality: 0, bodyHeight: 33 * 3.7, shadow: true, walk: false,
        pose: { crouch: 1.5, lean: 0.2, mandible: 0.16 + 0.08 * Math.sin(TAU * 1.2 * t), headTilt: 0.03 * Math.sin(TAU * 0.9 * t), antNear: { base: 1.12 + 0.16 * Math.sin(TAU * 1.0 * t), fun: 0.14 + 0.2 * Math.sin(TAU * 1.5 * t), curl: -0.24 }, antFar: { base: 0.98 + 0.14 * Math.sin(TAU * 1.0 * t + 0.5), fun: 0.2 + 0.18 * Math.sin(TAU * 1.4 * t + 1), curl: -0.3 } } });
      motes(ctx, t, 12, 'm03-s31-motes', 240, 900);
      rain(ctx, t, 34, 'm03-s31-rain', 0.45 + 0.35 * clamp((t - 156) / 3, 0, 1), H);
      const swx = ((t - 156) * 240) % 3000 - 400;
      const sw = ctx.createLinearGradient(swx, 0, swx + 320, 160);
      sw.addColorStop(0, 'rgba(255,214,150,0)'); sw.addColorStop(0.5, 'rgba(255,214,150,0.14)'); sw.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = sw; ctx.fillRect(0, 0, W, H);
      ctx.restore();
      const a1 = smoothstep(156.1, 156.45, t), a2 = smoothstep(156.6, 156.95, t), a3 = smoothstep(157.2, 157.55, t);
      drawText(ctx, 'TO SURVIVE', 1090, 430, { font: '600 30px "Inter"', fill: rgba(PAL.overlayAmber, a1), tracking: 6 });
      drawText(ctx, 'they had to adapt', 1088, 520, { font: '600 92px "EB Garamond"', fill: rgba(PAL.goldPale, a2) });
      const ul = easeOutCubic(clamp((t - 156.95) / 0.55, 0, 1));
      ctx.fillStyle = rgba(PAL.overlayAmber, 0.9); ctx.fillRect(1090, 552, 560 * ul, 5);
      drawText(ctx, 'the Argentine ants would have to change the rules', 1090, 606, { font: 'italic 500 28px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.86 * a3) });
      chip(ctx, 1240, 720, 'next: how they treat their neighbours', PAL.overlayCyan, smoothstep(157.55, 157.9, t), 23);
    },
  };
}

// =====================================================================================
// S32 [9540,9900) 159.00-165.00 — normal ants: instantly kill any ant from a neighbouring nest.
// =====================================================================================
function buildS32(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildGarden({ createCanvas, tracker }, { seed: 'm03-g4', groundY: 800, grainSeed: 79 });
  const heroL = new AntRig(3401), heroR = new AntRig(3402);
  const sup = [
    { rig: new AntRig(3403), side: 0, y: 812, s: 1.5 }, { rig: new AntRig(3404), side: 0, y: 822, s: 1.62 },
    { rig: new AntRig(3405), side: 1, y: 814, s: 1.52 }, { rig: new AntRig(3406), side: 1, y: 826, s: 1.64 },
  ];
  const fallT = 163.85;
  tracker.add('fg', 'nest_mounds', 2); tracker.add('fg', 'fighting_workers', 6); tracker.add('fg', 'fallen_worker', 1); tracker.add('fg', 'drifting_motes', 10);
  function mound(ctx, x, y, dir) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(10,7,5,0.3)'; ctx.beginPath(); ctx.ellipse(4, 6, 100, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6B4A2E'; ctx.beginPath(); ctx.moveTo(-100, 6); ctx.quadraticCurveTo(-62, -58, 0, -62); ctx.quadraticCurveTo(66, -58, 100, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(PAL.ink, 0.7); ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(24,15,10,0.92)'; ctx.beginPath(); ctx.ellipse(dir * 46, -16, 26, 17, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  return {
    id: 'S32', layer: world.layer, tracker,
    summary: 'Two ordinary nest mounds: workers rush in from both sides, a hero pair locks mandibles, one is killed and falls at 163.85; "normal ants: highly territorial"',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 159) / 6, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      mound(ctx, 260, 808, 1); mound(ctx, 1660, 808, -1);
      // hero pair
      const tMeet = 162.5;
      const lPos = t < tMeet ? 700 + 80 * (t - 159.0) : 944 + (0.5 - 0.5 * Math.cos(TAU * 1.9 * (t - tMeet))) * 8 + 54 * smoothstep(fallT + 0.1, fallT + 1.15, t);
      const lMoves = t < tMeet + 0.15;
      const rStop = 1004;
      const rArr = 162.45;
      let rX = t < rArr ? 1240 - 80 * (t - 159.0) : rStop - (0.5 - 0.5 * Math.cos(TAU * 1.9 * (t - tMeet) + 1.1)) * 8;
      const rMoving = t < rArr + 0.15 && t < fallT - 0.25;
      const lunge = 0.5 + 0.5 * Math.sin(TAU * 1.9 * t);
      const hl = t >= tMeet && t < fallT;
      const poseL = lMoves ? { crouch: 2, lean: 0.34, mandible: 0.2, antNear: { base: 1.05, fun: 0.18, curl: -0.3 }, antFar: { base: 0.92, fun: 0.24, curl: -0.34 } }
        : (hl ? { crouch: 3 + 2 * lunge, lean: 0.45 + 0.12 * lunge, brace: 0.85, mandible: 0.5 + 0.35 * (1 - lunge), headTilt: 0.05 * Math.sin(TAU * 3.4 * t), antNear: { base: 0.76 + 0.05 * lunge, fun: 0.04 + 0.1 * (1 - lunge), curl: -0.22 }, antFar: { base: 0.64, fun: 0.12 + 0.08 * lunge, curl: -0.26 } }
          : { crouch: 3, lean: 0.5 + 0.06 * Math.sin(TAU * 2.2 * t), brace: 0.4, mandible: 0.35 + 0.25 * (0.5 + 0.5 * Math.sin(TAU * 2.6 * t)), headTilt: -0.04 + 0.05 * Math.sin(TAU * 2.2 * t), antNear: { base: 0.86 + 0.08 * Math.sin(TAU * 2.4 * t), fun: 0.1 + 0.16 * Math.sin(TAU * 2.8 * t), curl: -0.24 }, antFar: { base: 0.72, fun: 0.14 + 0.12 * Math.sin(TAU * 2.4 * t + 1), curl: -0.28 } });
      heroL.draw(ctx, { x: lPos, groundY: 842, scale: 2.15, dir: 1, t, dist: Math.abs(lPos - 700) / 2.15 + 8, quality: 0, bodyHeight: 33 * 2.15, shadow: true, pose: poseL, walk: lMoves });
      const fallU = clamp((t - (fallT - 0.3)) / 0.3, 0, 1);
      if (t < fallT) {
        const poseR = rMoving ? { crouch: 2, lean: 0.34, mandible: 0.2, antNear: { base: 1.05, fun: 0.18, curl: -0.3 }, antFar: { base: 0.92, fun: 0.24, curl: -0.34 } }
          : (fallU > 0.01 ? { crouch: 2 + 8 * fallU, lean: -0.1 - 0.55 * fallU, mandible: 0.3 + 0.4 * fallU, headTilt: 0.14 * fallU, recoil: 0.6 * fallU, brace: 0.3 * (1 - fallU), antNear: { base: 0.6, fun: 0.1 + 0.22 * fallU, curl: -0.2 }, antFar: { base: 0.5, fun: 0.14, curl: -0.24 } }
            : { crouch: 3 + 2 * (1 - lunge), lean: 0.4 + 0.1 * (1 - lunge), brace: 0.8, mandible: 0.45 + 0.35 * lunge, headTilt: -0.05 * Math.sin(TAU * 3.4 * t + 1), antNear: { base: 0.78 + 0.04 * lunge, fun: 0.04 + 0.1 * lunge, curl: -0.22 }, antFar: { base: 0.66, fun: 0.14, curl: -0.26 } });
        heroR.draw(ctx, { x: rX, groundY: 852, scale: 2.08, dir: -1, t, dist: Math.abs(rX - 1240) / 2.08 + 8, quality: 0, bodyHeight: 33 * 2.08, shadow: true, pose: poseR, walk: rMoving });
      } else {
        drawFallen(ctx, rStop - 16, 856, 2.08, 0.22, smoothstep(fallT, fallT + 0.16, t), 1);
        const rngI = makeRng('m03-s32-impact');
        for (let i = 0; i < 14; i++) {
          const vx = rngI.range(-190, 190), vy = rngI.range(-170, -30), rr = rngI.range(5, 12), life = rngI.range(0.8, 1.3);
          const age = t - fallT; if (age < 0 || age > life) continue;
          const px = rStop - 16 + vx * age, py = 850 + vy * age + 150 * age * age;
          const al = 0.85 * Math.min(1, age / 0.06) * Math.min(1, (life - age) / 0.35);
          ctx.fillStyle = rgba('#E8D2A6', al); ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fill();
        }
      }
      // support workers: rush in, brace, watch
      for (const s of sup) {
        const dir = s.side === 0 ? 1 : -1;
        const sx = s.side === 0 ? 846 - (s.y - 812) * 5 : 1104 + (s.y - 814) * 5;
        const x0 = dir > 0 ? 480 : 1440, t0 = 159.2 + (s.y % 7) * 0.12;
        const raw = x0 + dir * 86 * (t - t0);
        const x = dir > 0 ? Math.min(raw, sx) : Math.max(raw, sx);
        const arr = smoothstep(162.2, 162.6, t);
        const wave = Math.sin(TAU * 1.6 * t + s.y);
        s.rig.draw(ctx, { x: x + dir * 4 * arr * wave, groundY: s.y + 6, scale: s.s, dir, t, dist: Math.abs(x - x0) / s.s + 8, quality: 0, bodyHeight: 33 * s.s, shadow: true, walk: arr < 0.9,
          pose: arr < 0.9 ? { crouch: 2, lean: 0.36, mandible: 0.22, antNear: { base: 1.04, fun: 0.18, curl: -0.3 }, antFar: { base: 0.9, fun: 0.24, curl: -0.34 } }
            : { crouch: 3.2, lean: 0.3 + 0.1 * wave, brace: 0.7, mandible: 0.42 + 0.2 * (0.5 + 0.5 * Math.sin(TAU * 3 * t + s.y)), headTilt: 0.05 * wave, antNear: { base: 0.78 + 0.05 * wave, fun: 0.05 + 0.08 * Math.sin(TAU * 3.2 * t + s.y), curl: -0.24 }, antFar: { base: 0.66, fun: 0.14, curl: -0.28 } } });
      }
      motes(ctx, t, 10, 'm03-s32-motes', 600, 880);
      ctx.restore();
      plate(ctx, 140, 140, 700, 94, 'normal ants: highly territorial', 'any ant from a neighbouring nest is killed', PAL.overlayAmber, smoothstep(159.35, 159.85, t));
      chip(ctx, 960, 336, 'instantly', PAL.overlayAmber, smoothstep(162.7, 163.0, t), 26);
    },
  };
}

// =====================================================================================
// S33 [9900,10260) 165.00-171.00 — Argentine ants: neighbours meet, and cooperate; the water rises.
// =====================================================================================
function buildS33(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildFlood({ createCanvas, tracker }, { seed: 'm03-bank2', grainSeed: 89, riverY: 470 });
  const rigL = new AntRig(3421), rigR = new AntRig(3422);
  // small floating raft that forms beside them (14 tiny bodies)
  const rng = makeRng('m03-s33-raft');
  const raftBodies = [];
  for (let i = 0; i < 14; i++) { const a = i * 2.399; const r = 10 + i * 3.2; raftBodies.push({ dx: Math.cos(a) * r * 1.5, dy: Math.sin(a) * r * 0.6, rot: rng.range(-0.6, 0.6), ph: rng.range(0, 1) }); }
  tracker.add('fg', 'gathering_workers', 2); tracker.add('fg', 'raft_workers', 14); tracker.add('fg', 'rain_streaks', 38); tracker.add('fg', 'splash_rings', 14); tracker.add('fg', 'bubbles', 12); tracker.add('fg', 'silt_dots', 16); tracker.add('fg', 'surface_glints', 14); tracker.add('fg', 'floating_debris', 8);
  const rngB = makeRng('m03-s33-bub');
  const bub = Array.from({ length: 12 }, (_, i) => ({ x: 260 + i * 70, y0: 760 + (i % 4) * 50, ph: rngB.range(0, 1), sp: rngB.range(0.4, 0.7), r: rngB.range(4, 8) }));
  const rngS = makeRng('m03-s33-spl');
  const spl = Array.from({ length: 14 }, (_, i) => ({ x: rngS.range(world.bankX + 24, W - 60), y: rngS.range(430, 1040), ph: rngS.range(0, 1), r: rngS.range(6, 15) }));
  return {
    id: 'S33', layer: world.layer, tracker,
    summary: 'Low river at first: two workers from neighbouring Argentine colonies walk in, tap antennae and stay together instead of fighting; rain starts, water rises, a small living cluster forms at the surface',
    draw(ctx, t) {
      const z = 1 + 0.055 * clamp((t - 165) / 6, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      // drifting cloud shadows from the first frame (opening motion before the workers arrive)
      for (let i = 0; i < 2; i++) {
        const sx = ((t - 165) * 195 + i * 1500) % 3000 - 400, sy = 340 + i * 330;
        const cg = ctx.createRadialGradient(sx, sy, 30, sx, sy, 360);
        cg.addColorStop(0, 'rgba(8,20,18,0.32)'); cg.addColorStop(0.6, 'rgba(8,20,18,0.17)'); cg.addColorStop(1, 'rgba(8,20,18,0)');
        ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.6); ctx.translate(-sx, -sy); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, 360, 0, TAU); ctx.fill(); ctx.restore();
      }
      const rainAmt = smoothstep(166.8, 168.0, t);
      const rise = easeInOut(clamp((t - 169.5) / 1.6, 0, 1));
      const yW = lerp(world.riverY, 420, rise);
      // river on the right (surface rises 470 -> 420); land floods from the top down
      waterBody(ctx, t, yW, world.bankX, { alpha: 0.95, seed: 's33', x0: world.bankX - 12, x1: W });
      const yF = lerp(402, 660, rise);
      landFlood(ctx, t, 401, yF, world.bankX - 4, 0.9);
      bubbles(ctx, t, bub, yF, rise);
      const rngD = makeRng('m03-s33-deb');
      for (let i = 0; i < 8; i++) {
        const dx = ((rngD.range(60, W - 60) + t * 70) % (W - 120)) + 60, dy = 412 + (i % 4) * 24 + Math.sin(TAU * 0.4 * t + i) * 4;
        ctx.fillStyle = rgba('#6E7A46', 0.8); ctx.save(); ctx.translate(dx, dy); ctx.rotate(i * 0.6 + t * 0.1); ctx.beginPath(); ctx.ellipse(0, 0, 11, 5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(18,24,14,0.8)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
      }
      for (const s of spl) {
        const ph = ((t * 1.6 + s.ph) % 1 + 1) % 1;
        if (rainAmt > 0.05 && s.x > world.bankX && s.y > yW + 10) { ctx.strokeStyle = rgba('#D8F0EA', 0.45 * rainAmt * (1 - ph)); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * (0.4 + ph), s.r * 0.4 * (0.4 + ph), 0, 0, TAU); ctx.stroke(); }
      }
      // small living raft cluster at the surface (appears when water rises)
      const raftA = smoothstep(170.0, 170.6, t);
      if (raftA > 0.01) {
        const rfp = Math.sin(TAU * 0.5 * t) * 5;
        for (const b of raftBodies) {
          ctx.save(); ctx.globalAlpha = raftA * smoothstep(170.0, 170.5, t);
          ctx.translate(700 + b.dx, 414 + b.dy + rfp); ctx.rotate(b.rot + 0.05 * Math.sin(TAU * 1.2 * t + b.ph));
          ctx.fillStyle = b.ph > 0.5 ? PAL.antMid : PAL.antDark; ctx.beginPath(); ctx.ellipse(0, 0, 11, 5, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = PAL.antLight; ctx.beginPath(); ctx.ellipse(8, 1, 4, 3, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }
      }
      // two workers: walk in, antenna-tap, stay together
      const tMeet = 166.85;
      const lx = t < tMeet ? 762 + 84 * (t - 165.0) : 916 + 10 * easeInOut(clamp((t - 166.95) / 1.5, 0, 1));
      const rx = t < tMeet ? 1162 - 84 * (t - 165.0) : 1004 - 10 * easeInOut(clamp((t - 166.95) / 1.5, 0, 1));
      const arrived = t >= tMeet;
      const tap = Math.sin(TAU * 3.0 * t);
      const lMove = t < tMeet + 0.2;
      const poseL = !arrived
        ? { crouch: 2, lean: 0.34, mandible: 0.12, antNear: { base: 1.04, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } }
        : { crouch: 2.4, lean: 0.24, brace: 0.25, mandible: 0.1, headTilt: 0.05 + 0.03 * tap, antNear: { base: 0.76 + 0.06 * tap, fun: 0.02 + 0.12 * tap, curl: -0.2 }, antFar: { base: 0.64 + 0.04 * Math.sin(TAU * 2.2 * t), fun: 0.1 + 0.12 * tap, curl: -0.24 } };
      rigL.draw(ctx, { x: lx + (arrived ? 6 * Math.sin(TAU * 1.5 * t) : 0), groundY: 396, scale: 1.95, dir: 1, t, dist: Math.abs(lx - 762) / 1.95 + 8, quality: 0, bodyHeight: 33 * 1.95, shadow: true, pose: poseL, walk: lMove });
      const rMove = t < tMeet + 0.2;
      const poseR = !arrived
        ? { crouch: 2, lean: 0.34, mandible: 0.12, antNear: { base: 1.04, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } }
        : { crouch: 2.4, lean: 0.24, brace: 0.25, mandible: 0.1, headTilt: 0.05 + 0.03 * Math.sin(TAU * 3.0 * t + 0.8), antNear: { base: 0.76 + 0.06 * Math.sin(TAU * 3.0 * t + 0.8), fun: 0.02 + 0.12 * Math.sin(TAU * 3.0 * t + 0.8), curl: -0.2 }, antFar: { base: 0.64 + 0.04 * Math.sin(TAU * 2.2 * t + 0.5), fun: 0.1 + 0.12 * Math.sin(TAU * 3.0 * t + 0.8), curl: -0.24 } };
      rigR.draw(ctx, { x: rx - (arrived ? 6 * Math.sin(TAU * 1.5 * t) : 0), groundY: 402, scale: 1.9, dir: -1, t, dist: Math.abs(rx - 1162) / 1.9 + 8, quality: 0, bodyHeight: 33 * 1.9, shadow: true, pose: poseR, walk: rMove });
      // cyan antenna-touch glint at the meeting point
      const gl = smoothstep(tMeet, tMeet + 0.15, t) * (1 - smoothstep(168.2, 168.6, t));
      if (gl > 0.01) {
        const r = 10 + 5 * Math.sin(TAU * 2.2 * t);
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.9 * gl); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(960, 352, r + 12, 0, TAU); ctx.stroke();
        ctx.fillStyle = rgba('#DFF6F4', 0.9 * gl); ctx.beginPath(); ctx.arc(960, 352, 6, 0, TAU); ctx.fill();
      }
      // rain
      if (rainAmt > 0.01) rain(ctx, t, 38, 'm03-s33-rain', rainAmt, H);
      const rngSl = makeRng('m03-s33-silt');
      for (let i = 0; i < 16; i++) {
        const sx = rngSl.range(60, W - 60), sy = rngSl.range(560, 1020) + Math.sin(TAU * 0.6 * t + i) * 8;
        ctx.fillStyle = rgba('#E3C68A', 0.25 + 0.2 * Math.sin(TAU * 0.9 * t + i)); ctx.beginPath(); ctx.arc(sx, sy, rngSl.range(2, 4), 0, TAU); ctx.fill();
      }
      ctx.restore();
      plate(ctx, 140, 140, 660, 94, 'Argentine ants: they cooperate', 'neighbours meet and do not kill', PAL.overlayCyan, smoothstep(165.35, 165.85, t) * (1 - smoothstep(170.75, 170.98, t)));
      chip(ctx, 330, 320, 'instead of fighting, they join', PAL.overlayCyan, smoothstep(168.1, 168.5, t) * (1 - smoothstep(170.75, 170.98, t)), 24);
      chip(ctx, 1560, 320, 'the water is rising', PAL.overlayAmber, smoothstep(169.7, 170.1, t) * (1 - smoothstep(170.75, 170.98, t)), 24);
    },
  };
}

// =====================================================================================
// S34 [10260,10800) 171.00-180.00 — the living raft (continues into M04).
// =====================================================================================
function raftLattice() {
  const pts = []; const rx = 432, ry = 242, stepX = 54, stepY = 46;
  for (let row = -6; row <= 6; row++) {
    for (let col = -9; col <= 9; col++) {
      const hx = col * stepX + (row % 2 ? stepX / 2 : 0), hy = row * stepY;
      if ((hx * hx) / (rx * rx) + (hy * hy) / (ry * ry) <= 1) pts.push({ hx, hy, ph: (col * 1.7 + row * 2.3) });
    }
  }
  return pts;
}
function buildS34(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art.buildRaftWater({ createCanvas, tracker });
  const pts = raftLattice();
  tracker.add('fg', 'raft_workers', pts.length);
  tracker.add('fg', 'queens', 3); tracker.add('fg', 'rain_streaks', 46); tracker.add('fg', 'splash_rings', 16); tracker.add('fg', 'ripple_waves', 12); tracker.add('fg', 'drifting_motes', 10);
  const qRigs = [new AntRig(3501), new AntRig(3502), new AntRig(3503)];
  const rngS = makeRng('m03-s34-spl');
  const spl = Array.from({ length: 16 }, (_, i) => ({ x: rngS.range(80, W - 80), y: rngS.range(80, H - 80), ph: rngS.range(0, 1), r: rngS.range(6, 15) }));
  return {
    id: 'S34', layer: world.layer, tracker,
    summary: 'Top-down flood water: two clusters of linked workers drift together and merge into one floating raft of bodies; three queens walk into the protected centre; rain, ripples and paddling motion',
    draw(ctx, t) {
      const z = 1 + 0.04 * clamp((t - 171) / 9, 0, 1);
      ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(world.layer, 0, 0, W, H);
      const u = easeInOut(clamp((t - 171.0) / 2.3, 0, 1)); // halves approach and merge
      const bob = Math.sin(TAU * 0.35 * t) * 7, sway = Math.sin(TAU * 0.22 * t) * 0.02;
      const cxc = 960, cyc = 600 + bob;
      // animated ripple waves radiating from the raft edge
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU + t * 0.25;
        const px = cxc + Math.cos(a) * (520 + 14 * Math.sin(TAU * 0.6 * t + i)), py = cyc + Math.sin(a) * (300 + 10 * Math.sin(TAU * 0.5 * t + i * 1.3));
        ctx.strokeStyle = rgba('#BFE0DC', 0.22 + 0.12 * Math.sin(TAU * 0.7 * t + i)); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(px, py, 34 + 8 * Math.sin(TAU * 0.8 * t + i), 0, TAU); ctx.stroke();
      }
      // splash rings at random water spots
      for (const s of spl) {
        const ph = ((t * 1.4 + s.ph) % 1 + 1) % 1;
        ctx.strokeStyle = rgba('#D8F0EA', 0.4 * (1 - ph)); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * (0.4 + ph), s.r * 0.7 * (0.4 + ph), 0, 0, TAU); ctx.stroke();
      }
      // raft bodies
      const seedA = smoothstep(171.0, 171.4, t);
      ctx.save();
      ctx.translate(cxc, cyc); ctx.rotate(sway);
      // soft shadow / wet rim under the raft
      ctx.fillStyle = `rgba(4,14,18,${0.42 * seedA})`;
      ctx.beginPath(); ctx.ellipse(0, 14, 470 * (0.72 + 0.28 * u), 268 * (0.78 + 0.22 * u), 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba('#CFE8E2', 0.35 * seedA); ctx.lineWidth = 5; ctx.setLineDash([26, 16]); ctx.lineDashOffset = -t * 22;
      ctx.beginPath(); ctx.ellipse(0, 10, 490 * (0.72 + 0.28 * u), 282 * (0.78 + 0.22 * u), 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      for (const p of pts) {
        const side = p.hx < 0 ? -1 : 1;
        // before the merge: each half is a compact disc at +-430; after: full ellipse
        const ox = side * 430 * (1 - u);
        const comp = 1 - 0.62 * (1 - u); // compress the half toward its own centre
        const x = p.hx * comp + ox + Math.sin(TAU * 0.9 * t + p.ph) * 2.4;
        const y = p.hy * comp * (1 - 0.2 * (1 - u)) + Math.sin(TAU * 0.7 * t + p.ph * 1.3) * 2.2;
        const ang = Math.atan2(y, x); // body roughly tangent to the disc
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.PI / 2 + Math.sin(TAU * 1.1 * t + p.ph) * 0.12);
        const lig = 0.5 + 0.5 * Math.sin(TAU * 1.3 * t + p.ph);
        // legs paddling
        ctx.strokeStyle = '#2A1710'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const lx = -8 + k * 8, kick = Math.sin(TAU * 2.2 * t + p.ph + k) * 5;
          ctx.beginPath(); ctx.moveTo(lx, -3); ctx.lineTo(lx - 4 + kick, -14); ctx.moveTo(lx, 3); ctx.lineTo(lx + 4 - kick, 14); ctx.stroke();
        }
        // gaster, mesosoma, head
        ctx.fillStyle = p.ph > 0.3 ? PAL.antMid : '#5A3020'; ctx.beginPath(); ctx.ellipse(-7, 0, 10, 6.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = PAL.antDark; ctx.beginPath(); ctx.ellipse(1, 0, 5.6, 4.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#7A452A'; ctx.beginPath(); ctx.ellipse(8, 0, 4.8, 3.8, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(PAL.antRim, 0.35 + 0.3 * lig); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(-7, 0, 10, 6.2, 0, -1.2, -0.2); ctx.stroke();
        ctx.strokeStyle = '#2A1710'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(11, -2); ctx.lineTo(17, -5 + Math.sin(TAU * 1.8 * t + p.ph) * 2); ctx.moveTo(11, 2); ctx.lineTo(17, 5 - Math.sin(TAU * 1.8 * t + p.ph) * 2); ctx.stroke();
        ctx.restore();
      }
      // queens: walk into the protected centre once the raft has formed
      const qIn = easeInOut(clamp((t - 174.0) / 1.3, 0, 1));
      const qTargets = [{ x: -118, y: 14 }, { x: 0, y: -34 }, { x: 118, y: 16 }];
      const qStarts = [{ x: -330, y: 110 }, { x: 0, y: 178 }, { x: 330, y: 112 }];
      const qA = smoothstep(174.0, 174.3, t);
      if (qA > 0.01) {
        // protected inner ring glow
        const gl = ctx.createRadialGradient(0, 0, 30, 0, 0, 190);
        gl.addColorStop(0, `rgba(255,224,160,${0.28 * qIn})`); gl.addColorStop(1, 'rgba(255,224,160,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(0, 0, 190, 130, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(PAL.goldPale, 0.75 * qIn); ctx.lineWidth = 3; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -t * 20;
        ctx.beginPath(); ctx.ellipse(0, 0, 152, 106, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore(); // exit raft transform for the queen rigs (they carry their own scale)
        ctx.save(); ctx.translate(cxc, cyc); ctx.rotate(sway);
        for (let i = 0; i < 3; i++) {
          const qx = lerp(qStarts[i].x, qTargets[i].x, qIn), qy = lerp(qStarts[i].y, qTargets[i].y, qIn);
          const moving = qIn < 0.98;
          qRigs[i].draw(ctx, { x: qx, groundY: qy + 16, scale: 2.0, dir: i === 0 ? 1 : i === 2 ? -1 : (qIn < 0.5 ? 1 : -1), t, dist: qIn * 60 + 8 + i * 3, quality: 0, bodyHeight: 33 * 2.15, shadow: true, walk: moving,
            pose: { crouch: moving ? 2 : 3, lean: moving ? 0.3 : 0.18, brace: moving ? 0 : 0.55, mandible: 0.12 + 0.06 * Math.sin(TAU * 1.4 * t + i), headTilt: 0.04 * Math.sin(TAU * 1.1 * t + i),
              antNear: { base: moving ? 1.0 : 0.82 + 0.05 * Math.sin(TAU * 2.2 * t + i), fun: 0.06 + 0.14 * Math.sin(TAU * 2.6 * t + i), curl: -0.22 }, antFar: { base: moving ? 0.88 : 0.7, fun: 0.14 + 0.1 * Math.sin(TAU * 2.4 * t + i + 0.7), curl: -0.26 } } });
        }
      } else {
        ctx.restore();
      }
      ctx.restore();
      motes(ctx, t, 10, 'm03-s34-motes', 200, 900);
      rain(ctx, t, 46, 'm03-s34-rain', 0.95, H);
      ctx.restore();
      plate(ctx, 140, 140, 700, 94, 'a raft of their own bodies', 'colonies merge when the water rises', PAL.overlayAmber, smoothstep(171.35, 171.85, t));
      chip(ctx, 330, 320, 'the queens are kept safe inside', PAL.goldPale, smoothstep(174.6, 175.1, t), 24);
      chip(ctx, 1560, 320, 'genius. and deeply horrifying.', PAL.overlayCyan, smoothstep(178.3, 178.8, t), 24);
    },
  };
}

module.exports = { buildS23, buildS24, buildS25, buildS26, buildS27, buildS28, buildS29, buildS30, buildS31, buildS32, buildS33, buildS34, helpers: { plate, chip, motes, rain, drawFallen } };
