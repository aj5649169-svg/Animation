'use strict';
// M02 side-view scenes on the cracked-pavement world:
//   S15 two sides of the invisible line | S16 no man's land | S18 the border does not move
//   S20b "but here" collision | S21 endless reinforcements + years | S22 meat grinder, line unchanged.
const { PAL, rgba } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeOutCubic, easeInCubic, TAU, makeRng } = require('../engine/util');
const { drawText, roundRect, registerFonts } = require('../engine/draw');
const { drawPlate, drawChip } = require('../engine/type');
const { DetailTracker } = require('../engine/detail');
const { buildPavement } = require('../art/pavement');
const { AntRig, drawFallenWorkerSmall } = require('../rig/ant');
const { createCanvas } = require('@napi-rs/canvas');

const W = 1920, H = 1080;

const GROUND = {
  s15: { seed: 'm02-s15-dry', sunX: 380, crack: [[-40, 760], [420, 738], [900, 716], [1400, 700], [1960, 676]], landmark: [960, 716, 86, 52] },
  s18: { seed: 'm02-s18-dry', sunX: 520, crack: [[-40, 800], [400, 782], [900, 770], [1400, 758], [1960, 742]], landmark: [960, 776, 84, 50] },
  s21: { seed: 'm02-s21-dry', sunX: 340, crack: [[-40, 780], [420, 762], [900, 748], [1400, 734], [1960, 714]], landmark: [960, 752, 92, 56] },
};

function plate(ctx, x, y, w, h, title, sub, accent, alpha) {
  return drawPlate(ctx, x, y, w, h, title, sub, accent, alpha, 'left');
}
function chip(ctx, cx, cy, text, accent, alpha, size) {
  return drawChip(ctx, cx, cy, text, accent, alpha, size);
}
function drawFallen(ctx, x, y, s, rot, alpha, marks) {
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(x, y - 7 * s); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(10,8,6,0.25)'; ctx.beginPath(); ctx.ellipse(-2, 13, 22, 5, 0, 0, TAU); ctx.fill();
  drawFallenWorkerSmall(ctx, { rot, marks: marks || 0 }, 1);
  ctx.restore();
}
function drawMotes(ctx, t, n, seed, yMin, yMax) {
  const rng = makeRng(seed);
  for (let i = 0; i < n; i++) {
    const bx = rng.range(110, W - 110), by = rng.range(yMin, yMax), ph = rng.range(0, 1), sp = rng.range(8, 22), r = rng.range(1.6, 4.2);
    const p = ((t * 0.16 * sp / 20 + ph) % 1 + 1) % 1;
    const a = Math.sin(Math.PI * p) * 0.55;
    ctx.fillStyle = rgba('#FFE6B0', a);
    ctx.beginPath(); ctx.arc(bx + Math.sin((p + ph) * TAU) * 26, lerp(by, by - 140, p), r, 0, TAU); ctx.fill();
  }
}
function borderLine(ctx, x, y0, y1, t, accent, alpha, lw) {
  if (alpha <= 0.004) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.lineCap = 'round';
  const base = accent || PAL.overlayCyan; lw = lw || 5;
  ctx.strokeStyle = rgba(base, 0.22 + 0.06 * Math.sin(TAU * 0.9 * t)); ctx.lineWidth = lw * 4.2;
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
  ctx.strokeStyle = 'rgba(8,20,24,0.55)'; ctx.lineWidth = lw * 1.8;
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
  ctx.strokeStyle = base; ctx.lineWidth = lw; ctx.setLineDash([22, 13]); ctx.lineDashOffset = -t * 42;
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = rgba('#FFF3D2', 0.6); ctx.lineWidth = lw * 0.3; ctx.setLineDash([7, 28]); ctx.lineDashOffset = -t * 64;
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); ctx.setLineDash([]);
  // end caps
  for (const yy of [y0, y1]) {
    ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(x, yy, lw * 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = base; ctx.beginPath(); ctx.arc(x, yy, lw * 1.1, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// =====================================================================================
// S15 [4110, 4440) 68.50 - 74.00 — one army | invisible line | the enemy
// =====================================================================================
function buildS15(env) {
  registerFonts();
  const tracker = new DetailTracker('S15-two-sides');
  const pav = buildPavement({ createCanvas, tracker }, Object.assign({ wet: false }, GROUND.s15));
  const rows = [{ y: 790, s: 1.5 }, { y: 840, s: 1.68 }, { y: 886, s: 1.86 }];
  const ants = [];
  let rigId = 2500;
  for (let side = 0; side < 2; side++) {
    const dir = side === 0 ? 1 : -1;
    for (let r = 0; r < rows.length; r++) {
      for (let k = 0; k < 5; k++) {
        const R = rows[r];
        const sx = side === 0 ? 960 - 46 * R.s - k * 104 : 960 + 46 * R.s + k * 104;
        const travel0 = 250 + ((k * 67 + r * 91) % 150);
        const startX = sx - dir * travel0;
        const tStart = 68.45 - ((k * 13 + r * 29) % 40) / 100;
        const v = 64;
        const tA = tStart + travel0 / v;
        ants.push({ rig: new AntRig(rigId++), side, dir, y: R.y + (k % 2) * 3, s: R.s, stopX: sx, startX, tStart, v, tA, ph: (k * 1.3 + r * 2.1 + side * 0.7) });
      }
    }
  }
  ants.sort((a, b) => a.y - b.y);
  tracker.add('fg', 'column_workers', ants.length);
  tracker.add('fg', 'drifting_motes', 14);
  return {
    id: 'S15', layer: pav.layer, tracker,
    summary: 'Two columns of workers march in from both sides of a dashed invisible line, arrive and brace face to face; one army vs the enemy plates',
    draw(ctx, t) {
      const z = 1 + 0.05 * easeInOut(clamp((t - 68.5) / 5.5, 0, 1));
      ctx.save();
      ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -540);
      ctx.drawImage(pav.layer, 0, 0, W, H);
      const la = smoothstep(68.8, 69.3, t);
      // ground line + dashed border
      borderLine(ctx, 960, 470, 868, t, PAL.overlayCyan, la);
      ctx.restore();

      // ants drawn in screen space through the camera transform so the push-in moves them
      const cam = (fn) => { ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -540); fn(); ctx.restore(); };
      cam(() => {
        for (const a of ants) {
          const raw = a.startX + a.dir * a.v * (t - a.tStart);
          const arrived = raw >= a.stopX - a.dir * 0.001 ? (a.dir > 0 ? raw >= a.stopX : raw <= a.stopX) : false;
          let x = a.dir > 0 ? Math.min(raw, a.stopX) : Math.max(raw, a.stopX);
          const arr = a.dir > 0 ? smoothstep(a.tA - 0.05, a.tA + 0.28, t) : smoothstep(a.tA - 0.05, a.tA + 0.28, t);
          const moving = arr < 0.98;
          const wave = Math.sin(TAU * 1.4 * t + a.ph);
          x += a.dir * 4.5 * arr * wave;
          const travel = Math.abs(x - a.startX) / a.s;
          const pose = moving
            ? { crouch: 2, lean: 0.35, mandible: 0.12, headTilt: 0.03 * Math.sin(TAU * 2 * t + a.ph), antNear: { base: 1.05, fun: 0.16, curl: -0.3 }, antFar: { base: 0.92, fun: 0.22, curl: -0.34 } }
            : { crouch: 2.5 + 1.5 * arr, lean: 0.28 + 0.16 * wave * arr, brace: 0.7 * arr, mandible: 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(TAU * 2.8 * t + a.ph)), headTilt: 0.05 * wave,
                antNear: { base: 0.72 + 0.05 * wave, fun: 0.03 + 0.06 * Math.sin(TAU * 3 * t + a.ph), curl: -0.24 }, antFar: { base: 0.6, fun: 0.12 + 0.05 * wave, curl: -0.28 } };
          a.rig.draw(ctx, { x, groundY: a.y, scale: a.s, dir: a.dir, t, dist: travel + 8, quality: 0, bodyHeight: 33 * a.s, shadow: true, pose, walk: moving });
        }
        drawMotes(ctx, t, 14, 'm02-s15-motes', 600, 840);
      });
      // labels (screen space)
      plate(ctx, 140, 140, 520, 94, 'one side: one army', 'a colony\u2019s workers, massed', PAL.overlayAmber, smoothstep(69.5, 70.1, t) * (1 - smoothstep(73.8, 74.0, t)));
      plate(ctx, 1270, 140, 520, 94, 'the other side: the enemy', 'a rival colony, across the line', PAL.overlayCyan, smoothstep(71.2, 71.8, t) * (1 - smoothstep(73.8, 74.0, t)));
      chip(ctx, 960, 838, 'the invisible line', PAL.overlayCyan, smoothstep(69.0, 69.5, t), 25);
    },
  };
}

