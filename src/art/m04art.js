'use strict';
// M04 original art layers: illustrative trade-route chart (S37/S40) and a cargo-hold cross-section (S38/S39).
const { PAL, rgba, mix } = require('./palette');
const { makeRng, clamp, lerp, smoothstep, easeInOut, TAU } = require('../engine/util');
const { makeGrainTile, roundRect } = require('../engine/draw');

const W = 1920, H = 1080;

// ------------------------------------------------------------------------------------
// Illustrative Atlantic trade chart: stylised land masses, chart grid, ports, crates.
// Returns { layer, route (S America -> Europe -> Africa -> Asia -> Australia), ports }.
// ------------------------------------------------------------------------------------
function buildTradeMap(env) {
  const tracker = env.tracker, rng = makeRng('m04-trade-map');
  const layer = env.createCanvas(3840, 2160); const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const sea = g.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#12323A'); sea.addColorStop(0.55, '#0D2930'); sea.addColorStop(1, '#0A2026');
  g.fillStyle = sea; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 87), 'repeat');
  g.save(); g.globalAlpha = 0.4; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
  tracker.add('bg', 'paper_grain');
  // chart grid: 24 meridians/parallels with degree ticks
  g.strokeStyle = rgba('#9FC9C4', 0.16); g.lineWidth = 1.4;
  for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i * 160, 60); g.lineTo(i * 160, H - 60); g.stroke(); tracker.add('bg', 'chart_meridians'); }
  for (let j = 1; j < 12; j++) { g.beginPath(); g.moveTo(60, j * 82); g.lineTo(W - 60, j * 82); g.stroke(); tracker.add('bg', 'chart_parallels'); }
  // decorative frame with corner braces
  g.strokeStyle = rgba(PAL.goldPale, 0.55); g.lineWidth = 4; g.strokeRect(44, 44, W - 88, H - 88);
  for (const [fx, fy] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]) { g.beginPath(); g.arc(fx, fy, 12, 0, TAU); g.fillStyle = '#0D2930'; g.fill(); g.stroke(); tracker.add('bg', 'frame_corner'); }
  // sea wave marks: 44 short double arcs
  for (let i = 0; i < 44; i++) {
    const x = rng.range(90, W - 130), y = rng.range(110, H - 110);
    g.strokeStyle = rgba('#BFE0DC', 0.13); g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y - 7, x + 32, y); g.stroke();
    g.beginPath(); g.moveTo(x + 8, y + 8); g.quadraticCurveTo(x + 22, y + 2, x + 38, y + 8); g.stroke();
    tracker.add('bg', 'sea_wave_marks');
  }
  const land = [
    { name: 'south_america', pts: [[520, 470], [610, 500], [680, 590], [700, 700], [640, 820], [580, 930], [540, 900], [500, 780], [470, 660], [480, 540]] },
    { name: 'north_america', pts: [[180, 220], [380, 160], [500, 200], [540, 300], [470, 400], [420, 470], [360, 420], [260, 420], [190, 340]] },
    { name: 'europe', pts: [[900, 250], [1010, 210], [1080, 260], [1060, 340], [980, 370], [900, 340]] },
    { name: 'africa', pts: [[920, 430], [1040, 410], [1120, 480], [1160, 620], [1100, 780], [1000, 820], [930, 700], [900, 560]] },
    { name: 'asia', pts: [[1120, 210], [1400, 170], [1660, 220], [1740, 320], [1620, 430], [1440, 470], [1280, 430], [1170, 360]] },
    { name: 'australia', pts: [[1560, 720], [1680, 700], [1760, 770], [1720, 850], [1600, 860], [1530, 800]] },
  ];
  for (const L of land) {
    g.beginPath(); L.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
    g.fillStyle = mix('#E3C68A', '#CDAA6B', L.name === 'south_america' ? 0.15 : 0.45); g.fill();
    g.strokeStyle = rgba('#3A2A18', 0.8); g.lineWidth = 4; g.stroke();
    tracker.add('bg', 'land_masses');
  }
  // land hatching: 30 short contour strokes inside the land blobs
  for (let i = 0; i < 30; i++) {
    const L = land[i % land.length]; const p = L.pts[i % L.pts.length];
    const x = p[0] + rng.range(-34, 34), y = p[1] + rng.range(-22, 22);
    g.strokeStyle = rgba('#6B4A2E', 0.3); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 14, y + 5); g.lineTo(x + 14, y - 5); g.stroke();
    tracker.add('bg', 'land_hatching');
  }
  // ports: 18 harbour dots with tiny anchors
  const ports = {
    sa: [600, 640], sa2: [560, 790], euro: [980, 330], africa: [1010, 770], asia: [1520, 400], aus: [1660, 790],
  };
  for (const [k, [px, py]] of Object.entries(ports)) {
    g.fillStyle = '#0D2930'; g.beginPath(); g.arc(px, py, 9, 0, TAU); g.fill();
    g.strokeStyle = PAL.goldPale; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(px, py, 17, 0, TAU); g.strokeStyle = rgba(PAL.goldPale, 0.35); g.lineWidth = 2; g.stroke();
    tracker.add('bg', 'port_marks');
  }
  // eight extra harbour ticks along coasts
  for (let i = 0; i < 8; i++) { const L = land[i % land.length]; const p = L.pts[(i + 2) % L.pts.length]; g.fillStyle = rgba(PAL.goldPale, 0.7); g.beginPath(); g.arc(p[0], p[1], 4, 0, TAU); g.fill(); tracker.add('bg', 'harbour_ticks'); }
  // decorative compass rose, bottom-left
  g.save(); g.translate(180, 890);
  g.strokeStyle = rgba(PAL.goldPale, 0.6); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 48, 0, TAU); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const r = i % 2 ? 40 : 62; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); tracker.add('bg', 'compass_rays'); }
  g.fillStyle = PAL.goldPale; g.beginPath(); g.moveTo(0, -70); g.lineTo(10, -8); g.lineTo(-10, -8); g.closePath(); g.fill();
  g.restore();
  // scale bar
  g.strokeStyle = rgba(PAL.goldPale, 0.7); g.lineWidth = 3; g.beginPath(); g.moveTo(280, 1010); g.lineTo(560, 1010); g.stroke();
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(280 + i * 70, 1000); g.lineTo(280 + i * 70, 1020); g.stroke(); }
  // three crates staged on the South America coast (foreground props)
  for (let i = 0; i < 3; i++) {
    const cx = 640 + i * 46, cy = 690 - (i % 2) * 34;
    g.fillStyle = '#A97C48'; g.strokeStyle = '#3A2A18'; g.lineWidth = 2.5; roundRect(g, cx, cy, 40, 34, 4); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx + 4, cy + 6); g.lineTo(cx + 36, cy + 28); g.moveTo(cx + 36, cy + 6); g.lineTo(cx + 4, cy + 28); g.stroke();
    tracker.add('fg', 'dock_crates');
  }
  g.restore();
  const route = [[600, 640], [760, 560], [860, 420], [980, 330], [900, 500], [940, 700], [1010, 770], [1180, 700], [1340, 520], [1520, 400], [1620, 560], [1660, 790]];
  return { layer, route, ports };
}

