'use strict';
// M03 original art layers: garden ground (normal ants), storm-river soil cross-section (flood),
// South America / Paraná basin map, top-down water for the living raft, and title backdrops.
const { PAL, rgba, mix } = require('./palette');
const { makeRng, clamp, lerp, smoothstep, easeInOut, TAU } = require('../engine/util');
const { makeGrainTile, roundRect } = require('../engine/draw');
const { clampFont } = require('../engine/type');

const W = 1920, H = 1080;

// ------------------------------------------------------------------------------------
// Garden soil surface (calm, sunlit) — S23, S24, S25, S32
// ------------------------------------------------------------------------------------
function buildGarden(env, cfg) {
  const tracker = env.tracker, rng = makeRng(cfg.seed || 'm03-garden-v1');
  const layer = env.createCanvas(3840, 2160); const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  // sky
  const sky = g.createLinearGradient(0, 0, 0, 520);
  sky.addColorStop(0, '#F6DCA8'); sky.addColorStop(0.55, '#EFD3A0'); sky.addColorStop(1, '#DCC08C');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, cfg.grainSeed || 63), 'repeat');
  g.save(); g.globalAlpha = 0.45; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
  tracker.add('bg', 'paper_grain');
  // high sky bands (6) and soft clouds (8)
  for (let i = 0; i < 6; i++) {
    const y = 30 + i * 54; g.fillStyle = rgba(i % 2 ? '#F2D6A2' : '#E8C891', 0.35); g.fillRect(0, y, W, 40); tracker.add('bg', 'sky_bands');
  }
  for (let i = 0; i < 8; i++) {
    const cx = rng.range(120, W - 120), cy = rng.range(60, 250), rx = rng.range(120, 240), ry = rng.range(22, 44);
    g.fillStyle = rgba('#FFF2D2', 0.4); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = rgba('#E7CE9E', 0.28); g.beginPath(); g.ellipse(cx + rx * 0.2, cy + ry * 0.3, rx * 0.6, ry * 0.55, 0, 0, TAU); g.fill();
    tracker.add('bg', 'soft_clouds');
  }
  // distant hills (3 bands) + horizon haze
  for (let b = 0; b < 3; b++) {
    const yBase = 420 + b * 34;
    g.fillStyle = ['#C9B27F', '#B9A274', '#A89165'][b];
    g.beginPath(); g.moveTo(0, yBase + 60);
    for (let x = 0; x <= W; x += 60) g.lineTo(x, yBase - 26 - b * 8 + Math.sin(x * 0.004 + b * 1.7) * 26 + Math.sin(x * 0.011 + b) * 10);
    g.lineTo(W, yBase + 80); g.lineTo(0, yBase + 80); g.closePath(); g.fill();
    tracker.add('bg', 'distant_hills');
  }
  // background grass tufts + flowers along the horizon
  for (let i = 0; i < 40; i++) {
    const x = 24 + i * 48 + rng.range(-12, 12), y = 520 + rng.range(-6, 10);
    g.strokeStyle = rgba(PAL.leafDark, 0.75); g.lineWidth = 2.4; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (k - 1) * 8, y - 18, x + (k - 1) * 16 + rng.range(-4, 4), y - 32 - rng.range(0, 12)); g.stroke(); }
    tracker.add('bg', 'distant_tufts');
  }
  for (let i = 0; i < 20; i++) {
    const x = 70 + i * 94 + rng.range(-24, 24), y = 508 + rng.range(-14, 12);
    g.strokeStyle = rgba(PAL.leafDark, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 34); g.lineTo(x + rng.range(-6, 6), y); g.stroke();
    g.fillStyle = ['#E8B45C', '#E9D7A2', '#D98A55'][i % 3]; g.beginPath(); g.arc(x, y - 4, 7 + rng.range(0, 3), 0, TAU); g.fill();
    g.fillStyle = 'rgba(60,40,20,0.45)'; g.beginPath(); g.arc(x, y - 4, 3, 0, TAU); g.fill();
    tracker.add('bg', 'flowers');
  }
  // distant tree line behind the fence: dark and mid-green canopy clusters with lit tops
  for (let i = 0; i < 14; i++) {
    const cx = 40 + i * 142 + rng.range(-24, 24), baseY = 318 + rng.range(-14, 14), rr = rng.range(62, 96);
    g.fillStyle = rgba(mix(PAL.leafDark, '#2E4430', 0.35), 0.82);
    for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(cx - rr * 0.6 + k * rr * 0.3, baseY + Math.sin(k * 1.7 + i) * 14, rr * (0.56 + 0.1 * (k % 2)), 0, TAU); g.fill(); }
    g.fillStyle = rgba(mix(PAL.leaf, PAL.leafDark, 0.25), 0.7);
    for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(cx - rr * 0.45 + k * rr * 0.3, baseY - rr * 0.34 + (k % 2) * 8, rr * 0.3, rr * 0.18, -0.4, 0, TAU); g.fill(); }
    g.fillStyle = rgba(PAL.leafLight, 0.3);
    g.beginPath(); g.ellipse(cx - rr * 0.2, baseY - rr * 0.5, rr * 0.22, rr * 0.09, -0.5, 0, TAU); g.fill();
    tracker.add('bg', 'treeline_canopies');
  }
  // garden fence and border planting (real background for the side views; FIXES item 11)
  for (let i = 0; i < 18; i++) {
    const fx = 36 + i * 108;
    g.fillStyle = mix('#7A5A3A', '#5A3E26', i % 2 ? 0.4 : 0.1);
    g.fillRect(fx, 356 + (i % 3) * 6, 54, 164);
    g.fillStyle = 'rgba(28,18,10,0.35)'; g.fillRect(fx + 44, 356 + (i % 3) * 6, 10, 164);
    g.fillStyle = 'rgba(255,236,196,0.18)'; g.fillRect(fx + 3, 360 + (i % 3) * 6, 6, 156);
    tracker.add('bg', 'garden_fence_posts');
  }
  for (const ry of [388, 438]) {
    g.fillStyle = '#6E4E30'; g.fillRect(20, ry, W - 40, 18);
    g.fillStyle = 'rgba(255,232,186,0.2)'; g.fillRect(20, ry, W - 40, 4);
    tracker.add('bg', 'garden_fence_rails');
  }
  for (let i = 0; i < 16; i++) {
    const x = 70 + i * 118 + rng.range(-16, 16), h = rng.range(110, 220);
    g.strokeStyle = rgba(PAL.leafDark, 0.75); g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, 520); g.quadraticCurveTo(x + rng.range(-24, 24), 520 - h * 0.55, x + rng.range(-30, 30), 520 - h); g.stroke();
    for (let k = 0; k < 5; k++) {
      const t = 0.25 + k * 0.16, lx = x + Math.sin(t * 3 + i) * 18, ly = 520 - h * t;
      g.fillStyle = rgba(mix(PAL.leaf, PAL.leafDark, k % 2 ? 0.45 : 0.1), 0.82);
      g.beginPath(); g.ellipse(lx + (k % 2 ? 16 : -16), ly, 15, 7, k % 2 ? 0.5 : -0.5, 0, TAU); g.fill();
      tracker.add('bg', 'climbing_leaves');
    }
    if (i % 2 === 0) {
      g.fillStyle = i % 4 === 0 ? '#E8B45C' : '#E9D7A2';
      g.beginPath(); g.arc(x, 520 - h - 4, 10, 0, TAU); g.fill();
      tracker.add('bg', 'climbing_flowers');
    }
  }
  // hanging branch with leaf clusters in the top corners
  for (const side of [0, 1]) {
    const bx0 = side ? W - 40 : 40;
    g.strokeStyle = '#5A3E26'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx0, 30); g.quadraticCurveTo(bx0 + (side ? -260 : 260), 70, bx0 + (side ? -420 : 420), 150); g.stroke();
    tracker.add('bg', 'overhanging_branches');
    for (let k = 0; k < 9; k++) {
      const lx = bx0 + (side ? -1 : 1) * (50 + k * 42), ly = 52 + k * 11 + (k % 2) * 14;
      g.fillStyle = rgba(mix(PAL.leaf, PAL.leafDark, k % 3 === 0 ? 0.5 : 0.15), 0.9);
      g.beginPath(); g.ellipse(lx, ly, 30, 13, side ? 0.5 : -0.5, 0, TAU); g.fill();
      g.strokeStyle = rgba(PAL.leafLight, 0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(lx - 22, ly + 10); g.lineTo(lx + 22, ly - 10); g.stroke();
      tracker.add('bg', 'overhanging_leaves');
    }
  }
  // ground: soil from the surface line down
  const gy = cfg.groundY || 780;
  const soil = g.createLinearGradient(0, gy - 20, 0, H);
  soil.addColorStop(0, '#6B4A2E'); soil.addColorStop(0.35, '#573A24'); soil.addColorStop(1, '#39251A');
  g.fillStyle = soil;
  g.beginPath(); g.moveTo(0, gy + 8);
  for (let x = 0; x <= W; x += 40) g.lineTo(x, gy + Math.sin(x * 0.006 + (cfg.seed ? cfg.seed.length : 0)) * 5);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
  tracker.add('bg', 'soil_ground');
  // soil strata bands (7 wavy)
  for (let i = 0; i < 9; i++) {
    const y = gy + 36 + i * 34;
    g.strokeStyle = rgba(i % 2 ? '#2E1E14' : '#7A5636', 0.35); g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= W; x += 80) g.lineTo(x, y + Math.sin(x * 0.005 + i * 1.3) * 9);
    g.stroke(); tracker.add('bg', 'soil_strata');
  }
  // soil clumps / pebbles (bg) and speckles (fg)
  for (let i = 0; i < 34; i++) {
    const x = rng.range(40, W - 40), y = rng.range(gy + 30, 1020), r = rng.range(4, 13);
    g.fillStyle = rng.chance(0.5) ? 'rgba(43,28,18,0.75)' : 'rgba(124,92,60,0.7)';
    g.beginPath(); g.ellipse(x, y, r, r * 0.62, rng.range(-0.4, 0.4), 0, TAU); g.fill();
    g.strokeStyle = 'rgba(20,12,8,0.5)'; g.lineWidth = 1.2; g.stroke();
    if (i % 2 === 0) tracker.add('bg', 'soil_clumps'); else tracker.add('bg', 'soil_pebbles');
  }
  for (let i = 0; i < 36; i++) {
    const x = rng.range(30, W - 30), y = rng.range(gy + 16, 1010);
    g.fillStyle = rgba('#E3C68A', rng.range(0.18, 0.4)); g.beginPath(); g.arc(x, y, rng.range(1.4, 3), 0, TAU); g.fill();
    tracker.add('fg', 'soil_flecks');
  }
  // foreground grass blades along the soil edge (fg) — 44 blades, created in clumps
  for (let i = 0; i < 44; i++) {
    const x = 26 + i * 43 + rng.range(-14, 14), y = gy + 10 + rng.range(-3, 4);
    const len = rng.range(30, 86), bend = rng.range(-1, 1) * 0.5 + 0.15;
    g.strokeStyle = rng.chance(0.5) ? PAL.leaf : PAL.leafDark; g.lineWidth = rng.range(3, 5.6); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + bend * len * 0.4, y - len * 0.6, x + bend * len, y - len); g.stroke();
    g.strokeStyle = rgba(PAL.leafLight, 0.55); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x, y - 2); g.quadraticCurveTo(x + bend * len * 0.36, y - len * 0.55, x + bend * len * 0.92, y - len * 0.94); g.stroke();
    tracker.add('fg', 'foreground_blades');
  }
  // pebbles on the surface with highlight + contact shadow (fg) — 22
  for (let i = 0; i < 22; i++) {
    const x = rng.range(60, W - 60), y = gy + rng.range(8, 26), rx = rng.range(10, 26), ry = rx * rng.range(0.45, 0.62);
    g.fillStyle = 'rgba(14,10,6,0.32)'; g.beginPath(); g.ellipse(x + 4, y + ry * 0.5, rx * 1.05, ry * 0.7, 0, 0, TAU); g.fill();
    g.fillStyle = rng.chance(0.5) ? '#9C8468' : '#7C6852'; g.beginPath(); g.ellipse(x, y, rx, ry, rng.range(-0.15, 0.15), 0, TAU); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 1.6; g.stroke();
    g.fillStyle = 'rgba(255,232,190,0.35)'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.36, ry * 0.3, -0.4, 0, TAU); g.fill();
    tracker.add('fg', 'surface_pebbles');
  }
  // contact shadow strip at the soil edge
  const sh = g.createLinearGradient(0, gy - 6, 0, gy + 44);
  sh.addColorStop(0, 'rgba(12,8,5,0.42)'); sh.addColorStop(1, 'rgba(12,8,5,0)');
  g.fillStyle = sh; g.fillRect(0, gy - 6, W, 52);
  g.restore();
  return { layer, groundY: gy, cfg };
}

