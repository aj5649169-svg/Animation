'use strict';
// Backyard opening/closing and pavement battles.
const { C, rgba } = require('./theme');
const { TAU, clamp, lerp, easeInOutCubic, easeOutCubic, easeInOutSine, easeInCubic, makeRng } = require('./motion');
const core = require('./core');
const { ant, fallen, walkingAnt, withCamera, dashedPath, borderLine, arrow, fallenHeap, topplingAnt, dustMotes, barcodeStrip, sets } = core;

function drop(ctx, x, y, r, stretch = 1, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(1 / Math.sqrt(stretch), stretch);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 1, 0, 0, r);
  g.addColorStop(0, 'rgba(255,255,245,0.98)'); g.addColorStop(0.35, 'rgba(196,236,226,0.85)'); g.addColorStop(0.8, 'rgba(92,170,160,0.75)'); g.addColorStop(1, 'rgba(30,86,82,0.3)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(236,255,250,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.38, r * 0.22, r * 0.14, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

function ripple(ctx, x, y, rx, ry, amount, alpha = 0.8) {
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const k = clamp(amount - i * 0.16); if (k <= 0) continue;
    ctx.strokeStyle = rgba('#E9FBF4', alpha * (1 - k) * 0.8 + 0.12); ctx.lineWidth = 4 - i * 0.5;
    ctx.beginPath(); ctx.ellipse(x, y, rx + k * 150, ry + k * 42, -0.04, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

function backyard(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const variant = mode === 'calm' ? 'golden' : 'dawn';
  const setInfo = sets.backyard(ctx, t, { variant, rain: 0 });
  let extra = 0;
  const tip = [1024, 253];
  const puddle = [sets.BACKYARD.puddleX, sets.BACKYARD.puddleY];
  if (mode === 'dew') {
    withCamera(ctx, lerp(1.0, 1.035, easeInOutSine(p)), 0, 0, () => {
      const z = easeInOutSine(p);
      const x = lerp(700, 1005, z), y = lerp(390, 268, z);
      if (p < 0.92) {
        ctx.strokeStyle = 'rgba(225,255,246,0.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lerp(690, x, 0.72), lerp(398, y, 0.72)); ctx.lineTo(x, y); ctx.stroke();
        drop(ctx, x, y + Math.sin(t * 2.2) * 2, lerp(15, 24, z) + Math.sin(t * 3) * 1.2);
      }
      ripple(ctx, puddle[0], puddle[1], 40, 12, (t * 0.16) % 1, 0.35);
    });
  } else if (mode === 'fall') {
    const release = 0.45, hit = p - 0.86;
    withCamera(ctx, 1.04, 0, lerp(-26, 26, easeInOutSine(p)), () => {
      if (p < release) {
        const u = p / release;
        drop(ctx, tip[0] - 14 + Math.sin(t * 6) * 2 * u, tip[1] + 16, 23, 1 + u * 0.25);
      } else {
        const u = clamp((p - release) / (0.94 - release));
        const e = easeInCubic(u);
        const x = lerp(tip[0] - 12, puddle[0], e), y = lerp(tip[1] + 36, puddle[1] - 12, e * e);
        ctx.strokeStyle = 'rgba(220,250,242,0.32)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y - 30 - e * 46); ctx.lineTo(x, y); ctx.stroke(); extra++;
        drop(ctx, x, y, 23 - e * 3, 1.18 + e * 0.5);
        if (u > 0.92) ripple(ctx, puddle[0], puddle[1], 24, 8, (u - 0.92) * 10, 0.8);
      }
      dustMotes(ctx, t, 780, 600, 4, 'by-fall', 0.32);
    });
  } else if (mode === 'splash') {
    const hit = 0.5, u = clamp((lt - hit) / 0.65);
    const dive = easeInOutCubic(clamp((p - 0.28) / 0.62));
    const z = lerp(1.02, 1.62, dive);
    withCamera(ctx, z, -(z - 1) * (puddle[0] - 960), -(z - 1) * (puddle[1] - 540), () => {
      if (lt < hit) {
        const f = lt / hit;
        drop(ctx, lerp(puddle[0] - 120, puddle[0] - 20, easeInCubic(f)), lerp(300, puddle[1] - 12, easeInCubic(f)), 22, 1.4 + f * 0.5);
      } else {
        // crown splash
        const cu = clamp(u / 0.55);
        if (cu < 1) {
          ctx.save(); ctx.globalAlpha = 1 - cu * 0.75;
          for (let i = 0; i < 9; i++) {
            const a = Math.PI * (1.08 + i * 0.105), r = 26 + cu * 130;
            const cx = puddle[0] + Math.cos(a) * r, cy = puddle[1] + Math.sin(a) * r * 0.34 - cu * 96;
            ctx.strokeStyle = 'rgba(225,252,244,0.85)'; ctx.lineWidth = 6 - i * 0.3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(puddle[0] + Math.cos(a) * 26, puddle[1] + Math.sin(a) * 10); ctx.quadraticCurveTo(puddle[0] + Math.cos(a) * r * 0.6, puddle[1] - cu * 60, cx, cy); ctx.stroke(); extra++;
            drop(ctx, cx + Math.sin(t * 5 + i) * 4, cy - cu * 22, 5 + (i % 3) * 2, 1.1);
          }
          // central rebound jet
          ctx.strokeStyle = 'rgba(235,255,248,0.9)'; ctx.lineWidth = 10 * (1 - cu * 0.5);
          ctx.beginPath(); ctx.moveTo(puddle[0], puddle[1]); ctx.lineTo(puddle[0] + Math.sin(t * 8) * 3, puddle[1] - cu * 120); ctx.stroke();
          ctx.restore();
        }
        ripple(ctx, puddle[0], puddle[1], 10, 4, (u * 1.4) % 1, 0.95);
        ripple(ctx, puddle[0], puddle[1], 10, 4, (u * 1.4 + 0.45) % 1, 0.6);
        dustMotes(ctx, t, puddle[0], puddle[1] - 70, 6, 'by-spl', 0.5, '#D8F4EA');
      }
    });
  } else {
    // calm closing: gentle pull-back, dew shimmer, slow ripples, no ants
    withCamera(ctx, lerp(1.07, 1.0, easeInOutSine(p)), 0, 0, () => {
      const x = 1002, y = 270;
      drop(ctx, x, y + Math.sin(t * 1.8) * 2.2, 24 + Math.sin(t * 2.4) * 1.4);
      ctx.strokeStyle = 'rgba(255,252,225,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      const gl = 12 + 10 * Math.sin(t * 3);
      ctx.beginPath(); ctx.moveTo(x - gl, y - 14); ctx.lineTo(x + gl, y - 14); ctx.moveTo(x, y - 14 - gl); ctx.lineTo(x, y - 14 + gl); ctx.stroke(); extra++;
      ripple(ctx, puddle[0], puddle[1], 30, 9, (t * 0.14) % 1, 0.4);
      ripple(ctx, puddle[0], puddle[1], 30, 9, (t * 0.14 + 0.5) % 1, 0.28);
    });
  }
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra + 4 } };
}

// rank of workers braced/fighting; avoids dense overlap through spacing and rows
function rank(ctx, side, count, baseX, gap, groundY, scale, t, lt, o = {}) {
  let n = 0;
  for (let row = 0; row < (o.rows || 1); row++) {
    const m = Math.ceil(count / (o.rows || 1));
    for (let i = 0; i < m; i++) {
      const idx = row * m + i; if (idx >= count) break;
      const x = baseX + side * (i * gap + row * gap * 0.42);
      const gy = groundY - row * (o.rowY || 24) - (i % 2) * 4;
      const sc = scale * (1 - row * 0.1);
      const species = o.species || 'argentine';
      ant(ctx, x, gy, sc, -side, {
        seed: 20 + idx * 3 + row, species, t: t + idx * 0.4, dist: (lt * 8 + idx * 12) % 60,
        pose: { brace: o.brace === undefined ? 0.9 : o.brace, fight: o.fight === undefined ? 0.55 : o.fight, mandible: 0.7 + 0.2 * Math.sin(lt * 5 + idx), crouch: 3 },
        walk: o.walk === undefined ? 0.35 : o.walk, alpha: o.alpha === undefined ? 1 : o.alpha, shadow: true, gaitScale: 0.8,
      });
      n++;
    }
  }
  return n;
}

function heroPair(ctx, t, lt, o = {}) {
  const gap = o.gap === undefined ? 238 : o.gap, sc = o.scale || 2.0, gy = o.groundY || sets.PAVEMENT.groundY;
  const cy = o.centerX || 960;
  const push = Math.sin(lt * 5.2) * (o.shove === undefined ? 8 : o.shove);
  const rearA = o.rear === undefined ? 0.35 + 0.2 * Math.sin(lt * 4.1) : o.rear;
  const rearB = o.rearB === undefined ? 0.4 + 0.22 * Math.sin(lt * 4.5 + 1.2) : o.rearB;
  const dirOffset = o.dy || 0;
  ant(ctx, cy - gap / 2 + push, gy + dirOffset, sc, 1, {
    seed: 4, species: o.speciesL || 'argentine', t, dist: lt * 26,
    pose: { brace: o.brace === undefined ? 0.8 : o.brace, fight: o.fight === undefined ? 0.9 : o.fight, mandible: 0.85 + 0.15 * Math.sin(lt * 7), rear: rearA, crouch: o.crouch === undefined ? 3 : o.crouch },
    walk: 0.2, shadow: true, carry: o.carryL,
  });
  ant(ctx, cy + gap / 2 - push, gy + dirOffset, sc, -1, {
    seed: 9, species: o.speciesR || 'argentine', t: t + 0.35, dist: lt * 26,
    pose: { brace: o.brace === undefined ? 0.8 : o.brace, fight: o.fight === undefined ? 0.9 : o.fight, mandible: 0.85 + 0.15 * Math.sin(lt * 7 + 1.5), rear: rearB, crouch: o.crouch === undefined ? 3 : o.crouch },
    walk: 0.2, shadow: true, carry: o.carryR,
  });
  return 2;
}

function contactGlow(ctx, x, y, t, lt, color = C.cyan, scale = 1) {
  const pulse = 0.65 + 0.35 * Math.sin(lt * 7);
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 2, x, y, 80 * scale);
  g.addColorStop(0, rgba('#FFFFFF', 0.85 * pulse)); g.addColorStop(0.25, rgba(color, 0.6 * pulse)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 80 * scale, 0, TAU); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const r = (18 + i * 22) * scale + ((lt * 46 + i * 18) % 36);
    ctx.strokeStyle = rgba(color, 0.55 * (1 - (r - 16 * scale) / (110 * scale))); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  ctx.restore();
}