// =====================================================================================
// S16 [4440, 4860) 74.00 - 81.00 — no man's land: waves walk into the strip and fall.
// =====================================================================================
function buildS16(env) {
  registerFonts();
  const tracker = new DetailTracker('S16-nomansland');
  const pav = buildPavement({ createCanvas, tracker }, Object.assign({ wet: false }, GROUND.s15));
  const rng = makeRng('m02-s16-fallen');
  const XL = 620, XR = 1300;
  // static fallen spots inside the strip
  const fallen = [];
  for (let i = 0; i < 22; i++) {
    const r = i % 3;
    fallen.push({ x: 672 + ((i * 47 + 13) % 580), y: [800, 842, 884][r] + ((i * 7) % 3), s: [1.42, 1.6, 1.78][r], rot: rng.range(-0.55, 0.55), marks: i % 4 === 0 ? 1 : 0,
      fallT: 74.15 + i * 0.275 + ((i * 5) % 3) * 0.06 });
  }
  // advancing actors: walk in, topple at fallT, then drawn as fallen at the same spot
  const actors = [];
  let rigId = 2600;
  for (let side = 0; side < 2; side++) {
    for (let j = 0; j < 6; j++) {
      const r = (j + side) % 3;
      const fallT = (side === 0 ? 74.7 : 75.1) + j * 0.88;
      const y = [800, 842, 884][r] + (j % 2) * 2, s = [1.46, 1.62, 1.8][r];
      const fallX = side === 0 ? 690 + j * 52 + (r * 12) : 1230 - j * 52 - (r * 12);
      const v = 74, travel = 168;
      actors.push({ rig: new AntRig(rigId++), side, dir: side === 0 ? 1 : -1, y, s, fallX, fallT, v, travel, startX: fallX - (side === 0 ? 1 : -1) * travel, rot: rng.range(-0.6, 0.6) * (side === 0 ? 1 : -1), marks: j % 3 === 0 ? 1 : 0, ph: j * 1.1 + side });
    }
  }
  // rear columns bracing behind both fronts
  const rears = [];
  for (let side = 0; side < 2; side++) {
    for (let j = 0; j < 5; j++) {
      const r = (j + side) % 3, y = [800, 842, 884][r] + j, s = [1.46, 1.62, 1.8][r];
      const x = side === 0 ? 592 - j * 34 - r * 8 : 1328 + j * 34 + r * 8;
      rears.push({ rig: new AntRig(rigId++), side, dir: side === 0 ? 1 : -1, y, s, x, ph: j * 1.7 + side * 0.6 });
    }
  }
  tracker.add('fg', 'fallen_workers', fallen.length + actors.length);
  tracker.add('fg', 'advancing_workers', actors.length);
  tracker.add('fg', 'rear_rank_workers', rears.length);
  tracker.add('fg', 'drifting_motes', 14);
  return {
    id: 'S16', layer: pav.layer, tracker,
    summary: 'No man\u2019s land strip between two dashed fronts; 22 fallen workers accumulate as 12 walkers advance from both sides, topple and stay; rear ranks brace',
    draw(ctx, t) {
      const z = 1.05 - 0.05 * easeInOut(clamp((t - 74.0) / 1.8, 0, 1)) + 0.04 * easeInOut(clamp((t - 76.0) / 5.0, 0, 1));
      ctx.save();
      ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -540);
      ctx.drawImage(pav.layer, 0, 0, W, H);

      // the strip
      const aStrip = smoothstep(74.0, 74.45, t);
      const gstrip = ctx.createLinearGradient(XL, 0, XR, 0);
      gstrip.addColorStop(0, 'rgba(9,26,31,0.0)'); gstrip.addColorStop(0.12, `rgba(9,26,31,${0.42 * aStrip})`); gstrip.addColorStop(0.88, `rgba(9,26,31,${0.42 * aStrip})`); gstrip.addColorStop(1, 'rgba(9,26,31,0.0)');
      ctx.fillStyle = gstrip; ctx.fillRect(XL, 560, XR - XL, 360);
      borderLine(ctx, XL, 560, 892, t, PAL.overlayCyan, aStrip, 4.5);
      borderLine(ctx, XR, 560, 892, t, PAL.overlayCyan, aStrip, 4.5);

      // static/accumulating fallen spots
      for (const f of fallen) {
        if (t < f.fallT) continue;
        drawFallen(ctx, f.x, f.y, f.s, f.rot, smoothstep(f.fallT, f.fallT + 0.22, t), f.marks);
      }
      // rear ranks
      for (const a of rears) {
        const wave = Math.sin(TAU * 1.45 * t + a.ph);
        a.rig.draw(ctx, { x: a.x + a.dir * 4 * wave * smoothstep(74.05, 74.4, t), groundY: a.y, scale: a.s, dir: a.dir, t, dist: 22 + a.ph * 3, quality: 0, bodyHeight: 33 * a.s, shadow: true, walk: false,
          pose: { crouch: 4, lean: 0.3 + 0.12 * wave, brace: 0.75, mandible: 0.4 + 0.25 * (0.5 + 0.5 * Math.sin(TAU * 2.9 * t + a.ph)), headTilt: 0.05 * wave,
            antNear: { base: 0.7 + 0.06 * wave, fun: 0.03 + 0.07 * Math.sin(TAU * 3.1 * t + a.ph), curl: -0.22 }, antFar: { base: 0.58, fun: 0.12, curl: -0.26 } } });
      }
      // actors: walking, toppling, then fallen (same spot, no vanish)
      for (const a of actors) {
        const toppleT = a.fallT - 0.3;
        if (t < a.fallT) {
          const u = clamp((t - (a.fallT - a.travel / a.v)) / (a.travel / a.v), 0, 1);
          const x = a.startX + a.dir * a.travel * u;
          const topple = easeInCubic(clamp((t - toppleT) / 0.3, 0, 1));
          const dist = a.travel * (t > toppleT ? 1 : u) / a.s + 10;
          const pose = topple > 0.01
            ? { crouch: 2 + 8 * topple, lean: -0.1 - 0.55 * topple * a.dir, mandible: 0.2 + 0.5 * topple, headTilt: 0.1 * topple, recoil: 0.5 * topple, brace: 0.3 * (1 - topple), antNear: { base: 0.6, fun: 0.1 + 0.2 * topple, curl: -0.2 }, antFar: { base: 0.5, fun: 0.14, curl: -0.24 } }
            : { crouch: 2, lean: 0.35, mandible: 0.14, antNear: { base: 1.02, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } };
          a.rig.draw(ctx, { x, groundY: a.y, scale: a.s, dir: a.dir, t, dist, quality: 0, bodyHeight: 33 * a.s, shadow: true, pose, walk: topple < 0.02 });
          // dust puff at the moment of collapse
          if (topple > 0.25) {
            const dp = clamp((t - toppleT) / 0.55, 0, 1);
            ctx.fillStyle = rgba('#E8D2A6', 0.28 * (1 - dp));
            ctx.beginPath(); ctx.ellipse(a.fallX - a.dir * 10, a.y - 6, 30 + 46 * dp, 9 + 12 * dp, 0, 0, TAU); ctx.fill();
          }
        } else {
          drawFallen(ctx, a.fallX, a.y, a.s, a.rot, smoothstep(a.fallT, a.fallT + 0.2, t), a.marks);
        }
      }
      drawMotes(ctx, t, 14, 'm02-s16-motes', 580, 840);
      ctx.restore();

      plate(ctx, 740, 138, 440, 98, 'no man\u2019s land', 'the strip between the two fronts', PAL.overlayAmber, smoothstep(74.35, 74.8, t) * (1 - smoothstep(80.8, 80.98, t)));
      chip(ctx, 330, 300, 'sent forward from both sides', PAL.overlayAmber, smoothstep(75.7, 76.1, t) * (1 - smoothstep(77.9, 78.2, t)), 23);
      chip(ctx, 1590, 300, 'and they really do die', PAL.overlayAmber, smoothstep(78.4, 78.8, t) * (1 - smoothstep(80.8, 80.98, t)), 24);
    },
  };
}

