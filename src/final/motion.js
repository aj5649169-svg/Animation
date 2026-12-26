'use strict';
// Shared motion language: eased ramps, anticipation, overshoot, follow-through and deterministic RNG.
// No linear camera moves or pops: every visible change uses one of these helpers.

const TAU = Math.PI * 2;

function clamp(v, a = 0, b = 1) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function inv(v, a, b) { return b === a ? 0 : clamp((v - a) / (b - a)); }
function smooth(t) { t = clamp(t); return t * t * (3 - 2 * t); }
function smoother(t) { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); }
function easeOutCubic(t) { t = clamp(t); return 1 - Math.pow(1 - t, 3); }
function easeInCubic(t) { t = clamp(t); return t * t * t; }
function easeInOutCubic(t) { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function easeOutQuint(t) { t = clamp(t); return 1 - Math.pow(1 - t, 5); }
function easeOutBack(t, s = 1.55) { t = clamp(t); const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; }
function easeOutElastic(t) {
  t = clamp(t);
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;
}
function easeInOutSine(t) { t = clamp(t); return -(Math.cos(Math.PI * t) - 1) / 2; }

// eased ramp from 0 to 1 between times a and b
function ramp(t, a, b, fn = easeInOutCubic) {
  if (b === a) return t >= b ? 1 : 0;
  return fn(clamp((t - a) / (b - a)));
}

// fades in, holds, fades out
function windowEnv(t, in0, in1, out0, out1, ease = easeOutCubic) {
  if (t <= in0 || t >= out1) return 0;
  if (t < in1) return ease(clamp((t - in0) / (in1 - in0)));
  if (t > out0) return 1 - ease(clamp((t - out0) / (out1 - out0)));
  return 1;
}

// anticipation: dip backwards before moving forward
function withAnticipation(t, a, b, wind = 0.14) {
  const p = clamp((t - a) / (b - a));
  if (p < wind) return -0.1 * Math.sin((p / wind) * Math.PI * 0.5);
  return easeInOutCubic((p - wind) / (1 - wind));
}

// overshoot and settle (follow-through) on 0..1 progress
function settle(p, overshoot = 0.08) {
  p = clamp(p);
  return 1 - Math.pow(1 - p, 2) * Math.cos(p * Math.PI * 1.5) - overshoot * Math.sin(p * Math.PI) * (1 - p);
}

function pulse(t, freq = 1, phase = 0) { return Math.sin(TAU * freq * t + phase); }
function breathe(t, freq = 0.25, phase = 0) { return 0.5 + 0.5 * Math.sin(TAU * freq * t + phase); }

// deterministic RNG (mulberry32 seeded by string hash)
function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < String(s).length; i++) { h ^= String(s).charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function makeRng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hashStr(seed);
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rng = {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * next()),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    sign: () => (next() < 0.5 ? -1 : 1),
    gauss: () => { let u = 0, v = 0; while (u === 0) u = next(); while (v === 0) v = next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); },
    shuffle: (arr) => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; },
  };
  return rng;
}

// Cubic bezier point for motion paths (e.g. falling drops, arcs, ships)
function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}
function quad(p0, p1, p2, t) { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }
function polyline(points, p) {
  const n = points.length - 1; const f = clamp(p) * n; const i = Math.min(n - 1, Math.floor(f)); const u = f - i;
  return [lerp(points[i][0], points[i + 1][0], u), lerp(points[i][1], points[i + 1][1], u)];
}

module.exports = {
  TAU, clamp, lerp, inv, smooth, smoother, easeOutCubic, easeInCubic, easeInOutCubic, easeOutQuint,
  easeOutBack, easeOutElastic, easeInOutSine, ramp, windowEnv, withAnticipation, settle, pulse,
  breathe, hashStr, makeRng, bezier, quad, polyline,
};
