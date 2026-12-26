'use strict';
// Shared scene helpers used by every final scene renderer.
const { C, rgba, roundRect, linear } = require('./theme');
const { TAU, clamp, lerp, easeInOutCubic, easeOutCubic, easeInOutSine, makeRng } = require('./motion');
const { FinalAnt, drawFallenAnt } = require('./ant');
const sets = require('./sets');
const { drawLabels } = require('./type');

const antCache = new Map();
function getAnt(seed, variant = 'argentine', caste = 'worker') {
  const key = seed + '|' + variant + '|' + caste;
  let a = antCache.get(key);
  if (!a) { a = new FinalAnt({ seed, variant, caste }); antCache.set(key, a); }
  return a;
}

// Draw one ant with shared defaults.
function ant(ctx, x, groundY, scale, dir, o = {}) {
  const seed = o.seed === undefined ? 1 : o.seed;
  const species = o.species || o.variant || 'argentine';
  const caste = o.caste || (species === 'queen' ? 'queen' : 'worker');
  const a = o.rig || getAnt(seed, o.variant || species, caste);
  a.draw(ctx, {
    x, groundY, scale, dir: dir === undefined ? 1 : dir, t: o.t ?? 0, dist: o.dist ?? 0,
    species, caste, pose: o.pose || {}, carry: o.carry, missingLegs: o.missingLegs,
    alpha: o.alpha === undefined ? 1 : o.alpha, shadow: o.shadow, walking: o.walking === undefined ? 1 : o.walking,
    stride: o.stride, gaitScale: o.gaitScale, footShadow: o.footShadow,
  });
}
function fallen(ctx, x, y, scale, o = {}) {
  drawFallenAnt(ctx, { x, y, scale, rot: o.rot ?? 0.15, species: o.species || 'argentine', alpha: o.alpha ?? 1, simple: o.simple, shadow: o.shadow, size: o.size });
}

// Walk a worker along x with planted feet (gait dist follows world travel).
function walkingAnt(ctx, x0, x1, p, groundY, scale, dir, o = {}) {
  const e = o.linear ? clamp(p) : easeInOutSine(clamp(p));
  const x = lerp(x0, x1, e);
  const dist = Math.abs(x - x0) / Math.max(0.3, scale);
  return ant(ctx, x, groundY, scale, dir, { ...o, dist: dist + (o.dist0 || 0) });
}

function withCamera(ctx, z, tx, ty, fn) {
  ctx.save();
  const cx = 960, cy = 540;
  ctx.translate(cx + (tx || 0), cy + (ty || 0));
  ctx.scale(z, z);
  ctx.translate(-cx, -cy);
  try { fn(); } finally { ctx.restore(); }
}

function dashedPath(ctx, pts, progress, color = C.cyan, width = 5, dash = [16, 12], t = 0, glow = true) {
  if (progress <= 0) return;
  let total = 0; const lens = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); total += l; }
  let remain = total * clamp(progress);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const trace = () => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const l = lens[i - 1];
      if (remain >= l) { ctx.lineTo(pts[i][0], pts[i][1]); remain -= l; }
      else { const u = remain / (l || 1); ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)); break; }
    }
  };
  if (glow) { ctx.strokeStyle = rgba(color, 0.18); ctx.lineWidth = width + 12; trace(); ctx.stroke(); }
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.lineDashOffset = -(t * 28); trace(); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = rgba(C.white, 0.45); ctx.lineWidth = Math.max(1.5, width * 0.28); trace(); ctx.stroke();
  ctx.restore();
}

function borderLine(ctx, x, y0, y1, progress, opts = {}) {
  const col = opts.color || C.cyan;
  const top = y0, bottom = lerp(y0, y1, clamp(progress));
  ctx.save();
  ctx.strokeStyle = rgba(C.petrolDeep, 0.55); ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, y0 - 22); ctx.lineTo(x, bottom + 22); ctx.stroke();
  ctx.strokeStyle = rgba(col, 0.22); ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, bottom); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.setLineDash([18, 12]); ctx.lineDashOffset = -((opts.t || 0) * 30); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, bottom); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = rgba(C.white, 0.55); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, bottom); ctx.stroke();
  for (let yy = y0 + 30; yy < bottom; yy += 74) {
    ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 17, yy - 9); ctx.lineTo(x + 17, yy + 9); ctx.stroke();
  }
  ctx.restore();
}

