'use strict';
// Final asset library: diagrams and icons (type overlay). Distinct vector shapes, no raw text.
const { defineAsset } = require('../registry');
const { C, rgba, roundRect, linear, radial, star4 } = require('../../final/theme');
const { TAU, makeRng, clamp, easeOutCubic } = require('../../final/motion');
const { FinalAnt } = require('../../final/ant');
const { drawBird, drawLizard, drawLadybird, drawAphid, drawSpider, drawBeetle, drawCentipede, drawCaterpillar, drawWasp } = require('./actors');
const O = { x: 960, y: 560, scale: 1, t: 1.2 };
const S = ['x', 'y', 'scale', 't', 'w', 'h', 'alpha'];

function card(ctx, o, w = 1240, h = 700, accent = C.cyan) {
  const x = (o.x ?? 960) - w / 2, y = (o.y ?? 540) - h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 24); ctx.fillStyle = linear(ctx, x, y, x + w, y + h, [[0, 'rgba(11,44,50,0.92)'], [1, 'rgba(6,26,31,0.94)']]); ctx.fill();
  ctx.shadowColor = 'transparent';
  roundRect(ctx, x, y, w, h, 24); ctx.strokeStyle = rgba(accent, 0.55); ctx.lineWidth = 3; ctx.stroke();
  roundRect(ctx, x + 14, y + 14, w - 28, h - 28, 16); ctx.strokeStyle = rgba(C.cyanSoft, 0.1); ctx.lineWidth = 1.5; ctx.stroke();
  return { x, y, w, h };
}

function barcode(ctx, x, y, w, h, seed = 1, shifted = 0, color = '#F6E8C8') {
  const rng = makeRng('barcode' + seed);
  let px = x; const bars = [];
  for (let i = 0; i < 52 && px < x + w; i++) {
    const bw = rng.pick([3, 5, 7, 10]) * (w / 420), gap = rng.pick([3, 5, 7]) * (w / 420);
    let hh = h * (i % 7 === 0 ? 0.86 : 1);
    if (shifted && (i === 16 || i === 28 || i === 33)) hh *= 0.55;
    let bxx = px + (shifted && i === 30 ? w * 0.05 : 0);
    bars.push([bxx, y + (h - hh) / 2 * 0 + (h - hh), bw, hh]);
    px += bw + gap;
  }
  ctx.save();
  for (const [bx, by, bw, bh] of bars) { ctx.fillStyle = color; ctx.fillRect(clamp(bx, x, x + w - bw), by, bw, bh); }
  ctx.restore();
  return bars;
}