// ------------------------------------------------------------------------------------
// Storm riverbank: soil cross-section with nest chambers + river on the right — S28, S29, S30, S33
// ------------------------------------------------------------------------------------
function buildFlood(env, cfg) {
  const tracker = env.tracker, rng = makeRng(cfg.seed || 'm03-bank-v1');
  const layer = env.createCanvas(3840, 2160); const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  // storm sky (drawn full, then covered by soil below the bank line)
  const sky = g.createLinearGradient(0, 0, 0, 460);
  sky.addColorStop(0, '#14262E'); sky.addColorStop(0.6, '#27414A'); sky.addColorStop(1, '#4E6468');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, cfg.grainSeed || 71), 'repeat');
  g.save(); g.globalAlpha = 0.4; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
  tracker.add('bg', 'storm_grain');
  // cloud bands (8) drifting baked
  for (let i = 0; i < 8; i++) {
    const cx = rng.range(90, W - 90), cy = rng.range(40, 250), rx = rng.range(150, 330), ry = rng.range(36, 70);
    g.fillStyle = rgba(i % 2 ? '#0E1D24' : '#2A454E', 0.75);
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = rgba('#6E8B90', 0.16); g.beginPath(); g.ellipse(cx - rx * 0.2, cy - ry * 0.35, rx * 0.62, ry * 0.4, 0, 0, TAU); g.fill();
    tracker.add('bg', 'cloud_bands');
  }
  // distant trees on the far bank (10)
  for (let i = 0; i < 10; i++) {
    const x = 1160 + i * 78 + rng.range(-14, 14), y = 356;
    g.fillStyle = '#152A2C'; g.beginPath(); g.ellipse(x, y - 34, 26 + rng.range(0, 12), 40 + rng.range(0, 16), 0, 0, TAU); g.fill();
    g.fillStyle = '#0D1E20'; g.fillRect(x - 4, y - 24, 8, 34);
    tracker.add('bg', 'far_bank_trees');
  }
  // river body (right of the bank edge)
  const bankX = cfg.bankX || 1180, bankTop = cfg.bankTop || 400, riverY = cfg.riverY || 420;
  const river = g.createLinearGradient(0, riverY, 0, H);
  river.addColorStop(0, '#3A666C'); river.addColorStop(0.5, '#234B54'); river.addColorStop(1, '#102C34');
  g.fillStyle = river; g.fillRect(bankX - 10, riverY, W - bankX + 10, H - riverY);
  tracker.add('bg', 'river_body');
  // far water surface glints (12)
  for (let i = 0; i < 12; i++) {
    const y = riverY + 14 + i * 26; g.strokeStyle = rgba('#BFE0DC', 0.16 + (i % 3) * 0.05); g.lineWidth = 2;
    g.beginPath(); g.moveTo(bankX + 30 + (i % 4) * 24, y); g.lineTo(W - 30, y + 4); g.stroke();
    tracker.add('bg', 'water_glints');
  }
  // soil cross-section wall on the left of the bank edge
  const soil = g.createLinearGradient(0, bankTop, 0, H);
  soil.addColorStop(0, '#5E4029'); soil.addColorStop(0.4, '#4A3120'); soil.addColorStop(1, '#2C1D14');
  g.fillStyle = soil;
  g.beginPath(); g.moveTo(0, bankTop); g.lineTo(bankX, bankTop); g.quadraticCurveTo(bankX + 26, bankTop + 26, bankX - 6, bankTop + 84); g.lineTo(bankX - 26, H); g.lineTo(0, H); g.closePath(); g.fill();
  tracker.add('bg', 'soil_wall');
  // grass turf cap along the top of the bank (16 tufts)
  for (let i = 0; i < 16; i++) {
    const x = 30 + i * 74 + rng.range(-12, 12);
    g.strokeStyle = i % 2 ? PAL.leafDark : PAL.leaf; g.lineWidth = 2.6; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, bankTop + 4); g.quadraticCurveTo(x + (k - 1) * 7, bankTop - 12, x + (k - 1) * 14, bankTop - 26 - rng.range(0, 10)); g.stroke(); }
    tracker.add('bg', 'turf_tufts');
  }
  // strata bands (8)
  for (let i = 0; i < 8; i++) {
    const y = bankTop + 60 + i * 76;
    g.strokeStyle = rgba(i % 2 ? '#20140D' : '#7C5A3A', 0.42); g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= bankX - 30; x += 70) g.lineTo(x, y + Math.sin(x * 0.006 + i * 1.4) * 12);
    g.stroke(); tracker.add('bg', 'strata_bands');
  }
  // pebbles (34) and roots (16) inside the soil
  for (let i = 0; i < 34; i++) {
    const x = rng.range(20, bankX - 60), y = rng.range(bankTop + 70, 1040), r = rng.range(5, 15);
    g.fillStyle = i % 2 ? 'rgba(36,24,16,0.8)' : 'rgba(110,84,58,0.7)';
    g.beginPath(); g.ellipse(x, y, r, r * 0.64, rng.range(-0.4, 0.4), 0, TAU); g.fill();
    g.strokeStyle = 'rgba(15,9,6,0.55)'; g.lineWidth = 1.4; g.stroke();
    tracker.add('bg', 'embedded_pebbles');
  }
  for (let i = 0; i < 16; i++) {
    const x = bankTop + 0 + 20 + i * 70, y0 = bankTop + 8;
    g.strokeStyle = rgba('#8A6A44', 0.55); g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y0);
    g.bezierCurveTo(x + rng.range(-26, 26), y0 + 60, x + rng.range(-40, 40), y0 + 130, x + rng.range(-30, 30), y0 + 190 + rng.range(0, 70)); g.stroke();
    tracker.add('bg', 'roots');
  }
  // nest chambers (12) and tunnels (10): chamber list is returned for the ant overlay
  const chambers = [];
  const chPos = [[250, 540], [470, 600], [700, 560], [900, 640], [330, 720], [560, 790], [790, 750], [980, 820], [200, 880], [450, 950], [700, 900], [930, 960]];
  for (const [x, y] of chPos) { chambers.push({ x, y, rx: rng.range(64, 92), ry: rng.range(34, 46) }); }
  for (const c of chambers) {
    g.fillStyle = 'rgba(14,9,6,0.85)'; g.beginPath(); g.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba('#8A6A44', 0.6); g.lineWidth = 3; g.stroke();
    g.fillStyle = 'rgba(58,38,24,0.55)'; g.beginPath(); g.ellipse(c.x, c.y + c.ry * 0.35, c.rx * 0.7, c.ry * 0.3, 0, 0, TAU); g.fill();
    tracker.add('bg', 'nest_chambers');
  }
  for (let i = 0; i < 10; i++) {
    const a = chambers[i], b = chambers[(i + 3) % chambers.length];
    g.strokeStyle = 'rgba(16,10,6,0.8)'; g.lineWidth = 16; g.lineCap = 'round';
    const mx = (a.x + b.x) / 2 + rng.range(-30, 30), my = (a.y + b.y) / 2 + rng.range(-24, 24);
    g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(mx, my, b.x, b.y); g.stroke();
    g.strokeStyle = 'rgba(96,70,46,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x, a.y - 9); g.quadraticCurveTo(mx, my - 9, b.x, b.y - 9); g.stroke();
    tracker.add('bg', 'nest_tunnels');
  }
  // stored seeds / brood piles in chambers (26)
  for (let i = 0; i < 26; i++) {
    const c = chambers[i % chambers.length];
    const px = c.x + rng.range(-c.rx * 0.55, c.rx * 0.55), py = c.y + rng.range(-c.ry * 0.4, c.ry * 0.4);
    g.fillStyle = i % 3 === 0 ? '#E6D3A4' : '#C9A76B'; g.beginPath(); g.ellipse(px, py, 7, 4.4, rng.range(0, 3), 0, TAU); g.fill();
    g.strokeStyle = 'rgba(30,18,10,0.6)'; g.lineWidth = 1; g.stroke();
    tracker.add('bg', 'stored_brood');
  }
  // bank edge foam line + waterline marker baked
  g.strokeStyle = rgba('#CFE8E2', 0.5); g.lineWidth = 4; g.beginPath(); g.moveTo(bankX - 12, riverY); g.lineTo(W, riverY); g.stroke();
  g.restore();
  return { layer, bankX, bankTop, riverY, chambers, cfg };
}