// =====================================================================================
// S18 [5460, 5580) 91.00 - 93.00 — the border does not move (locked camera, light shifts).
// =====================================================================================
function buildS18(env) {
  registerFonts();
  const tracker = new DetailTracker('S18-unmoved-border');
  const pav = buildPavement({ createCanvas, tracker }, Object.assign({ wet: false }, GROUND.s18));
  const lanes = [
    { side: 0, y: 742, s: 0.95, x0: 330, v: 70, stopX: null, dir: 1 },
    { side: 0, y: 832, s: 1.62, x0: 640, v: 62, stopX: 894, dir: 1 },
    { side: 0, y: 876, s: 1.82, x0: 760, v: 58, stopX: 888, dir: 1 },
    { side: 1, y: 716, s: 0.9, x0: 1590, v: 70, stopX: null, dir: -1 },
    { side: 1, y: 842, s: 1.58, x0: 1300, v: 60, stopX: 1026, dir: -1 },
    { side: 1, y: 886, s: 1.8, x0: 1180, v: 56, stopX: 1032, dir: -1 },
  ];
  lanes.forEach((l, i) => { l.rig = new AntRig(2700 + i); l.ph = i * 1.3; });
  tracker.add('fg', 'foragers', lanes.length);
  tracker.add('fg', 'drifting_motes', 12);
  return {
    id: 'S18', layer: pav.layer, tracker,
    summary: 'Locked wide shot: foragers approach the border marker from both sides, tap antennae and hold; warm morning light shifts to dusk while the line stays put',
    draw(ctx, t) {
      const u = clamp((t - 91.0) / 2.0, 0, 1);
      ctx.drawImage(pav.layer, 0, 0, W, H);
      borderLine(ctx, 960, 520, 878, t, PAL.overlayCyan, 1, 5);
      // foragers
      for (const l of lanes) {
        let x, moving = true, pose;
        if (l.stopX === null) {
          x = l.x0 + l.dir * 72 * (t - 91.0);
        } else {
          const raw = l.x0 + l.dir * l.v * (t - 91.0);
          x = l.dir > 0 ? Math.min(raw, l.stopX) : Math.max(raw, l.stopX);
          const arrived = Math.abs(x - l.stopX) < 0.6;
          moving = !arrived;
          const wave = Math.sin(TAU * 1.6 * t + l.ph), tap = Math.sin(TAU * 3.2 * t + l.ph);
          pose = arrived
            ? { crouch: 2.5, lean: 0.22, brace: 0.35, mandible: 0.14, headTilt: 0.06 * wave + 0.03, antNear: { base: 0.74 + 0.06 * tap, fun: 0.02 + 0.12 * tap, curl: -0.2 }, antFar: { base: 0.62 + 0.04 * wave, fun: 0.1 + 0.14 * tap, curl: -0.24 } }
            : { crouch: 2, lean: 0.35, mandible: 0.1, antNear: { base: 1.04, fun: 0.16, curl: -0.3 }, antFar: { base: 0.9, fun: 0.22, curl: -0.34 } };
          if (!arrived) x += 0;
        }
        l.rig.draw(ctx, { x, groundY: l.y, scale: l.s, dir: l.dir, t, dist: Math.abs(x - l.x0) / l.s + 10, quality: 0, bodyHeight: 33 * l.s, shadow: true, pose, walk: moving });
      }
      // time-lapse light: day -> dusk (multiply tint + warm glow)
      const dusk = smoothstep(91.3, 93.0, t);
      const mr = Math.round(lerp(255, 196, dusk)), mg = Math.round(lerp(238, 150, dusk)), mb = Math.round(lerp(215, 152, dusk));
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${mr},${mg},${mb})`; ctx.fillRect(0, 0, W, H); ctx.restore();
      const glow = ctx.createLinearGradient(0, 0, 0, 900);
      glow.addColorStop(0, `rgba(255,150,70,${0.05 + 0.16 * dusk})`); glow.addColorStop(1, 'rgba(255,150,70,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 900);
      // vignette closing in for dusk
      const vg = ctx.createRadialGradient(960, 560, 460, 960, 560, 1150);
      vg.addColorStop(0, 'rgba(8,16,26,0)'); vg.addColorStop(1, `rgba(8,16,26,${0.10 + 0.26 * dusk})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      drawMotes(ctx, t, 12, 'm02-s18-motes', 620, 840);
      // day arc indicator (top right): dot travels along an arc, label morning -> evening
      const ax = 1560 + 220 * u, ay = 190 - 70 * Math.sin(Math.PI * u);
      ctx.strokeStyle = rgba(PAL.goldPale, 0.5); ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.moveTo(1560, 190); ctx.quadraticCurveTo(1780, 60, 1780, 190); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = PAL.goldPale; ctx.beginPath(); ctx.arc(ax, ay, 8, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(PAL.goldPale, 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ax, ay, 14 + 4 * Math.sin(TAU * 2 * t), 0, TAU); ctx.stroke();
      drawText(ctx, u < 0.5 ? 'morning' : 'evening', 1668, 224, { font: '600 20px "Inter"', fill: rgba(PAL.parchment, 0.85), align: 'center' });
      plate(ctx, 600, 132, 720, 94, 'the borders never actually move', 'same line, morning to evening', PAL.overlayCyan, smoothstep(91.35, 91.85, t));
    },
  };
}