function diagram(ctx, kind, o) {
  const t = o.t ?? 0, s = o.scale ?? 1;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 540); ctx.scale(s, s); ctx.translate(-960, -540);
  if (kind === 'casualtyCounter') {
    const p = card(ctx, { x: 960, y: 540 }, 1180, 500, C.amber);
    const n = 8, digitW = 108, gap = 14, total = n * digitW + (n - 1) * gap, x0 = 960 - total / 2;
    for (let i = 0; i < n; i++) {
      const dx = x0 + i * (digitW + gap);
      roundRect(ctx, dx, 318, digitW, 200, 16); ctx.fillStyle = 'rgba(3,14,17,0.92)'; ctx.fill(); ctx.strokeStyle = rgba(C.amber, 0.45); ctx.lineWidth = 3; ctx.stroke();
      const val = (i < 2 ? 0 : [3, 0, 0, 0, 0, 0, 0][i - 2] || 0);
      const rng = makeRng('odo' + i); const show = val || (i >= 2 ? rng.pick([0, 2, 8]) : 0);
      // seven-segment style geometric digit
      const segs = { 0: [1, 1, 1, 1, 1, 1, 0], 2: [1, 1, 0, 1, 1, 0, 1], 3: [1, 1, 1, 1, 0, 0, 1], 8: [1, 1, 1, 1, 1, 1, 1] }[show] || [0, 0, 0, 0, 0, 0, 1];
      const on = '#FFB03B', off = 'rgba(255,176,59,0.1)';
      const sx = dx + 24, sy = 346, sw = 60, sh = 144, th = 14;
      const rects = [[sx, sy, sw, th], [sx + sw - th, sy + 6, th, sh / 2 - 8], [sx + sw - th, sy + sh / 2 + 2, th, sh / 2 - 6], [sx, sy + sh - th, sw, th], [sx, sy + sh / 2 + 2, th, sh / 2 - 6], [sx, sy + 6, th, sh / 2 - 8], [sx, sy + sh / 2 - th / 2, sw, th]];
      for (let k = 0; k < 7; k++) { ctx.fillStyle = segs[k] ? on : off; ctx.fillRect(rects[k][0], rects[k][1], rects[k][2], rects[k][3]); }
    }
    const glow = ctx.createLinearGradient(350, 0, 1600, 0); glow.addColorStop(0, 'rgba(255,176,59,0)'); glow.addColorStop(0.5, 'rgba(255,176,59,0.16)'); glow.addColorStop(1, 'rgba(255,176,59,0)');
    ctx.fillStyle = glow; ctx.fillRect(330, 290, 1260, 250);
  } else if (kind === 'surveyTransect') {
    const p = card(ctx, { x: 960, y: 540 }, 1400, 700, C.cyan);
    // 10 quadrats with 14 pegs
    const x0 = 340, y0 = 330, qw = 118, qh = 190;
    for (let i = 0; i < 10; i++) {
      const x = x0 + i * (qw + 8);
      ctx.fillStyle = rgba(C.cyan, 0.06 + 0.05 * (i % 3)); ctx.fillRect(x, y0, qw, qh);
      ctx.strokeStyle = rgba(C.cyan, 0.62); ctx.lineWidth = 3; ctx.strokeRect(x, y0, qw, qh);
      if (i === 4) { const g = ctx.createLinearGradient(x, y0, x + qw, y0 + qh); g.addColorStop(0, 'rgba(255,176,59,0.36)'); g.addColorStop(1, 'rgba(255,176,59,0)'); ctx.fillStyle = g; ctx.fillRect(x, y0, qw, qh); }
      const rng = makeRng('quad' + i); for (let k = 0; k < 7; k++) { ctx.fillStyle = rgba('#C77A4B', 0.55); ctx.beginPath(); ctx.ellipse(x + 18 + rng.next() * (qw - 36), y0 + 24 + rng.next() * (qh - 48), 9, 4.5, rng.range(0, TAU), 0, TAU); ctx.fill(); }
    }
    for (let i = 0; i < 14; i++) { const px = 280 + i * 106, py = 568 + (i % 2) * 12; ctx.strokeStyle = '#D9B77B'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 38); ctx.stroke(); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(px, py - 42, 7, 0, TAU); ctx.fill(); }
    // sweep beam
    const sx = 330 + ((t * 0.35) % 1) * 1240;
    const beam = ctx.createLinearGradient(sx - 180, 0, sx, 0); beam.addColorStop(0, 'rgba(119,224,216,0)'); beam.addColorStop(1, 'rgba(119,224,216,0.3)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(sx - 180, 300); ctx.lineTo(sx, y0); ctx.lineTo(sx, y0 + qh); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx, 286); ctx.lineTo(sx, 560); ctx.stroke();
  } else if (kind === 'barCompare' || kind === 'barVolume') {
    const p = card(ctx, { x: 960, y: 540 }, 1040, 620, C.cyan);
    const baseY = 700, left = 480, right = 1200, maxH = kind === 'barCompare' ? 350 : 320;
    ctx.strokeStyle = 'rgba(246,232,200,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(390, baseY); ctx.lineTo(1520, baseY); ctx.stroke();
    const vals = kind === 'barCompare' ? [1.0, 0.32] : [0.18, 0.82, 0.35];
    const cols = kind === 'barCompare' ? [C.amber, C.cyan] : [C.cyan, C.amber, '#8FAE70'];
    const n = vals.length, bw = 190, gap = (vals.length === 2 ? 280 : 120);
    const total = n * bw + (n - 1) * gap, bx0 = 960 - total / 2;
    for (let i = 0; i < n; i++) {
      const h = maxH * vals[i] * easeOutCubic(clamp((t % 6) / 1.5));
      const bx = bx0 + i * (bw + gap);
      roundRect(ctx, bx, baseY - h, bw, h, 14); ctx.fillStyle = linear(ctx, 0, baseY - h, 0, baseY, [[0, cols[i]], [1, rgba(cols[i], 0.55)]]); ctx.fill();
      for (let k = 1; k < 5; k++) { ctx.strokeStyle = 'rgba(6,22,26,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx + 8, baseY - h * (k / 5)); ctx.lineTo(bx + bw - 8, baseY - h * (k / 5)); ctx.stroke(); }
    }
    // tick marks
    for (let k = 0; k <= 4; k++) { ctx.strokeStyle = 'rgba(246,232,200,0.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(388, baseY - k * (maxH / 4)); ctx.lineTo(424, baseY - k * (maxH / 4)); ctx.stroke(); }
  } else if (kind === 'volumeGauge') {
    const p = card(ctx, { x: 960, y: 540 }, 1100, 520, C.amber);
    const x0 = 430, x1 = 1490, y = 540, val = 0.42;
    roundRect(ctx, x0, y - 28, x1 - x0, 56, 28); ctx.fillStyle = 'rgba(4,18,22,0.9)'; ctx.fill(); ctx.strokeStyle = rgba(C.amber, 0.5); ctx.lineWidth = 3; ctx.stroke();
    const fw = (x1 - x0 - 12) * val;
    roundRect(ctx, x0 + 6, y - 22, fw, 44, 22); ctx.fillStyle = linear(ctx, x0, 0, x0 + fw, 0, [[0, '#C9853B'], [1, C.amber]]); ctx.fill();
    for (let i = 0; i <= 10; i++) { const xx = x0 + (x1 - x0) * i / 10; ctx.strokeStyle = 'rgba(246,232,200,0.55)'; ctx.lineWidth = i % 5 === 0 ? 5 : 2.5; ctx.beginPath(); ctx.moveTo(xx, y + 42); ctx.lineTo(xx, y + (i % 5 === 0 ? 82 : 64)); ctx.stroke(); }
    ctx.fillStyle = C.amber; ctx.beginPath(); ctx.moveTo(x0 + fw, y - 40); ctx.lineTo(x0 + fw - 18, y - 74); ctx.lineTo(x0 + fw + 18, y - 74); ctx.closePath(); ctx.fill();
  } else if (kind === 'timelineCentury' || kind === 'timelineDayNight' || kind === 'collapseTimeline') {
    const p = card(ctx, { x: 960, y: 540 }, 1340, 520, kind === 'collapseTimeline' ? C.amber : C.cyan);
    const x0 = 300, x1 = 1620, y = 560;
    ctx.strokeStyle = 'rgba(246,232,200,0.7)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    const nTicks = kind === 'timelineCentury' ? 5 : kind === 'timelineDayNight' ? 7 : 7;
    const fill = easeOutCubic(clamp(o.progress === undefined ? 1 : o.progress));
    ctx.strokeStyle = C.amber; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (x1 - x0) * fill, y); ctx.stroke();
    for (let i = 0; i < nTicks; i++) {
      const xx = x0 + (x1 - x0) * i / (nTicks - 1);
      ctx.strokeStyle = rgba(C.parchment, 0.75); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(xx, y - 34); ctx.lineTo(xx, y + 34); ctx.stroke();
      ctx.fillStyle = i / (nTicks - 1) <= fill ? C.amber : 'rgba(246,232,200,0.25)'; ctx.beginPath(); ctx.arc(xx, y, 13, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(C.ink, 0.6); ctx.lineWidth = 3; ctx.stroke();
    }
    if (kind === 'timelineDayNight') {
      // sun/moon arc
      ctx.strokeStyle = rgba(C.cyan, 0.4); ctx.lineWidth = 4; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.arc(960, y + 10, 420, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); ctx.setLineDash([]);
      const a = Math.PI * (1.12 + 0.76 * fill); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(960 + Math.cos(a) * 420, y + 10 + Math.sin(a) * 420, 24, 0, TAU); ctx.fill();
    }
    if (kind === 'collapseTimeline') {
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(x0 + (x1 - x0) * 0.62, y - 86); ctx.lineTo(x0 + (x1 - x0) * 0.62 - 22, y - 130); ctx.lineTo(x0 + (x1 - x0) * 0.62 + 22, y - 130); ctx.closePath(); ctx.fill();
      // warning ring
      ctx.strokeStyle = rgba(C.red, 0.65); ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * 0.62, y, 58, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
  } else if (kind === 'networkGraph') {
    const p = card(ctx, { x: 960, y: 540 }, 1320, 660, C.cyan);
    const nodes = [[470, 500], [640, 300], [780, 560], [900, 330], [1030, 590], [1150, 300], [1300, 500], [1460, 320], [1210, 470], [700, 470], [870, 470], [1080, 410]];
    const edges = [[0, 1], [0, 2], [1, 3], [1, 9], [2, 3], [2, 4], [3, 5], [3, 11], [4, 6], [4, 8], [5, 7], [5, 8], [6, 8], [9, 10], [10, 11], [11, 8], [7, 8], [8, 5]];
    for (const [a, b] of edges) { ctx.strokeStyle = rgba(C.cyan, 0.45); ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -(t * 30); ctx.beginPath(); ctx.moveTo(nodes[a][0], nodes[a][1]); ctx.lineTo(nodes[b][0], nodes[b][1]); ctx.stroke(); }
    ctx.setLineDash([]);
    for (let i = 0; i < nodes.length; i++) {
      const [nx, ny] = nodes[i]; const pulse = 1 + 0.08 * Math.sin(t * 3 + i);
      const g = ctx.createRadialGradient(nx, ny, 2, nx, ny, 38 * pulse); g.addColorStop(0, C.amber); g.addColorStop(0.4, rgba(C.amber, 0.55)); g.addColorStop(1, rgba(C.amber, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(nx, ny, 38 * pulse, 0, TAU); ctx.fill();
      ctx.fillStyle = i === 0 || i === 7 ? C.goldPale : C.cyan; ctx.beginPath(); ctx.arc(nx, ny, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.7); ctx.lineWidth = 3; ctx.stroke();
    }
    // travelling pulses along first three edges
    for (let k = 0; k < 3; k++) { const [a, b] = edges[k]; const u = ((t * 0.3 + k * 0.33) % 1); ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(nodes[a][0] + (nodes[b][0] - nodes[a][0]) * u, nodes[a][1] + (nodes[b][1] - nodes[a][1]) * u, 7, 0, TAU); ctx.fill(); }
  } else if (kind === 'barcodeMain' || kind === 'barcodeShifted' || kind === 'barcodeMatch' || kind === 'barcodeMismatch' || kind === 'cloneGrid') {
    const accent = kind === 'barcodeMismatch' ? C.amber : C.cyan;
    const p = card(ctx, { x: 960, y: 540 }, 1280, kind === 'cloneGrid' ? 680 : 460, accent);
    if (kind === 'cloneGrid') {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = 390 + c * 220, y = 330 + r * 110; barcode(ctx, x, y, 190, 64, 7, 0, r === 1 && c === 2 ? C.amber : rgba(C.parchment, 0.86)); }
    } else if (kind === 'barcodeMatch' || kind === 'barcodeMismatch') {
      barcode(ctx, 350, 370, 520, 110, 12, 0, '#F6E8C8'); barcode(ctx, 1050, 370, 520, 110, 12, kind === 'barcodeMismatch' ? 1 : 0, kind === 'barcodeMismatch' ? '#F4B568' : '#F6E8C8');
      ctx.strokeStyle = rgba(accent, 0.45); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(960, 330); ctx.lineTo(960, 630); ctx.stroke();
      const cx = 960, cy = 560;
      ctx.strokeStyle = kind === 'barcodeMismatch' ? C.red : C.cyan; ctx.lineWidth = 10; ctx.lineCap = 'round';
      if (kind === 'barcodeMatch') { ctx.beginPath(); ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 6, cy + 22); ctx.lineTo(cx + 32, cy - 24); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(cx - 24, cy - 24); ctx.lineTo(cx + 24, cy + 24); ctx.moveTo(cx + 24, cy - 24); ctx.lineTo(cx - 24, cy + 24); ctx.stroke(); }
    } else {
      barcode(ctx, 390, 430, 1140, 150, 12, kind === 'barcodeShifted' ? 1 : 0, kind === 'barcodeShifted' ? '#F4B568' : '#F6E8C8');
      ctx.strokeStyle = rgba(accent, 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(360, 626); ctx.lineTo(1560, 626); ctx.stroke();
      if (kind === 'barcodeShifted') { ctx.fillStyle = C.amber; star4(ctx, 1050, 390, 18, C.amber, 0.8); }
    }
  } else if (kind === 'raftTop') {
    const p = card(ctx, { x: 960, y: 540 }, 1000, 720, C.cyan);
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgba(C.cyan, 0.2 - i * 0.05); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(960, 560, 320 + i * 36, 230 + i * 26, 0, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; const rx = 250, ry = 170; const px = 960 + Math.cos(a) * rx, py = 560 + Math.sin(a) * ry; ctx.fillStyle = i % 2 ? '#C77A4B' : '#9A5533'; ctx.beginPath(); ctx.ellipse(px, py, 28, 15, a + Math.PI / 2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2A150C'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = '#D9A57B'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px - Math.sin(a) * 8, py + Math.cos(a) * 8); ctx.lineTo(px - Math.sin(a) * 54, py + Math.cos(a) * 54); ctx.stroke(); }
    for (let i = 0; i < 3; i++) { const qx = 960 - 90 + i * 90, qy = 560 + (i === 1 ? -24 : 22); ctx.fillStyle = '#B96B41'; ctx.beginPath(); ctx.ellipse(qx, qy, 46, 28, 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2A150C'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#D28C5B'; ctx.beginPath(); ctx.ellipse(qx - 16, qy, 20, 14, 0, 0, TAU); ctx.fill(); }
  } else if (kind === 'trailNetwork') {
    const p = card(ctx, { x: 960, y: 540 }, 1300, 680, C.cyan);
    const nests = [[430, 400], [640, 320], [860, 330], [1060, 300], [1250, 360], [1400, 470], [1320, 620], [1110, 670], [880, 640], [660, 610], [470, 540], [590, 480]];
    const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 0], [1, 11], [11, 8], [2, 11], [11, 9], [0, 11], [3, 6], [9, 6], [2, 9], [4, 7], [11, 4], [1, 9], [10, 7], [8, 4]];
    for (let i = 0; i < edges.length; i++) { const [a, b] = edges[i]; ctx.strokeStyle = rgba(C.cyan, 0.42); ctx.lineWidth = 5; ctx.setLineDash([9, 8]); ctx.lineDashOffset = -(t * 26 + i * 4); ctx.beginPath(); ctx.moveTo(nests[a][0], nests[a][1]); ctx.lineTo(nests[b][0], nests[b][1]); ctx.stroke(); }
    ctx.setLineDash([]);
    for (let i = 0; i < nests.length; i++) { const [nx, ny] = nests[i]; ctx.fillStyle = 'rgba(20,12,8,0.9)'; ctx.beginPath(); ctx.ellipse(nx, ny, 28, 18, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = C.amber; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = rgba(C.amber, 0.45); ctx.beginPath(); ctx.ellipse(nx, ny, 11, 7, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = rgba(C.cyan, 0.8); ctx.lineWidth = 5; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -(t * 30); ctx.beginPath(); ctx.ellipse(900, 490, 540, 250, 0.05, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  } else if (kind === 'foodWeb') {
    const p = card(ctx, { x: 960, y: 540 }, 1250, 640, C.cyan);
    const nodes = [[430, 340, 'plant'], [720, 280, 'aphid'], [980, 360, 'ant'], [1260, 300, 'ladybird'], [1420, 500, 'bird'], [1140, 590, 'lizard'], [780, 570, 'spider'], [530, 540, 'beetle'], [960, 500, 'fungus']];
    const links = [[0, 1], [1, 2], [1, 3], [2, 4], [2, 5], [2, 6], [6, 7], [5, 7], [1, 6], [0, 7], [2, 8], [7, 8], [3, 4]];
    for (const [a, b] of links) { const A = nodes[a], B = nodes[b]; const ang = Math.atan2(B[1] - A[1], B[0] - A[0]); ctx.strokeStyle = rgba(C.cyan, 0.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(A[0] + Math.cos(ang) * 44, A[1] + Math.sin(ang) * 44); ctx.lineTo(B[0] - Math.cos(ang) * 44, B[1] - Math.sin(ang) * 44); ctx.stroke(); ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.moveTo(B[0] - Math.cos(ang) * 38, B[1] - Math.sin(ang) * 38); ctx.lineTo(B[0] - Math.cos(ang) * 58 - Math.sin(ang) * 12, B[1] - Math.sin(ang) * 58 + Math.cos(ang) * 12); ctx.lineTo(B[0] - Math.cos(ang) * 58 + Math.sin(ang) * 12, B[1] - Math.sin(ang) * 58 - Math.cos(ang) * 12); ctx.closePath(); ctx.fill(); }
    for (const [nx, ny, kind2] of nodes) { ctx.fillStyle = kind2 === 'ant' ? '#B96B41' : kind2 === 'plant' ? '#6E9B50' : kind2 === 'aphid' ? '#A9CC80' : kind2 === 'fungus' ? '#C9A8C9' : '#8A6C4B'; ctx.beginPath(); ctx.arc(nx, ny, 34, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.75); ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = 'rgba(255,250,230,0.3)'; ctx.beginPath(); ctx.arc(nx - 10, ny - 10, 10, 0, TAU); ctx.fill(); }
  } else if (kind === 'hygieneCycle') {
    const p = card(ctx, { x: 960, y: 540 }, 1180, 640, C.cyan);
    const cx = 960, cy = 540, R = 210;
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + i * TAU / 3;
      ctx.strokeStyle = rgba(C.cyan, 0.7); ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, R, a + 0.18, a + TAU / 3 - 0.18); ctx.stroke();
      const ex = cx + Math.cos(a + TAU / 3 - 0.18) * R, ey = cy + Math.sin(a + TAU / 3 - 0.18) * R;
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a + TAU / 3 - 0.18 + Math.PI / 2); ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -14); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    const icons = [['skull', 0], ['dumpster', 1], ['leaf', 2]];
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + i * TAU / 3; const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
      ctx.fillStyle = 'rgba(8,26,30,0.96)'; ctx.beginPath(); ctx.arc(px, py, 66, 0, TAU); ctx.fill(); ctx.strokeStyle = i === 0 ? C.amber : C.cyan; ctx.lineWidth = 6; ctx.stroke();
      drawIconAt(ctx, icons[i][0], px, py, 1.15);
    }
    ctx.fillStyle = 'rgba(246,232,200,0.85)'; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, TAU); ctx.fill(); ctx.fillStyle = C.petrolDeep; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(cx + Math.cos(i * 1.05) * 24, cy + Math.sin(i * 1.05) * 24, 5, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.arc(cx, cy, 10, 0, TAU); ctx.fill();
  } else if (kind === 'balanceSheet') {
    const p = card(ctx, { x: 960, y: 540 }, 1300, 660, C.amber);
    ctx.strokeStyle = rgba(C.parchment, 0.45); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(960, 220); ctx.lineTo(960, 880); ctx.stroke();
    // left column: benefits (green up bars); right: costs (amber down bars)
    for (let i = 0; i < 5; i++) { const h = 60 + i * 34; roundRect(ctx, 460 + i * 70, 680 - h, 48, h, 8); ctx.fillStyle = rgba(C.leafLight, 0.8); ctx.fill(); }
    for (let i = 0; i < 5; i++) { const h = 70 + (4 - i) * 36; roundRect(ctx, 1090 + i * 70, 400, 48, h, 8); ctx.fillStyle = i < 2 ? rgba(C.leafLight, 0.8) : rgba(C.amber, 0.85); ctx.fill(); }
    ctx.strokeStyle = rgba(C.parchment, 0.55); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(360, 680); ctx.lineTo(900, 680); ctx.moveTo(1020, 400); ctx.lineTo(1550, 400); ctx.stroke();
    // scales icon top
    ctx.strokeStyle = C.parchment; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(960, 250); ctx.lineTo(960, 360); ctx.moveTo(800, 280); ctx.lineTo(1120, 280); ctx.stroke();
    ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(800, 330, 46, 0, Math.PI); ctx.fill(); ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(1120, 310, 46, 0, Math.PI); ctx.fill();
  } else if (kind === 'splitCompare') {
    const p = card(ctx, { x: 960, y: 540 }, 1480, 700, C.cyan);
    ctx.strokeStyle = rgba(C.parchment, 0.35); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(960, 220); ctx.lineTo(960, 860); ctx.stroke();
    // left and right abstract comparisons
    ctx.fillStyle = rgba(C.cyan, 0.16); roundRect(ctx, 310, 280, 570, 520, 20); ctx.fill(); ctx.strokeStyle = rgba(C.cyan, 0.5); ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = rgba(C.amber, 0.16); roundRect(ctx, 1040, 280, 570, 520, 20); ctx.fill(); ctx.strokeStyle = rgba(C.amber, 0.5); ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = rgba(C.cyan, 0.75); roundRect(ctx, 360 + i * 80, 700 - (90 + i * 38), 48, 90 + i * 38, 8); ctx.fill(); ctx.fillStyle = rgba(C.amber, 0.8); roundRect(ctx, 1090 + i * 80, 700 - (280 - i * 30), 48, 280 - i * 30, 8); ctx.fill(); }
    ctx.fillStyle = C.parchment; ctx.beginPath(); ctx.arc(960, 540, 36, 0, TAU); ctx.fill(); ctx.fillStyle = C.petrolDeep; ctx.beginPath(); ctx.arc(960, 540, 14, 0, TAU); ctx.fill();
  } else if (kind === 'supplyChain') {
    const p = card(ctx, { x: 960, y: 540 }, 1460, 560, C.cyan);
    const y = 560, xs = [330, 620, 960, 1300, 1570];
    ctx.strokeStyle = rgba(C.cyan, 0.45); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(300, y); ctx.lineTo(1600, y); ctx.stroke();
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 5; ctx.setLineDash([22, 16]); ctx.lineDashOffset = -(t * 70); ctx.beginPath(); ctx.moveTo(300, y); ctx.lineTo(1600, y); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = 'rgba(8,28,32,0.96)'; ctx.beginPath(); ctx.arc(xs[i], y, 62, 0, TAU); ctx.fill(); ctx.strokeStyle = i === 4 ? C.amber : C.cyan; ctx.lineWidth = 6; ctx.stroke();
      const kind2 = ['nest', 'sugar', 'ant', 'ant', 'target'][i];
      if (kind2 === 'ant') { ctx.fillStyle = '#B96B41'; ctx.beginPath(); ctx.ellipse(xs[i] - 10, y, 22, 15, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(xs[i] + 18, y, 14, 11, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E0B08A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xs[i], y - 12); ctx.lineTo(xs[i] + 8, y - 30); ctx.moveTo(xs[i], y + 12); ctx.lineTo(xs[i] + 8, y + 28); ctx.stroke(); }
      else if (kind2 === 'nest') { ctx.fillStyle = '#9A6A44'; ctx.beginPath(); ctx.ellipse(xs[i], y + 14, 38, 20, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#1B110B'; ctx.beginPath(); ctx.ellipse(xs[i], y + 8, 10, 6, 0, 0, TAU); ctx.fill(); }
      else if (kind2 === 'sugar') { ctx.fillStyle = '#F1E7D2'; for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(xs[i] - 20 + (k % 2) * 22, y + 10 - k * 18); ctx.rotate(k * 0.4); ctx.fillRect(-14, -14, 28, 28); ctx.restore(); } }
      else { ctx.strokeStyle = C.amber; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(xs[i], y, 26, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(xs[i] - 38, y); ctx.lineTo(xs[i] + 38, y); ctx.moveTo(xs[i], y - 38); ctx.lineTo(xs[i], y + 38); ctx.stroke(); }
    }
  } else if (kind === 'pheromonePlume' || kind === 'alarmRelay') {
    const accent = kind === 'pheromonePlume' ? C.amber : C.amber;
    const p = card(ctx, { x: 960, y: 540 }, 1100, 620, accent);
    const ox = 480, oy = 600;
    for (let i = 0; i < 8; i++) {
      const u = i / 7, rr = 60 + u * 520;
      ctx.strokeStyle = rgba(accent, 0.62 - u * 0.45); ctx.lineWidth = 8 - u * 4;
      const spread = 0.28 + u * 0.3;
      ctx.beginPath(); ctx.moveTo(ox + 40, oy - 20); ctx.bezierCurveTo(ox + 120 + u * 80, oy - 120 - u * 80, ox + 220 + u * 160 - Math.sin(spread) * 120, oy - 100 - u * 110, ox + 520 + Math.cos(spread) * rr * 0.55, oy - 80 - Math.sin(spread) * rr * 0.9); ctx.stroke();
    }
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.16, r = 130 + i * 48; const px = 560 + Math.cos(a) * r, py = 580 - Math.abs(Math.sin(a)) * r - 20; const al = 0.35 + 0.4 * Math.sin(t * 2 + i); ctx.fillStyle = rgba(C.goldPale, al); ctx.beginPath(); ctx.arc(px + Math.sin(t * 1.4 + i) * 12, py, 9 + (i % 3) * 4, 0, TAU); ctx.fill(); }
    if (kind === 'alarmRelay') {
      for (let i = 0; i < 4; i++) { const xx = 600 + i * 200, yy = 520 - i * 36; ctx.strokeStyle = rgba(accent, 0.8 - i * 0.12); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(xx, yy, 30 + ((t * 50 + i * 20) % 70), 0, TAU); ctx.stroke(); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(xx, yy, 8, 0, TAU); ctx.fill(); }
    }
  } else if (kind === 'scaleAntHuman') {
    const p = card(ctx, { x: 960, y: 540 }, 1320, 640, C.cyan);
    ctx.strokeStyle = rgba(C.parchment, 0.5); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(300, 800); ctx.lineTo(1620, 800); ctx.stroke();
    // human silhouette right, large
    ctx.fillStyle = 'rgba(119,224,216,0.3)'; ctx.strokeStyle = rgba(C.cyan, 0.7); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(1180, 350, 56, 0, TAU); ctx.fill(); ctx.stroke();
    roundRect(ctx, 1118, 412, 124, 250, 40); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 34; ctx.strokeStyle = 'rgba(119,224,216,0.3)'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(1150, 640); ctx.lineTo(1110, 786); ctx.moveTo(1220, 640); ctx.lineTo(1260, 786); ctx.stroke();
    ctx.strokeStyle = rgba(C.cyan, 0.55); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(1150, 640); ctx.lineTo(1110, 786); ctx.moveTo(1220, 640); ctx.lineTo(1260, 786); ctx.stroke();
    // ant silhouette left with size bracket
    ctx.save(); ctx.translate(620, 730); ctx.scale(1.7, 1.7); ctx.fillStyle = 'rgba(255,176,59,0.8)';
    ctx.beginPath(); ctx.ellipse(-34, 0, 36, 24, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, 0, 26, 17, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(38, -2, 20, 17, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,176,59,0.8)'; ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-10 + i * 16, 8); ctx.lineTo(-26 + i * 24, 50); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-6 + i * 16, -8); ctx.lineTo(-24 + i * 24, -46); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(52, -14); ctx.lineTo(78, -46); ctx.moveTo(52, 8); ctx.lineTo(80, 36); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = C.amber; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(560, 820); ctx.lineTo(560, 690); ctx.moveTo(540, 690); ctx.lineTo(580, 690); ctx.moveTo(540, 820); ctx.lineTo(580, 820); ctx.stroke();
  } else if (kind === 'frontProfile') {
    const p = card(ctx, { x: 960, y: 540 }, 1380, 640, C.amber);
    const y = 560;
    ctx.fillStyle = rgba(C.cyan, 0.08); ctx.fillRect(350, 470, 560, 290); ctx.fillStyle = rgba(C.amber, 0.08); ctx.fillRect(1010, 470, 560, 290);
    ctx.strokeStyle = rgba(C.parchment, 0.7); ctx.lineWidth = 6; ctx.setLineDash([18, 12]); ctx.beginPath(); ctx.moveTo(960, 400); ctx.lineTo(960, 800); ctx.stroke(); ctx.setLineDash([]);
    for (let side = 0; side < 2; side++) for (let i = 0; i < 4; i++) { const x = (side ? 1040 : 700) + (side ? 1 : -1) * i * 0; ctx.save(); ctx.translate(side ? 1040 + i * 90 : 880 - i * 90, y + (i % 2) * 26); ctx.scale((side ? -1 : 1) * 0.72, 0.72); ctx.fillStyle = side ? '#B96B41' : '#8A5535'; ctx.beginPath(); ctx.ellipse(-30, 0, 36, 24, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, 0, 24, 16, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(38, -2, 18, 15, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E0B08A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(-22, 46); ctx.moveTo(10, 10); ctx.lineTo(0, 46); ctx.moveTo(40, -14); ctx.lineTo(66, -40); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = C.amber; for (let i = 0; i < 2; i++) { const ax = 720 + i * 130; ctx.beginPath(); ctx.moveTo(ax, 430); ctx.lineTo(ax + 90, 430); ctx.lineTo(ax + 90, 416); ctx.lineTo(ax + 122, 440); ctx.lineTo(ax + 90, 464); ctx.lineTo(ax + 90, 450); ctx.lineTo(ax, 450); ctx.closePath(); ctx.fill(); }
    ctx.save(); ctx.translate(1920, 0); ctx.scale(-1, 1); ctx.fillStyle = C.cyan; for (let i = 0; i < 2; i++) { const ax = 720 + i * 130; ctx.beginPath(); ctx.moveTo(ax, 430); ctx.lineTo(ax + 90, 430); ctx.lineTo(ax + 90, 416); ctx.lineTo(ax + 122, 440); ctx.lineTo(ax + 90, 464); ctx.lineTo(ax + 90, 450); ctx.lineTo(ax, 450); ctx.closePath(); ctx.fill(); } ctx.restore();
  } else if (kind === 'humanWarCycle') {
    const p = card(ctx, { x: 960, y: 540 }, 1120, 620, C.cyan);
    const cx = 960, cy = 540, R = 200;
    ctx.strokeStyle = rgba(C.parchment, 0.55); ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t * 0.25; const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; ctx.fillStyle = [C.amber, C.cyan, C.leafLight, C.goldPale][i]; ctx.beginPath(); ctx.arc(px, py, 44, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.7); ctx.lineWidth = 4; ctx.stroke(); drawIconAt(ctx, ['flag', 'map', 'treaty', 'shield'][i], px, py, 0.7); }
    ctx.strokeStyle = C.amber; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx - 96, cy); ctx.lineTo(cx + 96, cy); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + 96, cy); ctx.lineTo(cx + 58, cy - 30); ctx.moveTo(cx + 96, cy); ctx.lineTo(cx + 58, cy + 30); ctx.stroke();
  } else if (kind === 'scaleRuler') {
    const p = card(ctx, { x: 960, y: 540 }, 1240, 400, C.cyan);
    const x0 = 380, x1 = 1540, y = 540;
    roundRect(ctx, x0 - 20, y - 54, x1 - x0 + 40, 108, 16); ctx.fillStyle = 'rgba(246,232,200,0.92)'; ctx.fill(); ctx.strokeStyle = '#31474B'; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i <= 60; i++) { const xx = x0 + (x1 - x0) * i / 60; const l = i % 10 === 0 ? 46 : i % 5 === 0 ? 34 : 22; ctx.strokeStyle = '#223638'; ctx.lineWidth = i % 10 === 0 ? 4 : 2.5; ctx.beginPath(); ctx.moveTo(xx, y - 44); ctx.lineTo(xx, y - 44 + l); ctx.stroke(); }
    ctx.strokeStyle = '#C9573B'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + (x1 - x0) * 0.62, y - 54); ctx.lineTo(x0 + (x1 - x0) * 0.62, y + 54); ctx.stroke();
  } else if (kind === 'queenChamberCount') {
    const p = card(ctx, { x: 960, y: 540 }, 1240, 680, C.amber);
    // grid counts: queens (3 big), nurses (6), eggs (many small)
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(560 + i * 150, 360); ctx.fillStyle = '#C37B4D'; ctx.beginPath(); ctx.ellipse(0, 0, 58, 36, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3A2012'; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = '#E0A070'; ctx.beginPath(); ctx.ellipse(26, 0, 22, 16, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(520 + i * 78, 530); ctx.fillStyle = '#A05A35'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 16, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2B160D'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
    for (let i = 0; i < 28; i++) { const px = 500 + (i % 14) * 64, py = 650 + Math.floor(i / 14) * 38; ctx.fillStyle = i % 4 === 0 ? '#FFE9B8' : '#F5E4C0'; ctx.beginPath(); ctx.ellipse(px, py, 17, 10, (i % 3) * 0.4 - 0.4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8D7B58'; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.strokeStyle = rgba(C.amber, 0.4); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(430, 260); ctx.lineTo(430, 720); ctx.stroke(); ctx.beginPath(); ctx.moveTo(1000, 240); ctx.lineTo(1000, 300); ctx.stroke();
  } else if (kind === 'diversityShield') {
    const p = card(ctx, { x: 960, y: 540 }, 1240, 640, C.cyan);
    // shield outline with varied coloured defenders; one side grey clone wall
    ctx.save(); ctx.translate(680, 540);
    const sg = ctx.createLinearGradient(-180, -200, 180, 200); sg.addColorStop(0, 'rgba(119,224,216,0.35)'); sg.addColorStop(1, 'rgba(40,100,110,0.2)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(0, -230); ctx.bezierCurveTo(110, -190, 200, -200, 220, -190); ctx.bezierCurveTo(220, 30, 160, 170, 0, 250); ctx.bezierCurveTo(-160, 170, -220, 30, -220, -190); ctx.bezierCurveTo(-200, -200, -110, -190, 0, -230); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 8; ctx.stroke();
    const cols = ['#FFB03B', '#77E0D8', '#A8C96A', '#F6C453', '#E4573D', '#C77A4B', '#9C8CD6', '#F5DFAC'];
    for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 20 + Math.sqrt(i) * 34; ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.8, -60 + Math.sin(a) * r, 14, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(8,20,22,0.6)'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
    // right: grid of identical dots (clones) with small cracks
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { ctx.fillStyle = 'rgba(150,170,170,0.55)'; ctx.beginPath(); ctx.arc(1190 + c * 55, 370 + r * 55, 16, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(20,40,44,0.6)'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.strokeStyle = rgba(C.amber, 0.8); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(1140, 600); ctx.lineTo(1400, 640); ctx.stroke();
  } else if (kind === 'pathogenRings' || kind === 'contagionRing' || kind === 'spreadArcs') {
    const p = card(ctx, { x: 960, y: 540 }, 1100, 640, C.red);
    const cx = 960, cy = 540;
    for (let i = 0; i < 5; i++) { const rr = 60 + ((t * 50 + i * 70) % 350); ctx.strokeStyle = rgba(C.red, 0.75 * (1 - rr / 420)); ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = 'rgba(228,87,61,0.3)'; ctx.beginPath(); ctx.arc(cx, cy, 74, 0, TAU); ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 6; ctx.stroke();
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 40 + i * 9; ctx.fillStyle = C.red; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 15, 7, a, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.8, r = 210; ctx.strokeStyle = rgba(C.amber, 0.45); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110); ctx.lineTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240); ctx.stroke(); }
  } else if (kind === 'questionMark') {
    const p = card(ctx, { x: 960, y: 540 }, 880, 760, C.cyan);
    ctx.strokeStyle = 'rgba(119,224,216,0.35)'; ctx.lineWidth = 6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(960, 510, 180 + i * 42, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(960, 390, 110, Math.PI * 1.02, Math.PI * 2.22); ctx.bezierCurveTo(1070, 470, 1000, 520, 960, 580); ctx.lineTo(960, 620); ctx.stroke();
    ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(960, 716, 36, 0, TAU); ctx.fill();
  } else if (kind === 'demographyDonut') {
    const p = card(ctx, { x: 960, y: 540 }, 1060, 660, C.cyan);
    const cx = 960, cy = 540, R = 190, r = 100;
    const parts = [[0.72, C.amber], [0.2, C.cyan], [0.08, C.leafLight]];
    let a0 = -Math.PI / 2;
    for (const [frac, col] of parts) { const a1 = a0 + frac * TAU; ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.arc(cx, cy, r, a1, a0, true); ctx.closePath(); ctx.fillStyle = rgba(col, 0.86); ctx.fill(); ctx.strokeStyle = 'rgba(6,22,26,0.8)'; ctx.lineWidth = 5; ctx.stroke(); a0 = a1; }
    ctx.fillStyle = 'rgba(7,26,31,0.96)'; ctx.beginPath(); ctx.arc(cx, cy, r - 6, 0, TAU); ctx.fill();
    // small worker icon in hole
    ctx.fillStyle = '#C77A4B'; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, TAU); ctx.fill(); ctx.strokeStyle = '#D9A57B'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 14, cy - 14); ctx.lineTo(cx - 40, cy - 34); ctx.moveTo(cx + 14, cy - 14); ctx.lineTo(cx + 40, cy - 34); ctx.stroke();
    const legend = [[560, 300, C.amber], [560, 400, C.cyan], [560, 500, C.leafLight]];
    for (const [lx, ly, col] of legend) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(lx, ly, 16, 0, TAU); ctx.fill(); ctx.fillStyle = rgba(col, 0.4); roundRect(ctx, lx + 34, ly - 10, 150, 20, 10); ctx.fill(); }
  } else if (kind === 'reinforcementFlow') {
    const p = card(ctx, { x: 960, y: 540 }, 1360, 560, C.cyan);
    for (let i = 0; i < 5; i++) { const yy = 400 + i * 48; const xoff = ((t * 60 + i * 130) % 800); ctx.strokeStyle = rgba(C.amber, 0.7 - i * 0.07); ctx.lineWidth = 12 - i; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(320 + xoff, yy); ctx.lineTo(500 + xoff, yy - (i - 2) * 4); ctx.stroke(); }
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(1130, 360); ctx.lineTo(1130, 600); ctx.stroke(); ctx.beginPath(); ctx.moveTo(1130, 360); ctx.lineTo(1110, 392); ctx.lineTo(1150, 392); ctx.closePath(); ctx.fillStyle = C.cyan; ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#B96B41'; ctx.beginPath(); ctx.ellipse(1050 + (i % 2) * 40, 400 + i * 54, 20, 13, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E0B08A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1040 + (i % 2) * 40, 392 + i * 54); ctx.lineTo(1024 + (i % 2) * 40, 376 + i * 54); ctx.stroke(); }
  } else if (kind === 'causeCards') {
    const p = card(ctx, { x: 960, y: 540 }, 1400, 560, C.cyan);
    for (let i = 0; i < 3; i++) {
      const x = 350 + i * 420, y = 350;
      roundRect(ctx, x, y, 320, 400, 20); ctx.fillStyle = 'rgba(8,30,35,0.95)'; ctx.fill(); ctx.strokeStyle = rgba(i === 1 ? C.amber : C.cyan, 0.65); ctx.lineWidth = 4; ctx.stroke();
      const ix = x + 160, iy = y + 130;
      if (i === 0) { ctx.fillStyle = '#A9CC80'; ctx.beginPath(); ctx.arc(ix, iy, 54, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3C5E32'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#5F8B45'; ctx.beginPath(); ctx.ellipse(ix + 42, iy - 30, 34, 14, -0.5, 0, TAU); ctx.fill(); }
      else if (i === 1) { ctx.strokeStyle = C.cyan; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(ix, iy, 50, 0, TAU); ctx.stroke(); for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(ix + Math.cos(k) * 60, iy + Math.sin(k) * 60); ctx.lineTo(ix + Math.cos(k + 0.4) * 76, iy + Math.sin(k + 0.4) * 76); ctx.stroke(); } ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(ix, iy, 18, 0, TAU); ctx.fill(); }
      else { for (let k = 0; k < 4; k++) { ctx.strokeStyle = rgba(C.cyan, 0.8 - k * 0.15); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(ix - 20 + k * 14, iy, 42, -0.9, 0.9); ctx.stroke(); } ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(ix + 42, iy, 14, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(246,232,200,0.35)'; roundRect(ctx, x + 50, y + 250, 220, 18, 9); ctx.fill(); roundRect(ctx, x + 80, y + 290, 160, 14, 7); ctx.fill();
    }
    ctx.strokeStyle = rgba(C.amber, 0.7); ctx.lineWidth = 5; for (let i = 0; i < 2; i++) { const ax = 680 + i * 420; ctx.beginPath(); ctx.moveTo(ax, 540); ctx.lineTo(ax + 76, 540); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax + 76, 540); ctx.lineTo(ax + 52, 524); ctx.moveTo(ax + 76, 540); ctx.lineTo(ax + 52, 556); ctx.stroke(); }
  } else if (kind === 'outcomeMatrix') {
    const p = card(ctx, { x: 960, y: 540 }, 1180, 680, C.cyan);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = 500 + c * 110, y = 320 + r * 110;
      const mark = [[1, 0, 1, 0], [0, 1, 0, 1], [1, 1, 0, 0], [0, 0, 1, 1]][r][c];
      roundRect(ctx, x, y, 88, 88, 14); ctx.fillStyle = mark ? 'rgba(122,185,106,0.25)' : 'rgba(228,87,61,0.2)'; ctx.fill(); ctx.strokeStyle = mark ? rgba(C.leafLight, 0.8) : rgba(C.red, 0.7); ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = mark ? C.leafLight : C.red; ctx.lineWidth = 8; ctx.lineCap = 'round';
      if (mark) { ctx.beginPath(); ctx.moveTo(x + 22, y + 46); ctx.lineTo(x + 38, y + 62); ctx.lineTo(x + 66, y + 28); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(x + 26, y + 26); ctx.lineTo(x + 62, y + 62); ctx.moveTo(x + 62, y + 26); ctx.lineTo(x + 26, y + 62); ctx.stroke(); }
    }
    for (let c = 0; c < 4; c++) { ctx.fillStyle = 'rgba(246,232,200,0.4)'; roundRect(ctx, 500 + c * 110, 240, 88, 20, 10); ctx.fill(); }
    for (let r = 0; r < 4; r++) { ctx.fillStyle = 'rgba(246,232,200,0.4)'; roundRect(ctx, 330, 320 + r * 110 + 34, 130, 20, 10); ctx.fill(); }
  }
  ctx.restore();
}

// ---------- Icons ----------
function drawIconAt(ctx, name, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const ink = C.ink, cream = C.parchment;
  const ant = (vx) => {
    ctx.fillStyle = '#D9A57B'; ctx.beginPath(); ctx.ellipse(-28, 0, 28, 19, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, 0, 20, 14, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(32, -2, 16, 13, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#F0D0B0'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-10 + i * 14, 8); ctx.lineTo(-26 + i * 20, 38); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8 + i * 14, -8); ctx.lineTo(-24 + i * 20, -36); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(44, -10); ctx.lineTo(64, -40); ctx.quadraticCurveTo(74, -46, 82, -38); ctx.stroke(); ctx.beginPath(); ctx.moveTo(44, 6); ctx.lineTo(66, 32); ctx.stroke();
  };
  if (name === 'ant') ant();
  else if (name === 'queen') { ant(); ctx.fillStyle = 'rgba(255,227,163,0.45)'; ctx.beginPath(); ctx.ellipse(-24, -42, 48, 16, -0.25, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,227,163,0.6)'; ctx.lineWidth = 3; ctx.stroke(); }
  else if (name === 'egg') { for (let i = 0; i < 3; i++) { ctx.fillStyle = cream; ctx.beginPath(); ctx.ellipse(-22 + i * 22, i === 1 ? -10 : 8, 24, 15, i * 0.4 - 0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); } }
  else if (name === 'larva') { for (let i = 0; i < 6; i++) { ctx.fillStyle = cream; ctx.beginPath(); ctx.arc(-50 + i * 20, Math.sin(i) * 10, 19, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); } }
  else if (name === 'pupa') { ctx.fillStyle = '#E0C58A'; ctx.beginPath(); ctx.moveTo(-12, -56); ctx.bezierCurveTo(28, -44, 36, 10, 18, 44); ctx.bezierCurveTo(0, 62, -22, 36, -24, 0); ctx.bezierCurveTo(-26, -30, -22, -50, -12, -56); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); }
  else if (name === 'leaf') { ctx.fillStyle = '#7FC064'; ctx.beginPath(); ctx.moveTo(-54, 24); ctx.bezierCurveTo(-34, -50, 34, -64, 60, -34); ctx.bezierCurveTo(52, 30, -4, 62, -54, 24); ctx.fill(); ctx.strokeStyle = '#214A2C'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = 'rgba(20,50,28,0.55)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-44, 20); ctx.lineTo(48, -28); ctx.stroke(); }
  else if (name === 'aphid') { ctx.fillStyle = '#B4D98A'; ctx.beginPath(); ctx.ellipse(-8, 0, 42, 30, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(36, 0, 18, 16, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3C5E32'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#3C5E32'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(52, -8); ctx.lineTo(70, -30); ctx.moveTo(-44, -8); ctx.lineTo(-64, -20); ctx.stroke(); }
  else if (name === 'ladybird') { ctx.fillStyle = '#D84028'; ctx.beginPath(); ctx.ellipse(-6, 4, 46, 36, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = ink; for (const [sx, sy] of [[-24, -10], [-6, 18], [16, -8], [14, 18]]) { ctx.beginPath(); ctx.arc(sx, sy, 8, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.arc(42, 4, 15, 0, TAU); ctx.fill(); }
  else if (name === 'lizard') { ctx.fillStyle = '#B7A27A'; ctx.beginPath(); ctx.ellipse(0, 0, 52, 28, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3B3120'; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.ellipse(52, 4, 24, 20, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#B7A27A'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.quadraticCurveTo(-76, 16, -92, 2); ctx.stroke(); ctx.lineWidth = 8; for (const sx of [-26, 26]) { ctx.beginPath(); ctx.moveTo(sx, 16); ctx.lineTo(sx - 14, 40); ctx.lineTo(sx + 12, 44); ctx.stroke(); } ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(60, 0, 5, 0, TAU); ctx.fill(); }
  else if (name === 'bird') { ctx.fillStyle = '#B8986E'; ctx.beginPath(); ctx.ellipse(-8, 6, 42, 30, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.arc(32, -20, 20, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E0B35C'; ctx.beginPath(); ctx.moveTo(48, -22); ctx.lineTo(68, -14); ctx.lineTo(48, -8); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(-74, 18); ctx.lineTo(-60, 26); ctx.closePath(); ctx.fill(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(38, -24, 4, 0, TAU); ctx.fill(); }
  else if (name === 'spider') { ctx.strokeStyle = cream; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const [dx, dy, kx, ky] of [[-1, -1, -34, -40], [-1, -0.3, -46, -20], [-1, 0.4, -46, 24], [-0.8, 1, -28, 44], [1, -1, 34, -40], [1, -0.3, 46, -20], [1, 0.4, 46, 24], [0.8, 1, 28, 44]]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(kx * 0.55, ky * 0.55); ctx.lineTo(kx, ky); ctx.stroke(); } ctx.fillStyle = '#D9B28A'; ctx.beginPath(); ctx.ellipse(-16, 4, 28, 22, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(20, 4, 16, 14, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); }
  else if (name === 'beetle') { ctx.fillStyle = '#3F6B5C'; ctx.beginPath(); ctx.ellipse(-6, 0, 44, 32, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#10211D'; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(36, 0); ctx.stroke(); ctx.fillStyle = '#253F38'; ctx.beginPath(); ctx.ellipse(38, 0, 18, 20, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = cream; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(52, -10); ctx.lineTo(72, -30); ctx.moveTo(-28, 30); ctx.lineTo(-42, 48); ctx.moveTo(14, 30); ctx.lineTo(26, 48); ctx.stroke(); }
  else if (name === 'centipede') { ctx.strokeStyle = '#D19A5E'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 9; i++) { const px = -64 + i * 16, py = Math.sin(i * 0.8) * 16; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke(); ctx.strokeStyle = cream; ctx.lineWidth = 4; for (let i = 0; i < 9; i++) { const px = -64 + i * 16, py = Math.sin(i * 0.8) * 16; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 6, py + 26); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(68, -10); ctx.lineTo(90, -34); ctx.moveTo(68, 10); ctx.lineTo(90, 30); ctx.stroke(); }
  else if (name === 'wasp') { ctx.fillStyle = '#F0C34D'; ctx.beginPath(); ctx.ellipse(-34, 6, 34, 20, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#2B2118'; for (let i = 0; i < 3; i++) ctx.fillRect(-52 + i * 16, -10, 7, 32); ctx.beginPath(); ctx.ellipse(14, 2, 22, 16, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(42, 0, 16, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(224,244,238,0.55)'; ctx.beginPath(); ctx.ellipse(-4, -34, 40, 16, -0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = cream; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(54, -8); ctx.lineTo(74, -30); ctx.stroke(); }
  else if (name === 'ship') { ctx.fillStyle = '#8B4A2E'; ctx.beginPath(); ctx.moveTo(-56, 10); ctx.quadraticCurveTo(-46, 38, 0, 38); ctx.lineTo(50, 38); ctx.quadraticCurveTo(66, 22, 64, 10); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = cream; ctx.fillRect(-28, -34, 40, 44); ctx.strokeStyle = ink; ctx.strokeRect(-28, -34, 40, 44); ctx.fillStyle = '#D9C7A2'; ctx.beginPath(); ctx.moveTo(2, 8); ctx.quadraticCurveTo(34, -4, 50, 8); ctx.lineTo(-28, 8); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(14, -34); ctx.lineTo(14, -52); ctx.stroke(); }
  else if (name === 'crate') { ctx.fillStyle = '#A07448'; ctx.fillRect(-38, -34, 76, 70); ctx.strokeStyle = '#33210F'; ctx.lineWidth = 5; ctx.strokeRect(-38, -34, 76, 70); ctx.strokeStyle = 'rgba(50,30,15,0.65)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(38, 0); ctx.moveTo(-38, 34); ctx.lineTo(38, -34); ctx.stroke(); ctx.fillStyle = 'rgba(246,238,216,0.85)'; ctx.fillRect(-22, -18, 44, 22); }
  else if (name === 'trashBag') { ctx.fillStyle = '#3D5052'; ctx.beginPath(); ctx.moveTo(-20, -46); ctx.bezierCurveTo(34, -34, 46, 22, 22, 46); ctx.bezierCurveTo(-8, 56, -46, 34, -38, -4); ctx.bezierCurveTo(-34, -28, -28, -40, -20, -46); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-20, -42); ctx.lineTo(20, -36); ctx.stroke(); }
  else if (name === 'dumpster') { ctx.fillStyle = '#3B6C63'; roundRect(ctx, -54, -20, 108, 62, 8); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#22443F'; ctx.beginPath(); ctx.moveTo(-58, -20); ctx.lineTo(58, -20); ctx.lineTo(46, -40); ctx.lineTo(-46, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1A2222'; ctx.beginPath(); ctx.arc(-32, 44, 12, 0, TAU); ctx.arc(32, 44, 12, 0, TAU); ctx.fill(); }
  else if (name === 'skull') { ctx.fillStyle = '#F2E8CF'; ctx.beginPath(); ctx.arc(0, -12, 40, Math.PI * 0.85, Math.PI * 0.15); ctx.lineTo(28, 26); ctx.lineTo(18, 44); ctx.lineTo(-18, 44); ctx.lineTo(-28, 26); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(-15, -8, 10, 12, 0, 0, TAU); ctx.ellipse(15, -8, 10, 12, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-7, 22); ctx.lineTo(7, 22); ctx.closePath(); ctx.fill(); }
  else if (name === 'shield') { ctx.fillStyle = 'rgba(119,224,216,0.35)'; ctx.beginPath(); ctx.moveTo(0, -52); ctx.bezierCurveTo(24, -42, 44, -44, 48, -38); ctx.bezierCurveTo(48, 8, 34, 38, 0, 54); ctx.bezierCurveTo(-34, 38, -48, 8, -48, -38); ctx.bezierCurveTo(-44, -44, -24, -42, 0, -52); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-4, 16); ctx.lineTo(22, -16); ctx.stroke(); }
  else if (name === 'virus' || name === 'fungus') {
    ctx.fillStyle = name === 'virus' ? 'rgba(228,87,61,0.35)' : 'rgba(190,150,210,0.4)'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill(); ctx.strokeStyle = name === 'virus' ? C.red : '#C9A8D9'; ctx.lineWidth = 5; ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48); ctx.stroke(); ctx.fillStyle = name === 'virus' ? C.red : '#C9A8D9'; ctx.beginPath(); ctx.arc(Math.cos(a) * 50, Math.sin(a) * 50, 6, 0, TAU); ctx.fill(); }
    if (name === 'fungus') { ctx.strokeStyle = '#D9C2E6'; ctx.lineWidth = 4; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 10, 20); ctx.quadraticCurveTo(-30 + i * 16, 42, -16 + i * 8, 56); ctx.stroke(); } }
  }
  else if (name === 'barcode') { for (let i = 0; i < 12; i++) { ctx.fillStyle = cream; ctx.fillRect(-52 + i * 9, -34, i % 3 === 0 ? 6 : 3, 68); } ctx.strokeStyle = rgba(cream, 0.45); ctx.lineWidth = 3; ctx.strokeRect(-56, -40, 112, 80); }
  else if (name === 'map') { ctx.fillStyle = '#D9C59A'; ctx.beginPath(); ctx.moveTo(-54, -34); ctx.lineTo(-16, -46); ctx.lineTo(18, -32); ctx.lineTo(54, -44); ctx.lineTo(54, 36); ctx.lineTo(18, 48); ctx.lineTo(-16, 34); ctx.lineTo(-54, 46); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-16, -46); ctx.lineTo(-16, 34); ctx.moveTo(18, -32); ctx.lineTo(18, 48); ctx.stroke(); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(28, 2, 8, 0, TAU); ctx.fill(); }
  else if (name === 'pin') { ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(0, -18, 28, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(0, 52); ctx.lineTo(18, 4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0, -18, 10, 0, TAU); ctx.fill(); }
  else if (name === 'route') { ctx.strokeStyle = C.cyan; ctx.lineWidth = 6; ctx.setLineDash([12, 9]); ctx.beginPath(); ctx.moveTo(-52, 30); ctx.quadraticCurveTo(-10, -50, 52, -26); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(-52, 30, 12, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(52, -26, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); }
  else if (name === 'warning') { ctx.fillStyle = C.amber; ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(54, 44); ctx.lineTo(-54, 44); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = ink; roundRect(ctx, -6, -20, 12, 34, 5); ctx.fill(); ctx.beginPath(); ctx.arc(0, 28, 7, 0, TAU); ctx.fill(); }
  else if (name === 'treaty') { ctx.fillStyle = cream; roundRect(ctx, -46, -36, 92, 72, 6); ctx.fill(); ctx.strokeStyle = '#6E5A3A'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = 'rgba(80,64,38,0.6)'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30, -20 + i * 12); ctx.lineTo(26, -20 + i * 12); ctx.stroke(); } ctx.fillStyle = '#C9573B'; ctx.beginPath(); ctx.arc(28, 24, 14, 0, TAU); ctx.fill(); }
  else if (name === 'flag') { ctx.strokeStyle = cream; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-24, 48); ctx.lineTo(-24, -46); ctx.stroke(); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.moveTo(-20, -46); ctx.bezierCurveTo(8, -58, 26, -34, 52, -42); ctx.lineTo(52, -6); ctx.bezierCurveTo(26, 2, 8, -22, -20, -10); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); }
  else if (name === 'crosshair' || name === 'target') { ctx.strokeStyle = name === 'target' ? C.amber : C.cyan; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 38, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-56, 0); ctx.lineTo(-22, 0); ctx.moveTo(22, 0); ctx.lineTo(56, 0); ctx.moveTo(0, -56); ctx.lineTo(0, -22); ctx.moveTo(0, 22); ctx.lineTo(0, 56); ctx.stroke(); ctx.fillStyle = name === 'target' ? C.amber : C.cyan; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill(); if (name === 'target') { ctx.strokeStyle = rgba(C.amber, 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.stroke(); } }
  else if (name === 'scale') { ctx.strokeStyle = cream; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, 44); ctx.moveTo(-48, 18); ctx.lineTo(48, 18); ctx.stroke(); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(-48, 30, 24, 0, Math.PI); ctx.fill(); ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(48, 30, 24, 0, Math.PI); ctx.fill(); }
  else if (name === 'magnifier') { ctx.strokeStyle = C.cyan; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(-10, -10, 34, 0, TAU); ctx.stroke(); ctx.lineCap = 'round'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(18, 18); ctx.lineTo(52, 52); ctx.stroke(); }
  else if (name === 'droplet') { ctx.fillStyle = 'rgba(119,224,216,0.55)'; ctx.beginPath(); ctx.moveTo(0, -52); ctx.bezierCurveTo(36, -8, 44, 18, 30, 38); ctx.bezierCurveTo(12, 62, -24, 58, -36, 32); ctx.bezierCurveTo(-46, 6, -26, -22, 0, -52); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-14, 14, 8, 14, -0.4, 0, TAU); ctx.fill(); }
  else if (name === 'sun') { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(0, 0, 28, 0, TAU); ctx.fill(); ctx.strokeStyle = C.gold; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38); ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); ctx.stroke(); } }
  else if (name === 'rainCloud') { ctx.fillStyle = '#9FB6B8'; ctx.beginPath(); ctx.arc(-24, -8, 26, 0, TAU); ctx.arc(4, -22, 32, 0, TAU); ctx.arc(34, -4, 24, 0, TAU); ctx.rect(-22, -6, 62, 28); ctx.fill(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 20, 28); ctx.lineTo(-42 + i * 20, 52); ctx.stroke(); } }
  else if (name === 'wind') { ctx.strokeStyle = C.cyan; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-52, -22 + i * 22); ctx.lineTo(26, -22 + i * 22); ctx.quadraticCurveTo(50, -22 + i * 22, 50, -36 + i * 22); ctx.quadraticCurveTo(50, -48 + i * 22, 36, -44 + i * 22); ctx.stroke(); } }
  else if (name === 'clock') { ctx.strokeStyle = cream; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.stroke(); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.moveTo(0, 0); ctx.lineTo(20, 10); ctx.stroke(); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); }
  else if (name === 'calendar') { roundRect(ctx, -46, -36, 92, 78, 8); ctx.fillStyle = cream; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = C.red; ctx.fillRect(-46, -36, 92, 22); ctx.fillStyle = ink; for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) ctx.fillRect(-32 + k * 20, -6 + i * 14, 10, 8); }
  else if (name === 'heart') { ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(0, 44); ctx.bezierCurveTo(-56, 6, -52, -44, -20, -44); ctx.bezierCurveTo(-6, -44, 0, -32, 0, -24); ctx.bezierCurveTo(0, -32, 6, -44, 20, -44); ctx.bezierCurveTo(52, -44, 56, 6, 0, 44); ctx.fill(); }
  else if (name === 'question') { ctx.strokeStyle = C.cyan; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -20, 26, Math.PI * 1.02, Math.PI * 2.22); ctx.bezierCurveTo(20, 2, 0, 8, 0, 24); ctx.stroke(); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(0, 46, 10, 0, TAU); ctx.fill(); }
  else if (name === 'house') { ctx.fillStyle = '#F0D4A8'; ctx.fillRect(-36, -4, 72, 48); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.strokeRect(-36, -4, 72, 48); ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(-50, -4); ctx.lineTo(0, -48); ctx.lineTo(50, -4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#8B5E3A'; ctx.fillRect(-10, 14, 20, 30); }
  else if (name === 'fence') { ctx.fillStyle = '#D8C09B'; ctx.strokeStyle = ink; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-48 + i * 30, 44); ctx.lineTo(-48 + i * 30, -26); ctx.lineTo(-36 + i * 30, -42); ctx.lineTo(-24 + i * 30, -26); ctx.lineTo(-24 + i * 30, 44); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.fillRect(-56, -10, 112, 12); ctx.strokeRect(-56, -10, 112, 12); }
  else if (name === 'hose') { ctx.strokeStyle = '#4F927A'; ctx.lineWidth = 12; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 48 - i * 13, 30 - i * 8, -0.15, 0, TAU); ctx.stroke(); } ctx.strokeStyle = '#C4A15E'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(40, 14); ctx.lineTo(60, 30); ctx.stroke(); }
  else if (name === 'pot') { ctx.fillStyle = '#C27344'; ctx.beginPath(); ctx.moveTo(-36, -8); ctx.lineTo(36, -8); ctx.lineTo(26, 44); ctx.lineTo(-26, 44); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#E19A63'; roundRect(ctx, -44, -22, 88, 16, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#543623'; ctx.beginPath(); ctx.ellipse(0, -20, 34, 7, 0, 0, TAU); ctx.fill(); }
  else if (name === 'sugarCube' || name === 'honeydew' || name === 'aphidEggs') {
    if (name === 'sugarCube') { ctx.fillStyle = '#F4EEDC'; ctx.beginPath(); ctx.moveTo(-30, -10); ctx.lineTo(0, -34); ctx.lineTo(36, -16); ctx.lineTo(36, 28); ctx.lineTo(4, 42); ctx.lineTo(-30, 22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#817C6E'; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-30, -10); ctx.lineTo(4, 4); ctx.lineTo(36, -16); ctx.moveTo(4, 4); ctx.lineTo(4, 42); ctx.stroke(); }
    else if (name === 'honeydew') { const g = ctx.createRadialGradient(-12, -16, 2, 0, 0, 44); g.addColorStop(0, '#FFF9E0'); g.addColorStop(0.5, '#F2CF7A'); g.addColorStop(1, '#B88B2E'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -46); ctx.bezierCurveTo(34, -10, 44, 12, 30, 32); ctx.bezierCurveTo(12, 54, -22, 50, -34, 28); ctx.bezierCurveTo(-46, 4, -26, -18, 0, -46); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#6C4E18'; ctx.lineWidth = 4; ctx.stroke(); }
    else { for (let i = 0; i < 4; i++) { ctx.fillStyle = '#17120D'; ctx.beginPath(); ctx.ellipse(-30 + i * 20, i % 2 ? -8 : 10, 11, 14, i * 0.4, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(230,210,170,0.4)'; ctx.lineWidth = 2; ctx.stroke(); } }
  }
  ctx.restore();
}

const iconDefs = [
  ['ant', 'Ant icon', 'Six-legged worker ant glyph'], ['queen', 'Queen icon', 'Winged queen ant glyph'], ['egg', 'Egg icon', 'Three cream ant eggs'],
  ['larva', 'Larva icon', 'Segmented white ant larva'], ['pupa', 'Pupa icon', 'Pale silken ant pupa'], ['leaf', 'Leaf icon', 'Green leaf with midrib'],
  ['aphid', 'Aphid icon', 'Green pear-shaped aphid'], ['ladybird', 'Ladybird icon', 'Red spotted ladybird'], ['lizard', 'Horned lizard icon', 'Horned lizard side glyph'],
  ['bird', 'Sparrow icon', 'Perched bird glyph'], ['spider', 'Spider icon', 'Eight-legged spider glyph'], ['beetle', 'Beetle icon', 'Ground beetle glyph'],
  ['centipede', 'Centipede icon', 'Many-legged centipede glyph'], ['wasp', 'Wasp icon', 'Banded wasp glyph'], ['ship', 'Ship icon', 'Steam cargo ship glyph'],
  ['crate', 'Crate icon', 'Wooden cargo crate glyph'], ['trashBag', 'Trash bag icon', 'Tied refuse bag glyph'], ['dumpster', 'Dumpster icon', 'Dock dumpster glyph'],
  ['skull', 'Skull icon', 'Casualty skull glyph'], ['shield', 'Shield icon', 'Diversity shield glyph'], ['virus', 'Pathogen icon', 'Spiked pathogen glyph'],
  ['fungus', 'Fungus icon', 'Fungal spores glyph'], ['barcode', 'Barcode icon', 'Chemical barcode bars'], ['map', 'Map icon', 'Folded map glyph'],
  ['pin', 'Map pin icon', 'Amber location pin'], ['route', 'Route icon', 'Dashed route with endpoints'], ['warning', 'Warning icon', 'Amber warning triangle'],
  ['treaty', 'Treaty icon', 'Signed treaty page with seal'], ['flag', 'Flag icon', 'Waving flag glyph'], ['crosshair', 'Crosshair icon', 'Cyan crosshair'],
  ['target', 'Target icon', 'Amber target reticle'], ['scale', 'Balance icon', 'Balance scales glyph'], ['magnifier', 'Magnifier icon', 'Magnifying glass glyph'],
  ['droplet', 'Droplet icon', 'Cyan water drop glyph'], ['sun', 'Sun icon', 'Golden sun glyph'], ['rainCloud', 'Rain cloud icon', 'Cloud with rain lines'],
  ['wind', 'Wind icon', 'Three wind strokes'], ['clock', 'Clock icon', 'Clock face with hands'], ['calendar', 'Calendar icon', 'Calendar page glyph'],
  ['heart', 'Heart icon', 'Red heart glyph'], ['question', 'Question icon', 'Question mark glyph'], ['house', 'House icon', 'Small house glyph'],
  ['fence', 'Fence icon', 'Picket fence glyph'], ['hose', 'Hose icon', 'Coiled garden hose glyph'], ['pot', 'Pot icon', 'Terracotta pot glyph'],
  ['sugarCube', 'Sugar cube icon', 'Crystalline cube glyph'], ['honeydew', 'Honeydew icon', 'Golden honeydew glyph'], ['aphidEggs', 'Aphid eggs icon', 'Cluster of aphid eggs'],
];
for (const [key, name, desc] of iconDefs) {
  defineAsset({
    id: `f.icon.${key}`, type: 'overlay', name, description: desc, settings: S, example: `drawAsset(ctx, 'f.icon.${key}', exampleOpts)`, exampleOpts: { x: 960, y: 540, scale: 3.2, t: 1.2 },
    render(ctx, opts = {}) { drawIconAt(ctx, key, opts.x ?? 960, opts.y ?? 540, opts.scale ?? 3.2); },
  });
}

const diagramDefs = [
  ['casualtyCounter', 'Casualty odometer counter', 'Eight-wheel mechanical estimate counter with amber digits'],
  ['surveyTransect', 'Survey transect diagram', 'Ten quadrats with pegs, sample ants and sweeping beam'],
  ['barCompare', 'Two-bar comparison chart', 'Two bars growing from a zero baseline'],
  ['barVolume', 'Three-bar volume chart', 'Three volume bars growing from zero'],
  ['volumeGauge', 'Volume gauge', 'Horizontal gauge with ticks and amber fill'],
  ['timelineCentury', 'Century timeline', 'Five-tick timeline filling over a century'],
  ['timelineDayNight', 'Day-night arc', 'Seven ticks with sun arc and moving marker'],
  ['collapseTimeline', 'Collapse timeline', 'Seven-tick scenario timeline with red warning marker'],
  ['networkGraph', 'Network graph', 'Twelve nodes and dashed links with travelling pulses'],
  ['barcodeMain', 'Main barcode strip', 'Dense hydrocarbon barcode strip in cream bars'],
  ['barcodeShifted', 'Shifted barcode strip', 'Barcode strip with three shifted bars in amber'],
  ['barcodeMatch', 'Barcode match card', 'Two matching barcode strips with cyan check'],
  ['barcodeMismatch', 'Barcode mismatch card', 'Two differing barcode strips with red cross'],
  ['cloneGrid', 'Clone barcode grid', 'Fifteen nearly identical barcode strips with one amber outlier'],
  ['raftTop', 'Living raft from above', 'Ring of linked ants around three queens'],
  ['trailNetwork', 'Trail network diagram', 'Twelve nest entrances joined by twenty-four trails inside a cyan boundary'],
  ['foodWeb', 'Food web diagram', 'Nine node food web with directed links'],
  ['hygieneCycle', 'Hygiene cycle diagram', 'Circular arrows connecting death, removal and decomposition'],
  ['balanceSheet', 'Ecological balance sheet', 'Two-column benefit and cost bar ledger with scales'],
  ['splitCompare', 'Split comparison panel', 'Two bordered panels with contrasting bar sets'],
  ['supplyChain', 'Supply chain diagram', 'Five depot-to-front nodes with moving dashed flow'],
  ['pheromonePlume', 'Alarm pheromone plume', 'Amber plume curves and drifting droplets'],
  ['alarmRelay', 'Alarm relay rings', 'Four expanding relay rings along a trail'],
  ['scaleAntHuman', 'Ant-human scale comparison', 'Large human silhouette and ant silhouette with size bracket'],
  ['frontProfile', 'Front-line profile diagram', 'Two facing ranks with clashing arrows and dashed border'],
  ['humanWarCycle', 'Human war cycle', 'Four-node cycle of war aims, map, treaty and shield'],
  ['scaleRuler', 'Scale ruler', 'Ruler with 60 ticks and red marker'],
  ['queenChamberCount', 'Queen chamber count diagram', 'Three queens, six nurses and twenty-eight eggs in a counted grid'],
  ['diversityShield', 'Diversity shield comparison', 'Colourful shield of varied defenders beside grey clone grid'],
  ['pathogenRings', 'Pathogen spread rings', 'Expanding red rings around a pathogen cluster'],
  ['questionMark', 'Question mark card', 'Large question mark inside concentric rings'],
  ['demographyDonut', 'Demography donut chart', 'Three-part donut chart with ant in centre and legend bars'],
  ['reinforcementFlow', 'Reinforcement flow diagram', 'Five amber streams feeding a cyan front marker'],
  ['causeCards', 'Three cause cards', 'Three icon cards connected by amber arrows'],
  ['outcomeMatrix', 'Outcome matrix', 'Four-by-four check and cross outcome grid'],
  ['contagionRing', 'Contagion ring diagram', 'Red contagion rings and amber transfer arrows'],
  ['spreadArcs', 'Spread arcs diagram', 'Expanding red rings with outward amber arcs'],
];
for (const [key, name, desc] of diagramDefs) {
  defineAsset({
    id: `f.diagram.${key}`, type: 'overlay', name, description: desc, settings: S, example: `drawAsset(ctx, 'f.diagram.${key}', exampleOpts)`, exampleOpts: { ...O },
    render(ctx, opts = {}) { diagram(ctx, key, { ...O, ...opts }); },
  });
}

module.exports = { drawIconAt, diagram, iconDefs, diagramDefs, barcode };
