'use strict';
// Chaparral/lizard, orchard/aphids, specimen cards, split screen and end card.
const { C, rgba, roundRect, linear, star4 } = require('./theme');
const { TAU, clamp, lerp, easeInOutCubic, easeOutCubic, easeInOutSine, makeRng } = require('./motion');
const core = require('./core');
const { ant, fallen, withCamera, dashedPath, dustMotes, ambientDetails, barcodeStrip, fallenHeap, sets } = core;
const A = require('../assets');
const { drawLizard, drawLadybird, drawAphid, drawBird } = require('../assets/final/actors');
const { contactGlow } = require('./scene-garden');

function larvaDots(ctx, x, y, t, n = 9) {
  for (let i = 0; i < n; i++) { const a = i * 0.7 + t * 0.1; ctx.fillStyle = rgba('#FFE9B0', 0.4 + 0.3 * Math.sin(t * 2 + i)); ctx.beginPath(); ctx.arc(x + Math.cos(a) * 14, y + Math.sin(a * 1.3) * 9, 3, 0, TAU); ctx.fill(); }
}

// ------------------------------------------------------------------ chaparral
function chaparral(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const setInfo = sets.chaparral(ctx, t, {});
  const gy = sets.CHAPARRAL.groundY;
  let extra = 0;
  withCamera(ctx, lerp(1.0, 1.04, easeInOutSine(p)), 0, 0, () => {
    if (mode === 'harvester') {
      const near = cfg.id === 'S135';
      const xs = near ? [330, 620, 940, 1260, 1580] : [300, 560, 820, 1080, 1340, 1600];
      for (let i = 0; i < xs.length; i++) {
        const dir = i % 2 ? 1 : -1; const sc = near ? (i === 2 ? 1.8 : 1.45) : (1.42 + (i % 3) * 0.1);
        const x = xs[i] + Math.sin(lt * 0.8 + i * 1.7) * 34;
        const y = near ? (i === 2 ? gy + 50 : gy - 12 + (i % 2) * 22) : gy - 16 + (i % 3) * 24;
        ant(ctx, x, y, sc, dir, { seed: 1300 + i, species: 'harvester', t: t + i * 0.36, dist: lt * 30 + i * 60, pose: { brace: 0.22, fight: 0.12 * (i % 2), mandible: 0.5, rear: 0.1 + 0.08 * Math.sin(lt * 3 + i) }, walk: 0.8, shadow: true, carry: i % 3 === 1 ? 'seed' : undefined }); extra++;
      }
      if (near) { A.drawAsset(ctx, 'f.prop.nestMound', { x: 1680, y: gy + 34, scale: 0.9, t }); extra++; }
      dustMotes(ctx, t, 960, gy, 8, 'harv-dust', 0.45, '#F3D9A4');
    } else if (mode === 'lizard') {
      // horned lizard watching the harvester column; ants on the left
      drawLizard(ctx, { x: 1180, y: 704, scale: 1.12, t, dir: -1 }); extra++;
      for (let i = 0; i < 5; i++) {
        const x = 150 + i * 130 + Math.sin(lt * 0.9 + i) * 22;
        ant(ctx, x, gy - 6 + (i % 2) * 24, 1.35, 1, { seed: 1320 + i, species: 'harvester', t: t + i * 0.3, dist: lt * 30 + i * 40, pose: { brace: 0.2, fight: 0.1, mandible: 0.5, rear: 0.1 }, walk: 0.8, shadow: true, carry: i === 2 ? 'seed' : undefined }); extra++;
      }
      // eye glint
      ctx.fillStyle = rgba(C.amber, 0.8); ctx.beginPath(); ctx.arc(884, 664, 4.5 + Math.sin(lt * 4), 0, TAU); ctx.fill(); extra++;
      dustMotes(ctx, t, 800, gy, 6, 'liz-dust', 0.4, '#F3D9A4');
    } else if (mode === 'lizardArgentine') {
      drawLizard(ctx, { x: 760, y: 700, scale: 1.4, t, dir: 1 }); extra++;
      for (let i = 0; i < 5; i++) {
        const x = lerp(1880 - i * 70, 1130 + i * 150, easeOutCubic(clamp(p / 0.55)));
        ant(ctx, x, gy - 14 + (i % 2) * 36, 0.9, -1, { seed: 1340 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 26 + i * 30, pose: { brace: 0.2, fight: 0.1, mandible: 0.45, rear: 0.08 }, walk: 0.8, shadow: true }); extra++;
      }
      // empty harvester mound in the background-left
      A.drawAsset(ctx, 'f.prop.nestMound', { x: 210, y: 748, scale: 0.72, t }); extra++;
      dustMotes(ctx, t, 1000, gy, 6, 'lizarg-dust', 0.4, '#F3D9A4');
    } else if (mode === 'lizardClose') {
      drawLizard(ctx, { x: 300, y: 780, scale: 2.12, t, dir: 1 }); extra++;
      const wx = 1260 + Math.sin(lt * 1.2) * 26;
      ant(ctx, wx, 880, 1.5, -1, { seed: 1350, species: 'argentine', t, dist: lt * 18, pose: { brace: 0.15, fight: 0.1, mandible: 0.4, rear: 0.08 }, walk: 0.5, shadow: true }); extra++;
      // size-comparison bracket
      ctx.strokeStyle = rgba(C.amber, 0.75); ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(1160, 912); ctx.lineTo(1420, 912); ctx.moveTo(1160, 896); ctx.lineTo(1160, 928); ctx.moveTo(1420, 896); ctx.lineTo(1420, 928); ctx.stroke(); extra++;
      dustMotes(ctx, t, 1000, 860, 5, 'lizclose-dust', 0.35, '#F3D9A4');
    } else {
      // weak lizard, no prey
      ctx.save(); ctx.globalAlpha = 0.92;
      drawLizard(ctx, { x: 930, y: 720, scale: 1.55, t, dir: 1, weak: 1 }); ctx.restore(); extra++;
      // hollow flanks indicator arcs and drifting dust
      ctx.strokeStyle = rgba(C.ink, 0.22); ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(930, 800, 330, 44, 0, 0, TAU); ctx.stroke(); extra++;
      dustMotes(ctx, t, 1000, 760, 12, 'weak-dust', 0.5, '#EAD0A0');
      ctx.fillStyle = 'rgba(70,52,40,0.12)'; ctx.fillRect(-40, -40, 2000, 1160); extra++;
    }
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

// ------------------------------------------------------------------ orchard
function stem(ctx, x0, y0, x1, y1, w, t) {
  ctx.save();
  ctx.strokeStyle = '#1F4226'; ctx.lineWidth = w + 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#7FA653'); g.addColorStop(0.5, '#5A8747'); g.addColorStop(1, '#39633A');
  ctx.strokeStyle = g; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,244,176,0.4)'; ctx.lineWidth = Math.max(3, w * 0.16); ctx.beginPath(); ctx.moveTo(x0, y0 - w * 0.24); ctx.lineTo(x1, y1 - w * 0.24); ctx.stroke();
  const rng = makeRng('stem-hairs' + x0 + y0);
  for (let i = 0; i < 26; i++) { const u = rng.next(); const px = lerp(x0, x1, u), py = lerp(y0, y1, u) + rng.range(-w * 0.4, w * 0.4); ctx.strokeStyle = rgba('#D6E6A4', 0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + rng.range(-6, 6), py - rng.range(8, 20)); ctx.stroke(); }
  ctx.restore();
}
function aphidsAlong(ctx, pts, t, scale, o = {}) {
  let n = 0;
  pts.forEach(([x, y, dir, ph], i) => {
    drawAphid(ctx, { x: x + Math.sin(t * 1.3 + i) * 4, y: y + Math.sin(t * 1.7 + i * 1.4) * 3, scale: (o.scale || scale) * (0.88 + (i % 3) * 0.08), t: t + i * 0.4, dir: dir || 1, honeydew: o.honeydew }); n++;
  });
  return n;
}
function orchard(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const setInfo = sets.orchardLeaf(ctx, t, {});
  let extra = 0;
  withCamera(ctx, lerp(1.0, 1.035, easeInOutSine(p)), 0, 0, () => {
    if (mode === 'farm') {
      stem(ctx, 1560, 780, 540, 470, 34, t); extra++;
      const pts = [[720, 540, -1], [840, 592, 1], [950, 566, 1], [1050, 620, -1], [1180, 650, 1], [1290, 690, -1], [1400, 728, 1]]; extra += aphidsAlong(ctx, pts, t, 1.32, { honeydew: true });
      ant(ctx, 800, 760, 1.85, 1, { seed: 1400, species: 'argentine', t, dist: lt * 18, pose: { brace: 0.25, fight: 0, rear: 0.24, mandible: 0.5, antennaReach: 0.5 }, walk: 0.35, shadow: true }); extra++;
      ant(ctx, 1220, 800, 1.8, -1, { seed: 1401, species: 'argentine', t: t + 0.4, dist: lt * 16, pose: { brace: 0.25, fight: 0, rear: 0.2, mandible: 0.5 }, walk: 0.3, carry: 'husk', shadow: true }); extra++;
      dustMotes(ctx, t, 900, 560, 5, 'farm-dust', 0.35);
    } else if (mode === 'aphids') {
      const pts = [[680, 640, 1], [960, 680, -1], [1240, 636, 1]]; extra += aphidsAlong(ctx, pts, t, 2.05, { honeydew: true });
      // honeydew beads
      for (let i = 0; i < 3; i++) { const dx = [640, 1010, 1300][i], dy = 706 + Math.sin(t * 2 + i) * 4; ctx.fillStyle = 'rgba(255,214,120,0.88)'; ctx.beginPath(); ctx.arc(dx, dy, 11, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.45); ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(dx - 3, dy - 3, 3.4, 0, TAU); ctx.fill(); extra++; }
      dustMotes(ctx, t, 960, 620, 5, 'aphid-dust', 0.3);
    } else if (mode === 'honeydew') {
      // large aphid left, worker right collects a falling honeydew droplet
      const ax = 660, ay = 650;
      stem(ctx, 900, 760, 280, 560, 26, t); extra++;
      drawAphid(ctx, { x: ax, y: ay + Math.sin(t * 1.5) * 3, scale: 2.15, t, dir: 1, honeydew: true }); extra++;
      ant(ctx, 1150, 840, 2.25, -1, { seed: 1420, species: 'argentine', t, dist: lt * 10, pose: { brace: 0.35, fight: 0, rear: 0.34 + 0.06 * Math.sin(lt * 4), mandible: 0.55, antennaReach: 0.65 }, walk: 0.2, shadow: true }); extra++;
      // falling droplet, caught in a loop
      const u = (lt * 0.55) % 1; const dx = 840, dy = lerp(690, 792, easeOutCubic(clamp(u / 0.72)));
      if (u < 0.78) { ctx.save(); ctx.fillStyle = 'rgba(255,205,105,0.9)'; ctx.strokeStyle = rgba(C.ink, 0.55); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(dx, dy - 22); ctx.bezierCurveTo(dx + 18, dy - 4, dx + 14, dy + 14, dx, dy + 14); ctx.bezierCurveTo(dx - 14, dy + 14, dx - 18, dy - 4, dx, dy - 22); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(dx - 5, dy, 3.4, 5, 0.3, 0, TAU); ctx.fill(); extra++; ctx.restore(); }
      ctx.strokeStyle = rgba(C.cyan, 0.35 + 0.25 * Math.sin(lt * 5)); ctx.lineWidth = 4; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(820, 700); ctx.lineTo(1000, 760); ctx.stroke(); ctx.setLineDash([]); extra++;
      dustMotes(ctx, t, 900, 640, 5, 'dew-dust', 0.35);
    } else if (mode === 'herding') {
      // stem diagonal across leaf; aphids being carried along it
      stem(ctx, 180, 940, 1700, 360, 36, t); extra++;
      const pts = [[400, 846, 1], [580, 780, 1], [760, 714, 1], [950, 646, -1], [1180, 592, 1], [1420, 505, 1]]; extra += aphidsAlong(ctx, pts, t, 1.25, {});
      for (let i = 0; i < 3; i++) {
        const u = (lt * 0.16 + i * 0.3) % 1; const x = lerp(330, 1520, u), y = lerp(930, 365, u) + 44;
        ant(ctx, x, y - (i % 2) * 20, 1.45, 1, { seed: 1440 + i, species: 'argentine', t: t + i * 0.4, dist: u * 600, pose: { brace: 0.4, fight: 0, rear: 0.36, mandible: 0.8 }, walk: 0.7, carry: 'aphid', shadow: true }); extra++;
      }
      dustMotes(ctx, t, 900, 640, 4, 'herd-dust', 0.3);
    } else if (mode === 'milking') {
      const ax = 650, ay = 660;
      stem(ctx, 900, 800, 300, 560, 28, t); extra++;
      drawAphid(ctx, { x: ax, y: ay + Math.sin(t * 1.4) * 3, scale: 2.05, t, dir: 1, honeydew: true }); extra++;
      // worker strokes the aphid with antennae; droplets glint
      ant(ctx, 1070, 840, 2.15, -1, { seed: 1460, species: 'argentine', t, dist: lt * 8, pose: { brace: 0.35, fight: 0, rear: 0.3 + 0.05 * Math.sin(lt * 5), mandible: 0.5, antennaReach: 0.85 }, walk: 0.18, shadow: true }); extra++;
      for (let i = 0; i < 3; i++) { const dx = 870 + i * 18, dy = 700 - i * 16 + Math.sin(lt * 4 + i) * 5; ctx.fillStyle = rgba('#FFD27A', 0.85); ctx.beginPath(); ctx.arc(dx, dy, 7 - i, 0, TAU); ctx.fill(); extra++; }
      // ladybird approaching in upper right
      drawLadybird(ctx, { x: lerp(1740, 1510, easeOutCubic(clamp(p / 0.7))), y: 430, scale: 1.25, t, dir: -1, rot: -0.1 }); extra++;
      dustMotes(ctx, t, 900, 640, 5, 'milk-dust', 0.3);
    } else if (mode === 'ladybird') {
      const lx = 1080, ly = 680;
      // 5 workers swarm the ladybird from below/left/right
      const spots = [[560, 840, 1], [720, 900, 1], [1260, 880, -1], [1420, 820, -1], [960, 920, 1]];
      spots.forEach(([x, y, dir], i) => {
        const wob = Math.sin(lt * 6 + i * 1.7) * 12;
        ant(ctx, x + wob, y, 1.7, dir, { seed: 1480 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 22, pose: { brace: 0.55, fight: 0.85, mandible: 0.95, rear: 0.32 + 0.1 * Math.sin(lt * 5 + i) }, walk: 0.35, shadow: true }); extra++;
      });
      drawLadybird(ctx, { x: lx, y: ly + Math.sin(lt * 7) * 4, scale: 2.0, t, dir: -1, rot: -0.16 + Math.sin(lt * 5) * 0.04 }); extra++;
      for (let i = 0; i < 6; i++) { const a = -2.4 + i * 0.45; ctx.strokeStyle = rgba(C.amber, 0.65); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lx + Math.cos(a) * 210, ly + Math.sin(a) * 150); ctx.lineTo(lx + Math.cos(a) * 260, ly + Math.sin(a) * 185); ctx.stroke(); extra++; }
      ctx.strokeStyle = rgba(C.cyan, 0.4); ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(1060, 780, 420, 150, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke(); extra++;
      dustMotes(ctx, t, 1000, 780, 6, 'lady-dust', 0.4);
    } else {
      // brokenChain: aphids and ants stay; ladybird leaves
      stem(ctx, 1280, 760, 480, 520, 30, t); extra++;
      const pts = [[640, 560, -1], [780, 620, 1], [910, 600, 1], [1040, 660, -1], [1160, 690, 1]]; extra += aphidsAlong(ctx, pts, t, 1.5, { honeydew: true });
      ant(ctx, 760, 830, 1.95, -1, { seed: 1500, species: 'argentine', t, dist: lt * 14, pose: { brace: 0.25, fight: 0.1, mandible: 0.5, rear: 0.2 }, walk: 0.3, shadow: true }); extra++;
      ant(ctx, 1160, 850, 1.85, 1, { seed: 1501, species: 'argentine', t: t + 0.3, dist: lt * 14, pose: { brace: 0.2, fight: 0, mandible: 0.45, rear: 0.16 }, walk: 0.3, carry: 'husk', shadow: true }); extra++;
      // ladybird flying away (small, higher, faded)
      ctx.save(); ctx.globalAlpha = 0.82; drawLadybird(ctx, { x: lerp(1380, 1660, easeOutCubic(p)), y: lerp(520, 300, easeOutCubic(p)) + Math.sin(lt * 4) * 10, scale: 1.1, t, dir: 1, rot: 0.25 }); ctx.restore(); extra++;
      drawBird(ctx, { x: 230, y: 330, scale: 0.9, t, dir: 1 }); extra++;
      // faded broken chain link arcs on the leaf
      for (let i = 0; i < 3; i++) { const u = i / 3; ctx.strokeStyle = rgba(C.amber, 0.34); ctx.lineWidth = 6; ctx.setLineDash([14, 12]); ctx.beginPath(); ctx.ellipse(960, 760, 120 + i * 90, 40 + i * 26, 0.1, Math.PI * 0.1 + u, Math.PI * 0.85); ctx.stroke(); ctx.setLineDash([]); extra++; }
      dustMotes(ctx, t, 960, 620, 6, 'chain-dust', 0.35);
    }
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

// ------------------------------------------------------------------ specimen cards
function specimen(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const setInfo = sets.titleBackdrop(ctx, t, { variant: 'default', showLeaf: true });
  let extra = 0;
  // foreground/background detail before specimen
  const amb = ambientDetails(ctx, t, { seed: cfg.id, dark: true });
  extra += amb.fg;
  withCamera(ctx, lerp(1.0, 1.035, easeInOutSine(p)), 0, 0, () => {
    if (mode === 'hero') {
      const x = cfg.id === 'S31' ? 1150 : 1200, gy = 856, sc = 3.55;
      // display ring / plinth glow
      const g = ctx.createRadialGradient(x, gy - 150, 40, x, gy - 150, 430);
      g.addColorStop(0, 'rgba(255,205,130,0.22)'); g.addColorStop(0.5, 'rgba(119,224,216,0.1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, gy - 150, 430, 0, TAU); ctx.fill(); extra++;
      ctx.strokeStyle = rgba(C.cyan, 0.32); ctx.lineWidth = 3; ctx.setLineDash([18, 14]); ctx.beginPath(); ctx.ellipse(x, gy + 12, 350, 56, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++;
      ant(ctx, x, gy, sc, -1, { seed: 1520, species: 'argentine', t, dist: lt * 14, pose: { brace: 0.18, fight: 0, rear: 0.07, mandible: 0.35, antennaReach: 0.25 }, walk: 0.22, shadow: true }); extra++;
      // callout ticks near gaster/legs (graphic, no extra text)
      ctx.strokeStyle = rgba(C.amber, 0.55); ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) { const a = -2.2 + i * 0.42; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 280, gy - 150 + Math.sin(a) * 210); ctx.lineTo(x + Math.cos(a) * 330, gy - 150 + Math.sin(a) * 246); ctx.stroke(); extra++; }
      if (cfg.topNote === 'RAIN BEGINS') {
        ctx.save(); ctx.strokeStyle = 'rgba(190,238,230,0.55)'; ctx.lineWidth = 2.5;
        for (let i = 0; i < 32; i++) { const rx = 90 + ((i * 211 + lt * 240) % 1760), ry = ((i * 137 + lt * 620) % 1040); ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 12, ry + 34); ctx.stroke(); extra++; }
        ctx.restore();
        // small rain cloud top right
        for (let i = 0; i < 5; i++) { ctx.fillStyle = rgba('#BFD5D2', 0.35); ctx.beginPath(); ctx.ellipse(1500 + i * 36, 190 + (i % 2) * 14, 95, 44, 0, 0, TAU); ctx.fill(); extra++; }
      }
    } else if (mode === 'barcodeCard') {
      const cardX = 610, cardY = 650;
      // scan beam moves over the barcode card
      const beam = (lt * 0.5) % 1;
      A.drawAsset(ctx, 'f.prop.barcodeCard', { x: cardX, y: cardY, scale: 0.9, t }); extra++;
      const bx = cardX - 278 + beam * 556;
      const bg = ctx.createLinearGradient(bx - 40, 0, bx + 40, 0); bg.addColorStop(0, rgba(C.cyan, 0)); bg.addColorStop(0.5, rgba(C.cyan, 0.45)); bg.addColorStop(1, rgba(C.cyan, 0));
      ctx.fillStyle = bg; ctx.fillRect(bx - 40, cardY - 112, 80, 224); extra++;
      ctx.strokeStyle = rgba(C.cyan, 0.85); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, cardY - 120); ctx.lineTo(bx, cardY + 120); ctx.stroke(); extra++;
      // hero worker behind/right
      ant(ctx, 1350, 856, 2.8, -1, { seed: 1530, species: 'argentine', t, dist: lt * 10, pose: { brace: 0.18, fight: 0, rear: 0.07, mandible: 0.35 }, walk: 0.2, shadow: true }); extra++;
      // tick marks along card edge
      ctx.strokeStyle = rgba(C.amber, 0.65); ctx.lineWidth = 4;
      for (let i = 0; i < 9; i++) { const tx = cardX - 240 + i * 60; ctx.beginPath(); ctx.moveTo(tx, cardY + 146); ctx.lineTo(tx, cardY + 160 + (i % 2) * 8); ctx.stroke(); extra++; }
    } else if (mode === 'cuticle') {
      const x = 1030, gy = 842, sc = 3.45;
      ant(ctx, x, gy, sc, -1, { seed: 1540, species: 'argentine', t, dist: lt * 12, pose: { brace: 0.2, fight: 0, rear: 0.06, mandible: 0.35 }, walk: 0.2, shadow: true }); extra++;
      // glistening hydrocarbon beads along the cuticle (highlight arc)
      for (let i = 0; i < 10; i++) {
        const a = -0.65 + i * 0.14; const px = x + Math.cos(a) * (250 + (i % 2) * 16), py = gy - 205 + Math.sin(a) * 150;
        ctx.fillStyle = rgba('#FFE0A0', 0.55 + 0.35 * Math.sin(lt * 3 + i)); ctx.beginPath(); ctx.arc(px, py, 5 + (i % 3), 0, TAU); ctx.fill(); extra++;
      }
      ctx.strokeStyle = rgba(C.amber, 0.6); ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.arc(x + 46, gy - 160, 250, Math.PI * 1.1, Math.PI * 1.72); ctx.stroke(); ctx.setLineDash([]); extra++;
      barcodeStrip(ctx, 1290, 848, 440, 84, { seed: 9, accent: C.amber });
      extra++;
    } else if (mode === 'casteRows') {
      // three rows of five near-identical workers; equal size bars on the right
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 5; c++) {
          const x = 700 + c * 215, gy = 452 + r * 152;
          ant(ctx, x, gy, 1.02, c % 2 ? 1 : -1, { seed: 1550 + r * 7 + c, species: 'argentine', t: t + (r * 5 + c) * 0.28, dist: lt * 12, pose: { brace: 0.18, fight: 0, rear: 0.06, mandible: 0.35, antennaReach: 0.2 }, walk: 0.16, shadow: true }); extra++;
        }
      }
      // height ruler marks at left of each row (equal lengths)
      ctx.strokeStyle = rgba(C.amber, 0.8); ctx.lineWidth = 5;
      for (let r = 0; r < 3; r++) { const gy = 452 + r * 152; ctx.beginPath(); ctx.moveTo(560, gy); ctx.lineTo(560, gy - 78); ctx.moveTo(546, gy); ctx.lineTo(574, gy); ctx.moveTo(546, gy - 78); ctx.lineTo(574, gy - 78); ctx.stroke(); extra++; }
    } else if (mode === 'chemicalProgramming') {
      // two hero workers separated by a chemical seam and barcode strips
      ant(ctx, 790, 868, 2.3, 1, { seed: 1570, species: 'argentine', t, dist: lt * 12, pose: { brace: 0.75, fight: 0.55, mandible: 0.8, rear: 0.24 }, walk: 0.2, shadow: true }); extra++;
      ant(ctx, 1150, 868, 2.3, -1, { seed: 1571, species: 'argentine', t: t + 0.3, dist: lt * 12, pose: { brace: 0.75, fight: 0.55, mandible: 0.8, rear: 0.24 }, walk: 0.2, shadow: true }); extra++;
      barcodeStrip(ctx, 380, 330, 420, 104, { seed: 11, accent: C.cyan });
      barcodeStrip(ctx, 1120, 330, 420, 104, { seed: 11, accent: C.amber, shifted: 1 });
      const g = ctx.createLinearGradient(960, 420, 960, 900); g.addColorStop(0, rgba(C.cyan, 0)); g.addColorStop(0.35, rgba(C.cyan, 0.65)); g.addColorStop(0.7, rgba(C.amber, 0.65)); g.addColorStop(1, rgba(C.amber, 0));
      ctx.strokeStyle = g; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(960, 300); ctx.lineTo(960, 900); ctx.stroke(); extra++;
      for (let i = 0; i < 6; i++) { const yy = 420 + i * 78 + Math.sin(lt * 3 + i) * 8; star4(ctx, 960, yy, 9, '#E7FBF6', 0.55 + 0.2 * Math.sin(lt * 4 + i)); extra++; }
    }
  });
  return { counts: { bg: setInfo.bg + amb.bg, fg: setInfo.fg + extra } };
}

// ------------------------------------------------------------------ split screen S115
function split(ctx, t, lt, p, cfg) {
  let extra = 0;
  let counts = { bg: 0, fg: 0 };
  // left half: refuse chamber cross-section (translated so chamber sits left)
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 960, 1080); ctx.clip(); ctx.translate(-430, 0);
  const left = sets.gardenCrossSection(ctx, t, { mode: 'refuse', warm: 1 });
  A.drawAsset(ctx, 'f.prop.refusePile', { x: 960, y: 800, scale: 0.7, t }); extra++;
  fallenHeap(ctx, 960, 870, t, 12, 230, { seed: 31 });
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 ? 1 : -1; const x = 960 + dir * (360 + (i % 2) * 70) + Math.sin(lt * 1.5 + i) * 20;
    ant(ctx, x, 826 + (i % 2) * 26, 1.35, -dir, { seed: 1600 + i, species: 'argentine', t: t + i * 0.4, dist: lt * 18, pose: { brace: 0.3, fight: 0.05, rear: 0.28 + 0.08 * Math.sin(lt * 4 + i), mandible: 0.8, crouch: 4 }, walk: 0.35, carry: i === 0 ? 'dead' : undefined, shadow: true }); extra++;
  }
  dustMotes(ctx, t, 960, 760, 5, 'split-dust', 0.35, '#FFD2A0');
  ctx.restore();
  // right half: clean sidewalk top-down
  ctx.save(); ctx.beginPath(); ctx.rect(960, 0, 960, 1080); ctx.clip(); ctx.translate(470, 0);
  const right = sets.topdownSidewalk(ctx, t, { time: 'day' });
  const crackY = sets.SIDEWALK.crackY;
  for (let i = 0; i < 14; i++) {
    const dir = i % 2 ? 1 : -1; const x = ((lt * 42 * dir + i * 183) % 2060 + 2060) % 2060 - 70;
    ant(ctx, x, crackY + ((i % 3) - 1) * 15, 0.74, dir, { seed: 1610 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 44, pose: { brace: 0.1, fight: 0.08, mandible: 0.35, rear: 0.05 }, walk: 0.85, shadow: true }); extra++;
  }
  sets.crumb(ctx, 1500, 820, 8, 55, '#C9BDA3'); sets.crumb(ctx, 1700, 330, 6, 56, '#D6C8AE'); extra += 2;
  ctx.restore();
  // center divider
  const dg = ctx.createLinearGradient(960, 0, 960, 1080); dg.addColorStop(0, 'rgba(6,20,24,0.0)'); dg.addColorStop(0.2, 'rgba(6,20,24,0.9)'); dg.addColorStop(0.8, 'rgba(6,20,24,0.9)'); dg.addColorStop(1, 'rgba(6,20,24,0.0)');
  ctx.fillStyle = dg; ctx.fillRect(948, 0, 24, 1080);
  ctx.strokeStyle = rgba(C.amber, 0.8); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(960, 90); ctx.lineTo(960, 990); ctx.stroke();
  for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? C.amber : C.cyan; ctx.beginPath(); ctx.arc(960, 120 + i * 76, 5, 0, TAU); ctx.fill(); extra++; }
  // small corner tags (graphic only)
  ctx.strokeStyle = rgba(C.amber, 0.65); ctx.lineWidth = 4; ctx.strokeRect(120, 900, 54, 54); extra++;
  ctx.strokeStyle = rgba(C.cyan, 0.65); ctx.lineWidth = 4; ctx.strokeRect(1740, 900, 54, 54); extra++;
  counts = { bg: left.bg + right.bg, fg: left.fg + right.fg + extra };
  return { counts };
}

