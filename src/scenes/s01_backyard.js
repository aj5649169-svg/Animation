'use strict';
// M01 S01 [0,345): backyard at garden-hose height, peaceful afternoon.
// The dew drop slides down the hero blade; two worker lines are still hidden below.
const { PAL, rgba, mix, shade } = require('../art/palette');
const { makeRng, clamp, lerp, smoothstep, easeInOut, TAU, radians, qpoint, cpoint } = require('../engine/util');
const { makeGrainTile, applyGrain, softEllipse } = require('../engine/draw');

const W = 1920, H = 1080;

function blade(ctx, x, y, len, width, bend, ang, fill, edge, hi) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  const tipX = bend * len * 0.45, tipY = -len;
  const cx = bend * len * 0.55, cy = -len * 0.55;
  ctx.beginPath();
  ctx.moveTo(-width / 2, 0);
  ctx.quadraticCurveTo(cx - width * 0.45, cy, tipX, tipY);
  ctx.quadraticCurveTo(cx + width * 0.55, cy, width / 2, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, bend * len * 0.3, -len);
  g.addColorStop(0, fill); g.addColorStop(1, edge);
  ctx.fillStyle = g; ctx.fill();
  if (hi) {
    ctx.strokeStyle = hi; ctx.lineWidth = Math.max(1, width * 0.09); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(cx * 0.96, cy, tipX * 0.98, tipY * 0.98); ctx.stroke();
  }
  ctx.restore();
}

