'use strict';
// Shared label typography rules (FIXES-M01-M04 item 10): every in-scene label is at least
// MIN_LABEL_PX design pixels. Design space is 1920 wide, so MIN_LABEL_PX = 56 gives 10.5 px em
// at 360 px wide (phone) and 56 px at 1920x1080 (1080p). Labels are recorded for the QA
// label-size check (at 360 px wide and at 1080p).
const { roundRect } = require('./draw_base');

const MIN_LABEL_PX = 56;
const DESIGN_WIDTH = 1920;
const CHECK_360_MIN_EM_PX = 10;
const CHECK_1080_MIN_PX = 56;
const MAX_CHIP_TEXT_WIDTH = 1720;
const MAX_PLATE_TEXT_WIDTH = 1680;

let capture = null;

function beginLabelCapture() { capture = []; }
function endLabelCapture() { const out = capture || []; capture = null; return out; }
function isCapturing() { return capture !== null; }

function parseFont(font) {
  const m = String(font).match(/(\d+(?:\.\d+)?)px/);
  return { size: m ? parseFloat(m[1]) : 32 };
}

function clampFont(font, min = MIN_LABEL_PX) {
  if (typeof font !== 'string') return font;
  const { size } = parseFont(font);
  if (size >= min) return font;
  return font.replace(/(\d+(?:\.\d+)?)px/, `${min}px`);
}

function fontSizePx(font) { return parseFont(font).size; }

function recordLabel(text, font, box) {
  if (!capture) return;
  const size = fontSizePx(font);
  const rec = {
    text: String(text),
    font: String(font),
    designPx: size,
    at360EmPx: +(size * 360 / DESIGN_WIDTH).toFixed(2),
    at360CapPx: +(size * 0.72 * 360 / DESIGN_WIDTH).toFixed(2),
    at1080Px: size,
  };
  if (box) rec.box = { x: +box.x.toFixed(1), y: +box.y.toFixed(1), w: +box.w.toFixed(1), h: +box.h.toFixed(1) };
  capture.push(rec);
}

// Planned-shot label layout check (M06-M16): every drawn label box must stay inside the
// 1920x1080 frame (5 px margin) and must not overlap another label box by more than 25%
// of the smaller box. Labels recorded without a box (legacy scene label capture) are skipped.
function checkLabelLayout(labels) {
  const W = DESIGN_WIDTH, H = 1080, M = 5;
  const items = (labels || []).filter((l) => l && l.box && l.text && String(l.text).trim());
  const overflow = [];
  for (const l of items) {
    const b = l.box;
    if (b.x < M || b.y < M || b.x + b.w > W - M || b.y + b.h > H - M) {
      overflow.push({ text: String(l.text).slice(0, 40), box: b });
    }
  }
  const overlaps = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i].box, b = items[j].box;
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ix <= 0 || iy <= 0) continue;
      const inter = ix * iy, small = Math.min(a.w * a.h, b.w * b.h);
      if (small > 0 && inter / small > 0.25) {
        overlaps.push({ a: String(items[i].text).slice(0, 28), b: String(items[j].text).slice(0, 28), frac: +(inter / small).toFixed(2) });
      }
    }
  }
  return { pass: items.length > 0 && overflow.length === 0 && overlaps.length === 0, checked: items.length, overflow: overflow.slice(0, 8), overlaps: overlaps.slice(0, 8), overflowCount: overflow.length, overlapCount: overlaps.length };
}

// Break a long label into at most `maxLines` lines that fit maxWidth at the given font.
function wrapLines(ctx, text, font, maxWidth, maxLines = 2) {
  ctx.save();
  ctx.font = font;
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width <= maxWidth || !cur) { cur = t; }
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = lines.slice(maxLines - 1).join(' ');
    ctx.restore();
    return kept;
  }
  ctx.restore();
  return lines;
}

// Shared chip: dark pill + accent stroke + large centred text.
function drawChip(ctx, cx, cy, text, accent, alpha, size = MIN_LABEL_PX) {
  if (alpha <= 0.004) return { w: 0, h: 0 };
  const px = Math.max(MIN_LABEL_PX, Number(size) || MIN_LABEL_PX);
  const font = `600 ${px}px "Inter"`;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
  const lines = wrapLines(ctx, text, font, MAX_CHIP_TEXT_WIDTH, 2);
  ctx.font = font;
  const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const w = maxW + 52;
  const lineH = Math.round(px * 1.14);
  const h = lines.length * lineH + 30;
  const x = Math.max(14, Math.min(DESIGN_WIDTH - 14 - w, cx - w / 2));
  const y = cy - h / 2;
  ctx.fillStyle = 'rgba(10,32,38,0.9)';
  ctx.strokeStyle = accent;
  ctx.globalAlpha *= 0.82;
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.globalAlpha /= 0.82;
  for (let i = 0; i < lines.length; i++) {
    const ty = y + 15 + lineH * (i + 0.5) + 1;
    recordLabel(lines[i], font);
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F5DFAC';
    ctx.fillText(lines[i], x + w / 2, ty);
  }
  ctx.restore();
  return { x, y, w, h };
}

// Shared plate: title + optional subtitle, both at the readable minimum size, auto height.
function drawPlate(ctx, x, y, w, h, title, sub, accent, alpha, align = 'left') {
  if (alpha <= 0.004) return { w: 0, h: 0 };
  const titleFont = `600 ${MIN_LABEL_PX}px "Inter"`;
  const subFont = `italic 500 ${MIN_LABEL_PX}px "EB Garamond Italic"`;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
  ctx.font = titleFont;
  const tW = ctx.measureText(title).width;
  ctx.font = subFont;
  const sW = sub ? ctx.measureText(sub).width : 0;
  const autoW = Math.max(w || 0, Math.min(DESIGN_WIDTH - 24 - x, Math.max(tW, sW) + 56));
  const autoH = Math.max(h || 0, sub ? 172 : 102);
  ctx.fillStyle = 'rgba(10,32,38,0.88)';
  ctx.strokeStyle = accent;
  ctx.globalAlpha *= 0.78;
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, autoW, autoH, 12); ctx.fill(); ctx.stroke();
  ctx.globalAlpha /= 0.78;
  ctx.fillStyle = accent;
  roundRect(ctx, x, y + 12, 7, autoH - 24, 3); ctx.fill();
  const tx = align === 'center' ? x + autoW / 2 : x + 28;
  ctx.textAlign = align === 'center' ? 'center' : 'left';
  ctx.textBaseline = 'middle';
  const titleY = sub ? y + 54 : y + autoH / 2 + 1;
  recordLabel(title, titleFont);
  ctx.font = titleFont; ctx.fillStyle = '#F5DFAC';
  ctx.fillText(title, tx, titleY);
  if (sub) {
    recordLabel(sub, subFont);
    ctx.font = subFont;
    ctx.fillStyle = 'rgba(245,223,172,0.88)';
    ctx.fillText(sub, tx, y + 122);
  }
  ctx.restore();
  return { x, y, w: autoW, h: autoH };
}

module.exports = {
  MIN_LABEL_PX, DESIGN_WIDTH, CHECK_360_MIN_EM_PX, CHECK_1080_MIN_PX,
  clampFont, fontSizePx, recordLabel, beginLabelCapture, endLabelCapture, isCapturing,
  drawChip, drawPlate, wrapLines, checkLabelLayout,
};
