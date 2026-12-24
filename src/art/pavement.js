'use strict';
// Ant-height cracked concrete world ("the border"). Used by several M01 shots so
// that the crack, the landmark pebble and the sunlight direction stay continuous.
const { PAL, rgba, mix, shade } = require('./palette');
const { makeRng, clamp, lerp, smoothstep, TAU } = require('../engine/util');
const { makeGrainTile, applyGrain } = require('../engine/draw');

const W = 1920, H = 1080;

function grassBlade(ctx, x, y, len, width, bend, ang, fill, edge, hi) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  const tipX = bend * len * 0.45, tipY = -len;
  const cx = bend * len * 0.58, cy = -len * 0.55;
  ctx.beginPath();
  ctx.moveTo(-width / 2, 0);
  ctx.quadraticCurveTo(cx - width * 0.42, cy, tipX, tipY);
  ctx.quadraticCurveTo(cx + width * 0.55, cy, width / 2, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, bend * len * 0.35, -len);
  g.addColorStop(0, fill); g.addColorStop(1, edge);
  ctx.fillStyle = g; ctx.fill();
  if (hi) {
    ctx.strokeStyle = hi; ctx.lineWidth = Math.max(0.8, width * 0.09); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(cx * 0.95, cy, tipX * 0.98, tipY * 0.98); ctx.stroke();
  }
  ctx.restore();
}

function drawPebble(ctx, x, y, rx, ry, rng, opts = {}) {
  const grad = ctx.createLinearGradient(x - rx, y - ry, x + rx * 0.6, y + ry);
  const base = opts.base || mix(PAL.parchmentDim, PAL.clayLight, rng.range(0.1, 0.75));
  grad.addColorStop(0, shade(base, 0.35));
  grad.addColorStop(0.45, base);
  grad.addColorStop(1, opts.dark || mix(PAL.clayDeep, PAL.petrol, 0.4));
  // contact shadow
  ctx.fillStyle = 'rgba(7,26,31,0.30)';
  ctx.beginPath(); ctx.ellipse(x + rx * 0.18, y + ry * 0.55, rx * 1.08, ry * 0.55, 0.05, 0, TAU); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - rx, y + ry * 0.12);
  ctx.bezierCurveTo(x - rx * 0.95, y - ry * 0.78, x - rx * 0.15, y - ry, x + rx * 0.45, y - ry * 0.72);
  ctx.bezierCurveTo(x + rx * 0.98, y - ry * 0.42, x + rx * 1.02, y + ry * 0.35, x + rx * 0.55, y + ry * 0.68);
  ctx.bezierCurveTo(x + rx * 0.05, y + ry * 0.98, x - rx * 0.85, y + ry * 0.82, x - rx, y + ry * 0.12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(26,14,9,0.72)'; ctx.lineWidth = Math.max(1, rx * 0.035); ctx.stroke();
  // engraved strata lines
  ctx.save(); ctx.clip();
  const n = 3 + (rng() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const ly = -ry * 0.4 + i * (ry * 0.36) + rng.range(-2, 2);
    ctx.strokeStyle = rgba(i % 2 ? PAL.parchment : PAL.clayDeep, i % 2 ? 0.30 : 0.36);
    ctx.lineWidth = Math.max(1, rx * 0.028);
    ctx.beginPath(); ctx.moveTo(x - rx * 0.9, ly + y + rng.range(-3, 3));
    ctx.quadraticCurveTo(x, y + ly + rng.range(-5, 5), x + rx * 0.9, y + ly + rng.range(-4, 4)); ctx.stroke();
  }
  // top-left rim light
  ctx.strokeStyle = rgba(PAL.goldPale, 0.55); ctx.lineWidth = Math.max(1.4, rx * 0.045); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - rx * 0.72, y - ry * 0.34); ctx.quadraticCurveTo(x - rx * 0.25, y - ry * 0.86, x + rx * 0.3, y - ry * 0.78); ctx.stroke();
  ctx.restore();
}

