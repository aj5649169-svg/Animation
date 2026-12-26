'use strict';
// Layered environments for the final film. Every set has a background plane, a mid plane,
// an action plane and foreground silhouettes, with directional warm light, contact shade,
// texture and counted detail families (background and foreground).
const { C, rgba, mix, roundRect, linear, radial, drawGrain, drawVignette, drawLightShafts, star4 } = require('./theme');
const { TAU, clamp, lerp, makeRng, easeInOutCubic, easeOutCubic, pulse } = require('./motion');

const COUNTS = {};
function counts(name, bg, fg) { COUNTS[name] = { bg, fg }; return { bg, fg }; }

function poly(ctx, pts, fill, stroke, lw) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
}
function ellipse(ctx, x, y, rx, ry, rot, fill, stroke, lw) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
}

function grassBlade(ctx, x, y, h, lean, w, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  const tipX = x + lean, tipY = y - h;
  const c1x = x + lean * 0.25, c1y = y - h * 0.55;
  const g = ctx.createLinearGradient(x, y, tipX, tipY);
  g.addColorStop(0, mix(color, '#1E3D2A', 0.42)); g.addColorStop(0.65, color); g.addColorStop(1, mix(color, '#D8DFA4', 0.24));
  ctx.strokeStyle = g; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(c1x + lean * 0.15, c1y, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = rgba('#D7E6AC', 0.22); ctx.lineWidth = Math.max(0.8, w * 0.28);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(c1x, c1y, tipX, tipY); ctx.stroke();
  ctx.restore();
}

function pebble(ctx, x, y, rx, ry, rot, seed = 1) {
  const rng = makeRng('pebble' + seed + x + y);
  const base = ['#9B9483', '#B5A58C', '#7E827A', '#C2B196', '#8D7864'][Math.floor(rng.next() * 5)];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  ctx.fillStyle = 'rgba(8,14,12,0.25)'; ctx.beginPath(); ctx.ellipse(2, ry * 0.55, rx * 1.02, ry * 0.62, 0, 0, TAU); ctx.fill();
  const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
  g.addColorStop(0, mix(base, '#FFFFFF', 0.25)); g.addColorStop(0.5, base); g.addColorStop(1, mix(base, '#1A1A16', 0.45));
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU; const rr = 1 + (rng.next() - 0.5) * 0.18;
    const px = Math.cos(a) * rx * rr, py = Math.sin(a) * ry * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba('#2E302B', 0.4); ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = rgba('#FFF4D8', 0.32); ctx.lineWidth = Math.max(1, rx * 0.1);
  ctx.beginPath(); ctx.ellipse(-rx * 0.25, -ry * 0.32, rx * 0.5, ry * 0.24, -0.25, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
  ctx.restore();
}

function crumb(ctx, x, y, r, seed = 1, color = '#D9A35B') {
  const rng = makeRng('crumb' + seed + x + y);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rng.range(0, TAU));
  ctx.fillStyle = 'rgba(10,12,8,0.22)'; ctx.beginPath(); ctx.ellipse(1.5, r * 0.55, r * 1.08, r * 0.55, 0, 0, TAU); ctx.fill();
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, mix(color, '#FFF1C8', 0.35)); g.addColorStop(1, mix(color, '#573216', 0.35));
  ctx.fillStyle = g; ctx.beginPath();
  const n = 6 + Math.floor(rng.next() * 3);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, rr = r * (0.72 + rng.next() * 0.4); const px = Math.cos(a) * rr, py = Math.sin(a) * rr * 0.7; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(C.ink, 0.42); ctx.lineWidth = Math.max(0.9, r * 0.09); ctx.stroke();
  if (r > 4) { ctx.fillStyle = rgba(C.ink, 0.2); ctx.beginPath(); ctx.arc(-r * 0.2, -r * 0.15, r * 0.18, 0, TAU); ctx.fill(); }
  ctx.restore();
}

function seedHusk(ctx, x, y, len, rot, seed = 1) {
  const rng = makeRng('husk' + seed + x + y);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  const w = len * 0.32;
  const g = ctx.createLinearGradient(0, -w, 0, w);
  g.addColorStop(0, '#F6DDA1'); g.addColorStop(0.55, '#D3A45F'); g.addColorStop(1, '#8E5C31');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.quadraticCurveTo(0, -w, len / 2, 0); ctx.quadraticCurveTo(0, w, -len / 2, 0); ctx.fill();
  ctx.strokeStyle = rgba(C.ink, 0.45); ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = rgba(C.ink, 0.25); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-len * 0.34, 0); ctx.lineTo(len * 0.36, 0); ctx.stroke();
  if (rng.chance(0.5)) { ctx.beginPath(); ctx.moveTo(-len * 0.1, -w * 0.45); ctx.lineTo(len * 0.18, 0); ctx.lineTo(-len * 0.1, w * 0.45); ctx.stroke(); }
  ctx.restore();
}

function leaf(ctx, x, y, len, wid, rot, color = C.leaf, opts = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  const g = ctx.createLinearGradient(-len / 2, -wid, len / 2, wid);
  g.addColorStop(0, mix(color, '#F3F5C8', opts.light === false ? 0.05 : 0.32));
  g.addColorStop(0.5, color);
  g.addColorStop(1, mix(color, '#0B2216', opts.light === false ? 0.45 : 0.3));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-len / 2, 0);
  ctx.bezierCurveTo(-len * 0.28, -wid * 0.95, len * 0.2, -wid, len / 2, 0);
  ctx.bezierCurveTo(len * 0.2, wid, -len * 0.28, wid * 0.95, -len / 2, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = opts.stroke || rgba('#173A20', 0.55); ctx.lineWidth = Math.max(1.2, len * 0.012); ctx.stroke();
  if (opts.veins !== false) {
    const n = opts.veins || 7;
    ctx.strokeStyle = opts.veinColor || rgba('#D9E8A8', 0.38); ctx.lineWidth = Math.max(1, len * 0.008);
    ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.stroke();
    for (let i = 1; i <= n; i++) {
      const px = -len / 2 + (len * i) / (n + 1);
      const side = i % 2 ? 1 : -1;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.quadraticCurveTo(px + len * 0.08, side * wid * 0.42, px + len * 0.16, side * wid * 0.82); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.quadraticCurveTo(px + len * 0.08, -side * wid * 0.42, px + len * 0.16, -side * wid * 0.82); ctx.stroke();
    }
  }
  ctx.restore();
}

function dirtPatch(ctx, x, y, w, h, seed = 1, density = 30, palette = ['#5D3B27', '#7A4F33', '#8E5F3E', '#472E20']) {
  const rng = makeRng('dirt' + seed + x + y);
  for (let i = 0; i < density; i++) {
    const px = x + rng.next() * w, py = y + rng.next() * h;
    const r = rng.range(2, 9), col = rng.pick(palette);
    ctx.fillStyle = rgba(col, rng.range(0.25, 0.6));
    ctx.beginPath(); ctx.ellipse(px, py, r, r * rng.range(0.35, 0.7), rng.range(0, Math.PI), 0, TAU); ctx.fill();
  }
  return density;
}

function motes(ctx, t, count, opts = {}) {
  const { x = 0, y = 0, w = 1920, h = 1080, color = '#FFE9B8', seed = 'motes', minR = 1.2, maxR = 3.4, alpha = 0.55, speed = 1 } = opts;
  const rng = makeRng(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const bx = x + rng.next() * w, by = y + rng.next() * h, r = rng.range(minR, maxR), ph = rng.range(0, TAU), sp = rng.range(0.3, 1) * speed;
    const px = bx + Math.sin(t * 0.35 * sp + ph) * 34;
    const py = ((by - t * 18 * sp + rng.next() * 20) % h + h) % h + y - 20;
    const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.3 * sp + ph));
    const g = ctx.createRadialGradient(px, py, 0, px, py, r * 3.2);
    g.addColorStop(0, rgba(color, alpha * tw)); g.addColorStop(0.45, rgba(color, alpha * 0.35 * tw)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r * 3.2, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba('#FFF8E0', alpha * 0.75 * tw); ctx.beginPath(); ctx.arc(px, py, r * 0.45, 0, TAU); ctx.fill();
  }
  ctx.restore();
  return count;
}

function rain(ctx, t, count = 40, opts = {}) {
  const { alpha = 0.42, angle = -0.22, x = 0, y = 0, w = 1920, h = 1080, seed = 'rain', len = 42, width = 2.2, color = '#CDEBEA' } = opts;
  const rng = makeRng(seed);
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const bx = x + rng.next() * (w + 200) - 100, by = rng.next() * h, sp = rng.range(900, 1500), df = rng.range(0, 1), l = len * rng.range(0.55, 1.25);
    const yy = ((by + t * sp) % (h + 100)) + y - 50;
    const xx = x + ((((bx - x) + Math.tan(-angle) * (yy - y)) % w) + w) % w;
    const dx = Math.sin(angle) * l, dy = Math.cos(angle) * l;
    ctx.strokeStyle = rgba(color, alpha * (0.45 + 0.55 * df));
    ctx.lineWidth = width * (0.6 + df * 0.8);
    ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + dx, yy + dy); ctx.stroke();
  }
  ctx.restore();
  return count;
}

function crackPath(ctx, pts, width = 6, color = '#1B2320', alpha = 0.75) {
  ctx.save();
  ctx.strokeStyle = rgba(color, alpha); ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.strokeStyle = rgba('#D8CAB0', alpha * 0.35); ctx.lineWidth = Math.max(1, width * 0.28);
  ctx.save(); ctx.translate(1.4, 1.4); ctx.stroke(); ctx.restore();
  ctx.restore();
}

function skyAndHedge(ctx, t, opts = {}) {
  const { top = '#CFE2D0', mid = '#9BC1A8', horizon = '#7EA88C', sun = true, warm = 0, dimension = 'garden' } = opts;
  const g = ctx.createLinearGradient(0, 0, 0, 520);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, horizon);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 560);
  // warm/cool wash
  if (warm) { ctx.fillStyle = `rgba(255,180,95,${warm})`; ctx.fillRect(0, 0, 1920, 560); }
  // sun glow
  if (sun) {
    const sx = 1480, sy = 120;
    const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 460);
    sg.addColorStop(0, 'rgba(255,246,210,0.85)'); sg.addColorStop(0.18, 'rgba(255,230,160,0.45)'); sg.addColorStop(0.6, 'rgba(255,215,140,0.12)'); sg.addColorStop(1, 'rgba(255,210,130,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 460, 0, TAU); ctx.fill();
  }
  // soft clouds
  const rng = makeRng('clouds' + dimension);
  let bg = 0;
  for (let i = 0; i < 12; i++) {
    const cx = rng.range(-100, 2000), cy = rng.range(30, 220), rx = rng.range(120, 320), ry = rx * rng.range(0.18, 0.38);
    ctx.fillStyle = rgba('#FFF9E8', rng.range(0.05, 0.18));
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rng.range(-0.1, 0.1), 0, TAU); ctx.fill(); bg++;
  }
  return bg;
}