// =====================================================================================
// S20b [6012, 6138) 100.20 - 102.30 — "but here": both sides push at once, the line holds.
// =====================================================================================
function buildBorderHold(env, id, opt) {
  registerFonts();
  const tracker = new DetailTracker(id + '-collide');
  const pav = buildPavement({ createCanvas, tracker }, Object.assign({ wet: false }, GROUND.s21));
  // Staggered depth rows with safe pitch so braced workers never overlap (FIXES item 3).
  const rows = [{ y: 806, s: 1.3 }, { y: 848, s: 1.44 }, { y: 890, s: 1.6 }];
  const ants = [];
  let rigId = 2800;
  for (let r = 0; r < rows.length; r++) for (let k = 0; k < 2; k++) for (let side = 0; side < 2; side++) {
    const dir = side === 0 ? 1 : -1, R = rows[r];
    const sx = side === 0 ? 960 - 56 * R.s - k * 134 : 960 + 56 * R.s + k * 134;
    const travel0 = 230 + ((r * 83) % 90); // same for both ranks in a row: lanes never converge
    const tA = opt.t0 + 0.02 + k * 0.34 + r * 0.16 + side * 0.08;
    ants.push({ rig: new AntRig(rigId++), side, dir, y: R.y + (k % 2) * 3, s: R.s, stopX: sx, startX: sx - dir * travel0, tStart: tA - travel0 / 62, v: 62, tA, row: r, ph: k * 1.3 + r * 2.1 + side * 0.7 });
  }
  ants.sort((a, b) => a.y - b.y);
  tracker.add('fg', 'braced_workers', ants.length);
  tracker.add('fg', 'drifting_motes', 12);
  function arrow(ctx, dir, tipX, y, len, accent, alpha, t) {
    if (alpha <= 0.01) return;
    ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
    const x0 = tipX - dir * len, x1 = tipX - dir * 44;
    ctx.strokeStyle = rgba(accent, 0.26); ctx.lineWidth = 46; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.fillStyle = '#121E1F'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.5;
    roundRect(ctx, Math.min(x0, x1), y - 16, Math.abs(x1 - x0), 32, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent; roundRect(ctx, Math.min(x0 + dir * 6, x1 - dir * 6), y - 10, Math.abs(x1 - x0 - 12), 20, 8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tipX, y); ctx.lineTo(tipX - dir * 72, y - 46); ctx.lineTo(tipX - dir * 52, y); ctx.lineTo(tipX - dir * 72, y + 46); ctx.closePath();
    ctx.fillStyle = accent; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.5; ctx.stroke();
    for (let k = 0; k < 2; k++) {
      const ph = ((t * 1.5 + k / 2) % 1), cx = tipX - dir * (110 + k * 54 + ph * 20);
      ctx.strokeStyle = rgba('#FFF3D2', 0.75 * (0.5 + 0.4 * Math.sin(TAU * ph))); ctx.lineWidth = 6; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(cx - dir * 12, y - 20); ctx.lineTo(cx + dir * 8, y); ctx.lineTo(cx - dir * 12, y + 20); ctx.stroke();
    }
    ctx.restore();
  }
  return {
    id, layer: pav.layer, tracker,
    summary: 'Two arrows drive in from both sides and clash at the border in three pulses; 12 workers arrive and brace from both sides; the dashed line stays exactly in place',
    crowdAt(t) {
      return ants.map((a) => {
        const raw = a.startX + a.dir * a.v * (t - a.tStart);
        const x0 = a.dir > 0 ? Math.min(raw, a.stopX) : Math.max(raw, a.stopX);
        const arr = smoothstep(a.tA - 0.05, a.tA + 0.26, t);
        const press = 0.5 - 0.5 * Math.cos(TAU * (t - (opt.t0 + 0.55)) / 0.7);
        const wave = Math.sin(TAU * 1.5 * t + a.ph);
        return { x: x0 + a.dir * arr * (5 * wave + 5 * press), y: a.y, s: a.s, row: a.row };
      });
    },
    draw(ctx, t) {
      const z = 1 + 0.025 * easeInOut(clamp((t - opt.t0) / (opt.t1 - opt.t0), 0, 1));
      ctx.save();
      ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -540);
      ctx.drawImage(pav.layer, 0, 0, W, H);
      borderLine(ctx, 960, 480, 890, t, PAL.overlayCyan, 1, 5);
      for (const a of ants) {
        const raw = a.startX + a.dir * a.v * (t - a.tStart);
        const x0 = a.dir > 0 ? Math.min(raw, a.stopX) : Math.max(raw, a.stopX);
        const arr = smoothstep(a.tA - 0.05, a.tA + 0.26, t);
        const moving = arr < 0.98;
        const press = 0.5 - 0.5 * Math.cos(TAU * (t - (opt.t0 + 0.55)) / 0.7);
        const wave = Math.sin(TAU * 1.5 * t + a.ph);
        const x = x0 + a.dir * arr * (5 * wave + 5 * press);
        const pose = moving
          ? { crouch: 2, lean: 0.35, mandible: 0.14, antNear: { base: 1.04, fun: 0.16, curl: -0.3 }, antFar: { base: 0.9, fun: 0.22, curl: -0.34 } }
          : { crouch: 2.5 + 2 * arr + 1.2 * press, lean: 0.28 + 0.2 * press + 0.06 * wave, brace: 0.8 * arr, mandible: 0.32 + 0.3 * press, headTilt: 0.05 * wave,
              antNear: { base: 0.7 + 0.05 * wave, fun: 0.03 + 0.07 * Math.sin(TAU * 3 * t + a.ph), curl: -0.22 }, antFar: { base: 0.58, fun: 0.12 + 0.05 * wave, curl: -0.26 } };
        a.rig.draw(ctx, { x, groundY: a.y, scale: a.s, dir: a.dir, t, dist: Math.abs(x - a.startX) / a.s + 10, quality: 0, bodyHeight: 33 * a.s, shadow: true, pose, walk: moving });
      }
      // arrows: drive in, clash at centre, recoil and press again (3 pulses)
      const driveIn = easeOutCubic(clamp((t - opt.t0) / 0.55, 0, 1));
      const cyc = 0.7, t0 = opt.t0 + 0.55;
      const press = t > t0 ? 0.5 - 0.5 * Math.cos(TAU * (t - t0) / cyc) : 0;
      const fadeEnd = 1 - smoothstep(opt.t1 - 0.2, opt.t1, t);
      const tipL = lerp(520, 800, driveIn) + 118 * press, tipR = lerp(1400, 1120, driveIn) - 118 * press;
      arrow(ctx, 1, tipL, 586, 330, PAL.overlayAmber, smoothstep(opt.t0, opt.t0 + 0.2, t) * fadeEnd, t);
      arrow(ctx, -1, tipR, 586, 330, PAL.overlayCyan, smoothstep(opt.t0, opt.t0 + 0.2, t) * fadeEnd, t);
      // clash flash at the centre when the tips nearly touch
      if (t > t0) {
        const gap = tipR - tipL, near = clamp(1 - gap / 90, 0, 1);
        if (near > 0.02) {
          ctx.fillStyle = rgba('#FFF3D2', 0.5 * near); ctx.beginPath(); ctx.arc(960, 586, 16 + 34 * press, 0, TAU); ctx.fill();
          ctx.strokeStyle = rgba(PAL.overlayAmber, 0.85 * near); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(960, 586, 30 + 70 * press, 0, TAU); ctx.stroke();
          ctx.strokeStyle = rgba(PAL.overlayCyan, 0.85 * near); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(960, 586, 46 + 100 * press, 0, TAU); ctx.stroke();
        }
      }
      drawMotes(ctx, t, 12, 'm02-s20b-motes', 560, 840);
      ctx.restore();
      plate(ctx, 760, 130, 400, 98, 'but here,', 'both sides push at once', PAL.overlayCyan, smoothstep(opt.t0 + 0.05, opt.t0 + 0.4, t) * fadeEnd);
      chip(ctx, 960, 368, 'the line does not give', PAL.overlayAmber, smoothstep(opt.t0 + 0.75, opt.t0 + 0.95, t) * fadeEnd, 24);
    },
  };
}