// ------------------------------------------------------------------------------------
// South America / Paraná basin map (illustrative) — S27
// ------------------------------------------------------------------------------------
function buildSouthAmerica(env) {
  const tracker = env.tracker, rng = makeRng('m03-sa-v1');
  const layer = env.createCanvas(3840, 2160); const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  // parchment + ocean
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#EAD3A0'); bg.addColorStop(1, '#D6BC86');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 83), 'repeat');
  g.save(); g.globalAlpha = 0.5; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
  tracker.add('bg', 'paper_grain');
  // ocean window
  const X0 = 110, Y0 = 110, X1 = 1810, Y1 = 930;
  const sea = g.createLinearGradient(X0, Y0, X1, Y1);
  sea.addColorStop(0, '#BFD3C6'); sea.addColorStop(0.55, '#A9C4BC'); sea.addColorStop(1, '#93B4B3');
  g.fillStyle = sea; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  tracker.add('bg', 'ocean');
  // ocean wave hatch lines (30)
  for (let i = 0; i < 30; i++) {
    const wx = X0 + 40 + (i % 6) * 280 + rng.range(-30, 30), wy = Y0 + 40 + Math.floor(i / 6) * 150 + rng.range(-20, 20);
    g.strokeStyle = rgba('#3E6C72', 0.28); g.lineWidth = 2;
    g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 20, wy - 7, wx + 40, wy); g.quadraticCurveTo(wx + 60, wy + 7, wx + 80, wy); g.stroke();
    tracker.add('bg', 'wave_marks');
  }
  // South America silhouette (illustrative)
  const SA = [[1120, 178], [1196, 150], [1290, 142], [1392, 146], [1488, 156], [1560, 188], [1614, 250], [1650, 332], [1672, 432], [1650, 532], [1600, 612], [1544, 678], [1496, 758], [1452, 838], [1408, 910], [1372, 898], [1352, 830], [1324, 762], [1288, 692], [1244, 618], [1192, 536], [1140, 452], [1096, 372], [1078, 300], [1092, 232]];
  g.beginPath(); SA.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  g.fillStyle = '#D9B67C'; g.fill();
  g.save(); g.clip();
  const landG = g.createLinearGradient(1100, 150, 1600, 900);
  landG.addColorStop(0, 'rgba(255,236,192,0.5)'); landG.addColorStop(1, 'rgba(150,108,62,0.45)');
  g.fillStyle = landG; g.fillRect(1000, 100, 700, 900);
  // interior contour lines (18)
  for (let i = 0; i < 18; i++) {
    const y = 200 + i * 38;
    g.strokeStyle = rgba('#7A5630', 0.22); g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(1060, y); g.bezierCurveTo(1220, y - 24, 1420, y + 26, 1680, y - 6); g.stroke();
    tracker.add('bg', 'land_contours');
  }
  // Andes marks (12 triangles) along the west edge (bg)
  for (let i = 0; i < 12; i++) {
    const t = i / 11; const ax = lerp(1128, 1322, t) - 26, ay = lerp(210, 800, t) + 6;
    g.fillStyle = rgba('#8A6A44', 0.85); g.beginPath(); g.moveTo(ax, ay - 22); g.lineTo(ax + 16, ay + 6); g.lineTo(ax - 16, ay + 6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(245,232,200,0.6)'; g.beginPath(); g.moveTo(ax, ay - 22); g.lineTo(ax + 6, ay - 8); g.lineTo(ax - 6, ay - 8); g.closePath(); g.fill();
    tracker.add('bg', 'andes_marks');
  }
  g.restore();
  g.strokeStyle = rgba(PAL.ink, 0.85); g.lineWidth = 4; g.lineJoin = 'round';
  g.beginPath(); SA.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
  tracker.add('bg', 'continent_outline');
  // coast stipple (32 dots hugging the outline)
  for (let i = 0; i < 32; i++) {
    const p = SA[i % SA.length], q = SA[(i + 1) % SA.length];
    const u = ((i * 0.37) % 1), sx2 = lerp(p[0], q[0], u) + 12, sy2 = lerp(p[1], q[1], u) + 12;
    g.fillStyle = rgba('#3E6C72', 0.5); g.beginPath(); g.arc(sx2, sy2, 2.2, 0, TAU); g.fill();
    tracker.add('bg', 'coast_stipple');
  }
  // forest glyphs inside the basin (24)
  for (let i = 0; i < 24; i++) {
    const fx = rng.range(1320, 1520), fy = rng.range(560, 760);
    g.fillStyle = rgba(PAL.leafDark, 0.8); g.beginPath(); g.moveTo(fx, fy - 12); g.lineTo(fx + 8, fy + 4); g.lineTo(fx - 8, fy + 4); g.closePath(); g.fill();
    tracker.add('bg', 'forest_glyphs');
  }
  // Paraná basin polygon (illustrative) with hatch
  const BASIN = [[1318, 606], [1382, 566], [1452, 568], [1504, 612], [1520, 672], [1492, 724], [1430, 752], [1364, 742], [1318, 704], [1298, 654]];
  g.beginPath(); BASIN.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  g.fillStyle = rgba(PAL.overlayAmber, 0.20); g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 16; i++) { g.strokeStyle = rgba(PAL.overlayAmber, 0.42); g.lineWidth = 2; g.beginPath(); g.moveTo(1280 + i * 18, 560); g.lineTo(1230 + i * 18, 760); g.stroke(); }
  g.restore();
  g.strokeStyle = rgba(PAL.ink, 0.85); g.lineWidth = 4; g.setLineDash([14, 9]);
  g.beginPath(); BASIN.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); g.setLineDash([]);
  tracker.add('bg', 'basin_fill');
  tracker.add('fg', 'basin_dashes', 14);
  // Paraná river polyline (baked underlay, glow drawn in overlay)
  const RIVER = [[1458, 560], [1424, 600], [1396, 636], [1376, 668], [1360, 700], [1336, 724], [1306, 744], [1272, 764], [1244, 786]];
  g.strokeStyle = rgba('#2F6C78', 0.9); g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); RIVER.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  g.strokeStyle = rgba('#BFE8E4', 0.6); g.lineWidth = 2;
  g.beginPath(); RIVER.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  tracker.add('fg', 'river_ticks', 14);
  // frame ticks (24) + survey crosses (30) + locator pins (6)
  for (let i = 0; i < 24; i++) { const tx = X0 + 14 + (i / 23) * (X1 - X0 - 28); g.strokeStyle = rgba(PAL.ink, 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(tx, Y0 - 4); g.lineTo(tx, Y0 + 10); g.stroke(); tracker.add('fg', 'frame_ticks'); }
  for (let i = 0; i < 30; i++) {
    const sx = 150 + (i % 10) * 168 + rng.range(-10, 10), sy = 160 + Math.floor(i / 10) * 70 + rng.range(-8, 8);
    g.strokeStyle = rgba(PAL.overlayCyan, 0.7); g.lineWidth = 2; g.beginPath(); g.moveTo(sx - 6, sy); g.lineTo(sx + 6, sy); g.moveTo(sx, sy - 6); g.lineTo(sx, sy + 6); g.stroke();
    tracker.add('fg', 'survey_crosses');
  }
  const pins = [[1400, 640], [1440, 600], [1360, 700], [1470, 680], [1330, 730], [1254, 780]];
  for (const [px, py] of pins) {
    g.fillStyle = PAL.overlayAmber; g.beginPath(); g.arc(px, py, 5.5, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(20,14,8,0.85)'; g.lineWidth = 1.8; g.stroke();
    tracker.add('fg', 'basin_pins');
  }
  // compass (4 ticks) & scale bar
  const cx = 250, cy = 404;
  g.strokeStyle = rgba(PAL.ink, 0.8); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 52, 0, TAU); g.stroke();
  g.fillStyle = PAL.ink; g.beginPath(); g.moveTo(cx, cy - 62); g.lineTo(cx + 12, cy); g.lineTo(cx - 12, cy); g.closePath(); g.fill();
  g.fillStyle = rgba(PAL.ink, 0.5); g.beginPath(); g.moveTo(cx, cy + 60); g.lineTo(cx + 10, cy); g.lineTo(cx - 10, cy); g.closePath(); g.fill();
  g.fillStyle = PAL.ink; g.font = clampFont('700 26px "Inter"'); g.textAlign = 'center'; g.fillText('N', cx, cy - 74);
  tracker.add('fg', 'compass_rose', 4);
  g.fillStyle = 'rgba(10,32,38,0.86)'; roundRect(g, 840, 846, 330, 42, 6); g.fill();
  g.fillStyle = PAL.parchment; g.fillRect(856, 862, 120, 6); g.fillStyle = PAL.parchmentShade; g.fillRect(916, 862, 60, 6);
  g.fillStyle = PAL.goldPale; g.font = clampFont('600 15px "Inter"'); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText('0', 854, 858); g.fillText('approx. 1000 km', 986, 872);
  tracker.add('fg', 'scale_bar');
  // map frame
  g.strokeStyle = rgba(PAL.ink, 0.9); g.lineWidth = 4; g.strokeRect(70, 70, 1780, 940);
  g.strokeStyle = rgba(PAL.ink, 0.5); g.lineWidth = 1.6; g.strokeRect(79, 79, 1762, 922);
  g.fillStyle = rgba(PAL.inkSoft, 0.9); g.font = clampFont('600 19px "Inter"'); g.textAlign = 'right';
  g.fillText('SOUTH AMERICA \u00b7 PARAN\u00c1 BASIN \u00b7 ILLUSTRATIVE', 1790, 992);
  g.restore();
  return { layer, BASIN, RIVER, SA };
}