function hedgeAndFence(ctx, t, opts = {}) {
  const { horizon = 380, fenceTop = 250, fenceBottom = 520, palette = 'green', hedgeColor = '#3C6B4A', slatColor = '#9A7C5C', slatGap = 44, startX = -30, endX = 1950, light = 1 } = opts;
  const rng = makeRng('fence' + horizon + slatGap + startX);
  let bg = 0, fg = 0;
  // distant hedge mass, depth layer 1
  ctx.save();
  for (let i = 0; i < 38; i++) {
    const x = startX + (i / 37) * (endX - startX) + rng.range(-12, 12);
    const y = horizon - 110 + rng.range(-26, 36), r = rng.range(44, 82);
    const col = mix(hedgeColor, i % 3 === 0 ? '#234C36' : '#6F9A5C', rng.range(0, 0.45));
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, 4, x, y, r * 1.2);
    g.addColorStop(0, mix(col, '#D5E3A0', 0.35)); g.addColorStop(1, col);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); bg++;
  }
  // hedge leaf flecks (real leaf marks)
  for (let i = 0; i < 44; i++) {
    const x = rng.range(startX, endX), y = rng.range(horizon - 150, horizon - 10);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rng.range(-1, 1));
    ctx.fillStyle = rgba(rng.chance(0.5) ? '#9DBB70' : '#244D36', rng.range(0.25, 0.6));
    ctx.beginPath(); ctx.ellipse(0, 0, rng.range(7, 15), rng.range(3, 6), 0, 0, TAU); ctx.fill();
    ctx.restore(); bg++;
  }
  ctx.restore();
  // picket fence with clear perspective and shadow (mid layer)
  ctx.save();
  const slats = Math.floor((endX - startX) / slatGap);
  ctx.fillStyle = 'rgba(8,20,16,0.25)';
  ctx.fillRect(0, fenceBottom - 6, 1920, 36);
  for (let i = 0; i < slats; i++) {
    const x = startX + i * slatGap;
    const h = 120 + Math.sin(i * 0.45) * 14 + (i > slats / 2 ? 10 : 0);
    const yTop = fenceBottom - h;
    const w = slatGap - 8;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, mix(slatColor, '#F5E7C8', 0.36 * light)); g.addColorStop(0.5, slatColor); g.addColorStop(1, mix(slatColor, '#3E2C1E', 0.45));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, fenceBottom); ctx.lineTo(x, yTop + 10); ctx.lineTo(x + w / 2, yTop); ctx.lineTo(x + w, yTop + 10); ctx.lineTo(x + w, fenceBottom); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba('#342417', 0.5); ctx.lineWidth = 1.6; ctx.stroke();
    // wood grain
    ctx.strokeStyle = rgba('#F5E7C8', 0.18); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x + w * 0.32, yTop + 18); ctx.lineTo(x + w * 0.32, fenceBottom - 8); ctx.stroke();
    ctx.strokeStyle = rgba('#3C2A1B', 0.25); ctx.beginPath(); ctx.moveTo(x + w * 0.7, yTop + 24); ctx.lineTo(x + w * 0.7, fenceBottom - 18); ctx.stroke();
    bg++;
  }
  // rails
  const rails = [fenceBottom - 86, fenceBottom - 34];
  for (const ry of rails) {
    const g = ctx.createLinearGradient(0, ry - 8, 0, ry + 8);
    g.addColorStop(0, mix(slatColor, '#FFF1D4', 0.28)); g.addColorStop(1, mix(slatColor, '#2F2116', 0.4));
    ctx.fillStyle = g; ctx.fillRect(0, ry - 8, 1920, 16);
    ctx.strokeStyle = rgba('#2E2015', 0.5); ctx.lineWidth = 1.3; ctx.strokeRect(0, ry - 8, 1920, 16); bg++;
  }
  ctx.restore();
  // foreground grass and weeds in front of fence
  for (let i = 0; i < 26; i++) {
    const x = rng.range(0, 1920), h = rng.range(40, 94), col = rng.pick(['#5F8B4C', '#7E9F54', '#3B6842', '#A7B566']);
    grassBlade(ctx, x, fenceBottom + 26 + rng.range(-12, 18), h, rng.range(-26, 26), rng.range(4, 8), col, 0.9); fg++;
  }
  return { bg, fg };
}

function sunDisc(ctx, x, y, r, t, rays = 12, color = '#FFE3A1', alpha = 0.85) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const g = ctx.createRadialGradient(x, y, 4, x, y, r * 2.4);
  g.addColorStop(0, '#FFF9E0'); g.addColorStop(0.32, color); g.addColorStop(0.48, rgba(color, 0.34)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#FFF2C7'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(color, 0.3); ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU + t * 0.03;
    const r0 = r * 1.25, r1 = r * (1.55 + 0.18 * Math.sin(t * 0.9 + i));
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke();
  }
  ctx.restore();
}

function leafVeins(ctx, len = 900, wid = 300) {
  // deliberate engraved veins for title / backdrop art
  ctx.save();
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 9; i++) {
    const px = 700 + i * 62; ctx.strokeStyle = rgba(C.cyan, 0.06 + (i % 2) * 0.02); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, 700 + s * 30); ctx.quadraticCurveTo(px + 120, 700 + s * (140 + i * 8), px + 320, 700 + s * (250 + i * 12)); ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// SET 1: backyard (opening / closing). Wide garden-hose height with leaf, hose, pot, puddle.