function supplyLine(ctx, t, lt, o = {}) {
  let n = 0;
  const gy = sets.PAVEMENT.groundY;
  for (let i = 0; i < 6; i++) {
    const span = 1700;
    const x = ((lt * (o.speed || 70) + i * 280 + (o.offset || 0)) % span) + 110;
    const dir = o.dir || 1;
    const sc = 1.35 * (1 - (i % 2) * 0.08);
    ant(ctx, x, gy - 24 + (i % 2) * 34, sc, dir, {
      seed: 30 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 90 + i * 40,
      pose: { brace: 0.15, fight: 0, rear: 0.06, mandible: 0.45 }, walk: 0.9,
      carry: o.carry === undefined ? 'husk' : o.carry, shadow: true,
    }); n++;
  }
  return n;
}

function pavement(ctx, t, lt, p, cfg) {
  const mode = cfg.mode, feature = cfg.feature || '';
  const mood = mode === 'clash' && feature === 'grinder' ? 'dusk' : 'day';
  const backlit = (feature === 'wide' || feature === 'grinderWide' || feature === 'grinder' || feature === 'spray') ? 1 : 0;
  const setInfo = sets.pavement(ctx, t, { mood, backlit });
  const gy = sets.PAVEMENT.groundY;
  let extra = 0;
  const seed = cfg.id.replace(/\W/g, '');
  withCamera(ctx, lerp(1.0, 1.03, easeInOutSine(p)), 0, 0, () => {
    if (mode === 'files') {
      const e = easeInOutSine(clamp(p * 1.08));
      for (let side of [-1, 1]) {
        const leadX = side < 0 ? lerp(500, 760, e) : lerp(1420, 1160, e);
        for (let i = 4; i >= 0; i--) {
          const x = leadX + side * i * 196; const sc = (i === 0 ? 1.5 : 1.18) + (i % 2) * 0.06;
          const gyRow = gy + (i % 2 ? 18 : -14) - i * 3;
          ant(ctx, x, gyRow, sc, side < 0 ? 1 : -1, {
            seed: 10 + i + (side + 2) * 7, species: 'argentine', t: t + i * 0.33, dist: e * 300 + i * 60,
            pose: { brace: 0.2, rear: 0.08, mandible: 0.5 + 0.1 * Math.sin(lt * 3 + i) }, walk: 0.95, shadow: true,
          }); extra++;
        }
      }
      dustMotes(ctx, t, 960, 800, 4, 'files-dust', 0.4);
      return;
    }
    if (mode === 'wide') {
      const wideCols = [[250, 1.05, 748], [560, 1.05, 748], [880, 1.05, 748], [1200, 1.05, 748], [1520, 1.05, 748], [1780, 1.05, 748], [400, 1.28, 824], [720, 1.28, 824], [1040, 1.28, 824], [1360, 1.28, 824], [1680, 1.28, 824]];
      for (let row = 0; row < 2; row++) {
        const list = row === 0 ? wideCols.slice(0, 6) : wideCols.slice(6);
        for (let i = 0; i < list.length; i++) {
          const [cx, sc, y] = list[i];
          const gap = 170 * sc, shove = Math.sin(lt * 4.8 + i * 1.7) * 10;
          ant(ctx, cx - gap / 2 + shove, y, sc, 1, { seed: 40 + i + row * 9, species: 'argentine', t: t + i, dist: lt * 20, pose: { brace: 0.85, fight: 0.9, mandible: 0.9, rear: 0.3 + 0.15 * Math.sin(lt * 4 + i) }, walk: 0.25, shadow: true });
          ant(ctx, cx + gap / 2 - shove, y, sc, -1, { seed: 50 + i + row * 9, species: 'argentine', t: t + i + 0.4, dist: lt * 20, pose: { brace: 0.85, fight: 0.9, mandible: 0.9, rear: 0.35 + 0.15 * Math.sin(lt * 4.3 + i) }, walk: 0.25, shadow: true });
          extra += 2;
        }
      }
      // rear columns entering from edges
      for (let i = 0; i < 4; i++) {
        const lx = ((lt * 26 + i * 140) % 560) + 30, rx = 1890 - ((lt * 26 + i * 140) % 560);
        ant(ctx, lx, gy + 36 + (i % 2) * 22, 0.9, 1, { seed: 60 + i, species: 'argentine', t: t + i * 0.5, dist: lt * 60, pose: { brace: 0.3, fight: 0.3, rear: 0.1 }, walk: 0.8, shadow: true });
        ant(ctx, rx, gy + 36 + (i % 2) * 22, 0.9, -1, { seed: 70 + i, species: 'argentine', t: t + i * 0.4, dist: lt * 60, pose: { brace: 0.3, fight: 0.3, rear: 0.1 }, walk: 0.8, shadow: true });
        extra += 2;
      }
      if (feature === 'grinderWide') {
        fallenHeap(ctx, 960, gy + 46, t, 24, 400, { seed: 7 });
        dustMotes(ctx, t, 960, gy - 20, 8, 'gw-dust', 0.5);
      }
      return;
    }
    if (mode === 'line') {
      if (feature === 'columns') {
        const e = easeInOutSine(clamp(p * 1.1));
        for (let side of [-1, 1]) {
          for (let row = 0; row < 2; row++) {
            for (let i = 0; i < 5; i++) {
              const sx = side < 0 ? -120 - i * 190 : 2040 + i * 190;
              const tx = 960 + side * (86 + i * 178 + row * 46);
              const x = lerp(sx, tx, easeOutCubic(clamp(e * 1.15 - i * 0.05)));
              ant(ctx, x, gy - row * 26 + (i % 2) * 8, 1.18 - row * 0.12, -side, {
                seed: 80 + i + row * 7 + (side + 2) * 5, species: 'argentine', t: t + i * 0.3 + row, dist: e * 720 + i * 30,
                pose: { brace: e > 0.86 ? 0.9 : 0.2, fight: e > 0.86 ? 0.5 : 0.15, rear: e > 0.86 ? 0.25 : 0.08, mandible: 0.7 }, walk: 0.9, shadow: true,
              }); extra++;
            }
          }
        }
        dashedPath(ctx, [[0, gy - 34], [960, gy - 34], [1920, gy - 34]], 1, 'rgba(160,150,130,1)', 3, [12, 16], 0, false);
        return;
      }
      if (feature === 'nomansland') {
        dashedPath(ctx, [[590, gy - 120], [590, gy + 150]], 1, C.cyan, 4, [10, 10], t, false);
        dashedPath(ctx, [[1330, gy - 120], [1330, gy + 150]], 1, C.amber, 4, [10, 10], t, false);
        const band = ctx.createLinearGradient(650, 0, 1310, 0);
        band.addColorStop(0, 'rgba(119,224,216,0.06)'); band.addColorStop(0.5, 'rgba(255,176,59,0.08)'); band.addColorStop(1, 'rgba(255,176,59,0.04)');
        ctx.fillStyle = band; ctx.fillRect(650, gy - 70, 640, 210);
        for (let i = 0; i < 4; i++) {
          const sx = 480 - i * 120, ex = 760 + i * 34; const tp = 0.22 + i * 0.17;
          topplingAnt(ctx, lerp(sx, ex, easeOutCubic(clamp(p * 1.4))), gy + (i % 2 ? 14 : 0), 1.25, 1, clamp((p - tp) / 0.18), { seed: 110 + i, species: 'argentine' });
          extra++;
        }
        for (let i = 0; i < 4; i++) {
          const sx = 1440 + i * 120, ex = 1160 - i * 34; const tp = 0.28 + i * 0.16;
          topplingAnt(ctx, lerp(sx, ex, easeOutCubic(clamp(p * 1.4))), gy + (i % 2 ? 14 : 0), 1.25, -1, clamp((p - tp) / 0.18), { seed: 120 + i, species: 'argentine' });
          extra++;
        }
        extra += rank(ctx, -1, 5, 430, 180, gy, 1.15, t, lt, { fight: 0.4, brace: 0.8 });
        extra += rank(ctx, 1, 5, 1490, 180, gy, 1.15, t, lt, { fight: 0.4, brace: 0.8 });
        return;
      }
      if (feature === 'tapDay') {
        const hours = easeInOutSine(p);
        // 4 foragers: two per side, enter and tap antennae at border marker then withdraw slowly
        const contactX = 960;
        for (let i = 0; i < 2; i++) {
          const far = i === 1;
          const y = far ? gy - 38 : gy + (i ? 18 : 0), sc = far ? 1.15 : 1.45;
          const enter = easeOutCubic(clamp(p / 0.38)), leave = easeInOutSine(clamp((p - 0.64) / 0.36));
          const lx = lerp(320 - i * 90, contactX - 138 * sc / 1.3 - 40, enter) - leave * 260;
          const rx = lerp(1600 + i * 90, contactX + 138 * sc / 1.3 + 40, enter) + leave * 260;
          const nearby = 1 - leave * 0.8;
          ant(ctx, lx, y, sc, 1, { seed: 140 + i, species: 'argentine', t: t + i * 0.4, dist: enter * 420 + leave * 200, pose: { brace: 0.15, rear: 0.1 * nearby, mandible: 0.35, antennaReach: 0.6 * nearby }, walk: 0.8, shadow: true });
          ant(ctx, rx, y, sc, -1, { seed: 150 + i, species: 'argentine', t: t + i * 0.4 + 0.3, dist: enter * 420 + leave * 200, pose: { brace: 0.15, rear: 0.1 * nearby, mandible: 0.35, antennaReach: 0.6 * nearby }, walk: 0.8, shadow: true });
          extra += 2;
        }
        if (p > 0.32 && p < 0.76) { contactGlow(ctx, contactX, gy - 76, t, lt, C.cyan, 0.8 * Math.sin(clamp((p - 0.32) / 0.44) * Math.PI)); extra++; }
        // small boundary pebble marker
        ctx.fillStyle = 'rgba(20,26,22,0.35)'; ctx.beginPath(); ctx.ellipse(contactX, gy + 34, 34, 10, 0, 0, TAU); ctx.fill();
        const pg = ctx.createLinearGradient(contactX - 26, gy - 10, contactX + 26, gy + 24); pg.addColorStop(0, '#C4B79E'); pg.addColorStop(1, '#6F6656');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(contactX, gy + 14, 28, 16, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(30,28,22,0.5)'; ctx.lineWidth = 2; ctx.stroke(); extra++;
        // sky time overlay: warm dawn to dusk
        const dusk = Math.max(0, (hours - 0.35) / 0.65);
        if (dusk > 0) { ctx.fillStyle = rgba('#6A4B68', 0.28 * dusk); ctx.fillRect(-40, -40, 2000, 1160); }
        const sunX = lerp(330, 1590, hours), sunY = 400 - Math.sin(hours * Math.PI) * 280;
        const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
        sg.addColorStop(0, 'rgba(255,244,200,0.95)'); sg.addColorStop(0.3, 'rgba(255,214,140,0.55)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, TAU); ctx.fill(); extra++;
        return;
      }
      if (feature === 'arrows') {
        extra += rank(ctx, -1, 6, 790, 165, gy, 1.15, t, lt, { fight: 0.5, brace: 0.95, rows: 2, rowY: 28 });
        extra += rank(ctx, 1, 6, 1130, 165, gy, 1.15, t, lt, { fight: 0.5, brace: 0.95, rows: 2, rowY: 28 });
        const e = easeOutCubic(clamp(p / 0.35));
        arrow(ctx, 250, gy - 150, 770, gy - 110, C.cyan, e, 46);
        arrow(ctx, 1670, gy - 150, 1150, gy - 110, C.amber, e, 46);
        ctx.fillStyle = rgba(C.amber, 0.3 * (0.6 + 0.4 * Math.sin(lt * 8))); ctx.beginPath(); ctx.arc(960, gy - 100, 40 + 12 * Math.sin(lt * 6), 0, TAU); ctx.fill();
        extra++;
        return;
      }
      if (feature === 'stalemate') {
        borderLine(ctx, 960, gy - 170, gy + 55, 1, { color: C.cyan, t });
        // waves of reinforcements arrive in steady stream; 3 waves of 16 = 48 arrivals
        const wave = p * 3;
        for (let w = 0; w < 3; w++) {
          const wu = clamp(wave - w);
          if (wu <= 0) continue;
          for (let side of [-1, 1]) {
            for (let i = 0; i < 8; i++) {
              const appear = easeOutCubic(clamp(wu * 3.2 - i * 0.12));
              if (appear <= 0) continue;
              const row = i % 2, slotX = 960 + side * (120 + Math.floor(i / 2) * 150 + row * 54);
              const sx = side < 0 ? -140 : 2060;
              const x = lerp(sx, slotX, appear);
              ant(ctx, x, gy - row * 30 + (i % 3) * 6, 0.92, -side, {
                seed: 160 + w * 17 + i + (side + 2) * 9, species: 'argentine', t: t + i * 0.25 + w, dist: Math.abs(x - sx) / 0.92 + i * 50,
                pose: { brace: appear > 0.9 ? 0.95 : 0.15, fight: appear > 0.9 ? 0.45 : 0.1, rear: 0.15, mandible: 0.7 }, walk: 0.9, alpha: w === 0 ? 0.92 : 1, shadow: true,
              }); extra++;
            }
          }
        }
        // year timeline
        ctx.save();
        ctx.strokeStyle = rgba(C.parchment, 0.6); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(720, gy + 90); ctx.lineTo(1200, gy + 90); ctx.stroke();
        for (let i = 0; i < 5; i++) { const xx = 720 + i * 120; ctx.fillStyle = i / 4 <= p ? C.amber : 'rgba(246,232,200,0.3)'; ctx.beginPath(); ctx.arc(xx, gy + 90, 11, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(C.ink, 0.5); ctx.lineWidth = 2; ctx.stroke(); extra++; }
        ctx.restore();
        return;
      }
      if (feature === 'grinder') {
        const dusk = Math.max(0, (p - 0.25) / 0.5); const dawn = Math.max(0, (p - 0.72) / 0.28);
        ctx.fillStyle = rgba('#4A3C52', 0.4 * dusk); ctx.fillRect(-40, -40, 2000, 1160);
        if (dawn > 0) { ctx.fillStyle = rgba('#BFD7D8', 0.35 * dawn); ctx.fillRect(-40, -40, 2000, 1160); }
        borderLine(ctx, 960, gy - 180, gy + 55, 1, { color: C.cyan, t });
        for (let side of [-1, 1]) {
          for (let i = 0; i < 2; i++) ant(ctx, 960 + side * (150 + i * 160), gy - i * 26, 1.25, -side, { seed: 180 + i + (side + 2) * 6, species: 'argentine', t: t + i, dist: lt * 20, pose: { brace: 0.95, fight: 0.7, mandible: 0.9, rear: 0.3 }, walk: 0.25, shadow: true }), extra++;
        }
        for (let i = 0; i < 5; i++) {
          for (let side of [-1, 1]) {
            const tp = 0.08 + i * 0.13 + (side > 0 ? 0.06 : 0);
            const x = 960 + side * (250 + i * 120) * (1 - 0.22 * clamp((p - tp) / 0.3));
            topplingAnt(ctx, x, gy + (i % 2) * 12, 1.2, -side, clamp((p - tp) / 0.2), { seed: 190 + i * 2 + (side + 2), species: 'argentine' }); extra++;
          }
        }
        fallenHeap(ctx, 960, gy + 20, t, Math.round(8 + 18 * easeOutCubic(p)), 320, { seed: 5 });
        dustMotes(ctx, t, 960, gy - 40, 10, 'gr-dust', 0.55, '#FFD9B0');
        return;
      }
      if (feature === 'structure') {
        borderLine(ctx, 960, gy - 170, gy + 55, 1, { color: C.cyan, t });
        extra += heroPair(ctx, t, lt, { gap: 230, scale: 1.95 });
        extra += rank(ctx, -1, 6, 610, 192, gy + 14, 1.02, t, lt, { rows: 2, rowY: 52, fight: 0.3, brace: 1, walk: 0.15 });
        extra += rank(ctx, 1, 6, 1310, 192, gy + 14, 1.02, t, lt, { rows: 2, rowY: 52, fight: 0.3, brace: 1, walk: 0.15 });
        dustMotes(ctx, t, 960, gy - 30, 5, 'struct-dust', 0.4);
        return;
      }
    }
    if (mode === 'alarm') {
      const relay = feature === 'relay';
      const cx = 960;
      extra += heroPair(ctx, t, lt, { gap: 236, scale: 1.9, shove: 10 });
      // scouts
      ant(ctx, relay ? 640 : 560, gy + 30, 1.35, 1, { seed: 210, species: 'argentine', t, dist: lt * 30, pose: { brace: 0.3, rear: 0.35, mandible: 0.5 }, walk: 0.4, shadow: true }); extra++;
      ant(ctx, relay ? 1280 : 1360, gy + 24, 1.3, -1, { seed: 211, species: 'argentine', t: t + 0.5, dist: lt * 30, pose: { brace: 0.3, rear: 0.4, mandible: 0.6 }, walk: 0.4, shadow: true }); extra++;
      // pheromone plume from contact point
      ctx.save();
      for (let i = 0; i < 22; i++) {
        const u = (i / 22 + lt * 0.24) % 1;
        const ang = -Math.PI * (0.24 + 0.52 * ((i * 37) % 11) / 10) + Math.sin(lt * 1.4 + i) * 0.16;
        const r = 30 + u * 210;
        const px = cx + Math.cos(ang) * r, py = gy - 70 + Math.sin(ang) * r;
        ctx.fillStyle = rgba(C.amber, (1 - u) * 0.75); ctx.beginPath(); ctx.arc(px, py, 10 * (1 - u * 0.55), 0, TAU); ctx.fill();
        if (i % 2 === 0) { ctx.strokeStyle = rgba(C.amber, (1 - u) * 0.35); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, gy - 70, r, ang - 0.3, ang + 0.3); ctx.stroke(); }
        extra++;
      }
      const g = ctx.createRadialGradient(cx, gy - 70, 4, cx, gy - 70, 130);
      g.addColorStop(0, rgba(C.amber, 0.6)); g.addColorStop(1, rgba(C.amber, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, gy - 70, 130, 0, TAU); ctx.fill(); extra++;
      ctx.restore();
      if (relay) {
        // dashed scent trail to rear and reinforcements running along it
        const trail = [[cx - 20, gy - 50], [740, gy - 40], [560, gy - 10], [360, gy + 20], [120, gy + 36], [-60, gy + 40]];
        dashedPath(ctx, trail, clamp(p / 0.28), C.amber, 7, [14, 10], t, true);
        for (let i = 0; i < 6; i++) {
          const u = clamp((p * 1.25 - i * 0.09) / 0.8);
          if (u <= 0) continue;
          const seg = Math.min(3.999, u * 4); const k = Math.floor(seg), f = seg - k;
          const x = lerp(trail[k][0], trail[k + 1][0], f), y = lerp(trail[k][1], trail[k + 1][1], f);
          ant(ctx, x, y + 52, 1.25, 1, { seed: 220 + i, species: 'argentine', t: t + i * 0.3, dist: u * 900, pose: { brace: 0.2, rear: 0.12, mandible: 0.6 }, walk: 1, shadow: true }); extra++;
        }
        // expanding relay rings
        for (let i = 0; i < 4; i++) {
          const tt = (lt * 0.55 + i * 0.25) % 1;
          ctx.strokeStyle = rgba(C.amber, (1 - tt) * 0.55); ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(cx, gy - 70, 40 + tt * 360, 0, TAU); ctx.stroke(); extra++;
        }
      }
      return;
    }
    if (mode === 'carry' || mode === 'supply') {
      if (mode === 'supply') {
        extra += supplyLine(ctx, t, lt, { carry: feature === 'sugar' ? 'sugar' : 'husk', dir: 1, speed: 82, offset: 0 });
        // front guard on the right edge
        extra += heroPair(ctx, t, lt, { centerX: 1460, gap: 230, scale: 1.55, shove: 7 });
        // glowing supply direction line on the pavement
        const pts = [[80, gy + 96], [480, gy + 104], [920, gy + 92], [1320, gy + 100]];
        dashedPath(ctx, pts, 1, C.amber, 4, [12, 14], t, true);
        if (feature === 'sugar') {
          for (let i = 0; i < 8; i++) { const x = 240 + i * 170, y = gy + 128 + (i % 3) * 8; ctx.fillStyle = 'rgba(255,250,235,0.9)'; ctx.fillRect(x, y, 10, 10); ctx.strokeStyle = rgba(C.ink, 0.4); ctx.lineWidth = 1.5; ctx.strokeRect(x, y, 10, 10); extra++; }
        }
        return;
      }
      if (feature === 'dismember') {
        // native major holds centre; three Argentine workers grip head, gaster and leg from clear sides
        ant(ctx, 1015, gy + 12, 1.9, -1, { seed: 240, species: 'native', caste: 'major', t, dist: lt * 8, pose: { brace: 0.45, fight: 0.75, rear: 0.55 + 0.08 * Math.sin(lt * 5), mandible: 0.9, crouch: 2 }, walk: 0.2, shadow: true }); extra++;
        const targets = [[815, gy - 4, 1.68, 1, 0.9], [1282, gy + 24, 1.62, -1, 0.2], [1176, gy - 46, 1.52, -1, 0.15]];
        for (let i = 0; i < 3; i++) {
          const [bx, by, sc, dir, rear] = targets[i];
          const tug = Math.sin(lt * 6 + i * 2) * 5;
          ant(ctx, bx + dir * tug, by, sc, dir, { seed: 241 + i, species: 'argentine', t: t + i * 0.4, dist: lt * 30, pose: { brace: 0.72, fight: 0.95, mandible: 1, rear, crouch: 5 }, walk: 0.3, shadow: true }); extra++;
        }
        dustMotes(ctx, t, 1000, gy - 10, 7, 'dism-dust', 0.55);
        return;
      }
      if (feature === 'lift') {
        const liftP = easeInOutSine(clamp((p - 0.34) / 0.36));
        const carryP = clamp((p - 0.6) / 0.4);
        if (p < 0.68) {
          ant(ctx, 900 - carryP * 160, gy + 6, 1.85, -1, { seed: 250, species: 'argentine', t, dist: lt * 14, pose: { brace: 0.55, fight: 0.2, rear: 0.28 + liftP * 0.25, mandible: 0.85, crouch: 6 * (1 - liftP) }, walk: 0.2, shadow: true }); extra++;
          fallen(ctx, 1020, gy + 22 - liftP * 28, 1.7, { rot: 0.25 - liftP * 0.1, species: 'argentine' });
          if (liftP > 0.3) { ctx.strokeStyle = rgba(C.cyan, 0.45 * liftP); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(965, gy - 20, 56, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); extra++; }
        } else {
          const x = lerp(900, 560, easeInOutSine(carryP));
          ant(ctx, x, gy + 6, 1.85, -1, { seed: 250, species: 'argentine', t, dist: lt * 44, pose: { brace: 0.5, fight: 0.1, rear: 0.48, mandible: 0.9, crouch: 5 }, walk: 0.8, carry: 'dead', shadow: true }); extra++;
        }
        dustMotes(ctx, t, 940, gy, 5, 'lift-dust', 0.4);
        return;
      }
      if (feature === 'carryDead') {
        // one carrier walks left with a fallen nestmate; second follows in the background
        const x = lerp(1500, 620, easeInOutSine(clamp(p * 0.9 + 0.05))), x2 = lerp(1720, 860, easeInOutSine(clamp(p * 0.9)));
        ant(ctx, x2, gy - 36, 1.3, -1, { seed: 262, species: 'argentine', t: t + 0.4, dist: (1720 - x2) / 1.3, pose: { brace: 0.4, fight: 0.1, rear: 0.42, mandible: 0.8, crouch: 4 }, walk: 0.8, carry: 'dead', shadow: true, alpha: 0.85 }); extra++;
        ant(ctx, x, gy + 16, 1.95, -1, { seed: 260, species: 'argentine', t, dist: (1500 - x) / 1.95, pose: { brace: 0.45, fight: 0.1, rear: 0.5 + 0.04 * Math.sin(lt * 5), mandible: 0.9, crouch: 5 }, walk: 0.85, carry: 'dead', shadow: true }); extra++;
        dustMotes(ctx, t, x + 60, gy, 4, 'cd-dust', 0.35);
        return;
      }
    }
    if (mode === 'fight' || mode === 'meet' || mode === 'seam') {
      if (mode === 'seam') {
        // chemical seam: two barcodes facing each other, no sugar/territory
        ant(ctx, 840, gy, 1.95, 1, { seed: 272, species: 'argentine', t, dist: lt * 20, pose: { brace: 0.85, fight: 0.85, mandible: 0.9, rear: 0.32 }, walk: 0.2, shadow: true }); extra++;
        ant(ctx, 1080, gy, 1.95, -1, { seed: 273, species: 'argentine', t: t + 0.3, dist: lt * 20, pose: { brace: 0.85, fight: 0.85, mandible: 0.9, rear: 0.32 }, walk: 0.2, shadow: true }); extra++;
        // vertical glowing seam
        const gg = ctx.createLinearGradient(960, gy - 230, 960, gy + 40);
        gg.addColorStop(0, rgba(C.cyan, 0)); gg.addColorStop(0.3, rgba(C.cyan, 0.7)); gg.addColorStop(0.7, rgba(C.amber, 0.7)); gg.addColorStop(1, rgba(C.amber, 0));
        ctx.strokeStyle = gg; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(960, gy - 240); ctx.lineTo(960, gy + 50); ctx.stroke(); extra++;
        barcodeStrip(ctx, 420, 300, 400, 120, { seed: 3, accent: C.cyan });
        barcodeStrip(ctx, 1100, 300, 400, 120, { seed: 3, accent: C.amber, shifted: 1 });
        ctx.fillStyle = rgba(C.amber, 0.6); ctx.fillRect(936, 360, 48, 12); extra++;
        dustMotes(ctx, t, 960, gy, 6, 'seam-dust', 0.4);
        return;
      }
      if (mode === 'meet') {
        if (feature === 'hold') {
          borderLine(ctx, 960, gy - 175, gy + 58, 1, { color: C.cyan, t });
          extra += heroPair(ctx, t, lt, { gap: 238, scale: 2.0 });
          extra += rank(ctx, -1, 4, 760, 178, gy + 10, 1.12, t, lt, { fight: 0.5, brace: 0.9 });
          extra += rank(ctx, 1, 4, 1160, 178, gy + 10, 1.12, t, lt, { fight: 0.5, brace: 0.9 });
          dustMotes(ctx, t, 960, gy - 10, 5, 'hold-dust', 0.45);
          return;
        }
        // approach along the pavement; contact at gap 300*scale? use explicit contact centers
        const sc = 2.0;
        const xL0 = 520, xR0 = 1400;
        if (feature === 'scent') {
          const e = easeInOutSine(clamp(p / 0.44)); const stay = clamp((p - 0.44) / 0.2);
          const gapTarget = 150 * sc; // antenna tips touch
          const mid = 960, xL = lerp(xL0, mid - gapTarget / 2, e), xR = lerp(xR0, mid + gapTarget / 2, e);
          ant(ctx, xL, gy, sc, 1, { seed: 280, species: 'argentine', t, dist: Math.abs(xL - xL0) / sc, pose: { brace: 0.15, fight: 0, rear: 0.06, mandible: 0.3, antennaReach: 0.8 * stay }, walk: e < 1 ? 0.85 : 0.1, shadow: true }); extra++;
          ant(ctx, xR, gy, sc, -1, { seed: 281, species: 'argentine', t: t + 0.2, dist: Math.abs(xR - xR0) / sc, pose: { brace: 0.15, fight: 0, rear: 0.06, mandible: 0.3, antennaReach: 0.8 * stay }, walk: e < 1 ? 0.85 : 0.1, shadow: true }); extra++;
          if (e > 0.95) {
            contactGlow(ctx, mid, gy - 40 * sc, t, lt, C.cyan, 0.9);
            // scent zigzag waves rising between antennae
            for (let i = 0; i < 5; i++) {
              const yy = gy - 120 - i * 34 - ((lt * 26) % 26);
              ctx.strokeStyle = rgba(C.cyan, 0.55 - i * 0.07); ctx.lineWidth = 5;
              ctx.beginPath(); ctx.moveTo(mid - 34, yy); ctx.quadraticCurveTo(mid - 12 + Math.sin(lt * 4 + i) * 16, yy - 14, mid - 2, yy); ctx.quadraticCurveTo(mid + 16, yy + 14, mid + 36, yy); ctx.stroke(); extra++;
            }
          }
          return;
        }
        if (feature === 'match') {
          const e = easeInOutSine(clamp(p / 0.44)); const pass = easeInOutSine(clamp((p - 0.58) / 0.4));
          const gapTarget = 150 * sc, mid = 960;
          const xL = lerp(lerp(xL0, mid - gapTarget / 2, e), 1220, pass), xR = lerp(lerp(xR0, mid + gapTarget / 2, e), 700, pass);
          const farFirst = pass > 0.02;
          // far ant first while crossing (depth separation via ground offset)
          if (farFirst) ant(ctx, xR, gy - 22, sc * 0.98, -1, { seed: 291, species: 'argentine', t: t + 0.2, dist: Math.abs(xR - xR0) / sc + pass * 300, pose: { brace: 0.15, fight: 0, rear: 0.06, mandible: 0.3, antennaReach: 0.7 * (1 - pass) }, walk: 0.85, shadow: true, alpha: 0.94 });
          ant(ctx, xL, gy + (farFirst ? 16 : 0), sc, 1, { seed: 290, species: 'argentine', t, dist: Math.abs(xL - xL0) / sc + pass * 300, pose: { brace: 0.15, fight: 0, rear: 0.06, mandible: 0.3, antennaReach: 0.7 * (1 - pass) }, walk: 0.85, shadow: true });
          if (!farFirst) ant(ctx, xR, gy, sc, -1, { seed: 291, species: 'argentine', t: t + 0.2, dist: 0, pose: { brace: 0.15, mandible: 0.3, antennaReach: 0.7 }, walk: 0.85, shadow: true });
          extra += 2;
          if (e > 0.94 && pass < 0.15) contactGlow(ctx, mid, gy - 40 * sc, t, lt, C.cyan, 0.85);
          // small matching barcode ribbon top-right
          barcodeStrip(ctx, 1320, 330, 380, 96, { seed: 6, accent: C.cyan });
          ctx.strokeStyle = C.cyan; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(1470, 392); ctx.lineTo(1500, 424); ctx.lineTo(1560, 350); ctx.stroke(); extra++;
          return;
        }
        // S12 border formation
        const e = easeInOutSine(clamp(lt / 2.0)); const lunge = easeInOutCubic(clamp((lt - 2.32) / 0.5));
        const gapTarget = 150 * sc, mid = 960;
        const xL = lerp(lerp(xL0, mid - gapTarget / 2, e), mid - 119, lunge);
        const xR = lerp(lerp(xR0, mid + gapTarget / 2, e), mid + 119, lunge);
        ant(ctx, xL, gy, sc, 1, { seed: 300, species: 'argentine', t, dist: Math.abs(xL - xL0) / sc, pose: { brace: 0.2 + lunge * 0.65, fight: lunge * 0.85, rear: 0.06 + lunge * 0.26, mandible: 0.35 + lunge * 0.6, antennaReach: 0.8 * (1 - lunge) }, walk: e < 1 && lunge < 0.1 ? 0.85 : 0.2, shadow: true }); extra++;
        ant(ctx, xR, gy, sc, -1, { seed: 301, species: 'argentine', t: t + 0.25, dist: Math.abs(xR - xR0) / sc, pose: { brace: 0.2 + lunge * 0.65, fight: lunge * 0.85, rear: 0.06 + lunge * 0.26, mandible: 0.35 + lunge * 0.6, antennaReach: 0.8 * (1 - lunge) }, walk: e < 1 && lunge < 0.1 ? 0.85 : 0.2, shadow: true }); extra++;
        if (e > 0.94 && lunge < 0.25) contactGlow(ctx, mid, gy - 40 * sc, t, lt, C.cyan, 0.85);
        if (lt > 2.2) {
          const bp = clamp((lt - 2.2) / 0.55);
          borderLine(ctx, 960, gy - 175, gy + 58, bp, { color: C.cyan, t });
          // supports arrive quickly from both sides and brace at the line
          for (let side of [-1, 1]) {
            for (let i = 0; i < 3; i++) {
              const ap = easeOutCubic(clamp((lt - 2.25 - i * 0.08) / 0.55));
              if (ap <= 0) continue;
              const sx = side < 0 ? 380 - i * 120 : 1540 + i * 120, tx = 960 + side * (210 + i * 178);
              const x = lerp(sx, tx, ap);
              ant(ctx, x, gy + 6 - (i % 2) * 12, 1.13, -side, { seed: 310 + i + (side + 2) * 6, species: 'argentine', t: t + i * 0.3, dist: Math.abs(x - sx) / 1.13, pose: { brace: 0.35 + ap * 0.6, fight: ap * 0.55, rear: 0.18 * ap, mandible: 0.7 }, walk: 0.7, shadow: true }); extra++;
            }
          }
        }
        dustMotes(ctx, t, 960, gy, 6, 'border-dust', 0.45);
        return;
      }
      // S65 mismatch fight with barcode strips
      ant(ctx, 842, gy, 1.98, 1, { seed: 320, species: 'argentine', t, dist: lt * 16, pose: { brace: 0.85, fight: 0.95, mandible: 0.95, rear: 0.36 + 0.1 * Math.sin(lt * 5) }, walk: 0.2, shadow: true }); extra++;
      ant(ctx, 1078, gy, 1.98, -1, { seed: 321, species: 'argentine', t: t + 0.3, dist: lt * 16, pose: { brace: 0.85, fight: 0.95, mandible: 0.95, rear: 0.36 + 0.1 * Math.sin(lt * 5 + 1) }, walk: 0.2, shadow: true }); extra++;
      barcodeStrip(ctx, 420, 280, 400, 110, { seed: 4, accent: C.cyan });
      barcodeStrip(ctx, 1100, 280, 400, 110, { seed: 4, accent: C.amber, shifted: 1 });
      // red mismatch spark
      ctx.fillStyle = rgba(C.red, 0.55 + 0.3 * Math.sin(lt * 8)); ctx.beginPath(); ctx.arc(960, 335, 36 + 5 * Math.sin(lt * 6), 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(C.parchment, 0.95); ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(946, 321); ctx.lineTo(974, 349); ctx.moveTo(974, 321); ctx.lineTo(946, 349); ctx.stroke(); extra += 3;
      if (feature === 'spray') {
        // one worker curls abdomen and sprays a fine amber mist at close range
        for (let i = 0; i < 26; i++) {
          const u = (i / 26 + lt * 0.55) % 1, ang = -0.95 + ((i % 7) - 3) * 0.07;
          const dist = 30 + u * 200, px = 1040 + Math.cos(ang) * dist, py = gy - 100 + Math.sin(ang) * dist + u * u * 46;
          ctx.fillStyle = rgba('#FFD48A', (1 - u) * 0.75); ctx.beginPath(); ctx.arc(px, py, 3 + (1 - u) * 5, 0, TAU); ctx.fill(); extra++;
        }
        const mg = ctx.createRadialGradient(1070, gy - 116, 6, 1070, gy - 116, 190);
        mg.addColorStop(0, rgba('#FFD48A', 0.42)); mg.addColorStop(1, rgba('#FFD48A', 0)); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(1070, gy - 116, 190, 0, TAU); ctx.fill(); extra++;
      }
      dustMotes(ctx, t, 960, gy, 6, 'fight-dust', 0.5);
      return;
    }
    if (mode === 'injury') {
      if (cfg.id === 'S99') {
        const e = easeInOutSine(p);
        const x = lerp(420, 1080, e);
        ant(ctx, x, gy + 8, 2.1, 1, { seed: 330, species: 'argentine', t, dist: (x - 420) / 2.1, pose: { pitch: 0.12, crouch: 6, brace: 0.25, fight: 0.3, rear: 0.06, mandible: 0.65 }, walk: 0.65, missingLegs: ['near0', 'near1', 'far2'], shadow: true }); extra++;
        ant(ctx, 1420, gy, 1.9, -1, { seed: 331, species: 'argentine', t: t + 0.2, dist: lt * 12, pose: { brace: 0.7, fight: 0.6, mandible: 0.85, rear: 0.22 }, walk: 0.2, shadow: true }); extra++;
        // drag marks behind
        ctx.strokeStyle = rgba(C.ink, 0.28); ctx.lineWidth = 7; ctx.setLineDash([18, 16]);
        ctx.beginPath(); ctx.moveTo(420, gy + 32); ctx.lineTo(x - 90, gy + 32); ctx.stroke(); ctx.setLineDash([]); extra++;
        dustMotes(ctx, t, x - 70, gy + 8, 7, 'inj-dust', 0.5);
      } else {
        // S100 close-up last bite
        ant(ctx, 800, gy + 6, 2.45, 1, { seed: 334, species: 'argentine', t, dist: 70, pose: { brace: 0.85, fight: 1, mandible: 1, rear: 0.36 + 0.1 * Math.sin(lt * 9), pitch: 0.05 }, walk: 0.25, missingLegs: ['near0', 'near1', 'far2'], shadow: true }); extra++;
        ant(ctx, 1120, gy, 2.2, -1, { seed: 335, species: 'argentine', t: t + 0.25, dist: 60, pose: { brace: 0.8, fight: 0.95, mandible: 0.95, rear: 0.3 + 0.08 * Math.sin(lt * 8 + 1) }, walk: 0.25, shadow: true }); extra++;
        if ((lt * 2.6) % 1 < 0.3) { contactGlow(ctx, 960, gy - 118, t, lt, C.amber, 0.55); }
        for (let i = 0; i < 6; i++) { const a = -2.5 + i * 0.4; ctx.strokeStyle = rgba(C.amber, 0.6); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(960 + Math.cos(a) * 44, gy - 118 + Math.sin(a) * 44); ctx.lineTo(960 + Math.cos(a) * 78, gy - 118 + Math.sin(a) * 78); ctx.stroke(); extra++; }
        dustMotes(ctx, t, 950, gy, 8, 'bite-dust', 0.55);
      }
      return;
    }
    if (mode === 'scavengers') {
      fallenHeap(ctx, 760, gy + 30, t, 14, 240, { seed: 9 });
      // spider approaches from right, stops short
      const sx = lerp(1560, 1220, easeOutCubic(clamp(p / 0.6)));
      const { drawSpider } = require('../assets/final/actors');
      drawSpider(ctx, { x: sx, y: gy - 14, scale: 1.55, t, dir: -1 }); extra++;
      jawMarks(ctx, 1080, gy - 60, t); extra++;
      ant(ctx, 380, gy + 20, 1.3, 1, { seed: 340, species: 'argentine', t, dist: lt * 20, pose: { brace: 0.2, fight: 0, rear: 0.1, mandible: 0.35 }, walk: 0.35, shadow: true, alpha: 0.92 }); extra++;
      dustMotes(ctx, t, 900, gy, 5, 'scav-dust', 0.4);
      return;
    }
    // default clash (S03a, S04, S05, S06a, S06b, S76)
    if (cfg.id === 'S05') {
      const rise = easeInOutSine(clamp((p - 0.36) / 0.3)); const walk = easeInOutSine(clamp((p - 0.62) / 0.38));
      if (rise <= 0) { fallen(ctx, 540, gy + 22, 1.65, { rot: 0.2, species: 'argentine' }); ctx.strokeStyle = rgba(C.parchment, 0.25); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(540, gy - 40, 60, 0, TAU); ctx.stroke(); }
      else topplingAnt(ctx, lerp(540, 760, walk), gy + 10, 1.65, 1, 1 - rise * 0.8, { seed: 350, species: 'argentine' });
      extra++;
      if (walk > 0) { ctx.strokeStyle = rgba(C.amber, 0.55); ctx.lineWidth = 5; ctx.setLineDash([12, 12]); ctx.beginPath(); ctx.moveTo(540, gy + 60); ctx.lineTo(lerp(540, 760, walk), gy + 60); ctx.stroke(); ctx.setLineDash([]); extra++; }
      extra += heroPair(ctx, t, lt, { centerX: 1120, gap: 236, scale: 1.8, shove: 8 });
      extra += rank(ctx, 1, 3, 1390, 176, gy + 6, 1.13, t, lt, { fight: 0.55, brace: 0.9 });
      dustMotes(ctx, t, 900, gy, 6, 'recover-dust', 0.5);
      return;
    }
    if (cfg.id === 'S06a' || cfg.id === 'S06b') {
      const grow = cfg.id === 'S06a' ? easeOutCubic(clamp(p * 1.1)) : 1;
      const count = Math.round(8 + grow * 18);
      extra += heroPair(ctx, t, lt, { centerX: 960, gap: 300, scale: 1.65, shove: 6 });
      extra += rank(ctx, -1, 2, 430, 190, gy - 6, 1.2, t, lt, { fight: 0.5, brace: 0.85 });
      extra += rank(ctx, 1, 2, 1490, 190, gy - 6, 1.2, t, lt, { fight: 0.5, brace: 0.85 });
      if (cfg.id === 'S06b') {
        // two carriers haul fallen nestmates to the heap
        const u = easeInOutSine(p);
        ant(ctx, lerp(180, 690, u), gy + 36, 1.65, 1, { seed: 360, species: 'argentine', t, dist: (lerp(180, 690, u) / 1.65), pose: { brace: 0.5, fight: 0.1, rear: 0.46, mandible: 0.85, crouch: 4 }, walk: 0.75, carry: 'dead', shadow: true }); extra++;
        ant(ctx, lerp(1740, 1230, u), gy + 30, 1.6, -1, { seed: 361, species: 'argentine', t: t + 0.3, dist: (lerp(1740, 1230, u) / 1.6), pose: { brace: 0.5, fight: 0.1, rear: 0.46, mandible: 0.85, crouch: 4 }, walk: 0.75, carry: 'dead', shadow: true }); extra++;
      }
      fallenHeap(ctx, 960, gy + 18, t, count, 280 + grow * 130, { seed: 6 });
      dustMotes(ctx, t, 960, gy - 30, 7, 'heap-dust', 0.5);
      return;
    }
    if (cfg.id === 'S76') {
      // two simultaneous fights, same species and tactics
      extra += heroPair(ctx, t, lt, { centerX: 700, gap: 225, scale: 1.75, shove: 9 });
      extra += heroPair(ctx, t, lt, { centerX: 1250, gap: 225, scale: 1.75, shove: 9 });
      ant(ctx, 960, gy + 34, 1.5, 1, { seed: 370, species: 'argentine', t, dist: lt * 18, pose: { brace: 0.5, fight: 0.4, rear: 0.2, mandible: 0.7 }, walk: 0.35, shadow: true }); extra++;
      barcodeStrip(ctx, 760, 300, 380, 96, { seed: 8, accent: C.amber, shifted: 1 });
      ctx.strokeStyle = rgba(C.parchment, 0.9); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(946, 348); ctx.lineTo(976, 378); ctx.stroke(); extra++;
      dustMotes(ctx, t, 960, gy, 8, 's76-dust', 0.5);
      return;
    }
    // S03a / S04
    extra += heroPair(ctx, t, lt, { gap: 236, scale: 2.0, shove: 9 });
    extra += rank(ctx, -1, 3, 610, 178, gy + 8, 1.14, t, lt, { fight: 0.5, brace: 0.88 });
    extra += rank(ctx, 1, 3, 1310, 178, gy + 8, 1.14, t, lt, { fight: 0.5, brace: 0.88 });
    dustMotes(ctx, t, 960, gy, 7, 'clash-dust', 0.52);
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

function jawMarks(ctx, x, y, t) {
  // small graphic bite / mandible marks near the spider (no text)
  ctx.save(); ctx.strokeStyle = rgba(C.amber, 0.65); ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const a = -0.5 + i * 0.5; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20); ctx.lineTo(x + Math.cos(a) * 52, y + Math.sin(a) * 52); ctx.stroke(); }
  ctx.restore();
}

module.exports = { backyard, pavement };
