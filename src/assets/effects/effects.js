'use strict';
// Effect assets: water, ripples, splash, flood wash, dust, cloud shadows, light, weather.
const { defineAsset } = require('../registry');
const { PAL, rgba, mix } = require('../../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeOutCubic, TAU, makeRng } = require('../../engine/util');
const { makeGrainTile } = require('../../engine/draw');

const W = 1920, H = 1080;

defineAsset({
  id: 'effect.motes', name: 'Pollen / dust motes', type: 'effect',
  description: 'Drifting pollen and dust specks in a sun shaft with seeded sizes and slow float; deterministic absolute time.',
  settings: ['x', 'y', 'w', 'h', 'count', 't', 'seed', 'color', 'alpha', 'size'],
  example: "drawAsset(ctx, 'effect.motes', { x: 600, y: 300, w: 720, h: 520, count: 16, t, seed: 'motes-1' })",
  exampleOpts: { x: 360, y: 260, w: 1200, h: 560, count: 30, t: 0.6, seed: 'motes-1' },
  usedBy: ['S01', 'S04', 'S23', 'S41', 'S42', 'S43'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 360 : o.x, y = o.y === undefined ? 260 : o.y, w = o.w || 1200, h = o.h || 560;
    const n = o.count || 24, t = o.t || 0, rng = makeRng(o.seed || 'motes'), col = o.color || PAL.goldPale, sz = o.size || 1;
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.75 : o.alpha);
    for (let i = 0; i < n; i++) {
      const bx = x + rng() * w, by = y + rng() * h, sp = rng.range(0.1, 0.5), ph = rng() * TAU, r = rng.range(1.4, 4.2) * sz;
      const px = bx + Math.sin(TAU * sp * t + ph) * 34 + t * 4 * (i % 2 ? 1 : -1), py = by + Math.cos(TAU * sp * 0.8 * t + ph) * 22 - ((t * 6 * sp) % 40);
      ctx.fillStyle = rgba(col, 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(TAU * 0.7 * t + ph)));
      ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.rain', name: 'Rain', type: 'effect',
  description: 'Slanted rain streaks with splash markers; amount 0..1 scales density; deterministic motion.',
  settings: ['x', 'y', 'w', 'h', 'count', 't', 'seed', 'amount', 'alpha', 'wind'],
  example: "drawAsset(ctx, 'effect.rain', { x: 0, y: 0, w: 1920, h: 1080, count: 70, t, seed: 'rain-1' })",
  exampleOpts: { x: 0, y: 0, w: 1920, h: 1080, count: 70, t: 0.5, seed: 'rain-1' },
  usedBy: ['S28', 'S29', 'S30', 'S33', 'S36'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 0 : o.x, y = o.y === undefined ? 0 : o.y, w = o.w || W, h = o.h || H;
    const n = Math.round((o.count || 70) * (o.amount === undefined ? 1 : clamp(o.amount))), t = o.t || 0, rng = makeRng(o.seed || 'rain'), wind = o.wind === undefined ? -0.22 : o.wind;
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.7 : o.alpha); ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const bx = x + rng() * w, sp = rng.range(0.9, 1.6), ph = rng(), len = rng.range(22, 54);
      const u = ((t * sp + ph) % 1), py = y + u * h, px = bx + u * h * wind;
      ctx.strokeStyle = rgba('#DCE8E2', 0.35 + 0.3 * rng()); ctx.lineWidth = rng.range(1.6, 3.4);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + len * wind, py + len); ctx.stroke();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.cloudShadow', name: 'Drifting cloud shadow', type: 'effect',
  description: 'Soft dark cloud shadow bands drifting across the ground to keep the frame alive without frozen holds.',
  settings: ['x', 'y', 'w', 'h', 'count', 't', 't0', 't1', 'speed', 'alpha', 'color'],
  example: "drawAsset(ctx, 'effect.cloudShadow', { x: 0, y: 380, w: 1920, h: 600, count: 3, t, speed: 90, alpha: 0.16 })",
  exampleOpts: { x: 0, y: 380, w: 1920, h: 620, count: 3, t: 0.5, speed: 90, alpha: 0.18 },
  usedBy: ['S41', 'S42', 'S50', 'S51', 'S56', 'S100', 'S133', 'S134'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 0 : o.x, y = o.y === undefined ? 380 : o.y, w = o.w || W, h = o.h || 620;
    const n = o.count || 3, t = o.t || 0, sp = o.speed || 90, col = o.color || '#141008';
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.16 : o.alpha);
    for (let i = 0; i < n; i++) {
      const sx = x + (((t - (o.t0 || 0)) * sp + i * (w / n) * 1.4) % (w + 900)) - 450, sy = y + h * (0.2 + 0.3 * ((i * 7) % 3) / 2);
      const rx = 420 + (i % 2) * 120;
      const g = ctx.createRadialGradient(sx, sy, 40, sx, sy, rx);
      g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(0.6, rgba(col, 0.5)); g.addColorStop(1, rgba(col, 0));
      ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.55); ctx.translate(-sx, -sy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, rx, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.lightRays', name: 'Sun shafts / light rays', type: 'effect',
  description: 'Raking warm sun shafts through leaves or fence slats, shimmering slowly; additive soft planes.',
  settings: ['x', 'y', 'w', 'h', 'count', 't', 'seed', 'angle', 'color', 'alpha'],
  example: "drawAsset(ctx, 'effect.lightRays', { x: 1200, y: 0, w: 700, h: 900, count: 5, t, angle: 0.5 })",
  exampleOpts: { x: 1100, y: 0, w: 820, h: 1000, count: 6, t: 0.5, angle: 0.55 },
  usedBy: ['S01', 'S04', 'S07', 'S23', 'S41', 'S50', 'S150'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 1100 : o.x, y = o.y === undefined ? 0 : o.y, w = o.w || 820, h = o.h || 1000;
    const n = o.count || 5, t = o.t || 0, ang = o.angle === undefined ? 0.55 : o.angle, col = o.color || PAL.goldPale;
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.5 : o.alpha); ctx.translate(x, y); ctx.rotate(ang);
    for (let i = 0; i < n; i++) {
      const sx = (i / n) * w * 1.1, sw = 34 + (i % 3) * 18 + 10 * Math.sin(TAU * 0.22 * t + i);
      const g = ctx.createLinearGradient(sx, 0, sx + sw, 0);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, 0.4)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + sw, 0); ctx.lineTo(sx + sw + h * 0.4, h); ctx.lineTo(sx + h * 0.4, h); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.bubbles', name: 'Bubbles / rising air', type: 'effect',
  description: 'Rising bubbles from a submerged nest or water surface; seeded sizes, wobble and pop.',
  settings: ['x', 'y', 'w', 'h', 'count', 't', 'seed', 'alpha', 'color'],
  example: "drawAsset(ctx, 'effect.bubbles', { x: 600, y: 520, w: 720, h: 380, count: 18, t, seed: 'bubbles-1' })",
  exampleOpts: { x: 600, y: 460, w: 720, h: 420, count: 20, t: 0.6, seed: 'bubbles-1' },
  usedBy: ['S29', 'S30'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 600 : o.x, y = o.y === undefined ? 460 : o.y, w = o.w || 720, h = o.h || 420;
    const n = o.count || 18, t = o.t || 0, rng = makeRng(o.seed || 'bubbles');
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.8 : o.alpha);
    for (let i = 0; i < n; i++) {
      const bx = x + rng() * w, sp = rng.range(0.25, 0.6), ph = rng(), r = rng.range(5, 15);
      const u = (t * sp + ph) % 1, py = y + h - u * h, px = bx + Math.sin(TAU * (u * 2 + ph)) * 14;
      ctx.strokeStyle = rgba(o.color || '#DCE8E2', 0.75 * (1 - u * 0.5)); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(px, py, r * (0.7 + u * 0.4), 0, TAU); ctx.stroke();
      ctx.fillStyle = rgba(PAL.white, 0.4); ctx.beginPath(); ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.22, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.ripples', name: 'Concentric water ripples', type: 'effect',
  description: 'Expanding concentric ripple rings on water with refraction highlights; progress/loop driven.',
  settings: ['x', 'y', 'r0', 'r1', 'count', 't', 'alpha', 'color', 'width'],
  example: "drawAsset(ctx, 'effect.ripples', { x: 960, y: 560, r0: 30, r1: 300, count: 3, t })",
  exampleOpts: { x: 960, y: 560, r0: 30, r1: 320, count: 3, t: 0.6 },
  usedBy: ['S02', 'S33', 'S34', 'S35', 'S36', 'S151'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 560 : o.y, r0 = o.r0 || 30, r1 = o.r1 || 300;
    const n = o.count || 3, t = o.t || 0, col = o.color || '#DCE8E2', w = o.width || 4;
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.75 : o.alpha);
    for (let k = 0; k < n; k++) {
      const u = ((t * 0.32 + k / n) % 1), r = lerp(r0, r1, easeOutCubic(u));
      ctx.strokeStyle = rgba(col, 0.65 * (1 - u)); ctx.lineWidth = w * (1 - u * 0.5);
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.42, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba(PAL.goldPale, 0.35 * (1 - u)); ctx.lineWidth = w * 0.6;
      ctx.beginPath(); ctx.ellipse(x - r * 0.04, y - r * 0.03, r * 0.72, r * 0.3, 0, Math.PI * 1.05, Math.PI * 1.8); ctx.stroke();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.splash', name: 'Crown splash + droplets', type: 'effect',
  description: 'Crown splash with rising droplets and falling droplets at a water impact point; progress driven 0..1.',
  settings: ['x', 'y', 'scale', 'progress', 'alpha', 'color'],
  example: "drawAsset(ctx, 'effect.splash', { x: 960, y: 620, scale: 1.4, progress: 0.4 })",
  exampleOpts: { x: 960, y: 600, scale: 1.8, progress: 0.42 },
  usedBy: ['S02'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 600 : o.y, s = o.scale === undefined ? 1.4 : o.scale, p = o.progress === undefined ? 0.4 : clamp(o.progress);
    const rise = Math.sin(Math.PI * clamp(p / 0.7, 0, 1)), fall = smoothstep(0.55, 1, p);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= (o.alpha === undefined ? 0.9 : o.alpha);
    // crown sheet
    ctx.fillStyle = rgba('#DCE8E2', 0.55 * (1 - fall));
    ctx.beginPath(); ctx.moveTo(-88, 0); ctx.quadraticCurveTo(-66 - 20 * rise, -88 * rise, -30, -10); ctx.quadraticCurveTo(-8, -120 * rise, 0, -14); ctx.quadraticCurveTo(16, -110 * rise, 38, -8); ctx.quadraticCurveTo(62 + 18 * rise, -78 * rise, 92, 0); ctx.quadraticCurveTo(40, 16, 0, 16); ctx.quadraticCurveTo(-40, 16, -88, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(PAL.white, 0.7 * (1 - fall)); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 4, 70 + 80 * rise, 18 + 16 * rise, 0, 0, TAU); ctx.stroke();
    // droplets
    const rng = makeRng('splash');
    for (let i = 0; i < 14; i++) {
      const ang = rng.range(-2.4, -0.75), v = rng.range(90, 200), px = Math.cos(ang) * v * p * 1.4, py = Math.sin(ang) * v * p * 1.3 + 260 * fall * p;
      const r = rng.range(4, 10);
      ctx.fillStyle = rgba('#EAF4F0', 0.8); ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(PAL.white, 0.7); ctx.beginPath(); ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.dust', name: 'Dust puffs at footsteps', type: 'effect',
  description: 'Low dust puffs rolling from footsteps and scuffles, seeded and looping with absolute time.',
  settings: ['x', 'y', 'w', 'count', 't', 'seed', 'alpha', 'color', 'scale'],
  example: "drawAsset(ctx, 'effect.dust', { x: 500, y: 820, w: 900, count: 8, t, seed: 'dust-1' })",
  exampleOpts: { x: 380, y: 800, w: 1160, count: 10, t: 0.6, seed: 'dust-1' },
  usedBy: ['S03', 'S04', 'S06', 'S07', 'S15', 'S21', 'S46', 'S77', 'S78', 'S81', 'S93'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 380 : o.x, y = o.y === undefined ? 800 : o.y, w = o.w || 1160;
    const n = o.count || 9, t = o.t || 0, rng = makeRng(o.seed || 'dust'), col = o.color || '#C9A76B', sc = o.scale || 1;
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.85 : o.alpha);
    for (let i = 0; i < n; i++) {
      const bx = x + rng() * w, sp = rng.range(0.3, 0.7), ph = rng(), r = rng.range(28, 62) * sc;
      const u = (t * sp + ph) % 1, px = bx + Math.sin(TAU * 0.4 * t + i) * 18, py = y - u * 26 * sc, a = Math.sin(Math.PI * u);
      const g = ctx.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, rgba(col, 0.34 * a)); g.addColorStop(0.6, rgba(col, 0.16 * a)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.55, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.floodWash', name: 'Rising flood water', type: 'effect',
  description: 'Rising turbid water plane with surface line, caustic streaks, floating debris and a wet edge that climbs with progress.',
  settings: ['yTop', 'progress', 't', 'alpha', 'color', 'debris', 'seed'],
  example: "drawAsset(ctx, 'effect.floodWash', { yTop: 720, progress: 0.4, t })",
  exampleOpts: { yTop: 660, progress: 0.45, t: 0.6, debris: 10 },
  usedBy: ['S28', 'S29', 'S30', 'S33', 'S36'],
  render: (ctx, o) => {
    const p = o.progress === undefined ? 0.4 : clamp(o.progress), yTop = lerp(H, o.yTop === undefined ? 640 : o.yTop, easeInOut(clamp(p * 1.1, 0, 1)));
    const t = o.t || 0, rng = makeRng(o.seed || 'flood');
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.9 : o.alpha);
    const g = ctx.createLinearGradient(0, yTop, 0, H);
    g.addColorStop(0, 'rgba(76,126,122,0.88)'); g.addColorStop(0.35, 'rgba(47,96,104,0.9)'); g.addColorStop(1, 'rgba(18,56,64,0.94)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, yTop);
    for (let x = 0; x <= W; x += 60) ctx.lineTo(x, yTop + Math.sin(x * 0.012 + t * 1.6) * 8 + Math.sin(x * 0.031 - t * 0.9) * 4);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    // surface highlights
    for (let i = 0; i < 16; i++) {
      const hx = 60 + i * 120 + 30 * Math.sin(t * 0.8 + i), hy = yTop + 12 + Math.sin(t * 1.3 + i * 1.7) * 8;
      ctx.strokeStyle = rgba('#DCE8E2', 0.4); ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx - 34, hy); ctx.quadraticCurveTo(hx, hy - 8, hx + 34, hy); ctx.stroke();
    }
    // caustic bands below surface
    for (let i = 0; i < 12; i++) {
      const cy = yTop + 40 + i * 32, cx = ((i * 221 + t * 34) % (W + 200)) - 100;
      ctx.strokeStyle = rgba('#BFE0DC', 0.16); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 70, cy - 10, cx + 140, cy); ctx.stroke();
    }
    // floating debris
    for (let i = 0; i < (o.debris === undefined ? 10 : o.debris); i++) {
      const dx = rng.range(40, W - 40), dy = yTop + 24 + rng() * Math.max(40, H - yTop - 30);
      ctx.save(); ctx.translate(dx + 14 * Math.sin(t * 0.5 + i), dy + 6 * Math.sin(t * 0.8 + i * 2)); ctx.rotate(rng.range(-0.5, 0.5) + 0.1 * Math.sin(t + i));
      ctx.fillStyle = i % 2 ? rgba(PAL.leafDark, 0.9) : rgba(PAL.clay, 0.85); ctx.beginPath(); ctx.ellipse(0, 0, 18, 7, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.heatShimmer', name: 'Heat shimmer over dry ground', type: 'effect',
  description: 'Wavy heat-haze bands rising from sunlit dry ground, low amplitude so labels stay sharp.',
  settings: ['x', 'y', 'w', 'h', 't', 'alpha', 'count'],
  example: "drawAsset(ctx, 'effect.heatShimmer', { x: 0, y: 720, w: 1920, h: 240, t })",
  exampleOpts: { x: 0, y: 700, w: 1920, h: 260, t: 0.5 },
  usedBy: ['S41', 'S42', 'S133'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 0 : o.x, y = o.y === undefined ? 700 : o.y, w = o.w || W, h = o.h || 260;
    const n = o.count || 7, t = o.t || 0;
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.2 : o.alpha);
    for (let i = 0; i < n; i++) {
      const yy = y + (i / n) * h;
      ctx.strokeStyle = rgba(PAL.white, 0.5); ctx.lineWidth = 6;
      ctx.beginPath();
      for (let xx = x; xx <= x + w; xx += 40) { const wy = yy + Math.sin(xx * 0.01 + t * 1.8 + i) * 7 + Math.sin(xx * 0.023 - t * 1.1) * 3; xx === x ? ctx.moveTo(xx, wy) : ctx.lineTo(xx, wy); }
      ctx.stroke();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.dayNight', name: 'Day to dusk light shift', type: 'effect',
  description: 'Multiply tint and warm/cool wash that shifts morning to evening over progress; keeps all labels readable.',
  settings: ['progress', 'alpha', 'from', 'to', 'tintMode'],
  example: "drawAsset(ctx, 'effect.dayNight', { progress: 0.5 })",
  exampleOpts: { progress: 0.55 },
  usedBy: ['S18', 'S22', 'S99', 'S100', 'S101', 'S150', 'S151'],
  render: (ctx, o) => {
    const p = clamp(o.progress === undefined ? 0.5 : o.progress);
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.5 : o.alpha);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const a = rgba('#FFBC53', 0.35 * (1 - p)), b = rgba('#0D2930', 0.55 * p), c = rgba('#164049', 0.4 * p);
    g.addColorStop(0, p < 0.5 ? rgba('#FFBC53', 0.35 * (1 - p)) : rgba('#BD5933', 0.45 * p));
    g.addColorStop(0.55, b); g.addColorStop(1, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.windGrass', name: 'Wind in grass tips (animated overlay)', type: 'effect',
  description: 'Swaying foreground grass blade tips that bend with wind; used over static cached terrain to add living motion.',
  settings: ['x', 'y', 'w', 'count', 't', 'seed', 'alpha', 'color', 'height'],
  example: "drawAsset(ctx, 'effect.windGrass', { x: 80, y: 1040, w: 1760, count: 24, t, seed: 'wind-1' })",
  exampleOpts: { x: 60, y: 1050, w: 1800, count: 26, t: 0.6, seed: 'wind-1' },
  usedBy: ['S01', 'S08', 'S23', 'S41', 'S50', 'S51', 'S56', 'S150', 'S151'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 60 : o.x, y = o.y === undefined ? 1050 : o.y, w = o.w || 1800, n = o.count || 24, t = o.t || 0, rng = makeRng(o.seed || 'wind');
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.85 : o.alpha); ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const bx = x + rng() * w, hgt = (o.height || 150) * rng.range(0.6, 1.2), lean = Math.sin(TAU * 0.35 * t + i * 0.7) * 34 + Math.sin(TAU * 0.9 * t + i) * 10;
      ctx.strokeStyle = i % 3 === 0 ? (o.color || PAL.leafLight) : i % 3 === 1 ? PAL.leaf : PAL.leafDark; ctx.lineWidth = rng.range(5, 10);
      ctx.beginPath(); ctx.moveTo(bx, y); ctx.quadraticCurveTo(bx + lean * 0.4, y - hgt * 0.6, bx + lean, y - hgt); ctx.stroke();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.chemicalPlume', name: 'Alarm pheromone / chemical plume', type: 'effect',
  description: 'Amber explanatory plume of drifting droplets and expanding rings released into the air from a point; marked conceptual.',
  settings: ['x', 'y', 'len', 'count', 't', 'alpha', 'color', 'angle'],
  example: "drawAsset(ctx, 'effect.chemicalPlume', { x: 960, y: 520, len: 420, count: 16, t })",
  exampleOpts: { x: 700, y: 560, len: 480, count: 18, t: 0.6, angle: -0.2 },
  usedBy: ['S61', 'S62', 'S78', 'S79', 'S80'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 700 : o.x, y = o.y === undefined ? 560 : o.y, len = o.len || 420, n = o.count || 16, t = o.t || 0, col = o.color || PAL.overlayAmber, ang = o.angle === undefined ? -0.2 : o.angle;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha *= (o.alpha === undefined ? 0.9 : o.alpha);
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.35 + i / 4) % 1), r = 26 + u * 120;
      ctx.strokeStyle = rgba(col, 0.5 * (1 - u)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      const u = ((t * 0.5 + i / n) % 1), px = u * len, py = Math.sin(TAU * 0.7 * t + i * 1.9) * 30 * u, r = 5 + u * 9;
      ctx.fillStyle = rgba(col, 0.6 * (1 - u * 0.6)); ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(PAL.goldPale, 0.65 * (1 - u)); ctx.beginPath(); ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.34, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.driftParticles', name: 'Drifting particles (air / spores)', type: 'effect',
  description: 'Slow drifting pale particles across the whole frame for atmosphere; deterministic seeds and absolute time.',
  settings: ['x', 'y', 'w', 'h', 'count', 't', 'seed', 'color', 'alpha', 'speed'],
  example: "drawAsset(ctx, 'effect.driftParticles', { x: 0, y: 0, w: 1920, h: 1080, count: 26, t, seed: 'drift-1' })",
  exampleOpts: { x: 80, y: 80, w: 1760, h: 920, count: 30, t: 0.5, seed: 'drift-1' },
  usedBy: ['S23', 'S49', 'S50', 'S51', 'S58', 'S114', 'S117'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 80 : o.x, y = o.y === undefined ? 80 : o.y, w = o.w || 1760, h = o.h || 920;
    const n = o.count || 26, t = o.t || 0, rng = makeRng(o.seed || 'drift'), sp = o.speed || 14;
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.55 : o.alpha);
    for (let i = 0; i < n; i++) {
      const bx = x + rng() * w, by = y + rng() * h, ph = rng() * TAU, r = rng.range(1.6, 4.6);
      const px = x + (((bx - x + t * sp * (0.4 + rng()) + Math.sin(TAU * 0.2 * t + ph) * 30) % w) + w) % w;
      const py = y + (((by - y + t * sp * 0.4 + Math.cos(TAU * 0.17 * t + ph) * 20) % h) + h) % h;
      ctx.fillStyle = rgba(o.color || PAL.goldPale, 0.4 + 0.3 * Math.sin(TAU * 0.5 * t + ph)); ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.contactShadow', name: 'Contact shadow', type: 'effect',
  description: 'Soft ellipsoid contact shadow under an actor or prop, offset opposite the sun.',
  settings: ['x', 'y', 'rx', 'ry', 'alpha', 'color', 'rot'],
  example: "drawAsset(ctx, 'effect.contactShadow', { x: 960, y: 820, rx: 120, ry: 26, alpha: 0.35 })",
  exampleOpts: { x: 960, y: 820, rx: 160, ry: 34, alpha: 0.4 },
  usedBy: ['S01', 'S04', 'S23', 'S41', 'S45', 'S50', 'S52', 'S133', 'S150'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 820 : o.y, rx = o.rx || 140, ry = o.ry || 30;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.globalAlpha *= (o.alpha === undefined ? 0.35 : o.alpha);
    const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    const col = o.color || '#0A0E0C';
    g.addColorStop(0, rgba(col, 0.8)); g.addColorStop(0.6, rgba(col, 0.45)); g.addColorStop(1, rgba(col, 0));
    ctx.scale(1, ry / rx); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'effect.grain', name: 'Paper grain overlay', type: 'effect', countsAsDetail: false,
  description: 'Paper grain and fibre overlay tile applied at low alpha over the frame for the field-notebook look.',
  settings: ['alpha', 'op', 'seed'],
  example: "drawAsset(ctx, 'effect.grain', { alpha: 0.16 })",
  exampleOpts: { alpha: 0.16 },
  usedBy: ['S01', 'S08', 'S23', 'S41', 'S47', 'S50', 'S57', 'S58', 'S95', 'S133'],
  render: (ctx, o) => {
    // Use a small procedural pattern tile built once per module and repeated across the frame.
    if (!grainTile) grainTile = makeGrainTile(require('@napi-rs/canvas').createCanvas, 512, 7);
    const pat = ctx.createPattern(grainTile, 'repeat');
    ctx.save(); ctx.globalAlpha *= (o.alpha === undefined ? 0.16 : o.alpha); ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
});
let grainTile = null;

module.exports = {};
