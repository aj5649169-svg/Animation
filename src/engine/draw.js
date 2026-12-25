'use strict';
const path = require('path');
const { GlobalFonts } = require('@napi-rs/canvas');
const { PAL, rgba } = require('../art/palette');
const { makeRng, clamp, TAU } = require('./util');
const { clampFont, recordLabel, fontSizePx } = require('./type');

let fontsReady = false;
function registerFonts() {
  if (fontsReady) return;
  const dir = path.join(__dirname, '..', '..', 'assets', 'fonts');
  GlobalFonts.registerFromPath(path.join(dir, 'EBGaramond.ttf'), 'EB Garamond');
  GlobalFonts.registerFromPath(path.join(dir, 'EBGaramond-Italic.ttf'), 'EB Garamond Italic');
  GlobalFonts.registerFromPath(path.join(dir, 'Inter.ttf'), 'Inter');
  fontsReady = true;
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Soft matte shadow (radial gradient ellipse, no blur filter needed)
function softEllipse(ctx, cx, cy, rx, ry, color = '#000000', alpha = 0.35, rot = 0) {
  if (rx <= 0.01 || ry <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.55, rgba(color, alpha * 0.72));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function polygon(ctx, pts, close = true) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}

function smoothPath(ctx, pts, closed = false) {
  // Catmull-Rom style smooth curve through points.
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}

// Text helper with optional manual tracking (canvas letterSpacing is unreliable).
function drawText(ctx, text, x, y, opt = {}) {
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) {
    throw new TypeError(`drawText(${JSON.stringify(String(text))}) requires finite numeric x, y — got x=${JSON.stringify(x)}, y=${typeof y}`);
  }
  if (opt === null || typeof opt !== 'object' || Array.isArray(opt)) {
    throw new TypeError(`drawText(${JSON.stringify(String(text))}) requires an options object as the 5th argument — got ${opt === null ? 'null' : Array.isArray(opt) ? 'array' : typeof opt}. Use drawText(ctx, text, x, y, { font, fill, align, ... }).`);
  }
  const { font = '400 32px "EB Garamond"', fill = PAL.ink, alpha = 1, align = 'left', baseline = 'alphabetic',
    tracking = 0, stroke = null, strokeWidth = 2, shadow = null, rotate = 0 } = opt;
  // Artist/map micro-text (opt.artText, min 0, or a font under 32 px) is drawn at its designed
  // size and is not counted as a label; every label >= 32 px is clamped to MIN_LABEL_PX and recorded.
  const rawSize = fontSizePx(font);
  const artText = opt.artText === true || opt.min === 0 || rawSize < 32;
  const baseFont = artText ? font : clampFont(font, opt.min || undefined);
  const sizePx = fontSizePx(baseFont);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = baseFont;
  if (!artText) {
    const tw = ctx.measureText(String(text)).width + (tracking ? tracking * Math.max(0, String(text).length - 1) : 0);
    let bx = x;
    if (align === 'center') bx = x - tw / 2; else if (align === 'right') bx = x - tw;
    const by = baseline === 'middle' ? y - sizePx * 0.62 : baseline === 'top' ? y - sizePx * 0.18 : y - sizePx * 0.88;
    recordLabel(text, baseFont, { x: bx, y: by, w: tw, h: sizePx * 1.14 });
  }
  ctx.textBaseline = baseline;
  ctx.textAlign = tracking ? 'left' : align;
  ctx.translate(x, y);
  if (rotate) ctx.rotate(rotate);
  if (shadow) { ctx.shadowColor = shadow.color || 'rgba(7,26,31,0.65)'; ctx.shadowBlur = shadow.blur || 8; ctx.shadowOffsetY = shadow.dy || 3; }
  const render = (mode) => {
    if (tracking) {
      const widths = [];
      let total = 0;
      for (const ch of text) { const w = ctx.measureText(ch).width + tracking; widths.push(w); total += w; }
      total -= tracking;
      let sx = align === 'center' ? -total / 2 : align === 'right' ? -total : 0;
      let i = 0;
      for (const ch of text) {
        if (mode === 'fill') ctx.fillText(ch, sx, 0); else ctx.strokeText(ch, sx, 0);
        sx += widths[i++];
      }
    } else {
      if (mode === 'fill') ctx.fillText(text, 0, 0); else ctx.strokeText(text, 0, 0);
    }
  };
  if (stroke) {
    ctx.strokeStyle = stroke; ctx.lineWidth = strokeWidth; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0)';
    render('stroke');
    if (shadow) { ctx.shadowColor = shadow.color || 'rgba(7,26,31,0.65)'; ctx.shadowBlur = shadow.blur || 8; ctx.shadowOffsetY = shadow.dy || 3; }
  }
  ctx.fillStyle = fill;
  render('fill');
  ctx.restore();
}

// Procedural paper grain tile (cached by caller as CanvasPattern)
function makeGrainTile(createCanvas, size = 512, seed = 7) {
  const tile = createCanvas(size, size);
  const g = tile.getContext('2d');
  const rng = makeRng(seed);
  for (let i = 0; i < 5200; i++) {
    const x = rng() * size, y = rng() * size;
    const r = rng.range(0.4, 1.7);
    g.fillStyle = rng.chance(0.55) ? `rgba(255,246,228,${rng.range(0.02, 0.09)})` : `rgba(20,12,8,${rng.range(0.02, 0.08)})`;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(42,27,18,${rng.range(0.015, 0.05)})`;
    g.lineWidth = rng.range(0.4, 1.0);
    const x = rng() * size, y = rng() * size, a = rng() * TAU, l = rng.range(6, 28);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return tile;
}

function applyGrain(ctx, pattern, w, h, alpha = 0.55, op = 'source-over') {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = op;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

module.exports = { registerFonts, roundRect, softEllipse, polygon, smoothPath, drawText, makeGrainTile, applyGrain };
