'use strict';
// Prop assets: vector set dressing and hero objects with settings (position, scale, rotation,
// palette colour, timing, seed). Drawn sharp at 3840x2160 in 1920x1080 design units.
const { defineAsset } = require('../registry');
const { PAL, rgba, mix } = require('../../art/palette');
const { clamp, lerp, easeInOut, TAU, makeRng } = require('../../engine/util');
const { makeGrainTile, roundRect, drawText } = require('../../engine/draw');

const W = 1920, H = 1080;

/* ---------------- water / garden props ---------------- */
defineAsset({
  id: 'prop.dewDrop', name: 'Dew drop (hero)', type: 'prop',
  description: 'Large translucent dew drop with petrol refraction, gold caustic core, rim highlight and a bright bead; slides down a leaf',
  settings: ['x', 'y', 'r', 't', 'slide', 'stretch', 'seed', 'alpha'],
  example: "drawAsset(ctx, 'prop.dewDrop', { x: 960, y: 420, r: 64, t })",
  exampleOpts: { x: 960, y: 480, r: 72, t: 0.6 },
  usedBy: ['S01', 'S02', 'S150', 'S151'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 480 : o.y, r = o.r === undefined ? 64 : o.r, t = o.t || 0;
    const st = o.stretch === undefined ? 1 : o.stretch;
    ctx.save(); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.translate(x, y); ctx.scale(1, st);
    // soft shadow under drop
    const sh = ctx.createRadialGradient(0, r * 0.95, r * 0.1, 0, r * 0.95, r * 1.3);
    sh.addColorStop(0, 'rgba(13,41,48,0.35)'); sh.addColorStop(1, 'rgba(13,41,48,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(0, r * 0.95, r * 1.15, r * 0.32, 0, 0, TAU); ctx.fill();
    // drop body: refracted leaf green + petrol shade + caustic
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.08, 0, r * 0.05, r * 1.15);
    g.addColorStop(0, 'rgba(255,246,228,0.85)'); g.addColorStop(0.22, 'rgba(190,214,168,0.55)'); g.addColorStop(0.62, 'rgba(42,94,102,0.62)'); g.addColorStop(1, 'rgba(7,26,31,0.78)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -r * 1.12); ctx.bezierCurveTo(r * 1.05, -r * 0.4, r * 1.02, r * 0.78, 0, r); ctx.bezierCurveTo(-r * 1.02, r * 0.78, -r * 1.05, -r * 0.4, 0, -r * 1.12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(13,41,48,0.6)'; ctx.lineWidth = Math.max(2, r * 0.035); ctx.stroke();
    // gold caustic core at the bottom
    const cg = ctx.createRadialGradient(0, r * 0.5, 1, 0, r * 0.5, r * 0.5);
    cg.addColorStop(0, 'rgba(255,224,160,0.75)'); cg.addColorStop(1, 'rgba(255,188,83,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, r * 0.48, r * 0.46, r * 0.24, 0, 0, TAU); ctx.fill();
    // rim glint + secondary highlight
    ctx.strokeStyle = 'rgba(255,246,228,0.85)'; ctx.lineWidth = Math.max(2, r * 0.05); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, -2.5, -1.25); ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,228,0.8)'; ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.32 + 2 * Math.sin(TAU * 0.7 * t), r * 0.13, r * 0.22, -0.5, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.hose.coil', name: 'Garden hose coil', type: 'prop',
  description: 'Terracotta-green garden hose coil at human height: concentric ribbed loops, brass nozzle, highlight along the top of each loop',
  settings: ['x', 'y', 'scale', 't', 'turns', 'color'],
  example: "drawAsset(ctx, 'prop.hose.coil', { x: 960, y: 800, scale: 1.2 })",
  exampleOpts: { x: 960, y: 800, scale: 2.0, turns: 4 },
  usedBy: ['S01', 'S08', 'S150', 'S151'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 800 : o.y, s = o.scale === undefined ? 1.2 : o.scale;
    const turns = o.turns || 4, col = o.color || '#3E6B57';
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (let i = 0; i < turns; i++) {
      const rx = 180 - i * 14, ry = 58 - i * 5, cy = -i * 24;
      ctx.fillStyle = 'rgba(7,26,31,0.28)'; ctx.beginPath(); ctx.ellipse(6, cy + 14, rx, ry, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = mix(col, '#071A1F', i * 0.07); ctx.lineWidth = 38 - i * 2; ctx.beginPath(); ctx.ellipse(0, cy, rx, ry, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba('#DCE8D2', 0.28); ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, cy - 10, rx - 3, ry - 2, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.strokeStyle = rgba('#0D2930', 0.4); ctx.lineWidth = 2;
      for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (rx - 17), cy + Math.sin(a) * (ry - 5)); ctx.lineTo(Math.cos(a) * (rx + 17), cy + Math.sin(a) * (ry + 5)); ctx.stroke(); }
    }
    // brass nozzle resting at front
    ctx.save(); ctx.translate(150, 30); ctx.rotate(-0.5);
    const g = ctx.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#FFE0A0'); g.addColorStop(0.6, '#C9973F'); g.addColorStop(1, '#7E5A22');
    ctx.fillStyle = g; roundRect(ctx, 0, -12, 76, 24, 6); ctx.fill(); ctx.strokeStyle = '#3D2A12'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#2A2018'; roundRect(ctx, 76, -8, 28, 16, 4); ctx.fill();
    ctx.restore(); ctx.restore();
  },
});
defineAsset({
  id: 'prop.hose.nozzle', name: 'Hose nozzle end', type: 'prop',
  description: 'Brass hose nozzle with knurled collar and dark opening, used at hose height and holding the dew drop',
  settings: ['x', 'y', 'scale', 'rot', 't'],
  example: "drawAsset(ctx, 'prop.hose.nozzle', { x: 960, y: 760, scale: 1.6, rot: -0.2 })",
  exampleOpts: { x: 960, y: 760, scale: 2.4, rot: -0.2 },
  usedBy: ['S01', 'S151'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.6 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
    const g = ctx.createLinearGradient(0, -26, 0, 26); g.addColorStop(0, '#FFE0A0'); g.addColorStop(0.5, '#C9973F'); g.addColorStop(1, '#6E4D1E');
    ctx.fillStyle = g; roundRect(ctx, -90, -26, 150, 52, 12); ctx.fill(); ctx.strokeStyle = '#33230F'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(42,27,18,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-72 + i * 12, -24); ctx.lineTo(-72 + i * 12, 24); ctx.stroke(); }
    ctx.fillStyle = '#2B2118'; roundRect(ctx, 58, -18, 34, 36, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0A1618'; ctx.beginPath(); ctx.ellipse(90, 0, 5, 12, 0, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.pot.terracotta', name: 'Terracotta pot', type: 'prop',
  description: 'Terracotta plant pot with rim, rim chips, soil fill and hairline crack; clay palette',
  settings: ['x', 'y', 'scale', 'rot', 'chips', 'seed'],
  example: "drawAsset(ctx, 'prop.pot.terracotta', { x: 960, y: 760, scale: 1.2, chips: 5 })",
  exampleOpts: { x: 960, y: 760, scale: 2.0, chips: 5 },
  usedBy: ['S01', 'S08', 'S150', 'S151'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(7,26,31,0.3)'; ctx.beginPath(); ctx.ellipse(6, 8, 130, 24, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(-110, 0, 110, 0); g.addColorStop(0, PAL.clayDark); g.addColorStop(0.4, PAL.clay); g.addColorStop(0.75, PAL.clayLight); g.addColorStop(1, PAL.clayDark);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-92, -140); ctx.lineTo(92, -140); ctx.lineTo(70, 0); ctx.lineTo(-70, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PAL.clayDeep; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = g; roundRect(ctx, -108, -166, 216, 34, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.clayDeep; ctx.beginPath(); ctx.ellipse(0, -150, 92, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3A2A1B'; ctx.beginPath(); ctx.ellipse(0, -148, 85, 10, 0, 0, TAU); ctx.fill();
    const rng = makeRng(o.seed || 'pot');
    for (let i = 0; i < (o.chips || 5); i++) { const cx = rng.range(-80, 80), cy = rng.range(-130, -15); ctx.fillStyle = rgba(PAL.parchment, 0.4); ctx.beginPath(); ctx.ellipse(cx, cy, 5, 3, rng.range(-0.5, 0.5), 0, TAU); ctx.fill(); }
    ctx.strokeStyle = rgba(PAL.clayDeep, 0.65); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-28, -128); ctx.lineTo(-16, -96); ctx.lineTo(-26, -70); ctx.lineTo(-18, -40); ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.leaf.dew', name: 'Hero leaf with dew beads', type: 'prop',
  description: 'Broad leaf blade with midrib, side veins, torn edges, dew beads and surface sheen; settings for bend and seed',
  settings: ['x', 'y', 'scale', 'rot', 'bend', 'beads', 'seed', 't'],
  example: "drawAsset(ctx, 'prop.leaf.dew', { x: 960, y: 420, scale: 1.4, rot: -0.2, bend: 0.2, beads: 6 })",
  exampleOpts: { x: 960, y: 460, scale: 1.9, rot: -0.15, bend: 0.25, beads: 6 },
  usedBy: ['S01', 'S02', 'S151'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 420 : o.y;
    const bend = o.bend === undefined ? 0.2 : o.bend, rng = makeRng(o.seed || 'leaf');
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
    const g = ctx.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, PAL.leafLight); g.addColorStop(0.5, PAL.leaf); g.addColorStop(1, PAL.leafDark);
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(-260, 0); ctx.bezierCurveTo(-160, -96 - bend * 40, 120, -90, 280, -6 + bend * 50); ctx.bezierCurveTo(120, 84 + bend * 30, -160, 90, -260, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PAL.leafDeep; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = rgba(PAL.leafDeep, 0.8); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-252, 0); ctx.quadraticCurveTo(20, 8, 274, -4 + bend * 46); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = rgba(PAL.leafDeep, 0.55);
    for (let i = 0; i < 12; i++) { const u = i / 12, vx = -220 + u * 440, vy = bend * 40 * u * u; ctx.beginPath(); ctx.moveTo(vx, vy); ctx.quadraticCurveTo(vx + 22, vy - 44, vx + 58, vy - 66 - bend * 16); ctx.stroke(); ctx.beginPath(); ctx.moveTo(vx, vy + 2); ctx.quadraticCurveTo(vx + 22, vy + 42, vx + 58, vy + 60 + bend * 16); ctx.stroke(); }
    // torn edge notches
    ctx.fillStyle = 'rgba(7,26,31,0.16)';
    for (let i = 0; i < 5; i++) { const tx = -160 + i * 82; ctx.beginPath(); ctx.moveTo(tx, -76 + Math.abs(i - 2) * 6); ctx.lineTo(tx + 12, -58); ctx.lineTo(tx + 22, -78); ctx.closePath(); ctx.fill(); }
    // dew beads
    const beads = o.beads === undefined ? 6 : o.beads;
    for (let i = 0; i < beads; i++) {
      const bx = rng.range(-190, 210), by = rng.range(-44, 40), br = rng.range(6, 14);
      const bg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
      bg.addColorStop(0, 'rgba(255,246,228,0.95)'); bg.addColorStop(0.5, 'rgba(111,215,217,0.35)'); bg.addColorStop(1, 'rgba(13,41,48,0.4)');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.pebble', name: 'Pebble landmark', type: 'prop',
  description: 'Rounded pebble with speckles, rim light and contact shadow; the repeat landmark across scenes',
  settings: ['x', 'y', 'scale', 'rx', 'ry', 'seed', 'color'],
  example: "drawAsset(ctx, 'prop.pebble', { x: 960, y: 820, scale: 1.6, seed: 4 })",
  exampleOpts: { x: 960, y: 820, scale: 2.8, seed: 4 },
  usedBy: ['S01', 'S02', 'S08', 'S16', 'S18', 'S96', 'S97', 'S98', 'S99', 'S100', 'S101'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.6 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 820 : o.y;
    const rx = (o.rx || 40) * s, ry = (o.ry || 26) * s, rng = makeRng(o.seed || 'pebble');
    ctx.save();
    ctx.fillStyle = 'rgba(7,26,31,0.3)'; ctx.beginPath(); ctx.ellipse(x + rx * 0.12, y + ry * 0.55, rx * 1.05, ry * 0.5, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
    g.addColorStop(0, mix(o.color || '#C9B48C', '#FFFFFF', 0.35)); g.addColorStop(0.55, o.color || '#B59A70'); g.addColorStop(1, '#6B5A3E');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.06, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(42,27,18,0.6)'; ctx.lineWidth = Math.max(1.4, rx * 0.04); ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,228,0.3)';
    for (let i = 0; i < 12; i++) { const a = rng() * TAU, d = Math.sqrt(rng()) * 0.75; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, rx * 0.05, ry * 0.045, a, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = rgba(PAL.parchment, 0.55); ctx.lineWidth = Math.max(1.4, rx * 0.035); ctx.beginPath(); ctx.ellipse(x, y, rx * 0.82, ry * 0.78, 0.06, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.seedHusk', name: 'Seed husk', type: 'prop',
  description: 'Small pointed seed husk with ridge, hollow end and highlight; rotates freely',
  settings: ['x', 'y', 'scale', 'rot', 'seed'],
  example: "drawAsset(ctx, 'prop.seedHusk', { x: 960, y: 820, scale: 2.2, rot: 0.4 })",
  exampleOpts: { x: 960, y: 800, scale: 4.2, rot: 0.4 },
  usedBy: ['S01', 'S02', 'S08', 'S42', 'S53', 'S96'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 800 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(7,26,31,0.25)'; ctx.beginPath(); ctx.ellipse(1, 7, 15, 4, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(-14, -6, 12, 6); g.addColorStop(0, PAL.goldPale); g.addColorStop(0.6, PAL.clay); g.addColorStop(1, PAL.clayDeep);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(-6, -8, 8, -5); ctx.quadraticCurveTo(16, -2, 18, 2); ctx.quadraticCurveTo(8, 7, -8, 5); ctx.quadraticCurveTo(-13, 4, -15, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(42,27,18,0.7)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.strokeStyle = 'rgba(42,27,18,0.4)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(2, -3, 13, 0); ctx.stroke();
    ctx.fillStyle = rgba(PAL.parchment, 0.6); ctx.beginPath(); ctx.ellipse(1, -2.4, 5, 1.4, -0.15, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.honeydewDrop', name: 'Honeydew droplet', type: 'prop',
  description: 'Clear gold droplet with bright core and rim highlight',
  settings: ['x', 'y', 'scale', 'alpha', 't'],
  example: "drawAsset(ctx, 'prop.honeydewDrop', { x: 960, y: 780, scale: 2.4 })",
  exampleOpts: { x: 960, y: 760, scale: 4.0 },
  usedBy: ['S122', 'S125', 'S126'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    const g = ctx.createRadialGradient(-2, -3, 0.5, 0, 1, 9);
    g.addColorStop(0, '#FFF6E4'); g.addColorStop(0.45, PAL.goldPale); g.addColorStop(0.85, rgba(PAL.gold, 0.85)); g.addColorStop(1, rgba(PAL.clay, 0.7));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -10); ctx.bezierCurveTo(7, -2, 8, 6, 0, 8); ctx.bezierCurveTo(-8, 6, -7, -2, 0, -10); ctx.fill();
    ctx.strokeStyle = 'rgba(126,56,36,0.55)'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,228,0.9)'; ctx.beginPath(); ctx.ellipse(-2.4, -1.6, 1.6, 2.6, -0.5, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.crumb', name: 'Food crumb (seed, sugar, biscuit)', type: 'prop',
  description: 'Crumb with irregular edges and highlight; type selects seed, sugar shard or biscuit fragment',
  settings: ['x', 'y', 'scale', 'type', 'seed', 'rot'],
  example: "drawAsset(ctx, 'prop.crumb', { x: 960, y: 820, scale: 2.4, type: 'seed' })",
  exampleOpts: { x: 960, y: 800, scale: 3.6, type: 'seed' },
  usedBy: ['S42', 'S53', 'S88', 'S121'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 800 : o.y, type = o.type || 'seed';
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0.2); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(7,26,31,0.26)'; ctx.beginPath(); ctx.ellipse(1, 8, 18, 4.5, 0, 0, TAU); ctx.fill();
    if (type === 'sugar') {
      ctx.fillStyle = rgba(PAL.goldPale, 0.95); ctx.beginPath(); ctx.moveTo(-13, 2); ctx.lineTo(-4, -9); ctx.lineTo(11, -6); ctx.lineTo(14, 5); ctx.lineTo(3, 11); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(PAL.inkSoft, 0.6); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(7, -4); ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(-12, -8, 12, 8); g.addColorStop(0, type === 'biscuit' ? '#E3C68A' : PAL.goldPale); g.addColorStop(1, type === 'biscuit' ? '#B98E4E' : PAL.clay);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-8, -9, 2, -6); ctx.quadraticCurveTo(13, -7, 15, 1); ctx.quadraticCurveTo(8, 9, -3, 7); ctx.quadraticCurveTo(-12, 6, -14, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(42,27,18,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,246,228,0.45)'; ctx.beginPath(); ctx.ellipse(-3, -3, 5, 2, -0.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.straw', name: 'Straw strands (crate packing)', type: 'prop',
  description: 'Loose straw strands with bent shafts and nodes; seedable scatter used inside crates',
  settings: ['x', 'y', 'w', 'h', 'count', 'seed', 'color'],
  example: "drawAsset(ctx, 'prop.straw', { x: 560, y: 720, w: 800, h: 300, count: 22 })",
  exampleOpts: { x: 960, y: 730, w: 900, h: 280, count: 22 },
  usedBy: ['S39', 'S40'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 730 : o.y, w = o.w || 900, h = o.h || 280;
    const rng = makeRng(o.seed || 'straw'), n = o.count || 22;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const sx = x - w / 2 + rng() * w, sy = y - h / 2 + rng() * h, len = rng.range(60, 150), a = rng.range(-0.6, 0.6), bend = rng.range(-16, 16);
      ctx.strokeStyle = rng.chance(0.5) ? (o.color || '#D9B56F') : '#B98E4E'; ctx.lineWidth = rng.range(2.4, 4.2); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + Math.cos(a) * len * 0.5, sy + Math.sin(a) * len * 0.5 + bend, sx + Math.cos(a) * len, sy + Math.sin(a) * len); ctx.stroke();
      ctx.strokeStyle = 'rgba(42,27,18,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * len * 0.45, sy + Math.sin(a) * len * 0.45); ctx.lineTo(sx + Math.cos(a) * len * 0.45 + 4, sy + Math.sin(a) * len * 0.45 - 4); ctx.stroke();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.sign.forSale', name: 'FOR SALE sign post', type: 'prop',
  description: 'Bobbing timber sign post with painted FOR SALE board, nail heads and water-logged grain; stands in flood water',
  settings: ['x', 'y', 'scale', 't', 'bob', 'rot', 'text'],
  example: "drawAsset(ctx, 'prop.sign.forSale', { x: 960, y: 520, scale: 1.4, t, bob: 14 })",
  exampleOpts: { x: 960, y: 430, scale: 1.9, t: 0.6, bob: 16 },
  usedBy: ['S30'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 520 : o.y, t = o.t || 0;
    const bob = Math.sin(TAU * 0.42 * t) * (o.bob || 14);
    ctx.save(); ctx.translate(x, y + bob); ctx.rotate((o.rot || 0) + 0.05 * Math.sin(TAU * 0.31 * t)); ctx.scale(s, s);
    // post
    const pg = ctx.createLinearGradient(-12, 0, 12, 0); pg.addColorStop(0, '#7E5A36'); pg.addColorStop(0.5, '#B98E5A'); pg.addColorStop(1, '#6B4A2B');
    ctx.fillStyle = pg; ctx.fillRect(-12, 20, 24, 260); ctx.strokeStyle = '#3A2917'; ctx.lineWidth = 3; ctx.strokeRect(-12, 20, 24, 260);
    // board
    ctx.fillStyle = 'rgba(7,26,31,0.3)'; roundRect(ctx, -148, -76, 304, 104, 8); ctx.fill();
    const bg = ctx.createLinearGradient(0, -76, 0, 32); bg.addColorStop(0, PAL.parchment); bg.addColorStop(1, PAL.parchmentShade);
    ctx.fillStyle = bg; roundRect(ctx, -152, -84, 304, 104, 8); ctx.fill(); ctx.strokeStyle = '#3A2917'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#3A2917'; for (const nx of [-132, 132]) { ctx.beginPath(); ctx.arc(nx, -32, 4.5, 0, TAU); ctx.fill(); }
    drawText(ctx, o.text || 'FOR SALE', 0, -14, { font: '700 54px Inter', fill: PAL.clayDark, align: 'center', tracking: 3 });
    ctx.strokeStyle = 'rgba(58,41,23,0.35)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-142, -60 + i * 24); ctx.quadraticCurveTo(0, -66 + i * 24, 142, -60 + i * 24); ctx.stroke(); }
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.flag', name: 'Marker flag', type: 'prop',
  description: 'Small survey marker flag on a pin with cloth ripple, palette-tinted; options for label side',
  settings: ['x', 'y', 'scale', 't', 'color', 'dir', 'pin'],
  example: "drawAsset(ctx, 'prop.flag', { x: 960, y: 520, scale: 1.6, t, color: PAL.gold })",
  exampleOpts: { x: 960, y: 560, scale: 2.0, t: 0.5 },
  usedBy: ['S17', 'S40', 'S70', 'S96', 'S134'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.6 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 560 : o.y, dir = o.dir === undefined ? 1 : o.dir, t = o.t || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    if (o.pin !== false) { ctx.fillStyle = 'rgba(7,26,31,0.3)'; ctx.beginPath(); ctx.ellipse(0, 2, 16, 4, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#D8CFBA'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -96); ctx.stroke(); }
    const col = o.color || PAL.gold;
    const g = ctx.createLinearGradient(0, -96, 0, -58); g.addColorStop(0, mix(col, '#FFFFFF', 0.25)); g.addColorStop(1, mix(col, '#4E2418', 0.2));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -96); ctx.quadraticCurveTo(34, -92 + 4 * Math.sin(TAU * 0.9 * t), 68, -86 + 6 * Math.sin(TAU * 0.8 * t)); ctx.lineTo(60, -64 + 5 * Math.sin(TAU * 0.8 * t + 0.8)); ctx.quadraticCurveTo(30, -70 + 3 * Math.sin(TAU * 0.9 * t + 0.4), 0, -62); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(42,27,18,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.trashBag', name: 'Standard trash bag', type: 'prop',
  description: 'Tied black trash bag with gathered neck, crease highlights and weight bulge; volume reference for one million dead ants',
  settings: ['x', 'y', 'scale', 'seed', 'alpha'],
  example: "drawAsset(ctx, 'prop.trashBag', { x: 960, y: 760, scale: 1.4 })",
  exampleOpts: { x: 960, y: 760, scale: 2.0 },
  usedBy: ['S109'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.fillStyle = 'rgba(7,26,31,0.3)'; ctx.beginPath(); ctx.ellipse(6, 26, 110, 22, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(-34, -30, 10, 0, 0, 150); g.addColorStop(0, '#3E4E50'); g.addColorStop(0.55, '#1F2C2E'); g.addColorStop(1, '#0B1416');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-92, 20); ctx.bezierCurveTo(-120, -40, -88, -96, -30, -112); ctx.quadraticCurveTo(0, -124, 30, -112); ctx.bezierCurveTo(88, -96, 120, -40, 92, 20); ctx.bezierCurveTo(60, 42, -60, 42, -92, 20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#060C0D'; ctx.lineWidth = 3; ctx.stroke();
    // tied neck ears
    ctx.fillStyle = '#162224'; ctx.beginPath(); ctx.moveTo(-26, -110); ctx.quadraticCurveTo(-50, -150, -22, -158); ctx.quadraticCurveTo(-4, -136, -4, -116); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -110); ctx.quadraticCurveTo(50, -150, 22, -158); ctx.quadraticCurveTo(4, -136, 4, -116); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,228,0.22)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58, -78); ctx.quadraticCurveTo(-80, -28, -66, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, -96); ctx.quadraticCurveTo(64, -50, 56, 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,228,0.12)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 24, 34); ctx.quadraticCurveTo(-34 + i * 24, 14, -46 + i * 24, -4); ctx.stroke(); }
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.eggPile', name: 'Egg pile', type: 'prop',
  description: 'Cluster of eggs in a chamber depression, seeded layout with soft shadow',
  settings: ['x', 'y', 'scale', 'count', 'seed', 'spread'],
  example: "drawAsset(ctx, 'prop.eggPile', { x: 960, y: 820, scale: 1.4, count: 12 })",
  exampleOpts: { x: 960, y: 810, scale: 2.2, count: 14 },
  usedBy: ['S45', 'S104'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 820 : o.y, n = o.count || 12, rng = makeRng(o.seed || 'eggs');
    for (let i = 0; i < n; i++) {
      const ex = x + rng.range(-90, 90) * s * 0.7, ey = y + rng.range(-20, 20) * s * 0.6 + (i > n * 0.6 ? -14 * s * 0.4 : 0);
      ctx.save(); ctx.translate(ex, ey); ctx.scale(s * 0.8, s * 0.8); ctx.rotate(rng.range(-0.5, 0.5));
      const g = ctx.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, PAL.white); g.addColorStop(1, PAL.parchmentShade);
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 8, 5.2, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(PAL.inkSoft, 0.55); ctx.lineWidth = 0.8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(-2.4, -1.8, 2.4, 1, -0.3, 0, TAU); ctx.fill(); ctx.restore();
    }
  },
});
defineAsset({
  id: 'prop.petriDish', name: 'Petri dish with agar', type: 'prop',
  description: 'Glass petri dish seen from above: glass rim, condensation arcs, pale agar disc with faint speckles and shadow; fills with ants in adjacent actions',
  settings: ['x', 'y', 'r', 't', 'seed', 'agar', 'rimLabel'],
  example: "drawAsset(ctx, 'prop.petriDish', { x: 960, y: 560, r: 330, t })",
  exampleOpts: { x: 960, y: 560, r: 330, t: 0.5 },
  usedBy: ['S52', 'S53', 'S54', 'S55'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 560 : o.y, r = o.r === undefined ? 330 : o.r, t = o.t || 0, rng = makeRng(o.seed || 'dish');
    ctx.save();
    ctx.fillStyle = 'rgba(7,26,31,0.35)'; ctx.beginPath(); ctx.ellipse(x + 10, y + 16, r + 12, r + 12, 0, 0, TAU); ctx.fill();
    // glass rim
    const glass = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.2, x, y, r);
    glass.addColorStop(0, 'rgba(236,244,240,0.9)'); glass.addColorStop(0.72, 'rgba(196,208,198,0.86)'); glass.addColorStop(1, 'rgba(120,140,136,0.9)');
    ctx.fillStyle = glass; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    // agar disc
    const agar = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r * 0.9);
    agar.addColorStop(0, '#E4E8CE'); agar.addColorStop(0.65, '#C4D0B2'); agar.addColorStop(1, '#96AC96');
    ctx.fillStyle = agar; ctx.beginPath(); ctx.arc(x, y, r - 20, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(236,244,240,0.9)'; ctx.lineWidth = r * 0.03; ctx.beginPath(); ctx.arc(x, y, r - r * 0.036, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,140,136,0.85)'; ctx.lineWidth = r * 0.01; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    // condensation arcs travelling slowly around the rim
    ctx.strokeStyle = 'rgba(214,232,226,0.85)'; ctx.lineWidth = r * 0.015; ctx.lineCap = 'round';
    for (let i = 0; i < 24; i++) { const a = t * 0.1 + (i / 24) * TAU; ctx.beginPath(); ctx.arc(x, y, r - r * 0.095, a, a + TAU / 48); ctx.stroke(); }
    // agar speckles
    ctx.fillStyle = 'rgba(96,124,96,0.25)';
    for (let i = 0; i < 46; i++) { const a = rng() * TAU, d = Math.sqrt(rng()) * (r - 40); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rng.range(1, 3), 0, TAU); ctx.fill(); }
    // glass highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = r * 0.02; ctx.beginPath(); ctx.arc(x, y, r * 0.86, -2.5, -1.9); ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.sampleTube', name: 'Glass sample tube with ant', type: 'prop',
  description: 'Glass test tube lying on a field tray: cotton plug, ant specimen inside, tag label (California / Japan / Europe), shadow',
  settings: ['x', 'y', 'scale', 'rot', 'label', 't', 'antDir'],
  example: "drawAsset(ctx, 'prop.sampleTube', { x: 620, y: 600, scale: 1.5, rot: -0.12, label: 'CALIFORNIA' })",
  exampleOpts: { x: 960, y: 620, scale: 2.4, rot: -0.08, label: 'CALIFORNIA' },
  usedBy: ['S49', 'S51', 'S52'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.5 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 620 : o.y, t = o.t || 0;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot === undefined ? -0.1 : o.rot); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(7,26,31,0.3)'; ctx.beginPath(); ctx.ellipse(4, 56, 186, 26, 0, 0, TAU); ctx.fill();
    // tube glass body
    const g = ctx.createLinearGradient(0, -48, 0, 48); g.addColorStop(0, 'rgba(255,250,236,0.82)'); g.addColorStop(0.4, 'rgba(220,236,232,0.42)'); g.addColorStop(1, 'rgba(120,140,140,0.5)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-150, -46); ctx.lineTo(150, -46); ctx.quadraticCurveTo(186, -46, 186, 0); ctx.quadraticCurveTo(186, 46, 150, 46); ctx.lineTo(-150, 46); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(236,244,240,0.95)'; ctx.lineWidth = 5; ctx.stroke();
    // cotton plug at left
    ctx.fillStyle = '#EDE3CB'; roundRect(ctx, -186, -42, 44, 84, 12); ctx.fill(); ctx.strokeStyle = rgba(PAL.inkSoft, 0.4); ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-182 + i * 5, -36 + (i % 3) * 12); ctx.lineTo(-178 + i * 5, -20 + (i % 3) * 12); ctx.strokeStyle = 'rgba(74,51,36,0.3)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    // glass highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-130, -34); ctx.lineTo(140, -34); ctx.stroke();
    // specimen ant inside (rig at small scale, clipped to the tube interior)
    ctx.save(); ctx.beginPath(); ctx.rect(-140, -44, 322, 88); ctx.clip();
    const { workerRender } = require('../characters/characters');
    workerRender(ctx, { x: 10, groundY: 26, scale: 1.25, dir: o.antDir === undefined ? 1 : o.antDir, t, seed: String(o.label || 'tube'), quality: 0, bodyHeight: 26, pose: { crouch: 2, lean: 0.2, mandible: 0.1, antNear: { base: 0.9 + 0.08 * Math.sin(TAU * 0.6 * t), fun: 0.14, curl: -0.3 }, antFar: { base: 0.76, fun: 0.18, curl: -0.34 } } }, 'argentine');
    ctx.restore();
    // paper label tag under tube
    if (o.label) {
      ctx.save(); ctx.translate(30, 86); ctx.rotate(0.03);
      ctx.fillStyle = PAL.parchment; roundRect(ctx, -118, -26, 236, 52, 6); ctx.fill(); ctx.strokeStyle = PAL.clayDark; ctx.lineWidth = 3; ctx.stroke();
      drawText(ctx, o.label, 0, 10, { font: '700 28px Inter', fill: PAL.clayDeep, align: 'center', tracking: 2 });
      ctx.strokeStyle = rgba(PAL.clayDark, 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -62); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.crate', name: 'Wooden cargo crate with stencil word', type: 'prop',
  description: 'Planked shipping crate with corner straps, nail heads, grain lines and a stencil word (SUGAR / COFFEE / PRODUCE); words stay clear of walking ants',
  settings: ['x', 'y', 'w', 'h', 'word', 'rot', 'seed', 'open', 'alpha'],
  example: "drawAsset(ctx, 'prop.crate', { x: 700, y: 760, w: 360, h: 300, word: 'COFFEE' })",
  exampleOpts: { x: 960, y: 700, w: 520, h: 420, word: 'COFFEE' },
  usedBy: ['S37', 'S38', 'S39', 'S40'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 700 : o.y, w = o.w || 400, h = o.h || 320, rng = makeRng(o.seed || o.word || 'crate');
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    ctx.fillStyle = 'rgba(7,26,31,0.3)'; ctx.fillRect(-w / 2 + 14, -h / 2 + 18, w, h);
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#C79A5E'); g.addColorStop(0.5, '#A97A48'); g.addColorStop(1, '#7E5731');
    ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = '#3A2917'; ctx.lineWidth = 5; ctx.strokeRect(-w / 2, -h / 2, w, h);
    // planks
    ctx.strokeStyle = 'rgba(58,41,23,0.55)'; ctx.lineWidth = 2.5;
    const planks = Math.max(3, Math.round(h / 84));
    for (let i = 1; i < planks; i++) { const py = -h / 2 + (i * h) / planks; ctx.beginPath(); ctx.moveTo(-w / 2, py); ctx.lineTo(w / 2, py); ctx.stroke(); }
    // grain
    ctx.strokeStyle = 'rgba(58,41,23,0.25)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 18; i++) { const gx = -w / 2 + rng() * w, gy = -h / 2 + rng() * h, gl = rng.range(20, 70); ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + gl * 0.5, gy + rng.range(-4, 4), gx + gl, gy); ctx.stroke(); }
    // corner straps and nails
    ctx.fillStyle = '#3A2917';
    for (const [sx, sy] of [[-w / 2 + 18, -h / 2 + 18], [w / 2 - 18, -h / 2 + 18], [-w / 2 + 18, h / 2 - 18], [w / 2 - 18, h / 2 - 18], [-w / 2 + 18, 0], [w / 2 - 18, 0]]) { ctx.beginPath(); ctx.arc(sx, sy, 5, 0, TAU); ctx.fill(); }
    if (o.word) {
      const fs = Math.min(w * 0.2, h * 0.3);
      drawText(ctx, o.word, 0, fs * 0.3, { font: `700 ${Math.round(fs)}px Inter`, fill: 'rgba(58,41,23,0.72)', align: 'center', tracking: 5 });
    }
    if (o.open) { ctx.fillStyle = '#201812'; ctx.fillRect(-w / 2 + 14, -h / 2 + 14, w - 28, h * 0.36); }
    ctx.restore();
  },
});

/* ---------------- chamber / document props ---------------- */
defineAsset({
  id: 'prop.refuseChamber', name: 'Refuse chamber (underground)', type: 'prop',
  description: 'Cross-section refuse chamber: dark oval cavity in soil with layered dead workers and crumb debris, root edges, no live ants inside',
  settings: ['x', 'y', 'scale', 'w', 'h', 'seed', 'count'],
  example: "drawAsset(ctx, 'prop.refuseChamber', { x: 960, y: 760, scale: 1.2, count: 14 })",
  exampleOpts: { x: 960, y: 700, scale: 1.7, count: 14 },
  usedBy: ['S113', 'S114', 'S115', 'S117'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y, n = o.count || 14, rng = makeRng(o.seed || 'refuse');
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // soil shell
    const sg = ctx.createRadialGradient(0, -10, 20, 0, 0, 240); sg.addColorStop(0, '#5A3B24'); sg.addColorStop(0.7, '#3A2617'); sg.addColorStop(1, 'rgba(34,22,13,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(0, 0, 250, 150, 0, 0, TAU); ctx.fill();
    // cavity
    const g = ctx.createRadialGradient(0, -16, 10, 0, 0, 170); g.addColorStop(0, '#1B120C'); g.addColorStop(0.75, '#0B1618'); g.addColorStop(1, '#142326');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 172, 92, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(245,223,172,0.25)'; ctx.lineWidth = 3; ctx.stroke();
    // dead workers inside (curled shapes)
    const { drawFallenWorkerSmall } = require('../../rig/ant');
    for (let i = 0; i < n; i++) {
      const px = rng.range(-130, 130), py = rng.range(-40, 44);
      ctx.save(); ctx.translate(px, py); ctx.scale(0.62, 0.62); ctx.rotate(rng.range(-0.7, 0.7)); drawFallenWorkerSmall(ctx, { marks: i % 2, rot: 0 }, 1); ctx.restore();
    }
    // root edges into the chamber
    ctx.strokeStyle = 'rgba(101,132,97,0.65)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const [rx, ry, ex, ey] of [[-220, -70, -150, -30], [-190, 60, -130, 30], [210, -60, 140, -26], [190, 66, 128, 28]]) { ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo((rx + ex) / 2, ry - 20, ex, ey); ctx.stroke(); }
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.treaty', name: 'Treaty document', type: 'prop',
  description: 'Rolled parchment treaty with ribbon seal, signature lines and folded corner; used for the human-war comparison',
  settings: ['x', 'y', 'scale', 'rot', 't', 'cross'],
  example: "drawAsset(ctx, 'prop.treaty', { x: 960, y: 700, scale: 1.4, rot: -0.1 })",
  exampleOpts: { x: 960, y: 700, scale: 2.4, rot: -0.08 },
  usedBy: ['S99', 'S104', 'S144', 'S145'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 700 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(7,26,31,0.3)'; ctx.fillRect(-136, -86, 286, 190);
    const g = ctx.createLinearGradient(0, -96, 0, 96); g.addColorStop(0, PAL.white); g.addColorStop(1, PAL.parchmentShade);
    ctx.fillStyle = g; roundRect(ctx, -144, -96, 288, 192, 8); ctx.fill(); ctx.strokeStyle = '#5A4025'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = rgba(PAL.inkSoft, 0.55); ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-110, -56 + i * 22); ctx.lineTo(60, -56 + i * 22); ctx.stroke(); }
    ctx.strokeStyle = rgba(PAL.inkSoft, 0.8); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-40, 74); ctx.quadraticCurveTo(0, 52, 44, 70); ctx.stroke();
    // ribbon seal
    ctx.fillStyle = PAL.clay; ctx.beginPath(); ctx.arc(96, 52, 26, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.clayDeep; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = PAL.clayDark; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(84, 76); ctx.lineTo(76, 116); ctx.moveTo(106, 76); ctx.lineTo(114, 112); ctx.stroke();
    ctx.fillStyle = rgba(PAL.goldPale, 0.8); ctx.beginPath(); ctx.arc(96, 52, 12, 0, TAU); ctx.fill();
    if (o.cross) { ctx.strokeStyle = PAL.clayDark; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-110, -70); ctx.lineTo(110, 70); ctx.moveTo(110, -70); ctx.lineTo(-110, 70); ctx.stroke(); }
    ctx.restore();
  },
});
defineAsset({
  id: 'prop.specimenPin', name: 'Entomology specimen pin + card', type: 'prop',
  description: 'Mounting pin with a small specimen card rectangle and printed species line; card text is set by settings',
  settings: ['x', 'y', 'scale', 'rot', 'line1', 'line2'],
  example: "drawAsset(ctx, 'prop.specimenPin', { x: 960, y: 760, scale: 1.4, line1: 'Linepithema humile', line2: 'worker · 2.5 mm' })",
  exampleOpts: { x: 960, y: 720, scale: 2.2, line1: 'Linepithema humile', line2: 'worker · approx. 2.5 mm' },
  usedBy: ['S26', 'S31'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 720 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(7,26,31,0.35)'; roundRect(ctx, -150, 30, 312, 86, 6); ctx.fill();
    ctx.fillStyle = PAL.parchment; roundRect(ctx, -156, 22, 312, 86, 6); ctx.fill(); ctx.strokeStyle = PAL.clayDark; ctx.lineWidth = 3; ctx.stroke();
    drawText(ctx, o.line1 || 'Linepithema humile', 0, 56, { font: 'italic 600 26px "EB Garamond"', fill: PAL.clayDeep, align: 'center' });
    drawText(ctx, o.line2 || 'worker · approx. 2.5 mm', 0, 86, { font: '500 20px Inter', fill: PAL.inkSoft, align: 'center' });
    ctx.strokeStyle = '#D8CFBA'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -120); ctx.stroke();
    ctx.fillStyle = '#F2EAD4'; ctx.beginPath(); ctx.arc(0, 22, 7, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  },
});

defineAsset({
  id: 'prop.aphidColony', name: 'Aphid cluster on a stem', type: 'prop',
  description: 'Group of aphids feeding along a green crop stem with tiny honeydew droplets; positions seeded, readable at phone size',
  settings: ['x', 'y', 'scale', 'count', 'seed', 't', 'dir'],
  example: "drawAsset(ctx, 'prop.aphidColony', { x: 960, y: 760, scale: 1.4, count: 9 })",
  exampleOpts: { x: 960, y: 760, scale: 2.0, count: 10, t: 0.5 },
  usedBy: ['S122', 'S123', 'S124', 'S127', 'S129'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y, n = o.count || 9, rng = makeRng(o.seed || 'aphids'), t = o.t || 0;
    const { drawAsset } = require('../registry');
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = PAL.leafDark; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-240, 24); ctx.quadraticCurveTo(0, 8, 250, -18); ctx.stroke();
    ctx.strokeStyle = rgba(PAL.leafLight, 0.55); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-230, 16); ctx.quadraticCurveTo(0, 0, 240, -26); ctx.stroke();
    ctx.fillStyle = PAL.leaf; ctx.beginPath(); ctx.ellipse(140, -20, 58, 24, -0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.leafDeep; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < n; i++) {
      const ax = -170 + (i / Math.max(1, n - 1)) * 320 + rng.range(-12, 12), ay = 4 + rng.range(-14, 12);
      ctx.save(); ctx.translate(ax, ay); ctx.scale(0.62, 0.62);
      drawAsset(ctx, 'character.aphid', { x: 0, y: 0, scale: 1.0, dir: o.dir === undefined ? 1 : o.dir, t, seed: i + 1, feed: i % 2 === 0 });
      ctx.restore();
    }
    ctx.restore();
  },
});

module.exports = {};
