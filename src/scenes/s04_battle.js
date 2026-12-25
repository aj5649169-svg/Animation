'use strict';
// M01 battle scenes on the cracked-pavement world:
//   S04 [16.50,19.00) (narration quote removed; see private timing master)
//   S05 [19.00,22.42) (narration quote removed; see private timing master)
//   S06 [22.42,30.00) (narration quote removed; see private timing master)
//   S06 [22.42,30.00) visual summary (narration text removed)
//   S07 [30.00,32.90) (narration quote removed; see private timing master)
const { PAL, rgba, mix } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeInCubic, easeOutCubic, TAU } = require('../engine/util');
const { DetailTracker } = require('../engine/detail');
const { buildPavement } = require('../art/pavement');
const { AntRig, drawFallenWorkerSmall } = require('../rig/ant');
const { STRIDE } = require('../rig/ant');
const { registerFonts } = require('../engine/draw');

const W = 1920, H = 1080;

const CRACK = [[-40, 880], [260, 846], [540, 816], [820, 800], [1100, 792], [1380, 772], [1660, 742], [1960, 716]];

function fightPose(t, ph, intensity = 1) {
  return {
    crouch: 5, lean: 0.4, brace: 1,
    mandible: 0.68 + 0.24 * Math.sin(TAU * 3.1 * t + ph),
    headTilt: 0.05 + 0.04 * Math.sin(TAU * 2.2 * t + ph),
    antNear: { base: 0.58 + 0.07 * Math.sin(TAU * 4.0 * t + ph), fun: 0.02 + 0.14 * Math.sin(TAU * 5.1 * t + ph), curl: -0.2 },
    antFar: { base: 0.46 + 0.05 * Math.sin(TAU * 3.7 * t + ph + 1.1), fun: 0.1 + 0.12 * Math.sin(TAU * 4.4 * t + ph), curl: -0.25 },
  };
}

function drawPair(ctx, t, rigA, rigB, cx, y, s, ph = 0, opts = {}) {
  const inten = opts.intensity || 1;
  const push = Math.sin(TAU * 2.5 * t + ph) * 5 * inten;
  const jitter = Math.sin(TAU * 6.9 * t + ph * 2) * 1.5 * inten;
  const gap = opts.gap !== undefined ? opts.gap : 46;
  const xA = cx - gap + push + jitter, xB = cx + gap + push - jitter;
  const q = s >= 1.4 ? 0 : (s >= 0.8 ? 1 : 2);
  rigA.draw(ctx, { x: xA, groundY: y, scale: s, dir: 1, t, dist: 100 + t * 26, quality: q, bodyHeight: 33 * s, pose: fightPose(t, ph, inten), shadow: true });
  rigB.draw(ctx, { x: xB, groundY: y + (opts.dy || 4), scale: s, dir: -1, t, dist: 112 + t * 26, quality: q, bodyHeight: 33 * s, pose: fightPose(t, ph + 0.5, inten), shadow: true });
  // contact dust & spark-like debris at the mandibles
  if (opts.dust !== false) {
    for (let i = 0; i < 4; i++) {
      const p = ((t * 1.1 + i * 0.27 + ph) % 1);
      ctx.fillStyle = `rgba(245,223,172,${0.22 * (1 - p) * inten})`;
      ctx.beginPath(); ctx.arc(cx + Math.sin(i * 1.9 + ph) * (10 + p * 26), y - 82 * s + 42 * s - p * 26, 5 + p * 10, 0, TAU); ctx.fill();
    }
  }
}

function drawDust(ctx, t, n, cx, cy, spread, alpha = 0.2) {
  for (let i = 0; i < n; i++) {
    const ph = ((t * 0.5 + i * 0.137) % 1);
    const x = cx + Math.sin(i * 2.7) * spread * (0.3 + ph), y = cy - ph * 90 - (i % 4) * 14;
    ctx.fillStyle = `rgba(245,223,172,${alpha * (1 - ph)})`;
    ctx.beginPath(); ctx.arc(x, y, 18 + ph * 46, 0, TAU); ctx.fill();
  }
}

