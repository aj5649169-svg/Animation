'use strict';
// River bank floods, top-down water raft, cargo hold, bench tubes and petri dish.
const { C, rgba, roundRect, linear, star4 } = require('./theme');
const { TAU, clamp, lerp, easeInOutCubic, easeOutCubic, easeInOutSine, makeRng } = require('./motion');
const core = require('./core');
const { ant, fallen, withCamera, dashedPath, fallenHeap, dustMotes, sets } = core;
const A = require('../assets');
const { contactGlow } = require('./scene-garden');

// ------------------------------------------------------------------ river
function river(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  let flood, rainAmt;
  if (mode === 'storm') { flood = 0.58 * easeInOutSine(clamp(p * 1.05)); rainAmt = 1; }
  else if (mode === 'flood') { flood = lerp(0.58, 1, easeInOutSine(p)); rainAmt = 0.85; }
  else if (mode === 'highWater') { flood = 1; rainAmt = 0.3; }
  else { flood = 0.6 * easeInOutSine(clamp(p * 0.8)); rainAmt = clamp((lt - 4.1) / 0.7); }
  const setInfo = sets.riverbank(ctx, t, { flood, rain: rainAmt, highWater: mode === 'highWater', storm: true });
  let extra = 0;
  const bankY = 394;
  const chamberPts = [[980, 640], [1420, 700], [760, 860], [1250, 910]];
  withCamera(ctx, lerp(1.0, 1.04, easeInOutSine(p)), 0, 0, () => {
    if (mode === 'storm' || mode === 'flood') {
      // flooding overlay wash above soil so chamber workers read as submerged
      const cover = clamp((flood - 0.3) / 0.7);
      // workers in chambers (dim as water rises)
      for (let i = 0; i < 4; i++) {
        const [cx, cy] = chamberPts[i];
        for (let k = 0; k < 2; k++) {
          const a = clamp(1 - cover * 0.8);
          ant(ctx, cx + (k ? 64 : -58) + Math.sin(lt * 3 + i + k) * 12, cy + 36, 0.92, k ? -1 : 1, { seed: 900 + i * 2 + k, species: 'argentine', t: t + i, dist: lt * 40, pose: { brace: 0.2, fight: 0, rear: 0.12, mandible: 0.4, pitch: mode === 'flood' ? 0.1 : 0.03 }, walk: 0.6, alpha: a, shadow: false }); extra++;
        }
      }
      if (cover > 0) {
        const bottom = lerp(450, 1100, easeInOutCubic(cover));
        const g = ctx.createLinearGradient(0, 390, 0, bottom);
        g.addColorStop(0, 'rgba(70,130,134,0.34)'); g.addColorStop(1, 'rgba(12,48,60,0.46)');
        ctx.save(); ctx.beginPath(); ctx.rect(500, 390, 1420, Math.max(0, bottom - 390)); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(500, 390, 1420, Math.max(0, bottom - 390));
        for (let i = 0; i < 12; i++) { const bx = 560 + ((i * 173 + lt * 26) % 1320), by = bottom - 30 - ((lt * 36 + i * 67) % Math.max(40, bottom - 470)); ctx.strokeStyle = rgba('#D5F2EE', 0.4); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx, by, 5 + (i % 3) * 3, 0, TAU); ctx.stroke(); extra++; }
        ctx.restore();
      }
      // workers fleeing / trying to climb out on bank top
      if (mode === 'storm') {
        for (let i = 0; i < 6; i++) {
          const x = lerp(620 + i * 210, 520 + i * 240, easeInOutSine(clamp(p * (0.7 + (i % 3) * 0.12))));
          ant(ctx, x, bankY + (i % 2) * 14, 1.28, -1, { seed: 920 + i, species: 'arthropod' === 'x' ? 'x' : 'argentine', t: t + i * 0.3, dist: lt * 60, pose: { brace: 0.25, fight: 0, rear: 0.2 + 0.08 * Math.sin(lt * 6 + i), mandible: 0.55, pitch: 0.04 }, walk: 0.9, shadow: true }); extra++;
        }
        // first water tongue reaching chambers: arrow down
        dashedPath(ctx, [[360, 470], [470, 560], [620, 640]], clamp(p * 0.9), C.cyan, 5, [12, 10], t, true); extra++;
        dustMotes(ctx, t, 1100, 380, 6, 'storm-spray', 0.45, '#D7F2EE');
      } else {
        // S29: workers clamber up the bank slope and pile at the edge
        for (let i = 0; i < 7; i++) {
          const u = easeOutCubic(clamp((p - i * 0.08) / 0.55));
          const x = lerp(560 + i * 170, 600 + i * 180, u) + Math.sin(lt * 4 + i) * 6;
          const y = lerp(bankY + 120 + (i % 2) * 30, bankY + (i % 2) * 8, u);
          ant(ctx, x, y, 1.25, i % 2 ? 1 : -1, { seed: 930 + i, species: 'argentine', t: t + i * 0.25, dist: lt * 50 + i * 30, pose: { brace: 0.3, fight: 0, rear: 0.22 + 0.12 * Math.sin(lt * 5 + i), mandible: 0.6, pitch: 0.07 * (1 - u) }, walk: 0.75, shadow: true }); extra++;
        }
        // water rising in chamber: arrow/marker ring
        ctx.strokeStyle = rgba(C.cyan, 0.55); ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -(lt * 24); ctx.beginPath(); ctx.ellipse(1420, 700, 250, 116, -0.05, 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++;
        dustMotes(ctx, t, 900, 380, 6, 'flood-spray', 0.45, '#D7F2EE');
      }
    } else if (mode === 'highWater') {
      // mud hump with clinging workers
      const hx = 700, hy = 760;
      ctx.save();
      const hg = ctx.createRadialGradient(hx - 40, hy - 60, 10, hx, hy, 180);
      hg.addColorStop(0, '#A5794F'); hg.addColorStop(0.6, '#6B4A30'); hg.addColorStop(1, '#3A2718');
      ctx.fillStyle = 'rgba(5,20,24,0.4)'; ctx.beginPath(); ctx.ellipse(hx + 10, hy + 30, 200, 60, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(hx, hy, 178, 86, 0, Math.PI, TAU); ctx.ellipse(hx, hy, 200, 42, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(26,16,10,0.7)'; ctx.lineWidth = 5; ctx.stroke();
      ctx.restore(); extra++;
      for (let i = 0; i < 4; i++) {
        const x = hx - 100 + i * 66, y = hy - 44 - (i % 2) * 12;
        ant(ctx, x + Math.sin(lt * 4 + i) * 4, y, 1.05, i % 2 ? 1 : -1, { seed: 940 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 14, pose: { brace: 0.6, fight: 0.1, rear: 0.3 + 0.12 * Math.sin(lt * 5 + i), mandible: 0.65, pitch: 0.05 }, walk: 0.25, shadow: false }); extra++;
      }
      // floating sign bobbing, board + FOR SALE label drawn by label system
      ctx.save(); ctx.translate(1250, 520 + Math.sin(t * 1.7) * 10); ctx.rotate(Math.sin(t * 1.4) * 0.035); ctx.translate(-1250, -520);
      A.drawAsset(ctx, 'f.prop.forSaleSign', { x: 1250, y: 520, scale: 1.15, t }); ctx.restore(); extra++;
      // ripple ring at sign post
      for (let i = 0; i < 3; i++) { const k = (lt * 0.3 + i * 0.33) % 1; ctx.strokeStyle = rgba('#CDEEE8', (1 - k) * 0.6); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(1250, 794, 50 + k * 150, 14 + k * 40, 0, 0, TAU); ctx.stroke(); extra++; }
      // submerged bubble trails
      for (let i = 0; i < 14; i++) { const bx = 700 + ((i * 137 + lt * 10) % 700), by = 1000 - ((lt * 44 + i * 71) % 520); ctx.strokeStyle = rgba('#D5F2EE', 0.5); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx, by, 5 + (i % 3) * 3, 0, TAU); ctx.stroke(); extra++; }
    } else {
      // calmMeet S33: two workers meet on the bank while a raft forms in the river
      const e = easeInOutSine(clamp(p / 0.5));
      const sc = 1.45, gap = 150 * sc, mid = 980;
      const xL = lerp(560, mid - gap / 2, e), xR = lerp(1400, mid + gap / 2, e);
      const stay = clamp((p - 0.46) / 0.18);
      ant(ctx, xL, bankY + 8, sc, 1, { seed: 955, species: 'argentine', t, dist: Math.abs(xL - 560) / sc, pose: { brace: 0.12, fight: 0, rear: 0.06, mandible: 0.3, antennaReach: 0.8 * stay }, walk: e < 1 ? 0.85 : 0.1, shadow: true }); extra++;
      ant(ctx, xR, bankY - 2, sc, -1, { seed: 956, species: 'argentine', t: t + 0.25, dist: Math.abs(1200 - xR) / sc, pose: { brace: 0.12, fight: 0, rear: 0.06, mandible: 0.3, antennaReach: 0.8 * stay }, walk: e < 1 ? 0.85 : 0.1, shadow: true }); extra++;
      if (e > 0.95) contactGlow(ctx, mid, bankY - 0.45 * sc * 76, t, lt, C.cyan, 0.9);
      // floating raft cluster at lower-left river
      const rx = 350 + Math.sin(t * 0.8) * 14, ry = 600 + Math.cos(t * 0.7) * 8, R = 64;
      for (let k = 0; k < 2; k++) { const rr = R + 24 + ((lt * 26 + k * 34) % 68); ctx.strokeStyle = rgba('#D4F2EC', 0.55 * (1 - ((rr - R) / 100))); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(rx, ry, rr * 1.5, rr * 0.62, 0, 0, TAU); ctx.stroke(); extra++; }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + Math.sin(t * 0.5) * 0.08;
        ant(ctx, rx + Math.cos(a) * R, ry + Math.sin(a) * R * 0.62, 0.5, Math.cos(a) >= 0 ? 1 : -1, { seed: 960 + i, species: 'argentine', t: t + i * 0.2, dist: lt * 8, pose: { brace: 0.8, fight: 0, rear: 0.15, mandible: 0.2 }, walk: 0.1, shadow: false }); extra++;
      }
      // darkening storm tint as rain starts
      if (rainAmt > 0) { ctx.fillStyle = rgba('#223C48', 0.18 * rainAmt); ctx.fillRect(-40, -40, 2000, 1160); }
      // raindrops hitting the raft
      if (lt > 4.1) for (let i = 0; i < 8; i++) { const a = makeRng('crr' + i); const k = ((lt - 4.1) * 0.9 + i * 0.17) % 1; ctx.strokeStyle = rgba('#DCF7F0', (1 - k) * 0.7); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(rx + a.range(-150, 150), ry + a.range(-60, 60), 8 + k * 42, 3 + k * 16, 0, 0, TAU); ctx.stroke(); extra++; }
    }
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

// ------------------------------------------------------------------ water raft
function drawRaft(ctx, cx, cy, t, p, opts = {}) {
  const outer = opts.outer || 18, inner = opts.inner || 8, R = opts.R || 286, Ri = opts.Ri || 164;
  let n = 0;
  // foam ring
  for (let k = 0; k < 2; k++) { const rr = (R + 20 + ((t * 24 + k * 40) % 72)); ctx.strokeStyle = rgba('#D4F2EC', 0.4 * (1 - (rr - R) / 110)); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, rr * 1.08, rr * 0.96, 0, 0, TAU); ctx.stroke(); n++; }
  // outer ring, ants radiate outward
  for (let i = 0; i < outer; i++) {
    const a = (i / outer) * TAU + Math.sin(t * 0.5) * 0.05;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.92;
    const dir = Math.cos(a) >= 0 ? 1 : -1;
    ant(ctx, x, y + 24, 0.78, dir, { seed: 1000 + i, species: 'argentine', t: t + i * 0.2, dist: t * 10, pose: { brace: 0.95, fight: 0, rear: 0.18, mandible: 0.18, antennaReach: 0.3 }, walk: 0.12, shadow: false }); n++;
  }
  for (let i = 0; i < inner; i++) {
    const a = (i / inner) * TAU - 0.3 + Math.sin(t * 0.6) * 0.07;
    const x = cx + Math.cos(a) * Ri, y = cy + Math.sin(a) * Ri * 0.9;
    ant(ctx, x, y + 18, 0.7, Math.cos(a) >= 0 ? 1 : -1, { seed: 1050 + i, species: 'argentine', t: t + i * 0.3, dist: t * 8, pose: { brace: 0.9, fight: 0, rear: 0.15, mandible: 0.18 }, walk: 0.1, shadow: false }); n++;
  }
  // queens safe in the centre
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.6, qx = cx + Math.cos(a) * 62, qy = cy + Math.sin(a) * 50;
    ant(ctx, qx, qy + 44, 1.32, i % 2 ? 1 : -1, { seed: 1080 + i, species: 'argentine', caste: 'queen', t: t + i * 0.4, dist: t * 3, pose: { brace: 0.3, fight: 0, rear: 0.06, mandible: 0.25 }, walk: 0.1, shadow: false }); n++;
  }
  // paddle splash strokes around the edge
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + t * 0.2; const x = cx + Math.cos(a) * (R + 50), y = cy + Math.sin(a) * (R + 42);
    ctx.strokeStyle = rgba('#E4FAF4', 0.3 + 0.2 * Math.sin(t * 4 + i)); ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, 26, a, a + 1.5); ctx.stroke(); n++;
  }
  return n;
}
function water(ctx, t, lt, p, cfg) {
  const setInfo = sets.waterTopdown(ctx, t, { storm: true });
  let extra = 0;
  withCamera(ctx, lerp(1.0, 1.04, easeInOutSine(p)), 0, 0, () => {
    if (cfg.id === 'S34') {
      const e = easeInOutCubic(clamp(p / 0.3));
      // merging rings highlighted
      for (let i = 0; i < 2; i++) {
        const c = i ? [lerp(1340, 1010, e), 560] : [lerp(580, 910, e), 560];
        const rr = 190 + 14 * Math.sin(lt * 3 + i);
        ctx.strokeStyle = rgba(C.cyan, 0.28); ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(c[0], c[1], rr * 1.06, rr * 0.9, 0, 0, TAU); ctx.stroke(); extra++;
      }
      if (e < 0.82) {
        for (let c = 0; c < 2; c++) {
          const cx = c ? lerp(1340, 1010, e) : lerp(580, 910, e), cy = 560;
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * TAU; const x = cx + Math.cos(a) * 162, y = cy + Math.sin(a) * 150;
            ant(ctx, x, y + 22, 0.66, Math.cos(a) >= 0 ? 1 : -1, { seed: 1100 + c * 12 + i, species: 'argentine', t: t + i * 0.2, dist: lt * 8, pose: { brace: 0.9, fight: 0, rear: 0.15, mandible: 0.2 }, walk: 0.1, shadow: false }); extra++;
          }
          for (let q = 0; q < 2; q++) ant(ctx, cx + (q ? 34 : -34), cy + (q ? 26 : 34) + 30, 1.1, q ? 1 : -1, { seed: 1130 + c * 3 + q, species: 'argentine', caste: 'queen', t: t + q * 0.4, dist: lt * 3, pose: { brace: 0.3, fight: 0, rear: 0.06, mandible: 0.25 }, walk: 0.1, shadow: false }), extra++;
        }
      } else {
        extra += drawRaft(ctx, 960 + Math.sin(lt * 1.1) * 6, 560 + Math.cos(lt * 0.9) * 4, t, p);
        // join flash
        const fl = clamp(1 - (p - 0.3) / 0.12);
        if (fl > 0) { ctx.strokeStyle = rgba(C.cyan, 0.6 * fl); ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(960, 560, 330, 300, 0, 0, TAU); ctx.stroke(); extra++; }
      }
      // turbulence sparkle during merge
      for (let i = 0; i < 12; i++) { const a = i * 0.52 + lt; star4(ctx, 960 + Math.cos(a) * (240 + i * 12), 560 + Math.sin(a) * (210 + i * 9), 8, '#E8FCF7', 0.4 + 0.25 * Math.sin(t * 3 + i)); extra++; }
    } else {
      extra += drawRaft(ctx, 960 + Math.sin(lt * 1.0) * 6, 550 + Math.cos(lt * 0.9) * 4, t, p, { R: 292, outer: 18 });
      // protective arcs around queens
      for (let i = 0; i < 3; i++) {
        const rr = 96 + i * 26 + 5 * Math.sin(lt * 3 + i);
        ctx.strokeStyle = rgba(C.cyan, 0.35 + 0.2 * Math.sin(lt * 2 + i)); ctx.lineWidth = 5; ctx.setLineDash([14, 12]); ctx.lineDashOffset = -(lt * 18);
        ctx.beginPath(); ctx.arc(960, 550, rr, Math.PI * (0.1 + i * 0.06), Math.PI * (0.9 - i * 0.06)); ctx.stroke(); ctx.setLineDash([]); extra++;
      }
      for (let i = 0; i < 10; i++) { const a = i * 0.63 + lt * 0.6; star4(ctx, 960 + Math.cos(a) * 300, 550 + Math.sin(a) * 270, 9, '#F2FDF9', 0.45 + 0.2 * Math.sin(t * 3 + i)); extra++; }
      dustMotes(ctx, t, 960, 500, 8, 'raft-spray', 0.5, '#D9F6F0');
    }
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

// ------------------------------------------------------------------ cargo
function cargo(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const setInfo = sets.cargoHold(ctx, t, {});
  const gy = sets.CARGO.floorY;
  let extra = 0;
  const bodies = [];
  if (mode === 'hold') {
    withCamera(ctx, lerp(1.0, 1.035, easeInOutSine(p)), 0, 0, () => {
      const crates = [[430, 1.2, 'f.prop.crateSugar', 0.015], [960, 1.32, 'f.prop.crateCoffee', -0.01], [1490, 1.2, 'f.prop.crateProduce', 0.02]];
      // crates bob with the ship
      crates.forEach(([cx, sc, asset, tilt], i) => {
        ctx.save(); ctx.translate(cx, gy + 26); ctx.rotate(Math.sin(t * 0.9 + i) * tilt); ctx.translate(-cx, -(gy + 26));
        A.drawAsset(ctx, asset, { x: cx, y: gy + 26, scale: sc, t }); ctx.restore(); extra++;
      });
      // workers crawling around/over crates
      for (let i = 0; i < 6; i++) {
        const x = ((i * 310 + lt * 26) % 1900) + 20;
        ant(ctx, x, gy + 100 + (i % 2) * 24, 1.05, i % 2 ? 1 : -1, { seed: 1160 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 36 + i * 40, pose: { brace: 0.15, fight: 0, rear: 0.08, mandible: 0.4 }, walk: 0.85, shadow: true, carry: i % 3 === 0 ? 'husk' : undefined }); extra++;
      }
      for (let i = 0; i < 4; i++) {
        const cx = [430, 960, 960, 1490][i], sc = [1.2, 1.32, 1.32, 1.2][i];
        const side = i % 2 ? 1 : -1;
        ctx.save(); ctx.translate(cx + side * 90 * sc, gy - 60 - i * 16); ctx.rotate(side * (1.15 + 0.05 * Math.sin(lt * 4 + i)));
        ant(ctx, 0, 0, 0.85, 1, { seed: 1170 + i, species: 'argentine', t: t + i * 0.3, dist: lt * 26 + i * 20, pose: { brace: 0.2, fight: 0, rear: 0.1, mandible: 0.4 }, walk: 0.6, shadow: false }); ctx.restore(); extra++;
      }
      dustMotes(ctx, t, 960, gy + 120, 6, 'hold-dust', 0.4, '#FFE2AE');
    });
  } else {
    // open crate from above with a lid closing
    withCamera(ctx, lerp(1.0, 1.04, easeInOutSine(p)), 0, 0, () => {
      const x = 440, y = 300, w = 1040, h = 520;
      // outer shadow/frame
      roundRect(ctx, x - 26, y - 26, w + 52, h + 52, 26); ctx.fillStyle = 'rgba(6,10,8,0.55)'; ctx.fill();
      // interior wood floor
      ctx.save(); roundRect(ctx, x, y, w, h, 16); ctx.clip();
      ctx.fillStyle = '#3A2819'; ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#4A331F' : '#42301D'; ctx.fillRect(x, y + i * 66, w, 64); ctx.strokeStyle = 'rgba(20,12,8,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(x, y + i * 66, w, 64); extra++; }
      // straw bed
      const rng = makeRng('crate-straw');
      for (let i = 0; i < 30; i++) {
        const sx = x + rng.range(20, w - 20), sy = y + rng.range(24, h - 24), a = rng.range(-0.9, 0.9);
        ctx.strokeStyle = rng.pick(['#DFBA6C', '#BE9347', '#F0D896']); ctx.lineWidth = rng.range(3, 6); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * rng.range(36, 86), sy + Math.sin(a) * rng.range(14, 34)); ctx.stroke(); extra++;
      }
      // sugar crystals, coffee beans, produce
      for (let i = 0; i < 12; i++) { const sx = x + 50 + rng.next() * 240, sy = y + 60 + rng.next() * (h - 120); ctx.fillStyle = 'rgba(255,250,236,0.92)'; ctx.fillRect(sx, sy, 12, 12); ctx.strokeStyle = rgba(C.ink, 0.4); ctx.lineWidth = 1.5; ctx.strokeRect(sx, sy, 12, 12); extra++; }
      for (let i = 0; i < 14; i++) { const sx = x + 340 + rng.next() * 260, sy = y + 70 + rng.next() * (h - 140); ctx.save(); ctx.translate(sx, sy); ctx.rotate(rng.range(0, TAU)); ctx.fillStyle = rng.pick(['#5A3520', '#7C4D2B', '#3D2314']); ctx.beginPath(); ctx.ellipse(0, 0, 14, 10, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba('#1E120A', 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(0, 3, 9, 0); ctx.stroke(); ctx.restore(); extra++; }
      for (let i = 0; i < 6; i++) { const sx = x + 700 + rng.next() * 260, sy = y + 80 + rng.next() * (h - 160); const r = 28; ctx.fillStyle = rng.pick(['#D8753A', '#E0A340', '#8FAE4C', '#C84C36']); ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(40,20,10,0.6)'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = 'rgba(255,245,210,0.35)'; ctx.beginPath(); ctx.arc(sx - 9, sy - 10, 8, 0, TAU); ctx.fill(); extra++; }
      // stowaway workers inside (26 counted) walking through the straw
      for (let i = 0; i < 26; i++) {
        const lane = i % 4; const dir = i % 3 === 0 ? -1 : 1;
        const bx = x + 90 + ((i * 151 + lt * (26 + lane * 9) * dir) % (w - 180) + (w - 180)) % (w - 180);
        const by = y + 84 + lane * 88 + (i % 5) * 5;
        ant(ctx, bx, by, 0.72, dir, { seed: 1180 + i, species: 'argentine', t: t + i * 0.28, dist: lt * 44 + i * 36, pose: { brace: 0.2, fight: 0, rear: 0.08 + 0.08 * (i % 4 === 0), mandible: 0.4 }, walk: 0.85, shadow: true }); extra++;
      }
      ctx.restore();
      // wooden frame battens
      ctx.save(); ctx.strokeStyle = '#2A1A10'; ctx.lineWidth = 10; roundRect(ctx, x, y, w, h, 16); ctx.stroke();
      ctx.strokeStyle = '#7A5335'; ctx.lineWidth = 42; roundRect(ctx, x - 18, y - 18, w + 36, h + 36, 20); ctx.stroke();
      ctx.strokeStyle = 'rgba(36,22,13,0.8)'; ctx.lineWidth = 6; roundRect(ctx, x - 18, y - 18, w + 36, h + 36, 20); ctx.stroke();
      // nails
      ctx.fillStyle = '#2A2622'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(x + (i % 4) * (w / 3) + 10, y + Math.floor(i / 4) * (h - 36) + 2, 7, 0, TAU); ctx.fill(); extra++; }
      ctx.restore();
      // lid closing toward end: own wrapping
      const lidP = easeInOutCubic(clamp((p - 0.62) / 0.3));
      if (lidP > 0) {
        ctx.save(); ctx.translate(0, (1 - lidP) * -460);
        roundRect(ctx, x - 30, y - 30, w + 60, h + 60, 22); ctx.fillStyle = linear(ctx, x, y, x + w, y + h, [[0, '#8B603C'], [0.5, '#6F4A2D'], [1, '#4A2F1C']]); ctx.fill();
        ctx.strokeStyle = '#2A1A10'; ctx.lineWidth = 10; ctx.stroke();
        for (let i = 0; i < 5; i++) { ctx.strokeStyle = 'rgba(30,18,10,0.6)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x + 40, y + 50 + i * 106); ctx.lineTo(x + w - 40, y + 50 + i * 106); ctx.stroke(); extra++; }
        ctx.fillStyle = '#2E2924'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + 60 + (i % 3) * (w - 120) / 2, y + 50 + Math.floor(i / 3) * (h - 100), 10, 0, TAU); ctx.fill(); extra++; }
        ctx.restore(); extra++;
      }
      // tiny motion glints
      for (let i = 0; i < 5; i++) star4(ctx, x + 90 + i * 210, y + 36 + (i % 2) * 24, 10, '#FFF4D0', 0.5 + 0.3 * Math.sin(t * 3 + i));
      // view from above signifier: rope coils at corners drawn as arcs
      ctx.strokeStyle = 'rgba(190,150,90,0.5)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x - 50, y - 46, 40, 0.2, 2.8); ctx.stroke(); extra++;
    });
  }
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

// ------------------------------------------------------------------ bench (S49)
function bench(ctx, t, lt, p, cfg) {
  const setInfo = sets.bench(ctx, t, {});
  let extra = 0;
  const tubes = [[620, 0], [960, 1], [1300, 2]];
  withCamera(ctx, lerp(1.0, 1.035, easeInOutSine(p)), 0, 0, () => {
    // samples are placed on the tray one by one, then workers inside test tubes
    tubes.forEach(([cx, idx], i) => {
      const place = easeOutCubic(clamp((p - i * 0.12) / 0.24));
      const ty = lerp(150, 590, place);
      ctx.save();
      ctx.shadowColor = 'rgba(8,12,8,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
      // ant inside tube (drawn before glass so it shows through)
      const wig = Math.sin(lt * 4 + i * 1.3) * 6;
      ant(ctx, cx + wig, ty + 48, 0.82, i % 2 ? -1 : 1, { seed: 1240 + i, species: 'argentine', t: t + i * 0.4, dist: lt * 14, pose: { brace: 0.2, fight: 0, rear: 0.08, mandible: 0.35 }, walk: 0.22, shadow: false, alpha: place });
      ctx.restore();
      A.drawAsset(ctx, 'f.prop.sampleTube', { x: cx, y: ty + Math.sin(t * 1.8 + i) * 2, scale: 1.04, t }); extra++;
      if (place > 0.7) { ctx.strokeStyle = rgba(C.amber, 0.35 + 0.15 * Math.sin(t * 2.5 + i)); ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.arc(cx, ty - 10, 86, 0, TAU); ctx.stroke(); ctx.setLineDash([]); extra++; }
    });
    // connecting arrows between tubes once placed
    if (p > 0.3) {
      for (let i = 0; i < 2; i++) {
        const k = easeOutCubic(clamp((p - 0.3 - i * 0.1) / 0.25));
        const x0 = tubes[i][0] + 44, x1 = tubes[i + 1][0] - 44, y = 480;
        ctx.strokeStyle = rgba(C.cyan, 0.7); ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, k), y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(lerp(x0, x1, k), y); ctx.lineTo(lerp(x0, x1, k) - 16, y - 11); ctx.lineTo(lerp(x0, x1, k) - 16, y + 11); ctx.closePath(); ctx.fillStyle = C.cyan; ctx.fill(); extra++;
      }
    }
    dustMotes(ctx, t, 960, 500, 5, 'bench-dust', 0.4);
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

// ------------------------------------------------------------------ petri
function petri(ctx, t, lt, p, cfg) {
  const mode = cfg.mode;
  const setInfo = sets.petri(ctx, t, {});
  let extra = 0;
  const cy = 590;
  withCamera(ctx, lerp(1.0, 1.04, easeInOutSine(p)), 0, 0, () => {
    if (mode === 'approach') {
      const e = easeInOutSine(clamp(p * 0.9 + 0.05));
      const ants = [
        [lerp(700, 830, e), cy - 20, 1.45, 1, 0], [lerp(1230, 1090, e), cy - 20, 1.45, -1, 1], [lerp(960, 960, e), lerp(800, 700, e) + 22, 1.25, 1, 2],
      ];
      ants.forEach(([x, y, sc, dir, i]) => { ant(ctx, x, y, sc, dir, { seed: 1260 + i, species: 'argentine', t: t + i * 0.4, dist: e * 220 + i * 20, pose: { brace: 0.12, fight: 0, rear: 0.06, mandible: 0.35 }, walk: 0.75, shadow: true }); extra++; });
    } else if (mode === 'faceoff') {
      const gap = 214, sc = 1.8;
      ant(ctx, 960 - gap / 2 + Math.sin(lt * 5) * 5, cy, sc, 1, { seed: 1270, species: 'argentine', t, dist: lt * 18, pose: { brace: 0.85, fight: 0.95, mandible: 1, rear: 0.35 + 0.1 * Math.sin(lt * 6) }, walk: 0.2, shadow: true }); extra++;
      ant(ctx, 960 + gap / 2 - Math.sin(lt * 5) * 5, cy, sc, -1, { seed: 1271, species: 'argentine', t: t + 0.3, dist: lt * 18, pose: { brace: 0.85, fight: 0.95, mandible: 1, rear: 0.35 + 0.1 * Math.sin(lt * 6 + 1) }, walk: 0.2, shadow: true }); extra++;
      // red warning ticks above the clash
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * 0.133); ctx.strokeStyle = rgba(C.red, 0.7); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(960 + Math.cos(a) * 120, cy - 96 + Math.sin(a) * 84); ctx.lineTo(960 + Math.cos(a) * 156, cy - 96 + Math.sin(a) * 110); ctx.stroke(); extra++; }
      contactGlow(ctx, 960, cy - 78, t, lt, C.red, 0.7);
    } else if (mode === 'friends') {
      const e = easeInOutSine(clamp(p / 0.4));
      const gap = 150 * 1.7, sc = 1.7;
      const xl = lerp(780, 960 - gap / 2, e), xr = lerp(1140, 960 + gap / 2, e);
      ant(ctx, xl, cy, sc, 1, { seed: 1280, species: 'argentine', t, dist: e * 150, pose: { brace: 0.12, fight: 0, rear: 0.07, mandible: 0.3, antennaReach: 0.75 * clamp((p - 0.3) / 0.2) }, walk: e < 1 ? 0.6 : 0.1, shadow: true }); extra++;
      ant(ctx, xr, cy + 10, sc, -1, { seed: 1281, species: 'argentine', t: t + 0.3, dist: e * 150, pose: { brace: 0.12, fight: 0, rear: 0.07, mandible: 0.3, antennaReach: 0.75 * clamp((p - 0.3) / 0.2) }, walk: e < 1 ? 0.6 : 0.1, shadow: true }); extra++;
      if (e > 0.95) contactGlow(ctx, 960, cy - 56, t, lt, C.cyan, 0.95);
    } else {
      // alliance: three workers, antennae touching, cyan arcs overhead
      const sc = 1.6; const gap = 142 * sc;
      const nodes = [[960 - gap, cy, 1], [960, cy + 8, 1], [960 + gap, cy, -1]];
      nodes.forEach(([x, y, dir], i) => { ant(ctx, x, y, sc, dir, { seed: 1290 + i, species: 'argentine', t: t + i * 0.35, dist: lt * 10, pose: { brace: 0.12, fight: 0, rear: 0.08, mandible: 0.3, antennaReach: 0.75 }, walk: 0.12, shadow: true }); extra++; });
      contactGlow(ctx, 960 - gap / 2 + 12, cy - 60, t, lt, C.cyan, 0.8);
      contactGlow(ctx, 960 + gap / 2 - 12, cy - 60, t, lt + 0.5, C.cyan, 0.8);
      for (let i = 0; i < 2; i++) {
        const a = Math.PI * (1.12 + i * 0.1); ctx.strokeStyle = rgba(C.cyan, 0.55); ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -(lt * 26);
        ctx.beginPath(); ctx.arc(960, cy - 92, 220 + i * 34, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); ctx.setLineDash([]); extra++;
      }
      for (let i = 0; i < 5; i++) star4(ctx, 960 + Math.cos(i * 1.26 + lt) * 260, cy - 130 - i * 8, 8, '#DFFAF4', 0.5 + 0.2 * Math.sin(t * 3 + i));
    }
    // condensation droplets on the glass rim
    const rng = makeRng('petri-drop');
    for (let i = 0; i < 10; i++) { const a = rng.range(0, TAU), r = 326 + rng.range(-12, 12); const x = 960 + Math.cos(a) * r, y = 540 + Math.sin(a) * r; ctx.fillStyle = 'rgba(230,252,246,0.55)'; ctx.beginPath(); ctx.ellipse(x, y, 7, 5, 0.4, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x - 2, y - 2, 2, 0, TAU); ctx.fill(); extra++; }
  });
  return { counts: { bg: setInfo.bg, fg: setInfo.fg + extra } };
}

module.exports = { river, water, cargo, bench, petri };
