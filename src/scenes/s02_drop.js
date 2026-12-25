'use strict';
// M01 S02 [345,675) 5.75-11.25 s: the drop falls, breaks the puddle surface and
// the view sinks to ant height, revealing two worker files passing under the viewer.
const { PAL, rgba, mix, shade } = require('../art/palette');
const { makeRng, clamp, lerp, smoothstep, easeInOut, easeOutCubic, easeInCubic, TAU, qpoint } = require('../engine/util');
const { makeGrainTile, applyGrain } = require('../engine/draw');
const { buildPavement, grassBlade, drawSeedHusk } = require('../art/pavement');
const { AntRig } = require('../rig/ant');
const { STRIDE } = require('../rig/ant');

const W = 1920, H = 1080;
const PAD = 420; // extended art margin so the dive camera never passes the background edge

function buildLayerA(env) {
  const rng = makeRng('m01-s02-leaf-puddle-v2');
  const tracker = env.tracker;
  const layer = env.createCanvas((W + 2 * PAD) * 2, (H + 2 * PAD) * 2);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2); g.translate(PAD, PAD);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 47), 'repeat');

  // warm late-afternoon backdrop (soft horizontal bands behind the lawn)
  const sky = g.createLinearGradient(0, -PAD, 0, H + PAD);
  sky.addColorStop(0, '#0E2A2E'); sky.addColorStop(0.22, '#27423A'); sky.addColorStop(0.45, '#6B7C52');
  sky.addColorStop(0.62, '#C59155'); sky.addColorStop(0.8, '#8C5E3D'); sky.addColorStop(1, '#3D2E24');
  g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  const sun = g.createRadialGradient(1420, 320, 20, 1420, 320, 740);
  sun.addColorStop(0, 'rgba(255,232,180,0.92)'); sun.addColorStop(0.25, 'rgba(255,190,95,0.45)'); sun.addColorStop(1, 'rgba(255,190,95,0)');
  g.fillStyle = sun; g.fillRect(-PAD, -PAD, W + 2 * PAD, 800 + PAD);

  // blurred fence slats in the far background (bg: fence_slats)
  for (let i = -4; i < 20; i++) {
    const fx = i * 142 - 40 + rng.range(-8, 8);
    g.fillStyle = mix('#6A4A32', PAL.parchmentShade, 0.22 + 0.12 * Math.sin(i));
    g.fillRect(fx, 150 + ((i + 300) % 3) * 6, 112, 360);
    g.fillStyle = 'rgba(7,26,31,0.30)'; g.fillRect(fx + 92, 150 + (i % 3) * 6, 20, 360);
    tracker.add('bg', 'fence_slats');
  }
  const haze = g.createLinearGradient(0, 120, 0, 520);
  haze.addColorStop(0, 'rgba(255,206,130,0.10)'); haze.addColorStop(0.7, 'rgba(255,196,110,0.36)'); haze.addColorStop(1, 'rgba(255,196,110,0.06)');
  g.fillStyle = haze; g.fillRect(0, 120, W, 420);
  // hedge leaves top corners (bg: hedge_leaves)
  for (let i = 0; i < 22; i++) {
    const side = i % 2;
    const hx = side ? 1940 - rng.range(0, 480) : rng.range(-30, 480), hy = rng.range(-10, 130);
    const lw = rng.range(34, 64), lh = rng.range(13, 24);
    g.save(); g.translate(hx, hy); g.rotate(rng.range(-1.1, 1.1));
    g.fillStyle = mix(PAL.petrolDeep, PAL.leafDark, rng.range(0.25, 0.85));
    g.beginPath(); g.moveTo(-lw / 2, 0); g.quadraticCurveTo(0, -lh, lw / 2, 0); g.quadraticCurveTo(0, lh, -lw / 2, 0); g.fill();
    g.strokeStyle = rgba(PAL.leafLight, 0.28); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-lw / 2 + 3, 0); g.lineTo(lw / 2 - 3, 0); g.stroke();
    g.restore();
    tracker.add('bg', 'hedge_leaves');
  }
  // rear grass blades (bg: grass_blades)
  const cols = ['#7F9560', '#8EA168', '#5E7A53', '#A0A56C', '#4E6A50'];
  for (let i = 0; i < 62; i++) {
    const x = -PAD + 30 + (i / 61) * (1860 + 2 * PAD) + rng.range(-18, 18);
    const y = 560 + rng.range(-10, 40);
    const len = rng.range(130, 330) * (i % 6 === 0 ? 1.3 : 1);
    const col = cols[i % cols.length];
    grassBlade(g, x, y, len, rng.range(7, 15), rng.range(-0.42, 0.42), rng.range(-0.3, 0.3), col, shade(col, 0.18), rgba(PAL.goldPale, 0.32));
    tracker.add('bg', 'grass_blades');
  }
  // clover (bg: clover_leaflets)
  for (let c = 0; c < 4; c++) {
    const cx = 220 + c * 430 + rng.range(-50, 50), cy = 600 + rng.range(-20, 30);
    for (let k = 0; k < 4; k++) {
      const a = -1.57 + (k - 1.5) * 0.8, r = rng.range(26, 40);
      g.save(); g.translate(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.35); g.rotate(a + Math.PI / 2);
      g.fillStyle = mix('#3F5C43', '#658461', 0.35 + 0.12 * k);
      g.beginPath(); g.ellipse(0, 0, r * 0.6, r * 0.46, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(PAL.leafLight, 0.35); g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, r * 0.28); g.lineTo(0, -r * 0.3); g.stroke();
      g.restore();
      tracker.add('bg', 'clover_leaflets');
    }
  }
  // grass plumes (bg: grass_plumes)
  for (let i = 0; i < 12; i++) {
    const x = 90 + i * 150 + rng.range(-30, 30), y = 566 + rng.range(-8, 10), len = rng.range(170, 300);
    const top = x + rng.range(-44, 44), ty = y - len;
    g.strokeStyle = rgba('#C9B57A', 0.62); g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (top - x) * 0.4, y - len * 0.6, top, ty); g.stroke();
    for (let k = 0; k < 7; k++) {
      const t = k / 7, px = lerp(x, top, 0.35 + t * 0.65), py = lerp(y, ty, 0.42 + t * 0.58);
      g.strokeStyle = rgba('#EFD69B', 0.62); g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + (k % 2 ? 13 : -13), py - 13); g.stroke();
    }
    tracker.add('bg', 'grass_plumes');
  }

  // ground / mud bank
  const mud = g.createLinearGradient(0, 600, 0, H);
  mud.addColorStop(0, '#6A5A3E'); mud.addColorStop(0.4, '#55432F'); mud.addColorStop(1, '#261C16');
  g.fillStyle = mud; g.fillRect(-PAD, 590, W + 2 * PAD, H - 590 + PAD);

  // puddle: big ellipse dominating lower half
  const pcx = 930, pcy = 880, prx = 960, pry = 250;
  g.fillStyle = 'rgba(7,26,31,0.5)'; g.beginPath(); g.ellipse(pcx, pcy + 18, prx + 26, pry + 18, -0.01, 0, TAU); g.fill();
  const wg = g.createRadialGradient(pcx - 180, pcy - 70, 40, pcx, pcy, prx);
  wg.addColorStop(0, '#2F626C'); wg.addColorStop(0.35, '#1B4852'); wg.addColorStop(0.72, '#0F3039'); wg.addColorStop(1, '#071A1F');
  g.fillStyle = wg; g.beginPath(); g.ellipse(pcx, pcy, prx, pry, -0.01, 0, TAU); g.fill();
  // reflected sky glow and grass reflections
  g.save(); g.beginPath(); g.ellipse(pcx, pcy, prx, pry, -0.01, 0, TAU); g.clip();
  const rg = g.createRadialGradient(1420, pcy - 60, 20, 1420, pcy - 60, 520);
  rg.addColorStop(0, 'rgba(255,214,140,0.50)'); rg.addColorStop(0.4, 'rgba(255,180,90,0.18)'); rg.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = rg; g.fillRect(400, 600, 1200, 520);
  for (let i = 0; i < 16; i++) {
    const rx = 120 + i * 110 + rng.range(-30, 30);
    g.strokeStyle = rgba(i % 2 ? '#9DB07A' : '#35594C', rng.range(0.10, 0.24)); g.lineWidth = rng.range(8, 22);
    g.beginPath(); g.moveTo(rx, pcy - 200); g.quadraticCurveTo(rx + rng.range(-40, 40), pcy, rx + rng.range(-60, 60), pcy + 200); g.stroke();
  }
  // horizontal glints
  for (let i = 0; i < 18; i++) {
    const gx = 300 + rng.range(0, 1300), gy = pcy - 140 + rng.range(0, 280);
    g.strokeStyle = rgba(PAL.goldPale, rng.range(0.12, 0.4)); g.lineWidth = rng.range(2, 5); g.lineCap = 'round';
    g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + rng.range(30, 110), gy + rng.range(-4, 4)); g.stroke();
  }
  g.restore();
  // wet rim
  g.strokeStyle = rgba(PAL.clayDeep, 0.75); g.lineWidth = 10; g.beginPath(); g.ellipse(pcx, pcy + 3, prx, pry, -0.01, 0, TAU); g.stroke();
  g.strokeStyle = rgba(PAL.goldPale, 0.30); g.lineWidth = 3; g.beginPath(); g.ellipse(pcx, pcy - 4, prx - 6, pry - 4, -0.01, Math.PI * 1.06, Math.PI * 1.94); g.stroke();

  // puddle bank: gravel chips & seed husks (fg families)
  for (let i = 0; i < 22; i++) {
    const a = Math.PI + (i / 21) * Math.PI * 0.5; // left/lower bank
    const bx = pcx + Math.cos(a) * (prx + 30) + rng.range(-60, 60);
    const by = pcy + Math.sin(a) * (pry + 12) + rng.range(0, 70);
    if (bx < 0 || bx > W || by > H) continue;
    const sz = rng.range(10, 26);
    const cg = g.createLinearGradient(bx, by - sz, bx, by + sz);
    cg.addColorStop(0, mix(PAL.parchmentDim, PAL.clayLight, rng.range(0.1, 1))); cg.addColorStop(1, PAL.clayDeep);
    g.fillStyle = cg;
    g.beginPath(); g.moveTo(bx - sz, by + 4); g.lineTo(bx - sz * 0.4, by - sz * 0.55); g.lineTo(bx + sz * 0.45, by - sz * 0.45); g.lineTo(bx + sz, by + 3); g.lineTo(bx + sz * 0.3, by + sz * 0.42); g.closePath(); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 1.5; g.stroke();
    tracker.add('fg', 'gravel_chips');
  }
  for (let i = 0; i < 12; i++) {
    const hx = rng.range(40, 1880), hy = rng.range(1010, 1070);
    drawSeedHusk(g, hx, hy, rng.range(14, 24), rng.range(-0.5, 0.5), rng);
    tracker.add('fg', 'seed_husks');
  }

  // foreground grass framing (fg: foreground_grass)
  const fgb = [[-20, 1100, 520, 46, 0.14, -0.08], [80, 1110, 380, 34, 0.2, -0.18], [1920, 1110, 540, 48, -0.14, 0.08], [1820, 1110, 420, 36, -0.2, 0.16], [1740, 1110, 300, 28, -0.22, 0.44], [-10, 880, 380, 34, 0.16, -0.06], [1930, 880, 380, 32, -0.12, 0.26]];
  for (const b of fgb) {
    const col = b[2] > 400 ? '#102828' : '#1A382F';
    grassBlade(g, b[0], b[1], b[2], b[3], b[4], b[5], col, mix(col, PAL.leaf, 0.4), rgba(PAL.goldPale, 0.22));
    tracker.add('fg', 'foreground_grass');
  }
  // root fibres (fg: root_fibres)
  for (let i = 0; i < 12; i++) {
    const x0 = 40 + i * 160 + rng.range(-30, 30), y0 = 1090;
    g.strokeStyle = rgba(i % 2 ? PAL.parchmentDim : PAL.clayLight, rng.range(0.25, 0.5)); g.lineWidth = rng.range(1.4, 3.0); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0);
    g.bezierCurveTo(x0 + rng.range(-30, 30), y0 - 40, x0 + rng.range(-60, 60), y0 - 70, x0 + rng.range(-80, 80), y0 - 100 - rng.range(0, 30)); g.stroke();
    tracker.add('fg', 'root_fibres');
  }

  // ---------- hero leaf entering from upper-right, tip above puddle ----------
  const leafBase = [1990, 60], leafMid = [1300, 120], leafTip = [760, 430];
  function leafEdge(u, side) {
    const p = qpoint(leafBase, leafMid, leafTip, u);
    const p2 = qpoint(leafBase, leafMid, leafTip, Math.min(1, u + 0.01));
    const ang = Math.atan2(p2[1] - p[1], p2[0] - p[0]) + Math.PI / 2;
    const w = 96 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.8) * (0.3 + 0.7 * Math.min(1, u * 5));
    return [p[0] + Math.cos(ang) * w * side, p[1] + Math.sin(ang) * w * side];
  }
  const left = [], right = [];
  for (let i = 0; i <= 36; i++) { left.push(leafEdge(i / 36, -1)); right.push(leafEdge(i / 36, 1)); }
  const lg = g.createLinearGradient(1900, 60, 800, 420);
  lg.addColorStop(0, '#2E4B3A'); lg.addColorStop(0.4, '#658461'); lg.addColorStop(0.8, '#8FA264'); lg.addColorStop(1, '#B3AF6C');
  g.beginPath(); g.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) g.lineTo(left[i][0], left[i][1]);
  for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
  g.closePath(); g.fillStyle = lg; g.fill();
  g.save(); g.strokeStyle = 'rgba(18,9,6,0.5)'; g.lineWidth = 2; g.stroke(); g.clip();
  // veins
  for (let i = 0; i < 28; i++) {
    const u = 0.08 + (i / 28) * 0.86, side = i % 2 ? 1 : -1;
    const p = qpoint(leafBase, leafMid, leafTip, u), e = leafEdge(u + 0.05, side);
    g.strokeStyle = rgba('#E1DCA2', rng.range(0.3, 0.62)); g.lineWidth = i % 6 === 0 ? 2.6 : 1.7;
    g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(lerp(p[0], e[0], 0.45), lerp(p[1], e[1], 0.6) - 10, e[0], e[1]); g.stroke();
    tracker.add('fg', 'leaf_veins');
  }
  g.restore();
  // central vein
  g.strokeStyle = rgba('#D8D49A', 0.85); g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(leafBase[0], leafBase[1]); g.quadraticCurveTo(leafMid[0], leafMid[1], leafTip[0], leafTip[1]); g.stroke();
  // rim teeth
  for (let i = 0; i < 20; i++) {
    const u = 0.1 + (i / 20) * 0.84, side = i % 2 ? 1 : -1;
    const e = leafEdge(u, side), p = qpoint(leafBase, leafMid, leafTip, u + 0.02);
    g.strokeStyle = rgba(PAL.leafDeep, 0.6); g.lineWidth = 2;
    g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(lerp(e[0], p[0], 0.18) + side * 12, lerp(e[1], p[1], 0.18) + 6); g.stroke();
    tracker.add('fg', 'leaf_rim_teeth');
  }
  // dew beads on the leaf (fg: dew_beads)
  for (let i = 0; i < 14; i++) {
    const u = rng.range(0.2, 0.9), side = i % 2 ? 1 : -1;
    const p = qpoint(leafBase, leafMid, leafTip, u), e = leafEdge(u, side * 0.6);
    const dx = lerp(p[0], e[0], rng.range(0.2, 0.8)), dy = lerp(p[1], e[1], rng.range(0.2, 0.8)), r = rng.range(3, 8);
    const dg = g.createRadialGradient(dx - r * 0.3, dy - r * 0.35, r * 0.1, dx, dy, r);
    dg.addColorStop(0, 'rgba(255,246,228,0.95)'); dg.addColorStop(0.5, 'rgba(255,224,160,0.55)'); dg.addColorStop(1, 'rgba(255,188,83,0.20)');
    g.fillStyle = dg; g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(dx - r * 0.35, dy - r * 0.4, r * 0.3, 0, TAU); g.fill();
    tracker.add('fg', 'dew_beads');
  }
  // hose hint at far top-left (ties the yard motif)
  g.strokeStyle = '#B98636'; g.lineWidth = 38; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-30, 300); g.quadraticCurveTo(240, 360, 520, 300); g.stroke();
  g.strokeStyle = rgba(PAL.goldPale, 0.5); g.lineWidth = 6;
  g.beginPath(); g.moveTo(-30, 286); g.quadraticCurveTo(240, 346, 520, 286); g.stroke();

  applyGrain(g, grain, W + 2 * PAD, H + 2 * PAD, 0.5, 'soft-light');
  const vg = g.createRadialGradient(W * 0.48, H * 0.55, H * 0.3, W * 0.48, H * 0.55, H * 1.05);
  vg.addColorStop(0, 'rgba(7,26,31,0)'); vg.addColorStop(1, 'rgba(7,26,31,0.44)');
  g.fillStyle = vg; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.restore();
  return { layer, pad: PAD, leafBase, leafMid, leafTip, puddle: { x: pcx, y: pcy, rx: prx, ry: pry } };
}