const BACKYARD = { leafBase: [560, 610], leafTip: [1020, 250], dropStart: [650, 520], puddleX: 1270, puddleY: 880, groundY: 800 };
function backyard(ctx, t, opts = {}) {
  const { variant = 'dawn', rain: rainAmt = 0 } = opts;
  const warm = variant === 'golden' ? 0.14 : variant === 'dusk' ? 0.06 : 0;
  let bg = 0, fg = 0;
  bg += skyAndHedge(ctx, t, { top: variant === 'dusk' ? '#B9C9D4' : '#D6E8DA', mid: variant === 'golden' ? '#E6DDB4' : '#A9CDB6', horizon: '#88B095', warm });
  bg += hedgeAndFence(ctx, t, { horizon: 430, fenceBottom: 520, slatGap: 54, slatColor: '#A68868', light: 0.9 }).bg;
  // distant lawn band
  ctx.fillStyle = linear(ctx, 0, 480, 0, 660, [[0, '#7CA764'], [1, '#4E7C4A']]);
  ctx.fillRect(0, 500, 1920, 190);
  const rng = makeRng('backyard');
  for (let i = 0; i < 52; i++) { grassBlade(ctx, rng.range(0, 1920), rng.range(560, 680), rng.range(22, 54), rng.range(-14, 14), rng.range(3, 5), rng.pick(['#7FA958', '#5F8B4B', '#98B866']), 0.85); bg++; }
  // soil / lawn floor
  ctx.fillStyle = linear(ctx, 0, 620, 0, 1080, [[0, '#8C6A46'], [0.35, '#6B4B31'], [1, '#3A271B']]);
  ctx.fillRect(0, 640, 1920, 440);
  // light pool on ground
  const pool = ctx.createRadialGradient(1180, 760, 30, 1180, 760, 680);
  pool.addColorStop(0, 'rgba(255,224,156,0.34)'); pool.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 560, 1920, 520);
  bg += dirtPatch(ctx, 0, 680, 1920, 380, 11, 42);
  // sun rays
  drawLightShafts(ctx, 1920, 1080, t, 0.17, 1120);

  // puddle (mid-ground right, reflects sky)
  ctx.save();
  ctx.translate(BACKYARD.puddleX, BACKYARD.puddleY);
  const pg = ctx.createRadialGradient(0, 0, 20, 0, 0, 360);
  pg.addColorStop(0, 'rgba(190,226,213,0.9)'); pg.addColorStop(0.55, 'rgba(104,160,152,0.8)'); pg.addColorStop(1, 'rgba(44,94,88,0.25)');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(0, 0, 360, 96, -0.04, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(244,233,198,0.4)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 360, 96, -0.04, 0, TAU); ctx.stroke();
  // sky reflection streaks
  for (let i = 0; i < 8; i++) {
    const yy = -50 + i * 14, ww = 230 - Math.abs(i - 3.5) * 46;
    ctx.strokeStyle = rgba('#E6F7EC', 0.16 + 0.04 * Math.sin(t * 1.5 + i)); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-ww + Math.sin(t + i) * 8, yy); ctx.lineTo(ww + Math.sin(t + i) * 8, yy); ctx.stroke(); fg++;
  }
  // floating seed + leaf
  leaf(ctx, -120 + Math.sin(t * 0.3) * 8, -8, 78, 24, 0.25, '#7FA157', { veins: 4, light: true });
  ctx.restore();
  // puddle rim pebbles
  for (let i = 0; i < 12; i++) { const a = rng.range(0, TAU); pebble(ctx, BACKYARD.puddleX + Math.cos(a) * 340, BACKYARD.puddleY + Math.sin(a) * 86, rng.range(8, 18), rng.range(5, 10), rng.range(-0.4, 0.4), i); fg++; }

  // terracotta pot (mid-left, cropped)
  ctx.save(); ctx.translate(190, 650);
  ctx.fillStyle = 'rgba(8,12,8,0.34)'; ctx.beginPath(); ctx.ellipse(70, 288, 230, 36, 0, 0, TAU); ctx.fill();
  const potG = ctx.createLinearGradient(-150, 0, 200, 0);
  potG.addColorStop(0, '#E19A63'); potG.addColorStop(0.45, '#C27344'); potG.addColorStop(1, '#7E432A');
  ctx.fillStyle = potG; ctx.beginPath(); ctx.moveTo(-142, 14); ctx.lineTo(162, 14); ctx.lineTo(132, 280); ctx.lineTo(-112, 280); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(45,22,12,0.62)'; ctx.lineWidth = 4; ctx.stroke();
  // rim
  const rimG = ctx.createLinearGradient(-160, -30, 170, 40);
  rimG.addColorStop(0, '#E8A873'); rimG.addColorStop(0.5, '#C77A4A'); rimG.addColorStop(1, '#7E432A');
  ctx.fillStyle = rimG; roundRect(ctx, -166, -12, 344, 54, 12); ctx.fill(); ctx.strokeStyle = 'rgba(45,22,12,0.65)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#5A3925'; ctx.beginPath(); ctx.ellipse(-1, -6, 146, 18, 0, 0, TAU); ctx.fill();
  // pot chips and rim highlight
  for (let i = 0; i < 9; i++) { const px = -110 + rng.next() * 230, py = 40 + rng.next() * 210; ctx.fillStyle = rgba('#F2BE91', 0.28); ctx.beginPath(); ctx.ellipse(px, py, rng.range(3, 9), rng.range(2, 5), rng.range(-0.6, 0.6), 0, TAU); ctx.fill(); fg++; }
  ctx.strokeStyle = rgba('#FFE0BC', 0.55); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-150, 14); ctx.lineTo(-128, 264); ctx.stroke();
  ctx.restore();

  // hose coil on ground left-center (rings + corrugations)
  ctx.save(); ctx.translate(510, 905);
  ctx.fillStyle = 'rgba(8,12,10,0.35)'; ctx.beginPath(); ctx.ellipse(20, 52, 330, 40, 0, 0, TAU); ctx.fill();
  for (let ring = 0; ring < 4; ring++) {
    const rr = 148 - ring * 26;
    ctx.strokeStyle = ring % 2 === 0 ? '#3E7B60' : '#2E6450'; ctx.lineWidth = 24;
    ctx.beginPath(); ctx.ellipse(ring * 8, 22 - ring * 11, rr, rr * 0.36, -0.08, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba('#B8D8A6', 0.34); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(ring * 8 - 3, 16 - ring * 11, rr, rr * 0.36, -0.08, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
    ctx.strokeStyle = rgba('#10261E', 0.45); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(ring * 8, 22 - ring * 11, rr + 8, rr * 0.36 + 5, -0.08, Math.PI * 0.1, Math.PI * 0.85); ctx.stroke();
    fg += 4;
  }
  ctx.restore();

  // hero leaf stem + blade, curving up from lower left-center
  ctx.save();
  ctx.strokeStyle = '#3C6B3B'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(500, 820); ctx.bezierCurveTo(520, 700, 560, 580, 640, 480); ctx.stroke();
  ctx.strokeStyle = rgba('#C4D68D', 0.4); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(500, 820); ctx.bezierCurveTo(520, 700, 560, 580, 640, 480); ctx.stroke();
  const sway = Math.sin(t * 0.8) * 0.015;
  ctx.translate(620, 540); ctx.rotate(-0.6 + sway);
  // big leaf blade (hero scale)
  const lg = ctx.createLinearGradient(0, -130, 500, 130);
  lg.addColorStop(0, '#8EBB63'); lg.addColorStop(0.45, '#5F914F'); lg.addColorStop(1, '#2F5D3E');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(110, -150, 350, -155, 500, -8); ctx.bezierCurveTo(360, 150, 120, 142, 0, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(22,52,28,0.8)'; ctx.lineWidth = 5; ctx.stroke();
  // veins
  ctx.strokeStyle = rgba('#DFEDB2', 0.42); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(240, -12, 496, -6); ctx.stroke();
  for (let i = 1; i <= 9; i++) {
    const px = 28 + i * 48; const side = i % 2 ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(px, -4); ctx.quadraticCurveTo(px + 38, side * 52, px + 68, side * 104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, -4); ctx.quadraticCurveTo(px + 38, -side * 48, px + 64, -side * 96); ctx.stroke();
    fg += 2;
  }
  // tears / nibbles
  for (let i = 0; i < 12; i++) { const px = 80 + rng.next() * 350, py = rng.range(-110, 100); if (Math.abs(py) > 40) { ctx.fillStyle = 'rgba(35,63,38,0.45)'; ctx.beginPath(); ctx.ellipse(px, py, rng.range(4, 11), rng.range(2, 5), rng.range(-0.5, 0.5), 0, TAU); ctx.fill(); fg++; } }
  // rim light on top edge
  ctx.strokeStyle = rgba('#F2F0BE', 0.62); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(90, -78); ctx.bezierCurveTo(200, -142, 340, -140, 460, -36); ctx.stroke();
  // dew beads on leaf
  for (let i = 0; i < 18; i++) {
    const px = rng.range(40, 470), py = rng.range(-105, 105);
    if (Math.abs(py) > 120) continue;
    const r = rng.range(3, 10);
    const bg2 = ctx.createRadialGradient(px - r * 0.3, py - r * 0.35, 0, px, py, r);
    bg2.addColorStop(0, 'rgba(255,255,240,0.95)'); bg2.addColorStop(0.45, 'rgba(190,230,215,0.55)'); bg2.addColorStop(1, 'rgba(60,100,80,0.15)');
    ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); fg++;
  }
  ctx.restore();

  // foreground grass tips (bottom corners) + pebbles + husks
  for (let i = 0; i < 26; i++) {
    const left = i < 15;
    const x = left ? rng.range(-30, 380) : rng.range(1500, 1960);
    grassBlade(ctx, x, 1100, rng.range(120, 300), rng.range(-60, 60) + (left ? 30 : -30), rng.range(10, 22), rng.pick(['#244C38', '#3B6B41', '#608A47', '#1A3A2E']), 0.94); fg++;
  }
  for (let i = 0; i < 16; i++) pebble(ctx, rng.range(20, 1900), rng.range(760, 1060), rng.range(8, 22), rng.range(5, 12), rng.range(-0.5, 0.5), i + 50), fg++;
  for (let i = 0; i < 14; i++) seedHusk(ctx, rng.range(40, 1880), rng.range(760, 1040), rng.range(12, 24), rng.range(0, TAU), i + 13), fg++;
  // pollen motes
  fg += motes(ctx, t, 30, { x: 200, y: 100, w: 1500, h: 760, alpha: 0.55, seed: 'by-motes' });
  if (rainAmt > 0) { ctx.save(); ctx.globalAlpha = rainAmt; rain(ctx, t, 46, { alpha: 0.5, seed: 'by-rain' }); ctx.restore(); }
  // atmosphere: warm rim + vignette + grain
  drawVignette(ctx, 1920, 1080, 0.36);
  drawGrain(ctx, 1920, 1080, 0.055);
  return counts('backyard.' + variant, bg, fg);
}

// ---------------------------------------------------------------------------
// SET 2: pavement at ant height (frontline, encounters, marches, title story beats)
const PAVEMENT = { groundY: 800, horizon: 420, lineY: 800, crack: [[-20, 840], [320, 820], [700, 850], [1080, 820], [1450, 846], [1940, 810]] };
function pavement(ctx, t, opts = {}) {
  const { mood = 'day', rain: rainAmt = 0, backlit = 0, crack: withCrack = true, view = 'front' } = opts;
  const warm = mood === 'dusk' ? 0.2 : mood === 'dawn' ? 0.06 : backlit ? 0.08 : 0;
  let bg = 0, fg = 0;
  bg += skyAndHedge(ctx, t, {
    top: mood === 'dusk' ? '#9D8FA3' : backlit ? '#E7D9B6' : '#CFE4D6',
    mid: mood === 'dusk' ? '#C9947B' : backlit ? '#F2D7A0' : '#A3C9B3',
    horizon: mood === 'dusk' ? '#7C5560' : '#7FA98E', warm, sun: mood !== 'night', dimension: 'pavement',
  });
  // low hedge + fence, grounded and less repetitive: off-centre posts and foliage
  bg += hedgeAndFence(ctx, t, { horizon: 420, fenceBottom: 520, slatGap: 58, slatColor: mood === 'dusk' ? '#8F6E5A' : '#B29370', startX: -40, endX: 1960 }).bg;
  // soft distant trees / mounded hedge
  const rng = makeRng('pavement');
  for (let i = 0; i < 8; i++) {
    const x = rng.range(0, 1920), y = 350 + rng.range(-40, 30), r = rng.range(90, 190);
    ctx.fillStyle = rgba(mood === 'dusk' ? '#3C4A4A' : '#3E6C4D', 0.35);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); bg++;
  }
  // grass strip in front of fence
  for (let i = 0; i < 34; i++) { grassBlade(ctx, rng.range(0, 1920), 548 + rng.range(-8, 20), rng.range(30, 74), rng.range(-18, 18), rng.range(5, 9), rng.pick(['#5A844A', '#7FA255', '#3C6945']), 0.86); bg++; }

  // pavement surface (mid ground): warm grey slabs with perspective joints
  const pg = ctx.createLinearGradient(0, 520, 0, 1080);
  if (mood === 'dusk') { pg.addColorStop(0, '#6E6470'); pg.addColorStop(0.45, '#5E5559'); pg.addColorStop(1, '#342F33'); }
  else { pg.addColorStop(0, '#A69A84'); pg.addColorStop(0.35, '#928773'); pg.addColorStop(1, '#5A5145'); }
  ctx.fillStyle = pg; ctx.fillRect(0, 500, 1920, 580);
  // slab seams in perspective
  ctx.save();
  ctx.strokeStyle = 'rgba(34,30,25,0.42)'; ctx.lineWidth = 4.5;
  const vpx = 960, vpy = 430;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(vpx + i * 250, 520); ctx.lineTo(vpx + i * 640, 1100); ctx.stroke();
  }
  for (let i = 0; i < 4; i++) { const yy = 560 + i * 128 + i * i * 12; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(1920, yy); ctx.stroke(); }
  ctx.restore();
  // wet / damp sheen
  const sheen = ctx.createLinearGradient(300, 520, 1300, 1080);
  sheen.addColorStop(0, 'rgba(255,227,170,0.15)'); sheen.addColorStop(0.55, 'rgba(190,230,220,0.05)'); sheen.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sheen; ctx.fillRect(0, 520, 1920, 560);
  // crack along action plane
  if (withCrack) crackPath(ctx, PAVEMENT.crack, 9, '#2A2620', 0.72);
  // sand / grit + patches
  bg += dirtPatch(ctx, 0, 560, 1920, 460, 21, 44, ['#6B6254', '#C0B39A', '#4B463D', '#D6C8AE']);
  // pebble landmarks, chips, husks, grass tufts at pavement edge
  for (let i = 0; i < 18; i++) pebble(ctx, rng.range(20, 1900), rng.range(620, 1050), rng.range(10, 26), rng.range(6, 14), rng.range(-0.4, 0.4), i + 90), bg++;
  for (let i = 0; i < 30; i++) crumb(ctx, rng.range(10, 1910), rng.range(650, 1060), rng.range(2.5, 6), i + 300, rng.pick(['#B6A789', '#8E8271', '#D7C5A2'])), fg++;
  for (let i = 0; i < 10; i++) seedHusk(ctx, rng.range(40, 1880), rng.range(700, 1040), rng.range(12, 24), rng.range(0, TAU), i + 400), fg++;
  for (let i = 0; i < 18; i++) {
    const x = rng.chance(0.5) ? rng.range(-20, 240) : rng.range(1680, 1950), y = rng.range(560, 900);
    for (let k = 0; k < 3; k++) grassBlade(ctx, x + k * 12, y + k * 4, rng.range(40, 92), rng.range(-24, 24), rng.range(4, 7), rng.pick(['#4F7D49', '#6F9552', '#365E43']), 0.85);
    bg += 3;
  }
  // foreground grass corners (silhouette depth)
  for (let i = 0; i < 22; i++) {
    const left = i < 12;
    grassBlade(ctx, left ? rng.range(-40, 260) : rng.range(1680, 1960), 1100, rng.range(110, 260), rng.range(-40, 40) + (left ? 30 : -30), rng.range(9, 19), rng.pick(['#214735', '#355E3D', '#4F7743']), 0.96); fg++;
  }
  // backlit rays during fight scenes
  if (backlit) {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) {
      const sx = 200 + i * 280 + Math.sin(t * 0.2 + i) * 30, sw = 80 + (i % 3) * 36;
      const g = ctx.createLinearGradient(sx, 0, sx + 140, 1000);
      g.addColorStop(0, `rgba(255,226,160,${0.16 + backlit * 0.2})`); g.addColorStop(1, 'rgba(255,210,130,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + sw, 0); ctx.lineTo(sx + sw + 380, 1080); ctx.lineTo(sx + 240, 1080); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // motes
  bg += motes(ctx, t, 24, { x: 100, y: 200, w: 1700, h: 760, alpha: 0.42, seed: 'pv-motes' });
  if (rainAmt > 0) { ctx.save(); ctx.globalAlpha = rainAmt; rain(ctx, t, 38, { seed: 'pv-rain' }); ctx.restore(); }
  drawLightShafts(ctx, 1920, 1080, t, 0.13, 1300);
  drawVignette(ctx, 1920, 1080, 0.42);
  drawGrain(ctx, 1920, 1080, 0.05);
  return counts('pavement.' + mood + (backlit ? '.backlit' : ''), bg, fg);
}

// ---------------------------------------------------------------------------
// SET 3: top-down sidewalk (S08, S102, S134, S158)
const SIDEWALK = { center: [960, 540], crackY: 560 };
function topdownSidewalk(ctx, t, opts = {}) {
  const { time = 'day' } = opts;
  const rng = makeRng('sidewalk');
  let bg = 0, fg = 0;
  // concrete base
  ctx.fillStyle = linear(ctx, 0, 0, 1920, 1080, time === 'dusk' ? [[0, '#8C7F72'], [1, '#453F3B']] : [[0, '#C9BDA6'], [0.5, '#B3A58D'], [1, '#8D7F6B']]);
  ctx.fillRect(0, 0, 1920, 1080);
  // slabs and joints
  ctx.strokeStyle = 'rgba(46,38,30,0.55)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, 310); ctx.lineTo(1920, 330); ctx.moveTo(0, 790); ctx.lineTo(1920, 760); ctx.moveTo(480, 0); ctx.lineTo(560, 1080); ctx.moveTo(1320, 0); ctx.lineTo(1240, 1080); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.18)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 302); ctx.lineTo(1920, 322); ctx.moveTo(488, 0); ctx.lineTo(568, 1080); ctx.stroke(); bg++;
  // concrete aggregate / pores
  bg += dirtPatch(ctx, 0, 0, 1920, 1080, 31, 46, ['#7D7363', '#E1D5BC', '#5D5548', '#A99C86']);
  for (let i = 0; i < 38; i++) {
    const x = rng.range(20, 1900), y = rng.range(20, 1060);
    ctx.strokeStyle = rgba('#3E372E', 0.35); ctx.lineWidth = rng.range(1.5, 4);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rng.range(-26, 26), y + rng.range(-14, 14)); ctx.stroke(); bg++;
  }
  // long crack across slab centre
  const crack = [[-20, 560], [220, 580], [420, 545], [640, 570], [860, 540], [1080, 572], [1320, 548], [1560, 580], [1940, 550]];
  crackPath(ctx, crack, 13, '#2A2621', 0.78);
  // crack branches
  const branches = [[420, 545, 470, 490], [860, 540, 900, 610], [1320, 548, 1370, 500], [640, 570, 610, 630], [1560, 580, 1610, 640]];
  for (const [x0, y0, x1, y1] of branches) { crackPath(ctx, [[x0, y0], [(x0 + x1) / 2 + 8, (y0 + y1) / 2], [x1, y1]], 5, '#2D2923', 0.6); bg++; }
  // soil / moss backfill inside crack
  for (let i = 0; i < 16; i++) { const x = rng.range(60, 1860); ctx.fillStyle = rgba(rng.pick(['#3B5A33', '#5A6F3B', '#463B28']), 0.45); ctx.beginPath(); ctx.ellipse(x, 560 + Math.sin(x * 0.02) * 16, rng.range(8, 18), rng.range(3, 6), 0, 0, TAU); ctx.fill(); fg++; }

  // grass wedge top-left and bottom-right, clover, tiny flowers
  const wedge = (cx, cy, count, side) => {
    for (let i = 0; i < count; i++) {
      const a = side === 'tl' ? rng.range(-Math.PI, -Math.PI / 2) : rng.range(0, Math.PI / 2);
      const r = rng.range(20, 250);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      grassBlade(ctx, x, y, rng.range(30, 70), rng.range(-14, 14), rng.range(4, 8), rng.pick(['#4D7A45', '#6F9652', '#385F40', '#86A75B']), 0.9); fg++;
    }
  };
  ctx.save(); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = rgba('#4B6B43', 0.2); ctx.beginPath(); ctx.arc(-20, -20, 300, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(1940, 1100, 320, 0, TAU); ctx.fill();
  wedge(-10, -10, 62, 'tl'); wedge(1930, 1090, 62, 'br');
  ctx.restore();
  // clover and small flowers
  for (let i = 0; i < 12; i++) {
    const left = i < 7; const x = left ? rng.range(30, 300) : rng.range(1600, 1880), y = left ? rng.range(30, 300) : rng.range(800, 1050);
    for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(x + Math.cos(k * 2.1) * 8, y + Math.sin(k * 2.1) * 8); ctx.rotate(k * 2.1); ctx.fillStyle = rgba('#5D8F4B', 0.85); ctx.beginPath(); ctx.ellipse(0, 0, 11, 7, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    fg += 3;
  }
  for (let i = 0; i < 6; i++) {
    const x = rng.chance(0.5) ? rng.range(60, 230) : rng.range(1690, 1860), y = rng.chance(0.5) ? rng.range(60, 210) : rng.range(880, 1020);
    ctx.fillStyle = rgba('#FFF2CF', 0.9); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(x + Math.cos(k * 1.256) * 7, y + Math.sin(k * 1.256) * 7, 6, 4, k * 1.256, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#F0B64A'; ctx.beginPath(); ctx.arc(x, y, 4.6, 0, TAU); ctx.fill(); fg++;
  }
  // hose coil top-right
  ctx.save(); ctx.translate(1570, 170);
  ctx.fillStyle = 'rgba(10,14,10,0.24)'; ctx.beginPath(); ctx.ellipse(12, 18, 230, 200, 0, 0, TAU); ctx.fill();
  for (let ring = 0; ring < 4; ring++) {
    ctx.strokeStyle = ring % 2 ? '#2E6B58' : '#3F8069'; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.arc(0, 0, 170 - ring * 28, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba('#C0E0C4', 0.28); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-2, -2, 170 - ring * 28, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke(); bg++;
  }
  ctx.restore();
  // terracotta pot top-left partly in grass
  ctx.save(); ctx.translate(170, 130);
  ctx.fillStyle = 'rgba(10,12,10,0.28)'; ctx.beginPath(); ctx.arc(8, 12, 108, 0, TAU); ctx.fill();
  ctx.fillStyle = linear(ctx, -100, -100, 100, 100, [[0, '#E2A06B'], [0.6, '#C17647'], [1, '#874A2D']]);
  ctx.beginPath(); ctx.arc(0, 0, 104, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(46,22,12,0.62)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#5B3A25'; ctx.beginPath(); ctx.arc(0, 0, 80, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba('#F6C69A', 0.45); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 94, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  ctx.fillStyle = '#38261B'; ctx.beginPath(); ctx.ellipse(8, 4, 62, 54, 0.3, 0, TAU); ctx.fill(); bg += 2;
  ctx.restore();
  // leaf and detritus on pavement
  leaf(ctx, 1060, 260, 170, 56, 0.5, '#B58C3F', { veins: 7 }); fg++;
  leaf(ctx, 380, 820, 110, 38, -0.7, '#8B6B35', { veins: 5 }); fg++;
  for (let i = 0; i < 48; i++) pebble(ctx, rng.range(20, 1900), rng.range(20, 1060), rng.range(5, 15), rng.range(3, 8), rng.range(0, TAU), i + 700), fg++;
  for (let i = 0; i < 16; i++) seedHusk(ctx, rng.range(30, 1890), rng.range(30, 1050), rng.range(12, 24), rng.range(0, TAU), i + 900), fg++;
  // soft sun patch + cloud shadows
  const pool = ctx.createRadialGradient(760, 520, 20, 760, 520, 720);
  pool.addColorStop(0, 'rgba(255,229,168,0.22)'); pool.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, 1920, 1080);
  const cs = ctx.createRadialGradient(420 + Math.sin(t * 0.12) * 80, 300, 20, 420 + Math.sin(t * 0.12) * 80, 300, 520);
  cs.addColorStop(0, 'rgba(20,40,48,0.2)'); cs.addColorStop(1, 'rgba(20,40,48,0)');
  ctx.fillStyle = cs; ctx.fillRect(0, 0, 1920, 1080);
  drawVignette(ctx, 1920, 1080, 0.4); drawGrain(ctx, 1920, 1080, 0.06);
  return counts('topdownSidewalk.' + time, bg, fg);
}

// ---------------------------------------------------------------------------
// SET 4: garden soil surface (warm sunlit garden floor)
const GARDEN = { groundY: 780, center: [960, 760] };
function gardenSoil(ctx, t, opts = {}) {
  const { variant = 'sunny', topdown = false, dry = variant === 'dry', cloudShadows = true, horizon = 390 } = opts;
  const rng = makeRng('garden-' + variant + (topdown ? 'td' : ''));
  let bg = 0, fg = 0;
  if (topdown) {
    ctx.fillStyle = linear(ctx, 0, 0, 1920, 1080, [[0, '#6B4A32'], [0.45, '#8A5D3C'], [1, '#4B3122']]);
    ctx.fillRect(0, 0, 1920, 1080);
    // soil clods and furrows
    for (let i = 0; i < 38; i++) {
      const x = rng.range(0, 1920), y = rng.range(0, 1080), w = rng.range(80, 330);
      ctx.strokeStyle = rgba(rng.chance(0.5) ? '#3B2619' : '#C08A59', rng.range(0.12, 0.34)); ctx.lineWidth = rng.range(4, 14);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + w * 0.3, y - 26, x + w * 0.6, y + 26, x + w, y - 8); ctx.stroke(); bg++;
    }
    bg += dirtPatch(ctx, 0, 0, 1920, 1080, 45, 48);
    // corner foliage and clover
    for (const [cx, cy, side] of [[0, 0, 1], [1920, 0, -1], [0, 1080, 1], [1920, 1080, -1]]) {
      for (let i = 0; i < 12; i++) grassBlade(ctx, cx + side * rng.range(0, 280), cy + rng.range(-160, 40), rng.range(60, 180), rng.range(-30, 30), rng.range(8, 16), rng.pick(['#4C7B45', '#729A54', '#335E3D', '#8CAB5C']), 0.9), fg++;
      for (let i = 0; i < 5; i++) leaf(ctx, cx + side * rng.range(20, 240), cy + rng.range(-160, 60), rng.range(44, 90), rng.range(16, 30), rng.range(0, TAU), rng.pick(['#53854A', '#6B9A56', '#3E6D43']), { veins: 4 }), fg++;
    }
    for (let i = 0; i < 24; i++) pebble(ctx, rng.range(20, 1900), rng.range(20, 1060), rng.range(6, 18), rng.range(4, 10), rng.range(0, TAU), i + 33), fg++;
    for (let i = 0; i < 28; i++) crumb(ctx, rng.range(20, 1900), rng.range(20, 1060), rng.range(3, 8), i + 133, rng.pick(['#D9A35B', '#B8834B', '#F0CE8E'])), fg++;
    const pool = ctx.createRadialGradient(960, 500, 20, 960, 540, 800);
    pool.addColorStop(0, 'rgba(255,224,156,0.26)'); pool.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = pool; ctx.fillRect(0, 0, 1920, 1080);
    if (cloudShadows) drawCloudShadows(ctx, t, 2, 0.16);
    motes(ctx, t, 22, { x: 0, y: 0, w: 1920, h: 1080, alpha: 0.4, seed: 'gt-motes' });
    drawVignette(ctx, 1920, 1080, 0.42); drawGrain(ctx, 1920, 1080, 0.055);
    return counts('gardenSoil.topdown.' + variant, bg, fg);
  }
  // sky/horizon band, soft and low so action plane dominates
  bg += skyAndHedge(ctx, t, {
    top: variant === 'cloudy' ? '#B9CDD0' : dry ? '#F2E4B8' : '#D6E8CF',
    mid: variant === 'cloudy' ? '#A9C0C0' : dry ? '#E7CF92' : '#B4D0AA',
    horizon: variant === 'cloudy' ? '#7E9D9A' : dry ? '#C7A56B' : '#86AC86',
    sun: variant !== 'cloudy', warm: dry ? 0.08 : 0, dimension: 'garden',
  });
  // blurred background shrubs, low density
  for (let i = 0; i < 14; i++) {
    const x = rng.range(-60, 1980), y = 300 + rng.range(-30, 50), r = rng.range(50, 140);
    ctx.fillStyle = rgba(variant === 'cloudy' ? '#3F6660' : dry ? '#6F8B4E' : '#3F704E', 0.42);
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.8, 0, 0, TAU); ctx.fill(); bg++;
  }
  // soil surface
  const sg = ctx.createLinearGradient(0, 350, 0, 1080);
  if (dry) { sg.addColorStop(0, '#C7955E'); sg.addColorStop(0.38, '#A87545'); sg.addColorStop(1, '#5C3B25'); }
  else if (variant === 'cloudy') { sg.addColorStop(0, '#8A6547'); sg.addColorStop(0.4, '#725036'); sg.addColorStop(1, '#3E2A1D'); }
  else { sg.addColorStop(0, '#B07A4D'); sg.addColorStop(0.34, '#8E5E3B'); sg.addColorStop(1, '#4E3423'); }
  ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(0, 390); ctx.bezierCurveTo(500, 360, 1300, 420, 1920, 380); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath(); ctx.fill();
  // warm light pool
  const pool = ctx.createRadialGradient(1000, 680, 30, 1000, 700, 760);
  pool.addColorStop(0, dry ? 'rgba(255,235,170,0.4)' : 'rgba(255,218,140,0.28)'); pool.addColorStop(1, 'rgba(255,210,130,0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 360, 1920, 720);
  // furrows and soil texture bands
  for (let i = 0; i < 20; i++) {
    const y = 420 + i * 32 + rng.range(-10, 10);
    ctx.strokeStyle = rgba(rng.chance(0.5) ? '#3C281B' : '#D8A56F', rng.range(0.08, 0.22)); ctx.lineWidth = rng.range(4, 14);
    ctx.beginPath(); ctx.moveTo(-20, y); ctx.bezierCurveTo(500, y - 26, 1300, y + 24, 1940, y - 12); ctx.stroke(); bg++;
  }
  bg += dirtPatch(ctx, 0, 400, 1920, 660, 55 + (dry ? 7 : 0), 46, dry ? ['#6B4529', '#D6AA6B', '#4A2F1D', '#9A693F'] : ['#4B3020', '#7F5537', '#A06B45', '#2F1F16']);
  // dry cracks
  if (dry) {
    for (let i = 0; i < 12; i++) {
      const x = rng.range(40, 1880), y = rng.range(520, 1000), len = rng.range(80, 280);
      const pts = []; let px = x, py = y;
      for (let k = 0; k < 5; k++) { pts.push([px, py]); px += len / 4; py += rng.range(-20, 20); }
      crackPath(ctx, pts, rng.range(4, 9), '#3B2517', 0.7); bg++;
      const bx = x + len * 0.45, by = y; crackPath(ctx, [[bx, by], [bx + 26, by + 28], [bx + 38, by + 62]], 4, '#3B2517', 0.55); bg++;
    }
  }
  // mid-ground grass tufts and clover at the horizon
  for (let i = 0; i < 26; i++) {
    const x = rng.range(0, 1920), y = 392 + rng.range(-12, 22);
    for (let k = 0; k < 3; k++) grassBlade(ctx, x + k * 9, y, rng.range(40, 88), rng.range(-20, 20), rng.range(4, 7), rng.pick(dry ? ['#8C9A4D', '#B0A359', '#6A7F43'] : ['#5A884A', '#7AA152', '#416E46']), 0.88);
    bg += 3;
  }
  for (let i = 0; i < 10; i++) leaf(ctx, rng.range(20, 1900), rng.range(420, 560), rng.range(36, 72), rng.range(12, 24), rng.range(0, TAU), rng.pick(dry ? ['#B59B4E', '#CDB25E', '#8E7A3F'] : ['#4C7D46', '#6A9653', '#3A6640']), { veins: 4 }), bg++;
  // mid foreground pebbles, clover, crumbs
  for (let i = 0; i < 20; i++) pebble(ctx, rng.range(30, 1890), rng.range(620, 1030), rng.range(8, 24), rng.range(5, 13), rng.range(-0.4, 0.4), i + 200), bg++;
  for (let i = 0; i < 24; i++) crumb(ctx, rng.range(30, 1890), rng.range(560, 1040), rng.range(3, 7), i + 280, rng.pick(dry ? ['#D2B06E', '#A37F49'] : ['#D9A35B', '#B8834B', '#8E6337'])), fg++;
  for (let i = 0; i < 12; i++) seedHusk(ctx, rng.range(20, 1900), rng.range(600, 1030), rng.range(12, 26), rng.range(0, TAU), i + 390), fg++;
  for (let i = 0; i < 9; i++) {
    const x = rng.range(40, 1880), y = rng.range(540, 1010);
    ctx.strokeStyle = '#4E7B45'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 42); ctx.stroke();
    for (let k = 0; k < 3; k++) { ctx.fillStyle = rgba('#7CA85A', 0.9); ctx.beginPath(); ctx.arc(x + Math.cos(k * 2.1 + 0.4) * 11, y - 46 + Math.sin(k * 2.1 + 0.4) * 11, 11, 0, TAU); ctx.fill(); }
    fg += 4;
  }
  // foreground grass silhouette corners and lower frame
  for (let i = 0; i < 30; i++) {
    const left = i < 16; const x = left ? rng.range(-30, 360) : rng.range(1560, 1960);
    grassBlade(ctx, x, 1110, rng.range(130, 320), rng.range(-50, 50) + (left ? 26 : -26), rng.range(10, 22), rng.pick(dry ? ['#4E5F32', '#6F7B3D', '#3A4B2B'] : ['#224933', '#396541', '#57814B']), 0.95); fg++;
  }
  // sun / heat shimmer
  if (dry) {
    sunDisc(ctx, 1460, 130, 92, t, 12, '#FFE8A6', 0.9);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 8; i++) { const yy = 250 + i * 18 + Math.sin(t * 2 + i) * 5; ctx.strokeStyle = `rgba(255,240,190,${0.06 + 0.03 * Math.sin(t * 3 + i)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(1100, yy); ctx.quadraticCurveTo(1400, yy - 14, 1800, yy + 6); ctx.stroke(); fg++; }
    ctx.restore();
    bg += 12; // sun rays counted as background rays
  }
  // cloud shadows
  if (cloudShadows) drawCloudShadows(ctx, t, variant === 'cloudy' ? 3 : 2, variant === 'cloudy' ? 0.2 : 0.16);
  bg += motes(ctx, t, 28, { x: 100, y: 280, w: 1700, h: 720, alpha: dry ? 0.4 : 0.5, seed: 'garden-motes-' + variant });
  drawLightShafts(ctx, 1920, 1080, t, dry ? 0.14 : 0.12, dry ? 1200 : 260);
  drawVignette(ctx, 1920, 1080, 0.42); drawGrain(ctx, 1920, 1080, 0.055);
  return counts('gardenSoil.' + variant, bg, fg);
}

function drawCloudShadows(ctx, t, count = 2, alpha = 0.16) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = ((t * 22 + i * 980) % 2600) - 340;
    const y = 350 + i * 360;
    const g = ctx.createRadialGradient(x, y, 30, x, y, 520);
    g.addColorStop(0, `rgba(22,38,46,${alpha})`); g.addColorStop(0.55, `rgba(22,38,46,${alpha * 0.6})`); g.addColorStop(1, 'rgba(22,38,46,0)');
    ctx.fillStyle = g; ctx.save(); ctx.translate(x, y); ctx.scale(1.5, 0.55); ctx.translate(-x, -y); ctx.beginPath(); ctx.arc(x, y, 520, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.restore();
  return count;
}

// ---------------------------------------------------------------------------
// SET 5: underground cross-section (queen chamber, refuse chamber)
function gardenCrossSection(ctx, t, opts = {}) {
  const { mode = 'queen', warm = 1 } = opts;
  const rng = makeRng('section-' + mode);
  let bg = 0, fg = 0;
  // top surface strip
  ctx.fillStyle = linear(ctx, 0, 0, 0, 130, [[0, '#7DA35E'], [1, '#4D6941']]);
  ctx.fillRect(0, 0, 1920, 130);
  for (let i = 0; i < 26; i++) { grassBlade(ctx, rng.range(0, 1920), 124, rng.range(30, 78), rng.range(-16, 16), rng.range(4, 8), rng.pick(['#7DA35E', '#5A8648', '#A0B96C']), 0.9); bg++; }
  // soil strata
  const sg = ctx.createLinearGradient(0, 100, 0, 1080);
  if (mode === 'refuse') { sg.addColorStop(0, '#5C402C'); sg.addColorStop(0.45, '#3C2A1F'); sg.addColorStop(1, '#221811'); }
  else { sg.addColorStop(0, '#7A5336'); sg.addColorStop(0.4, '#5D3D29'); sg.addColorStop(1, '#2F1F16'); }
  ctx.fillStyle = sg; ctx.fillRect(0, 112, 1920, 980);
  // strata bands
  for (let i = 0; i < 9; i++) {
    const y = 220 + i * 100 + rng.range(-16, 16);
    ctx.strokeStyle = rgba(rng.chance(0.5) ? '#2B1C13' : '#A1704B', rng.range(0.12, 0.3)); ctx.lineWidth = rng.range(8, 22);
    ctx.beginPath(); ctx.moveTo(-20, y); ctx.bezierCurveTo(500, y - 34, 1300, y + 30, 1940, y - 12); ctx.stroke(); bg++;
  }
  // pebbles and soil clods
  for (let i = 0; i < 42; i++) { const x = rng.range(0, 1920), y = rng.range(160, 1060); pebble(ctx, x, y, rng.range(10, 34), rng.range(6, 18), rng.range(0, TAU), i + (mode === 'refuse' ? 300 : 100)); bg++; }
  bg += dirtPatch(ctx, 0, 130, 1920, 950, mode === 'refuse' ? 71 : 72, 44, ['#2C1D14', '#6C4A32', '#8E5E3B', '#3E2A1E']);
  // roots hanging from surface
  for (let i = 0; i < 12; i++) {
    const x = rng.range(60, 1880), len = rng.range(90, 280);
    ctx.strokeStyle = rgba('#3A2A1A', 0.85); ctx.lineWidth = rng.range(4, 10); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 120); ctx.bezierCurveTo(x - 24, 120 + len * 0.3, x + 28, 120 + len * 0.65, x - 8, 120 + len); ctx.stroke();
    ctx.strokeStyle = rgba('#C6986A', 0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 2, 124); ctx.bezierCurveTo(x - 26, 150 + len * 0.3, x + 26, 160 + len * 0.65, x - 10, 118 + len); ctx.stroke(); bg++;
  }
  // warm glow from chamber
  const glow = ctx.createRadialGradient(960, 650, 60, 960, 650, 760);
  glow.addColorStop(0, mode === 'refuse' ? `rgba(255,176,90,${0.16 * warm})` : `rgba(255,192,104,${0.34 * warm})`);
  glow.addColorStop(0.5, mode === 'refuse' ? 'rgba(180,110,60,0.05)' : 'rgba(230,150,70,0.12)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 100, 1920, 980);
  // main chamber: large organic oval with darker interior and rim
  const cx = 960, cy = 650, rx = mode === 'refuse' ? 500 : 560, ry = mode === 'refuse' ? 220 : 250;
  ctx.save();
  // chamber shadow / rim
  ctx.fillStyle = 'rgba(14,9,6,0.62)'; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 26, ry + 24, 0, 0, TAU); ctx.fill();
  const cg = ctx.createRadialGradient(cx, cy - 40, 30, cx, cy, rx);
  cg.addColorStop(0, mode === 'refuse' ? '#4A3324' : '#5A3B28'); cg.addColorStop(0.6, mode === 'refuse' ? '#33221A' : '#3A261A'); cg.addColorStop(1, '#1B110C');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(22,13,8,0.9)'; ctx.lineWidth = 8; ctx.stroke();
  ctx.strokeStyle = rgba('#FFCE8E', 0.28); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy - 4, rx - 10, ry - 10, 0, Math.PI * 1.05, Math.PI * 1.65); ctx.stroke();
  ctx.restore(); bg++;
  // tunnels leading off chamber (2 on sides + one down)
  const tunnels = mode === 'refuse'
    ? [[[cx - rx + 30, cy - 60], [300, 560], [120, 620], [-30, 600]], [[cx + rx - 30, cy + 40], [1500, 710], [1760, 700], [1950, 690]], [[cx, cy + ry - 20], [900, 900], [980, 1040], [940, 1100]]]
    : [[[cx - rx + 40, cy - 40], [250, 560], [110, 610], [-40, 580]], [[cx + rx - 40, cy - 20], [1620, 550], [1800, 610], [1950, 590]], [[cx - 90, cy + ry - 24], [780, 900], [860, 1040], [820, 1100]], [[cx + 150, cy + ry - 30], [1250, 860], [1400, 940], [1480, 1100]]];
  for (const pts of tunnels) {
    ctx.save();
    ctx.strokeStyle = '#1B110C'; ctx.lineWidth = 120; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    ctx.strokeStyle = '#38251A'; ctx.lineWidth = 96; ctx.stroke();
    ctx.strokeStyle = rgba('#FFC687', 0.13); ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1] - 26); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1] - 26); ctx.stroke();
    ctx.restore(); bg++;
  }
  if (mode === 'queen') {
    // egg piles/nurse areas as warm patches inside chamber (actual ants/eggs drawn by scene)
    for (let i = 0; i < 6; i++) {
      const a = -2.6 + i * 0.92, px = cx + Math.cos(a) * 340, py = cy + 50 + Math.sin(a) * 110;
      const pg = ctx.createRadialGradient(px, py, 4, px, py, 110);
      pg.addColorStop(0, 'rgba(255,224,170,0.26)'); pg.addColorStop(1, 'rgba(255,210,150,0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(px, py, 110, 46, 0, 0, TAU); ctx.fill(); fg++;
    }
  } else {
    // refuse chamber: dark organic mounds at floor and scattered husks (scene adds corpses)
    for (let i = 0; i < 5; i++) {
      const px = cx - 360 + i * 180, py = cy + 150 - Math.abs(i - 2) * 20;
      ctx.fillStyle = 'rgba(20,13,9,0.6)'; ctx.beginPath(); ctx.ellipse(px, py, 120, 44, 0, 0, TAU); ctx.fill(); fg++;
    }
  }
  // foreground soil crumbs / pebbles at lower corners
  for (let i = 0; i < 36; i++) { const x = rng.chance(0.5) ? rng.range(0, 260) : rng.range(1660, 1920); pebble(ctx, x, rng.range(820, 1060), rng.range(10, 26), rng.range(6, 14), rng.range(0, TAU), i + 900); fg++; }
  // motes in warm light
  fg += motes(ctx, t, 24, { x: 340, y: 280, w: 1240, h: 560, color: '#FFE0A6', alpha: 0.4, seed: 'section-motes-' + mode });
  drawVignette(ctx, 1920, 1080, 0.52); drawGrain(ctx, 1920, 1080, 0.06);
  return counts('gardenCrossSection.' + mode, bg, fg);
}

// ---------------------------------------------------------------------------
// SET 6: riverbank cross-section with flood control
const RIVERBANK = { waterBaseY: 420, bankTopY: 400, bankEdgeX: 520, chamberY: 690 };
function riverbank(ctx, t, opts = {}) {
  const { flood = 0, rain: rainAmt = 0, highWater = false, storm = true } = opts;
  // flood: 0 low river, 1 water over bank and filling soil down to bottom
  const rng = makeRng('riverbank');
  let bg = 0, fg = 0;
  // sky storm
  bg += skyAndHedge(ctx, t, { top: storm ? '#5D7078' : '#C5DAD0', mid: storm ? '#7C8C8B' : '#B4CDBB', horizon: storm ? '#A9A28E' : '#D6CFA8', sun: !storm, dimension: 'river' });
  // storm clouds
  for (let i = 0; i < 16; i++) {
    const x = rng.range(-80, 2000), y = rng.range(10, 210), rx = rng.range(140, 380), ry = rx * rng.range(0.2, 0.42);
    ctx.fillStyle = rgba(storm ? '#2F444C' : '#FFFFFF', storm ? rng.range(0.22, 0.5) : 0.15);
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); bg++;
  }
  // distant lowland tree line
  for (let i = 0; i < 24; i++) {
    const x = rng.range(-20, 1940), y = 300 + rng.range(-16, 30), r = rng.range(24, 70);
    ctx.fillStyle = rgba(storm ? '#334E4E' : '#4D7958', 0.55); ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.7, 0, 0, TAU); ctx.fill(); bg++;
  }
  // land / bank shape: top at y=400 from edge x=520 to right; soil below
  ctx.save();
  // soil block
  ctx.beginPath(); ctx.moveTo(RIVERBANK.bankEdgeX - 30, 400); ctx.bezierCurveTo(760, 380, 1300, 420, 1950, 388); ctx.lineTo(1950, 1100); ctx.lineTo(-20, 1100); ctx.lineTo(-20, 420); ctx.lineTo(RIVERBANK.bankEdgeX - 60, 410); ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, 380, 0, 1080, [[0, '#7C563A'], [0.3, '#5E3F2A'], [1, '#2A1B13']]);
  ctx.fill(); bg++;
  // surface grass strip on bank
  ctx.fillStyle = linear(ctx, RIVERBANK.bankEdgeX, 380, 1920, 380, [[0, '#6B8E4C'], [1, '#86A85A']]);
  ctx.beginPath(); ctx.moveTo(RIVERBANK.bankEdgeX - 20, 404); ctx.bezierCurveTo(760, 376, 1300, 414, 1950, 380); ctx.lineTo(1950, 420); ctx.bezierCurveTo(1300, 450, 760, 414, RIVERBANK.bankEdgeX - 10, 430); ctx.closePath(); ctx.fill();
  // soil layers
  for (let i = 0; i < 8; i++) {
    const y = 500 + i * 72;
    ctx.strokeStyle = rgba(rng.chance(0.5) ? '#2B1B12' : '#A6744E', rng.range(0.14, 0.3)); ctx.lineWidth = rng.range(7, 18);
    ctx.beginPath(); ctx.moveTo(380, y); ctx.bezierCurveTo(800, y - 24, 1400, y + 22, 1940, y - 8); ctx.stroke(); bg++;
  }
  bg += dirtPatch(ctx, 420, 420, 1500, 650, 88, 40, ['#3D281B', '#7B5237', '#9C6A45', '#281A12']);
  for (let i = 0; i < 26; i++) { pebble(ctx, rng.range(560, 1900), rng.range(520, 1050), rng.range(12, 32), rng.range(7, 16), rng.range(0, TAU), i + 600); bg++; }
  // underground chambers/tunnels in the bank
  const chambers = [[980, 640, 190, 84], [1420, 700, 220, 92], [760, 860, 170, 76], [1250, 910, 200, 80]];
  // tunnel shafts from surface
  ctx.strokeStyle = '#20130C'; ctx.lineWidth = 54; ctx.lineCap = 'round';
  for (const [cx, cy] of chambers) {
    ctx.beginPath(); ctx.moveTo(cx - 120, 424); ctx.bezierCurveTo(cx - 80, 480, cx - 30, cy - 120, cx, cy); ctx.stroke();
    ctx.strokeStyle = '#3E291C'; ctx.lineWidth = 38; ctx.stroke(); ctx.strokeStyle = '#20130C'; ctx.lineWidth = 54;
  }
  for (const [cx, cy, rx, ry] of chambers) {
    ctx.fillStyle = 'rgba(16,10,7,0.68)'; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 14, ry + 12, -0.05, 0, TAU); ctx.fill();
    ctx.fillStyle = linear(ctx, cx, cy - ry, cx, cy + ry, [[0, '#4A3121'], [1, '#261810']]); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.05, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(18,11,8,0.85)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = rgba('#D9A678', 0.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy - 3, rx - 8, ry - 8, -0.05, Math.PI * 1.05, Math.PI * 1.65); ctx.stroke(); bg++;
  }
  // roots along bank edge
  for (let i = 0; i < 9; i++) {
    const x = 580 + i * 36, len = rng.range(80, 230);
    ctx.strokeStyle = rgba('#34231A', 0.85); ctx.lineWidth = rng.range(4, 8);
    ctx.beginPath(); ctx.moveTo(x, 420); ctx.bezierCurveTo(x - 22, 420 + len * 0.35, x + 22, 420 + len * 0.7, x - 6, 420 + len); ctx.stroke(); bg++;
  }
  // grass blades on bank top
  for (let i = 0; i < 48; i++) { const x = rng.range(530, 1900); grassBlade(ctx, x, 410 + rng.range(-6, 8), rng.range(24, 64), rng.range(-16, 16), rng.range(4, 7), rng.pick(['#6B8E4C', '#89A85A', '#4A7244']), 0.85); fg++; }
  ctx.restore();

  // river water: left of bank edge, water surface y rises with flood
  const baseY = 420;
  const waterTop = lerp(baseY, 352, clamp(flood * 1.4)); // low river to bank top
  ctx.save();
  // clip river region left of bank
  ctx.beginPath(); ctx.moveTo(-20, waterTop); ctx.lineTo(RIVERBANK.bankEdgeX + 10, waterTop); ctx.lineTo(RIVERBANK.bankEdgeX - 50, 430); ctx.lineTo(RIVERBANK.bankEdgeX - 70, 1100); ctx.lineTo(-20, 1100); ctx.closePath();
  const wg = ctx.createLinearGradient(0, waterTop, 0, 1080);
  wg.addColorStop(0, storm ? '#6C8B8B' : '#5E9B96'); wg.addColorStop(0.4, '#2A6469'); wg.addColorStop(1, '#0C2F3A');
  ctx.fillStyle = wg; ctx.fill();
  // river current lines
  for (let i = 0; i < 14; i++) {
    const yy = waterTop + 20 + i * 34 + Math.sin(t * 1.3 + i) * 4;
    ctx.strokeStyle = rgba('#CDEBEA', rng.range(0.07, 0.2)); ctx.lineWidth = rng.range(2, 5);
    ctx.beginPath(); ctx.moveTo(-20, yy); ctx.quadraticCurveTo(200, yy - 12, 400, yy + 2); ctx.stroke(); fg++;
  }
  ctx.restore(); fg++;
  // waterline highlight
  ctx.strokeStyle = 'rgba(214,245,236,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20, waterTop); ctx.lineTo(RIVERBANK.bankEdgeX + 12, waterTop); ctx.stroke();

  // flooding over bank: water sheet from left to right and down into soil
  const over = clamp((flood - 0.25) / 0.75);
  if (over > 0) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    const sheetY = waterTop - 2;
    const reach = lerp(RIVERBANK.bankEdgeX, 1950, easeInOutCubic(clamp(over * 1.5)));
    ctx.beginPath(); ctx.moveTo(-20, sheetY); ctx.lineTo(reach, sheetY + 18); ctx.lineTo(reach + 30, 470); ctx.lineTo(RIVERBANK.bankEdgeX - 20, 470); ctx.closePath();
    const sg = ctx.createLinearGradient(0, sheetY, 0, 480);
    sg.addColorStop(0, 'rgba(126,174,172,0.85)'); sg.addColorStop(0.4, 'rgba(40,104,110,0.86)'); sg.addColorStop(1, 'rgba(14,54,64,0.9)');
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = 'rgba(224,247,238,0.55)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20, sheetY); ctx.lineTo(reach, sheetY + 18); ctx.stroke();
    // sheet ripple strokes
    for (let i = 0; i < 12; i++) { const x = (i * 160 + t * 50) % 1900; if (x < reach) { ctx.strokeStyle = 'rgba(225,247,238,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, sheetY + 16 + (i % 3) * 14); ctx.lineTo(x + 90, sheetY + 13 + (i % 3) * 14); ctx.stroke(); fg++; } }
    ctx.restore();
  }
  // soil fully flooded from top down when flood is high
  const fill = clamp((flood - 0.35) / 0.65);
  if (fill > 0) {
    const floodBottom = lerp(440, 1100, easeInOutCubic(fill));
    ctx.save();
    ctx.beginPath(); ctx.moveTo(RIVERBANK.bankEdgeX - 30, 400); ctx.bezierCurveTo(760, 380, 1300, 420, 1950, 388); ctx.lineTo(1950, floodBottom); ctx.lineTo(0, floodBottom); ctx.lineTo(RIVERBANK.bankEdgeX - 50, 430); ctx.closePath();
    const fg2 = ctx.createLinearGradient(0, 380, 0, floodBottom);
    fg2.addColorStop(0, 'rgba(52,112,116,0.82)'); fg2.addColorStop(0.5, 'rgba(18,70,82,0.86)'); fg2.addColorStop(1, 'rgba(10,42,54,0.9)');
    ctx.fillStyle = fg2; ctx.fill();
    ctx.strokeStyle = 'rgba(184,230,226,0.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(RIVERBANK.bankEdgeX - 20, 404); ctx.bezierCurveTo(760, 384, 1300, 424, 1950, 392); ctx.stroke();
    // submerged bubbles
    const rngb = makeRng('bank-bubbles');
    for (let i = 0; i < 16; i++) {
      const bx = 620 + rngb.next() * 1220, ph = rngb.next() * 10, by = floodBottom - ((t * 60 + ph * 90) % Math.max(60, floodBottom - 430));
      ctx.strokeStyle = rgba('#D5F2EE', 0.55); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 8, by, 5 + (i % 3) * 3, 0, TAU); ctx.stroke(); fg++;
    }
    ctx.restore();
  }
  // rain
  if (rainAmt > 0) { ctx.save(); ctx.globalAlpha = rainAmt; bg += rain(ctx, t, 46, { seed: 'bank-rain', angle: -0.2, alpha: 0.55, len: 46 }); ctx.restore(); }
  // storm wash / vignette
  if (storm) { ctx.fillStyle = 'rgba(24,44,52,0.16)'; ctx.fillRect(0, 0, 1920, 1080); }
  drawVignette(ctx, 1920, 1080, 0.44); drawGrain(ctx, 1920, 1080, 0.055);
  return counts('riverbank.' + (highWater ? 'high' : 'normal'), bg, fg);
}

// ---------------------------------------------------------------------------
// SET 7: top-down flood water
function waterTopdown(ctx, t, opts = {}) {
  const { storm = true } = opts;
  const rng = makeRng('water');
  let bg = 0, fg = 0;
  const g = ctx.createLinearGradient(0, 0, 1920, 1080);
  g.addColorStop(0, storm ? '#2A5E69' : '#3F8085'); g.addColorStop(0.5, storm ? '#164450' : '#2C6D74'); g.addColorStop(1, '#0A2C38');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
  // submerged ground / light caustics
  for (let i = 0; i < 18; i++) {
    const x = rng.range(-100, 2000), y = rng.range(-60, 1100), rx = rng.range(140, 360);
    ctx.strokeStyle = rgba('#9BD9D2', rng.range(0.04, 0.12)); ctx.lineWidth = rng.range(4, 14);
    ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 0.4 + i) * 24, y, rx, rx * 0.34, rng.range(-0.4, 0.4), 0, TAU); ctx.stroke(); bg++;
  }
  // ripple bands
  for (let i = 0; i < 24; i++) {
    const x = rng.range(0, 1920), y = rng.range(0, 1080), r = 60 + ((t * 50 + i * 130) % 360);
    ctx.strokeStyle = rgba('#C7EEE6', 0.16 * (1 - r / 420)); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); bg++;
  }
  // floating debris, leaves, grass bits
  for (let i = 0; i < 18; i++) {
    const x = rng.range(40, 1880) + Math.sin(t * 0.3 + i) * 20, y = rng.range(40, 1040) + Math.cos(t * 0.24 + i * 1.3) * 16;
    if (i % 3 === 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(rng.range(0, TAU) + t * 0.12); ctx.fillStyle = rgba('#C9B072', 0.75); ctx.beginPath(); ctx.ellipse(0, 0, rng.range(14, 30), rng.range(5, 10), 0, 0, TAU); ctx.fill(); ctx.restore(); bg++; }
    else { grassBlade(ctx, x, y, rng.range(24, 60), rng.range(-20, 20), 4, '#6B8E4C', 0.7); bg++; }
  }
  // rain rings & streaks
  for (let i = 0; i < 30; i++) {
    const x = rng.range(20, 1900), y = rng.range(20, 1060), ph = (t * rng.range(0.4, 0.8) + rng.next()) % 1;
    ctx.strokeStyle = rgba('#D5F2EE', 0.34 * (1 - ph)); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 6 + ph * 40, 0, TAU); ctx.stroke(); fg++;
  }
  fg += rain(ctx, t, 36, { seed: 'water-rain', alpha: 0.34, angle: -0.24, len: 38 });
  // specular glints
  for (let i = 0; i < 16; i++) { const x = rng.range(40, 1880), y = rng.range(40, 1040); star4(ctx, x + Math.sin(t + i) * 10, y, rng.range(3, 8), '#E4FBF5', 0.3 + 0.2 * Math.sin(t * 2 + i)); fg++; }
  drawVignette(ctx, 1920, 1080, 0.46); drawGrain(ctx, 1920, 1080, 0.05);
  return counts('waterTopdown', bg, fg);
}

// ---------------------------------------------------------------------------
// SET 8: chaparral (dry hills, shrubs, hot sun) for horned lizard sequence
const CHAPARRAL = { groundY: 800 };
function chaparral(ctx, t, opts = {}) {
  const rng = makeRng('chaparral');
  let bg = 0, fg = 0;
  const g = ctx.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, '#BFD9D2'); g.addColorStop(0.45, '#E7D8B0'); g.addColorStop(1, '#D9B77A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 680);
  sunDisc(ctx, 1500, 150, 88, t, 12, '#FFE6A0', 0.92);
  // distant hills
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath(); ctx.moveTo(-20, 460 + layer * 24);
    for (let x = -20; x <= 1940; x += 80) ctx.lineTo(x, 420 + layer * 30 + Math.sin(x * 0.004 + layer * 2) * 54 + Math.sin(x * 0.012 + layer) * 18);
    ctx.lineTo(1940, 760); ctx.lineTo(-20, 760); ctx.closePath();
    ctx.fillStyle = ['rgba(132,142,114,0.75)', 'rgba(155,145,103,0.85)', 'rgba(179,152,102,0.92)'][layer]; ctx.fill(); bg++;
  }
  // chaparral shrub masses
  for (let i = 0; i < 22; i++) {
    const x = rng.range(-40, 1960), y = 500 + rng.range(-40, 90), r = rng.range(50, 130);
    ctx.fillStyle = rgba(rng.chance(0.5) ? '#4F6A46' : '#66794A', 0.86);
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(k * 1.3) * r * 0.45, y + Math.sin(k * 1.3) * r * 0.24, r * rng.range(0.45, 0.7), 0, TAU); ctx.fill(); bg++; }
  }
  // dry ground
  const gg = ctx.createLinearGradient(0, 560, 0, 1080);
  gg.addColorStop(0, '#C49A61'); gg.addColorStop(0.4, '#A87949'); gg.addColorStop(1, '#6A482D');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, 610); ctx.bezierCurveTo(500, 570, 1400, 620, 1920, 580); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath(); ctx.fill();
  const pool = ctx.createRadialGradient(1100, 760, 30, 1100, 760, 720);
  pool.addColorStop(0, 'rgba(255,232,170,0.34)'); pool.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 540, 1920, 540);
  bg += dirtPatch(ctx, 0, 600, 1920, 480, 101, 44, ['#7A5532', '#D5A56A', '#513520', '#9D6F43']);
  // dry cracks
  for (let i = 0; i < 8; i++) { const x = rng.range(40, 1880), y = rng.range(660, 1020), pts = []; let px = x, py = y; for (let k = 0; k < 5; k++) { pts.push([px, py]); px += 46; py += rng.range(-14, 14); } crackPath(ctx, pts, rng.range(4, 8), '#4B301C', 0.62); bg++; }
  // tufts, stones, dry grass
  for (let i = 0; i < 28; i++) { const x = rng.range(20, 1900), y = rng.range(660, 1040); for (let k = 0; k < 3; k++) grassBlade(ctx, x + k * 8, y, rng.range(30, 66), rng.range(-20, 20), rng.range(4, 7), rng.pick(['#8E8F4C', '#B4A45A', '#6E7540']), 0.9); bg += 3; }
  for (let i = 0; i < 22; i++) pebble(ctx, rng.range(20, 1900), rng.range(650, 1040), rng.range(10, 30), rng.range(6, 16), rng.range(0, TAU), i + 800), fg++;
  // foreground shrubs at edges
  for (const [cx, cy] of [[-20, 980], [1950, 1010]]) {
    for (let k = 0; k < 10; k++) { ctx.fillStyle = rgba(k % 2 ? '#2F4B37' : '#3F5D40', 0.94); ctx.beginPath(); ctx.arc(cx + rng.range(-80, 80), cy + rng.range(-140, 80), rng.range(40, 90), 0, TAU); ctx.fill(); fg++; }
  }
  fg += motes(ctx, t, 26, { x: 80, y: 200, w: 1760, h: 760, alpha: 0.5, color: '#FFE7B0', seed: 'chap-motes' });
  // heat shimmer
  for (let i = 0; i < 6; i++) { ctx.strokeStyle = `rgba(255,238,180,${0.07 + 0.03 * Math.sin(t * 2 + i)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(900, 480 + i * 22); ctx.quadraticCurveTo(1300, 466 + i * 22 + Math.sin(t * 3 + i) * 6, 1800, 486 + i * 22); ctx.stroke(); fg++; }
  drawVignette(ctx, 1920, 1080, 0.4); drawGrain(ctx, 1920, 1080, 0.06);
  return counts('chaparral', bg, fg);
}

// ---------------------------------------------------------------------------
// SET 9: orchard leaf macro (aphid farming)
function orchardLeaf(ctx, t, opts = {}) {
  const rng = makeRng('orchard');
  let bg = 0, fg = 0;
  // out-of-focus orchard background
  ctx.fillStyle = '#355E3B'; ctx.fillRect(0, 0, 1920, 1080);
  for (let i = 0; i < 20; i++) {
    const x = rng.range(-100, 2000), y = rng.range(-100, 1150), r = rng.range(80, 260);
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, rgba(rng.pick(['#D7E8A0', '#9EC57A', '#F4E2A0']), 0.35)); g.addColorStop(1, 'rgba(30,70,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); bg++;
  }
  // huge leaf filling most of frame
  ctx.save();
  ctx.translate(960, 600); ctx.rotate(-0.1); ctx.scale(1, 0.84);
  const lg = ctx.createLinearGradient(-900, -500, 900, 500);
  lg.addColorStop(0, '#8FBF63'); lg.addColorStop(0.4, '#6C9E51'); lg.addColorStop(0.75, '#4C7F45'); lg.addColorStop(1, '#2F5B3C');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(-1040, 40); ctx.bezierCurveTo(-700, -510, 480, -540, 1030, -30);
  ctx.bezierCurveTo(560, 480, -620, 540, -1040, 40); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,50,28,0.8)'; ctx.lineWidth = 7; ctx.stroke();
  // midrib and vein network
  ctx.strokeStyle = rgba('#E8F1B8', 0.55); ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-1000, 20); ctx.bezierCurveTo(-300, -30, 400, -60, 1000, -24); ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const x = -760 + i * 96; const side = i % 2 ? -1 : 1;
    ctx.strokeStyle = rgba('#DCEAAE', 0.36); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 70, side * 130, x + 180, side * 330); ctx.stroke();
    ctx.strokeStyle = rgba('#DCEAAE', 0.2); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 56, side * 118); ctx.quadraticCurveTo(x + 150, side * 220, x + 280, side * 300); ctx.stroke();
    bg += 2;
  }
  // leaf texture cells
  for (let i = 0; i < 36; i++) {
    const x = rng.range(-850, 850), y = rng.range(-380, 380);
    ctx.strokeStyle = rgba('#234C2A', rng.range(0.06, 0.16)); ctx.lineWidth = rng.range(2, 6);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40, y - 20, x + 86, y + 6); ctx.stroke(); bg++;
  }
  // dew drops
  for (let i = 0; i < 30; i++) {
    const x = rng.range(-800, 820), y = rng.range(-320, 300), r = rng.range(8, 24);
    const dg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r);
    dg.addColorStop(0, 'rgba(255,255,240,0.95)'); dg.addColorStop(0.4, 'rgba(190,235,214,0.6)'); dg.addColorStop(1, 'rgba(30,80,50,0.2)');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,245,0.85)'; ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.22, 0, TAU); ctx.fill(); fg++;
  }
  ctx.restore();
  // soft sun pools
  const pool = ctx.createRadialGradient(600, 260, 30, 600, 260, 680);
  pool.addColorStop(0, 'rgba(255,248,196,0.2)'); pool.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, 1920, 1080);
  fg += motes(ctx, t, 30, { x: 100, y: 80, w: 1720, h: 920, alpha: 0.4, seed: 'orchard-motes' });
  // foreground leaves at corners
  leaf(ctx, -30, 1040, 420, 130, -0.5, '#2E5C3B', { veins: 6, light: false }); fg++;
  leaf(ctx, 1960, 100, 380, 120, 2.4, '#396A40', { veins: 6, light: false }); fg++;
  drawVignette(ctx, 1920, 1080, 0.44); drawGrain(ctx, 1920, 1080, 0.05);
  return counts('orchardLeaf', bg, fg);
}