function drawSeedHusk(ctx, x, y, len, rot, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(7,26,31,0.25)';
  ctx.beginPath(); ctx.ellipse(3, 5, len * 1.02, len * 0.42, 0, 0, TAU); ctx.fill();
  const g = ctx.createLinearGradient(0, -len * 0.5, 0, len * 0.5);
  g.addColorStop(0, mix(PAL.goldPale, PAL.parchment, rng.range(0, 0.6)));
  g.addColorStop(0.55, PAL.gold);
  g.addColorStop(1, mix(PAL.clay, PAL.clayDark, 0.5));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-len, 0); ctx.quadraticCurveTo(-len * 0.2, -len * 0.52, len, -len * 0.1);
  ctx.quadraticCurveTo(len * 0.4, len * 0.52, -len, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(42,27,18,0.7)'; ctx.lineWidth = Math.max(1, len * 0.05); ctx.stroke();
  ctx.strokeStyle = rgba(PAL.inkSoft, 0.45); ctx.lineWidth = Math.max(0.8, len * 0.035);
  ctx.beginPath(); ctx.moveTo(-len * 0.82, -len * 0.04); ctx.quadraticCurveTo(0, -len * 0.2, len * 0.8, -len * 0.06); ctx.stroke();
  ctx.fillStyle = rgba(PAL.parchment, 0.5);
  ctx.beginPath(); ctx.ellipse(-len * 0.25, -len * 0.2, len * 0.35, len * 0.08, 0.05, 0, TAU); ctx.fill();
  ctx.restore();
}

