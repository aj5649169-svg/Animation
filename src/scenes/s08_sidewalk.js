'use strict';
// M01 S08 [1975,2250) 32.90-37.50 s: "But entirely by ants."
// Hard cut from the ant-scale battlefield to a top-down suburban sidewalk.
// The same crack now reads as a tiny front line between two streams of workers.
const { PAL, rgba, mix, shade } = require('../art/palette');
const { makeRng, clamp, lerp, smoothstep, easeInOut, easeOutCubic, TAU } = require('../engine/util');
const { makeGrainTile, applyGrain, drawText } = require('../engine/draw');
const { DetailTracker } = require('../engine/detail');
const { AntRig } = require('../rig/ant');
const { STRIDE } = require('../rig/ant');

const W = 1920, H = 1080;

function build(env) {
  const tracker = new DetailTracker('S08-sidewalk');
  const rng = makeRng('m01-s08-sidewalk-v2');
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 61), 'repeat');
  const t0 = 32.9, t1 = 37.5;

  // ---------- lawn base ----------
  const lawnG = g.createLinearGradient(0, 0, W, H);
  lawnG.addColorStop(0, '#2C4A38'); lawnG.addColorStop(0.45, '#3F5F45'); lawnG.addColorStop(1, '#243E32');
  g.fillStyle = lawnG; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) {
    const sx = rng.range(0, W), sy = rng.range(0, H), sr = rng.range(40, 130);
    const sg = g.createRadialGradient(sx, sy, 0, sx, sy, sr);
    sg.addColorStop(0, rgba(PAL.leafDeep, rng.range(0.15, 0.35))); sg.addColorStop(1, 'rgba(34,54,43,0)');
    g.fillStyle = sg; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    tracker.add('bg', 'soil_speckles', 1);
  }

  // ---------- slab polygon ----------
  const slab = [[560, 0], [1920, 0], [1920, 560], [1240, 1080], [0, 1080], [0, 560]];
  const slabPath = () => { g.beginPath(); g.moveTo(slab[0][0], slab[0][1]); for (let i = 1; i < slab.length; i++) g.lineTo(slab[i][0], slab[i][1]); g.closePath(); };
  // slab shadow on grass
  g.save(); g.translate(-10, 12); slabPath(); g.fillStyle = 'rgba(7,26,31,0.45)'; g.fill(); g.restore();
  // concrete fill
  const cg = g.createLinearGradient(0, 0, W, H);
  cg.addColorStop(0, '#E8C68E'); cg.addColorStop(0.35, '#DDB67E'); cg.addColorStop(0.7, '#C99A66'); cg.addColorStop(1, '#B08354');
  slabPath(); g.fillStyle = cg; g.fill();
  g.save(); slabPath(); g.clip();
  // warm sun patch from upper-left
  const sp = g.createRadialGradient(420, 240, 30, 420, 240, 1300);
  sp.addColorStop(0, 'rgba(255,224,160,0.42)'); sp.addColorStop(0.45, 'rgba(255,196,110,0.14)'); sp.addColorStop(1, 'rgba(255,196,110,0)');
  g.fillStyle = sp; g.fillRect(0, 0, W, H);
  // concrete stains (bg: slab_stains)
  for (let i = 0; i < 18; i++) {
    const sx = rng.range(40, 1880), sy = rng.range(20, 1060), rx = rng.range(40, 170), ry = rx * rng.range(0.35, 0.8);
    g.fillStyle = rng.chance(0.5) ? rgba(PAL.clayDeep, rng.range(0.05, 0.12)) : rgba(PAL.parchment, rng.range(0.06, 0.14));
    g.beginPath(); g.ellipse(sx, sy, rx, ry, rng.range(0, 3), 0, TAU); g.fill();
    tracker.add('bg', 'slab_stains');
  }
  // aggregate pits (fg: concrete_aggregate)
  for (let i = 0; i < 52; i++) {
    const ax = rng.range(20, 1900), ay = rng.range(20, 1060), s = rng.range(3, 9);
    g.fillStyle = rgba(PAL.clayDeep, rng.range(0.25, 0.46));
    g.beginPath(); g.ellipse(ax, ay, s, s * 0.66, rng.range(0, 3), 0, TAU); g.fill();
    g.fillStyle = rgba(PAL.parchment, rng.range(0.22, 0.45));
    g.beginPath(); g.ellipse(ax - s * 0.2, ay - s * 0.25, s * 0.7, s * 0.4, 0, 0, TAU); g.fill();
    tracker.add('fg', 'concrete_aggregate');
  }
  // hairline cracks radiating (fg: hairline_cracks)
  for (let i = 0; i < 16; i++) {
    let hx = rng.range(40, 1880), hy = rng.range(20, 1040);
    let a = rng.range(0, TAU);
    g.strokeStyle = rgba(PAL.clayDeep, rng.range(0.35, 0.62)); g.lineWidth = rng.range(1.4, 2.8); g.lineCap = 'round';
    g.beginPath(); g.moveTo(hx, hy);
    for (let k = 0; k < 5; k++) { a += rng.range(-0.5, 0.5); hx += Math.cos(a) * rng.range(14, 34); hy += Math.sin(a) * rng.range(14, 34); g.lineTo(hx, hy); }
    g.stroke();
    tracker.add('fg', 'hairline_cracks');
  }
  // expansion joints (two seam ticks near edges of slab) (bg: expansion_joint_ticks)
  for (let j = 0; j < 2; j++) {
    const yy = 170 + j * 760;
    for (let k = 0; k < 7; k++) {
      const xx = 700 + k * 190 - j * 60;
      g.strokeStyle = rgba(PAL.clayDeep, 0.32); g.lineWidth = 2;
      g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 130, yy + 4); g.stroke();
      tracker.add('bg', 'expansion_joint_ticks');
    }
  }
  g.restore();
  // slab edge highlight and shadow line
  slabPath(); g.strokeStyle = rgba(PAL.petrolDeep, 0.55); g.lineWidth = 10; g.stroke();
  slabPath(); g.strokeStyle = rgba(PAL.goldPale, 0.35); g.lineWidth = 3; g.stroke();

  // ---------- main crack across the sidewalk (diagonal) ----------
  const crackPts = [[360, 1140], [560, 980], [700, 850], [860, 742], [1010, 660], [1140, 540], [1290, 456], [1440, 340], [1590, 250], [1750, 120]];
  function crackEdge(off) {
    return crackPts.map((p, i) => {
      const w = 22 * (0.35 + 0.65 * Math.sin(Math.PI * clamp((i + 0.5) / crackPts.length))) + 6;
      return [p[0] + off * w * (0.7 + 0.5 * Math.sin(i * 3.1 + off)), p[1] + off * w * 0.45 * (0.6 + 0.4 * Math.cos(i * 2.3))];
    });
  }
  const e1 = crackEdge(-1.25), e2 = crackEdge(1.25);
  // dark seam
  g.fillStyle = '#0A2026';
  g.beginPath(); g.moveTo(e1[0][0], e1[0][1]);
  for (let i = 1; i < e1.length; i++) g.lineTo(e1[i][0], e1[i][1]);
  for (let i = e2.length - 1; i >= 0; i--) g.lineTo(e2[i][0], e2[i][1]);
  g.closePath(); g.fill();
  g.strokeStyle = rgba(PAL.petrolLight, 0.7); g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(crackPts[1][0], crackPts[1][1] + 6);
  for (let i = 2; i < crackPts.length - 1; i++) g.lineTo(crackPts[i][0], crackPts[i][1] + 5); g.stroke();
  // sunlit lip along crack
  g.strokeStyle = rgba(PAL.goldPale, 0.8); g.lineWidth = 5;
  g.beginPath(); g.moveTo(e1[0][0], e1[0][1]);
  for (let i = 1; i < e1.length; i++) g.lineTo(e1[i][0], e1[i][1]); g.stroke();
  g.strokeStyle = rgba(PAL.clayDeep, 0.85); g.lineWidth = 8;
  g.beginPath(); g.moveTo(e2[0][0], e2[0][1]);
  for (let i = 1; i < e2.length; i++) g.lineTo(e2[i][0], e2[i][1]); g.stroke();
  // shale chips along lips (fg: shale_chips)
  for (let i = 0; i < 28; i++) {
    const k = rng.int(0, crackPts.length - 1), base = rng.chance(0.5) ? e1[k] : e2[k];
    const sx = base[0] + rng.range(-36, 36), sy = base[1] + rng.range(-26, 26), sw = rng.range(8, 20), sh = rng.range(5, 11);
    g.save(); g.translate(sx, sy); g.rotate(rng.range(0, TAU));
    g.fillStyle = 'rgba(7,26,31,0.28)'; g.beginPath(); g.ellipse(2, 3, sw * 1.05, sh * 0.7, 0, 0, TAU); g.fill();
    const lg = g.createLinearGradient(0, -sh, 0, sh);
    lg.addColorStop(0, mix(PAL.parchment, PAL.gold, rng.range(0.1, 0.5))); lg.addColorStop(1, PAL.clayDeep);
    g.fillStyle = lg;
    g.beginPath(); g.moveTo(-sw, 0); g.lineTo(-sw * 0.35, -sh); g.lineTo(sw * 0.55, -sh * 0.7); g.lineTo(sw, sh * 0.15); g.lineTo(sw * 0.2, sh * 0.7); g.lineTo(-sw * 0.5, sh * 0.5); g.closePath(); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.7); g.lineWidth = 1.2; g.stroke();
    g.restore();
    tracker.add('fg', 'shale_chips');
  }

  // ---------- lawn wedges: top-down grass clumps (bg: grass_blades) ----------
  function topBlade(x, y, len, wid, ang, fill, edge, hi) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.beginPath(); g.moveTo(0, -wid / 2);
    g.quadraticCurveTo(len * 0.55, -wid * 0.9, len, 0);
    g.quadraticCurveTo(len * 0.55, wid * 0.9, 0, wid / 2); g.closePath();
    const gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, fill); gr.addColorStop(1, edge);
    g.fillStyle = gr; g.fill();
    g.strokeStyle = hi; g.lineWidth = Math.max(0.8, wid * 0.12); g.lineCap = 'round';
    g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.92, 0); g.stroke();
    g.restore();
  }
  function clump(cx, cy, n, scale, fgFlag = false) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, TAU), len = rng.range(34, 92) * scale, wid = rng.range(5, 11) * scale;
      const col = mix('#2C4A38', '#7E9560', rng.range(0.15, 0.85));
      topBlade(cx + rng.range(-12, 12), cy + rng.range(-12, 12), len, wid, a, shade(col, -0.15), shade(col, 0.2), rgba(PAL.goldPale, 0.32));
      tracker.add(fgFlag ? 'fg' : 'bg', fgFlag ? 'foreground_grass' : 'grass_blades');
    }
  }
  // top-left wedge clumps
  const clumpSpots = [
    [60, 60, 6, 1.0], [150, 70, 5, 1.1], [250, 50, 6, 0.95], [350, 70, 5, 1.0], [450, 60, 5, 1.05], [520, 130, 5, 0.9],
    [90, 170, 6, 1.05], [190, 170, 5, 1.0], [300, 160, 5, 0.95], [410, 180, 5, 0.9], [60, 280, 6, 1.0], [170, 280, 5, 1.05],
    [280, 290, 6, 0.95], [380, 300, 5, 0.9], [70, 390, 5, 1.0], [180, 400, 5, 0.95], [290, 420, 5, 0.9], [80, 490, 5, 0.95],
    [190, 500, 5, 0.85], [1700, 1010, 5, 1.0], [1800, 1000, 6, 1.05], [1880, 900, 5, 0.95], [1820, 880, 5, 1.0], [1740, 920, 5, 0.95],
    [1680, 1040, 5, 1.0], [1860, 1010, 5, 0.9], [1750, 1020, 5, 0.9], [1300, 1060, 5, 0.95], [1390, 1040, 5, 1.0], [1490, 1040, 5, 0.9],
    [1580, 1010, 5, 0.95], [1890, 780, 5, 0.9], [1850, 700, 5, 0.85], [1790, 640, 4, 0.85], [1900, 600, 4, 0.8], [1500, 980, 5, 0.8], [1600, 960, 4, 0.8],
  ];
  for (const c of clumpSpots) clump(c[0], c[1], c[2], c[3], false);
  // clover leaves (bg: clover_leaflets) in lawn wedges
  for (let i = 0; i < 16; i++) {
    const left = i < 9;
    const cx = left ? rng.range(40, 440) : rng.range(1380, 1880), cy = left ? rng.range(70, 500) : rng.range(660, 1040);
    const r = rng.range(12, 22);
    for (let k = 0; k < 3; k++) {
      const a = k * TAU / 3 + rng.range(-0.2, 0.2);
      g.fillStyle = mix('#3F5C43', '#658461', rng.range(0.3, 0.8));
      g.beginPath(); g.ellipse(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.62, r * 0.44, a, 0, TAU); g.fill();
      g.strokeStyle = rgba(PAL.leafLight, 0.4); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke();
    }
    tracker.add('bg', 'clover_leaflets');
  }

  // ---------- garden hose coil (top-left) ----------
  (function hose() {
    const cx = 300, cy = 330;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const loops = [[168, 134, 0], [122, 96, 0.6], [78, 60, 1.2]];
    // shadow
    g.strokeStyle = 'rgba(7,26,31,0.35)'; g.lineWidth = 46;
    for (const [rx, ry, rot] of loops) { g.beginPath(); g.ellipse(cx + 8, cy + 12, rx, ry, rot, 0, TAU); g.stroke(); }
    // body
    for (const [rx, ry, rot] of loops) {
      g.strokeStyle = '#C9943A'; g.lineWidth = 38;
      g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, TAU); g.stroke();
    }
    // hose ribs (bg: hose_ribs)
    for (const [rx, ry, rot] of loops) {
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * TAU;
        const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
        const nx = Math.cos(a), ny = Math.sin(a);
        g.strokeStyle = rgba(PAL.clayDeep, 0.3); g.lineWidth = 2;
        g.beginPath(); g.moveTo(px - ny * 17, py + nx * 17); g.lineTo(px + ny * 17, py - nx * 17); g.stroke();
        tracker.add('bg', 'hose_ribs');
      }
      // highlight
      g.strokeStyle = rgba(PAL.goldPale, 0.55); g.lineWidth = 6;
      g.beginPath(); g.ellipse(cx - 6, cy - 8, rx, ry, rot, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
    }
    // free end with brass nozzle toward slab
    g.strokeStyle = '#C9943A'; g.lineWidth = 38;
    g.beginPath(); g.moveTo(cx + 160, cy + 40); g.quadraticCurveTo(500, 400, 610, 470); g.stroke();
    g.strokeStyle = rgba(PAL.goldPale, 0.55); g.lineWidth = 7;
    g.beginPath(); g.moveTo(cx + 150, cy + 28); g.quadraticCurveTo(490, 386, 596, 452); g.stroke();
    // brass nozzle
    g.save(); g.translate(628, 486); g.rotate(0.62);
    const bg = g.createLinearGradient(0, -24, 0, 24); bg.addColorStop(0, '#FFE0A0'); bg.addColorStop(0.5, '#D0A048'); bg.addColorStop(1, '#79531F');
    g.fillStyle = bg; g.fillRect(-42, -22, 74, 44);
    g.strokeStyle = rgba(PAL.clayDeep, 0.7); g.lineWidth = 2.4;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 10, -21); g.lineTo(i * 10, 21); g.stroke(); }
    g.fillStyle = '#A4762F'; g.fillRect(30, -14, 26, 28);
    g.restore();
    // one hanging bead
    const dg = g.createRadialGradient(666, 502, 2, 670, 508, 14);
    dg.addColorStop(0, 'rgba(255,250,238,0.95)'); dg.addColorStop(0.6, 'rgba(255,214,140,0.5)'); dg.addColorStop(1, 'rgba(13,41,48,0.7)');
    g.fillStyle = dg; g.beginPath(); g.ellipse(670, 508, 12, 15, 0.3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(666, 502, 3.4, 0, TAU); g.fill();
    tracker.add('fg', 'dew_beads');
    g.restore();
  })();

  // ---------- terracotta pot (bottom-right) ----------
  (function pot() {
    const cx = 1560, cy = 866, r = 104;
    g.save();
    g.fillStyle = 'rgba(7,26,31,0.38)'; g.beginPath(); g.ellipse(cx + 12, cy + 16, r * 1.05, r * 0.98, 0, 0, TAU); g.fill();
    const pg = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    pg.addColorStop(0, '#E08A5C'); pg.addColorStop(0.45, PAL.clay); pg.addColorStop(1, '#7E3824');
    g.fillStyle = pg; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    g.strokeStyle = rgba(PAL.clayDeep, 0.75); g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    // rim engraving (bg: pot_rim_engraving)
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      g.strokeStyle = rgba(PAL.parchment, 0.28); g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * (r * 0.78), cy + Math.sin(a) * (r * 0.78));
      g.lineTo(cx + Math.cos(a) * (r * 0.93), cy + Math.sin(a) * (r * 0.93)); g.stroke();
      tracker.add('bg', 'pot_rim_engraving');
    }
    g.fillStyle = '#3A2A1D'; g.beginPath(); g.arc(cx, cy, r * 0.76, 0, TAU); g.fill();
    g.fillStyle = '#241910'; g.beginPath(); g.arc(cx + 4, cy + 5, r * 0.66, 0, TAU); g.fill();
    // plant leaves radiating from pot centre
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + rng.range(-0.2, 0.2), len = rng.range(52, 86), wid = rng.range(16, 28);
      g.save(); g.translate(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); g.rotate(a);
      const lg = g.createLinearGradient(0, 0, len, 0); lg.addColorStop(0, '#3D5643'); lg.addColorStop(1, '#7FA066');
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -wid, len, 0); g.quadraticCurveTo(len * 0.5, wid, 0, 0); g.fill();
      g.strokeStyle = rgba(PAL.leafDeep, 0.7); g.lineWidth = 2; g.stroke();
      g.beginPath(); g.moveTo(4, 0); g.lineTo(len * 0.9, 0); g.stroke();
      g.restore();
      tracker.add('fg', 'pot_leaves');
    }
    g.restore();
  })();

  // ---------- scattered pebbles, seed husks, fallen leaf (fg families) ----------
  for (let i = 0; i < 16; i++) {
    const px = rng.range(60, 1860), py = rng.range(60, 1020), rx = rng.range(9, 22), ry = rx * rng.range(0.55, 0.85);
    const pgr = g.createLinearGradient(px - rx, py - ry, px + rx, py + ry);
    pgr.addColorStop(0, mix(PAL.parchment, PAL.gold, rng.range(0.1, 0.5))); pgr.addColorStop(1, mix(PAL.clay, PAL.petrolDeep, 0.35));
    g.fillStyle = 'rgba(7,26,31,0.3)'; g.beginPath(); g.ellipse(px + 4, py + 5, rx * 1.08, ry * 0.9, 0, 0, TAU); g.fill();
    g.fillStyle = pgr; g.beginPath(); g.ellipse(px, py, rx, ry, rng.range(0, 3), 0, TAU); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.7); g.lineWidth = 1.6; g.stroke();
    g.strokeStyle = rgba(PAL.parchment, 0.4); g.lineWidth = 1.4; g.beginPath(); g.arc(px, py, rx * 0.8, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
    tracker.add('fg', 'pebbles');
  }
  for (let i = 0; i < 14; i++) {
    const hx = rng.range(60, 1860), hy = rng.range(60, 1040), len = rng.range(12, 22), rot = rng.range(0, TAU);
    g.save(); g.translate(hx, hy); g.rotate(rot);
    g.fillStyle = 'rgba(7,26,31,0.25)'; g.beginPath(); g.ellipse(2, 3, len, len * 0.4, 0, 0, TAU); g.fill();
    const hg = g.createLinearGradient(0, -len * 0.5, 0, len * 0.5); hg.addColorStop(0, PAL.goldPale); hg.addColorStop(1, PAL.clay);
    g.fillStyle = hg; g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(0, -len * 0.5, len, -len * 0.08); g.quadraticCurveTo(0, len * 0.5, -len, 0); g.fill();
    g.strokeStyle = rgba(PAL.inkSoft, 0.7); g.lineWidth = 1.2; g.stroke();
    g.restore();
    tracker.add('fg', 'seed_husks');
  }
  // fallen leaf (fg: leaf_veins on the fallen leaf)
  (function fallenLeaf() {
    const lx = 1290, ly = 760, ang = -0.5, len = 128, wid = 46;
    g.save(); g.translate(lx, ly); g.rotate(ang);
    g.fillStyle = 'rgba(7,26,31,0.3)'; g.beginPath(); g.moveTo(-len, 6); g.quadraticCurveTo(0, -wid + 10, len, 4); g.quadraticCurveTo(0, wid + 14, -len, 6); g.fill();
    const lg = g.createLinearGradient(-len, 0, len, 0); lg.addColorStop(0, '#8A6A3A'); lg.addColorStop(0.5, '#C99B4E'); lg.addColorStop(1, PAL.leaf);
    g.fillStyle = lg; g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(-len * 0.2, -wid, len, -4); g.quadraticCurveTo(len * 0.3, wid, -len, 0); g.fill();
    g.strokeStyle = rgba(PAL.inkSoft, 0.8); g.lineWidth = 2.4; g.stroke();
    g.strokeStyle = rgba(PAL.parchment, 0.7); g.lineWidth = 3; g.beginPath(); g.moveTo(-len * 0.9, 0); g.quadraticCurveTo(0, -6, len * 0.92, -4); g.stroke();
    for (let k = 0; k < 14; k++) {
      const u = -0.85 + (k / 13) * 1.7, bx = u * len, side = k % 2 ? 1 : -1;
      g.strokeStyle = rgba(PAL.parchment, rng.range(0.35, 0.65)); g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(bx, -2); g.quadraticCurveTo(bx + len * 0.12, side * wid * 0.36, bx + len * 0.3, side * wid * 0.62); g.stroke();
      tracker.add('fg', 'leaf_veins');
    }
    g.restore();
  })();

  // soft moving cloud shadow source is drawn dynamically; base shadow gradients static
  applyGrain(g, grain, W, H, 0.55, 'soft-light');
  const vg = g.createRadialGradient(W * 0.5, H * 0.5, H * 0.38, W * 0.5, H * 0.5, H * 1.06);
  vg.addColorStop(0, 'rgba(7,26,31,0)'); vg.addColorStop(1, 'rgba(7,26,31,0.36)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.restore();

  // ---------- dynamic: tiny workers streaming along the crack ----------
  // Positions follow the crack polyline; two groups from opposite ends meet at the centre.
  function crackAt(u) {
    const f = clamp(u) * (crackPts.length - 1);
    const i = Math.min(crackPts.length - 2, Math.floor(f)), tt = f - i;
    const a = crackPts[i], b = crackPts[i + 1];
    return [lerp(a[0], b[0], tt), lerp(a[1], b[1], tt)];
  }
  const streamA = [], streamB = [];
  const rigA = [], rigB = [];
  for (let i = 0; i < 7; i++) {
    streamA.push({ u0: 0.06 + i * 0.085, speed: 0.022 + (i % 3) * 0.004, lat: (i % 3 - 1) * 16, s: 0.46 + (i % 3) * 0.06 });
    rigA.push(new AntRig(801 + i));
  }
  for (let i = 0; i < 7; i++) {
    streamB.push({ u0: 0.94 - i * 0.085, speed: -(0.021 + (i % 3) * 0.004), lat: (i % 3 - 1) * 16, s: 0.46 + (i % 3) * 0.06 });
    rigB.push(new AntRig(821 + i));
  }
  const duelRigs = [new AntRig(841), new AntRig(842)];

  function workerAlong(ctx, rig, u, lat, s, dir, t, dist, pose) {
    const [cx, cy] = crackAt(u);
    // normal to the crack
    const [cx2, cy2] = crackAt(u + 0.01);
    const nx = -(cy2 - cy), ny = cx2 - cx; const nl = Math.hypot(nx, ny) || 1;
    const x = cx + nx / nl * lat, y = cy + ny / nl * lat + 8;
    rig.draw(ctx, { x, groundY: y, scale: s, dir, t, dist, quality: 2, bodyHeight: 33 * s, shadow: true, pose: pose || { crouch: 1.5, mandible: 0.25 } });
  }

  function draw(ctx, t) {
    ctx.save();
    // gentle push-in on the crack
    const u = easeInOut(clamp((t - t0) / (t1 - t0)));
    const z = 1 + 0.04 * u;
    ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
    ctx.drawImage(layer, 0, 0, W, H);

    // drifting cloud shadow across the slab
    const shX = lerp(280, 1650, (t - t0) / (t1 - t0));
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const shg = ctx.createRadialGradient(shX, 500 + 80 * Math.sin(t * 0.3), 30, shX, 500, 560);
    shg.addColorStop(0, 'rgba(70,90,100,0.30)'); shg.addColorStop(0.7, 'rgba(90,100,100,0.16)'); shg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shg; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const dt = t - t0;
    // stream A (from bottom-left toward the centre)
    streamA.forEach((w, i) => {
      const uu = Math.min(0.5, w.u0 + w.speed * dt);
      const [cx, cy] = crackAt(uu);
      if (cx < -40 || cx > 1960) return;
      workerAlong(ctx, rigA[i], uu, w.lat, w.s, 1, t, (Math.abs(w.speed) * dt * 900 + 20) / w.s);
    });
    // stream B (from top-right toward the centre)
    streamB.forEach((w, i) => {
      const uu = Math.max(0.5, w.u0 + w.speed * dt);
      const [cx, cy] = crackAt(uu);
      if (cx < -40 || cx > 1960) return;
      workerAlong(ctx, rigB[i], uu, w.lat, w.s, -1, t, (Math.abs(w.speed) * dt * 900 + 20) / w.s);
    });
    // duel at the centre: two slightly larger workers locked at the seam
    const [mx, my] = crackAt(0.5);
    const push = Math.sin(TAU * 2.4 * t) * 2.5;
    const pose = { crouch: 3.5, brace: 1, lean: 0.4, mandible: 0.7 + 0.2 * Math.sin(TAU * 3 * t), headTilt: 0.05, antNear: { base: 0.6, fun: 0.05 + 0.1 * Math.sin(TAU * 4 * t), curl: -0.2 }, antFar: { base: 0.48, fun: 0.12, curl: -0.24 } };
    duelRigs[0].draw(ctx, { x: mx - 34 + push, groundY: my - 8, scale: 0.78, dir: 1, t, dist: (80 + dt * 22) / 0.78, quality: 1, bodyHeight: 33 * 0.78, pose, shadow: true });
    duelRigs[1].draw(ctx, { x: mx + 34 + push, groundY: my - 2, scale: 0.78, dir: -1, t, dist: 90 + dt * 22, quality: 1, bodyHeight: 33 * 0.78, pose, shadow: true });

    // responsive grass tips at the slab edge (dynamic blades)
    const sway = Math.sin(TAU * 0.3 * t) * 0.06;
    for (let i = 0; i < 4; i++) {
      const bx = [520, 600, 1210, 1310][i], by = [20, 110, 1050, 1040][i];
      ctx.save(); ctx.translate(bx, by); ctx.rotate(sway * (i % 2 ? -1 : 1) + (i < 2 ? 0.4 : -0.6));
      const col = '#3F5F45';
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(20, -50, 86, -70); ctx.quadraticCurveTo(26, -36, 6, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(PAL.goldPale, 0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(26, -42, 80, -66); ctx.stroke();
      ctx.restore();
    }

    // scale cue label near the duel, timed to the word "ants"
    const la = smoothstep(33.3, 33.85, t) * (1 - smoothstep(36.7, 37.15, t));
    if (la > 0.01) {
      ctx.save(); ctx.globalAlpha = la;
      const lx = 940, ly = 924;
      // leader bracket from label to the duel
      ctx.strokeStyle = rgba(PAL.overlayCyan, 0.95); ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lx + 24, ly - 72); ctx.lineTo(lx + 24, ly - 112); ctx.lineTo(mx + 36, my + 44); ctx.stroke();
      ctx.beginPath(); ctx.arc(mx + 36, my + 44, 6, 0, TAU); ctx.fillStyle = PAL.overlayCyan; ctx.fill();
      // dark parchment label plate (sized for 360-px-wide phone review)
      ctx.fillStyle = 'rgba(13,41,48,0.88)'; ctx.strokeStyle = 'rgba(255,188,83,0.65)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(lx, ly - 112, 760, 120, 12); ctx.fill(); ctx.stroke();
      drawText(ctx, 'worker ants · ≈ 2.5–3 mm', lx + 28, ly - 62, { font: '700 48px "Inter"', fill: PAL.parchment });
      drawText(ctx, 'illustrative scale on this sidewalk', lx + 28, ly - 22, { font: 'italic 500 30px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.85) });
      ctx.restore();
    }
    // breathing warm light
    ctx.fillStyle = `rgba(255,200,110,${0.02 + 0.015 * Math.sin(TAU * 0.14 * t)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  return { id: 'S08', draw, summary: () => tracker.summary(), layer };
}

module.exports = { build };