// ---------------------------------------------------------------------------
// SET 10: cargo hold
const CARGO = { floorY: 800 };
function cargoHold(ctx, t, opts = {}) {
  const rng = makeRng('cargo');
  let bg = 0, fg = 0;
  const g = ctx.createLinearGradient(0, 0, 0, 1080);
  g.addColorStop(0, '#2C2118'); g.addColorStop(0.45, '#4A3322'); g.addColorStop(1, '#241811');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
  // plank walls
  for (let i = 0; i < 16; i++) {
    const x = i * 126;
    const wg = ctx.createLinearGradient(x, 0, x + 126, 0);
    wg.addColorStop(0, '#5A3F2A'); wg.addColorStop(0.5, '#6A4A31'); wg.addColorStop(1, '#3F2C1E');
    ctx.fillStyle = wg; ctx.fillRect(x, 80, 120, 620);
    ctx.strokeStyle = 'rgba(20,12,8,0.65)'; ctx.lineWidth = 5; ctx.strokeRect(x, 80, 120, 620);
    for (let k = 0; k < 3; k++) { const yy = 150 + k * 160 + rng.range(-20, 20); ctx.strokeStyle = rgba('#2A1B11', 0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 10, yy); ctx.bezierCurveTo(x + 40, yy - 12, x + 80, yy + 10, x + 110, yy - 2); ctx.stroke(); bg++; }
    // nail heads
    ctx.fillStyle = '#2B2420'; ctx.beginPath(); ctx.arc(x + 14, 100, 4.5, 0, TAU); ctx.arc(x + 106, 100, 4.5, 0, TAU); ctx.fill(); bg += 2;
  }
  // beams
  ctx.fillStyle = '#322318'; ctx.fillRect(0, 60, 1920, 42); ctx.fillRect(0, 680, 1920, 46);
  ctx.fillStyle = rgba('#B78A5A', 0.25); ctx.fillRect(0, 62, 1920, 5); ctx.fillRect(0, 682, 1920, 5);
  // floor planks in perspective
  ctx.fillStyle = '#5A3E2A';
  ctx.beginPath(); ctx.moveTo(0, 720); ctx.lineTo(1920, 720); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(22,13,8,0.6)'; ctx.lineWidth = 6;
  for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(960 + i * 90, 720); ctx.lineTo(960 + i * 230, 1080); ctx.stroke(); bg++; }
  for (let i = 0; i < 5; i++) { const yy = 750 + i * 72 + i * i * 5; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(1920, yy); ctx.stroke(); bg++; }
  bg += dirtPatch(ctx, 0, 730, 1920, 350, 202, 38, ['#2B1B12', '#8A6242', '#B78A5A', '#3E2A1E']);
  // porthole / lantern light shaft from top right
  ctx.save();
  const lampX = 1560, lampY = 150;
  const lg = ctx.createRadialGradient(lampX, lampY, 8, lampX, lampY, 500);
  lg.addColorStop(0, 'rgba(255,231,164,0.85)'); lg.addColorStop(0.16, 'rgba(255,205,120,0.35)'); lg.addColorStop(0.6, 'rgba(255,190,100,0.08)'); lg.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lampX, lampY, 500, 0, TAU); ctx.fill(); bg++;
  // lantern body
  ctx.strokeStyle = '#1B1410'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(lampX, 0); ctx.lineTo(lampX, lampY - 46); ctx.stroke();
  roundRect(ctx, lampX - 30, lampY - 46, 60, 86, 10); ctx.fillStyle = '#FFD98E'; ctx.fill(); ctx.strokeStyle = '#231A14'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = rgba('#FFF4CF', 0.55); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lampX - 10, lampY - 32); ctx.lineTo(lampX - 10, lampY + 22); ctx.stroke(); fg += 2;
  ctx.restore();
  // light shaft polygon
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const shg = ctx.createLinearGradient(lampX, lampY, 900, 1000);
  shg.addColorStop(0, 'rgba(255,220,150,0.26)'); shg.addColorStop(1, 'rgba(255,210,130,0)');
  ctx.fillStyle = shg; ctx.beginPath(); ctx.moveTo(lampX - 28, lampY); ctx.lineTo(lampX + 30, lampY); ctx.lineTo(1220, 1080); ctx.lineTo(520, 1080); ctx.closePath(); ctx.fill(); ctx.restore(); bg++;
  // straw + beans + fibres (crate bodies drawn by scene/props)
  for (let i = 0; i < 20; i++) {
    const x = rng.range(40, 1880), y = rng.range(760, 1040), a = rng.range(-0.8, 0.8);
    ctx.strokeStyle = rng.pick(['#D8B36A', '#B78C47', '#E9CD8C']); ctx.lineWidth = rng.range(2, 4); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * rng.range(30, 80), y + Math.sin(a) * rng.range(10, 32)); ctx.stroke(); fg++;
  }
  for (let i = 0; i < 12; i++) {
    const x = rng.range(40, 1880), y = rng.range(760, 1030);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rng.range(0, TAU)); ctx.fillStyle = rng.pick(['#6B3F28', '#8B5A34', '#C59B6A']);
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba('#2C1A10', 0.6); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(0, -2.5, 5, 0); ctx.stroke(); ctx.restore(); fg++;
  }
  for (let i = 0; i < 16; i++) {
    const x = rng.range(60, 1860), y = rng.range(740, 1040);
    ctx.strokeStyle = rgba('#E5C98C', 0.45); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 24, y - 16, x + rng.range(30, 70), y + rng.range(-10, 10)); ctx.stroke(); fg++;
  }
  fg += motes(ctx, t, 26, { x: 300, y: 100, w: 1400, h: 900, alpha: 0.5, color: '#FFE2AE', seed: 'cargo-motes' });
  drawVignette(ctx, 1920, 1080, 0.54); drawGrain(ctx, 1920, 1080, 0.06);
  return counts('cargoHold', bg, fg);
}