function buildPavement(env, cfg = {}) {
  const rng = makeRng(cfg.seed || 'pavement-v1');
  const tracker = env.tracker;
  const horizonY = cfg.horizonY || 400;
  const wet = !!cfg.wet;
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, cfg.grainSeed || 13), 'repeat');

  // ---------- sky & light ----------
  const sunX = cfg.sunX || 430;
  const sky = g.createLinearGradient(0, 0, 0, horizonY + 80);
  sky.addColorStop(0, '#0B242B');
  sky.addColorStop(0.42, '#1B3D3C');
  sky.addColorStop(0.72, '#6F7A55');
  sky.addColorStop(1, '#E9B96A');
  g.fillStyle = sky; g.fillRect(0, 0, W, horizonY + 120);
  const sun = g.createRadialGradient(sunX, horizonY - 60, 10, sunX, horizonY - 60, 620);
  sun.addColorStop(0, 'rgba(255,238,196,0.98)');
  sun.addColorStop(0.08, 'rgba(255,214,138,0.85)');
  sun.addColorStop(0.3, 'rgba(255,178,84,0.30)');
  sun.addColorStop(1, 'rgba(255,178,84,0)');
  g.fillStyle = sun; g.fillRect(0, 0, W, horizonY + 160);
  // faint light rays
  g.save(); g.globalAlpha = 0.10;
  for (let i = 0; i < 7; i++) {
    g.fillStyle = PAL.goldPale;
    g.beginPath(); g.moveTo(sunX, horizonY - 60);
    g.lineTo(sunX + 260 + i * 190, 0); g.lineTo(sunX + 330 + i * 190, 0); g.closePath(); g.fill();
  }
  g.restore();

  // ---------- far yard silhouettes (bg) ----------
  // hazy distant hedge blobs
  for (let i = 0; i < 14; i++) {
    const hx = 80 + i * 145 + rng.range(-40, 40), hy = horizonY - 128 + rng.range(-24, 24), r = rng.range(70, 130);
    g.fillStyle = mix(PAL.petrol, PAL.leafDeep, 0.45 + 0.15 * (i % 3));
    g.beginPath(); g.ellipse(hx, hy, r, r * 0.55, 0, 0, TAU); g.fill();
  }
  // distant fence slats (bg family fence_slats)
  for (let i = 0; i < 16; i++) {
    const fx = i * 128 - 20 + rng.range(-8, 8);
    g.fillStyle = mix(PAL.clayDark, PAL.petrol, 0.55);
    g.fillRect(fx, horizonY - 150 - (i % 3) * 6, 96, 150);
    g.fillStyle = 'rgba(7,26,31,0.28)'; g.fillRect(fx + 78, horizonY - 150 - (i % 3) * 6, 16, 150);
    tracker.add('bg', 'fence_slats');
  }
  // haze band at horizon
  const hz = g.createLinearGradient(0, horizonY - 170, 0, horizonY + 40);
  hz.addColorStop(0, 'rgba(255,196,110,0.04)'); hz.addColorStop(1, 'rgba(255,196,110,0.42)');
  g.fillStyle = hz; g.fillRect(0, horizonY - 170, W, 210);

  // distant grass blades along horizon (bg: grass_blades_bg)
  const farCols = ['#7C8E5C', '#8C9A62', '#5C7652', '#A6A568', '#4C674E'];
  for (let i = 0; i < 56; i++) {
    const x = (i / 55) * 1960 - 20 + rng.range(-14, 14);
    const y = horizonY + 26 + rng.range(-10, 22);
    const len = rng.range(70, 190);
    const bend = rng.range(-0.5, 0.5);
    const col = farCols[i % farCols.length];
    grassBlade(g, x, y, len, rng.range(5, 11), bend, rng.range(-0.3, 0.3), col, shade(col, 0.2), rgba(PAL.goldPale, 0.3));
    tracker.add('bg', 'grass_blades_bg');
  }
  // hedge leaves in top corners (bg: hedge_leaves)
  for (let i = 0; i < 30; i++) {
    const side = i % 2;
    const hx = side ? 1900 - rng.range(0, 430) : rng.range(0, 430);
    const hy = 20 + rng.range(0, 150);
    const lw = rng.range(28, 52), lh = rng.range(11, 20);
    g.save(); g.translate(hx, hy); g.rotate(rng.range(-1.2, 1.2));
    g.fillStyle = mix(PAL.leafDeep, PAL.petrol, rng.range(0.1, 0.5));
    g.beginPath(); g.moveTo(-lw / 2, 0); g.quadraticCurveTo(0, -lh, lw / 2, 0); g.quadraticCurveTo(0, lh, -lw / 2, 0); g.fill();
    g.strokeStyle = rgba(PAL.leafLight, 0.25); g.lineWidth = 1.1; g.beginPath(); g.moveTo(-lw / 2 + 3, 0); g.lineTo(lw / 2 - 3, 0); g.stroke();
    g.restore();
    tracker.add('bg', 'hedge_leaves');
  }

  // ---------- ground plane ----------
  const gTop = horizonY + 14;
  const ground = g.createLinearGradient(0, gTop, 0, H);
  if (wet) {
    ground.addColorStop(0, '#B98C58'); ground.addColorStop(0.28, '#A6754C'); ground.addColorStop(0.62, '#8A5A3C'); ground.addColorStop(1, '#4B3528');
  } else {
    ground.addColorStop(0, '#D29A62'); ground.addColorStop(0.24, '#C28452'); ground.addColorStop(0.6, '#A5613B'); ground.addColorStop(1, '#5B3B2A');
  }
  g.fillStyle = ground; g.fillRect(0, gTop, W, H - gTop);
  // sunlight pool on ground from upper-left
  const pool = g.createRadialGradient(430, 600, 40, 430, 600, 1200);
  pool.addColorStop(0, 'rgba(255,214,140,0.50)'); pool.addColorStop(0.35, 'rgba(255,190,95,0.20)'); pool.addColorStop(1, 'rgba(255,190,95,0)');
  g.fillStyle = pool; g.fillRect(0, gTop, W, H - gTop);

  // large tonal patches (paper-like color planes)
  for (let i = 0; i < 26; i++) {
    const px = rng.range(-100, 2000), py = rng.range(gTop + 20, 1060), prx = rng.range(90, 360), pry = prx * rng.range(0.16, 0.34);
    g.fillStyle = rng.chance(0.5) ? rgba(PAL.parchment, rng.range(0.03, 0.09)) : rgba(PAL.clayDeep, rng.range(0.04, 0.10));
    g.beginPath(); g.ellipse(px, py, prx, pry, rng.range(-0.12, 0.12), 0, TAU); g.fill();
  }

  // concrete slab seam lines receding (bg: slab_seams)
  for (let i = 0; i < 4; i++) {
    const y0 = gTop + 120 + i * 130;
    g.strokeStyle = rgba(PAL.clayDeep, 0.34 + i * 0.02); g.lineWidth = 2 + i * 0.5;
    g.beginPath(); g.moveTo(-20, y0 + 30); g.quadraticCurveTo(700, y0 - 26, 1940, y0 + 22); g.stroke();
    tracker.add('bg', 'slab_seams');
  }

  // concrete aggregate pits / speckle clusters (bg: concrete_aggregate)
  for (let i = 0; i < 54; i++) {
    const ax = rng.range(10, 1910), ay = rng.range(gTop + 30, 1070);
    // avoid the sky
    const sz = rng.range(2, 6) * (0.6 + (ay - gTop) / 680 * 0.9);
    const cx = ax - sz * 1.2, cy = ay - sz * 0.5;
    g.fillStyle = rgba(PAL.clayDeep, rng.range(0.28, 0.5));
    g.beginPath(); g.ellipse(cx, cy, sz, sz * 0.62, 0, 0, TAU); g.fill();
    g.fillStyle = rgba(PAL.parchment, rng.range(0.18, 0.4));
    g.beginPath(); g.ellipse(cx - sz * 0.2, cy - sz * 0.26, sz * 0.72, sz * 0.38, 0, 0, TAU); g.fill();
    tracker.add('bg', 'concrete_aggregate');
  }
  // hairline cracks (bg: hairline_cracks)
  for (let i = 0; i < 16; i++) {
    let hx = rng.range(40, 1860), hy = rng.range(gTop + 50, 1050);
    const len = rng.range(40, 160), a = rng.range(-0.9, 0.9) + (i % 3 === 0 ? 1.2 : 0);
    g.strokeStyle = rgba(PAL.clayDeep, rng.range(0.32, 0.6)); g.lineWidth = rng.range(1, 2.4); g.lineCap = 'round';
    g.beginPath(); g.moveTo(hx, hy);
    for (let k = 1; k <= 4; k++) {
      hx += Math.cos(a + rng.range(-0.5, 0.5)) * len / 4; hy += Math.sin(a + rng.range(-0.4, 0.4)) * len / 4 * 0.45;
      g.lineTo(hx, hy);
    }
    g.stroke();
    tracker.add('bg', 'hairline_cracks');
  }

  // distant sediment / soil contour bands at horizon edge (bg: sediment_contours)
  for (let i = 0; i < 18; i++) {
    const yy = gTop + 6 + i * 3.4 + rng.range(-1, 1);
    g.strokeStyle = rgba(i % 2 ? PAL.parchmentDim : PAL.clayDeep, rng.range(0.14, 0.34)); g.lineWidth = rng.range(1.2, 2.6);
    g.beginPath(); g.moveTo(-10, yy + rng.range(-3, 3));
    g.bezierCurveTo(520, yy + rng.range(-8, 8), 1300, yy + rng.range(-8, 8), 1930, yy + rng.range(-4, 4)); g.stroke();
    tracker.add('bg', 'sediment_contours');
  }

  // ---------- the main crack ----------
  // runs from lower-left toward the right, a little above the hero stage
  const crack = cfg.crack || [[-40, 930], [260, 880], [520, 838], [800, 812], [1080, 800], [1360, 770], [1640, 730], [1960, 700]];
  const crackWidth = cfg.crackWidth || 34;
  function crackEdge(side) {
    const pts = [];
    for (let i = 0; i < crack.length; i++) {
      const p = crack[i];
      const w = crackWidth * (0.35 + 0.85 * (i / (crack.length - 1))) * (0.75 + 0.25 * Math.sin(i * 2.3));
      // jagged lips
      pts.push([p[0] + (side < 0 ? -1 : 1) * Math.abs(w) * (0.8 + 0.25 * rng.range(-1, 1)), p[1] + (side < 0 ? -1 : 1) * w * rng.range(0.08, 0.32)]);
    }
    return pts;
  }
  const lipUp = [], lipDown = [];
  for (let i = 0; i < crack.length; i++) {
    const p = crack[i];
    const w = crackWidth * (0.35 + 0.85 * (i / (crack.length - 1)));
    lipUp.push([p[0], p[1] - w * 0.55 - rng.range(0, 6)]);
    lipDown.push([p[0], p[1] + w * 0.55 + rng.range(0, 7)]);
  }
  // dark fissure
  g.save();
  const cg = g.createLinearGradient(0, 760, 0, 900);
  cg.addColorStop(0, '#0A2026'); cg.addColorStop(0.55, '#08181D'); cg.addColorStop(1, '#164049');
  g.fillStyle = cg;
  g.beginPath(); g.moveTo(lipUp[0][0], lipUp[0][1]);
  for (let i = 1; i < lipUp.length; i++) g.lineTo(lipUp[i][0], lipUp[i][1]);
  for (let i = lipDown.length - 1; i >= 0; i--) g.lineTo(lipDown[i][0], lipDown[i][1]);
  g.closePath(); g.fill();
  // inner depth shadow & highlights
  g.strokeStyle = rgba(PAL.goldPale, 0.25); g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(lipUp[0][0], lipUp[0][1] + 6);
  for (let i = 1; i < lipUp.length; i++) g.lineTo(lipUp[i][0], lipUp[i][1] + 7); g.stroke();
  g.restore();
  // sunlit upper lip (bright edge) and shaded lower lip
  g.strokeStyle = rgba(PAL.goldPale, 0.72); g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(lipUp[0][0], lipUp[0][1] - 2);
  for (let i = 1; i < lipUp.length; i++) g.lineTo(lipUp[i][0], lipUp[i][1] - 2); g.stroke();
  g.strokeStyle = rgba(PAL.clayDeep, 0.8); g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(lipDown[0][0], lipDown[0][1] + 2);
  for (let i = 1; i < lipDown.length; i++) g.lineTo(lipDown[i][0], lipDown[i][1] + 3); g.stroke();

  // fractured shale edges along the crack lips (fg: shale_edges)
  for (let i = 0; i < 34; i++) {
    const k = rng.int(0, crack.length - 1);
    const base = rng.chance(0.5) ? lipUp[k] : lipDown[k];
    const sx = base[0] + rng.range(-50, 50), sy = base[1] + rng.range(-18, 20);
    const sw = rng.range(9, 22), sh = rng.range(5, 12);
    const a = rng.range(-0.5, 0.5) + (base === lipUp[k] ? -0.1 : 0.12);
    g.save(); g.translate(sx, sy); g.rotate(a);
    g.fillStyle = 'rgba(7,26,31,0.28)';
    g.beginPath(); g.ellipse(2, sh * 0.55, sw * 1.05, sh * 0.6, 0, 0, TAU); g.fill();
    const lg = g.createLinearGradient(0, -sh, 0, sh);
    lg.addColorStop(0, mix(PAL.parchment, PAL.gold, rng.range(0.1, 0.5)));
    lg.addColorStop(0.5, mix(PAL.clayLight, PAL.clay, 0.5));
    lg.addColorStop(1, PAL.clayDeep);
    g.fillStyle = lg;
    g.beginPath(); g.moveTo(-sw, 0); g.lineTo(-sw * 0.35, -sh); g.lineTo(sw * 0.55, -sh * 0.7); g.lineTo(sw, sh * 0.15); g.lineTo(sw * 0.2, sh * 0.75); g.lineTo(-sw * 0.5, sh * 0.55); g.closePath(); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.72); g.lineWidth = 1.4; g.stroke();
    g.strokeStyle = rgba(PAL.goldPale, 0.55); g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(-sw * 0.32, -sh * 0.88); g.lineTo(sw * 0.5, -sh * 0.62); g.stroke();
    g.restore();
    tracker.add('fg', 'shale_edges');
  }

  // landmark pebble (kept identical across shots for continuity)
  const landmark = cfg.landmark || [640, 806, 86, 52];
  drawPebble(g, landmark[0], landmark[1], landmark[2], landmark[3], rng, { base: '#C99862' });
  // engraved mark on landmark pebble: a thin cyan survey tick (explanatory overlay, subtle)
  g.strokeStyle = rgba(PAL.overlayCyan, 0.55); g.lineWidth = 3;
  g.beginPath(); g.moveTo(landmark[0] - 12, landmark[1] - 6); g.lineTo(landmark[0] - 12, landmark[1] + 12); g.stroke();

  // wet sheen puddles at left if wet
  if (wet) {
    const pg = g.createLinearGradient(0, 560, 0, 830);
    pg.addColorStop(0, 'rgba(255,214,140,0.32)'); pg.addColorStop(0.5, 'rgba(34,86,94,0.38)'); pg.addColorStop(1, 'rgba(13,41,48,0.20)');
    g.fillStyle = pg;
    g.beginPath(); g.ellipse(180, 690, 360, 88, -0.06, 0, TAU); g.fill();
    g.strokeStyle = rgba(PAL.goldPale, 0.45); g.lineWidth = 2.4;
    g.beginPath(); g.ellipse(180, 690, 330, 74, -0.06, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  }

  // weeds / grass tufts growing from the crack (bg + fg mix)
  const tufts = cfg.tufts || [[360, 842, 140, 0.5], [1480, 744, 120, 0.32], [1120, 786, 84, 0.12]];
  for (const tf of tufts) {
    for (let k = 0; k < 7; k++) {
      const ang = (k - 3) * 0.16 + rng.range(-0.1, 0.1) + tf[3];
      grassBlade(g, tf[0] + rng.range(-14, 14), tf[1] + rng.range(-4, 4), tf[2] * rng.range(0.65, 1.1), rng.range(5, 9), rng.range(-0.3, 0.3), ang, '#3D5643', '#7E9560', rgba(PAL.goldPale, 0.35));
      tracker.add('fg', 'crack_grass');
    }
  }

  // seed husks scattered in midground (fg: seed_husks)
  const huskSpots = cfg.husks || [[210, 792, 22, -0.3], [470, 906, 26, 0.2], [820, 918, 24, -0.15], [1210, 838, 20, 0.5], [1560, 792, 26, -0.35], [1760, 876, 20, 0.15], [980, 742, 16, 0.1], [1420, 866, 22, 0.3], [330, 700, 14, -0.1], [1710, 690, 15, 0.2], [740, 690, 13, 0.4], [1090, 690, 12, -0.4], [1900, 760, 18, 0.05], [90, 880, 18, 0.25]];
  for (const hs of huskSpots) {
    if (hs[0] < 10 || hs[0] > 1910 || hs[1] < gTop + 20 || hs[1] > 1070) continue;
    drawSeedHusk(g, hs[0], hs[1], hs[2], hs[3], rng);
    tracker.add('fg', 'seed_husks');
  }

  // distant workers on the trails (bg: distant_workers) — tiny silhouettes with six legs
  const workerSpots = cfg.workers || [[280, 660], [360, 668], [440, 652], [520, 664], [610, 656], [700, 668], [790, 654], [880, 662], [980, 656], [1070, 666], [1160, 652], [1250, 660], [1340, 654], [1430, 664], [1520, 656], [1620, 664], [1710, 654], [1800, 660], [950, 624], [1020, 630], [1100, 622], [1210, 632], [1300, 626]];
  for (const ws of workerSpots) {
    const sc = 0.26 + (ws[1] - 600) / 400 * 0.3;
    g.save(); g.translate(ws[0], ws[1]); g.scale(sc, sc);
    const dir = (ws[0] % 3 === 0) ? -1 : 1;
    g.scale(dir, 1);
    g.fillStyle = 'rgba(7,26,31,0.22)';
    g.beginPath(); g.ellipse(0, 36, 44, 9, 0, 0, TAU); g.fill();
    // legs (six)
    g.strokeStyle = '#2A1811'; g.lineWidth = 4.2; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const bx = [14, 0, -12][k];
      g.beginPath(); g.moveTo(bx, 8); g.lineTo(bx + [26, 4, -24][k], 30 + (k % 2) * 6); g.stroke();
      g.beginPath(); g.moveTo(bx + 2, 6); g.lineTo(bx + [18, -2, -32][k], 26 + ((k + 1) % 2) * 6); g.stroke();
    }
    // body
    g.fillStyle = mix(PAL.antMid, PAL.antDark, 0.45);
    g.beginPath(); g.ellipse(-30, 0, 22, 14, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(-4, 2, 17, 11, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(28, 0, 12, 10, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2A1811'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(34, -8); g.quadraticCurveTo(48, -26, 62, -14); g.stroke();
    g.beginPath(); g.moveTo(32, -7); g.quadraticCurveTo(44, -20, 56, -6); g.stroke();
    g.restore();
    tracker.add('bg', 'distant_workers');
  }

  // ---------- foreground framing (fg) ----------
  // big dark grass blades at the lower corners
  const fgBlades = [[-20, 1100, 520, 46, 0.14, -0.10], [90, 1110, 380, 34, 0.22, -0.22], [1920, 1110, 540, 48, -0.14, 0.08], [1800, 1110, 420, 36, -0.2, 0.18], [1740, 1110, 300, 28, -0.25, 0.5], [-10, 880, 360, 30, 0.16, -0.02], [1930, 900, 380, 32, -0.12, 0.3], [240, 1120, 260, 24, 0.2, -0.5]];
  for (const b of fgBlades) {
    const col = b[2] > 400 ? '#122A2A' : '#1C3A31';
    grassBlade(g, b[0], b[1], b[2], b[3], b[4], b[5], col, mix(col, PAL.leaf, 0.4), rgba(PAL.goldPale, 0.22));
    tracker.add('fg', 'foreground_blades');
  }
  // foreground gravel chips & root fibres along the bottom edge
  for (let i = 0; i < 16; i++) {
    const gx = 70 + i * 118 + rng.range(-30, 30), gy = 1052 + rng.range(-16, 16), sz = rng.range(9, 20);
    g.fillStyle = mix(PAL.gold, PAL.parchmentDim, rng.range(0.1, 0.6));
    g.beginPath(); g.moveTo(gx - sz, gy + 4); g.lineTo(gx - sz * 0.4, gy - sz * 0.6); g.lineTo(gx + sz * 0.5, gy - sz * 0.4); g.lineTo(gx + sz, gy + 4); g.lineTo(gx, gy + sz * 0.45); g.closePath(); g.fill();
    g.strokeStyle = rgba(PAL.clayDeep, 0.7); g.lineWidth = 1.4; g.stroke();
    tracker.add('fg', 'gravel_chips');
  }

  if (wet) {
    // water beads on concrete (fg: water_beads)
    for (let i = 0; i < 22; i++) {
      const wx = rng.range(120, 1780), wy = rng.range(760, 1050), wr = rng.range(4, 11);
      const wg = g.createRadialGradient(wx - wr * 0.3, wy - wr * 0.4, wr * 0.1, wx, wy, wr);
      wg.addColorStop(0, 'rgba(255,246,228,0.9)'); wg.addColorStop(0.5, 'rgba(255,214,140,0.45)'); wg.addColorStop(1, 'rgba(30,74,84,0.55)');
      g.fillStyle = wg; g.beginPath(); g.ellipse(wx, wy, wr * 1.15, wr * 0.8, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(PAL.petrol, 0.5); g.lineWidth = 1.2; g.beginPath(); g.ellipse(wx, wy, wr * 1.15, wr * 0.8, 0, 0.2, Math.PI * 0.95); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(wx - wr * 0.35, wy - wr * 0.32, wr * 0.28, 0, TAU); g.fill();
      tracker.add('fg', 'water_beads');
    }
    // moss tufts along the seam (fg: moss_tufts)
    for (let i = 0; i < 24; i++) {
      const mx = rng.range(40, 1880), my = rng.range(840, 1030);
      g.fillStyle = rgba(i % 3 === 0 ? '#5E7A53' : '#3D5643', 0.75);
      for (let k = 0; k < 4; k++) {
        g.beginPath(); g.ellipse(mx + k * 5 - 8 + rng.range(-2, 2), my + rng.range(-3, 3), 5 + rng.range(0, 4), 3 + rng.range(0, 2), 0, 0, TAU); g.fill();
      }
      tracker.add('fg', 'moss_tufts');
    }
  }
  // root fibres / dry filaments in front (fg: root_fibres)
  for (let i = 0; i < 16; i++) {
    const x0 = 30 + i * 122 + rng.range(-20, 20), y0 = 1092;
    g.strokeStyle = rgba(i % 2 ? PAL.parchmentDim : PAL.clayLight, rng.range(0.25, 0.5)); g.lineWidth = rng.range(1.4, 3.2); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0);
    g.bezierCurveTo(x0 + rng.range(-30, 30), y0 - 40, x0 + rng.range(-60, 60), y0 - 70, x0 + rng.range(-80, 80), y0 - 100 - rng.range(0, 30)); g.stroke();
    tracker.add('fg', 'root_fibres');
  }

  // grain & vignette
  applyGrain(g, grain, W, H, 0.5, 'soft-light');
  const vg = g.createRadialGradient(W * 0.5, H * 0.52, H * 0.34, W * 0.5, H * 0.52, H * 1.05);
  vg.addColorStop(0, 'rgba(7,26,31,0)'); vg.addColorStop(1, 'rgba(7,26,31,0.40)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.restore();

  return { layer, cfg: { horizonY, wet, landmark, crack } };
}

module.exports = { buildPavement, drawPebble, drawSeedHusk, grassBlade };
