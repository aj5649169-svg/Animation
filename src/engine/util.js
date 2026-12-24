'use strict';
// Deterministic seeded random, easing, geometric and path helpers.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function makeRng(seed) {
  const r = mulberry32(typeof seed === 'string' ? hashStr(seed) : seed);
  const rng = () => r();
  rng.range = (a, b) => a + (b - a) * r();
  rng.int = (a, b) => Math.floor(a + (b - a + 1) * r());
  rng.pick = (arr) => arr[Math.floor(r() * arr.length)];
  rng.chance = (p) => r() < p;
  rng.gauss = () => (r() + r() + r() + r() - 2) / 0.577; // ~[-1.7,1.7]
  rng.shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return rng;
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => clamp((v - a) / (b - a));
const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInCubic = (t) => Math.pow(clamp(t), 3);
const easeOutBack = (t) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const TAU = Math.PI * 2;
const radians = (d) => d * Math.PI / 180;
const pulse = (a, b, x) => smoothstep(a, a + 0.05, x) * (1 - smoothstep(b - 0.05, b, x));

// quadratic bezier point
function qpoint(p0, p1, p2, t) {
  const mt = 1 - t;
  return [mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
          mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]];
}
function cpoint(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  return [mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0],
          mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1]];
}
// two-bone IK: hip -> foot, knee bends up (negative y direction when bendUp true)
function solveIK(hx, hy, fx, fy, len1, len2, bendSign = -1) {
  let dx = fx - hx, dy = fy - hy;
  let d = Math.hypot(dx, dy);
  const eps = 1e-4;
  if (d < Math.abs(len1 - len2) + eps) d = Math.abs(len1 - len2) + eps;
  if (d > len1 + len2 - eps) d = len1 + len2 - eps;
  const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
  const a = (len1 * len1 - len2 * len2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, len1 * len1 - a * a));
  const mx = hx + ux * a, my = hy + uy * a;
  // perpendicular
  const px = -uy * bendSign, py = ux * bendSign;
  return { kneeX: mx + px * h, kneeY: my + py * h, footX: hx + ux * d, footY: hy + uy * d };
}
function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * t;
}
module.exports = {
  makeRng, hashStr, clamp, lerp, invLerp, smoothstep, easeInOut, easeOutCubic, easeInCubic, easeOutBack,
  TAU, radians, pulse, qpoint, cpoint, solveIK, dist, lerpAngle,
};