// ---------------------------------------------------------------------------
// SET 11: garden bench / field tray (M05 petri test intro)
function bench(ctx, t, opts = {}) {
  const rng = makeRng('bench');
  let bg = 0, fg = 0;
  // soft garden background
  bg += skyAndHedge(ctx, t, { top: '#D6E7D2', mid: '#B6D2B2', horizon: '#8EAD86', sun: true, dimension: 'bench' });
  for (let i = 0; i < 16; i++) {
    const x = rng.range(-40, 1960), y = 260 + rng.range(-30, 60), r = rng.range(70, 170);
    ctx.fillStyle = rgba(i % 2 ? '#3A6B4D' : '#5B8E5A', 0.32); ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.7, 0, 0, TAU); ctx.fill(); bg++;
  }
  // wooden bench top filling lower two thirds with perspective slats
  ctx.fillStyle = '#5A3D28'; ctx.beginPath(); ctx.moveTo(-40, 420); ctx.lineTo(1960, 390); ctx.lineTo(1960, 1100); ctx.lineTo(-40, 1100); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const y0 = 420 + i * 72 + i * i * 2.4;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + 66);
    g.addColorStop(0, i % 2 ? '#A77B52' : '#9C714A'); g.addColorStop(0.5, '#8A603F'); g.addColorStop(1, '#5C3E29');
    ctx.fillStyle = g; ctx.fillRect(-20, y0, 1960, 66);
    ctx.strokeStyle = 'rgba(30,18,10,0.65)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-20, y0); ctx.lineTo(1940, y0 - 14); ctx.stroke();
    for (let k = 0; k < 3; k++) { const yy = y0 + 16 + k * 16; ctx.strokeStyle = rgba('#3F2919', 0.24); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40 + k * 300, yy); ctx.bezierCurveTo(600, yy - 8, 1200, yy + 8, 1880, yy - 2); ctx.stroke(); bg++; }
    bg++;
  }
  bg += dirtPatch(ctx, 0, 430, 1920, 640, 301, 34, ['#3A2719', '#C29A6C', '#6F4F35']);
  // field tray centre (ellipse, stitched rim) on bench
  ctx.save();
  ctx.translate(960, 700);
  ctx.fillStyle = 'rgba(8,14,10,0.4)'; ctx.beginPath(); ctx.ellipse(16, 58, 610, 190, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = linear(ctx, 0, -160, 0, 180, [[0, '#D7C49B'], [1, '#A98F65']]); ctx.beginPath(); ctx.ellipse(0, 22, 580, 178, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6D5638'; ctx.lineWidth = 8; ctx.stroke();
  // stitched rim (24 stitches)
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; const x = Math.cos(a) * 560, y = 22 + Math.sin(a) * 166; ctx.strokeStyle = rgba('#4B3926', 0.75); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 12, y - 8); ctx.lineTo(x + 12, y + 8); ctx.stroke(); fg++; }
  // tray spots (16)
  for (let i = 0; i < 16; i++) { const a = rng.range(0, TAU), r = rng.range(0.2, 0.8); ctx.fillStyle = rgba('#5A4A35', rng.range(0.1, 0.26)); ctx.beginPath(); ctx.ellipse(Math.cos(a) * 480 * r, 22 + Math.sin(a) * 132 * r, rng.range(16, 42), rng.range(8, 18), rng.range(0, TAU), 0, TAU); ctx.fill(); bg++; }
  ctx.restore();
  // pebbles/crumbs/shadow motes around tray
  for (let i = 0; i < 20; i++) pebble(ctx, rng.range(40, 1880), rng.range(520, 1040), rng.range(8, 22), rng.range(5, 12), rng.range(0, TAU), i + 320), fg++;
  for (let i = 0; i < 14; i++) crumb(ctx, rng.range(40, 1880), rng.range(520, 1040), rng.range(3, 7), i + 340), fg++;
  // foreground leaves at corners
  leaf(ctx, 30, 1060, 300, 90, -0.5, '#3B6C44', { veins: 6, light: false }); fg++;
  leaf(ctx, 1900, 40, 280, 86, 2.3, '#4E7E4B', { veins: 6, light: false }); fg++;
  bg += motes(ctx, t, 26, { x: 150, y: 120, w: 1620, h: 760, alpha: 0.5, seed: 'bench-motes' });
  drawCloudShadows(ctx, t, 2, 0.12);
  drawVignette(ctx, 1920, 1080, 0.42); drawGrain(ctx, 1920, 1080, 0.055);
  return counts('bench', bg, fg);
}

