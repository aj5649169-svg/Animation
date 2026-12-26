'use strict';
// Top-down sidewalk, garden soil and underground chamber scenes.
const { C, rgba, roundRect, linear } = require('./theme');
const { TAU, clamp, lerp, easeInOutCubic, easeOutCubic, easeInOutSine, makeRng } = require('./motion');
const core = require('./core');
const { ant, fallen, walkingAnt, withCamera, dashedPath, borderLine, arrow, fallenHeap, topplingAnt, dustMotes, odometer, sets } = core;
const A = require('../assets');
const { drawCaterpillar, drawSpider, drawBeetle, drawCentipede, drawBird } = require('../assets/final/actors');

function contactGlow(ctx, x, y, t, lt, color = C.cyan, scale = 1) {
  const pulse = 0.65 + 0.35 * Math.sin(lt * 7);
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 2, x, y, 86 * scale);
  g.addColorStop(0, rgba('#FFFFFF', 0.85 * pulse)); g.addColorStop(0.25, rgba(color, 0.6 * pulse)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 86 * scale, 0, TAU); ctx.fill();
  for (let i = 0; i < 2; i++) {
    const r = (18 + i * 22) * scale + ((lt * 46 + i * 18) % 34);
    ctx.strokeStyle = rgba(color, 0.55 * (1 - r / (110 * scale))); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ topdown
function topdown(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const setInfo = sets.topdownSidewalk(ctx, t, { time: 'day' });
  const crackY = sets.SIDEWALK.crackY;
  let extra = 0;
  withCamera(ctx, lerp(1.0, 1.035, easeInOutSine(p)), 0, 0, () => {
    const drawStreams = (n, scale, spread) => {
      for (let i = 0; i < n; i++) {
        const dir = i % 2 ? 1 : -1;
        const lane = (i % 3) - 1;
        const x = ((lt * 44 * dir + i * 173) % 2160 + 2160) % 2160 - 120;
        ant(ctx, x, crackY + lane * 15 + spread, scale * (0.9 + (i % 3) * 0.07), dir, {
          seed: 500 + i, species: 'argentine', t: t + i * 0.31, dist: lt * 50 + i * 70,
          pose: { brace: 0.1, fight: 0.1, rear: 0.05, mandible: 0.35 }, walk: 0.85, shadow: true,
        }); extra++;
      }
    };
    if (mode === 'streams') {
      drawStreams(18, 0.72, 0);
      // skirmish at the middle of the crack
      const sc = 1.05, gap = 130;
      ant(ctx, 960 - gap / 2 + Math.sin(lt * 5) * 5, crackY + 4, sc, 1, { seed: 520, species: 'argentine', t, dist: lt * 20, pose: { brace: 0.8, fight: 0.9, mandible: 0.9, rear: 0.3 }, walk: 0.2, shadow: true }); extra++;
      ant(ctx, 960 + gap / 2 - Math.sin(lt * 5) * 5, crackY + 4, sc, -1, { seed: 521, species: 'argentine', t: t + 0.3, dist: lt * 20, pose: { brace: 0.8, fight: 0.9, mandible: 0.9, rear: 0.3 }, walk: 0.2, shadow: true }); extra++;
      contactGlow(ctx, 960, crackY - 26, t, lt, C.amber, 0.5); extra++;
      // small traffic arrows drawn as chevrons near ends (no text)
      for (let side = -1; side <= 1; side += 2) {
        ctx.strokeStyle = rgba(C.parchment, 0.55); ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) { const bx = 960 + side * (590 + k * 34); ctx.beginPath(); ctx.moveTo(bx - side * 14, crackY - 42); ctx.lineTo(bx + side * 12, crackY - 42 + 18); ctx.lineTo(bx - side * 14, crackY - 42 + 36); ctx.stroke(); extra++; }
      }
    } else if (mode === 'clean') {
      drawStreams(12, 0.62, 4);
      // a few clean grains + a tiny leaf: no body pile
      const rng = makeRng('clean-to');
      for (let i = 0; i < 7; i++) sets.crumb(ctx, 320 + i * 210, 300 + (i % 3) * 220, 5 + (i % 3) * 2, 700 + i, '#C9BDA3'), extra++;
      ant(ctx, 520, 760, 1.25, 1, { seed: 530, species: 'argentine', t, dist: lt * 50, pose: { brace: 0.1, mandible: 0.35, rear: 0.06 }, walk: 0.85, shadow: true }); extra++;
      ant(ctx, 1360, 770, 1.25, -1, { seed: 531, species: 'argentine', t: t + 0.4, dist: lt * 50, pose: { brace: 0.1, mandible: 0.35, rear: 0.06 }, walk: 0.85, shadow: true }); extra++;
    } else if (mode === 'macro') {
      // magnifying circle comparing a tiny worker to concrete grains
      const cx = 1260, cy = 560, R = 300, zoom = 2.3;
      drawStreams(10, 0.6, 0);
      ctx.save();
      ctx.fillStyle = 'rgba(8,18,20,0.32)'; ctx.fillRect(-40, -40, 2000, 1160);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
      ctx.fillStyle = linear(ctx, cx - R, cy - R, cx + R, cy + R, [[0, '#D8CCB4'], [1, '#A99C84']]); ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(zoom, zoom);
      const rng = makeRng('macro' + cfg.id);
      for (let i = 0; i < 18; i++) { const a = rng.range(0, TAU), r = rng.range(10, 115); ctx.fillStyle = rgba(rng.pick(['#7D7363', '#E7DBC2', '#5F574A', '#B4A78E']), 0.6); ctx.beginPath(); ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, rng.range(6, 22), rng.range(4, 12), rng.range(0, TAU), 0, TAU); ctx.fill(); extra++; }
      // magnified crumb and ant
      ctx.fillStyle = 'rgba(40,28,14,0.3)'; ctx.beginPath(); ctx.ellipse(-30, 64, 86, 24, 0, 0, TAU); ctx.fill();
      sets.crumb(ctx, -34, 28, 54, 910, '#C9B48C');
      ant(ctx, 42, 88, 1.22, -1, { seed: 540, species: 'argentine', t, dist: lt * 18, pose: { brace: 0.1, mandible: 0.35, rear: 0.05, antennaReach: 0.3 }, walk: 0.35, shadow: false }); extra++;
      ctx.strokeStyle = rgba(C.amber, 0.6); ctx.lineWidth = 2.4; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(-34, 30, 72, 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++;
      ctx.restore();
      // lens glints
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, R - 20, Math.PI * 1.06, Math.PI * 1.35); ctx.stroke(); extra++;
      ctx.restore();
      // brass rim + handle
      ctx.save();
      ctx.strokeStyle = '#3A2A16'; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(cx, cy, R + 8, 0, TAU); ctx.stroke();
      const rg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); rg.addColorStop(0, '#F5D892'); rg.addColorStop(0.5, '#B98A3E'); rg.addColorStop(1, '#6E4A20');
      ctx.strokeStyle = rg; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(cx, cy, R + 8, 0, TAU); ctx.stroke();
      ctx.save(); ctx.translate(cx + R * 0.72, cy + R * 0.72); ctx.rotate(Math.PI * 0.25);
      roundRect(ctx, 0, -24, 230, 48, 24); ctx.fillStyle = '#6B4626'; ctx.fill(); ctx.strokeStyle = '#2C1A0C'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,160,0.25)'; roundRect(ctx, 20, -14, 190, 10, 5); ctx.fill(); ctx.restore();
      ctx.restore(); extra += 4;
    } else if (mode === 'counter') {
      drawStreams(16, 0.68, 0);
      ant(ctx, 640, 800, 1.0, 1, { seed: 550, species: 'argentine', t, dist: lt * 30, pose: { brace: 0.2, fight: 0.2, mandible: 0.4, rear: 0.1 }, walk: 0.5, shadow: true }); extra++;
      ant(ctx, 1300, 790, 1.0, -1, { seed: 551, species: 'argentine', t: t + 0.3, dist: lt * 30, pose: { brace: 0.2, fight: 0.2, mandible: 0.4, rear: 0.1 }, walk: 0.5, shadow: true }); extra++;
      const roll = Math.round(30000000 * easeOutCubic(clamp(p * 1.05)));
      const label = roll.toLocaleString('en-US');
      odometer(ctx, 340, 646, 1240, 224, label, { color: C.amber });
      extra += 8;
      // punctuation caption bars (graphic, not text)
      ctx.fillStyle = rgba(C.parchment, 0.75); roundRect(ctx, 360, 606, 150, 8, 4); ctx.fill();
      ctx.fillStyle = rgba(C.amber, 0.9); roundRect(ctx, 524, 606, 70, 8, 4); ctx.fill(); extra += 2;
    } else if (mode === 'watchStep') {
      // close view: two streams, giant leaf shadows, a looming dark disc edge top-right
      drawStreams(24, 0.82, 0);
      const rng = makeRng('watch');
      for (let i = 0; i < 6; i++) { const x = rng.range(120, 1800), y = rng.range(240, 960); sets.leaf(ctx, x, y, rng.range(110, 190), rng.range(32, 56), rng.range(0, TAU), rng.pick(['#6A9A5A', '#4C7A49', '#7FA85E']), { veins: 5 }); extra++; }
      // shoe-sole shadow edge entering from top right as a warning
      const g = ctx.createRadialGradient(1760, 80, 40, 1760, 80, 660);
      g.addColorStop(0, 'rgba(8,14,16,0.5)'); g.addColorStop(0.6, 'rgba(8,14,16,0.24)'); g.addColorStop(1, 'rgba(8,14,16,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(1760, 80, 660, 0, TAU); ctx.fill(); extra++;
      // glowing warning ring around the crack center
      ctx.strokeStyle = rgba(C.amber, 0.35 + 0.2 * Math.sin(lt * 3)); ctx.lineWidth = 6; ctx.setLineDash([24, 18]); ctx.beginPath(); ctx.arc(960, crackY, 190 + 10 * Math.sin(lt * 2), 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++;
    }
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

// ------------------------------------------------------------------ garden
function mound(ctx, x, y, s) {
  A.drawAsset(ctx, 'f.prop.nestMound', { x, y, scale: s, t: 0 });
}
function boundaryLoop(ctx, cx, cy, rx, ry, progress, color, t, dashed = true, wobble = 0.06, seed = 1) {
  const rng = makeRng('bound' + seed);
  const pts = [];
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU; const w = 1 + Math.sin(a * 3 + 0.7) * wobble + Math.sin(a * 5 + 1.1) * wobble * 0.5 + (rng.next() - 0.5) * 0.012;
    pts.push([cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w]);
  }
  dashedPath(ctx, pts, progress, color, 6, dashed ? [18, 12] : [], t, true);
}

function garden(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const topdownMode = (mode === 'network') || (cfg.id === 'S133');
  const setInfo = sets.gardenSoil(ctx, t, { variant: cfg.set === 'dry' ? 'dry' : 'sunny', topdown: topdownMode, cloudShadows: !topdownMode });
  const gy = 800;
  let extra = 0;
  const info = {};
  if (mode === 'solo') {
    const hero = cfg.hero || 'native';
    const isTag = cfg.tag;
    const x0 = isTag ? 380 : 260, x1 = isTag ? 1180 : 1460;
    withCamera(ctx, lerp(1.0, 1.035, easeInOutSine(p)), 0, 0, () => {
      const x = lerp(x0, x1, easeInOutSine(clamp(p * 0.95 + 0.025)));
      ant(ctx, x, gy, isTag ? 1.85 : 1.65, 1, { seed: 560, species: hero, t, dist: (x - x0) / 1.7, pose: { brace: 0.12, fight: 0, rear: 0.07, mandible: 0.35 }, walk: 0.82, shadow: true }); extra++;
      dustMotes(ctx, t, x - 40, gy + 8, 4, 'solo-dust-' + cfg.id, 0.35);
      if (isTag) {
        info.tagPos = [Math.max(250, Math.min(1650, x + 190)), 588];
        ctx.strokeStyle = rgba(C.cyan, 0.5); ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(x, gy - 58, 104, 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++;
        ctx.strokeStyle = rgba(C.cyan, 0.55); ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(info.tagPos[0], info.tagPos[1] + 62); ctx.lineTo(x + 40, gy - 156); ctx.stroke(); ctx.setLineDash([]); extra++;
      }
    });
  } else if (mode === 'caterpillar') {
    const move = easeInOutSine(clamp((p - 0.56) / 0.44));
    const w1x = lerp(380, 820, easeOutCubic(clamp(p / 0.36))) - move * 300;
    const w2x = lerp(1560, 1120, easeOutCubic(clamp(p / 0.36))) - move * 300;
    const catX = 972 - move * 300;
    const strug = lt > 2.35 ? Math.sin(lt * 8) * 6 : 0;
    withCamera(ctx, 1.025, 0, 0, () => {
      drawCaterpillar(ctx, { x: catX + strug, y: gy - 22, scale: 1.35, t, dir: -1 }); extra++;
      ant(ctx, w1x, gy + 6, 1.55, 1, { seed: 570, species: 'native', t, dist: Math.abs(w1x - 380) / 1.55, pose: { brace: 0.4, fight: lt > 2.35 ? 0.8 : 0.3, mandible: 0.9, rear: lt > 2.35 ? 0.25 : 0.1, crouch: 3 }, walk: lt < 2.35 ? 0.8 : 0.35, shadow: true }); extra++;
      ant(ctx, w2x, gy + 14, 1.5, -1, { seed: 571, species: 'native', t: t + 0.4, dist: Math.abs(1560 - w2x) / 1.5, pose: { brace: 0.4, fight: lt > 2.35 ? 0.8 : 0.3, mandible: 0.9, rear: lt > 2.35 ? 0.25 : 0.1, crouch: 3 }, walk: lt < 2.35 ? 0.8 : 0.35, shadow: true }); extra++;
      if (lt > 2.3) { ctx.strokeStyle = rgba(C.amber, 0.5); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(960, gy - 44, 70 + 6 * Math.sin(lt * 6), 0.2, 2.94); ctx.stroke(); extra++; }
      dustMotes(ctx, t, 940 + strug, gy, 6, 'cat-dust', 0.45);
    });
  } else if (mode === 'mounds') {
    mound(ctx, 370, gy + 28, 1.25); mound(ctx, 1550, gy + 28, 1.25); extra += 2;
    // measuring tape across the ground
    ctx.save();
    ctx.strokeStyle = '#2A2620'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(260, gy + 92); ctx.lineTo(1660, gy + 92); ctx.stroke();
    ctx.strokeStyle = '#F2C230'; ctx.lineWidth = 9; ctx.stroke();
    for (let i = 0; i <= 34; i++) { const x = 272 + i * 40.8; ctx.strokeStyle = 'rgba(20,18,12,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, gy + 86); ctx.lineTo(x, gy + (i % 5 === 0 ? 70 : 78)); ctx.stroke(); extra++; }
    ctx.fillStyle = '#2D2A22'; roundRect(ctx, 230, gy + 64, 72, 58, 12); ctx.fill(); ctx.fillStyle = '#E9B62A'; roundRect(ctx, 242, gy + 74, 48, 30, 6); ctx.fill(); extra += 2;
    ctx.restore();
    // scuffle: four workers in two clear pairs
    const xs = [[805, 1, 8, -1], [690, 1, -22, -1], [1115, -1, 8, 1], [1230, -1, -22, 1]];
    for (let i = 0; i < xs.length; i++) {
      const [bx, dir, dy, side] = xs[i]; const wob = Math.sin(lt * 6 + i * 1.8) * 7;
      ant(ctx, bx + wob, gy + dy, 1.12, dir, { seed: 580 + i, species: 'native', t: t + i * 0.3, dist: lt * 18, pose: { brace: 0.7, fight: 0.8, mandible: 0.75, rear: 0.26 + 0.1 * Math.sin(lt * 5 + i), crouch: 3 }, walk: 0.3, shadow: true }); extra++;
    }
    if (p > 0.42) {
      const k = easeOutCubic(clamp((p - 0.42) / 0.14));
      ctx.strokeStyle = rgba(C.red, 0.9); ctx.lineWidth = 16; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(820, gy + 92); ctx.lineTo(860, gy + 92); ctx.stroke();
      ctx.strokeStyle = 'rgba(242,194,48,0.9)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(820, gy + 92); ctx.lineTo(lerp(820, 1600, k), gy + 92); ctx.stroke(); extra++;
    }
    dustMotes(ctx, t, 960, gy, 6, 'mounds-dust', 0.4);
  } else if (mode === 'duelMounds') {
    mound(ctx, 270, gy + 20, 1.15); mound(ctx, 1650, gy + 20, 1.15); extra += 2;
    // ranks
    for (let side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ant(ctx, 960 + side * (270 + i * 165), gy - i * 18, 1.1, -side, { seed: 600 + i + (side + 2) * 5, species: 'native', t: t + i * 0.4, dist: lt * 14, pose: { brace: 0.9, fight: 0.5, mandible: 0.7, rear: 0.2 }, walk: 0.25, shadow: true }); extra++;
    }
    const kill = clamp((lt - 0.6) / 0.45);
    const leftX = lerp(840, 905, easeOutCubic(clamp((lt - 0.5) / 0.7)));
    ant(ctx, leftX + Math.sin(lt * 5) * 4, gy + 4, 1.85, 1, { seed: 610, species: 'native', t, dist: lt * 16, pose: { brace: 0.8, fight: kill >= 1 ? 0.25 : 0.9, mandible: kill >= 1 ? 0.7 : 1, rear: kill >= 1 ? 0.55 : 0.35 }, walk: 0.25, shadow: true }); extra++;
    if (kill < 1) topplingAnt(ctx, 1080, gy, 1.8, -1, kill, { seed: 611, species: 'native', pose: { brace: 0.8, fight: 0.9, mandible: 1, rear: 0.35 } });
    else fallen(ctx, 1080, gy + 20, 1.78, { rot: -0.22, species: 'native' });
    extra++;
    if (kill > 0.2 && kill < 0.95) { ctx.strokeStyle = rgba(C.red, 0.6); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(1060, gy - 50, 90 + kill * 30, 0, TAU); ctx.stroke(); extra++; }
    dustMotes(ctx, t, 960, gy, 7, 'duel-dust', 0.5);
  } else if (mode === 'pairMeet') {
    withCamera(ctx, 1.03, 0, 0, () => {
      const sc = 1.8, gap = 150 * sc, mid = 960;
      const e = easeInOutSine(clamp(p / 0.55));
      const xL = lerp(420, mid - gap / 2, e), xR = lerp(1500, mid + gap / 2, e);
      const calm = clamp((p - 0.5) / 0.2);
      ant(ctx, xL, gy + 4, sc, 1, { seed: 620, species: 'argentine', t, dist: Math.abs(xL - 420) / sc, pose: { brace: 0.12, fight: 0, rear: 0.06, mandible: 0.3, antennaReach: 0.75 * calm }, walk: e < 1 ? 0.85 : 0.1, shadow: true }); extra++;
      ant(ctx, xR, gy - 6, sc, -1, { seed: 621, species: 'argentine', t: t + 0.25, dist: Math.abs(1500 - xR) / sc, pose: { brace: 0.12, fight: 0, rear: 0.06, mandible: 0.3, antennaReach: 0.75 * calm }, walk: e < 1 ? 0.85 : 0.1, shadow: true }); extra++;
      if (e > 0.95) contactGlow(ctx, mid, gy - 0.45 * sc * 76, t, lt, C.cyan, 0.95);
      dustMotes(ctx, t, 960, gy, 4, 'pair-dust', 0.35);
    });
  } else if (mode === 'nativeDefends') {
    ant(ctx, 760, gy + 6, 2.3, 1, { seed: 630, species: 'native', caste: 'major', t, dist: lt * 10, pose: { brace: 0.65, fight: 0.85, mandible: 0.95, rear: 0.52 + 0.1 * Math.sin(lt * 5), crouch: 3 }, walk: 0.25, shadow: true }); extra++;
    for (let i = 0; i < 3; i++) {
      const x = lerp(1760 - i * 140, 1150 + i * 150, easeOutCubic(clamp(p / 0.45)));
      ant(ctx, x, gy - i * 14 + 8, 1.55, -1, { seed: 631 + i, species: 'argentine', t: t + i * 0.3, dist: p * 260, pose: { brace: 0.4, fight: 0.7, mandible: 0.85, rear: 0.2 }, walk: 0.65, shadow: true }); extra++;
    }
    dustMotes(ctx, t, 980, gy, 6, 'defend-dust', 0.5);
  } else if (mode === 'natives') {
    withCamera(ctx, 1.03, 0, 0, () => {
      // food pile
      sets.crumb(ctx, 1010, gy + 22, 34, 31, '#E2B266'); sets.crumb(ctx, 940, gy + 38, 22, 32, '#D39A4F'); sets.seedHusk(ctx, 1070, gy + 44, 52, -0.25, 33); sets.crumb(ctx, 1160, gy + 34, 18, 34, '#E9C27C'); extra += 4;
      for (let i = 0; i < 3; i++) {
        const x = lerp(320 + i * 130, 640 + i * 120, easeOutCubic(clamp(p / 0.55)));
        const stop = clamp(p / 0.55);
        ant(ctx, x, gy - i * 16 + 12, 1.35, 1, { seed: 640 + i, species: 'native', t: t + i * 0.5, dist: stop * 240, pose: { brace: 0.25, fight: 0.15 * (1 - stop), mandible: 0.45, rear: 0.18 + 0.1 * stop, antennaReach: 0.3 }, walk: 0.5, shadow: true }); extra++;
      }
      for (let i = 0; i < 2; i++) {
        const x = lerp(1500 + i * 170, 1290 + i * 160, easeInOutSine(clamp(p * 0.85)));
        ant(ctx, x, gy + (i ? 18 : 4), 1.6, -1, { seed: 645 + i, species: 'argentine', t: t + i * 0.4, dist: p * 200, pose: { brace: 0.35, fight: 0.5, mandible: 0.7, rear: 0.16 }, walk: 0.7, shadow: true }); extra++;
      }
      dustMotes(ctx, t, 820, gy, 5, 'natives-dust', 0.4);
    });
  } else if (mode === 'network') {
    const ret = !!cfg.return;
    const nodes = [[420, 420], [700, 350], [960, 370], [1220, 360], [1500, 430], [560, 620], [1160, 600], [1480, 680], [400, 780], [760, 780], [1040, 800], [1420, 860], [220, 600], [1720, 560]];
    const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [1, 5], [5, 6], [2, 6], [6, 7], [4, 7], [5, 8], [8, 9], [9, 10], [6, 10], [10, 11], [7, 11], [12, 5], [13, 7], [13, 4], [9, 5], [9, 6]];
    withCamera(ctx, lerp(1.0, 1.04, easeInOutSine(p)), 0, 0, () => {
      // cyan network trails
      for (let i = 0; i < edges.length; i++) {
        const [a, b] = edges[i];
        dashedPath(ctx, [nodes[a], nodes[b]], clamp(p * 2.2 - (i % 5) * 0.08), C.cyan, 3, [10, 12], t, true); extra++;
      }
      if (ret) {
        // old three borders drawn in amber, then crossed out one by one
        const groups = [[[420, 420], [560, 620], [400, 780], [220, 600]], [[960, 370], [1160, 600], [1040, 800], [760, 780]], [[1500, 430], [1480, 680], [1420, 860], [1720, 560]]];
        for (let g = 0; g < 3; g++) {
          const c = groups[g];
          const cx = c.reduce((s, q) => s + q[0], 0) / c.length, cy = c.reduce((s, q) => s + q[1], 0) / c.length;
          boundaryLoop(ctx, cx, cy, 230, 210, 1, rgba(C.amber, 0.65), t, true, 0.08, g + 1);
          const xp = clamp((p - 0.16 - g * 0.14) / 0.16);
          if (xp > 0) {
            ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 11; ctx.lineCap = 'round';
            const l = 110 * easeOutCubic(xp);
            ctx.beginPath(); ctx.moveTo(cx - l, cy - l); ctx.lineTo(cx - l + l * 1.4, cy - l + l * 1.4); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx + l, cy - l); ctx.lineTo(cx + l - l * 1.4, cy - l + l * 1.4); ctx.stroke();
            ctx.restore(); extra++;
          }
        }
        boundaryLoop(ctx, 960, 590, 760, 360, clamp((p - 0.48) / 0.42), C.cyan, t, true, 0.045, 9); extra++;
      } else {
        boundaryLoop(ctx, 960, 590, 760, 360, clamp(p * 1.7), C.cyan, t, true, 0.045, 9); extra++;
      }
      // nests
      for (let i = 0; i < nodes.length; i++) {
        const [nx, ny] = nodes[i]; const pulse = 1 + 0.08 * Math.sin(t * 3 + i);
        ctx.fillStyle = 'rgba(8,14,8,0.45)'; ctx.beginPath(); ctx.ellipse(nx + 4, ny + 14, 42 * pulse, 18 * pulse, 0, 0, TAU); ctx.fill();
        const ng = ctx.createRadialGradient(nx - 8, ny - 10, 2, nx, ny, 40); ng.addColorStop(0, '#C99A63'); ng.addColorStop(0.6, '#8A5E38'); ng.addColorStop(1, '#3F2918');
        ctx.fillStyle = ng; ctx.beginPath(); ctx.ellipse(nx, ny, 36 * pulse, 24 * pulse, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(24,14,8,0.7)'; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = '#140D08'; ctx.beginPath(); ctx.ellipse(nx, ny + 3, 13, 8, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(C.cyan, 0.55 + 0.25 * Math.sin(t * 3 + i)); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(nx, ny, 48, 32, 0, 0, TAU); ctx.stroke(); extra += 2;
      }
      // workers walking along edges (counted, spaced)
      for (let i = 0; i < 28; i++) {
        const e = edges[(i * 5 + 3) % edges.length]; const [a, b] = e;
        const speed = 0.13 + (i % 4) * 0.025;
        let u = (lt * speed + i * 0.173) % 2; let dir = 1; if (u > 1) { u = 2 - u; dir = -1; }
        const x = lerp(nodes[a][0], nodes[b][0], u) + (i % 3 - 1) * 8, y = lerp(nodes[a][1], nodes[b][1], u) + (i % 3 - 1) * 8;
        const face = (nodes[b][0] - nodes[a][0]) * dir >= 0 ? 1 : -1;
        ant(ctx, x, y + 10, 0.58 + (i % 3) * 0.04, face, { seed: 650 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 50 + i * 30, pose: { brace: 0.2, fight: 0.15, mandible: 0.4, rear: 0.05 }, walk: 0.75, shadow: true }); extra++;
      }
    });
  } else if (mode === 'swarm') {
    withCamera(ctx, lerp(1.13, 1.0, easeInOutSine(clamp(p / 0.62))), 0, 0, () => {
      const rows = [[604, 0.66, 12, 20], [676, 0.8, 12, 27], [752, 0.93, 12, 33], [832, 1.06, 12, 40]];
      for (let r = 0; r < rows.length; r++) {
        const [y, sc, n, sp] = rows[r];
        for (let i = 0; i < n; i++) {
          const x = ((i * 172 + r * 43 + lt * sp) % 2120) - 100;
          const bob = Math.sin(t * 6 + i * 1.7 + r) * 3;
          ant(ctx, x, y + bob, sc * (0.94 + (i % 3) * 0.04), 1, { seed: 700 + r * 13 + i, species: 'argentine', t: t + i * 0.2 + r * 0.4, dist: (lt * sp + i * 172) / sc, pose: { brace: 0.3, fight: 0.25, mandible: 0.55, rear: 0.08 + (i % 4 === 0 ? 0.12 : 0) }, walk: 0.95, shadow: true }); extra++;
        }
      }
      dustMotes(ctx, t, 960, 860, 8, 'swarm-dust', 0.45);
    });
  } else if (mode === 'retreat') {
    if (cfg.id === 'S133') {
      // top-down advance: Argentine wave from the right, natives retreating left
      const e = easeInOutSine(clamp(p * 0.9 + 0.05));
      for (let i = 0; i < 10; i++) {
        const row = i % 3;
        const x = lerp(1560 + (i % 4) * 90, 980 + (i % 4) * 95 + row * 36, e) + Math.sin(lt * 3 + i) * 8;
        ant(ctx, x, 390 + row * 120 + (i % 2) * 34, 0.86, -1, { seed: 740 + i, species: 'argentine', t: t + i * 0.3, dist: e * 600, pose: { brace: 0.25, fight: 0.3, mandible: 0.55, rear: 0.1 }, walk: 0.85, shadow: true }); extra++;
      }
      for (let i = 0; i < 6; i++) {
        const row = i % 2; const x = lerp(650 + (i % 3) * 90, 280 + (i % 3) * 74, e) - (i % 2) * 26;
        ant(ctx, x, 500 + row * 170 + (i % 3) * 22, 0.8, -1, { seed: 750 + i, species: 'native', t: t + i * 0.4, dist: e * 420, pose: { brace: 0.15, fight: 0.1, mandible: 0.3, rear: 0.06, antennaeBack: true }, walk: 0.9, shadow: true }); extra++;
      }
      dashedPath(ctx, [[1550, 350], [1400, 560], [1320, 800]], 1, C.amber, 5, [16, 12], t, true);
      dashedPath(ctx, [[820, 330], [700, 580], [620, 860]], 1, C.cyan, 5, [16, 12], t, true); extra += 2;
      dustMotes(ctx, t, 900, 600, 7, 'retreat-dust', 0.45);
    } else {
      // sunny garden: natives flee left, Argentine workers enter from right
      const e = easeInOutSine(p);
      for (let i = 0; i < 3; i++) {
        const x = lerp(800 - i * 210, 300 - i * 180, e);
        ant(ctx, x, gy - 18 + (i % 2) * 34, 1.34, -1, { seed: 760 + i, species: 'native', t: t + i * 0.3, dist: e * 480, pose: { brace: 0.2, fight: 0.1, mandible: 0.45, rear: 0.08, antennaeBack: true }, walk: 0.95, shadow: true }); extra++;
      }
      for (let i = 0; i < 4; i++) {
        const x = lerp(1900 + (i % 2) * 60, 1080 + i * 196, e);
        ant(ctx, x, gy - 34 + (i % 2) * 48, 1.42, -1, { seed: 770 + i, species: 'argentine', t: t + i * 0.35, dist: e * 560, pose: { brace: 0.35, fight: 0.45, mandible: 0.7, rear: 0.14 }, walk: 0.85, shadow: true }); extra++;
      }
      dustMotes(ctx, t, 700, gy, 6, 'overrun-dust', 0.45);
    }
  } else if (mode === 'scavengers') {
    // bird in background, then spider / beetle / centipede around a pile
    drawBird(ctx, { x: 1660, y: 440, scale: 0.82, t, dir: -1 }); extra++;
    fallenHeap(ctx, 610, gy + 26, t, 12, 210, { seed: 12 });
    const sx = lerp(1560, 1020, easeOutCubic(clamp(p / 0.5)));
    drawSpider(ctx, { x: sx, y: gy - 4, scale: 1.4, t, dir: -1 }); extra++;
    drawBeetle(ctx, { x: lerp(1780, 1330, easeOutCubic(clamp((p - 0.08) / 0.55))), y: gy + 44, scale: 1.45, t, dir: -1 }); extra++;
    drawCentipede(ctx, { x: lerp(120, 470, easeOutCubic(clamp((p - 0.15) / 0.5))), y: gy + 72, scale: 1.05, t, dir: 1 }); extra++;
    dustMotes(ctx, t, 900, gy, 6, 'scav2-dust', 0.45);
  } else if (mode === 'threeNests') {
    withCamera(ctx, 1.03, 0, 0, () => {
      const e = easeInOutSine(clamp(p / 0.55));
      const eX = lerp(360, 570, e), jX = lerp(1560, 1245, e);
      ant(ctx, eX, gy - 8, 1.55, 1, { seed: 780, species: 'argentine', t, dist: (eX - 360) / 1.55, pose: { brace: 0.15, fight: 0, mandible: 0.35, rear: 0.06, antennaReach: 0.4 * clamp((p - 0.45) / 0.2) }, walk: e < 1 ? 0.8 : 0.15, shadow: true }); extra++;
      ant(ctx, 900, gy + 6, 1.7, 1, { seed: 781, species: 'argentine', t: t + 0.25, dist: lt * 8, pose: { brace: 0.15, fight: 0, mandible: 0.35, rear: 0.06, antennaReach: 0.35 }, walk: 0.18, shadow: true }); extra++;
      ant(ctx, jX, gy - 4, 1.55, -1, { seed: 782, species: 'argentine', t: t + 0.5, dist: Math.abs(1560 - jX) / 1.55, pose: { brace: 0.15, fight: 0, mandible: 0.35, rear: 0.06, antennaReach: 0.4 * clamp((p - 0.45) / 0.2) }, walk: e < 1 ? 0.8 : 0.15, shadow: true }); extra++;
      info.tagPositions = [[eX, 640, 'EU'], [900, 646, 'CA'], [jX, 640, 'JP']];
      dustMotes(ctx, t, 900, gy, 4, 'nests-dust', 0.35);
    });
  }
  info.counts = { bg: setInfo.bg, fg: setInfo.fg + extra };
  return info;
}

// ------------------------------------------------------------------ chamber
function chamber(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const setMode = mode === 'queen' ? 'queen' : 'refuse';
  const setInfo = sets.gardenCrossSection(ctx, t, { mode: setMode, warm: 1 });
  let extra = 0;
  const cx = 960, cy = 660;
  withCamera(ctx, lerp(1.0, 1.03, easeInOutSine(p)), 0, 0, () => {
    if (mode === 'queen') {
      // egg piles
      const rng = makeRng('eggs');
      for (let pile = 0; pile < 4; pile++) {
        const px = 640 + pile * 215, py = 720 + (pile % 2) * 34;
        for (let i = 0; i < 12; i++) {
          const ex = px + rng.range(-68, 68), ey = py + rng.range(-26, 26);
          ctx.fillStyle = 'rgba(20,12,8,0.35)'; ctx.beginPath(); ctx.ellipse(ex + 2, ey + 4, 12, 8, 0.2, 0, TAU); ctx.fill();
          const eg = ctx.createRadialGradient(ex - 4, ey - 4, 1, ex, ey, 13); eg.addColorStop(0, '#FFFDF0'); eg.addColorStop(0.7, '#F1E3BE'); eg.addColorStop(1, '#BFA87B');
          ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(ex, ey, 11, 8, 0.25, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(90,68,40,0.5)'; ctx.lineWidth = 1.5; ctx.stroke(); extra++;
        }
      }
      // queens around the chamber, nurses walking
      const qs = [[560, 690, 1], [720, 760, -1], [900, 640, 1], [1080, 760, -1], [1240, 660, 1], [1390, 740, -1]];
      for (let i = 0; i < qs.length; i++) {
        const [qx, qy, dir] = qs[i];
        ant(ctx, qx, qy, 1.55, dir, { seed: 800 + i, species: 'argentine', caste: 'queen', t: t + i * 0.4, dist: lt * 6, pose: { brace: 0.1, fight: 0, rear: 0.05, mandible: 0.3, pitch: 0.02 }, walk: 0.14, shadow: true, walking: 0.5 }); extra++;
      }
      for (let i = 0; i < 7; i++) {
        const lane = i % 3; const dir = i % 2 ? 1 : -1;
        const x = cx + (((lt * 34 * dir + i * 230) % 860 + 860) % 860) - 430;
        ant(ctx, x, cy + 96 + lane * 26, 1.05, dir, { seed: 820 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 40, pose: { brace: 0.15, fight: 0, rear: 0.08, mandible: 0.35 }, walk: 0.8, shadow: true }); extra++;
      }
      // warm light glints
      for (let i = 0; i < 6; i++) { ctx.fillStyle = rgba('#FFE2A8', 0.3 + 0.2 * Math.sin(t * 2 + i)); ctx.beginPath(); ctx.arc(520 + i * 170, 520 + (i % 2) * 50, 4, 0, TAU); ctx.fill(); extra++; }
    } else if (mode === 'refuseCarrier') {
      // carriers enter from left and right tunnels and dump dead into the pile
      A.drawAsset(ctx, 'f.prop.refusePile', { x: cx, y: cy + 150, scale: 0.62, t }); extra++;
      for (let i = 0; i < 3; i++) {
        const dir = i % 2 ? 1 : -1;
        const cycle = (lt * 0.28 + i * 0.33) % 1;
        let x, carrying = true;
        if (cycle < 0.62) { const u = cycle / 0.62; x = dir > 0 ? lerp(180, 840, easeOutCubic(u)) : lerp(1740, 1080, easeOutCubic(u)); }
        else { const u = (cycle - 0.62) / 0.38; x = dir > 0 ? lerp(840, 180, easeInOutSine(u)) : lerp(1080, 1740, easeInOutSine(u)); carrying = false; }
        ant(ctx, x, cy + 170 + (i % 2) * 30, 1.45, dir, { seed: 840 + i, species: 'argentine', t: t + i * 0.3, dist: Math.abs(x - 600) / 1.4, pose: { brace: 0.35, fight: 0.05, rear: carrying ? 0.4 : 0.1, mandible: carrying ? 0.85 : 0.4, crouch: 3 }, walk: 0.8, carry: carrying ? 'dead' : undefined, shadow: true }); extra++;
        if (cycle > 0.58 && cycle < 0.66) fallen(ctx, dir > 0 ? 960 + i * 26 - 18 : 960 - i * 26 + 18, cy + 190, 1.2, { rot: dir * 0.3, species: 'argentine' });
      }
      // pile of fallen at floor
      fallenHeap(ctx, cx, cy + 200, t, 12, 220, { seed: 21 });
      dustMotes(ctx, t, cx, cy + 120, 5, 'refuse-dust', 0.35, '#FFD2A0');
    } else if (mode === 'refuseDrag') {
      A.drawAsset(ctx, 'f.prop.refusePile', { x: cx, y: cy + 150, scale: 0.65, t }); extra++;
      // three workers drag dead from the upper right tunnel
      for (let i = 0; i < 3; i++) {
        const e = easeInOutSine(clamp((p - i * 0.12) / 0.68));
        const x = lerp(1520 - i * 70, 1030 - i * 90, e), y = lerp(520 + i * 30, cy + 148 + i * 16, e);
        ant(ctx, x, y, 1.45, -1, { seed: 860 + i, species: 'argentine', t: t + i * 0.3, dist: (1520 - x) / 1.45, pose: { brace: 0.5, fight: 0.05, rear: 0.45, mandible: 0.9, crouch: 5 }, walk: 0.75, carry: 'dead', shadow: true }); extra++;
      }
      fallenHeap(ctx, cx - 30, cy + 202, t, 12 + Math.round(easeOutCubic(p) * 6), 210, { seed: 22 });
    } else {
      // refuse: chamber with decomposing pile, tending workers and spores
      A.drawAsset(ctx, 'f.prop.refusePile', { x: cx, y: cy + 132, scale: 0.78, t }); extra++;
      fallenHeap(ctx, cx, cy + 196, t, 14, 240, { seed: 23 });
      for (let i = 0; i < 4; i++) {
        const dir = i % 2 ? 1 : -1; const x = cx + (dir < 0 ? -1 : 1) * (350 + (i % 2) * 80) - dir * 30 * Math.sin(lt * 0.8 + i);
        ant(ctx, x, cy + 168 + (i % 2) * 26, 1.3, -dir, { seed: 880 + i, species: 'argentine', t: t + i * 0.4, dist: lt * 16, pose: { brace: 0.25, fight: 0, rear: 0.12, mandible: 0.5, antennaReach: 0.5 }, walk: 0.25, shadow: true }); extra++;
      }
      for (let i = 0; i < 16; i++) {
        const u = ((lt * 0.25 + i * 0.063) % 1);
        ctx.fillStyle = rgba('#FFE1A4', (1 - u) * 0.55); ctx.beginPath(); ctx.arc(cx + Math.sin(i * 2.1) * 190 * (0.4 + u), cy + 80 - u * 190, 4 + (i % 3) * 1.6, 0, TAU); ctx.fill(); extra++;
      }
      // return arrow/nutrient droplets toward the colony tunnels
      dashedPath(ctx, [[cx - 300, cy + 100], [cx - 480, cy + 40], [cx - 620, cy - 20]], clamp(p * 1.5), C.cyan, 5, [12, 10], t, true); extra++;
    }
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

module.exports = { topdown, garden, chamber, boundaryLoop, contactGlow };