// ------------------------------------------------------------------------------------
// Top-down dark water for the living raft — S34
// ------------------------------------------------------------------------------------
function buildRaftWater(env) {
  const tracker = env.tracker, rng = makeRng('m03-raft-v1');
  const layer = env.createCanvas(3840, 2160); const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0A2229'); bg.addColorStop(0.5, '#123E47'); bg.addColorStop(1, '#081B21');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 97), 'repeat');
  g.save(); g.globalAlpha = 0.35; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
  tracker.add('bg', 'water_grain');
  // depth bands (8)
  for (let i = 0; i < 8; i++) {
    const y = 80 + i * 128; g.fillStyle = rgba(i % 2 ? '#0E333C' : '#1A4E58', 0.35);
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 80) g.lineTo(x, y + Math.sin(x * 0.004 + i) * 22); g.lineTo(W, y + 130); g.lineTo(0, y + 130); g.closePath(); g.fill();
    tracker.add('bg', 'depth_bands');
  }
  // ripple rings (26)
  for (let i = 0; i < 26; i++) {
    const rx = rng.range(120, W - 120), ry = rng.range(110, H - 110), rr = rng.range(24, 96);
    g.strokeStyle = rgba('#A9D6D4', 0.14); g.lineWidth = 2; g.beginPath(); g.ellipse(rx, ry, rr, rr * 0.52, rng.range(0, 3), 0, TAU); g.stroke();
    tracker.add('bg', 'ripple_rings');
  }
  // glints (34) and foam flecks (24)
  for (let i = 0; i < 34; i++) {
    const gx = rng.range(60, W - 60), gy = rng.range(60, H - 60);
    g.strokeStyle = rgba('#D8F0EA', rng.range(0.10, 0.28)); g.lineWidth = 2; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + rng.range(14, 42), gy + rng.range(-4, 4)); g.stroke();
    tracker.add('bg', 'water_glints');
  }
  for (let i = 0; i < 24; i++) {
    const fx = rng.range(40, W - 40), fy = rng.range(40, H - 40);
    g.fillStyle = rgba('#CFE8E2', rng.range(0.10, 0.24)); g.beginPath(); g.arc(fx, fy, rng.range(1.6, 4), 0, TAU); g.fill();
    tracker.add('bg', 'foam_flecks');
  }
  // floating debris: 14 leaf bits / twigs
  for (let i = 0; i < 14; i++) {
    const dx = rng.range(80, W - 80), dy = rng.range(80, H - 80), rot = rng.range(0, 3.14);
    g.save(); g.translate(dx, dy); g.rotate(rot);
    g.fillStyle = '#5E6B3E'; g.beginPath(); g.ellipse(0, 0, 12, 5, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(20,28,18,0.8)'; g.lineWidth = 1.4; g.stroke(); g.restore();
    tracker.add('bg', 'floating_debris');
  }
  // depth contour lines (12)
  for (let i = 0; i < 12; i++) {
    const y = 130 + i * 76; g.strokeStyle = rgba('#6FD7D9', 0.08); g.lineWidth = 2;
    g.beginPath(); g.moveTo(80, y); g.bezierCurveTo(560, y - 30, 1200, y + 30, 1840, y - 10); g.stroke();
    tracker.add('bg', 'depth_contours');
  }
  g.restore();
  return { layer };
}

