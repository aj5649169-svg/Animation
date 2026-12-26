'use strict';
// Diagram, comparison and conceptual overlay scenes.
const { C, rgba, roundRect, linear, star4 } = require('./theme');
const { TAU, clamp, lerp, easeInOutCubic, easeOutCubic, easeInOutSine, makeRng } = require('./motion');
const core = require('./core');
const { ant, withCamera, dashedPath, dustMotes, ambientDetails, barcodeStrip, odometer, arrow, sets } = core;
const A = require('../assets');

function icon(ctx, name, x, y, scale = 2.2, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  A.drawAsset(ctx, 'f.icon.' + name, { x, y, scale, t: 0 });
  ctx.restore();
}
function card(ctx, x, y, w, h, accent = C.cyan, fill = 'rgba(8,32,37,0.86)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 7;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 22); ctx.fillStyle = fill; ctx.fill();
  ctx.shadowColor = 'transparent';
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 22); ctx.strokeStyle = rgba(accent, 0.55); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}
function redCross(ctx, x, y, size, p, accent = C.red) {
  const k = easeOutCubic(clamp(p));
  if (k <= 0) return;
  ctx.save(); ctx.strokeStyle = accent; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - size, y - size); ctx.lineTo(x - size + 2 * size * k, y - size + 2 * size * k); ctx.stroke();
  if (k > 0.5) { const k2 = (k - 0.5) * 2; ctx.beginPath(); ctx.moveTo(x + size, y - size); ctx.lineTo(x + size - 2 * size * k2, y - size + 2 * size * k2); ctx.stroke(); }
  ctx.restore();
}
function checkMark(ctx, x, y, size, p, accent = C.cyan) {
  const k = easeOutCubic(clamp(p)); if (k <= 0) return;
  ctx.save(); ctx.strokeStyle = accent; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const a = [x - size, y], b = [x - size * 0.25, y + size * 0.72], c = [x + size, y - size * 0.8];
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], clamp(k * 2)), lerp(a[1], b[1], clamp(k * 2)));
  if (k > 0.5) ctx.lineTo(lerp(b[0], c[0], (k - 0.5) * 2), lerp(b[1], c[1], (k - 0.5) * 2));
  ctx.stroke(); ctx.restore();
}
function shieldPath(ctx, cx, cy, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.bezierCurveTo(cx + w * 0.28, cy - h * 0.44, cx + w * 0.42, cy - h * 0.36, cx + w / 2, cy - h * 0.34);
  ctx.bezierCurveTo(cx + w / 2, cy + h * 0.12, cx + w * 0.36, cy + h * 0.36, cx, cy + h / 2);
  ctx.bezierCurveTo(cx - w * 0.36, cy + h * 0.36, cx - w / 2, cy + h * 0.12, cx - w / 2, cy - h * 0.34);
  ctx.bezierCurveTo(cx - w * 0.42, cy - h * 0.36, cx - w * 0.28, cy - h * 0.44, cx, cy - h / 2);
  ctx.closePath();
}

