'use strict';
// Camera move and transition assets. Ranges are zero-based; progress is derived from absolute
// time and shot bounds so independently rendered chunks join without a seam.
// Camera assets apply a transform to the current context, then call opts.draw(ctx).
// Transitions draw two callbacks a(ctx) and b(ctx) with a progress value.
const { defineAsset } = require('../registry');
const { clamp, lerp, easeInOut, easeOutCubic, TAU } = require('../../engine/util');

const W = 1920, H = 1080;

function progressOf(o) {
  if (typeof o.progress === 'number') return clamp(o.progress);
  const t0 = o.t0 === undefined ? 0 : o.t0, t1 = o.t1 === undefined ? t0 + 5 : o.t1, t = o.t || 0;
  if (t1 <= t0) return 1;
  return clamp((t - t0) / (t1 - t0));
}

// Returns { scale, tx, ty, rot }. Clamped so scale >= 1 (no blank edges when the set draws with overscan).
function cameraTransform(o) {
  const p = progressOf(o), type = o.type || 'locked';
  const cx = o.cx === undefined ? W / 2 : o.cx, cy = o.cy === undefined ? H / 2 : o.cy;
  const out = { scale: 1, tx: 0, ty: 0, rot: 0, p };
  if (type === 'push') out.scale = Math.max(1, lerp(o.from === undefined ? 1 : o.from, o.to === undefined ? 1.05 : o.to, p));
  else if (type === 'pull') out.scale = Math.max(1, lerp(o.from === undefined ? 1.12 : o.from, o.to === undefined ? 1 : o.to, p));
  else if (type === 'track') { out.tx = lerp(o.fromX === undefined ? -60 : o.fromX, o.toX === undefined ? 60 : o.toX, p); out.ty = lerp(o.fromY === undefined ? 0 : o.fromY, o.toY === undefined ? 0 : o.toY, p); out.scale = Math.max(1, o.scale === undefined ? 1.06 : o.scale); }
  else if (type === 'tilt') { out.ty = lerp(o.fromY === undefined ? -80 : o.fromY, o.toY === undefined ? 80 : o.toY, p); out.scale = Math.max(1, o.scale === undefined ? 1.08 : o.scale); }
  else if (type === 'pan') { out.tx = lerp(o.fromX === undefined ? 0 : o.fromX, o.toX === undefined ? 0 : o.toX, p); out.ty = lerp(o.fromY === undefined ? 0 : o.fromY, o.toY === undefined ? 0 : o.toY, p); out.scale = Math.max(1, o.scale === undefined ? 1.1 : o.scale); }
  else if (type === 'dive') { const e = easeInOut(p); out.scale = Math.max(1, lerp(o.from === undefined ? 1 : o.from, o.to === undefined ? 2.2 : o.to, e)); out.ty = lerp(o.fromY === undefined ? -120 : o.fromY, o.toY === undefined ? 140 : o.toY, e); out.rot = lerp(0, o.spin || 0, e); }
  else if (type === 'handheldDrift') { const t = o.t || 0; out.scale = Math.max(1, o.scale === undefined ? 1.03 : o.scale); out.tx = Math.sin(TAU * 0.17 * t) * 10 + Math.sin(TAU * 0.41 * t + 1) * 4; out.ty = Math.cos(TAU * 0.13 * t) * 7; out.rot = Math.sin(TAU * 0.11 * t + 0.5) * 0.004; }
  // focus point clamping: keep the zoom around (cx, cy) in design space
  out.tx += (cx - W / 2) * (out.scale - 1) * -1 + (o.panX || 0);
  out.ty += (cy - H / 2) * (out.scale - 1) * -1 + (o.panY || 0);
  return out;
}

function applyCamera(ctx, o) {
  const tr = cameraTransform(o);
  ctx.translate(W / 2 + tr.tx, H / 2 + tr.ty);
  if (tr.rot) ctx.rotate(tr.rot);
  ctx.scale(tr.scale, tr.scale);
  ctx.translate(-W / 2, -H / 2);
  return tr;
}

