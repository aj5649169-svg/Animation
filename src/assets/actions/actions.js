'use strict';
// Action assets: pose + motion states driven by absolute time and settings.
// Every action calls the shared worker rig (character assets) and returns visible detail families.
const { defineAsset, drawAsset } = require('../registry');
const { workerRender } = require('../characters/characters');
const { PAL, rgba, mix } = require('../../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeOutCubic, TAU, makeRng } = require('../../engine/util');

const I = (o, k, d) => (o[k] === undefined ? d : o[k]);

function cycleP(o, period = 6) {
  if (typeof o.duration === 'number' && o.duration > 0) return clamp(((o.t || 0) - (o.t0 || 0)) / o.duration, 0, 1);
  const p = (((o.t || 0) % period) + period) % period / period;
  return p;
}
const POSE = {
  idle: (t, ph) => ({ crouch: 1.8, lean: 0.12, mandible: 0.12, headTilt: 0.03 * Math.sin(TAU * 0.4 * t + ph), antNear: { base: 1.05 + 0.1 * Math.sin(TAU * 0.5 * t + ph), fun: 0.16 + 0.2 * Math.sin(TAU * 0.8 * t + ph + 0.6), curl: -0.3 }, antFar: { base: 0.9 + 0.08 * Math.sin(TAU * 0.45 * t + ph + 1.3), fun: 0.2 + 0.18 * Math.sin(TAU * 0.75 * t + ph + 1.1), curl: -0.34 } }),
  walk: (t, ph) => ({ crouch: 2, lean: 0.34, mandible: 0.14, headTilt: 0.03 * Math.sin(TAU * 1.3 * t + ph), antNear: { base: 1.04 + 0.07 * Math.sin(TAU * 1.6 * t + ph), fun: 0.17 + 0.06 * Math.sin(TAU * 2.1 * t + ph), curl: -0.3 }, antFar: { base: 0.9 + 0.06 * Math.sin(TAU * 1.5 * t + ph + 0.7), fun: 0.23, curl: -0.34 } }),
  run: (t, ph) => ({ crouch: 3.2, lean: 0.52, mandible: 0.2, headTilt: 0, antNear: { base: 0.92, fun: 0.06, curl: -0.24 }, antFar: { base: 0.8, fun: 0.12, curl: -0.28 } }),
  fight: (t, ph) => { const s = Math.sin(TAU * 2.1 * t + ph); return { crouch: 3.4, lean: 0.4 + 0.06 * s, brace: 0.55, mandible: 0.78 + 0.14 * s, headTilt: -0.04 + 0.04 * s, antNear: { base: 1.3 + 0.12 * s, fun: 0.14 + 0.08 * s, curl: -0.44 }, antFar: { base: 1.2 + 0.1 * s, fun: 0.18, curl: -0.4 } }; },
  brace: (t, ph) => ({ crouch: 4, lean: 0.3, brace: 0.85, mandible: 0.34 + 0.12 * Math.sin(TAU * 1.8 * t + ph), headTilt: 0.03, antNear: { base: 0.7, fun: 0.05, curl: -0.22 }, antFar: { base: 0.58, fun: 0.12, curl: -0.26 } }),
  tap: (t, ph) => { const s = Math.sin(TAU * 2.4 * t + ph); return { crouch: 2.4, lean: 0.22, brace: 0.22, mandible: 0.1, headTilt: 0.04 + 0.03 * s, antNear: { base: 0.78 + 0.05 * s, fun: 0.03 + 0.1 * s, curl: -0.18 }, antFar: { base: 0.66 + 0.05 * Math.sin(TAU * 2.1 * t + ph + 0.5), fun: 0.1 + 0.1 * s, curl: -0.22 } }; },
};

function actor(ctx, o, pose, x, groundY, dir, extra = {}) {
  return workerRender(ctx, { ...o, x, groundY, dir, pose, ...extra }, o.variant || 'argentine');
}

/* ---------- single-worker actions ---------- */
defineAsset({
  id: 'action.idle', name: 'Idle (antenna sweep)', type: 'action',
  description: 'Worker stands with planted feet, breathing bob, independent antenna sweeps and a slow head tilt.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 'seed', 'duration'],
  example: "drawAsset(ctx, 'action.idle', { x: 960, groundY: 800, scale: 2.6, dir: 1, t, seed: 4 })",
  exampleOpts: { x: 960, groundY: 800, scale: 2.6, dir: 1, seed: 4 },
  usedBy: ['S23', 'S47', 'S50', 'S56', 'S60', 'S61', 'S63', 'S64', 'S66', 'S72'],
  render: (ctx, o) => actor(ctx, o, POSE.idle(o.t || 0, o.seed || 1), I(o, 'x', 960), I(o, 'groundY', 800), I(o, 'dir', 1), { walk: 0.2 }),
});
defineAsset({
  id: 'action.walk', name: 'Walk', type: 'action',
  description: 'Tripod-gait walk with planted feet, constant heading, stride scaled by speed; distance is derived from absolute time so chunks join.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'speed', 'seed', 'duration', 'startX', 'endX'],
  example: "drawAsset(ctx, 'action.walk', { x: 700, groundY: 800, scale: 2.6, dir: 1, t, t0: 0, t1: 4, startX: 500, endX: 1200 })",
  exampleOpts: { groundY: 800, scale: 2.6, dir: 1, startX: 420, endX: 1480, t0: 0, t1: 5 },
  usedBy: ['S02', 'S05', 'S11', 'S15', 'S21', 'S23', 'S24', 'S31', 'S33', 'S41', 'S46', 'S50', 'S51', 'S52', 'S54', 'S58', 'S65', 'S81', 'S96', 'S97', 'S98', 'S99', 'S100', 'S101'],
  render: (ctx, o) => {
    const scale = I(o, 'scale', 2.4), t = o.t || 0;
    let x = I(o, 'x', 960), dist = o.dist;
    if (o.startX !== undefined && o.endX !== undefined) {
      const p = cycleP(o, 5); x = lerp(o.startX, o.endX, easeInOut(p));
      dist = Math.abs(x - o.startX) / scale * 1.4;
    } else if (dist === undefined) dist = (o.speed || 90) * t * 1.4;
    return actor(ctx, o, POSE.walk(t, o.seed || 1), x, I(o, 'groundY', 800), I(o, 'dir', 1), { walk: 1, dist });
  },
});
defineAsset({
  id: 'action.run', name: 'Run', type: 'action',
  description: 'Faster tripod run with a lower crouch, forward lean and quicker stride.',
  settings: ['groundY', 'scale', 'dir', 't', 't0', 't1', 'startX', 'endX', 'seed'],
  example: "drawAsset(ctx, 'action.run', { groundY: 800, scale: 2.4, dir: 1, t, t0: 0, t1: 3, startX: 300, endX: 1500 })",
  exampleOpts: { groundY: 800, scale: 2.4, dir: 1, startX: 420, endX: 1480, t0: 0, t1: 3 },
  usedBy: ['S78', 'S79', 'S113'],
  render: (ctx, o) => {
    const scale = I(o, 'scale', 2.4), p = cycleP(o, 3);
    const x = o.startX !== undefined ? lerp(o.startX, o.endX === undefined ? 1400 : o.endX, easeInOut(p)) : I(o, 'x', 960);
    const x0 = o.startX === undefined ? 600 : o.startX;
    return actor(ctx, o, POSE.run(o.t || 0, o.seed || 1), x, I(o, 'groundY', 800), I(o, 'dir', 1), { walk: 1, dist: Math.abs(x - x0) / scale * 1.9 });
  },
});
defineAsset({
  id: 'action.turn', name: 'Turn (foot placement before body rotation)', type: 'action',
  description: 'Worker stops, repositions feet, turns through a yaw squash to face the opposite way and walks off; never pops or flips abruptly.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'seed', 'turnAt'],
  example: "drawAsset(ctx, 'action.turn', { x: 960, groundY: 800, scale: 2.4, dir: 1, t, t0: 0, t1: 4, turnAt: 1.6 })",
  exampleOpts: { x: 960, groundY: 800, scale: 2.6, dir: 1, t0: 0, t1: 4, turnAt: 1.8 },
  usedBy: ['S21', 'S24', 'S33', 'S56', 'S84', 'S130'],
  render: (ctx, o) => {
    const t0 = o.t0 === undefined ? 0 : o.t0, t1 = o.t1 === undefined ? 4 : o.t1, t = o.t || 0;
    const turnAt = o.turnAt === undefined ? (t0 + t1) / 2 : o.turnAt;
    const turning = smoothstep(turnAt, turnAt + 0.9, t) * (1 - smoothstep(turnAt + 0.9, turnAt + 1.8, t));
    const yaw = Math.PI * easeInOut(clamp((t - turnAt) / 1.6, 0, 1));
    const facing = yaw < Math.PI / 2 ? 1 : -1;
    const sx = Math.max(0.18, Math.abs(Math.cos(yaw)));
    const x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.4);
    const walking = t < turnAt ? 1 : t > turnAt + 1.6 ? 1 : 0;
    const dist = (t < turnAt ? (t - t0) : (turnAt - t0) + Math.max(0, t - turnAt - 1.6)) * 70 * (facing === (yaw < Math.PI / 2 ? 1 : -1) ? 1 : 1);
    const walkDir = t < turnAt ? (o.dir === undefined ? 1 : o.dir) : (o.dir === undefined ? 1 : o.dir) * -1;
    ctx.save();
    ctx.translate(x, groundY); ctx.scale(sx, 1); ctx.translate(-x, -groundY);
    const out = actor(ctx, o, turning > 0.05 ? POSE.brace(t, o.seed || 1) : POSE.walk(t, o.seed || 1), x, groundY, walkDir, { walk: walking, dist: Math.max(0, dist) });
    ctx.restore();
    return out;
  },
});
defineAsset({
  id: 'action.carry', name: 'Carry (husk, egg, larva, sugar, worker)', type: 'action',
  description: 'Worker carries a load in its mandibles while walking; the load stays attached until a visible handoff. carry.type selects the object.',
  settings: ['groundY', 'scale', 'dir', 't', 't0', 't1', 'startX', 'endX', 'seed', 'carry', 'speed'],
  example: "drawAsset(ctx, 'action.carry', { groundY: 800, scale: 2.4, dir: 1, t, t0: 0, t1: 4, startX: 400, endX: 1300, carry: { type: 'husk' } })",
  exampleOpts: { groundY: 800, scale: 2.6, dir: 1, startX: 420, endX: 1480, t0: 0, t1: 5, carry: { type: 'husk' } },
  usedBy: ['S02', 'S06', 'S08', 'S09', 'S10', 'S44', 'S83', 'S84', 'S85', 'S88', 'S89', 'S90', 'S91', 'S92', 'S93', 'S94', 'S95', 'S103', 'S104'],
  render: (ctx, o) => {
    const scale = I(o, 'scale', 2.4);
    let x = I(o, 'x', 960), dist = o.dist;
    if (o.startX !== undefined) { const p = cycleP(o, 5); x = lerp(o.startX, o.endX === undefined ? 1300 : o.endX, easeInOut(p)); dist = Math.abs(x - o.startX) / scale * 1.4; }
    else if (dist === undefined) dist = (o.speed || 80) * (o.t || 0) * 1.4;
    return actor(ctx, o, POSE.walk(o.t || 0, o.seed || 1), x, I(o, 'groundY', 800), I(o, 'dir', 1), { walk: 1, dist, carry: o.carry || { type: 'husk' } });
  },
});
defineAsset({
  id: 'action.bite', name: 'Bite / lunge', type: 'action',
  description: 'Worker rears, opens both mandibles, lunges forward and snaps them shut on a target point, then pulls back; progress driven.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'seed', 'reach'],
  example: "drawAsset(ctx, 'action.bite', { x: 760, groundY: 800, scale: 2.6, dir: 1, t, t0: 0, t1: 3 })",
  exampleOpts: { x: 760, groundY: 800, scale: 2.6, dir: 1, t0: 0, t1: 3 },
  usedBy: ['S64', 'S78', 'S79', 'S80', 'S81', 'S89', 'S100', 'S102'],
  render: (ctx, o) => {
    const p = cycleP(o, 3), lunge = Math.sin(Math.PI * clamp((p - 0.15) / 0.55, 0, 1));
    const snap = smoothstep(0.55, 0.68, p) * (1 - smoothstep(0.8, 0.95, p));
    const mandible = clamp(lunge * 0.95 * (1 - snap * 0.9));
    const x = I(o, 'x', 960) + (I(o, 'dir', 1) * (o.reach || 26) * lunge);
    return actor(ctx, o, { crouch: 2.4 - lunge * 1.2, lean: 0.24 + lunge * 0.3, pitch: -0.06 * lunge, brace: 0.25, mandible, headTilt: -0.05 * lunge, antNear: { base: 1.2 + 0.2 * lunge, fun: 0.1 + 0.12 * lunge, curl: -0.4 }, antFar: { base: 1.08, fun: 0.16, curl: -0.36 } },
      x, I(o, 'groundY', 800), I(o, 'dir', 1), { walk: 0, dist: 10 });
  },
});
defineAsset({
  id: 'action.recoil', name: 'Recoil and recovery', type: 'action',
  description: 'Worker is shoved backwards, braces on its rear legs, then recovers its stance without vanishing.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'seed', 'push'],
  example: "drawAsset(ctx, 'action.recoil', { x: 1000, groundY: 800, scale: 2.6, dir: 1, t, t0: 0, t1: 3 })",
  exampleOpts: { x: 1000, groundY: 800, scale: 2.6, dir: 1, t0: 0, t1: 3 },
  usedBy: ['S05', 'S102', 'S129', 'S131'],
  render: (ctx, o) => {
    const p = cycleP(o, 3);
    const hit = p < 0.32 ? easeOutCubic(p / 0.32) : 1 - smoothstep(0.32, 0.85, p);
    const dx = -(I(o, 'dir', 1)) * (o.push || 46) * hit;
    const pose = hit > 0.3 ? { crouch: 5, lean: -0.18, brace: 0.8, pitch: 0.08 * hit, mandible: 0.35, antNear: { base: 1.35, fun: 0.3, curl: -0.5 }, antFar: { base: 1.2, fun: 0.34, curl: -0.46 } } : POSE.brace(o.t || 0, o.seed || 1);
    return actor(ctx, o, pose, I(o, 'x', 960) + dx, I(o, 'groundY', 800), I(o, 'dir', 1), { walk: 0.2, dist: 12 });
  },
});
defineAsset({
  id: 'action.fall', name: 'Fall (topple and stay)', type: 'action',
  description: 'Worker loses footing, topples sideways around its feet, kicks briefly and stays on the ground as a fallen worker (never vanishes).',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'seed', 'marks'],
  example: "drawAsset(ctx, 'action.fall', { x: 900, groundY: 800, scale: 2.5, dir: 1, t, t0: 0, t1: 3 })",
  exampleOpts: { x: 900, groundY: 800, scale: 2.6, dir: 1, t0: 0, t1: 3 },
  usedBy: ['S16', 'S22', 'S32', 'S81', 'S93', 'S94', 'S96', 'S102'],
  render: (ctx, o) => {
    const p = cycleP(o, 4), tp = clamp((p - 0.25) / 0.35, 0, 1);
    const x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.5), dir = I(o, 'dir', 1);
    if (tp < 1) {
      const e = easeInOut(tp);
      ctx.save(); ctx.translate(x + dir * 26 * e, groundY); ctx.rotate(-dir * 1.25 * e + dir * 0.15 * e * Math.sin(TAU * 2 * e)); ctx.translate(-x, -groundY);
      const out = actor(ctx, o, { crouch: 4 + 6 * e, lean: 0.2 - 0.5 * e, pitch: -0.1 * e, mandible: 0.3, brace: 0.6 * e, antNear: { base: 1.2, fun: 0.4, curl: -0.5 }, antFar: { base: 1.1, fun: 0.4, curl: -0.5 } }, x, groundY, dir, { walk: 0, dist: 16 });
      ctx.restore(); return out;
    }
    ctx.save(); ctx.globalAlpha *= 0.55;
    const out = drawAsset(ctx, 'character.fallen', { x: x + dir * 30, y: groundY - 12, scale: scale * 0.86, rot: dir * 0.12, marks: o.marks || 1 });
    ctx.restore(); return out;
  },
});
defineAsset({
  id: 'action.recover', name: 'Recover (fallen worker rights itself)', type: 'action',
  description: 'Fallen worker rolls upright, braces its legs and steps back into a stance; no character disappears.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'seed'],
  example: "drawAsset(ctx, 'action.recover', { x: 900, groundY: 800, scale: 2.5, dir: 1, t, t0: 0, t1: 3 })",
  exampleOpts: { x: 900, groundY: 800, scale: 2.6, dir: 1, t0: 0, t1: 3 },
  usedBy: ['S05', 'S102'],
  render: (ctx, o) => {
    const p = cycleP(o, 4), tp = clamp((p - 0.15) / 0.6, 0, 1), e = easeInOut(tp);
    const x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.5), dir = I(o, 'dir', 1);
    if (tp < 1) {
      ctx.save(); ctx.translate(x, groundY); ctx.rotate(-dir * 1.1 * (1 - e) * (1 - e)); ctx.translate(-x, -groundY);
      const out = actor(ctx, o, { crouch: 2 + 5 * (1 - e), lean: 0.25 + 0.2 * (1 - e), mandible: 0.3, brace: 0.5 * (1 - e), antNear: { base: 1.15, fun: 0.2 + 0.2 * (1 - e), curl: -0.3 }, antFar: { base: 1.0, fun: 0.24, curl: -0.34 } }, x, groundY, dir, { walk: 0.3, dist: 14 });
      ctx.restore(); return out;
    }
    return actor(ctx, o, POSE.idle(o.t || 0, o.seed || 1), x, groundY, dir, { walk: 0.2 });
  },
});