function arrow(ctx, x0, y0, x1, y1, color, progress = 1, width = 42) {
  const p = clamp(progress);
  if (p <= 0.01) return;
  const ex = lerp(x0, x1, p), ey = lerp(y0, y1, p);
  const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0) * p;
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(a);
  const head = Math.min(width * 1.35, len * 0.6);
  ctx.fillStyle = rgba(color, 0.25); ctx.beginPath(); ctx.moveTo(-10, -width * 0.85); ctx.lineTo(len - head, -width * 0.85); ctx.lineTo(len - head, -width * 1.35); ctx.lineTo(len + 16, 0); ctx.lineTo(len - head, width * 1.35); ctx.lineTo(len - head, width * 0.85); ctx.lineTo(-10, width * 0.85); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(0, -width / 2, 0, width / 2);
  g.addColorStop(0, color); g.addColorStop(0.5, rgba(color, 0.92)); g.addColorStop(1, rgba(color, 0.65));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -width / 2); ctx.lineTo(len - head, -width / 2); ctx.lineTo(len - head, -width * 0.95); ctx.lineTo(len, 0); ctx.lineTo(len - head, width * 0.95); ctx.lineTo(len - head, width / 2); ctx.lineTo(0, width / 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(C.ink, 0.55); ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = rgba(C.white, 0.38); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(14, -width * 0.26); ctx.lineTo(len - head - 16, -width * 0.26); ctx.stroke();
  ctx.restore();
}

// Curated fallen-worker heap: layered, spaced bodies with clear silhouettes.
function fallenHeap(ctx, cx, baseY, t, count = 18, spread = 280, o = {}) {
  const rng = makeRng('heap' + (o.seed || 1) + count);
  ctx.save();
  // soft dark base mound
  const g = ctx.createRadialGradient(cx, baseY + 10, 20, cx, baseY + 20, spread * 1.25);
  g.addColorStop(0, 'rgba(22,12,8,0.58)'); g.addColorStop(0.6, 'rgba(28,16,10,0.3)'); g.addColorStop(1, 'rgba(20,12,8,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, baseY + 14, spread * 1.2, 60, 0, 0, TAU); ctx.fill();
  for (let layer = 0; layer < 3; layer++) {
    const n = Math.max(2, Math.round(count * [0.42, 0.34, 0.24][layer]));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const dx = (u - 0.5) * spread * (layer === 0 ? 1.2 : layer === 1 ? 0.95 : 0.62) + rng.range(-18, 18);
      const dy = -layer * 24 - rng.range(0, 12);
      fallen(ctx, cx + dx, baseY + dy, 0.95 + rng.range(-0.12, 0.12) + layer * 0.04, {
        rot: (rng.chance(0.5) ? 1 : -1) * rng.range(0.05, 0.5) + (layer === 2 && rng.chance(0.3) ? 0.8 : 0),
        species: o.species || (rng.chance(0.75) ? 'argentine' : 'native'), simple: false, shadow: false,
      });
    }
  }
  ctx.restore();
}

// Toppling worker: stands, tips and lands as a fallen worker.
function topplingAnt(ctx, x, groundY, scale, dir, p, o = {}) {
  if (p <= 0) return ant(ctx, x, groundY, scale, dir, { ...o, pose: { ...(o.pose || {}), rear: 0.15, fight: 0.4 } });
  const e = easeInOutCubic(clamp(p));
  if (e < 0.72) {
    const u = e / 0.72;
    ctx.save(); ctx.translate(x, groundY); ctx.rotate(dir * u * 1.0); ctx.translate(-x, -groundY);
    ant(ctx, x, groundY, scale, dir, { ...o, pose: { ...(o.pose || {}), rear: 0.2 + u * 0.6, mandible: 0.6, fight: 0.5, lift: 6 } });
    ctx.restore();
  } else {
    fallen(ctx, x - dir * 16 * scale, groundY - 6, scale * 0.98, { rot: dir * (0.25 + 0.15 * Math.sin(x)) + Math.PI * 0.08, species: o.species || o.variant || 'argentine', alpha: 0.96 });
  }
}