function cameraAsset(def) {
  defineAsset({
    ...def, type: 'camera', countsAsDetail: false,
    render: (ctx, o) => {
      const tr = cameraTransform({ ...o, type: def.camType });
      ctx.translate(W / 2 + tr.tx, H / 2 + tr.ty);
      if (tr.rot) ctx.rotate(tr.rot);
      ctx.scale(tr.scale, tr.scale);
      ctx.translate(-W / 2, -H / 2);
      if (typeof o.draw === 'function') o.draw(ctx);
      return { camera: tr };
    },
  });
}

cameraAsset({
  id: 'camera.locked', name: 'Locked camera', camType: 'locked',
  description: 'Fixed frame, no zoom or drift; the set must cover 1920x1080 with no empty edge.',
  settings: ['t', 't0', 't1', 'progress', 'cx', 'cy', 'draw'],
  example: "drawAsset(ctx, 'camera.locked', { t, t0: 0, t1: 5, draw: (c) => drawAsset(c, 'set.garden.dry', {}) })",
  exampleOpts: { t: 0.5, t0: 0, t1: 4, draw: null },
  usedBy: ['S18', 'S34', 'S36', 'S52', 'S55', 'S112'],
});
cameraAsset({
  id: 'camera.push', name: 'Linear push-in', camType: 'push',
  description: 'Constant-speed push-in from scale from to to over the shot; no easing plateaus (prevents frozen runs).',
  settings: ['t', 't0', 't1', 'progress', 'from', 'to', 'cx', 'cy', 'draw'],
  example: "drawAsset(ctx, 'camera.push', { t, t0: 0, t1: 5, from: 1.0, to: 1.05, draw: (c) => drawAsset(c, 'set.pavement.wet', { overscan: 1.1 }) })",
  exampleOpts: { t: 0.5, t0: 0, t1: 4, from: 1.0, to: 1.06, draw: null },
  usedBy: ['S03', 'S04', 'S08', 'S10', 'S12', 'S14', 'S15', 'S34', 'S47', 'S48', 'S57', 'S58', 'S59'],
});
cameraAsset({
  id: 'camera.pull', name: 'Pull-back', camType: 'pull',
  description: 'Constant-speed pull-back from a closer scale to a wider one; clamped at scale >= 1.',
  settings: ['t', 't0', 't1', 'progress', 'from', 'to', 'cx', 'cy', 'draw'],
  example: "drawAsset(ctx, 'camera.pull', { t, t0: 0, t1: 5, from: 1.14, to: 1.0, draw: (c) => drawAsset(c, 'set.territory', { overscan: 1.1 }) })",
  exampleOpts: { t: 0.5, t0: 0, t1: 4, from: 1.14, to: 1.0, draw: null },
  usedBy: ['S09', 'S10', 'S14', 'S46', 'S57'],
});
cameraAsset({
  id: 'camera.track', name: 'Lateral tracking shot', camType: 'track',
  description: 'Lateral camera drift along the action with slight overscan; constant speed.',
  settings: ['t', 't0', 't1', 'progress', 'fromX', 'toX', 'scale', 'draw'],
  example: "drawAsset(ctx, 'camera.track', { t, t0: 0, t1: 6, fromX: -80, toX: 80, scale: 1.07, draw: (c) => drawAsset(c, 'set.pavement.frontLine', { overscan: 1.14 }) })",
  exampleOpts: { t: 0.5, t0: 0, t1: 4, fromX: -90, toX: 90, scale: 1.07, draw: null },
  usedBy: ['S06', 'S08', 'S77', 'S88', 'S95', 'S96'],
});
cameraAsset({
  id: 'camera.tilt', name: 'Tilt', camType: 'tilt',
  description: 'Vertical tilt from one framing to another at constant speed; used to follow a falling drop or rising view.',
  settings: ['t', 't0', 't1', 'progress', 'fromY', 'toY', 'scale', 'draw'],
  example: "drawAsset(ctx, 'camera.tilt', { t, t0: 0, t1: 4, fromY: -90, toY: 90, scale: 1.1, draw: (c) => drawAsset(c, 'set.backyard.hoseLevel', { overscan: 1.2 }) })",
  exampleOpts: { t: 0.5, t0: 0, t1: 4, fromY: -90, toY: 90, scale: 1.1, draw: null },
  usedBy: ['S02', 'S150'],
});
cameraAsset({
  id: 'camera.dive', name: 'Dive to ant height', camType: 'dive',
  description: 'Ease-in-out zoom and drop from human height to ant height with optional spin; overscan keeps edges filled.',
  settings: ['t', 't0', 't1', 'progress', 'from', 'to', 'fromY', 'toY', 'spin', 'draw'],
  example: "drawAsset(ctx, 'camera.dive', { t, t0: 0, t1: 3, from: 1.0, to: 2.1, fromY: -100, toY: 120, draw: (c) => drawAsset(c, 'set.pavement.wet', { overscan: 1.25 }) })",
  exampleOpts: { t: 0.5, t0: 0, t1: 4, from: 1.0, to: 2.0, fromY: -90, toY: 110, draw: null },
  usedBy: ['S02', 'S150'],
});
cameraAsset({
  id: 'camera.pan', name: 'Pan', camType: 'pan',
  description: 'Pan across a map or wide set between two points at fixed zoom; constant speed.',
  settings: ['t', 't0', 't1', 'progress', 'fromX', 'fromY', 'toX', 'toY', 'scale', 'draw'],
  example: "drawAsset(ctx, 'camera.pan', { t, t0: 0, t1: 6, fromX: 120, fromY: 0, toX: -120, toY: -30, scale: 1.12, draw: (c) => drawAsset(c, 'map.world', { overscan: 1.18 }) })",
  exampleOpts: { t: 0.5, t0: 0, t1: 4, fromX: 120, fromY: -40, toX: -120, toY: 40, scale: 1.12, draw: null },
  usedBy: ['S03', 'S19', 'S27', 'S37', 'S40', 'S47', 'S48', 'S57'],
});
cameraAsset({
  id: 'camera.handheldDrift', name: 'Handheld drift', camType: 'handheldDrift',
  description: 'Tiny continuous handheld sway and roll with fixed zoom for live-feeling close-ups; small amplitude so labels stay sharp.',
  settings: ['t', 't0', 't1', 'scale', 'draw'],
  example: "drawAsset(ctx, 'camera.handheldDrift', { t, scale: 1.04, draw: (c) => drawAsset(c, 'set.garden.calm', { overscan: 1.1 }) })",
  exampleOpts: { t: 0.5, scale: 1.04, draw: null },
  usedBy: ['S04', 'S12', 'S24', 'S52', 'S54', 'S65', 'S81'],
});