function build(env) {
  const t0 = env.startTime || 5.75;
  const layerA = buildLayerA(env);
  // ant-height wet pavement (uses the same tracker)
  const pav = buildPavement(env, {
    seed: 'm01-s02-pavement-wet', wet: true, horizonY: 420, sunX: 430,
    crack: [[-40, 880], [260, 846], [540, 816], [820, 800], [1100, 792], [1380, 772], [1660, 742], [1960, 716]],
  });
  const layerB = pav.layer;

  // worker files under the viewer at reveal
  const rigs = {
    a1: new AntRig(101), a2: new AntRig(102), a3: new AntRig(103), a4: new AntRig(104), a5: new AntRig(105),
    b1: new AntRig(111), b2: new AntRig(112), b3: new AntRig(113), b4: new AntRig(114), b5: new AntRig(115),
  };
  // file A (upper trail, walking right), file B (lower trail, walking left)
  const fileA = [
    { rig: rigs.a1, x0: 120, y: 730, s: 1.18, v: 62, carry: null },
    { rig: rigs.a2, x0: 420, y: 724, s: 1.26, v: 58, carry: { type: 'husk' } },
    { rig: rigs.a3, x0: 760, y: 732, s: 1.12, v: 60, carry: null },
    { rig: rigs.a4, x0: 1080, y: 726, s: 1.28, v: 56, carry: null },
    { rig: rigs.a5, x0: 1420, y: 732, s: 1.14, v: 60, carry: { type: 'husk' } },
  ];
  const fileB = [
    { rig: rigs.b1, x0: 1800, y: 806, s: 1.36, v: -58, carry: null },
    { rig: rigs.b2, x0: 1480, y: 800, s: 1.2, v: -54, carry: null },
    { rig: rigs.b3, x0: 1140, y: 808, s: 1.3, v: -60, carry: { type: 'husk' } },
    { rig: rigs.b4, x0: 800, y: 802, s: 1.22, v: -56, carry: null },
    { rig: rigs.b5, x0: 460, y: 810, s: 1.34, v: -62, carry: null },
  ];
  // lead pair that turns to face each other at the end (sets up S03 clash)
  const leadA = { rig: new AntRig(131), x0: 600, y: 736, s: 1.5, v: 66 };
  const leadB = { rig: new AntRig(132), x0: 1340, y: 800, s: 1.5, v: -66 };
  // phase timeline (absolute seconds, resting on the global clock)
  // get t0 from env.startTime if provided
  const T = { hold: t0 + 0.2, impact: t0 + 0.78, dive: t0 + 1.3, wipeMid: t0 + 2.0, onB: t0 + 2.55, settle: t0 + 3.9 };

  function leafDropPoint(u) {
    const p = qpoint(layerA.leafBase, layerA.leafMid, layerA.leafTip, u);
    const p2 = qpoint(layerA.leafBase, layerA.leafMid, layerA.leafTip, Math.min(1, u + 0.01));
    return { x: p[0], y: p[1], ang: Math.atan2(p2[1] - p[1], p2[0] - p[0]) };
  }
  const tip = { x: layerA.leafTip[0] - 6, y: layerA.leafTip[1] - 10 };
  const impactX = 900, impactY = 872;

  function drawDropShape(ctx, x, y, r, stretch, t, alpha = 1) {
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y);
    const rr = r;
    // shadow/caustic on water or leaf below
    const dg = ctx.createRadialGradient(-rr * 0.35, -rr * 0.42, rr * 0.08, 0, 0, rr * 1.15);
    dg.addColorStop(0, 'rgba(255,250,238,0.96)');
    dg.addColorStop(0.28, 'rgba(255,224,160,0.68)');
    dg.addColorStop(0.62, 'rgba(150,190,180,0.42)');
    dg.addColorStop(0.88, 'rgba(30,74,84,0.72)');
    dg.addColorStop(1, 'rgba(13,41,48,0.88)');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.86 / Math.sqrt(stretch), rr * 1.12 * Math.sqrt(stretch), 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.ellipse(-rr * 0.32, -rr * 0.46 * Math.sqrt(stretch), rr * 0.2, rr * 0.11, -0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,228,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.84 / Math.sqrt(stretch), rr * 1.1 * Math.sqrt(stretch), 0, Math.PI * 1.02, Math.PI * 1.62); ctx.stroke();
    ctx.restore();
  }

  function draw(ctx, t, frame) {
    // local timeline from 5.75
    const lt = t - t0; // 0..5.5
    const dtFall = (t - T.hold) / (T.impact - T.hold);
    ctx.save();
    // ---------- Phase A ----------
    const aVisible = t < T.onB + 0.35;
    if (aVisible) {
      const alphaA = 1 - smoothstep(T.onB - 0.55, T.onB + 0.15, t);
      ctx.save();
      ctx.globalAlpha = alphaA;
      // camera follows the drop down into the puddle
      const dive = smoothstep(T.hold + 0.15, T.dive + 0.6, t);
      const zoom = 1 + 0.28 * easeInOut(dive);
      const px = lerp(960, impactX + 60, easeInOut(dive)), py = lerp(520, impactY - 20, easeInOut(dive));
      ctx.translate(960, 540);
      ctx.scale(zoom, zoom);
      ctx.translate(-px, -py);
      ctx.drawImage(layerA.layer, -layerA.pad, -layerA.pad, W + 2 * layerA.pad, H + 2 * layerA.pad);

      // shimmering leaf tip sway (responsive environment)
      const sway = Math.sin(TAU * 0.32 * t) * 0.012;

      // drop: hangs at tip, detaches, falls, impacts
      if (t < T.impact) {
        let dx, dy, stretch = 1, dr = 26;
        if (dtFall <= 0) {
          const u = 0.94 + 0.055 * smoothstep(t0 - 0.2, T.hold + 0.05, t);
          const p = leafDropPoint(u);
          dx = p.x - 6; dy = p.y + 14; stretch = 1 + 0.28 * smoothstep(T.hold - 0.25, T.hold, t);
        } else {
          const f = clamp(dtFall, 0, 1);
          dx = lerp(tip.x, impactX, f); dy = lerp(tip.y, impactY, easeInCubic(f));
          stretch = 1 + 1.2 * f; dr = 25;
          // tiny detached beads trailing the drop
          for (let k = 1; k <= 3; k++) {
            const fk = clamp(f - k * 0.06, 0, 1);
            const bx = lerp(tip.x, impactX, fk), by = lerp(tip.y, impactY, easeInCubic(fk));
            drawDropShape(ctx, bx + (k % 2 ? 3 : -2), by - 8 - k * 6, 6 - k, 1.2, t, 0.8 - k * 0.18);
          }
        }
        drawDropShape(ctx, dx, dy, dr, stretch, t, 1);
      }
      // splash & ripples after impact
      if (t >= T.impact) {
        const rt = t - T.impact;
        // ripple rings on water surface
        for (let k = 0; k < 4; k++) {
          const ph = (rt * 0.85 + k * 0.27) % 1;
          const r = 20 + ph * 360;
          ctx.strokeStyle = `rgba(255,232,180,${(1 - ph) * 0.55})`; ctx.lineWidth = 5 - k * 0.8;
          ctx.beginPath(); ctx.ellipse(impactX, impactY, r, r * 0.26, 0, 0, TAU); ctx.stroke();
          ctx.strokeStyle = `rgba(111,215,217,${(1 - ph) * 0.20})`; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.ellipse(impactX, impactY, r * 0.9, r * 0.22, 0, 0, TAU); ctx.stroke();
        }
        // crown splash droplets
        const st = clamp((t - T.impact) / 0.55, 0, 1);
        if (st < 1) {
          for (let k = 0; k < 11; k++) {
            const a = -Math.PI * 0.05 - (k / 10) * Math.PI * 0.9;
            const v = 140 + (k % 3) * 62;
            const px2 = impactX + Math.cos(a) * v * st * 1.9;
            const py2 = impactY + Math.sin(a) * v * st * 1.5 + 380 * st * st;
            const rr = (1 - st * 0.5) * (5 + (k % 3) * 2);
            drawDropShape(ctx, px2, py2, rr, 1.1, t, 1 - st * 0.55);
          }
          // crown sheet
          ctx.fillStyle = `rgba(255,232,180,${0.5 * (1 - st)})`;
          ctx.beginPath(); ctx.ellipse(impactX, impactY - 6, 36 + st * 46, 16 + st * 24, 0, Math.PI, TAU); ctx.fill();
        }
      }

      // full-frame water ripple overlay during the dive (transition into the ground world)
      const wipe = smoothstep(T.dive, T.onB + 0.1, t);
      if (wipe > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(255,236,196,${(1 - wipe) * 0.35})`; ctx.lineWidth = 3;
        for (let k = 0; k < 6; k++) {
          const r = ((t * 220 + k * 140) % 1100);
          ctx.beginPath(); ctx.arc(960, 560, r, 0, TAU); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // ---------- Phase B: ant-height wet pavement ----------
    if (t >= T.onB - 0.55) {
      const alphaB = smoothstep(T.onB - 0.55, T.onB + 0.15, t);
      ctx.save();
      ctx.globalAlpha = alphaB;
      // camera drops from a slightly raised view to the low ant-height view
      const settle = easeInOut(clamp((t - (T.onB - 0.2)) / (T.settle - T.onB + 0.2), 0, 1));
      const zoomB = lerp(1.20, 1.0, settle);
      const camY = lerp(-74, 0, settle);
      ctx.translate(960, 540); ctx.scale(zoomB, zoomB); ctx.translate(-960, -540 - camY);
      ctx.drawImage(layerB, 0, 0, W, H);

      // subtle underwater caustic glints fading out
      if (t < T.settle + 0.4) {
        const ca = 1 - smoothstep(T.onB + 0.2, T.settle + 0.4, t);
        ctx.save(); ctx.globalAlpha *= 0.35 * ca;
        for (let k = 0; k < 5; k++) {
          const r = ((t * 160 + k * 170) % 900);
          ctx.strokeStyle = rgba(PAL.goldPale, 0.55); ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.ellipse(900, 760, r, r * 0.24, 0, 0, TAU); ctx.stroke();
        }
        ctx.restore();
      }

      // draw files
      const tBase = 8.2; // both files are in place when the reveal begins
      const drawWorker = (w, dist, x, y, dir, opts = {}) => {
        const walk = 1;
        w.rig.draw(ctx, {
          x, groundY: y, scale: w.s, dir, t, dist, quality: w.s > 1.4 ? 0 : (w.s > 1.0 ? 1 : 2),
          bodyHeight: 33 * w.s, shadow: true, carry: opts.carry || null,
          pose: opts.pose || { crouch: 1.5, bob: 0.9 * Math.sin(TAU * 2 * (dist / STRIDE) + w.rig.phase) },
        });
      };
      // file A
      for (const w of fileA) {
        const dist = Math.abs(w.v) * (t - tBase + 4) / w.s;
        const x = w.x0 + w.v * (t - tBase) + 130 * 0; // keep visible: slow flow
        if (x < -120 || x > 2060) continue;
        drawWorker(w, dist, x, w.y, 1, { carry: w.carry });
      }
      // file B
      for (const w of fileB) {
        const dist = Math.abs(w.v) * (t - tBase + 4) / w.s;
        const x = w.x0 + w.v * (t - tBase);
        if (x < -120 || x > 2060) continue;
        drawWorker(w, dist, x, w.y, -1, { carry: w.carry });
      }
      // lead pair approaches and squares up to the other at the end (no contact yet)
      const ltEnd = t - 10.4;
      const approach = smoothstep(10.4, 11.35, t);
      const lx1 = 600 + 66 * (t - 10.4); // walks right toward centre
      const lx2 = 1340 - 66 * (t - 10.4); // walks left toward centre
      const d1 = 40 * (t - 8.0) / 1.5, d2 = 40 * (t - 8.0) / 1.5;
      const brace = smoothstep(11.0, 11.35, t);
      const look = smoothstep(10.85, 11.25, t);
      drawWorker(leadA, d1, lx1, 736, 1, { pose: { crouch: 1.5 + brace * 2, headTilt: 0.08 * look, mandible: 0.12 * brace, antNear: { base: 0.95 + 0.1 * look, fun: 0.18, curl: -0.2 }, antFar: { base: 0.8, fun: 0.3, curl: -0.3 } } });
      drawWorker(leadB, d2, lx2, 800, -1, { pose: { crouch: 1.5 + brace * 2, headTilt: 0.08 * look, mandible: 0.12 * brace, antNear: { base: 0.95 + 0.1 * look, fun: 0.18, curl: -0.2 }, antFar: { base: 0.8, fun: 0.3, curl: -0.3 } } });

      // water shimmer on ground (wet glints)
      for (let k = 0; k < 7; k++) {
        const gx = 160 + k * 250 + 30 * Math.sin(t * 0.8 + k), gy = 706 + (k % 3) * 36;
        const a = 0.10 + 0.08 * Math.sin(TAU * 0.5 * t + k * 1.4);
        if (a > 0) { ctx.fillStyle = `rgba(255,236,196,${a})`; ctx.beginPath(); ctx.ellipse(gx, gy, 46, 4, 0, 0, TAU); ctx.fill(); }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  return { id: 'S02', layer: layerB, layerA: layerA.layer, draw, summary: () => env.tracker.summary() };
}

module.exports = { build };