/* ---------- pair / group / crowd actions ---------- */
function twoAnts(ctx, o, opts) {
  const x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.4), t = o.t || 0;
  const s = o.seed || 1;
  return opts(x, groundY, scale, t, s);
}
defineAsset({
  id: 'action.antennaTap', name: 'Antenna tap', type: 'action',
  description: 'Two workers face each other and tap antennae; contact ring pulses cyan only as an explanatory overlay; no mandibles open.',
  settings: ['dir', 'x', 'groundY', 'scale', 't', 't0', 't1', 'seed', 'gap', 'ring'],
  example: "drawAsset(ctx, 'action.antennaTap', { x: 960, groundY: 800, scale: 2.4, t, t0: 0, t1: 3, ring: true })",
  exampleOpts: { x: 960, groundY: 800, scale: 2.4, t0: 0, t1: 3, ring: true },
  usedBy: ['S18', 'S43', 'S53', 'S54', 'S55', 'S65', 'S66'],
  render: (ctx, o) => {
    const x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.4), t = o.t || 0;
    const gap = (I(o, 'gap', 72)) * scale / 2.4;
    const tap = 0.75 + 0.25 * Math.sin(TAU * 1.6 * t);
    const poseL = { crouch: 2.4, lean: 0.22, brace: 0.2, mandible: 0.08, headTilt: 0.04, antNear: { base: 0.7, fun: 0.02 + 0.06 * tap, curl: -0.16 }, antFar: { base: 0.6, fun: 0.1, curl: -0.2 } };
    const poseR = { crouch: 2.4, lean: 0.22, brace: 0.2, mandible: 0.08, headTilt: -0.04, antNear: { base: 0.7, fun: 0.02 + 0.06 * Math.sin(TAU * 1.6 * t + 0.8), curl: -0.16 }, antFar: { base: 0.6, fun: 0.1, curl: -0.2 } };
    actor(ctx, o, poseL, x - gap, groundY, 1, { walk: 0.2, dist: 14, seed: (o.seed || 1) });
    const out = actor(ctx, o, poseR, x + gap, groundY, -1, { walk: 0.2, dist: 14, seed: (o.seed || 1) + 7 });
    if (o.ring) {
      const r = (16 + 4 * Math.sin(TAU * 1.6 * t)) * scale / 2.4;
      ctx.save(); ctx.strokeStyle = rgba(PAL.overlayCyan, 0.85); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, groundY - 78 * scale / 2.4, r + 18, 0, TAU); ctx.stroke(); ctx.restore();
    }
    return out;
  },
});
defineAsset({
  id: 'action.meet', name: 'Meet (approach, tap, stay or pass)', type: 'action',
  description: 'Two workers walk in from opposite sides, stop, tap antennae and either stay side by side or pass; entry and exit states are continuous.',
  settings: ['dir', 'x', 'groundY', 'scale', 't', 't0', 't1', 'seed', 'pass', 'startGap'],
  example: "drawAsset(ctx, 'action.meet', { x: 960, groundY: 800, scale: 2.4, t, t0: 0, t1: 4, pass: false })",
  exampleOpts: { x: 960, groundY: 800, scale: 2.4, t0: 0, t1: 4, pass: true },
  usedBy: ['S43', 'S52', 'S54', 'S56', 'S65', 'S66', 'S80'],
  render: (ctx, o) => {
    const p = cycleP(o, 5), x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.4), t = o.t || 0;
    const gap0 = (I(o, 'startGap', 420)) * scale / 2.4, stopGap = 62 * scale / 2.4;
    const approach = easeInOut(clamp(p / 0.42, 0, 1));
    const passP = o.pass ? easeInOut(clamp((p - 0.72) / 0.28, 0, 1)) : 0;
    const gap = lerp(gap0, stopGap, approach) + passP * gap0 * 0.7;
    const atStop = approach > 0.98 && passP < 0.02;
    const dist = approach * 180;
    const pose = atStop ? { crouch: 2.4, lean: 0.22, brace: 0.2, mandible: 0.08, headTilt: 0.04, antNear: { base: 0.72, fun: 0.04 + 0.05 * Math.sin(TAU * 1.8 * t), curl: -0.18 }, antFar: { base: 0.6, fun: 0.1, curl: -0.22 } } : POSE.walk(t, o.seed || 1);
    const a = actor(ctx, o, pose, x - gap, groundY, 1, { walk: atStop ? 0.2 : 1, dist, seed: o.seed || 1 });
    actor(ctx, o, pose, x + gap, groundY, -1, { walk: atStop ? 0.2 : 1, dist, seed: (o.seed || 1) + 5 });
    if (atStop) { ctx.save(); ctx.strokeStyle = rgba(PAL.overlayCyan, 0.8); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(x, groundY - 74 * scale / 2.4, 26 * scale / 2.4, 0, TAU); ctx.stroke(); ctx.restore(); }
    return a;
  },
});
defineAsset({
  id: 'action.fight', name: 'Fight (mandible lock and shove)', type: 'action',
  description: 'Two workers lock mandibles, brace on six legs and shove in pulses; bodies never overlap and neither vanishes.',
  settings: ['dir', 'x', 'groundY', 'scale', 't', 't0', 't1', 'seed', 'gap'],
  example: "drawAsset(ctx, 'action.fight', { x: 960, groundY: 800, scale: 2.4, t, t0: 0, t1: 4 })",
  exampleOpts: { x: 960, groundY: 800, scale: 2.4, t0: 0, t1: 4 },
  usedBy: ['S03', 'S04', 'S06', 'S07', 'S12', 'S16', 'S20', 'S21', 'S76', 'S77', 'S78', 'S79', 'S80', 'S100'],
  render: (ctx, o) => {
    const x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.4), t = o.t || 0;
    const gap = (I(o, 'gap', 64)) * scale / 2.4 + 6 * Math.sin(TAU * 1.1 * t) * scale / 2.4;
    actor(ctx, o, POSE.fight(t, o.seed || 1), x - gap, groundY, 1, { dist: 18, seed: o.seed || 1 });
    const out = actor(ctx, o, POSE.fight(t, (o.seed || 1) + 2.3), x + gap, groundY, -1, { dist: 18, seed: (o.seed || 1) + 9 });
    return out;
  },
});
defineAsset({
  id: 'action.frontLine', name: 'Front line (two braced columns, three depth planes)', type: 'action',
  description: 'Two opposing columns meet at a border: staggered depths, clean spacing, braced front ranks and a CN/amber explanatory border line option.',
  settings: ['dir', 'x', 'y', 'groundY', 'scale', 't', 'seed', 'perSide', 'rows', 'accent', 'line'],
  example: "drawAsset(ctx, 'action.frontLine', { x: 960, groundY: 780, scale: 2.0, t, perSide: 6, rows: 3 })",
  exampleOpts: { x: 960, groundY: 800, scale: 1.8, t: 0.5, perSide: 5, rows: 3, line: true },
  usedBy: ['S06', 'S07', 'S15', 'S16', 'S20', 'S21', 'S22', 'S70', 'S73', 'S74', 'S76', 'S86', 'S90'],
  render: (ctx, o) => {
    const cx = I(o, 'x', 960), groundY = I(o, 'groundY', 790), scale = I(o, 'scale', 2.0), t = o.t || 0;
    const perSide = I(o, 'perSide', 5), rows = I(o, 'rows', 3), rng = makeRng(o.seed || 'frontline');
    if (o.line) {
      ctx.save(); ctx.strokeStyle = rgba(o.accent === 'amber' ? PAL.overlayAmber : PAL.overlayCyan, 0.8); ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 24;
      ctx.beginPath(); ctx.moveTo(cx, groundY - 170 * scale / 2); ctx.lineTo(cx, groundY + 6); ctx.stroke(); ctx.restore();
    }
    let out = null;
    for (let r = 0; r < rows; r++) {
      const depth = r / Math.max(1, rows - 1), yy = groundY - depth * 150, sc = scale * (1 - depth * 0.42);
      for (let i = 0; i < perSide; i++) {
        const off = (76 + i * 84 + rng.range(-6, 6)) * sc / 2 + (depth * 28);
        const leftY = yy + i * 22; // diagonal depth rows so bodies never stack
        for (const side of [-1, 1]) {
          const ph = rng.range(0, 6) + i;
          const pose = i < 2 ? POSE.brace(t, ph) : POSE.walk(t, ph);
          const x = cx + side * (off + 22 * sc / 2);
          const oo = { ...o, seed: (typeof o.seed === 'number' ? o.seed : 1) + i * 3 + r + (side + 1) * 17 };
          out = actor(ctx, oo, pose, x, leftY, side === -1 ? 1 : -1, { scale: sc, walk: i < 2 ? 0.25 : 1, dist: 30 + i * 8 + t * 24 });
        }
      }
    }
    return out;
  },
});
defineAsset({
  id: 'action.group', name: 'Group (column of workers)', type: 'action',
  description: 'A loose column of workers with seeded spacing, speeds and pauses in three depth planes; used for trails and processions.',
  settings: ['x', 'y', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'seed', 'count', 'spacing', 'rows', 'accent'],
  example: "drawAsset(ctx, 'action.group', { x: 960, groundY: 800, scale: 2.0, dir: 1, t, count: 8, rows: 3 })",
  exampleOpts: { x: 960, groundY: 800, scale: 1.9, dir: 1, t: 0.6, count: 8, rows: 3 },
  usedBy: ['S08', 'S21', 'S31', 'S33', 'S34', 'S35', 'S38', 'S39', 'S44', 'S46', 'S56', 'S74', 'S75', 'S81', 'S82', 'S83'],
  render: (ctx, o) => {
    const cx = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.0), t = o.t || 0;
    const count = I(o, 'count', 8), rows = I(o, 'rows', 3), spacing = I(o, 'spacing', 86), rng = makeRng(o.seed || 'group');
    let out = null;
    for (let r = 0; r < rows; r++) {
      const depth = r / Math.max(1, rows - 1), yy = groundY - depth * 130, sc = scale * (1 - depth * 0.4);
      const n = Math.max(1, Math.round(count / rows));
      for (let i = 0; i < n; i++) {
        const base = (i - (n - 1) / 2) * spacing * sc / 2 + rng.range(-8, 8);
        const x = cx + base + 18 * Math.sin(TAU * 0.4 * t + i + r) * sc / 2;
        out = actor(ctx, o, POSE.walk(t, i * 1.7 + r), x, yy + (i % 2) * 20, I(o, 'dir', 1), { scale: sc, walk: 1, dist: 24 + i * 12 + t * 46 + r * 7, seed: (o.seed || 1) + i + r * 5 });
      }
    }
    return out;
  },
});
defineAsset({
  id: 'action.swarm', name: 'Swarm (many workers, depth layers, dust)', type: 'action',
  description: 'Wide swarm with many workers in three depth planes, independent speeds and path offsets, occasional pauses and optional dust puffs.',
  settings: ['x', 'y', 'groundY', 'scale', 'dir', 't', 'seed', 'count', 'rows', 'spread', 'dust'],
  example: "drawAsset(ctx, 'action.swarm', { x: 960, groundY: 800, scale: 1.9, dir: 1, t, count: 30, rows: 4 })",
  exampleOpts: { x: 960, groundY: 800, scale: 1.7, dir: 1, t: 0.7, count: 36, rows: 4, dust: true },
  usedBy: ['S21', 'S46', 'S58', 'S59', 'S60', 'S77', 'S78', 'S86', 'S93', 'S94', 'S100'],
  render: (ctx, o) => {
    const cx = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 1.9), t = o.t || 0;
    const count = I(o, 'count', 30), rows = I(o, 'rows', 4), spread = I(o, 'spread', 640), rng = makeRng(o.seed || 'swarm');
    let out = null;
    for (let r = 0; r < rows; r++) {
      const depth = r / Math.max(1, rows - 1), yy = groundY - depth * 170, sc = scale * (1 - depth * 0.46);
      const n = Math.max(1, Math.round(count / rows));
      for (let i = 0; i < n; i++) {
        const seed = Math.floor(rng() * 1e6);
        const speed = 38 + rng() * 48;
        const fx = ((rng() * spread * 2 + t * speed * I(o, 'dir', 1)) % (spread * 2) + spread * 2) % (spread * 2);
        const x = cx + fx - spread + rng.range(-10, 10);
        const y = yy + rng.range(0, 26);
        const pause = 0.5 + 0.5 * Math.sin(TAU * 0.35 * t + seed);
        out = actor(ctx, { ...o, seed }, pause > 0.25 ? POSE.walk(t, seed) : POSE.idle(t, seed), x, y, I(o, 'dir', 1), { scale: sc, walk: pause, dist: t * speed / sc * 1.4 + rng() * 40 });
      }
    }
    if (o.dust) {
      ctx.save();
      for (let i = 0; i < 9; i++) {
        const dx = cx - spread + ((i * 173 + t * 40) % (spread * 2)), dy = groundY - 12 - (i % 3) * 22;
        const g = ctx.createRadialGradient(dx, dy, 2, dx, dy, 44);
        g.addColorStop(0, 'rgba(201,167,107,0.22)'); g.addColorStop(1, 'rgba(201,167,107,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dx, dy, 44, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    return out;
  },
});
defineAsset({
  id: 'action.merge', name: 'Merge (two groups combine)', type: 'action',
  description: 'Two worker groups walk toward each other and combine into one column without fighting; used for cooperating colonies and supply lines.',
  settings: ['dir', 'x', 'groundY', 'scale', 't', 't0', 't1', 'seed', 'perGroup'],
  example: "drawAsset(ctx, 'action.merge', { x: 960, groundY: 800, scale: 2.0, t, t0: 0, t1: 5 })",
  exampleOpts: { x: 960, groundY: 800, scale: 1.9, t0: 0, t1: 5, perGroup: 4 },
  usedBy: ['S34', 'S56', 'S58', 'S66', 'S73'],
  render: (ctx, o) => {
    const p = cycleP(o, 6), cx = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.0), t = o.t || 0;
    const n = I(o, 'perGroup', 4), move = easeInOut(clamp(p / 0.55, 0, 1)), merged = p > 0.58;
    const sep = lerp(380, 74, move) * scale / 2;
    let out = null;
    for (let i = 0; i < n; i++) {
      const off = i * 56 * scale / 2;
      const lx = merged ? cx - sep - off : cx - sep - off, rx = merged ? cx + sep + off * 0.5 : cx + sep + off;
      const ldir = merged ? 1 : 1, rdir = merged ? 1 : -1;
      out = actor(ctx, o, merged ? POSE.idle(t, i) : POSE.walk(t, i), lx + (merged ? (i - n / 2) * 18 : 0), groundY - (i % 2) * 16, ldir, { walk: merged ? 0.2 : 1, dist: move * 120 + i * 8, seed: (o.seed || 1) + i });
      out = actor(ctx, o, merged ? POSE.idle(t, i + 3) : POSE.walk(t, i + 3), rx + (merged ? (i - n / 2) * 18 : 0), groundY - 34 - (i % 2) * 16, rdir, { walk: merged ? 0.2 : 1, dist: move * 120 + i * 8 + 12, seed: (o.seed || 1) + 20 + i });
    }
    if (merged) { ctx.save(); ctx.strokeStyle = rgba(PAL.overlayCyan, 0.75); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(cx, groundY - 46, sep + n * 30, 54, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    return out;
  },
});
defineAsset({
  id: 'action.raft', name: 'Raft (linked workers with queens, top-down)', type: 'action',
  description: 'Top-down floating raft: linked worker bodies in a honeycomb lattice carrying three queens at the protected centre; drifts and bobs on water.',
  settings: ['dir', 'x', 'y', 'scale', 't', 'seed', 'cols', 'rows', 'drift', 'queens', 'alpha'],
  example: "drawAsset(ctx, 'action.raft', { x: 960, y: 560, scale: 1.6, t, cols: 6, rows: 4 })",
  exampleOpts: { x: 960, y: 560, scale: 1.7, t: 0.6, cols: 6, rows: 4, queens: 3 },
  usedBy: ['S33', 'S34', 'S35', 'S36'],
  render: (ctx, o) => {
    const cx = I(o, 'x', 960), cy = I(o, 'y', 540), scale = I(o, 'scale', 1.6), t = o.t || 0, cols = I(o, 'cols', 6), rows = I(o, 'rows', 4);
    const drift = I(o, 'drift', 12);
    const rng = makeRng(o.seed || 'raft');
    ctx.save();
    ctx.translate(cx + Math.sin(TAU * 0.12 * t) * drift, cy + Math.sin(TAU * 0.2 * t) * drift * 0.4);
    ctx.rotate(0.03 * Math.sin(TAU * 0.1 * t));
    // linked lattice of top-down worker bodies
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = (c - (cols - 1) / 2) * 62 * scale * 0.6 + (r % 2) * 18.6 * scale * 0.6;
        const py = (r - (rows - 1) / 2) * 52 * scale * 0.6;
        const rot = Math.atan2(py, px) + Math.PI / 2 + rng.range(-0.2, 0.2);
        const body = (i) => topAnt(ctx, { x: px, y: py, scale: scale * 0.62, rot, legPhase: t * 2 + c + r, seed: i });
        body(c * 10 + r);
      }
    }
    const qn = I(o, 'queens', 3);
    for (let q = 0; q < qn; q++) {
      const qx = (q - (qn - 1) / 2) * 42 * scale * 0.6, qy = 4 * Math.sin(TAU * 0.2 * t + q);
      ctx.save(); ctx.translate(qx, qy); ctx.scale(1.35, 1.35);
      topAnt(ctx, { x: 0, y: 0, scale: scale * 0.66, rot: 0.2 + q * 1.1, legPhase: t + q, seed: 100 + q, queen: true });
      ctx.restore();
    }
    ctx.restore();
    return null;
  },
});
function topAnt(ctx, o) {
  const s = o.scale || 1, ph = o.legPhase || 0;
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  // six legs radiating
  ctx.strokeStyle = '#2A1710'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const legs = [[26, -9, 38, -24], [8, -10, 18, -30], [-8, -9, -20, -28], [26, 9, 38, 24], [8, 10, 18, 30], [-8, 9, -20, 28]];
  for (let i = 0; i < 6; i++) {
    const [hx, hy, fx, fy] = legs[i], wave = Math.sin(ph + i * 1.5) * 3;
    const kx = (hx + fx) / 2 + (fy > 0 ? 5 : -5), ky = (hy + fy) / 2 + wave;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy + wave * 0.5); ctx.stroke();
  }
  // gaster
  const g = ctx.createLinearGradient(0, -18, 0, 18); g.addColorStop(0, PAL.antMid); g.addColorStop(1, PAL.antDark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(-30, 0, o.queen ? 28 : 22, o.queen ? 16 : 13, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(16,8,5,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = PAL.antMid; ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(16, 0, 9, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
  // antennae
  ctx.strokeStyle = '#2A1710'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(23, -4); ctx.quadraticCurveTo(36, -12, 46, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(23, 4); ctx.quadraticCurveTo(36, 12, 46, 6); ctx.stroke();
  ctx.restore();
}

/* ---------- brood / care actions ---------- */
defineAsset({
  id: 'action.nurse', name: 'Nurse tending brood', type: 'action',
  description: 'Worker stands over an egg or larva pile, antennae sweep across the brood and head tilts; brood stays visible.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 'seed', 'brood', 'broodCount'],
  example: "drawAsset(ctx, 'action.nurse', { x: 960, groundY: 820, scale: 2.2, dir: -1, t, brood: 'larva' })",
  exampleOpts: { x: 960, groundY: 820, scale: 2.2, dir: -1, t: 0.5, brood: 'larva', broodCount: 5 },
  usedBy: ['S45', 'S104'],
  render: (ctx, o) => {
    const x = I(o, 'x', 960), groundY = I(o, 'groundY', 820), scale = I(o, 'scale', 2.2), t = o.t || 0;
    const n = I(o, 'broodCount', 5), type = o.brood || 'larva';
    for (let i = 0; i < n; i++) {
      const bx = x + (I(o, 'dir', -1) * (30 + i * 18) * scale / 2.2), by = groundY - 14 - (i % 2) * 8;
      drawAsset(ctx, type === 'egg' ? 'character.egg' : 'character.larva', { x: bx, y: by, scale: scale * (type === 'egg' ? 0.55 : 0.62), rot: 0.3 * (i % 2 ? 1 : -1), t });
    }
    const sweep = Math.sin(TAU * 1.1 * t);
    return actor(ctx, o, { crouch: 2.2, lean: 0.3, brace: 0.2, mandible: 0.1, headTilt: 0.12 + 0.05 * sweep, antNear: { base: 0.66 + 0.08 * sweep, fun: 0.04, curl: -0.2 }, antFar: { base: 0.56, fun: 0.08 + 0.06 * sweep, curl: -0.24 } }, x, groundY, I(o, 'dir', -1), { walk: 0.2, dist: 12 });
  },
});
defineAsset({
  id: 'action.layEgg', name: 'Queen laying an egg', type: 'action',
  description: 'Queen braced over the floor; an egg moves from the gaster to the floor, then nurses carry it away.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'seed'],
  example: "drawAsset(ctx, 'action.layEgg', { x: 960, groundY: 820, scale: 2.4, dir: 1, t, t0: 0, t1: 4 })",
  exampleOpts: { x: 960, groundY: 820, scale: 2.4, dir: 1, t0: 0, t1: 4 },
  usedBy: ['S45', 'S104'],
  render: (ctx, o) => {
    const p = cycleP(o, 4), x = I(o, 'x', 960), groundY = I(o, 'groundY', 820), scale = I(o, 'scale', 2.4), dir = I(o, 'dir', 1), t = o.t || 0;
    const eggP = clamp((p - 0.2) / 0.4, 0, 1);
    actor(ctx, { ...o, variant: 'queen' }, { crouch: 2.2, lean: 0.08, brace: 0.45, mandible: 0.08, headTilt: -0.06, antNear: { base: 1.0, fun: 0.1, curl: -0.26 }, antFar: { base: 0.86, fun: 0.16, curl: -0.3 } }, x, groundY, dir, { walk: 0.1, dist: 8 });
    drawAsset(ctx, 'character.egg', { x: x - dir * lerp(86, 116, eggP) * scale / 2.4, y: groundY - lerp(34, 9, eggP) * scale / 2.4, scale: scale * 0.5, rot: 0.2 });
    return null;
  },
});

/* ---------- combat / logistics actions ---------- */
defineAsset({
  id: 'action.drag', name: 'Drag (carry a fallen worker backwards)', type: 'action',
  description: 'Worker grips a fallen nestmate and drags it backwards along the ground; the load stays attached to the mandibles.',
  settings: ['groundY', 'scale', 'dir', 't', 't0', 't1', 'startX', 'endX', 'seed'],
  example: "drawAsset(ctx, 'action.drag', { groundY: 820, scale: 2.3, dir: 1, t, t0: 0, t1: 4, startX: 400, endX: 1200 })",
  exampleOpts: { groundY: 820, scale: 2.4, dir: 1, startX: 460, endX: 1320, t0: 0, t1: 5 },
  usedBy: ['S84', 'S85', 'S86', 'S88', 'S89', 'S108', 'S110'],
  render: (ctx, o) => {
    const scale = I(o, 'scale', 2.3), dir = I(o, 'dir', 1), p = cycleP(o, 5);
    const x = o.startX !== undefined ? lerp(o.startX, o.endX === undefined ? 1200 : o.endX, easeInOut(p)) : I(o, 'x', 960);
    const x0 = o.startX === undefined ? 500 : o.startX, dist = Math.abs(x - x0) / scale * 1.4;
    drawAsset(ctx, 'character.fallen', { x: x + dir * 74 * scale / 2.3, y: I(o, 'groundY', 820) - 12, scale: scale * 0.78, rot: dir * 0.1, marks: 1 });
    return actor(ctx, o, POSE.walk(o.t || 0, o.seed || 1), x, I(o, 'groundY', 820), -dir, { walk: 1, dist });
  },
});
defineAsset({
  id: 'action.climb', name: 'Climb a vertical surface', type: 'action',
  description: 'Worker climbs a vertical surface (crate side / root wall) with the same six-leg rig rotated onto the plane; load stays attached.',
  settings: ['x', 'y', 'scale', 'dir', 't', 't0', 't1', 'seed', 'carry', 'angle'],
  example: "drawAsset(ctx, 'action.climb', { x: 900, y: 700, scale: 2.2, dir: 1, t, t0: 0, t1: 4 })",
  exampleOpts: { x: 900, y: 620, scale: 2.2, dir: 1, t0: 0, t1: 4 },
  usedBy: ['S38', 'S39', 'S108'],
  render: (ctx, o) => {
    const p = cycleP(o, 4), x = I(o, 'x', 900), y = I(o, 'y', 620) - p * 140, scale = I(o, 'scale', 2.2), dir = I(o, 'dir', 1);
    ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 2 * dir); ctx.translate(-x, -y);
    const out = actor(ctx, o, POSE.walk(o.t || 0, o.seed || 1), x, y, dir, { walk: 1, dist: p * 160 / scale * 1.6, carry: o.carry || null });
    ctx.restore(); return out;
  },
});
defineAsset({
  id: 'action.spray', name: 'Chemical spray from abdomen', type: 'action',
  description: 'Worker bends its gaster forward and sprays an amber chemical plume onto an opposing worker at close range; plume is an explanatory overlay colour.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 't0', 't1', 'seed', 'plume'],
  example: "drawAsset(ctx, 'action.spray', { x: 760, groundY: 800, scale: 2.5, dir: 1, t, t0: 0, t1: 4 })",
  exampleOpts: { x: 700, groundY: 800, scale: 2.5, dir: 1, t0: 0, t1: 4 },
  usedBy: ['S79', 'S80'],
  render: (ctx, o) => {
    const p = cycleP(o, 4), active = smoothstep(0.2, 0.35, p) * (1 - smoothstep(0.75, 0.9, p));
    const x = I(o, 'x', 700), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.5), dir = I(o, 'dir', 1), t = o.t || 0;
    actor(ctx, o, { crouch: 3.2, lean: 0.42, brace: 0.55, pitch: -0.16, mandible: 0.3, headTilt: -0.02, antNear: { base: 1.1, fun: 0.05, curl: -0.25 }, antFar: { base: 0.95, fun: 0.1, curl: -0.3 } }, x, groundY, dir, { walk: 0.2, dist: 16 });
    if (active > 0.01) {
      const ox = x - dir * 62 * scale / 2.5, oy = groundY - 58 * scale / 2.5;
      ctx.save(); ctx.globalAlpha *= active;
      const len = (I(o, 'plume', 230)) * scale / 2.5;
      for (let i = 0; i < 5; i++) {
        const px = ox + dir * (18 + i * len / 5), py = oy + Math.sin(TAU * 1.5 * t + i) * 9 * (0.4 + i * 0.2);
        const r = 10 + i * 7;
        const g = ctx.createRadialGradient(px, py, 1, px, py, r);
        g.addColorStop(0, rgba(PAL.overlayAmber, 0.55)); g.addColorStop(1, rgba(PAL.overlayAmber, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      }
      for (let i = 0; i < 12; i++) {
        const u = ((t * 0.6 + i * 0.09) % 1), px = ox + dir * (16 + u * len), py = oy + Math.sin(TAU * 0.8 * t + i * 2.1) * 20 * u;
        ctx.fillStyle = rgba(PAL.goldPale, 0.7 * (1 - u)); ctx.beginPath(); ctx.arc(px, py, 3 + (1 - u) * 2, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    return null;
  },
});
defineAsset({
  id: 'action.dismember', name: 'Coordinated dismemberment (three workers on a larger native ant)', type: 'action',
  description: 'Two Argentine workers hold the native ant by its left and right legs while a third grips the head; the target stays visible, no gore, explanatory amber marks.',
  settings: ['dir', 'x', 'groundY', 'scale', 't', 't0', 't1', 'seed', 'hold'],
  example: "drawAsset(ctx, 'action.dismember', { x: 960, groundY: 800, scale: 2.2, t, t0: 0, t1: 4 })",
  exampleOpts: { x: 960, groundY: 800, scale: 2.0, t0: 0, t1: 4 },
  usedBy: ['S81', 'S82'],
  render: (ctx, o) => {
    const x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 2.0), t = o.t || 0, p = cycleP(o, 4);
    const tug = 0.5 + 0.5 * Math.sin(TAU * 1.4 * t);
    // larger native ant in the middle braced
    actor(ctx, { ...o, variant: 'native' }, { crouch: 4.2, lean: 0.1 + 0.05 * tug, brace: 0.8, pitch: 0.03 * tug, mandible: 0.6, antNear: { base: 1.25, fun: 0.28, curl: -0.5 }, antFar: { base: 1.1, fun: 0.32, curl: -0.46 } }, x, groundY - 30, 1, { scale: scale * 0.95, walk: 0.1, dist: 20, seed: 77 });
    const engage = smoothstep(0.12, 0.4, p);
    // left-leg holder, right-leg holder, head holder
    actor(ctx, o, POSE.brace(t, 1.1), x - (76 + 8 * tug) * scale / 2, groundY + 8, 1, { scale: scale * 0.86, walk: 0.15, dist: 14, seed: 81 });
    actor(ctx, o, POSE.brace(t, 2.3), x + (74 + 8 * tug) * scale / 2, groundY + 14, -1, { scale: scale * 0.86, walk: 0.15, dist: 14, seed: 82 });
    actor(ctx, o, POSE.brace(t, 3.4), x - 4 * scale, groundY - 76, 1, { scale: scale * 0.8, walk: 0.1, dist: 14, seed: 83 });
    // explanatory grip marks (amber) on the three contact points
    if (engage > 0.05) {
      ctx.save(); ctx.globalAlpha *= engage; ctx.strokeStyle = rgba(PAL.overlayAmber, 0.8); ctx.lineWidth = 2.6;
      for (const [gx, gy] of [[x - 76 * scale / 2, groundY - 30], [x + 74 * scale / 2, groundY - 26], [x, groundY - 108]]) {
        ctx.beginPath(); ctx.arc(gx, gy, 12 + 3 * tug, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    return null;
  },
});
defineAsset({
  id: 'action.herd', name: 'Herd aphids onto a crop stem', type: 'action',
  description: 'Worker walks behind a line of aphids, nudging them along a planted crop stem with its antennae.',
  settings: ['x', 'y', 'scale', 'dir', 't', 'seed', 'count', 'stem'],
  example: "drawAsset(ctx, 'action.herd', { x: 900, y: 780, scale: 1.9, dir: 1, t, count: 6 })",
  exampleOpts: { x: 900, y: 780, scale: 1.9, dir: 1, t: 0.6, count: 6, stem: true },
  usedBy: ['S127', 'S128', 'S129'],
  render: (ctx, o) => {
    const x = I(o, 'x', 900), y = I(o, 'y', 780), scale = I(o, 'scale', 1.9), dir = I(o, 'dir', 1), t = o.t || 0;
    const n = I(o, 'count', 6), rng = makeRng(o.seed || 'herd');
    if (o.stem) {
      ctx.save(); ctx.strokeStyle = PAL.leafDark; ctx.lineWidth = 18 * scale / 2;
      ctx.beginPath(); ctx.moveTo(x - dir * 180, y + 8); ctx.quadraticCurveTo(x + dir * 60, y - 20, x + dir * 330, y - 36); ctx.stroke();
      ctx.strokeStyle = rgba(PAL.leafLight, 0.5); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x - dir * 170, y + 2); ctx.quadraticCurveTo(x + dir * 60, y - 26, x + dir * 320, y - 42); ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < n; i++) {
      const u = (i / n + t * 0.06) % 1, ax = x + dir * (-120 + u * 420);
      drawAsset(ctx, 'character.aphid', { x: ax, y: y - 12 - (i % 3) * 4, scale: scale * 0.5, dir, t, seed: i + 2, feed: rng.chance(0.6) });
    }
    return actor(ctx, o, { crouch: 2.2, lean: 0.3, brace: 0.25, mandible: 0.08, headTilt: 0.06 * Math.sin(TAU * 1.2 * t), antNear: { base: 0.76 + 0.06 * Math.sin(TAU * 1.5 * t), fun: 0.05, curl: -0.2 }, antFar: { base: 0.64, fun: 0.1, curl: -0.24 } }, x - dir * 190 * scale / 2, y, dir, { walk: 0.8, dist: 20 + t * 40 });
  },
});
defineAsset({
  id: 'action.milk', name: 'Milk honeydew from an aphid', type: 'action',
  description: 'Worker strokes an aphid with its antennae; a clear honeydew droplet forms at the aphid and is taken into the mandibles.',
  settings: ['x', 'y', 'scale', 'dir', 't', 't0', 't1', 'seed'],
  example: "drawAsset(ctx, 'action.milk', { x: 900, y: 800, scale: 2.1, dir: 1, t, t0: 0, t1: 4 })",
  exampleOpts: { x: 900, y: 800, scale: 2.1, dir: 1, t0: 0, t1: 4 },
  usedBy: ['S125', 'S126', 'S128'],
  render: (ctx, o) => {
    const p = cycleP(o, 4), x = I(o, 'x', 900), y = I(o, 'y', 800), scale = I(o, 'scale', 2.1), dir = I(o, 'dir', 1), t = o.t || 0;
    drawAsset(ctx, 'character.aphid', { x: x + dir * 58 * scale / 2.1, y: y - 20, scale: scale * 0.62, dir: -dir, t, seed: 4, feed: true });
    const drop = smoothstep(0.2, 0.45, p) * (1 - smoothstep(0.8, 0.98, p));
    if (drop > 0.02) drawAsset(ctx, 'prop.honeydewDrop', { x: x + dir * 86 * scale / 2.1, y: y - 8 - 18 * drop, scale: scale * 0.4 * drop, alpha: drop });
    const stroke = Math.sin(TAU * 1.8 * t);
    return actor(ctx, o, { crouch: 2.6, lean: 0.32, brace: 0.25, mandible: 0.14, headTilt: 0.06, antNear: { base: 0.74 + 0.08 * stroke, fun: 0.08 + 0.1 * stroke, curl: -0.2 }, antFar: { base: 0.62, fun: 0.12, curl: -0.24 } }, x - dir * 24 * scale / 2.1, y, dir, { walk: 0.25, dist: 16 });
  },
});
defineAsset({
  id: 'action.forage', name: 'Forage (find crumb, pick up, turn away)', type: 'action',
  description: 'Worker walks to a food crumb, lowers mandibles, lifts it, turns and carries it away; crumb stays attached after pickup.',
  settings: ['groundY', 'scale', 'dir', 't', 't0', 't1', 'seed', 'crumb'],
  example: "drawAsset(ctx, 'action.forage', { groundY: 820, scale: 2.2, dir: 1, t, t0: 0, t1: 5 })",
  exampleOpts: { groundY: 820, scale: 2.3, dir: 1, t0: 0, t1: 5 },
  usedBy: ['S42', 'S53', 'S87', 'S88'],
  render: (ctx, o) => {
    const p = cycleP(o, 6), groundY = I(o, 'groundY', 820), scale = I(o, 'scale', 2.2), dir = I(o, 'dir', 1), t = o.t || 0;
    const crumbX = I(o, 'x', 1080), cx = crumbX + dir * 70 * scale / 2.2;
    const approach = easeInOut(clamp(p / 0.35, 0, 1)), carryP = clamp((p - 0.5) / 0.2, 0, 1), leave = easeInOut(clamp((p - 0.58) / 0.42, 0, 1));
    const x = lerp(cx - dir * 320, cx, approach) + dir * leave * 360;
    const pickedUp = carryP > 0.5;
    if (!pickedUp) drawAsset(ctx, 'prop.crumb', { x: crumbX, y: groundY - 16, scale: scale * 0.8, type: o.crumb || 'seed' });
    return actor(ctx, o, pickedUp ? POSE.walk(t, o.seed || 1) : POSE.idle(t, o.seed || 1), x, groundY, pickedUp ? dir : dir, { walk: pickedUp ? 1 : 0.2, dist: approach * 150 + leave * 200, carry: pickedUp ? { type: o.crumb === 'sugar' ? 'sugar' : 'husk' } : null });
  },
});
defineAsset({
  id: 'action.scavenge', name: 'Scavenger feeding on a dead-ant pile', type: 'action',
  description: 'A dead-worker pile stays in place while a ground scavenger approaches and feeds; the pile never disappears.',
  settings: ['dir', 'x', 'groundY', 'scale', 't', 'seed', 'count', 'scavenger'],
  example: "drawAsset(ctx, 'action.scavenge', { x: 960, groundY: 800, scale: 1.8, t, count: 10, scavenger: 'spider' })",
  exampleOpts: { x: 960, groundY: 800, scale: 1.7, t: 0.6, count: 9, scavenger: 'spider' },
  usedBy: ['S111', 'S112'],
  render: (ctx, o) => {
    const x = I(o, 'x', 960), groundY = I(o, 'groundY', 800), scale = I(o, 'scale', 1.8), t = o.t || 0, n = I(o, 'count', 9), rng = makeRng(o.seed || 'pile');
    for (let i = 0; i < n; i++) {
      const px = x + rng.range(-150, 150) * scale / 1.8, py = groundY - rng.range(0, 26);
      drawAsset(ctx, 'character.fallen', { x: px, y: py, scale: scale * rng.range(0.55, 0.75), rot: rng.range(-0.5, 0.5), marks: i % 3 });
    }
    const kind = o.scavenger || 'spider';
    const sx = x + 70 * Math.sin(TAU * 0.16 * t + 0.4);
    drawAsset(ctx, kind === 'beetle' ? 'character.beetle' : kind === 'centipede' ? 'character.centipede' : 'character.spider', { x: sx, y: groundY - 8, scale: scale * 1.1, dir: -1, t, walk: 0.7, seed: 3 });
    return null;
  },
});

module.exports = { topAnt, POSE };
