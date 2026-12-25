'use strict';
// Shared garden swarm march (M04 S46 and the M04->M05 hand-off at 240.0-241.7 s).
// Four depth layers, every worker in a layer shares its layer speed so spacing never collapses.
// The motion is a pure function of absolute time t so S46 and the M05 opening continue exactly.
const { PAL, rgba } = require('./palette');
const { clamp, lerp, smoothstep, easeInOut, TAU, makeRng } = require('../engine/util');
const { makeGrainTile } = require('../engine/draw');
const { minPitch } = require('../engine/crowd');
const { registerFonts } = require('../engine/draw');
const { AntRig } = require('../rig/ant');
const art3 = require('./m03art');
const { createCanvas } = require('@napi-rs/canvas');

const W = 1920, H = 1080;
const SWARM_START = 236.0;
const SPAN = 3000;

// Four depth planes: far (small, slow, dark) to near (large, faster). Counts total 46 workers.
const ROWS = [
  { name: 'far', y: 792, s: 0.92, count: 12, v: 42, off: 0 },
  { name: 'mid-far', y: 820, s: 1.04, count: 11, v: 48, off: 180 },
  { name: 'mid-near', y: 852, s: 1.18, count: 12, v: 54, off: 60 },
  { name: 'near', y: 892, s: 1.36, count: 11, v: 60, off: 240 },
];

function buildSwarm(env) {
  registerFonts();
  const tracker = env.tracker;
  const world = art3.buildGarden({ createCanvas, tracker }, { seed: 'm04-g5', groundY: 800, grainSeed: 111 });
  tracker.add('fg', 'swarm_workers', ROWS.reduce((n, r) => n + r.count, 0));
  tracker.add('fg', 'dust_puffs', 14);
  const rng = makeRng('m04-s46');
  const workers = [];
  ROWS.forEach((row, ri) => {
    const pitch = Math.max(minPitch(row.s), SPAN / Math.max(1, row.count));
    for (let i = 0; i < row.count; i++) {
      const s = row.s * rng.range(0.96, 1.04);
      workers.push({
        rig: new AntRig(4500 + ri * 40 + i), row: ri, y: row.y + rng.range(-3, 3), s,
        pitch, off: row.off + i * pitch + rng.range(-8, 8), v: row.v, ph: rng.range(0, 1),
      });
    }
  });
  // draw far rows first, near rows last
  workers.sort((a, b) => a.row - b.row);
  const dust = Array.from({ length: 14 }, (_, i) => ({ y: 792 + (i % 4) * 26, ph: rng.range(0, 1), r: rng.range(7, 14), row: i % 4 }));

  function draw(ctx, t, opt = {}) {
    const alpha = opt.alpha === undefined ? 1 : opt.alpha;
    if (alpha <= 0.004) return;
    // slow pull-back during S46; after 240.0 the camera stays at the S46 exit framing (1.02)
    const u = clamp((t - SWARM_START) / 4, 0, 1);
    const z = 1.12 - 0.10 * u;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(960, 620); ctx.scale(z, z); ctx.translate(-960, -620);
    ctx.drawImage(world.layer, 0, 0, W, H);
    // depth haze between planes keeps layers readable
    for (const d of dust) {
      const row = ROWS[d.row];
      const dx = ((d.ph * SPAN + (t - SWARM_START) * (row.v * 0.9)) % (SPAN + 200)) - 300;
      ctx.fillStyle = rgba('#E8D2A6', 0.16 + 0.08 * Math.sin(TAU * 1.1 * t + d.ph * 7));
      ctx.beginPath(); ctx.arc(dx, row.y + 4, d.r * (0.75 + row.s * 0.3), 0, TAU); ctx.fill();
    }
    for (const w of workers) {
      const x = ((w.off + (t - SWARM_START) * w.v) % SPAN) - 280;
      const fadeEdge = Math.min(smoothstep(-280, -180, x), 1 - smoothstep(W - 80, W, x));
      if (fadeEdge <= 0.01) continue;
      ctx.save(); ctx.globalAlpha = alpha * (0.72 + 0.28 * (w.row / 3));
      w.rig.draw(ctx, { x, groundY: w.y, scale: w.s, dir: 1, t, dist: (t - SWARM_START) * w.v / w.s + w.ph * 30, quality: 0, bodyHeight: 33 * w.s, shadow: true, walk: true,
        pose: { crouch: 2, lean: 0.34, mandible: 0.14, antNear: { base: 1.04, fun: 0.17, curl: -0.3 }, antFar: { base: 0.9, fun: 0.23, curl: -0.34 } } });
      ctx.restore();
    }
    // no extra motes here: the garden layer and dust carry the air
    ctx.restore();
  }
  function crowdAt(t) {
    const pts = [];
    for (const w of workers) {
      const x = ((w.off + (t - SWARM_START) * w.v) % SPAN) - 280;
      if (x < -120 || x > W + 120) continue;
      pts.push({ x, y: w.y, s: w.s, row: w.row });
    }
    return pts;
  }
  return { layer: world.layer, drawer: { draw }, workers, rows: ROWS, draw, crowdAt, tracker, span: SPAN };
}

module.exports = { buildSwarm, ROWS, SPAN, SWARM_START };