// ---------------------------------------------------------------------------
// SET 12: petri dish on garden soil, top-down
const PETRI = { cx: 960, cy: 540, r: 350 };
function petri(ctx, t, opts = {}) {
  let c = gardenSoil(ctx, t, { variant: 'sunny', topdown: true, cloudShadows: true });
  const rng = makeRng('petri');
  let bg = 8, fg = 10;
  ctx.save(); ctx.translate(PETRI.cx, PETRI.cy);
  // shadow
  ctx.fillStyle = 'rgba(8,14,10,0.48)'; ctx.beginPath(); ctx.arc(16, 22, PETRI.r + 22, 0, TAU); ctx.fill();
  // glass rim outer
  const rimG = ctx.createLinearGradient(-PETRI.r, -PETRI.r, PETRI.r, PETRI.r);
  rimG.addColorStop(0, 'rgba(236,252,246,0.88)'); rimG.addColorStop(0.35, 'rgba(158,205,198,0.65)'); rimG.addColorStop(0.7, 'rgba(70,120,118,0.7)'); rimG.addColorStop(1, 'rgba(214,246,240,0.85)');
  ctx.fillStyle = rimG; ctx.beginPath(); ctx.arc(0, 0, PETRI.r + 18, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(30,64,64,0.65)'; ctx.lineWidth = 5; ctx.stroke();
  // agar
  const ag = ctx.createRadialGradient(-90, -100, 30, 0, 0, PETRI.r);
  ag.addColorStop(0, 'rgba(247,238,196,0.9)'); ag.addColorStop(0.62, 'rgba(222,205,148,0.86)'); ag.addColorStop(1, 'rgba(168,150,98,0.9)');
  ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0, 0, PETRI.r, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(40,50,42,0.55)'; ctx.lineWidth = 4; ctx.stroke();
  // rim ticks (24)
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; ctx.strokeStyle = rgba('#24403E', 0.55); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (PETRI.r - 16), Math.sin(a) * (PETRI.r - 16)); ctx.lineTo(Math.cos(a) * (PETRI.r + 12), Math.sin(a) * (PETRI.r + 12)); ctx.stroke(); bg++; }
  // agar specks (20)
  for (let i = 0; i < 20; i++) { const a = rng.range(0, TAU), r = rng.range(20, PETRI.r - 30); ctx.fillStyle = rgba('#6F5C3E', rng.range(0.12, 0.3)); ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, rng.range(3, 9), 0, TAU); ctx.fill(); bg++; }
  // glare arcs
  for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgba('#FFFFFF', 0.42 - i * 0.1); ctx.lineWidth = 14 - i * 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, PETRI.r - 34 - i * 18, Math.PI * 1.05 + i * 0.05, Math.PI * 1.38 + i * 0.04); ctx.stroke(); fg++; }
  ctx.restore();
  return { bg: c.bg + bg, fg: c.fg + fg };
}