function drawMotes(ctx, t, n = 16) {
  for (let i = 0; i < n; i++) {
    const bx = 80 + (i * 173) % 1780, by = 200 + (i * 97) % 700;
    const x = bx + Math.sin(TAU * 0.07 * t + i * 1.7) * 30 + Math.sin(t * 0.4 + i) * 14;
    const y = by + Math.cos(TAU * 0.06 * t + i * 0.9) * 18 - t * 2;
    const a = clamp(0.22 + 0.22 * Math.sin(TAU * 0.17 * t + i), 0, 0.5);
    ctx.fillStyle = `rgba(255,232,180,${a})`;
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3) * 0.9, 0, TAU); ctx.fill();
  }
}

// ---------- S04 ----------
function buildS04() {
  registerFonts();
  const tracker = new DetailTracker('S04-no-treaty');
  const env = { createCanvas: require('@napi-rs/canvas').createCanvas, tracker };
  const pav = buildPavement(env, { seed: 'm01-s04-dry', wet: false, sunX: 430, crack: CRACK, landmark: [640, 806, 86, 52] });
  const rig = {
    L: new AntRig(401), R: new AntRig(402),
    rl1: new AntRig(411), rl2: new AntRig(412), rr1: new AntRig(413), rr2: new AntRig(414),
    wl: new AntRig(421), wr: new AntRig(422),
  };
  const t0 = 16.5, t1 = 19.0;
  function draw(ctx, t) {
    ctx.save();
    const z = 1 + 0.05 * easeInOut(clamp((t - t0) / (t1 - t0)));
    ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960 - 8 * (t - t0), -560);
    ctx.drawImage(pav.layer, 0, 0, W, H);

    // rear ranks arrive, plant and brace behind the lead pair
    const rank = [
      { rig: rig.rl1, xs: 520, xe: 690, y: 742, s: 1.28, dir: 1, t0: 16.55, t1: 17.6 },
      { rig: rig.rl2, xs: 360, xe: 540, y: 760, s: 1.12, dir: 1, t0: 16.7, t1: 17.9 },
      { rig: rig.rr1, xs: 1400, xe: 1230, y: 756, s: 1.3, dir: -1, t0: 16.55, t1: 17.6 },
      { rig: rig.rr2, xs: 1560, xe: 1380, y: 780, s: 1.1, dir: -1, t0: 16.7, t1: 17.9 },
    ];
    for (const r of rank) {
      const u = clamp((t - r.t0) / (r.t1 - r.t0));
      const x = lerp(r.xs, r.xe, easeOutCubic(u));
      const arrived = u >= 0.98;
      const d = (Math.abs(x - r.xs) + 14) / r.s;
      r.rig.draw(ctx, { x, groundY: r.y, scale: r.s, dir: r.dir, t, dist: arrived ? d * 0.25 + 30 : d, quality: r.s > 1.2 ? 0 : 1, bodyHeight: 33 * r.s, shadow: true,
        pose: arrived ? { crouch: 4, lean: 0.35, brace: 0.8, mandible: 0.42, headTilt: 0.03, antNear: { base: 0.72, fun: 0.12, curl: -0.32 }, antFar: { base: 0.6, fun: 0.2, curl: -0.36 } } : { crouch: 2, lean: 0.8, mandible: 0.15, headTilt: -0.03 } });
    }
    // flanking fights in the depth planes
    drawPair(ctx, t, rig.wl, rig.wr, 300, 792, 1.12, 1.3, { intensity: 0.8 });
    // hero pair: lock mandibles, push, recoil and bite again — nobody backs off the field
    const engage = smoothstep(16.55, 17.25, t);
    const pushPh = Math.sin(TAU * 2.4 * t);
    const cx = 950;
    const gap = lerp(78, 44, easeOutCubic(engage)) + pushPh * 4 * engage;
    const lunge = 10 * Math.sin(TAU * 1.2 * t) * engage;
    const poseA = engage > 0.5 ? fightPose(t, 0.4, 1.1) : { crouch: 2, lean: 1, mandible: 0.2, antNear: { base: 1.0, fun: 0.2, curl: -0.3 }, antFar: { base: 0.85, fun: 0.28, curl: -0.34 } };
    rig.L.draw(ctx, { x: cx - gap - lunge, groundY: 742, scale: 1.92, dir: 1, t, dist: (60 + (t - t0) * 40) / 1.92, quality: 0, bodyHeight: 33 * 1.92, pose: poseA, shadow: true });
    rig.R.draw(ctx, { x: cx + gap + lunge, groundY: 752, scale: 1.92, dir: -1, t, dist: (70 + (t - t0) * 40) / 1.92, quality: 0, bodyHeight: 33 * 1.92, pose: fightPose(t, 0.9, 1.1), shadow: true });
    // contact dust between mandibles
    for (let i = 0; i < 6; i++) {
      const p = ((t * 1.25 + i * 0.17) % 1);
      ctx.fillStyle = `rgba(255,224,160,${0.28 * (1 - p) * engage})`;
      ctx.beginPath(); ctx.arc(cx + Math.sin(i * 2.3) * (14 + p * 40), 655 - p * 34, 5 + p * 12, 0, TAU); ctx.fill();
    }
    drawDust(ctx, t, 5, 950, 760, 180, 0.13);
    drawMotes(ctx, t, 14);
    // breathing warm light
    ctx.fillStyle = `rgba(255,196,100,${0.025 + 0.02 * Math.sin(TAU * 0.2 * t)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  return { id: 'S04', draw, summary: () => tracker.summary() };
}

// ---------- S05 ----------
function buildS05() {
  const tracker = new DetailTracker('S05-no-surrender');
  const env = { createCanvas: require('@napi-rs/canvas').createCanvas, tracker };
  const pav = buildPavement(env, { seed: 'm01-s05-dry', wet: false, sunX: 430, crack: CRACK, landmark: [600, 816, 84, 50] });
  const rig = {
    fallen: new AntRig(501),
    strikeL: new AntRig(502), strikeR: new AntRig(503),
    advL: new AntRig(504), advR: new AntRig(505),
    rearL: new AntRig(506), rearR: new AntRig(507),
  };
  const t0 = 19.0, t1 = 22.42;
  function draw(ctx, t) {
    ctx.save();
    // slow pan to keep the wounded worker and the push in one frame
    const pan = easeInOut(clamp((t - t0) / (t1 - t0)));
    ctx.translate(lerp(26, -26, pan), 0);
    const z = 1 + 0.035 * pan;
    ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
    ctx.drawImage(pav.layer, -70, -36, W + 140, H + 72);

    // advancing supporters (left and right) — they arrive and hold ground
    const adv = [
      { rig: rig.advL, xs: 260, xe: 560, y: 760, s: 1.22, dir: 1, t0: 19.1, t1: 20.4 },
      { rig: rig.advR, xs: 1660, xe: 1390, y: 770, s: 1.2, dir: -1, t0: 19.1, t1: 20.4 },
      { rig: rig.rearL, xs: 90, xe: 360, y: 800, s: 1.02, dir: 1, t0: 19.4, t1: 20.8 },
      { rig: rig.rearR, xs: 1830, xe: 1590, y: 806, s: 1.04, dir: -1, t0: 19.4, t1: 20.8 },
    ];
    for (const a of adv) {
      const u = clamp((t - a.t0) / (a.t1 - a.t0));
      const x = lerp(a.xs, a.xe, easeOutCubic(u));
      const arrived = u >= 0.98;
      const d = (Math.abs(x - a.xs) + 20) / a.s;
      a.rig.draw(ctx, { x, groundY: a.y, scale: a.s, dir: a.dir, t, dist: arrived ? 26 : d, quality: a.s > 1.15 ? 0 : 1, bodyHeight: 33 * a.s, shadow: true,
        pose: arrived ? { crouch: 3.5, lean: 0.3, brace: 0.6, mandible: 0.4, headTilt: 0.03, antNear: { base: 0.7, fun: 0.1, curl: -0.3 }, antFar: { base: 0.58, fun: 0.2, curl: -0.34 } } : { crouch: 2, lean: 0.8, mandible: 0.15, headTilt: -0.03 } });
    }

    // hero push at right-centre: L presses R; R is shoved back at 20.2 then recovers and bites again
    const shove = smoothstep(20.05, 20.45, t) * (1 - smoothstep(20.65, 21.15, t));
    const cx = 1150;
    const push = Math.sin(TAU * 2.3 * t) * 4;
    const xR = cx + 46 + push * 0.4 + shove * 26;
    const xL = cx - 46 + push;
    rig.strikeL.draw(ctx, { x: xL, groundY: 742, scale: 1.72, dir: 1, t, dist: (60 + (t - t0) * 34) / 1.72, quality: 0, bodyHeight: 33 * 1.72, pose: fightPose(t, 0.2, 1.1), shadow: true });
    const recoilPose = Object.assign(fightPose(t, 0.8, 0.6 + 0.5 * shove), { lean: -0.45 * shove, crouch: 4 - shove * 1.5, headTilt: -0.12 * shove });
    rig.strikeR.draw(ctx, { x: xR, groundY: 752, scale: 1.72, dir: -1, t, dist: (70 + (t - t0) * 34 + shove * 14) / 1.72, quality: 0, bodyHeight: 33 * 1.72, pose: recoilPose, shadow: true });

    // ---------- fallen worker rights itself and walks back into the fight ----------
    const fx = lerp(700, 800, clamp((t - 19.9) / 1.8, 0, 1));
    const fy = 784, fs = 1.62;
    const rise = smoothstep(19.45, 20.25, t);
    const angle = (1 - rise) * 1.32;
    ctx.save();
    // ground shadow of the fallen/rising worker
    ctx.save();
    ctx.translate(fx, fy + 3); ctx.scale(1, 0.28);
    const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 70 * fs / 1.6);
    sg.addColorStop(0, 'rgba(8,12,10,0.42)'); sg.addColorStop(1, 'rgba(8,12,10,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, 70 * fs / 1.6, 0, TAU); ctx.fill();
    ctx.restore();
    // tarsus anchored near the body; rotate around a point on the ground
    ctx.translate(fx, fy);
    ctx.rotate(angle);
    ctx.translate(0, 0);
    const walking = t > 20.25;
    const stride = walking ? (t - 20.25) * 70 : 0;
    const struggle = 1 - rise;
    const pose = {
      crouch: 3 + struggle * 4, lean: 0.35 * rise, brace: struggle * 0.2,
      mandible: 0.35 + 0.35 * rise + 0.12 * Math.sin(TAU * 3 * t),
      headTilt: 0.1 * struggle,
      bob: struggle ? Math.sin(TAU * 3.2 * t) * 1.6 : undefined,
      antNear: { base: 0.85 - 0.2 * rise, fun: 0.1 + 0.15 * Math.sin(TAU * 3.6 * t), curl: -0.3 },
      antFar: { base: 0.7, fun: 0.2 * Math.sin(TAU * 3.1 * t + 1), curl: -0.34 },
    };
    rig.fallen.draw(ctx, { x: 0, groundY: 0, scale: fs, dir: 1, t, dist: stride, quality: 0, bodyHeight: 33 * fs, shadow: false, pose, walk: struggle ? 0 : 1 });
    // dust smears around the struggle
    if (struggle > 0.05) {
      for (let i = 0; i < 5; i++) {
        const p = ((t * 1.1 + i * 0.2) % 1);
        ctx.fillStyle = `rgba(245,223,172,${0.24 * struggle * (1 - p)})`;
        ctx.beginPath(); ctx.arc(-30 + i * 18 + p * 20, -14 - p * 26, 8 + p * 16, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();

    drawDust(ctx, t, 5, 1150, 760, 200, 0.12);
    drawMotes(ctx, t, 14);
    ctx.restore();
  }
  return { id: 'S05', draw, summary: () => tracker.summary() };
}

// ---------- S06 ----------
function buildS06() {
  const tracker = new DetailTracker('S06-extermination');
  const env = { createCanvas: require('@napi-rs/canvas').createCanvas, tracker };
  const pav = buildPavement(env, { seed: 'm01-s06-dry', wet: false, sunX: 430, crack: CRACK, landmark: [900, 848, 78, 46] });
  const rig = {
    f1a: new AntRig(601), f1b: new AntRig(602), f2a: new AntRig(603), f2b: new AntRig(604),
    f3a: new AntRig(605), f3b: new AntRig(606), f4a: new AntRig(607), f4b: new AntRig(608),
    carry1: new AntRig(611), carry2: new AntRig(612),
    col: [613, 614, 615, 616, 617, 618].map((s) => new AntRig(s)),
  };
  const t0 = 22.42, t1 = 30.0;
  // body heap members (static positions around the landmark pebble)
  // Staggered body heap: 12 fallen workers spread over three depth rows so the heap reads as
  // separate bodies, never one dark blob (FIXES item 2).
  // Row-staggered heap: 3 depth rows, minPitch-safe x spacing inside every row (FIXES item 2).
  const heap = [
    [-165, 0, 1.28, 0.15, 2, 0], [-55, 0, 1.3, 0.5, 3, 0], [55, 0, 1.26, -0.25, 1, 0], [165, 0, 1.24, -0.15, 0, 0],
    [-170, 28, 1.2, -0.4, 1, 1], [-60, 28, 1.18, 0.1, 2, 1], [50, 28, 1.16, 0.35, 2, 1], [160, 28, 1.14, 0.6, 1, 1],
    [-165, 56, 1.06, 0.3, 1, 2], [-55, 56, 1.08, -0.5, 2, 2], [55, 56, 1.04, 0.2, 1, 2], [165, 56, 1.02, -0.1, 0, 2],
  ];
  function drawHeap(ctx, t, cx, cy, growth) {
    const active = Math.min(heap.length, Math.ceil(heap.length * growth));
    for (let i = 0; i < active; i++) {
      const [dx, dy, s, rot, marks] = heap[i];
      ctx.save(); ctx.translate(cx + dx, cy + dy + 10 * (1 - growth + 0.1)); ctx.scale(s * 2.05, s * 2.05);
      drawFallenWorkerSmall(ctx, { rot, marks }, 1);
      ctx.restore();
    }
  }
  function draw(ctx, t) {
    ctx.save();
    // slow tracking shot along the front line (keeps world continuous, actors attached to world coords)
    const pan = easeInOut(clamp((t - t0) / (t1 - t0)));
    ctx.translate(lerp(46, -46, pan), 0);
    ctx.drawImage(pav.layer, -70, -36, W + 140, H + 72);

    const heapCx = 870, heapCy = 806;

    // fighting pairs spread across the line
    drawPair(ctx, t, rig.f1a, rig.f1b, 1380, 710, 1.12, 0.2, { intensity: 1.0 });
    drawPair(ctx, t, rig.f2a, rig.f2b, 1620, 782, 1.0, 1.1, { intensity: 0.9 });
    drawPair(ctx, t, rig.f3a, rig.f3b, 910, 858, 1.06, 0.7, { intensity: 0.9 });
    drawPair(ctx, t, rig.f4a, rig.f4b, 640, 716, 0.86, 1.9, { intensity: 0.75 });

    // supply / corpse-return columns crossing the depth planes
    const cols = [
      { x0: 180, y: 792, s: 0.82, v: 34, dir: 1, carry: null },
      { x0: 1520, y: 800, s: 0.86, v: -30, dir: -1, carry: { type: 'husk' } },
      { x0: 420, y: 700, s: 0.66, v: 26, dir: 1, carry: { type: 'husk' } },
      { x0: 1320, y: 690, s: 0.64, v: -24, dir: -1, carry: null },
      { x0: 1780, y: 836, s: 0.78, v: -36, dir: -1, carry: null },
      { x0: 60, y: 842, s: 0.78, v: 32, dir: 1, carry: null },
    ];
    cols.forEach((c, i) => {
      const x = c.x0 + c.v * (t - t0);
      if (x < -80 || x > 2000) return;
      const d = (Math.abs(c.v) * (t - t0) + 30) / c.s;
      rig.col[i].draw(ctx, { x, groundY: c.y, scale: c.s, dir: c.dir, t, dist: d, quality: 2, shadow: true, carry: c.carry,
        pose: { crouch: 2, mandible: 0.2 } });
    });

    // body heap (grows as carriers deliver twice)
    const growth1 = smoothstep(25.15, 25.7, t);
    const growth2 = smoothstep(27.65, 28.15, t);
    const growth = 0.62 + 0.2 * growth1 + 0.18 * growth2;
    drawHeap(ctx, t, heapCx, heapCy - 26, growth);
    // fine dust over the heap
    drawDust(ctx, t, 4, heapCx, heapCy, 210, 0.07);

    // carrier 1: arrives from the right carrying a fallen nestmate, deposits at ~25.3, turns back
    {
      const arrive = clamp((t - 22.42) / 2.7, 0, 1);
      const back = smoothstep(25.55, 26.1, t);
      const x = back > 0 ? lerp(heapCx + 96, heapCx + 520, back) : lerp(1500, heapCx + 96, easeOutCubic(arrive));
      const dir = back > 0.15 ? 1 : -1;
      const carrying = t < 25.35;
      const d = (Math.abs(x - 1500) + 20) / 1.5;
      const deposit = smoothstep(25.15, 25.35, t);
      rig.carry1.draw(ctx, { x, groundY: 786, scale: 1.5, dir, t, dist: back > 0.1 ? ((x - (heapCx + 96)) + 10) / 1.5 : d, quality: back > 0.1 ? 1 : 0, bodyHeight: 33 * 1.5,
        carry: carrying ? { type: 'worker', marks: 2, rot: 0.15 } : null,
        pose: carrying ? { crouch: 4 + 2 * deposit, mandible: 0.35 + 0.4 * deposit, headTilt: 0.16 * deposit, antNear: { base: 0.8, fun: 0.1, curl: -0.3 }, antFar: { base: 0.66, fun: 0.16, curl: -0.32 } }
          : { crouch: 2, lean: 0.6, mandible: 0.18, headTilt: -0.03, antNear: { base: 1.05, fun: 0.1, curl: -0.34 }, antFar: { base: 0.9, fun: 0.16, curl: -0.36 } },
        shadow: true });
    }
    // carrier 2: arrives from the left, deposits at ~27.8, turns back
    {
      const x = lerp(150, heapCx - 96, easeOutCubic(clamp((t - 22.42) / 5.1, 0, 1)));
      const back = smoothstep(28.05, 28.8, t);
      const xb = lerp(heapCx - 96, heapCx - 560, back);
      const xx = back > 0 ? xb : x;
      const carrying = t < 27.85;
      const deposit = smoothstep(27.65, 27.85, t);
      rig.carry2.draw(ctx, { x: xx, groundY: 772, scale: 1.42, dir: back > 0.12 ? -1 : 1, t, dist: (Math.abs(xx - 150) + 20) / 1.42, quality: 0, bodyHeight: 33 * 1.42,
        carry: carrying ? { type: 'worker', marks: 1, rot: -0.1 } : null,
        pose: carrying ? { crouch: 4 + 2 * deposit, mandible: 0.35 + 0.4 * deposit, headTilt: 0.16 * deposit, antNear: { base: 0.8, fun: 0.1, curl: -0.3 }, antFar: { base: 0.66, fun: 0.16, curl: -0.32 } }
          : { crouch: 2, lean: 0.6, mandible: 0.18, headTilt: -0.03, antNear: { base: 1.05, fun: 0.1, curl: -0.34 }, antFar: { base: 0.9, fun: 0.16, curl: -0.36 } },
        shadow: true });
    }
    // extra carriers walking in the background (arrive with future casualties, stay visible)
    drawMotes(ctx, t, 16);
    ctx.fillStyle = `rgba(255,196,100,${0.025 + 0.02 * Math.sin(TAU * 0.18 * t)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  return {
    id: 'S06', draw, summary: () => tracker.summary(),
    // QA crowd-overlap sample: heap bodies (row 0..2) + walking columns, in design coordinates
    crowdAt(t) {
      const pan = easeInOut(clamp((t - t0) / (t1 - t0)));
      const ox = lerp(46, -46, pan);
      const growth = 0.62 + 0.2 * smoothstep(25.15, 25.7, t) + 0.18 * smoothstep(27.65, 28.15, t);
      const active = Math.min(heap.length, Math.ceil(heap.length * growth));
      const pts = [];
      for (let i = 0; i < active; i++) pts.push({ x: ox + 870 + heap[i][0], y: 780 + heap[i][1], s: heap[i][2], row: heap[i][5] });
      const cSpan = t - t0;
      for (const c of cols) {
        const x = c.x0 + c.v * cSpan;
        if (x < -80 || x > 2000) continue;
        pts.push({ x: ox + x, y: c.y, s: c.s, row: 10 + Math.round(c.y) });
      }
      return pts;
    },
  };
}

// ---------- S07 ----------
function buildS07() {
  const tracker = new DetailTracker('S07-worldwar');
  const env = { createCanvas: require('@napi-rs/canvas').createCanvas, tracker };
  const pav = buildPavement(env, { seed: 'm01-s07-dry', wet: false, sunX: 380, crack: CRACK, landmark: [640, 806, 86, 52] });
  const pairs = [
    [960, 780, 1.16, 0], [1180, 742, 1.0, 1.2], [760, 736, 0.98, 2.2], [1400, 810, 1.06, 0.6],
    [1600, 756, 0.88, 1.7], [560, 836, 0.94, 0.3], [1780, 818, 0.82, 2.6], [380, 760, 0.76, 1.1],
    [1280, 700, 0.7, 0.8], [880, 694, 0.66, 1.9], [1520, 700, 0.64, 2.4], [600, 700, 0.62, 0.5],
  ];
  const rigs = pairs.map((p, i) => [new AntRig(700 + i * 2), new AntRig(701 + i * 2)]);
  const columns = [
    [140, 748, 0.8, 1, 80], [150, 786, 0.74, 1, 74], [1560, 772, 0.84, -1, 86], [1570, 806, 0.72, -1, 78],
    [120, 806, 0.68, 1, 64], [1720, 742, 0.66, -1, 66],
  ];
  const colRigs = columns.map((c, i) => new AntRig(760 + i));
  const t0 = 30.0, t1 = 32.9;
  function draw(ctx, t) {
    ctx.save();
    // slow crane back: the whole front line in one wide breath
    const u = easeInOut(clamp((t - t0) / (t1 - t0)));
    const z = lerp(1.05, 1.0, u);
    ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560 - 16 * u);
    ctx.drawImage(pav.layer, 0, 0, W, H);
    // depth rows of fighting pairs
    pairs.forEach((p, i) => {
      drawPair(ctx, t, rigs[i][0], rigs[i][1], p[0], p[1], p[2], p[3], { intensity: p[2] > 0.9 ? 1 : 0.8 });
    });
    // converging columns from both edges (stay inside frame)
    columns.forEach((c, i) => {
      const x = c[0] + c[3] * c[4] * (t - t0);
      const d = (c[4] * (t - t0) + 30) / c[2];
      colRigs[i].draw(ctx, { x, groundY: c[1], scale: c[2], dir: c[3], t, dist: d, quality: 2, shadow: true, pose: { crouch: 2, lean: 0.5, mandible: 0.2 } });
    });
    // dust haze across the battlefield
    drawDust(ctx, t, 6, 960, 800, 640, 0.06);
    drawMotes(ctx, t, 18);
    // warm backlight breath
    const g = ctx.createRadialGradient(360, 520, 60, 360, 520, 1200);
    g.addColorStop(0, `rgba(255,214,140,${0.20 + 0.05 * Math.sin(TAU * 0.25 * t)})`);
    g.addColorStop(0.5, 'rgba(255,188,83,0.06)'); g.addColorStop(1, 'rgba(255,188,83,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  return {
    id: 'S07', draw, summary: () => tracker.summary(),
    // QA crowd-overlap sample: one footprint per fighting pair (a locked pair is 2 ants wide)
    crowdAt() {
      return pairs.map((p) => ({ x: p[0], y: p[1], s: p[2] * 1.6, row: Math.round(p[1]) }));
    },
  };
}

module.exports = { buildS04, buildS05, buildS06, buildS07, drawPair, drawDust, drawMotes, CRACK };