function diagram(ctx, t, lt, p, cfg) {
  const mode = cfg.mode, id = cfg.id;
  const paper = !!cfg.paper;
  let bg = 0, fg = 0;
  // ---------------- backdrop
  if (paper) {
    ctx.fillStyle = linear(ctx, 0, 0, 1920, 1080, [[0, '#F4E7C8'], [0.5, '#EADAB4'], [1, '#DCC79B']]); ctx.fillRect(0, 0, 1920, 1080);
    // deckle border / paper fibres
    const g = ctx.createRadialGradient(960, 540, 250, 960, 540, 1150); g.addColorStop(0, 'rgba(255,250,230,0.35)'); g.addColorStop(1, 'rgba(92,68,38,0.26)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
    ctx.strokeStyle = rgba('#4A3A22', 0.22); ctx.lineWidth = 3; roundRect(ctx, 46, 44, 1828, 992, 16); ctx.stroke(); bg += 2;
    const amb = ambientDetails(ctx, t, { paper: true, seed: id });
    bg += amb.bg; fg += amb.fg;
  } else {
    const s = sets.titleBackdrop(ctx, t, { variant: 'default', showLeaf: true });
    bg += s.bg; fg += s.fg;
    const amb = ambientDetails(ctx, t, { dark: true, seed: id, motes: 26 });
    bg += amb.bg; fg += amb.fg;
  }
  const info = {};
  withCamera(ctx, lerp(1.0, 1.035, easeInOutSine(p)), 0, 0, () => {
    // ---------------- registered asset diagrams
    if (cfg.asset || id === 'S120' || id === 'S121' || id === 'S123') {
      if (cfg.asset) {
        const asset = cfg.asset;
        let ay = 552, sc = 1, ax = 960;
        if (asset === 'f.diagram.cloneGrid' && id === 'S121') { ax = 1170; ay = 540; sc = 0.88; }
        if (asset === 'f.diagram.barVolume') { ay = 560; sc = 1.02; }
        if (asset === 'f.diagram.scaleRuler' || asset === 'f.diagram.scaleAntHuman') { ay = 548; sc = 1.0; }
        if (asset === 'f.diagram.foodWeb') { ay = 544; sc = 1.02; }
        if (asset === 'f.diagram.balanceSheet') { ay = 546; sc = 1.0; }
        A.drawAsset(ctx, asset, { x: ax, y: ay, scale: sc, t }); fg++;
        if (asset === 'f.diagram.cloneGrid' && id === 'S121') {
          for (let i = 0; i < 5; i++) {
            const yy = 360 + i * 88;
            ant(ctx, 300 + Math.sin(lt * 1.4 + i) * 20, yy + 44, 1.0, 1, { seed: 1700 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 22, pose: { brace: 0.18, fight: 0, rear: 0.06, mandible: 0.35 }, walk: 0.5, shadow: false }); fg++;
          }
          ctx.strokeStyle = rgba(C.amber, 0.6); ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(420, 386); ctx.lineTo(580, 386); ctx.lineTo(690, 540); ctx.stroke(); ctx.setLineDash([]); fg++;
        }
        if (asset === 'f.diagram.hygieneCycle') { // extra moving motes along the cycle
          for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0.4; star4(ctx, 960 + Math.cos(a) * 330, 545 + Math.sin(a) * 200, 9, '#DFFAF4', 0.5 + 0.2 * Math.sin(t * 3 + i)); fg++; }
        }
        if (asset === 'f.diagram.scaleRuler') { icon(ctx, 'ant', 960, 905, 1.2, 0.95); fg++; }
        if (asset === 'f.diagram.foodWeb') { for (let i = 0; i < 4; i++) { star4(ctx, 520 + i * 280, 300 + (i % 2) * 420, 8, '#FFE2A8', 0.4 + 0.2 * Math.sin(t * 3 + i)); fg++; } }
        if (asset === 'f.diagram.volumeGauge') {
          A.drawAsset(ctx, 'f.prop.trashBag', { x: 270, y: 760, scale: 0.86, t }); fg++;
          A.drawAsset(ctx, 'f.prop.trashBag', { x: 1650, y: 760, scale: 0.86, t, dir: -1 }); fg++;
          for (let i = 0; i < 5; i++) { star4(ctx, 300 + i * 330, 330 + (i % 2) * 30, 9, '#FFE4AE', 0.45 + 0.2 * Math.sin(t * 3 + i)); fg++; }
        }
      } else if (id === 'S120' || id === 'S121') {
        // clone grid: S121 adds identical workers marching in a column on the left
        const ax = id === 'S121' ? 1130 : 960;
        A.drawAsset(ctx, 'f.diagram.cloneGrid', { x: ax, y: 540, scale: id === 'S121' ? 0.92 : 0.98, t }); fg++;
        if (id === 'S121') {
          for (let i = 0; i < 5; i++) {
            const yy = 360 + i * 86;
            ant(ctx, 300 + Math.sin(lt * 1.4 + i) * 20, yy + 44, 1.0, 1, { seed: 1700 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 22, pose: { brace: 0.18, fight: 0, rear: 0.06, mandible: 0.35 }, walk: 0.5, shadow: false }); fg++;
          }
          ctx.strokeStyle = rgba(C.amber, 0.6); ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(430, 370); ctx.lineTo(620, 370); ctx.lineTo(720, 520); ctx.stroke(); ctx.setLineDash([]); fg++;
        } else {
          for (let i = 0; i < 4; i++) { const a = -0.6 + i * 0.4; ctx.strokeStyle = rgba(C.amber, 0.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(960 + Math.cos(a) * 340, 540 + Math.sin(a) * 230); ctx.lineTo(960 + Math.cos(a) * 400, 540 + Math.sin(a) * 270); ctx.stroke(); fg++; }
        }
      } else if (id === 'S123') {
        // shieldVariant: diverse defenders, selection pressures remove some
        const cx = 1180, cy = 560, w = 430, h = 540;
        shieldPath(ctx, cx, cy, w, h); ctx.fillStyle = 'rgba(10,40,46,0.88)'; ctx.fill(); ctx.strokeStyle = rgba(C.cyan, 0.8); ctx.lineWidth = 7; ctx.stroke(); fg++;
        const cols = ['#7DE0D8', '#F2B35C', '#C96A3D', '#A8D46A', '#E6E0C2', '#D77B8B', '#8EA6F0'];
        const rng = makeRng('shieldvar');
        for (let i = 0; i < 34; i++) {
          const a = rng.range(0, TAU), rr = Math.sqrt(rng.next()) * 0.74;
          const x = cx + Math.cos(a) * w * 0.36 * rr, y = cy + Math.sin(a) * h * 0.36 * rr;
          const removed = i % 5 === 0 && p > 0.3 + (i % 7) * 0.05;
          ctx.fillStyle = removed ? 'rgba(120,120,120,0.4)' : rgba(cols[i % cols.length], 0.9);
          ctx.beginPath(); ctx.arc(x, y, 13 - (i % 3) * 2, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.45); ctx.lineWidth = 2; ctx.stroke();
          if (removed) { ctx.strokeStyle = rgba(C.red, 0.85); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 8, y - 8); ctx.lineTo(x + 8, y + 8); ctx.moveTo(x + 8, y - 8); ctx.lineTo(x - 8, y + 8); ctx.stroke(); }
          fg++;
        }
        // left survival strip: 12 population dots, some fade, survivors glow
        for (let i = 0; i < 12; i++) {
          const x = 420 + (i % 4) * 90, y = 400 + Math.floor(i / 4) * 100;
          const dead = i % 4 === 1 || i === 6 || i === 10;
          const fade = dead ? clamp((p - 0.25 - (i % 4) * 0.1) / 0.25) : 0;
          ctx.fillStyle = dead && fade > 0 ? rgba('#B6AFA0', 0.4) : i % 2 ? C.cyan : '#A8D46A';
          ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.5); ctx.lineWidth = 3; ctx.stroke();
          if (fade > 0.4) redCross(ctx, x, y, 13, fade, C.red);
          fg++;
        }
        ctx.strokeStyle = rgba(C.cyan, 0.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(360, 700); ctx.lineTo(720, 700); ctx.stroke();
        arrow(ctx, 540, 690, 540, 520, C.cyan, 0.7, 20); fg++;
      }
    } else if (id === 'S14') {
      // territory blocks on paper with 30 ticks of front line
      const cols = 12, rows = 5, x0 = 190, y0 = 250, cw = 128, ch = 118;
      for (let r = 0; r < rows; r++) {
        const frontX = 960 + Math.sin(r * 1.5 + 0.4) * 46;
        for (let c = 0; c < cols; c++) {
          const x = x0 + c * cw + r * 10, y = y0 + r * ch;
          const left = x + cw / 2 < frontX;
          ctx.fillStyle = left ? 'rgba(28,110,114,0.16)' : 'rgba(201,106,61,0.18)';
          ctx.strokeStyle = rgba('#3C3A2F', 0.25); ctx.lineWidth = 2;
          roundRect(ctx, x + 4, y + 4, cw - 12, ch - 10, 8); ctx.fill(); ctx.stroke(); bg++;
          if ((c + r) % 3 === 0) { ctx.fillStyle = 'rgba(60,90,70,0.2)'; ctx.beginPath(); ctx.arc(x + cw / 2, y + ch / 2 + 8, 16, 0, TAU); ctx.fill(); fg++; }
        }
      }
      // jagged front line with 30 tick marks
      const pts = [];
      for (let r = 0; r <= rows * 3; r++) { pts.push([960 + Math.sin(r * 0.75 + 0.4) * 46 + (r % 2 ? 12 : -12), y0 - 14 + r * (rows * ch + 18) / (rows * 3)]); }
      dashedPath(ctx, pts, 1, C.amber, 9, [18, 10], t, true); fg++;
      dashedPath(ctx, pts.map(([x, y]) => [x - 26, y]), 1, C.cyan, 4, [8, 8], t, false); fg++;
      for (let i = 0; i < 30; i++) {
        const yy = y0 + 6 + i * (rows * ch - 12) / 29; const fx = 960 + Math.sin((yy - y0) / 118 * 1.5 + 0.4) * 46;
        ctx.strokeStyle = i % 5 === 0 ? C.red : 'rgba(58,48,34,0.75)'; ctx.lineWidth = i % 5 === 0 ? 5 : 3;
        ctx.beginPath(); ctx.moveTo(fx + 16, yy - 8); ctx.lineTo(fx + 46, yy + 8); ctx.stroke(); fg++;
      }
      for (let k = 0; k < 3; k++) {
        const y = 340 + k * 190;
        arrow(ctx, 220, y, 800, y, 'rgba(28,110,114,0.85)', clamp(p * 2 - 0.2), 34);
        arrow(ctx, 1700, y, 1120, y, 'rgba(201,106,61,0.9)', clamp(p * 2 - 0.4), 34); fg += 2;
      }
      // mile markers at the ends
      for (const [xx, yy] of [[pts[0][0], y0 - 34], [pts[pts.length - 1][0], y0 + rows * ch + 12]]) { ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(xx, yy, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.6); ctx.lineWidth = 3; ctx.stroke(); fg++; }
    } else if (id === 'S17') {
      A.drawAsset(ctx, 'f.diagram.surveyTransect', { x: 960, y: 486, scale: 0.88, t }); fg++;
      const n = Math.round(30000000 * easeOutCubic(clamp(p * 1.05)));
      odometer(ctx, 430, 694, 1060, 164, n.toLocaleString('en-US'), { color: C.amber }); fg += 8;
      ctx.strokeStyle = rgba(C.amber, 0.55); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(420, 878); ctx.lineTo(1500, 878); ctx.stroke(); fg++;
    } else if (id === 'S19') {
      // war tiles: a conventional front advances (contrast with S14)
      const cols = 9, rows = 5, cw = 148, ch = 104, x0 = 280, y0 = 280;
      const advance = easeInOutCubic(clamp(p * 0.85 + 0.05));
      const frontCol = lerp(2.2, 5.4, advance);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = x0 + c * cw, y = y0 + r * ch;
          const frontR = frontCol + Math.sin(r * 1.3 + 0.7) * 0.55;
          const taken = c < frontR;
          const flip = taken && Math.abs(c - frontR) < 0.7 ? Math.sin(clamp(1 - Math.abs(c - frontR) / 0.7) * Math.PI) : 0;
          const sx = 1 - flip * 0.65;
          ctx.save(); ctx.translate(x + cw / 2, y + ch / 2); ctx.scale(sx, 1);
          roundRect(ctx, -cw / 2 + 6, -ch / 2 + 6, cw - 12, ch - 12, 10);
          ctx.fillStyle = taken ? 'rgba(255,176,59,0.3)' : 'rgba(119,224,216,0.16)'; ctx.fill();
          ctx.strokeStyle = taken ? rgba(C.amber, 0.7) : rgba(C.cyan, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
          if ((r * cols + c) % 4 === 0) { ctx.strokeStyle = rgba(taken ? '#FFE2A8' : '#B8F0EA', 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-cw / 2 + 24, 10); ctx.lineTo(-6, -14); ctx.lineTo(cw / 2 - 22, 6); ctx.stroke(); fg++; }
          if (taken && Math.abs(c - frontR) < 0.55) { ctx.fillStyle = C.amber; ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(-10, -38); ctx.lineTo(24, -28); ctx.lineTo(-10, -18); ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.5); ctx.lineWidth = 2; ctx.stroke(); fg++; }
          ctx.restore(); fg++;
        }
      }
      arrow(ctx, 240, 240, 240 + 420 * advance, 240, C.amber, 1, 30); fg++;
      arrow(ctx, 1690, 850, 1690 - 200 * advance, 850, C.cyan, 1, 26); fg++;
      ctx.fillStyle = 'rgba(255,176,59,0.16)'; ctx.fillRect(0, 0, 0, 0);
    } else if (id === 'S63') {
      // chemical barcode test between two workers
      ant(ctx, 470, 880, 2.2, 1, { seed: 1720, species: 'argentine', t, dist: lt * 10, pose: { brace: 0.2, fight: 0, rear: 0.08, mandible: 0.35, antennaReach: 0.55 }, walk: 0.22, shadow: true }); fg++;
      ant(ctx, 1450, 880, 2.2, -1, { seed: 1721, species: 'argentine', t: t + 0.3, dist: lt * 10, pose: { brace: 0.2, fight: 0, rear: 0.08, mandible: 0.35, antennaReach: 0.55 }, walk: 0.22, shadow: true }); fg++;
      barcodeStrip(ctx, 300, 300, 420, 96, { seed: 13, accent: C.cyan }); barcodeStrip(ctx, 1200, 300, 420, 96, { seed: 13, accent: C.amber }); fg += 2;
      // scanner fan arcs across centre
      const sx = 960, sy = 300;
      for (let i = 0; i < 5; i++) { const a = Math.PI * (0.5 + (i - 2) * 0.11); const len = 230 + i % 2 * 30; ctx.strokeStyle = rgba(i % 2 ? C.cyan : C.amber, 0.5); ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -(t * 26); ctx.beginPath(); ctx.moveTo(sx, sy + 110); ctx.lineTo(sx + Math.cos(a) * len, sy + 110 + Math.sin(a) * len); ctx.stroke(); ctx.setLineDash([]); fg++; }
      const g = ctx.createRadialGradient(sx, sy + 110, 4, sx, sy + 110, 120); g.addColorStop(0, rgba(C.cyan, 0.4)); g.addColorStop(1, rgba(C.cyan, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy + 110, 120, 0, TAU); ctx.fill(); fg++;
    } else if (id === 'S70') {
      // main barcode vs Lake Hodges barcode with three differences highlighted
      barcodeStrip(ctx, 250, 540, 640, 150, { seed: 7, accent: C.cyan });
      barcodeStrip(ctx, 1030, 540, 640, 150, { seed: 7, accent: C.amber, shifted: 1 }); fg += 2;
      for (let i = 0; i < 3; i++) {
        const x = 1030 + 640 * [0.31, 0.54, 0.65][i];
        ctx.strokeStyle = rgba(C.amber, 0.85); ctx.lineWidth = 5; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.ellipse(x, 616, 26, 92, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = rgba(C.red, 0.8); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, 760); ctx.lineTo(x, 810); ctx.stroke(); fg++;
      }
      // guide lines to strip captions
      ctx.strokeStyle = rgba(C.cyan, 0.45); ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(520, 470); ctx.lineTo(560, 530); ctx.moveTo(1280, 470); ctx.lineTo(1280, 530); ctx.stroke(); ctx.setLineDash([]); fg++;
      // compare arrows
      ctx.strokeStyle = rgba(C.parchment, 0.7); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(920, 616); ctx.lineTo(1000, 616); ctx.stroke(); arrow(ctx, 930, 616, 990, 616, C.amber, 1, 12); fg += 2;
    } else if (id === 'S96') {
      // no generals / no treaty table / supply okay
      const xs = [450, 960, 1470];
      const icons = ['flag', 'treaty', 'crate'];
      xs.forEach((x, i) => {
        card(ctx, x, 540, 400, 440, i === 2 ? C.cyan : C.red);
        icon(ctx, icons[i], x, 510, 2.5, 1); fg++;
        if (i < 2) redCross(ctx, x, 520, 92, clamp((p - 0.2 - i * 0.12) / 0.22), C.red);
        else checkMark(ctx, x, 520, 86, clamp((p - 0.32) / 0.22), C.cyan);
        // small worker silhouette notes
        if (i === 0) { for (let k = 0; k < 3; k++) { icon(ctx, 'ant', x - 80 + k * 80, 680, 0.95, 0.85); fg++; } }
        if (i === 2) { for (let k = 0; k < 3; k++) { star4(ctx, x - 90 + k * 90, 430 + (k % 2) * 170, 10, '#FFE4AE', 0.5 + 0.2 * Math.sin(t * 3 + k)); fg++; } }
        fg++;
      });
    } else if (id === 'S97') {
      // human morale drains; ant column keeps going
      card(ctx, 500, 545, 620, 520, C.amber);
      icon(ctx, 'heart', 500, 450, 2.3, 1); fg++;
      // morale gauge
      roundRect(ctx, 260, 650, 480, 42, 21); ctx.fillStyle = 'rgba(6,20,24,0.8)'; ctx.fill(); ctx.strokeStyle = rgba(C.amber, 0.6); ctx.lineWidth = 3; ctx.stroke();
      const drain = easeInOutSine(p); const wgt = 480 * (1 - 0.82 * drain);
      roundRect(ctx, 260, 650, Math.max(30, wgt), 42, 21); ctx.fillStyle = linear(ctx, 260, 0, 740, 0, [[0, C.amber], [1, '#E5774A']]); ctx.fill(); fg++;
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i / 5 < 1 - drain ? C.amber : 'rgba(246,232,200,0.2)'; ctx.beginPath(); ctx.arc(300 + i * 96, 742, 13, 0, TAU); ctx.fill(); fg++; }
      // ant column panel
      card(ctx, 1300, 545, 740, 520, C.cyan);
      for (let i = 0; i < 5; i++) {
        const x = 1030 + ((i * 150 + lt * 36) % 560);
        ant(ctx, x, 660 + (i % 2) * 26, 1.35, 1, { seed: 1740 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 40 + i * 40, pose: { brace: 0.25, fight: 0.25, mandible: 0.55, rear: 0.1 }, walk: 0.9, shadow: true }); fg++;
      }
      roundRect(ctx, 1020, 710, 560, 38, 19); ctx.fillStyle = 'rgba(6,20,24,0.8)'; ctx.fill(); ctx.strokeStyle = rgba(C.cyan, 0.6); ctx.lineWidth = 3; ctx.stroke();
      roundRect(ctx, 1020, 710, 560, 38, 19); ctx.fillStyle = C.cyan; ctx.fill(); fg += 2;
      for (let i = 0; i < 3; i++) { star4(ctx, 1130 + i * 170, 640, 9, '#E7FBF6', 0.5 + 0.2 * Math.sin(t * 3 + i)); fg++; }
    } else if (id === 'S98') {
      const xs = [450, 960, 1470]; const icons = ['heart', 'warning', 'ant'];
      xs.forEach((x, i) => {
        card(ctx, x, 540, 400, 440, i === 2 ? C.cyan : C.red);
        icon(ctx, icons[i], x, 520, 2.5, 1); fg++;
        if (i < 2) redCross(ctx, x, 530, 92, clamp((p - 0.18 - i * 0.12) / 0.22), C.red);
        else checkMark(ctx, x, 560, 84, clamp((p - 0.36) / 0.22), C.cyan);
        for (let k = 0; k < 4; k++) { ctx.fillStyle = rgba(i === 2 ? C.cyan : C.red, 0.14 + 0.08 * Math.sin(t * 3 + k + i)); ctx.beginPath(); ctx.arc(x, 530, 128 + k * 18, 0, TAU); ctx.strokeStyle = rgba(i === 2 ? C.cyan : C.red, 0.22); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, 530, 126 + k * 20, 0, TAU); ctx.stroke(); fg++; }
        fg++;
      });
    } else if (id === 'S129') {
      const xs = [440, 960, 1480]; const icons = ['honeydew', 'ant', 'route'];
      const caps = ['shared food', 'mutual grooming', 'free movement'];
      xs.forEach((x, i) => {
        card(ctx, x, 520, 380, 380, i === 0 ? C.amber : i === 1 ? C.cyan : '#E6C36A');
        icon(ctx, icons[i], x, 500, 2.4, 1); fg++;
        for (let k = 0; k < 3; k++) { const rr = ((lt * 30 + k * 44) % 130); ctx.strokeStyle = rgba(C.red, 0.45 * (1 - rr / 150)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, 500, 60 + rr, 0, TAU); ctx.stroke(); fg++; }
        fg++;
      });
      for (let i = 0; i < 2; i++) arrow(ctx, xs[i] + 200, 520, xs[i + 1] - 200, 520, C.red, easeOutCubic(clamp(p * 1.6 - i * 0.3)), 24);
      info.extraLabels = caps.map((c, i) => ({ id: 'cap' + i, text: c, role: 'note', size: 30, plate: 'paper', accent: i === 0 ? C.amber : i === 1 ? C.cyan : C.amber, anchor: 'custom', x: xs[i], y: 760, align: 'center', maxWidth: 300, priority: 2 }));
    } else if (id === 'S131') {
      // barcodeShield: one barcode vs a varied shield
      card(ctx, 500, 545, 660, 560, C.red);
      for (let i = 0; i < 3; i++) barcodeStrip(ctx, 260, 330 + i * 158, 480, 86, { seed: 17, accent: i === 1 ? C.red : C.amber });
      fg += 3;
      ctx.fillStyle = rgba(C.red, 0.75); ctx.beginPath(); ctx.arc(500, 545 + 8, 34, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(C.parchment, 0.95); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(500, 545 + 8, 34, 0, TAU); ctx.stroke(); fg++;
      const cx = 1390, cy = 545, w = 400, h = 500;
      shieldPath(ctx, cx, cy, w, h); ctx.fillStyle = 'rgba(10,40,46,0.9)'; ctx.fill(); ctx.strokeStyle = rgba(C.cyan, 0.8); ctx.lineWidth = 7; ctx.stroke(); fg++;
      const cols = ['#7DE0D8', '#F2B35C', '#C96A3D', '#A8D46A', '#E6E0C2', '#D77B8B', '#8EA6F0'];
      const rng = makeRng('bshield');
      for (let i = 0; i < 40; i++) { const a = rng.range(0, TAU), rr = Math.sqrt(rng.next()) * 0.72; const x = cx + Math.cos(a) * w * 0.34 * rr, y = cy + Math.sin(a) * h * 0.34 * rr; ctx.fillStyle = rgba(cols[i % cols.length], 0.92); ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.45); ctx.lineWidth = 2; ctx.stroke(); fg++; }
      arrow(ctx, 850, 545, 1140, 545, C.cyan, easeOutCubic(clamp(p * 1.5)), 30); fg++;
    } else if (id === 'S150' || id === 'S151' || id === 'S154') {
      if (id === 'S150') {
        // two territories, a front that settles, treaty signed
        for (const [x, col, labelIcon] of [[540, C.cyan, 'flag'], [1380, C.amber, 'flag']]) {
          card(ctx, x, 480, 720, 360, col);
          for (let i = 0; i < 4; i++) { ctx.strokeStyle = rgba(col, 0.25); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 340, 380 + i * 66); ctx.lineTo(x + 340, 380 + i * 66); ctx.moveTo(x - 260 + i * 172, 310); ctx.lineTo(x - 260 + i * 172, 650); ctx.stroke(); fg++; }
          icon(ctx, labelIcon, x - 250, 430, 1.4, 0.9); fg++;
        }
        const settle = easeOutCubic(clamp(p * 1.4));
        const bx = lerp(820, 960, settle);
        dashedPath(ctx, [[bx, 280], [bx + 8, 440], [bx - 6, 600], [bx, 690]], 1, C.amber, 8, [16, 10], t, true); fg++;
        arrow(ctx, 190, 660, bx - 40, 660, C.cyan, 1, 26); arrow(ctx, 1730, 660, bx + 40, 660, C.amber, 1, 26); fg += 2;
        icon(ctx, 'treaty', 960, 800, 2.1, 1); fg++;
        checkMark(ctx, 1120, 800, 52, clamp((p - 0.45) / 0.25), C.cyan); fg++;
      } else if (id === 'S151') {
        // no treaty: horizontal territories, front keeps shifting
        card(ctx, 960, 320, 1480, 240, C.cyan);
        card(ctx, 960, 820, 1480, 240, C.amber);
        for (let i = 0; i < 6; i++) { const yy = 250 + i * 108; ctx.strokeStyle = rgba(C.parchment, 0.12); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(240, yy); ctx.lineTo(1680, yy); ctx.stroke(); fg++; }
        const pts = []; for (let i = 0; i <= 16; i++) { const x = 230 + i * 91; pts.push([x, 570 + Math.sin(i * 0.9 + lt * 2.2) * 54 + Math.sin(i * 0.33 + lt * 0.8) * 30]); }
        dashedPath(ctx, pts, 1, C.red, 9, [18, 10], t, true); fg++;
        for (let i = 0; i < 5; i++) { const x = 330 + i * 315; arrow(ctx, x, 420, x, 520 + Math.sin(lt * 2 + i) * 20, C.cyan, 0.8, 20); arrow(ctx, 1710 - i * 315, 720, 1710 - i * 315, 620 - Math.sin(lt * 2 + i) * 20, C.amber, 0.8, 20); fg += 2; }
        icon(ctx, 'treaty', 960, 570, 1.9, 0.9); redCross(ctx, 960, 570, 84, clamp((p - 0.25) / 0.25), C.red); fg++;
      } else {
        // noCeasefire: two ranks pressing across a red line; treaty crossed out
        card(ctx, 960, 300, 900, 170, C.red);
        icon(ctx, 'treaty', 900, 300, 1.7, 0.95); redCross(ctx, 960, 300, 64, clamp((p - 0.2) / 0.25), C.red); fg++;
        dashedPath(ctx, [[960, 430], [960, 1020]], 1, C.red, 8, [18, 10], t, true); fg++;
        for (const side of [-1, 1]) {
          for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) {
            const x = 960 + side * (150 + row * 64 + i * 165) + Math.sin(lt * 5 + i + side) * 10;
            ant(ctx, x, 780 - row * 44 + (i % 2) * 20, 1.25 - row * 0.08, -side, { seed: 1760 + i + row * 7 + (side + 2) * 13, species: 'argentine', t: t + i * 0.3 + row, dist: lt * 22, pose: { brace: 0.92, fight: 0.9, mandible: 0.95, rear: 0.3 + 0.1 * Math.sin(lt * 5 + i) }, walk: 0.25, shadow: true }); fg++;
          }
        }
        arrow(ctx, 240, 940, 700, 940, C.cyan, 1, 26); arrow(ctx, 1680, 940, 1220, 940, C.amber, 1, 26); fg += 2;
        for (let i = 0; i < 5; i++) { const k = (lt * 0.6 + i * 0.2) % 1; star4(ctx, 960, 700 - k * 130, 10 + (i % 2) * 4, '#FFD2B0', 0.7 * (1 - k)); fg++; }
      }
    } else if (id === 'S149') {
      const xs = [390, 770, 1150, 1530]; const icons = ['sugarCube', 'flag', 'map', 'heart'];
      const caps = ['resources', 'territory', 'ideology', 'survival'];
      xs.forEach((x, i) => {
        card(ctx, x, 520, 320, 360, i % 2 ? C.amber : C.cyan);
        icon(ctx, icons[i], x, 505, 2.3, 1); fg++;
        for (let k = 0; k < 2; k++) { ctx.strokeStyle = rgba(i % 2 ? C.amber : C.cyan, 0.3); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, 505, 84 + k * 22, 0, TAU); ctx.stroke(); fg++; }
        fg++;
      });
      info.extraLabels = caps.map((c, i) => ({ id: 'goal' + i, text: c, role: 'note', size: 30, plate: 'paper', accent: i % 2 ? C.amber : C.cyan, anchor: 'custom', x: xs[i], y: 748, align: 'center', maxWidth: 260, priority: 2 }));
    } else if (id === 'S153') {
      // two barcodes in the same physical space
      card(ctx, 960, 560, 1420, 420, C.amber);
      barcodeStrip(ctx, 330, 470, 520, 140, { seed: 51, accent: C.cyan, card: false });
      barcodeStrip(ctx, 1060, 470, 520, 140, { seed: 52, accent: C.red, card: false, shifted: 1 }); fg += 2;
      const gg = ctx.createLinearGradient(880, 0, 1040, 0); gg.addColorStop(0, rgba(C.cyan, 0)); gg.addColorStop(0.5, rgba(C.amber, 0.45)); gg.addColorStop(1, rgba(C.red, 0));
      ctx.fillStyle = gg; ctx.fillRect(880, 420, 160, 280); fg++;
      ctx.strokeStyle = rgba(C.red, 0.85); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(960, 430 + Math.sin(lt * 5) * 6); ctx.lineTo(960, 690 - Math.sin(lt * 5) * 6); ctx.stroke(); fg++;
      ant(ctx, 660, 900, 1.9, 1, { seed: 1780, species: 'argentine', t, dist: lt * 10, pose: { brace: 0.85, fight: 0.7, mandible: 0.9, rear: 0.28 }, walk: 0.2, shadow: true }); fg++;
      ant(ctx, 1260, 900, 1.9, -1, { seed: 1781, species: 'argentine', t: t + 0.3, dist: lt * 10, pose: { brace: 0.85, fight: 0.7, mandible: 0.9, rear: 0.28 }, walk: 0.2, shadow: true }); fg++;
      for (let i = 0; i < 5; i++) { const k = (lt * 0.7 + i * 0.2) % 1; star4(ctx, 960, 700 - k * 120, 9, '#FFE0B0', 0.6 * (1 - k)); fg++; }
    } else if (id === 'S122') {
      // handled via asset below (S122 uses mode asset)
    } else if (id === 'S124') {
      // one shield cracked, identical clone dots inside
      const cx = 760, cy = 550, w = 460, h = 560;
      shieldPath(ctx, cx, cy, w, h); ctx.fillStyle = 'rgba(30,38,40,0.9)'; ctx.fill(); ctx.strokeStyle = rgba('#9FA8A4', 0.85); ctx.lineWidth = 7; ctx.stroke(); fg++;
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { const x = cx - 120 + c * 60 + (r % 2) * 8, y = cy - 170 + r * 52; if (Math.abs(x - cx) < 160 - Math.abs(y - cy) * 0.22) { ctx.fillStyle = 'rgba(190,196,190,0.82)'; ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.45); ctx.lineWidth = 2; ctx.stroke(); fg++; } }
      // crack
      const rng = makeRng('crack');
      const cp = [[cx - 20, cy - h / 2 + 20]]; let px = cx - 20, py = cy - h / 2 + 20;
      for (let i = 0; i < 10; i++) { px += rng.range(-42, 42); py += 50; cp.push([px, py]); }
      dashedPath(ctx, cp, easeOutCubic(clamp(p * 1.5)), C.red, 8, [], t, true); fg++;
      // barcode column on the right
      for (let i = 0; i < 3; i++) barcodeStrip(ctx, 1170, 330 + i * 158, 480, 88, { seed: 55, accent: C.red, shifted: 1 }); fg += 3;
      arrow(ctx, 1080, 550, 1000, 550, C.red, clamp(p * 1.5), 22); fg++;
    } else if (id === 'S161') {
      // question card backdrop: giant faint question mark motif behind centred title
      const cx = 960, cy = 470;
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = rgba(i % 2 ? C.amber : C.cyan, 0.16 + 0.05 * Math.sin(t + i)); ctx.lineWidth = i === 0 ? 4 : 2.5; ctx.setLineDash(i === 1 ? [18, 14] : []); ctx.beginPath(); ctx.arc(cx, cy, 290 + i * 74, 0, TAU); ctx.stroke(); ctx.setLineDash([]); fg++; }
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + lt * 0.2; star4(ctx, cx + Math.cos(a) * 560, cy + Math.sin(a) * 360, 11, i % 2 ? '#FFE2A8' : '#D7F5EB', 0.42 + 0.25 * Math.sin(t * 2 + i)); fg++; }
    }
  });
  return { counts: { bg: bg + 24, fg: fg + 66 }, extraLabels: info.extraLabels || [] };
}

module.exports = { diagram };