// =====================================================================================
// S21 [6138, 6828) 102.30 - 113.80 — endless reinforcements, year ticks, permanent stalemate.
// =====================================================================================
function buildS21(env) {
  registerFonts();
  const tracker = new DetailTracker('S21-stalemate');
  const pav = buildPavement({ createCanvas, tracker }, Object.assign({ wet: false }, GROUND.s21));
  // Four depth planes, every row separated by >= 26 px and every worker pitched by >= 112 px
  // so reinforcements do not merge into a dark blob (FIXES item 3).
  const rows = [{ y: 794, s: 1.12 }, { y: 826, s: 1.24 }, { y: 860, s: 1.38 }, { y: 896, s: 1.52 }];
  const ants = [];
  const order = [];
  for (let side = 0; side < 2; side++) for (let r = 0; r < rows.length; r++) for (let k = 0; k < 6; k++) order.push({ side, r, k });
  // interleave arrivals across sides, rows and ranks so fresh workers keep reaching the front for ~10 s
  order.sort((a, b) => (a.k * 4 + a.r + a.side * 0.5 + ((a.k * 7 + a.r * 3) % 5) * 0.35) - (b.k * 4 + b.r + b.side * 0.5 + ((b.k * 7 + b.r * 3) % 5) * 0.35));
  let rigId = 2900;
  order.forEach((o, idx) => {
    const side = o.side, dir = side === 0 ? 1 : -1, R = rows[o.r];
    const sx = side === 0 ? 960 - 58 * R.s - o.k * 116 : 960 + 58 * R.s + o.k * 116;
    const travel0 = 336 + ((o.r * 71 + side * 31) % 92); // lanes keep their pitch while walking
    const tA = 105.55 + idx * 0.156;
    const v = 66;
    ants.push({ rig: new AntRig(rigId++), side, dir, y: R.y + (o.k % 2) * 3, s: R.s, stopX: sx, startX: sx - dir * travel0, tStart: tA - travel0 / v, v, tA, row: o.r, ph: o.k * 1.3 + o.r * 2.1 + side * 0.7 });
  });
  ants.sort((a, b) => a.y - b.y || a.stopX - b.stopX);
  tracker.add('fg', 'reinforcement_workers', ants.length);
  tracker.add('fg', 'drifting_motes', 14);
  tracker.add('fg', 'timeline_ticks', 5);
  const yearT = [106.5, 107.9, 109.3, 110.6, 111.9];
  return {
    id: 'S21', layer: pav.layer, tracker,
    summary: 'Locked border: 48 reinforcements arrive in a steady stream from both sides and brace along the same dashed line; year ticks 1-5 fill a timeline; "permanent stalemate" plate',
    crowdAt(t) {
      return ants.map((a) => {
        const raw = a.startX + a.dir * a.v * (t - a.tStart);
        const x0 = a.dir > 0 ? Math.min(raw, a.stopX) : Math.max(raw, a.stopX);
        return { x: x0, y: a.y, s: a.s, row: a.row };
      });
    },
    draw(ctx, t) {
      const z = 1 + 0.05 * easeInOut(clamp((t - 105.5) / 8.3, 0, 1));
      ctx.save();
      ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -540);
      ctx.drawImage(pav.layer, 0, 0, W, H);
      borderLine(ctx, 960, 420, 900, t, PAL.overlayCyan, 1, 5);
      for (const a of ants) {
        const raw = a.startX + a.dir * a.v * (t - a.tStart);
        const x0 = a.dir > 0 ? Math.min(raw, a.stopX) : Math.max(raw, a.stopX);
        const arr = smoothstep(a.tA - 0.05, a.tA + 0.26, t);
        const moving = arr < 0.98;
        const wave = Math.sin(TAU * 1.5 * t + a.ph);
        const x = x0 + a.dir * arr * 4.5 * wave;
        const pose = moving
          ? { crouch: 2, lean: 0.35, mandible: 0.13, headTilt: 0.02 * Math.sin(TAU * 2 * t + a.ph), antNear: { base: 1.04, fun: 0.16, curl: -0.3 }, antFar: { base: 0.9, fun: 0.22, curl: -0.34 } }
          : { crouch: 3 + 1.2 * arr, lean: 0.28 + 0.12 * wave, brace: 0.78, mandible: 0.34 + 0.24 * (0.5 + 0.5 * Math.sin(TAU * 2.8 * t + a.ph)), headTilt: 0.05 * wave,
              antNear: { base: 0.7 + 0.05 * wave, fun: 0.03 + 0.06 * Math.sin(TAU * 3 * t + a.ph), curl: -0.22 }, antFar: { base: 0.58, fun: 0.12 + 0.05 * wave, curl: -0.26 } };
        a.rig.draw(ctx, { x, groundY: a.y, scale: a.s, dir: a.dir, t, dist: Math.abs(x - a.startX) / a.s + 10, quality: 0, bodyHeight: 33 * a.s, shadow: true, pose, walk: moving });
      }
      drawMotes(ctx, t, 14, 'm02-s21-motes', 520, 830);
      // year timeline (right edge, inside safe margin)
      const aTl = smoothstep(105.75, 106.4, t);
      if (aTl > 0) {
        ctx.save(); ctx.globalAlpha = aTl;
        const lx = 1782, y0 = 782, y1 = 330;
        ctx.strokeStyle = rgba(PAL.parchment, 0.55); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, y0); ctx.lineTo(lx, y1); ctx.stroke();
        ctx.fillStyle = 'rgba(10,32,38,0.82)'; roundRect(ctx, 1600, 96, 200, 78, 10); ctx.fill();
        ctx.strokeStyle = rgba(PAL.goldPale, 0.6); ctx.lineWidth = 1.8; roundRect(ctx, 1600, 96, 200, 78, 10); ctx.stroke();
        drawText(ctx, 'years pass', 1700, 136, { font: '600 24px "Inter"', fill: PAL.parchment, align: 'center', baseline: 'middle' });
        for (let i = 0; i < 5; i++) {
          const a = smoothstep(yearT[i], yearT[i] + 0.3, t);
          if (a <= 0) continue;
          const ty = lerp(y0, y1 + 10, i / 4.0);
          ctx.save(); ctx.globalAlpha = aTl * a;
          ctx.fillStyle = PAL.goldPale; ctx.beginPath(); ctx.arc(lx, ty, 7, 0, TAU); ctx.fill();
          ctx.strokeStyle = rgba(PAL.goldPale, 0.8); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(lx - 14, ty); ctx.lineTo(lx, ty); ctx.stroke();
          drawText(ctx, 'year ' + (i + 1), lx - 24, ty + 1, { font: '600 23px "Inter"', fill: PAL.parchment, align: 'right', baseline: 'middle' });
          ctx.restore();
        }
        const latest = yearT.filter((x) => t >= x).length;
        if (latest > 0) {
          const ty = lerp(y0, y1 + 10, (latest - 1) / 4.0);
          const pr = 12 + 5 * Math.sin(TAU * 1.2 * t);
          ctx.strokeStyle = rgba(PAL.overlayCyan, 0.9); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(lx, ty, pr, 0, TAU); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
      // border pointer tag (screen space, follows the zoom)
      const bx = 960, byy = (420 - 540) * z + 540;
      ctx.strokeStyle = rgba(PAL.overlayCyan, 0.75); ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(bx, byy); ctx.lineTo(bx, byy - 56); ctx.stroke(); ctx.setLineDash([]);
      chip(ctx, 960, byy - 84, 'the front line: same place', PAL.overlayCyan, smoothstep(107.0, 107.6, t), 24);
      plate(ctx, 620, 124, 680, 98, 'permanent stalemate', 'endless reinforcements \u00b7 an unmoving line', PAL.goldPale, smoothstep(110.9, 111.4, t));
    },
  };
}