// ------------------------------------------------------------------------------------
// Title backdrop (petrol + rays + stars) — S26 species card, S31 "adapt" beat
// ------------------------------------------------------------------------------------
function buildTitleBackdrop(env, seed) {
  const tracker = env.tracker || new DetailTrackerStub(); const rng = makeRng(seed || 'm03-title-v1');
  const layer = env.createCanvas(3840, 2160); const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const bg = g.createRadialGradient(960, 560, 60, 960, 560, 1200);
  bg.addColorStop(0, '#1B4C55'); bg.addColorStop(0.55, '#0E3038'); bg.addColorStop(1, '#06181D');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 101), 'repeat');
  g.save(); g.globalAlpha = 0.32; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
  tracker.add('bg', 'grain');
  // light rays (10)
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI * 0.5 + (i - 5.5) * 0.18;
    g.fillStyle = rgba('#FFE0A0', 0.035 + (i % 3) * 0.012);
    g.beginPath(); g.moveTo(960, 600); g.lineTo(960 + Math.cos(a - 0.045) * 1500, 600 + Math.sin(a - 0.045) * 1500); g.lineTo(960 + Math.cos(a + 0.045) * 1500, 600 + Math.sin(a + 0.045) * 1500); g.closePath(); g.fill();
    tracker.add('bg', 'light_rays');
  }
  // stars / dust (44)
  for (let i = 0; i < 60; i++) {
    const sx = rng.range(40, W - 40), sy = rng.range(40, 900), sr = rng.range(1, 3.2);
    g.fillStyle = rgba('#FFE6B0', rng.range(0.15, 0.55)); g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    tracker.add('bg', 'star_dust');
  }
  // contour arcs (12) + concentric rings
  for (let i = 0; i < 12; i++) {
    // dust bands (12)
    g.fillStyle = rgba('#3E7A84', 0.10); g.beginPath(); g.ellipse(rng.range(200, 1720), rng.range(250, 900), rng.range(220, 460), rng.range(30, 70), 0, 0, TAU); g.fill(); tracker.add('bg', 'dust_bands');
  }
  for (let i = 0; i < 16; i++) {
    g.strokeStyle = rgba(PAL.overlayCyan, 0.07); g.lineWidth = 2;
    g.beginPath(); g.ellipse(960, 600, 260 + i * 62, 150 + i * 40, 0, 0, TAU); g.stroke();
    tracker.add('bg', 'contour_arcs');
  }
  // frame marks (fg): 24 ticks, 12 brackets, 8 label ticks, 20 ring dots, 54 scale ticks
  g.strokeStyle = rgba(PAL.goldPale, 0.75); g.lineWidth = 3;
  g.beginPath(); g.moveTo(120, 110); g.lineTo(330, 110); g.moveTo(120, 110); g.lineTo(120, 150); g.moveTo(1800, 970); g.lineTo(1590, 970); g.moveTo(1800, 970); g.lineTo(1800, 930); g.stroke();
  g.beginPath(); g.moveTo(1800, 110); g.lineTo(1590, 110); g.moveTo(1800, 110); g.lineTo(1800, 150); g.moveTo(120, 970); g.lineTo(330, 970); g.moveTo(120, 970); g.lineTo(120, 930); g.stroke();
  tracker.add('fg', 'corner_brackets', 12);
  for (let i = 0; i < 24; i++) {
    const tx = 140 + i * 70, top = i % 2 === 0;
    g.strokeStyle = rgba(PAL.parchment, 0.30); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx, top ? 76 : 1004); g.lineTo(tx, top ? 90 : 990); g.stroke();
    tracker.add('fg', 'frame_ticks');
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    g.fillStyle = rgba(PAL.overlayCyan, 0.55); g.beginPath(); g.arc(960 + Math.cos(a) * 700, 560 + Math.sin(a) * 380, 3.4, 0, TAU); g.fill();
    tracker.add('fg', 'orbit_dots');
  }
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = rgba(PAL.parchment, 0.28); g.lineWidth = 2;
    g.beginPath(); g.moveTo(960 + i * 20 - 400, 1004); g.lineTo(960 + i * 20 - 400, 992); g.stroke();
    tracker.add('fg', 'scale_ticks');
  }
  g.strokeStyle = rgba(PAL.parchment, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(560, 998); g.lineTo(1360, 998); g.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    g.strokeStyle = rgba(PAL.goldPale, 0.5); g.lineWidth = 2;
    g.beginPath(); g.moveTo(960 + Math.cos(a) * 470, 560 + Math.sin(a) * 250); g.lineTo(960 + Math.cos(a) * 490, 560 + Math.sin(a) * 260); g.stroke();
    tracker.add('fg', 'ring_ticks');
  }
  g.restore();
  return { layer };
}
class DetailTrackerStub { add() {} }

module.exports = { buildGarden, buildFlood, buildSouthAmerica, buildRaftWater, buildTitleBackdrop };