function dustMotes(ctx, t, x, y, count = 8, seed = 'dust', alpha = 0.5, col = '#E6CBA0') {
  const rng = makeRng(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const px = x + rng.range(-50, 50) + Math.sin(t * 0.9 + i) * 28, py = y - ((t * rng.range(8, 26) + i * 13) % 80);
    const r = rng.range(12, 34) * (0.5 + 0.5 * Math.sin(t * 1.2 + i));
    const g = ctx.createRadialGradient(px, py, 1, px, py, r);
    g.addColorStop(0, rgba(col, alpha * 0.6)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
  return count;
}

// Background texture + foreground motes for diagram/specimen/split scenes; guarantees
// counted background and foreground detail families and adds cinematic atmosphere.
function ambientDetails(ctx, t, opts = {}) {
  const { seed = 'amb', paper = false, dark = true, motes = 64 } = opts;
  const rng = makeRng('ambient' + seed);
  let bg = 0, fg = 0;
  ctx.save();
  // 60 low-alpha ruled / hatch / technical marks in the background plane
  for (let i = 0; i < 60; i++) {
    const x = rng.range(-40, 1960), y = rng.range(0, 1080);
    if (i < 30) {
      ctx.strokeStyle = paper ? rgba('#3C514C', rng.range(0.05, 0.1)) : rgba(C.cyan, rng.range(0.03, 0.085));
      ctx.lineWidth = rng.range(1, 2.4);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rng.range(60, 190), y - rng.range(10, 30)); ctx.stroke();
    } else if (i < 46) {
      ctx.strokeStyle = paper ? rgba('#3C514C', 0.08) : rgba(C.cyanSoft, 0.07); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, rng.range(10, 46), 0, TAU); ctx.stroke();
    } else {
      ctx.fillStyle = paper ? rgba('#3C514C', 0.1) : rgba(C.cyan, 0.12);
      ctx.beginPath(); ctx.arc(x, y, rng.range(1, 2.6), 0, TAU); ctx.fill();
    }
    bg++;
  }
  ctx.restore();
  fg += sets.motes(ctx, t, motes, { x: 40, y: 30, w: 1840, h: 1020, alpha: paper ? 0.25 : 0.42, color: paper ? '#6D5C3E' : '#D7F5EB', seed: 'amb-motes-' + seed, minR: 1.3, maxR: 3.4 });
  return { bg, fg };
}

function mapAmbient(ctx, t, seed = 'map', palette = 'dark') {
  const rng = makeRng('mapamb' + seed);
  let fg = 0;
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const x = rng.range(60, 1860), y = rng.range(90, 1000);
    ctx.strokeStyle = rgba(C.cyanSoft, rng.range(0.05, 0.13)); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 18, y - 8, x + 36, y); ctx.quadraticCurveTo(x + 54, y + 8, x + 72, y); ctx.stroke(); fg++;
  }
  for (let i = 0; i < 18; i++) {
    const x = rng.range(80, 1840), y = rng.range(80, 1000);
    ctx.fillStyle = rgba(C.cyan, 0.2); ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill(); fg++;
  }
  fg += sets.motes(ctx, t, 24, { x: 70, y: 70, w: 1780, h: 940, alpha: palette === 'paper' ? 0.25 : 0.36, color: '#D7F5EB', seed: 'map-motes-' + seed });
  ctx.restore();
  return { fg };
}