// ------------------------------------------------------------------ end card S162
function endcard(ctx, t, lt, p, cfg) {
  const setInfo = sets.titleBackdrop(ctx, t, { variant: 'end', showLeaf: true });
  const amb = ambientDetails(ctx, t, { seed: 'endcard', dark: true, motes: 20 });
  let extra = amb.fg;
  withCamera(ctx, lerp(1.0, 1.03, easeInOutSine(p)), 0, 0, () => {
    // concentric brand rings behind centre
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = rgba(i % 2 ? C.amber : C.cyan, 0.2 + 0.08 * Math.sin(t + i)); ctx.lineWidth = i === 0 ? 3 : 2; ctx.setLineDash(i === 1 ? [16, 12] : []); ctx.beginPath(); ctx.arc(960, 470, 250 + i * 76, 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++; }
    // small worker trail crossing the lower third
    for (let i = 0; i < 8; i++) {
      const x = ((i * 235 + lt * 52) % 2000) - 40;
      ant(ctx, x, 900 + (i % 2) * 22, 1.05, 1, { seed: 1650 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 50 + i * 40, pose: { brace: 0.15, fight: 0, rear: 0.08 + (i % 3 === 0 ? 0.08 : 0), mandible: 0.4 }, walk: 0.85, shadow: true, alpha: 0.95 }); extra++;
    }
    // amber underline flourishes
    ctx.strokeStyle = rgba(C.amber, 0.75); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(760, 690); ctx.lineTo(1160, 690); ctx.stroke(); extra++;
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + lt * 0.3; star4(ctx, 960 + Math.cos(a) * 470, 470 + Math.sin(a) * 300, 12, i % 2 ? '#FFE2A8' : '#D7F5EB', 0.45 + 0.25 * Math.sin(t * 2 + i)); extra++; }
  });
  return { counts: { bg: setInfo.bg + amb.bg, fg: setInfo.fg + extra } };
}

module.exports = { chaparral, orchard, specimen, split, endcard };