function build(env) {
  const rng = makeRng('m01-s01-backyard-v3');
  const tracker = env.tracker;
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 31), 'repeat');

  // ---------- sky / backdrop ----------
  const sky = g.createLinearGradient(0, 0, 0, 760);
  sky.addColorStop(0, '#0A2228');
  sky.addColorStop(0.28, '#173A3B');
  sky.addColorStop(0.55, '#3F5B48');
  sky.addColorStop(0.78, '#B98A4F');
  sky.addColorStop(1, '#F2C777');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // warm low sun glow in upper-right gap
  const glow = g.createRadialGradient(1450, 300, 30, 1450, 300, 760);
  glow.addColorStop(0, 'rgba(255,224,160,0.95)');
  glow.addColorStop(0.25, 'rgba(255,188,83,0.55)');
  glow.addColorStop(0.6, 'rgba(255,170,70,0.16)');
  glow.addColorStop(1, 'rgba(255,170,70,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, 900);

  // distant tree line behind fence (bg)
  g.fillStyle = rgba(PAL.petrolDeep, 0.75);
  for (let i = 0; i < 9; i++) {
    const cx = 120 + i * 230 + rng.range(-30, 30), cy = 250 + rng.range(-30, 30), r = rng.range(90, 160);
    g.beginPath(); g.ellipse(cx, cy, r, r * 0.62, 0, 0, TAU); g.fill();
  }
  // fence: vertical boards (bg family: fence_boards)
  g.fillStyle = rgba(PAL.petrolDeep, 0.9); g.fillRect(0, 300, W, 380);
  const boardW = 98;
  for (let i = 0; i < 22; i++) {
    const x = -10 + i * boardW;
    const shadeT = 0.25 + 0.22 * Math.sin(i * 1.7) + rng.range(-0.05, 0.05);
    g.fillStyle = mix('#6E4A2E', PAL.parchmentShade, shadeT);
    g.fillRect(x, 286 + (i % 3) * 6, boardW - 8, 390);
    // shadow side
    const pg = g.createLinearGradient(x, 0, x + boardW, 0);
    pg.addColorStop(0, 'rgba(7,26,31,0.30)'); pg.addColorStop(0.5, 'rgba(7,26,31,0)'); pg.addColorStop(0.9, 'rgba(7,26,31,0.28)');
    g.fillStyle = pg; g.fillRect(x, 286 + (i % 3) * 6, boardW - 8, 390);
    // wood grain engraved
    g.strokeStyle = rgba(PAL.clayDeep, 0.28); g.lineWidth = 1.4;
    for (let k = 0; k < 3; k++) {
      const gx = x + 16 + k * 22 + rng.range(-4, 4);
      g.beginPath(); g.moveTo(gx, 300); g.quadraticCurveTo(gx + rng.range(-8, 8), 480, gx + rng.range(-5, 5), 668); g.stroke();
    }
    // nails
    g.fillStyle = rgba(PAL.petrolDeep, 0.7);
    g.beginPath(); g.arc(x + 22, 340, 3.4, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + 22, 620, 3.4, 0, TAU); g.fill();
    if (x > -10 && x < W) tracker.add('bg', 'fence_boards');
  }
  // fence rail shadow
  g.fillStyle = rgba(PAL.petrol, 0.5); g.fillRect(0, 470, W, 26);
  // haze over fence (distance)
  const haze = g.createLinearGradient(0, 280, 0, 720);
  haze.addColorStop(0, 'rgba(255,200,120,0.10)'); haze.addColorStop(0.6, 'rgba(255,200,120,0.30)'); haze.addColorStop(1, 'rgba(255,200,120,0.05)');
  g.fillStyle = haze; g.fillRect(0, 280, W, 460);

  // hedge canopy along the top and upper-left (bg: hedge_leaves)
  const hedgeColors = ['#16342C', '#1E4234', '#2C5238', '#3D5643', '#22463A'];
  let hedgeCount = 0;
  for (let i = 0; i < 46; i++) {
    const hx = (i * 53 + rng.range(-20, 20)) % 1920, hy = 40 + Math.sin(i * 0.9) * 42 + rng.range(-26, 30);
    const lw = rng.range(34, 62), lh = rng.range(16, 28), a = rng.range(-0.9, 0.5);
    if (hx > 1280 && hy > 90) continue; // keep the sun gap open for the hero leaf/drop
    g.save(); g.translate(hx, hy); g.rotate(a);
    g.fillStyle = hedgeColors[i % hedgeColors.length];
    g.beginPath(); g.moveTo(-lw / 2, 0); g.quadraticCurveTo(0, -lh, lw / 2, 0); g.quadraticCurveTo(0, lh, -lw / 2, 0); g.fill();
    g.strokeStyle = rgba(PAL.leafLight, 0.25); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-lw / 2 + 4, 0); g.lineTo(lw / 2 - 4, 0); g.stroke();
    g.restore();
    hedgeCount++; tracker.add('bg', 'hedge_leaves');
  }

  // ---------- lawn ----------
  const lawn = g.createLinearGradient(0, 590, 0, 1080);
  lawn.addColorStop(0, '#7E8A5A');
  lawn.addColorStop(0.22, '#657E56');
  lawn.addColorStop(0.55, '#4F6A4A');
  lawn.addColorStop(1, '#31493A');
  g.beginPath();
  g.moveTo(0, 640); g.quadraticCurveTo(520, 600, 980, 628); g.quadraticCurveTo(1500, 655, 1920, 616);
  g.lineTo(1920, 1080); g.lineTo(0, 1080); g.closePath();
  g.fillStyle = lawn; g.fill();
  // warm light swath across the lawn
  const swath = g.createLinearGradient(900, 620, 1500, 1050);
  swath.addColorStop(0, 'rgba(255,196,100,0)'); swath.addColorStop(0.45, 'rgba(255,196,100,0.30)'); swath.addColorStop(1, 'rgba(255,196,100,0.04)');
  g.fillStyle = swath; g.fillRect(0, 600, W, 480);

  // far grass blades (bg: grass_blades_bg) — soft, light, hazy
  const bgBladeCols = ['#7F9560', '#8EA168', '#5E7A53', '#A0A56C', '#4E6A50'];
  for (let i = 0; i < 62; i++) {
    const x = 20 + (i / 61) * 1880 + rng.range(-16, 16);
    const y = 632 + rng.range(-14, 26) + Math.sin(i * 1.3) * 8;
    const len = rng.range(90, 240) * (i % 5 === 0 ? 1.25 : 1);
    const bend = rng.range(-0.45, 0.45);
    const col = bgBladeCols[i % bgBladeCols.length];
    blade(g, x, y, len, rng.range(6, 13), bend, rng.range(-0.28, 0.28), col, shade(col, 0.18), rgba(PAL.goldPale, 0.30));
    tracker.add('bg', 'grass_blades');
  }
  // distant grass plumes / seed heads (bg: grass_plumes)
  for (let i = 0; i < 18; i++) {
    const x = 60 + i * 104 + rng.range(-30, 30), y = 628 + rng.range(-10, 14);
    const len = rng.range(150, 260), stem = x + rng.range(-40, 40), top = y - len;
    g.strokeStyle = rgba('#C9B57A', 0.65); g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (stem - x) * 0.3, y - len * 0.6, stem, top); g.stroke();
    for (let k = 0; k < 7; k++) {
      const t = k / 7;
      const px = lerp(x, stem, 0.3 + t * 0.7) + rng.range(-3, 3), py = lerp(y, top, 0.4 + t * 0.6);
      g.strokeStyle = rgba('#EFD69B', 0.62); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + (k % 2 ? 12 : -12), py - 12); g.stroke();
    }
    tracker.add('bg', 'grass_plumes');
  }
  // clover patches in midground (bg: clover_leaflets)
  for (let c = 0; c < 5; c++) {
    const cx = 180 + c * 360 + rng.range(-50, 50), cy = 730 + rng.range(-20, 40) + (c % 2) * 40;
    for (let k = 0; k < 4; k++) {
      const a = -1.57 + (k - 1.5) * 0.8 + rng.range(-0.12, 0.12), r = rng.range(26, 40);
      const lx = cx + Math.cos(a) * r * 0.55, ly = cy + Math.sin(a) * r * 0.4;
      g.save(); g.translate(lx, ly); g.rotate(a + Math.PI / 2);
      g.fillStyle = mix('#3F5C43', '#658461', 0.45 + 0.12 * k);
      g.beginPath(); g.ellipse(0, 0, r * 0.62, r * 0.48, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(PAL.leafLight, 0.35); g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(0, r * 0.3); g.lineTo(0, -r * 0.32); g.stroke();
      g.beginPath(); g.arc(0, -r * 0.26, r * 0.2, 0.2, Math.PI - 0.2); g.stroke();
      g.restore();
      tracker.add('bg', 'clover_leaflets');
    }
  }
  // mulch chips / pebbles in lawn distance (bg: mulch_chips)
  for (let i = 0; i < 22; i++) {
    const x = rng.range(40, 1880), y = rng.range(690, 830), sz = rng.range(4, 10);
    g.fillStyle = mix(PAL.clayDark, PAL.parchmentShade, rng.range(0.1, 0.6));
    g.beginPath(); g.ellipse(x, y, sz, sz * 0.55, rng.range(-0.4, 0.4), 0, TAU); g.fill();
    g.fillStyle = rgba(PAL.petrolDeep, 0.3);
    g.beginPath(); g.ellipse(x + 2, y + sz * 0.3, sz * 0.8, sz * 0.35, 0, 0, TAU); g.fill();
    tracker.add('bg', 'mulch_chips');
  }

  // ---------- terracotta pot (midground right) ----------
  g.save();
  g.translate(1650, 470);
  const potG = g.createLinearGradient(-150, 0, 150, 0);
  potG.addColorStop(0, '#8A4229'); potG.addColorStop(0.35, PAL.clay); potG.addColorStop(0.72, PAL.clayLight); potG.addColorStop(1, '#6E3220');
  g.fillStyle = potG;
  g.beginPath(); g.moveTo(-135, 80); g.lineTo(-105, 300); g.quadraticCurveTo(0, 330, 105, 300); g.lineTo(135, 80); g.closePath(); g.fill();
  g.fillStyle = '#C86E45'; g.beginPath(); g.ellipse(0, 80, 152, 34, 0, 0, TAU); g.fill();
  g.fillStyle = '#6A2F1D'; g.beginPath(); g.ellipse(0, 78, 122, 22, 0, 0, TAU); g.fill();
  g.strokeStyle = rgba(PAL.clayDeep, 0.55); g.lineWidth = 3;
  g.beginPath(); g.moveTo(-134, 96); g.lineTo(134, 96); g.stroke();
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = rgba(PAL.parchment, 0.20); g.lineWidth = 2;
    g.beginPath(); g.moveTo(-110 + i * 27, 118); g.lineTo(-96 + i * 24, 298); g.stroke();
  }
  // moss at pot base + a small plant
  g.fillStyle = rgba(PAL.leaf, 0.8);
  for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(-90 + i * 26, 310 + rng.range(-4, 8), 18, 8, 0, 0, TAU); g.fill(); }
  g.restore();

  // ---------- garden hose ----------
  const hosePts = [[-40, 620], [300, 700], [680, 790], [1040, 720], [1330, 640], [1980, 610]];
  const drawHose = (ctx) => {
    // shadow first
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(7,26,31,0.34)'; ctx.lineWidth = 64;
    ctx.beginPath(); ctx.moveTo(-40, 668); ctx.bezierCurveTo(320, 760, 690, 852, 1040, 780);
    ctx.bezierCurveTo(1340, 704, 1620, 664, 1980, 664); ctx.stroke();
    const main = ctx.createLinearGradient(0, 600, 0, 800);
    main.addColorStop(0, '#E7B24A'); main.addColorStop(0.45, '#CE983C'); main.addColorStop(1, '#8A5A24');
    ctx.strokeStyle = main; ctx.lineWidth = 56;
    ctx.beginPath(); ctx.moveTo(-40, 620); ctx.bezierCurveTo(320, 712, 680, 802, 1040, 732);
    ctx.bezierCurveTo(1340, 656, 1620, 614, 1980, 622); ctx.stroke();
    // hose ribs
    ctx.strokeStyle = rgba(PAL.clayDeep, 0.28); ctx.lineWidth = 2.4;
    for (let seg = 0; seg < 120; seg++) {
      const t = seg / 119;
      const p = hosePoint(t);
      const p2 = hosePoint(Math.min(1, t + 0.004));
      const ang = Math.atan2(p2[1] - p[1], p2[0] - p[0]) + Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(p[0] - Math.cos(ang) * 25, p[1] - Math.sin(ang) * 25);
      ctx.lineTo(p[0] + Math.cos(ang) * 25, p[1] + Math.sin(ang) * 25); ctx.stroke();
    }
    // highlight
    ctx.strokeStyle = rgba(PAL.goldPale, 0.62); ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-20, 596); ctx.bezierCurveTo(320, 688, 680, 778, 1040, 708);
    ctx.bezierCurveTo(1340, 632, 1620, 590, 1940, 596); ctx.stroke();
    ctx.strokeStyle = rgba(PAL.parchment, 0.25); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-20, 640); ctx.bezierCurveTo(320, 732, 680, 822, 1040, 752);
    ctx.bezierCurveTo(1340, 676, 1620, 634, 1940, 642); ctx.stroke();
    ctx.restore();
  };
  function hosePoint(t) {
    // approximate cubic Bezier through the control points used above (two segments joined at 1040,732)
    if (t < 0.5) {
      const u = t / 0.5;
      return cpoint([-40, 620], [320, 712], [680, 802], [1040, 732], u);
    }
    const u = (t - 0.5) / 0.5;
    return cpoint([1040, 732], [1340, 656], [1620, 614], [1980, 622], u);
  }
  drawHose(g);
  // brass coupling on hose near x=1080
  (function coupling() {
    const x = 1080, y = 720, a = 0.21;
    g.save(); g.translate(x, y); g.rotate(a);
    const bg = g.createLinearGradient(0, -36, 0, 36);
    bg.addColorStop(0, '#FFE0A0'); bg.addColorStop(0.4, '#D9A84E'); bg.addColorStop(1, '#7E5622');
    g.fillStyle = bg; g.fillRect(-48, -36, 96, 72);
    g.strokeStyle = rgba(PAL.clayDeep, 0.7); g.lineWidth = 3;
    for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 10, -34); g.lineTo(i * 10, 34); g.stroke(); }
    g.fillStyle = '#9A6B2C'; g.fillRect(-62, -30, 14, 60); g.fillRect(48, -30, 14, 60);
    g.strokeStyle = rgba(PAL.parchment, 0.55); g.lineWidth = 3;
    g.beginPath(); g.moveTo(-46, -24); g.lineTo(46, -24); g.stroke();
    g.restore();
    // one water bead hanging from coupling
    g.fillStyle = rgba(PAL.parchment, 0.75);
    g.beginPath(); g.ellipse(x + 30, y + 48, 7, 10, 0.1, 0, TAU); g.fill();
    g.fillStyle = rgba(PAL.white, 0.9);
    g.beginPath(); g.arc(x + 28, y + 44, 2.2, 0, TAU); g.fill();
    tracker.add('fg', 'water_beads', 1);
  })();

  // ---------- puddle (bottom-left) ----------
  (function puddle() {
    const cx = 470, cy = 975;
    g.save();
    const pp = g.createRadialGradient(cx - 80, cy - 30, 30, cx, cy, 520);
    pp.addColorStop(0, '#2C5A63'); pp.addColorStop(0.45, '#1B434C'); pp.addColorStop(0.8, '#123138'); pp.addColorStop(1, '#0C252B');
    g.fillStyle = 'rgba(7,26,31,0.55)'; g.beginPath(); g.ellipse(cx, cy + 14, 540, 150, -0.03, 0, TAU); g.fill();
    g.fillStyle = pp; g.beginPath(); g.ellipse(cx, cy, 520, 140, -0.03, 0, TAU); g.fill();
    // reflected sky gold bands
    for (let i = 0; i < 7; i++) {
      g.strokeStyle = rgba(PAL.gold, 0.10 + 0.06 * (i % 3)); g.lineWidth = 8 + (i % 3) * 6;
      g.beginPath(); g.ellipse(cx + 40, cy - 10, 400 - i * 42, 92 - i * 10, -0.03, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    }
    // wet dark rim
    g.strokeStyle = rgba(PAL.clayDeep, 0.65); g.lineWidth = 9; g.beginPath(); g.ellipse(cx, cy + 3, 512, 136, -0.03, 0, TAU); g.stroke();
    g.strokeStyle = rgba(PAL.goldPale, 0.28); g.lineWidth = 2.4; g.beginPath(); g.ellipse(cx, cy - 4, 508, 132, -0.03, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    // floating pollen specks
    for (let i = 0; i < 12; i++) {
      const a = rng.range(0, TAU), r = rng.range(0.15, 0.8);
      g.fillStyle = rgba(PAL.goldPale, 0.5);
      g.beginPath(); g.arc(cx + Math.cos(a) * 430 * r, cy + Math.sin(a) * 90 * r, 1.6, 0, TAU); g.fill();
    }
    g.restore();
        // puddle bank: gravel chips & seed husks (fg families)
    const bank = [[70, 1064], [150, 1022], [250, 1090], [610, 1088], [730, 1016], [820, 1052], [940, 1000], [990, 1062], [860, 1094], [400, 1096], [520, 1078], [210, 1068]];
    for (let i = 0; i < 18; i++) {
      const bx = i < bank.length ? bank[i][0] : rng.range(20, 1000), by = i < bank.length ? bank[i][1] : rng.range(1010, 1078);
      const sz = rng.range(10, 26);
      const cg = g.createLinearGradient(bx, by - sz, bx, by + sz);
      cg.addColorStop(0, mix(PAL.parchmentDim, PAL.clayLight, rng.range(0, 1))); cg.addColorStop(1, PAL.clayDeep);
      g.fillStyle = cg;
      g.beginPath();
      g.moveTo(bx - sz, by + 4); g.lineTo(bx - sz * 0.4, by - sz * 0.55); g.lineTo(bx + sz * 0.45, by - sz * 0.45);
      g.lineTo(bx + sz, by + 3); g.lineTo(bx + sz * 0.3, by + sz * 0.42); g.closePath(); g.fill();
      g.fillStyle = rgba(PAL.parchment, 0.22);
      g.beginPath(); g.moveTo(bx - sz * 0.35, by - sz * 0.45); g.lineTo(bx + sz * 0.4, by - sz * 0.36); g.lineTo(bx + sz * 0.1, by - sz * 0.12); g.closePath(); g.fill();
      tracker.add('fg', 'gravel_chips');
    }
    for (let i = 0; i < 10; i++) {
      const hx = 80 + i * 92 + rng.range(-20, 20), hy = 1004 + rng.range(-14, 26), a = rng.range(-0.5, 0.5);
      g.save(); g.translate(hx, hy); g.rotate(a);
      g.fillStyle = mix(PAL.gold, PAL.parchment, 0.45);
      g.beginPath(); g.ellipse(0, 0, 15, 7.5, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(PAL.inkSoft, 0.55); g.lineWidth = 1.6; g.stroke();
      g.beginPath(); g.moveTo(-11, -0.5); g.quadraticCurveTo(0, -3, 11, 0.6); g.stroke();
      g.restore();
      tracker.add('fg', 'seed_husks');
    }
  })();

  // foreground grass framing left and right corners (fg: foreground_grass)
  const fgGrass = [
    [-20, 1120, 520, 46, 0.10, -0.06], [70, 1120, 420, 34, 0.16, -0.20], [160, 1120, 320, 28, 0.22, 0.10],
    [-10, 880, 380, 34, 0.14, -0.10], [1880, 1120, 560, 48, -0.10, 0.05], [1800, 1120, 430, 36, -0.18, 0.16],
    [1710, 1120, 320, 28, -0.22, 0.02], [1940, 820, 420, 36, -0.14, 0.12], [1560, 1120, 250, 22, -0.12, 0.24],
    [420, 1130, 240, 26, 0.18, 0.0], [1200, 1120, 260, 24, -0.05, 0.0], [1420, 1120, 220, 20, 0.1, 0.1],
    [560, 1120, 200, 18, -0.14, -0.1], [1040, 1120, 180, 18, 0.2, 0.05], [260, 1120, 250, 22, -0.05, 0.2],
    [850, 1120, 170, 16, 0.12, 0.2], [1330, 1120, 180, 16, -0.2, 0.0], [40, 1120, 300, 26, 0.3, 0.25],
  ];
  for (const b of fgGrass) {
    const col = b[2] > 300 ? '#122C2B' : '#1C3A31';
    blade(g, b[0], b[1], b[2], b[3], b[4], b[5], col, mix(col, PAL.leaf, 0.35), rgba(PAL.goldPale, 0.22));
    tracker.add('fg', 'foreground_grass');
  }
  // root fibres / runner stems in foreground (fg: root_fibres)
  for (let i = 0; i < 16; i++) {
    const x0 = 30 + i * 30 + rng.range(-10, 10), y0 = 1090 + rng.range(-10, 10);
    g.strokeStyle = rgba(i % 2 ? PAL.parchmentDim : PAL.clayLight, 0.32 + rng.range(0, 0.2)); g.lineWidth = rng.range(1.4, 3.4); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0);
    g.bezierCurveTo(x0 + rng.range(-30, 30), y0 - 40, x0 + rng.range(-60, 60), y0 - 70, x0 + rng.range(-90, 90), y0 - 90 - rng.range(0, 40)); g.stroke();
    tracker.add('fg', 'root_fibres');
  }

  // ---------- hero leaf (broad blade) + veins ----------
  // Leaf path: base at (1540, 1130), arcs up-left to tip at (1010, 150)
  const leafBase = [1545, 1140], leafMid = [1130, 620], leafTip = [1005, 150];
  const leafPts = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    leafPts.push(qpoint(leafBase, leafMid, leafTip, u));
  }
  function leafEdge(u, side) {
    // width profile: 0 at base, max ~mid, 0 at tip; blade bows out
    const p = qpoint(leafBase, leafMid, leafTip, u);
    const p2 = qpoint(leafBase, leafMid, leafTip, Math.min(1, u + 0.01));
    const ang = Math.atan2(p2[1] - p[1], p2[0] - p[0]) + Math.PI / 2;
    const w = 150 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 0.85) * (0.35 + 0.65 * Math.min(1, u * 4));
    return [p[0] + Math.cos(ang) * w * side, p[1] + Math.sin(ang) * w * side];
  }
  g.save();
  // leaf shadow on air/grass
  g.strokeStyle = rgba(PAL.petrolDeep, 0.18); g.lineWidth = 60; g.lineCap = 'round';
  g.beginPath(); g.moveTo(1590, 1120); g.quadraticCurveTo(1180, 640, 1050, 180); g.stroke();
  // leaf body
  const left = [], right = [];
  for (let i = 0; i <= 40; i++) { left.push(leafEdge(i / 40, -1)); right.push(leafEdge(i / 40, 1)); }
  const leafGrad = g.createLinearGradient(1050, 160, 1500, 1080);
  leafGrad.addColorStop(0, '#9BAA68');
  leafGrad.addColorStop(0.25, '#7C925E');
  leafGrad.addColorStop(0.55, '#658461');
  leafGrad.addColorStop(0.85, '#3F5C46');
  leafGrad.addColorStop(1, '#2A4437');
  g.beginPath();
  g.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) g.lineTo(left[i][0], left[i][1]);
  for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
  g.closePath();
  g.fillStyle = leafGrad; g.fill();
  // backlight translucency
  g.save(); g.clip();
  const trans = g.createRadialGradient(1230, 420, 20, 1230, 420, 520);
  trans.addColorStop(0, 'rgba(255,214,130,0.45)'); trans.addColorStop(0.55, 'rgba(255,190,95,0.16)'); trans.addColorStop(1, 'rgba(255,190,95,0)');
  g.fillStyle = trans; g.fillRect(900, 120, 700, 1000);
  // mottled paper texture
  for (let i = 0; i < 36; i++) {
    const u = rng.range(0.08, 0.95), p = qpoint(leafBase, leafMid, leafTip, u);
    g.fillStyle = rgba(i % 2 ? PAL.goldPale : PAL.leafDeep, rng.range(0.03, 0.09));
    g.beginPath(); g.ellipse(p[0] + rng.range(-90, 90), p[1] + rng.range(-20, 20), rng.range(18, 70), rng.range(6, 20), -0.9, 0, TAU); g.fill();
  }
  // chew holes near midrib (hero detail)
  for (let h = 0; h < 3; h++) {
    const hu = [0.42, 0.52, 0.61][h];
    const hp = qpoint(leafBase, leafMid, leafTip, hu);
    const hx = hp[0] + (h % 2 ? 52 : -44) + rng.range(-8, 8), hy = hp[1] + rng.range(-8, 12);
    g.fillStyle = rgba('#B98A4F', 0.9);
    g.beginPath(); g.ellipse(hx, hy, 15 - h * 2, 9 + h, 0.5, 0, TAU); g.fill();
    g.strokeStyle = rgba(PAL.leafDeep, 0.7); g.lineWidth = 2; g.stroke();
    g.fillStyle = rgba(PAL.petrolDeep, 0.35);
    g.beginPath(); g.ellipse(hx + 3, hy + 3, 10 - h, 5, 0.5, 0, TAU); g.fill();
  }
  g.restore();
  // rim light on upper-left edge
  g.strokeStyle = rgba(PAL.goldPale, 0.55); g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(left[2][0], left[2][1]);
  for (let i = 3; i < left.length - 2; i++) g.lineTo(left[i][0], left[i][1]);
  g.stroke();
  // central vein
  g.strokeStyle = rgba('#D8D49A', 0.85); g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(leafBase[0], leafBase[1]); g.quadraticCurveTo(leafMid[0], leafMid[1], leafTip[0], leafTip[1]); g.stroke();
  g.strokeStyle = rgba(PAL.leafDeep, 0.5); g.lineWidth = 2;
  g.beginPath(); g.moveTo(leafBase[0] + 5, leafBase[1]); g.quadraticCurveTo(leafMid[0] + 5, leafMid[1], leafTip[0] + 3, leafTip[1]); g.stroke();
  // side veins (fg: leaf_veins): 40 total alternating
  for (let i = 0; i < 40; i++) {
    const u = 0.06 + (i / 40) * 0.84;
    const side = i % 2 ? 1 : -1;
    const p = qpoint(leafBase, leafMid, leafTip, u);
    const e = leafEdge(u + 0.045, side);
    const cpx = lerp(p[0], e[0], 0.45) + (side) * 30, cpy = lerp(p[1], e[1], 0.6) - 12;
    g.strokeStyle = rgba(side > 0 ? '#E1DCA2' : '#CFD096', rng.range(0.36, 0.7)); g.lineWidth = i % 5 === 0 ? 2.6 : 1.7;
    g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(cpx, cpy, e[0], e[1]); g.stroke();
    tracker.add('fg', 'leaf_veins');
  }
  // serration ticks along both rims (fg: leaf_rim_teeth)
  for (let i = 0; i < 26; i++) {
    const u = 0.08 + (i / 26) * 0.84;
    const side = i % 2 ? 1 : -1;
    const e = leafEdge(u, side);
    const p = qpoint(leafBase, leafMid, leafTip, u + 0.02);
    g.strokeStyle = rgba(PAL.leafDeep, 0.6); g.lineWidth = 2;
    g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(lerp(e[0], p[0], 0.18) + side * 12, lerp(e[1], p[1], 0.18) + 6); g.stroke();
    tracker.add('fg', 'leaf_rim_teeth');
  }
  g.restore();

  // dew droplets resting on the leaf and nearby blades (fg: dew_beads)
  const staticDew = [];
  for (let i = 0; i < 17; i++) {
    const u = rng.range(0.12, 0.88), side = i % 2 ? 1 : -1;
    const p = qpoint(leafBase, leafMid, leafTip, u);
    const e = leafEdge(u, side * 0.5);
    const dx = lerp(p[0], e[0], rng.range(0.2, 0.8)), dy = lerp(p[1], e[1], rng.range(0.2, 0.8));
    const r = rng.range(3, 8.5);
    staticDew.push([dx, dy, r]);
  }
  // a few on the hose and foreground grass
  staticDew.push([420, 690, 9], [1180, 660, 7], [240, 690, 6], [60, 720, 8]);
  for (const [dx, dy, r] of staticDew) {
    const dg = g.createRadialGradient(dx - r * 0.3, dy - r * 0.35, r * 0.1, dx, dy, r);
    dg.addColorStop(0, 'rgba(255,246,228,0.95)'); dg.addColorStop(0.5, 'rgba(255,224,160,0.55)'); dg.addColorStop(1, 'rgba(255,188,83,0.20)');
    g.fillStyle = dg; g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill();
    g.strokeStyle = rgba(PAL.petrol, 0.4); g.lineWidth = 1.2; g.beginPath(); g.arc(dx, dy, r, 0.2, Math.PI * 0.9); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(dx - r * 0.35, dy - r * 0.4, r * 0.3, 0, TAU); g.fill();
    tracker.add('fg', 'dew_beads');
  }

  // dust motes in light (not counted — atmospheric)
  applyGrain(g, grain, W, H, 0.5, 'soft-light');
  // soft vignette for focus
  const vg = g.createRadialGradient(W * 0.56, H * 0.46, H * 0.35, W * 0.56, H * 0.46, H * 1.05);
  vg.addColorStop(0, 'rgba(7,26,31,0)'); vg.addColorStop(1, 'rgba(7,26,31,0.42)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.restore();

  // ---------- dynamic elements ----------
  const heroDrop = { u0: 0.40, u1: 0.985, r: 34 };
  function dropPos(t) {
    const s = smoothstep(0.6, 5.6, t);
    // slight stick-slip motion
    const stick = 0.012 * Math.sin(s * 22);
    const u = clamp(heroDrop.u0 + (heroDrop.u1 - heroDrop.u0) * s + stick * (1 - s), 0, 0.995);
    const p = qpoint(leafBase, leafMid, leafTip, u);
    const p2 = qpoint(leafBase, leafMid, leafTip, Math.min(1, u + 0.01));
    const ang = Math.atan2(p2[1] - p[1], p2[0] - p[0]) + Math.PI / 2;
    // sits at edge of leaf (right/outer side)
    const e = leafEdge(u, -0.35);
    return { x: e[0] + 12, y: e[1] - 4, ang, u };
  }

  function draw(ctx, t) {
    ctx.save();
    // gentle camera push toward the hero leaf
    const cam = easeInOut(t / 5.75);
    const zoom = 1 + 0.045 * cam;
    ctx.translate(1120, 500); ctx.scale(zoom, zoom); ctx.translate(-1120 - 16 * cam, -500 - 10 * cam);
    ctx.drawImage(layer, 0, 0, W, H);

    // responsive environment motion: swaying foreground grass tips near the drop
    const sway = Math.sin(TAU * 0.24 * t) * 0.035 + Math.sin(TAU * 0.37 * t + 1.1) * 0.014;
    ctx.save();
    ctx.translate(760, 1120); ctx.rotate(sway);
    const sb = '#122C2B';
    blade(ctx, 0, 0, 300, 26, 0.12, 0.02, sb, mix(sb, PAL.leaf, 0.35), rgba(PAL.goldPale, 0.25));
    ctx.restore();

    // hero drop at leaf edge, sliding toward the tip
    const dp = dropPos(t);
    ctx.save();
    ctx.translate(dp.x, dp.y);
    ctx.rotate(dp.ang);
    const r = heroDrop.r * 1.34; // slightly enlarged for phone-width legibility
    // contact shadow/caustic on leaf
    ctx.save(); ctx.globalAlpha = 0.55; ctx.filter = 'none';
    const cs = ctx.createRadialGradient(2, 10, 2, 2, 12, r * 1.7);
    cs.addColorStop(0, 'rgba(255,214,130,0.65)'); cs.addColorStop(0.5, 'rgba(120,80,30,0.25)'); cs.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cs; ctx.beginPath(); ctx.ellipse(2, 20, r * 1.25, r * 0.6, 0, 0, TAU); ctx.fill(); ctx.restore();
    // droplet body: slightly elongated along leaf
    const dg = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.1);
    dg.addColorStop(0, 'rgba(255,250,238,0.95)');
    dg.addColorStop(0.28, 'rgba(255,224,160,0.68)');
    dg.addColorStop(0.62, 'rgba(150,190,180,0.42)');
    dg.addColorStop(0.88, 'rgba(30,74,84,0.72)');
    dg.addColorStop(1, 'rgba(13,41,48,0.88)');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.86, r * 1.12, 0, 0, TAU); ctx.fill();
    // refracted leaf color inside the bottom
    const rg = ctx.createRadialGradient(r * 0.25, r * 0.55, 1, r * 0.25, r * 0.55, r * 0.6);
    rg.addColorStop(0, 'rgba(180,210,110,0.55)'); rg.addColorStop(1, 'rgba(180,210,110,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.84, r * 1.1, 0, 0, TAU); ctx.fill();
    // rim glint
    ctx.strokeStyle = 'rgba(255,246,228,0.85)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.84, r * 1.1, 0, Math.PI * 1.02, Math.PI * 1.62); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,224,160,0.5)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.84, r * 1.1, 0, Math.PI * 0.1, Math.PI * 0.55); ctx.stroke();
    // bright specular
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.48, r * 0.2, r * 0.11, -0.5, 0, TAU); ctx.fill();
    // tiny gold star sparkle
    const tw = 0.7 + 0.3 * Math.sin(TAU * 0.8 * t);
    ctx.strokeStyle = `rgba(255,238,190,${0.65 * tw})`; ctx.lineWidth = 2.4;
    const sx = -r * 0.44, sy = -r * 0.58, sl = 12 * tw;
    ctx.beginPath(); ctx.moveTo(sx - sl, sy); ctx.lineTo(sx + sl, sy); ctx.moveTo(sx, sy - sl * 0.7); ctx.lineTo(sx, sy + sl * 0.7); ctx.stroke();
    ctx.restore();

    // drifting pollen motes in sun shaft
    for (let i = 0; i < 14; i++) {
      const bx = 900 + (i * 173) % 880, by = 200 + (i * 97) % 520;
      const x = bx + Math.sin(TAU * 0.08 * t + i * 1.7) * 26 + t * 5;
      const y = by + Math.cos(TAU * 0.07 * t + i * 0.9) * 16 - t * 3;
      const a = 0.25 + 0.25 * Math.sin(TAU * 0.2 * t + i);
      ctx.fillStyle = `rgba(255,232,180,${clamp(a, 0, 0.6)})`;
      ctx.beginPath(); ctx.arc(x, y, 2.2 + (i % 3) * 0.8, 0, TAU); ctx.fill();
    }
    // passing warm light breathing
    ctx.fillStyle = `rgba(255,196,100,${0.04 + 0.03 * Math.sin(TAU * 0.12 * t)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  return { id: 'S01', layer, draw, summary: () => tracker.summary(), heroDrop };
}

module.exports = { build };