// ------------------------------------------------------------------------------------
// Cargo-hold cross-section: timber hull, porthole and sea, three stencilled crates,
// sacks, beans, leaves and straw. Used by S38 and S39.
// ------------------------------------------------------------------------------------
function buildHold(env) {
  const tracker = env.tracker, rng = makeRng('m04-cargo-hold');
  const layer = env.createCanvas(3840, 2160); const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  g.fillStyle = '#2A1B12'; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 93), 'repeat');
  g.save(); g.globalAlpha = 0.5; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
  tracker.add('bg', 'paper_grain');
  // hull planks: 30 vertical boards
  for (let i = 0; i < 30; i++) {
    const x = 20 + i * 63;
    g.fillStyle = i % 2 ? '#3A2618' : '#33200F'; g.fillRect(x, 70, 60, 960);
    g.strokeStyle = 'rgba(16,10,6,0.6)'; g.lineWidth = 2; g.strokeRect(x, 70, 60, 960);
    tracker.add('bg', 'hull_planks');
  }
  // deck beams: 12 horizontal timber ribs
  for (let j = 0; j < 12; j++) {
    const y = 70 + j * 86;
    g.fillStyle = 'rgba(24,14,8,0.55)'; g.fillRect(20, y, 1860, 14);
    g.fillStyle = 'rgba(160,116,74,0.25)'; g.fillRect(20, y, 1860, 4);
    tracker.add('bg', 'deck_beams');
  }
  // plank nails: 24 pairs
  for (let i = 0; i < 24; i++) {
    const x = 70 + (i % 12) * 63, y = 140 + Math.floor(i / 12) * 620;
    g.fillStyle = 'rgba(12,8,5,0.8)'; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(210,170,120,0.35)'; g.beginPath(); g.arc(x - 1, y - 1, 1.4, 0, TAU); g.fill();
    tracker.add('bg', 'plank_nails');
  }
  // porthole with sea and sky (top-right)
  g.save(); g.translate(1620, 250);
  g.fillStyle = '#1A3A42'; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.fill();
  g.strokeStyle = '#8A6A3E'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(245,223,172,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 104, 0, TAU); g.stroke();
  g.save(); g.beginPath(); g.arc(0, 0, 102, 0, TAU); g.clip();
  g.fillStyle = '#7FB0AE'; g.fillRect(-110, -110, 220, 130);
  g.fillStyle = '#1F555E'; g.fillRect(-110, 20, 220, 100);
  for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(226,244,240,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-100, 34 + i * 11); g.quadraticCurveTo(-50, 26 + i * 11, 0, 34 + i * 11); g.quadraticCurveTo(50, 42 + i * 11, 100, 34 + i * 11); g.stroke(); tracker.add('bg', 'porthole_waves'); }
  g.restore();
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.fillStyle = '#6B4A2E'; g.beginPath(); g.arc(Math.cos(a) * 120, Math.sin(a) * 120, 6, 0, TAU); g.fill(); tracker.add('bg', 'porthole_bolts'); }
  g.restore();
  // three big stencilled crates on the floor (foreground props drawn on the layer)
  const crates = [
    { x: 250, y: 620, w: 420, h: 330, label: 'SUGAR', tint: '#E8D7B0' },
    { x: 720, y: 650, w: 400, h: 300, label: 'COFFEE', tint: '#B98A5A' },
    { x: 1170, y: 600, w: 430, h: 350, label: 'PRODUCE', tint: '#C9A46A' },
  ];
  for (const c of crates) {
    g.fillStyle = c.tint; g.strokeStyle = '#2B1B10'; g.lineWidth = 5; roundRect(g, c.x, c.y, c.w, c.h, 8); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(43,27,16,0.55)'; g.lineWidth = 3;
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(c.x + 6, c.y + (c.h / 4) * k); g.lineTo(c.x + c.w - 6, c.y + (c.h / 4) * k); g.stroke(); }
    g.beginPath(); g.moveTo(c.x + 8, c.y + 8); g.lineTo(c.x + c.w - 8, c.y + c.h - 8); g.moveTo(c.x + c.w - 8, c.y + 8); g.lineTo(c.x + 8, c.y + c.h - 8); g.stroke();
    g.fillStyle = 'rgba(60,34,18,0.82)'; g.fillRect(c.x + 40, c.y + 104, c.w - 80, 92);
    // label text is drawn live in the scene with the registered font
    tracker.add('fg', 'cargo_crates');
    tracker.add('fg', 'crate_stencils');
    for (let b = 0; b < 6; b++) { g.fillStyle = 'rgba(30,18,10,0.7)'; g.beginPath(); g.arc(c.x + 14 + (b % 2) * (c.w - 28), c.y + 14 + Math.floor(b / 2) * ((c.h - 28) / 2), 5, 0, TAU); g.fill(); tracker.add('fg', 'crate_bolts'); }
  }
  // upper shelf with sacks and crates (background depth plane)
  g.fillStyle = '#4A2F1C'; g.fillRect(60, 380, 1800, 22); g.strokeStyle = 'rgba(14,9,5,0.7)'; g.lineWidth = 2; g.strokeRect(60, 380, 1800, 22);
  for (let i = 0; i < 6; i++) {
    const sx = 150 + i * 150, sy = 300 + (i % 2) * 14;
    g.fillStyle = i % 2 ? '#C4AA7A' : '#B4946A'; g.strokeStyle = '#3A2A18'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(sx, sy + 36, 58, 40, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = 'rgba(58,42,24,0.6)'; g.fillRect(sx - 12, sy - 8, 24, 16); tracker.add('bg', 'cargo_sacks');
  }
  for (let i = 0; i < 4; i++) {
    const bx = 1110 + i * 128, by = 300 + (i % 2) * 12;
    g.fillStyle = '#9C7444'; g.strokeStyle = '#3A2A18'; g.lineWidth = 3; roundRect(g, bx, by, 110, 76, 6); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(bx + 8, by + 10); g.lineTo(bx + 102, by + 66); g.stroke(); tracker.add('bg', 'upper_crates');
  }
  // straw and packing scatter on the floor: 26 straw strokes
  for (let i = 0; i < 26; i++) {
    const x = rng.range(200, W - 180), y = rng.range(940, 1030), a = rng.range(-0.5, 0.5), l = rng.range(28, 60);
    g.strokeStyle = i % 3 ? 'rgba(226,196,130,0.75)' : 'rgba(250,232,180,0.85)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); tracker.add('bg', 'straw_scatter');
  }
  // spilled beans and leaves by the crates
  for (let i = 0; i < 18; i++) {
    const x = rng.range(200, 760), y = rng.range(950, 1020);
    g.fillStyle = '#5A3520'; g.beginPath(); g.ellipse(x, y, 9, 6, rng.range(0, 3), 0, TAU); g.fill();
    g.strokeStyle = 'rgba(20,12,6,0.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x, y - 3, x + 6, y); g.stroke(); tracker.add('bg', 'coffee_beans');
  }
  for (let i = 0; i < 14; i++) {
    const x = rng.range(1180, 1660), y = rng.range(952, 1022);
    g.fillStyle = '#6F8B4A'; g.beginPath(); g.ellipse(x, y, 14, 6, rng.range(-0.7, 0.7), 0, TAU); g.fill();
    g.strokeStyle = 'rgba(30,42,18,0.7)'; g.lineWidth = 1.5; g.stroke(); tracker.add('bg', 'produce_leaves');
  }
  // rope coil and lantern (left edge)
  g.strokeStyle = '#C9A46A'; g.lineWidth = 5;
  for (let r = 0; r < 3; r++) { g.beginPath(); g.ellipse(140, 920, 54 - r * 10, 22 - r * 4, 0, 0, TAU); g.stroke(); tracker.add('bg', 'rope_coils'); }
  g.fillStyle = '#FFBC53'; g.beginPath(); g.arc(90, 240, 26, 0, TAU); g.fill(); g.strokeStyle = '#3A2A18'; g.lineWidth = 4; g.stroke();
  g.fillStyle = 'rgba(255,188,83,0.16)'; g.beginPath(); g.arc(90, 240, 120, 0, TAU); g.fill();
  g.restore();
  return { layer, crates };
}

module.exports = { buildTradeMap, buildHold };