/* ---------------- transitions ---------------- */
function transitionAsset(def) {
  defineAsset({
    ...def, type: 'transition', countsAsDetail: false,
    render: (ctx, o) => {
      const p = clamp(o.progress === undefined ? 0.5 : o.progress);
      const a = typeof o.a === 'function' ? o.a : () => {}, b = typeof o.b === 'function' ? o.b : () => {};
      const kind = def.kind;
      if (kind === 'cut') { if (p < 0.5) a(ctx); else b(ctx); return; }
      if (kind === 'fade') {
        ctx.save(); ctx.globalAlpha *= 1 - p; a(ctx); ctx.restore();
        ctx.save(); ctx.globalAlpha *= p; b(ctx); ctx.restore();
        return;
      }
      if (kind === 'wipe') {
        a(ctx);
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * p, H); ctx.clip(); b(ctx); ctx.restore();
        ctx.save(); ctx.strokeStyle = o.color || '#F5DFAC'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(W * p, 0); ctx.lineTo(W * p, H); ctx.stroke(); ctx.restore();
        return;
      }
      if (kind === 'surfaceWipe') {
        a(ctx);
        ctx.save(); ctx.beginPath();
        const y = H * p;
        ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, y);
        for (let x = W; x >= 0; x -= 40) ctx.lineTo(x, y + Math.sin(x * 0.012 + p * 12) * 18 + Math.cos(x * 0.03) * 8);
        ctx.closePath(); ctx.clip(); b(ctx);
        ctx.restore();
        ctx.save(); ctx.strokeStyle = 'rgba(220,232,226,0.85)'; ctx.lineWidth = 8;
        ctx.beginPath(); for (let x = 0; x <= W; x += 40) { const yy = y + Math.sin(x * 0.012 + p * 12) * 18 + Math.cos(x * 0.03) * 8; x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); ctx.restore();
        return;
      }
      if (kind === 'matchCut') {
        // Keep the main shape aligned: draw A unless past 0.5, cross-fade the two matching plates.
        ctx.save(); ctx.globalAlpha *= 1 - p; a(ctx); ctx.restore();
        ctx.save(); ctx.globalAlpha *= p; b(ctx); ctx.restore();
        return;
      }
    },
  });
}
transitionAsset({
  id: 'transition.cut', name: 'Hard cut', kind: 'cut',
  description: 'Instant switch from scene A to scene B at progress 0.5; used for argument beats.', kindKey: 'cut',
  settings: ['progress', 'a', 'b'],
  example: "drawAsset(ctx, 'transition.cut', { progress: 0.6, a: (c) => drawSceneA(c), b: (c) => drawSceneB(c) })",
  exampleOpts: { progress: 0.6, a: null, b: null },
  usedBy: ['S04', 'S07', 'S08', 'S11', 'S13', 'S14', 'S19', 'S23', 'S26', 'S58'],
});
transitionAsset({
  id: 'transition.fade', name: 'Cross-fade', kind: 'fade',
  description: 'Cross-fade from scene A to scene B; used for time-of-day and map inset changes.', kindKey: 'fade',
  settings: ['progress', 'a', 'b', 'alpha'],
  example: "drawAsset(ctx, 'transition.fade', { progress: 0.5, a: (c) => drawA(c), b: (c) => drawB(c) })",
  exampleOpts: { progress: 0.5, a: null, b: null },
  usedBy: ['S09', 'S18', 'S22', 'S60'],
});
transitionAsset({
  id: 'transition.wipe', name: 'Wipe', kind: 'wipe',
  description: 'Vertical wipe line revealing scene B over scene A from left to right.', kindKey: 'wipe',
  settings: ['progress', 'a', 'b', 'color'],
  example: "drawAsset(ctx, 'transition.wipe', { progress: 0.5, a: (c) => drawA(c), b: (c) => drawB(c) })",
  exampleOpts: { progress: 0.5, a: null, b: null },
  usedBy: ['S10', 'S36'],
});
transitionAsset({
  id: 'transition.surfaceWipe', name: 'Water surface wipe', kind: 'surfaceWipe',
  description: 'Wavy water-surface wipe that carries the camera through the puddle surface into ant height.', kindKey: 'surfaceWipe',
  settings: ['progress', 'a', 'b'],
  example: "drawAsset(ctx, 'transition.surfaceWipe', { progress: 0.5, a: (c) => drawSurface(c), b: (c) => drawUnder(c) })",
  exampleOpts: { progress: 0.5, a: null, b: null },
  usedBy: ['S02'],
});
transitionAsset({
  id: 'transition.matchCut', name: 'Match cut (same shape, new scale)', kind: 'matchCut',
  description: 'Aligned cross-fade between two framings that share a landmark shape (crack / route / border).', kindKey: 'matchCut',
  settings: ['progress', 'a', 'b'],
  example: "drawAsset(ctx, 'transition.matchCut', { progress: 0.5, a: (c) => drawPath(c), b: (c) => drawLandscape(c) })",
  exampleOpts: { progress: 0.5, a: null, b: null },
  usedBy: ['S03', 'S44', 'S100'],
});

module.exports = { applyCamera, cameraTransform };