// Seven-segment geometric odometer (numbers as drawn shapes, not raw font text).
function odometer(ctx, x, y, w, h, text, opts = {}) {
  const chars = String(text).split('');
  const n = chars.length, pad = 10, gap = 8;
  const dw = (w - pad * 2 - (n - 1) * gap) / n;
  const col = opts.color || C.amber;
  ctx.save();
  if (opts.panel !== false) {
    roundRect(ctx, x, y, w, h, 18); ctx.fillStyle = 'rgba(4,17,21,0.92)'; ctx.fill();
    ctx.strokeStyle = rgba(col, 0.55); ctx.lineWidth = 3; ctx.stroke();
  }
  for (let i = 0; i < n; i++) {
    const ch = chars[i];
    const dx = x + pad + i * (dw + gap);
    roundRect(ctx, dx, y + pad, dw, h - pad * 2, 10); ctx.fillStyle = 'rgba(3,12,15,0.88)'; ctx.fill();
    ctx.strokeStyle = rgba(col, 0.22); ctx.lineWidth = 2; ctx.stroke();
    if (ch === ',' || ch === '.') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(dx + dw / 2, y + h - 26, Math.max(4, dw * 0.1), 0, TAU); ctx.fill(); continue; }
    const d = parseInt(ch, 10) || 0;
    const segs = { 0: [1, 1, 1, 1, 1, 1, 0], 1: [0, 1, 1, 0, 0, 0, 0], 2: [1, 1, 0, 1, 1, 0, 1], 3: [1, 1, 1, 1, 0, 0, 1], 4: [0, 1, 1, 0, 0, 1, 1], 5: [1, 0, 1, 1, 0, 1, 1], 6: [1, 0, 1, 1, 1, 1, 1], 7: [1, 1, 1, 0, 0, 0, 0], 8: [1, 1, 1, 1, 1, 1, 1], 9: [1, 1, 1, 1, 0, 1, 1] }[d];
    const sx = dx + dw * 0.18, sy = y + pad + (h - pad * 2) * 0.12, sw = dw * 0.64, sh = (h - pad * 2) * 0.76, th = Math.max(6, Math.min(14, dw * 0.14));
    const rects = [[sx, sy, sw, th], [sx + sw - th, sy + 4, th, sh / 2 - 5], [sx + sw - th, sy + sh / 2 + 2, th, sh / 2 - 5], [sx, sy + sh - th, sw, th], [sx, sy + sh / 2 + 2, th, sh / 2 - 5], [sx, sy + 4, th, sh / 2 - 5], [sx, sy + sh / 2 - th / 2, sw, th]];
    for (let k = 0; k < 7; k++) { ctx.fillStyle = segs[k] ? col : rgba(col, 0.1); ctx.fillRect(rects[k][0], rects[k][1], rects[k][2], rects[k][3]); }
  }
  ctx.restore();
}

// Small barcode strip as graphic (no text).
function barcodeStrip(ctx, x, y, w, h, opts = {}) {
  const rng = makeRng('bc' + (opts.seed || 3));
  const col = opts.color || '#F4E4C2';
  ctx.save();
  if (opts.card !== false) { roundRect(ctx, x - 18, y - 16, w + 36, h + 32, 12); ctx.fillStyle = 'rgba(10,30,35,0.88)'; ctx.fill(); ctx.strokeStyle = rgba(opts.accent || C.cyan, 0.6); ctx.lineWidth = 2.5; ctx.stroke(); }
  let px = x;
  const shifted = opts.shifted || 0;
  for (let i = 0; i < 48 && px < x + w; i++) {
    const bw = rng.pick([3, 5, 7, 9]) * (w / 520), gap = rng.pick([3, 5, 7]) * (w / 520);
    let bh = h * (i % 7 === 0 ? 0.86 : 1);
    let ox = 0;
    if (shifted && (i === 15 || i === 26 || i === 31)) bh *= 0.52;
    if (shifted && i >= 30) ox = w * 0.04;
    ctx.fillStyle = (shifted && (i === 15 || i === 26 || i === 31)) ? C.amber : col;
    ctx.fillRect(clamp(px + ox, x, x + w - bw), y + (h - bh), bw, bh);
    px += bw + gap;
  }
  ctx.restore();
}

module.exports = {
  getAnt, ant, fallen, walkingAnt, withCamera, dashedPath, borderLine, arrow, fallenHeap, topplingAnt,
  dustMotes, ambientDetails, mapAmbient, odometer, barcodeStrip, sets, FinalAnt, drawFallenAnt,
};