// =====================================================================================
// S22 [6828, 7200) 113.80 - 120.00 — meat grinder: waves fall at the unchanged line; yesterday -> today.
// =====================================================================================
function buildS22(env) {
  registerFonts();
  const tracker = new DetailTracker('S22-meatgrinder');
  const pav = buildPavement({ createCanvas, tracker }, Object.assign({ wet: false }, GROUND.s21));
  const rng = makeRng('m02-s22-fallen');
  // Row-staggered slot layout (FIXES item 3): 4 depth rows with safe within-row pitch, every
  // worker gets one slot, so 12 old + 20 new + 6 holders can never overlap into one dark mass.
  const S22_ROWS = [
    { y: 782, s: 1.2, x0: 210, step: 140, n: 12 },
    { y: 824, s: 1.36, x0: 150, step: 166, n: 11 },
    { y: 866, s: 1.52, x0: 230, step: 170, n: 10 },
    { y: 936, s: 1.62, x0: 160, step: 178, n: 10 },
  ];
  const allSlots = [];
  S22_ROWS.forEach((R, ri) => { for (let c = 0; c < R.n; c++) allSlots.push({ x: R.x0 + c * R.step, y: R.y, s: R.s, row: ri, c }); });
  const byCenter = allSlots.slice().sort((a, b) => Math.abs(a.x - 960) - Math.abs(b.x - 960) || a.row - b.row || a.c - b.c);
  const used = new Set();
  const takeSlot = (pred) => { const sl = byCenter.find((q) => !used.has(q) && pred(q)); if (sl) used.add(sl); return sl; };
  // 6 holders: the slots closest to the border line
  const holdSlots = [];
  for (let i = 0; i < 6; i++) { const sl = takeSlot(() => true); if (sl) holdSlots.push(sl); }
  // 12 old fallen: the next slots nearest the line (inner field, never crossed by arrivals)
  const oldSlots = [];
  for (let i = 0; i < 12; i++) { const sl = takeSlot(() => true); if (sl) oldSlots.push(sl); }
  // 20 new arrivals: the outermost remaining slots, 10 per side; they walk inward only to their slot
  const actorSlots = [];
  const leftRemaining = allSlots.filter((q) => !used.has(q) && q.x < 940).sort((a, b) => a.x - b.x);
  const rightRemaining = allSlots.filter((q) => !used.has(q) && q.x > 980).sort((a, b) => b.x - a.x);
  for (const q of leftRemaining.slice(0, 10)) { used.add(q); actorSlots.push({ slot: q, side: 0 }); }
  for (const q of rightRemaining.slice(0, 10)) { used.add(q); actorSlots.push({ slot: q, side: 1 }); }
  const oldPile = oldSlots.map((q, i) => ({ x: q.x, y: q.y, s: q.s, row: q.row, rot: rng.range(-0.55, 0.55), marks: i % 3 === 0 ? 1 : 0 }));
  const actors = [];
  let rigId = 3100;
  actorSlots.forEach((a, idx) => {
    const q = a.slot;
    const fallT = 114.15 + idx * 0.285 + ((idx * 7) % 3) * 0.12;
    const v = 70, travel = 40; // short approach inside the slot: lanes never cross a neighbour
    actors.push({ rig: new AntRig(rigId++), side: a.side, dir: a.side === 0 ? 1 : -1, y: q.y, s: q.s, row: q.row, fallX: q.x, fallT, v, travel, startX: q.x - (a.side === 0 ? 1 : -1) * travel, rot: rng.range(-0.55, 0.55) * (a.side === 0 ? 1 : -1), marks: idx % 4 === 0 ? 1 : 0, ph: idx * 0.9 });
  });
  const hold = holdSlots.map((q, idx) => {
    const side = q.x < 960 ? 0 : 1;
    return { rig: new AntRig(rigId++), side, dir: side === 0 ? 1 : -1, y: q.y, s: q.s, row: q.row, x: q.x, ph: idx * 1.4 + side };
  });
  tracker.add('fg', 'fallen_workers', oldPile.length + actors.length);
  tracker.add('fg', 'advancing_workers', actors.length);
  tracker.add('fg', 'holding_workers', hold.length);
  tracker.add('fg', 'drifting_motes', 14);
  return {
    id: 'S22', layer: pav.layer, tracker,
    summary: 'Meat grinder: 12 old fallen plus 20 new workers walk in from both sides and fall at the line; 6 hold the ranks; light goes from dusk (yesterday) to morning (today); the line never moves',
    crowdAt(t) {
      const pts = [];
      for (const f of oldPile) pts.push({ x: f.x, y: f.y, s: f.s, row: f.row });
      for (const a of actors) {
        let x;
        if (t < a.fallT) {
          const tS = a.fallT - a.travel / a.v;
          const u = clamp((t - tS) / (a.travel / a.v), 0, 1);
          x = a.startX + a.dir * a.travel * u;
        } else x = a.fallX;
        pts.push({ x, y: a.y, s: a.s, row: a.row });
      }
      for (const a of hold) {
        const wave = Math.sin(TAU * 1.5 * t + a.ph);
        pts.push({ x: a.x + a.dir * 4.5 * wave, y: a.y, s: a.s, row: a.row });
      }
      return pts;
    },
    draw(ctx, t) {
      // closer framing on the front line so the ants read large and little empty sky shows (item 11)
      const z = 1.24 + 0.08 * easeInOut(clamp((t - 113.8) / 6.2, 0, 1));
      ctx.save();
      ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
      ctx.drawImage(pav.layer, 0, 0, W, H);
      borderLine(ctx, 960, 430, 892, t, PAL.overlayCyan, 1, 5);
      // old pile
      for (const f of oldPile) drawFallen(ctx, f.x, f.y, f.s, f.rot, 1, f.marks);
      // holders
      for (const a of hold) {
        const wave = Math.sin(TAU * 1.5 * t + a.ph);
        a.rig.draw(ctx, { x: a.x + a.dir * 4.5 * wave, groundY: a.y, scale: a.s, dir: a.dir, t, dist: 22 + a.ph * 3, quality: 0, bodyHeight: 33 * a.s, shadow: true, walk: false,
          pose: { crouch: 4, lean: 0.28 + 0.14 * wave, brace: 0.8, mandible: 0.36 + 0.26 * (0.5 + 0.5 * Math.sin(TAU * 2.8 * t + a.ph)), headTilt: 0.05 * wave,
            antNear: { base: 0.68 + 0.06 * wave, fun: 0.03 + 0.07 * Math.sin(TAU * 3.1 * t + a.ph), curl: -0.22 }, antFar: { base: 0.56, fun: 0.12, curl: -0.26 } } });
      }
      // fresh waves
      for (const a of actors) {
        const toppleT = a.fallT - 0.28;
        if (t < a.fallT) {
          const tS = a.fallT - a.travel / a.v;
          const u = clamp((t - tS) / (a.travel / a.v), 0, 1);
          const x = a.startX + a.dir * a.travel * u;
          const topple = easeInCubic(clamp((t - toppleT) / 0.28, 0, 1));
          const dist = a.travel * (t > toppleT ? 1 : u) / a.s + 10;
          const pose = topple > 0.01
            ? { crouch: 2 + 8 * topple, lean: -0.1 - 0.55 * topple * a.dir, mandible: 0.2 + 0.5 * topple, headTilt: 0.1 * topple, recoil: 0.5 * topple, brace: 0.3 * (1 - topple), antNear: { base: 0.6, fun: 0.1 + 0.2 * topple, curl: -0.2 }, antFar: { base: 0.5, fun: 0.14, curl: -0.24 } }
            : { crouch: 2, lean: 0.35, mandible: 0.14, antNear: { base: 1.02, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } };
          a.rig.draw(ctx, { x, groundY: a.y, scale: a.s, dir: a.dir, t, dist, quality: 0, bodyHeight: 33 * a.s, shadow: true, pose, walk: topple < 0.02 });
          if (topple > 0.25) {
            const dp = clamp((t - toppleT) / 0.5, 0, 1);
            ctx.fillStyle = rgba('#E8D2A6', 0.3 * (1 - dp));
            ctx.beginPath(); ctx.ellipse(a.fallX - a.dir * 10, a.y - 6, 28 + 42 * dp, 8 + 11 * dp, 0, 0, TAU); ctx.fill();
          }
        } else {
          drawFallen(ctx, a.fallX, a.y, a.s, a.rot, smoothstep(a.fallT, a.fallT + 0.2, t), a.marks);
        }
      }
      drawMotes(ctx, t, 14, 'm02-s22-motes', 520, 840);
      ctx.restore();
      // day-night overlay: yesterday dusk -> deep night -> today sunrise
      const night = smoothstep(113.8, 115.9, t) * (1 - smoothstep(116.4, 118.3, t));
      const bright = smoothstep(116.5, 118.6, t);
      const mr = Math.round(lerp(222, 120, night) + 33 * bright * (1 - night) + 20 * bright);
      const mg = Math.round(lerp(206, 128, night) + 52 * bright * (1 - night) + 28 * bright);
      const mb = Math.round(lerp(212, 168, night) + 34 * bright * (1 - night) + 22 * bright);
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${clamp(mr, 0, 255)},${clamp(mg, 0, 255)},${clamp(mb, 0, 255)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
      const vg = ctx.createRadialGradient(960, 560, 480, 960, 560, 1150);
      vg.addColorStop(0, 'rgba(6,12,22,0)'); vg.addColorStop(1, `rgba(6,12,22,${0.34 * night})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      // warm sunrise glow from the left
      const sun = ctx.createLinearGradient(0, 0, 0, 900);
      sun.addColorStop(0, `rgba(255,170,90,${0.18 * bright})`); sun.addColorStop(1, 'rgba(255,170,90,0)');
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, 900);

      plate(ctx, 600, 124, 720, 98, 'the line has not moved', 'the same border, one day later', PAL.goldPale, smoothstep(115.2, 115.75, t));
      chip(ctx, 330, 380, 'yesterday', '#9FB4C8', smoothstep(113.95, 114.3, t) * (1 - smoothstep(116.0, 116.4, t)), 26);
      chip(ctx, 1590, 380, 'today', PAL.overlayAmber, smoothstep(117.2, 117.6, t), 26);
    },
  };
}

module.exports = { buildS15, buildS16, buildS18, buildBorderHold, buildS21, buildS22 };