// ---------------------------------------------------------------------------
// SET 13: title backdrop (deep petrol, engraved leaf and light)
function titleBackdrop(ctx, t, opts = {}) {
  const { variant = 'default', showLeaf = true } = opts;
  const rng = makeRng('title');
  let bg = 0, fg = 0;
  ctx.fillStyle = linear(ctx, 0, 0, 1920, 1080, [[0, '#0E3940'], [0.48, '#0B2C32'], [1, '#06191E']]);
  ctx.fillRect(0, 0, 1920, 1080);
  // radiating soft light behind center-left
  const gx = variant === 'end' ? 960 : 760, gy = 560;
  const glow = ctx.createRadialGradient(gx, gy, 20, gx, gy, 780);
  glow.addColorStop(0, 'rgba(90,170,160,0.42)'); glow.addColorStop(0.45, 'rgba(44,110,112,0.2)'); glow.addColorStop(1, 'rgba(6,25,30,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 1920, 1080); bg++;
  // engraved concentric arcs (depth layer)
  for (let i = 0; i < 16; i++) {
    const r = 280 + i * 62;
    ctx.strokeStyle = rgba(C.cyan, 0.045 + (i % 3) * 0.018); ctx.lineWidth = i % 4 === 0 ? 2.4 : 1.3;
    ctx.beginPath(); ctx.arc(gx, gy, r, -0.9 + i * 0.03, 1.05); ctx.stroke(); bg++;
  }
  // fine diagonal hatch texture
  for (let i = 0; i < 34; i++) {
    const x = rng.range(-100, 2000), y = rng.range(0, 1080);
    ctx.strokeStyle = rgba(C.cyanSoft, rng.range(0.025, 0.07)); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 150, y - 42); ctx.stroke(); bg++;
  }
  if (showLeaf) {
    // large semi-abstract leaf on the right/behind specimen
    ctx.save(); ctx.translate(1240, 560); ctx.rotate(-0.25 + Math.sin(t * 0.2) * 0.01);
    const lg = ctx.createLinearGradient(-560, -240, 480, 260);
    lg.addColorStop(0, 'rgba(65,116,86,0.52)'); lg.addColorStop(0.55, 'rgba(28,74,68,0.58)'); lg.addColorStop(1, 'rgba(8,30,34,0.7)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-560, 0); ctx.bezierCurveTo(-260, -280, 260, -280, 520, 0); ctx.bezierCurveTo(280, 280, -280, 280, -560, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(C.cyan, 0.2); ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = rgba(C.cyan, 0.26); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-540, 0); ctx.quadraticCurveTo(0, -16, 510, -4); ctx.stroke();
    for (let i = 0; i < 11; i++) { const px = -430 + i * 82; ctx.strokeStyle = rgba(C.cyan, 0.15 + (i % 2) * 0.05); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(px, -4); ctx.quadraticCurveTo(px + 50, -150, px + 130, -250); ctx.stroke(); ctx.beginPath(); ctx.moveTo(px, -4); ctx.quadraticCurveTo(px + 50, 150, px + 130, 250); ctx.stroke(); bg += 2; }
    ctx.restore();
  }
  // corner registration marks / technical frame detail (not text)
  ctx.strokeStyle = rgba(C.cyan, 0.28); ctx.lineWidth = 2;
  for (const [x, y, sx, sy] of [[70, 42, 1, 1], [1850, 42, -1, 1], [70, 1038, 1, -1], [1850, 1038, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x, y + sy * 36); ctx.lineTo(x, y); ctx.lineTo(x + sx * 36, y); ctx.stroke(); bg++;
  }
  // top light bands
  drawLightShafts(ctx, 1920, 1080, t, 0.1, 900);
  // floating dust / pollen
  fg += motes(ctx, t, 64, { x: 80, y: 80, w: 1760, h: 920, alpha: 0.46, color: '#D7F5EB', seed: 'title-motes', minR: 1.4, maxR: 3.8 });
  // foreground dark leaf silhouettes at bottom corners
  if (showLeaf) { leaf(ctx, -40, 1080, 520, 150, -0.55, '#123B3C', { veins: 8, light: false, stroke: 'rgba(119,224,216,0.16)' }); leaf(ctx, 1960, 1080, 460, 130, 3.7, '#0F3437', { veins: 8, light: false, stroke: 'rgba(119,224,216,0.14)' }); fg += 2; }
  drawVignette(ctx, 1920, 1080, 0.46); drawGrain(ctx, 1920, 1080, 0.05);
  return counts('titleBackdrop.' + variant, bg, fg);
}

function flowWater(ctx, x, y, w, h, t, opts = {}) {
  // helper for diagrams: stylised water band with moving highlights
  ctx.save();
  ctx.beginPath(); roundRect(ctx, x, y, w, h, opts.r || 12); ctx.clip();
  ctx.fillStyle = linear(ctx, 0, y, 0, y + h, [[0, '#3D8C90'], [1, '#13434E']]); ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 8; i++) { const yy = y + ((i * 22 + t * 26) % h); ctx.strokeStyle = rgba('#CDEBE6', 0.25); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + w * 0.25, yy - 8, x + w * 0.5, yy); ctx.quadraticCurveTo(x + w * 0.75, yy + 8, x + w, yy); ctx.stroke(); }
  ctx.restore();
}

module.exports = {
  counts, COUNTS, BACKYARD, PAVEMENT, SIDEWALK, GARDEN, RIVERBANK, CARGO, CHAPARRAL, PETRI,
  backyard, pavement, topdownSidewalk, gardenSoil, gardenCrossSection, riverbank, waterTopdown,
  chaparral, orchardLeaf, cargoHold, bench, petri, titleBackdrop, flowWater,
  skyAndHedge, hedgeAndFence, grassBlade, pebble, crumb, seedHusk, leaf, dirtPatch, motes, rain,
  crackPath, sunDisc, drawCloudShadows,
};
