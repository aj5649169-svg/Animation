'use strict';
// ONE text function for the whole film.
// - measured boxes from ctx.measureText
// - minimum sizes at 1080p: title 64 px, label 40 px, small note 30 px
// - 5% safe area (x 96..1824, y 54..1026)
// - automatic placement against collisions, overflow and clipping, asserted every frame
const { C, FONT, rgba, roundRect, linear } = require('./theme');
const { clamp, easeOutCubic, easeInCubic } = require('./motion');

const W = 1920, H = 1080;
const SAFE = { x0: 96, y0: 54, x1: 1824, y1: 1026, w: 1728, h: 972 };
const PX = { title: 64, label: 40, note: 30 };
const MIN_FOR_SIZE = { title: 64, label: 40, note: 30 };
const GAP = 10;

function cleanText(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...')
    .replace(/\s+/g, ' ').trim();
}

function fontFor(role, weight, style, serif) {
  if (serif) return `${style || 'italic'} ${weight || 500} %SIZE%px ${FONT.serifItalic}`;
  return `${weight || 600} %SIZE%px ${FONT.text}`;
}

function wrapText(ctx, text, font, maxWidth, maxLines) {
  const t = cleanText(text);
  if (!t) return [];
  ctx.save();
  ctx.font = font.replace('%SIZE%', '100');
  const words = t.split(' ');
  ctx.restore();
  // font string has fixed px; caller passes resolved font
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    ctx.save(); ctx.font = font; const width = ctx.measureText(test).width; ctx.restore();
    if (width <= maxWidth || !cur) {
      if (width > maxWidth && !cur) {
        // very long single token: split without changing the minimum font size
        let part = '';
        for (const ch of w) {
          const tt = part + ch;
          ctx.save(); ctx.font = font; const ww = ctx.measureText(tt).width; ctx.restore();
          if (ww > maxWidth && part) { lines.push(part); part = ch; } else part = tt;
        }
        cur = part;
      } else cur = test;
    } else {
      lines.push(cur); cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const err = new Error(`TEXT_TOO_LONG: "${t.slice(0, 60)}" needs ${lines.length} lines, max ${maxLines}`);
    err.code = 'TEXT_TOO_LONG'; throw err;
  }
  return lines;
}

function measureLine(ctx, text, font, align = 'left') {
  ctx.save();
  ctx.font = font;
  const m = ctx.measureText(text);
  const asc = m.actualBoundingBoxAscent || m.emHeightAscent || 0;
  const desc = m.actualBoundingBoxDescent || m.emHeightDescent || 0;
  const width = m.width;
  ctx.restore();
  return { width, asc, desc, font };
}

function roleStyle(spec) {
  const role = spec.role || 'label';
  const plate = spec.plate || (role === 'note' ? 'ink' : role === 'sign' ? 'sign' : 'ink');
  let mainSize = spec.size || (role === 'title' ? PX.title : role === 'note' ? PX.note : PX.label);
  const min = MIN_FOR_SIZE[role === 'brand' ? 'title' : role] || 30;
  if (role === 'brand') mainSize = Math.max(mainSize, 64);
  if (spec.size && spec.size < min) throw new Error(`TEXT_MIN_SIZE_VIOLATION: ${spec.id || spec.text} size ${spec.size} < ${min}`);
  const accent = spec.accent || C.cyan;
  return { role, plate, mainSize, accent, align: spec.align || (spec.anchor === 'tc' || spec.anchor === 'bc' ? 'center' : 'left') };
}

function measureBlock(ctx, spec) {
  const st = roleStyle(spec);
  const maxW = Math.min(spec.maxWidth || (st.role === 'title' ? 1280 : st.role === 'note' ? 1120 : 1040), SAFE.w - 12);
  const padX = st.plate === 'none' ? 4 : 26;
  const padY = st.plate === 'none' ? 2 : 18;
  const maxTextW = maxW - padX * 2 - (st.plate === 'ink' ? 8 : 0);
  const lines = [];
  const mainFont = st.role === 'note'
    ? `500 ${st.mainSize}px ${FONT.text}`
    : `${st.role === 'title' || st.role === 'brand' || st.role === 'sign' ? 700 : 600} ${st.mainSize}px ${FONT.text}`;
  const mainLH = Math.round(st.mainSize * 1.14);
  const mainLines = wrapText(ctx, spec.text, mainFont, maxTextW, spec.maxLines || (st.role === 'title' ? 2 : 2));
  for (const line of mainLines) {
    const m = measureLine(ctx, line, mainFont, st.align);
    lines.push({ text: line, role: st.role === 'brand' ? 'title' : st.role, px: st.mainSize, font: mainFont, lineH: mainLH, ...m, color: st.plate === 'paper' || st.plate === 'chip' || st.plate === 'sign' ? C.ink : C.parchment });
  }
  if (spec.sub) {
    const subSize = Math.max(roleStyle({ role: spec.subRole || (st.role === 'note' ? 'note' : 'note') }).mainSize, spec.subSize || PX.note);
    if (subSize < 30) throw new Error(`TEXT_MIN_SIZE_VIOLATION: subtitle below 30px`);
    const subFont = `italic 500 ${subSize}px ${FONT.serifItalic}`;
    const subLH = Math.round(subSize * 1.2);
    const subLines = wrapText(ctx, spec.sub, subFont, maxTextW, spec.subMaxLines || 2);
    for (const line of subLines) {
      const m = measureLine(ctx, line, subFont, st.align);
      lines.push({ text: line, role: 'note', px: subSize, font: subFont, lineH: subLH, ...m, color: st.plate === 'paper' || st.plate === 'chip' || st.plate === 'sign' ? C.inkSoft : rgba(C.parchment, 0.9) });
    }
  }
  if (!lines.length) throw new Error('empty label');
  const textW = Math.max(...lines.map((l) => l.width));
  const textH = lines.reduce((s, l) => s + l.lineH, 0) + (lines.length > 1 ? 4 : 0);
  const w = Math.ceil(textW + padX * 2 + (st.plate === 'ink' ? 8 : 0));
  const h = Math.ceil(textH + padY * 2);
  return { spec, st, lines, w, h, padX, padY, maxTextW, alpha: 1 };
}

function intersects(a, b, gap = 0) {
  return a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;
}

function anchorCandidates(m, spec, avoid) {
  const { w, h } = m;
  const list = [];
  const push = (x, y) => list.push({ x: Math.round(clamp(x, SAFE.x0, SAFE.x1 - w)), y: Math.round(clamp(y, SAFE.y0, SAFE.y1 - h)) });
  const anchors = Array.isArray(spec.anchor) ? spec.anchor : [spec.anchor || 'tl'];
  for (const anchor of anchors) {
    if (anchor === 'custom') {
      const bx = spec.x - (spec.align === 'center' ? w / 2 : spec.align === 'right' ? w : 0);
      const by = spec.y - (spec.valign === 'middle' ? h / 2 : spec.valign === 'bottom' ? h : 0);
      push(bx, by);
      for (let dy = 20; dy <= 480; dy += 20) { push(bx, by + dy); push(bx, by - dy); }
      for (let dx = 40; dx <= 400; dx += 40) { push(bx + dx, by); push(bx - dx, by); }
      continue;
    }
    if (anchor === 'point') {
      const p = spec.point || [W / 2, H / 2];
      const dx = spec.offsetX === undefined ? 64 : spec.offsetX;
      const dy = spec.offsetY === undefined ? -h / 2 : spec.offsetY;
      const prefs = ['right', 'left', 'above', 'below'];
      for (const side of (spec.sides || prefs)) {
        if (side === 'right') push(p[0] + dx, p[1] + dy);
        else if (side === 'left') push(p[0] - dx - w, p[1] + dy);
        else if (side === 'above') push(p[0] - w / 2, p[1] - 46 - h);
        else if (side === 'below') push(p[0] - w / 2, p[1] + 46);
      }
      for (let i = 1; i <= 6; i++) {
        push(p[0] + dx, p[1] + dy + i * 62); push(p[0] + dx, p[1] + dy - i * 62);
        push(p[0] - dx - w, p[1] + dy + i * 62); push(p[0] - dx - w, p[1] + dy - i * 62);
      }
      continue;
    }
    if (anchor === 'tl') { push(SAFE.x0, SAFE.y0); for (let dy = 24; dy <= 600; dy += 24) push(SAFE.x0, SAFE.y0 + dy); }
    else if (anchor === 'tc') { push((W - w) / 2, SAFE.y0); for (let dy = 24; dy <= 520; dy += 24) push((W - w) / 2, SAFE.y0 + dy); }
    else if (anchor === 'tr') { push(SAFE.x1 - w, SAFE.y0); for (let dy = 24; dy <= 600; dy += 24) push(SAFE.x1 - w, SAFE.y0 + dy); }
    else if (anchor === 'bl') { push(SAFE.x0, SAFE.y1 - h); for (let dy = 24; dy <= 480; dy += 24) push(SAFE.x0, SAFE.y1 - h - dy); }
    else if (anchor === 'bc') { push((W - w) / 2, SAFE.y1 - h); for (let dy = 24; dy <= 480; dy += 24) push((W - w) / 2, SAFE.y1 - h - dy); }
    else if (anchor === 'br') { push(SAFE.x1 - w, SAFE.y1 - h); for (let dy = 24; dy <= 480; dy += 24) push(SAFE.x1 - w, SAFE.y1 - h - dy); }
    else { push(SAFE.x0, SAFE.y0); }
  }
  return list;
}

// Full-frame fallback search: try preferred anchors first, then a coarse grid.
function findPlacement(m, candidates, placed, avoidList) {
  for (const c of candidates) {
    const box = { x: c.x, y: c.y, w: m.w, h: m.h };
    if (box.x < SAFE.x0 || box.y < SAFE.y0 || box.x + box.w > SAFE.x1 || box.y + box.h > SAFE.y1) continue;
    if (placed.some((p) => intersects(box, p.box, GAP))) continue;
    if (avoidList.some((r) => intersects(box, r, GAP))) continue;
    return { box, fallback: false };
  }
  const grid = [];
  for (let y = SAFE.y0; y <= SAFE.y1 - m.h; y += 18) {
    for (let x = SAFE.x0; x <= SAFE.x1 - m.w; x += 24) grid.push({ x, y });
  }
  // Favour positions close to the first preferred candidate.
  const pref = candidates[0] || { x: SAFE.x0, y: SAFE.y0 };
  grid.sort((a, b) => Math.hypot(a.x - pref.x, a.y - pref.y) - Math.hypot(b.x - pref.x, b.y - pref.y));
  for (const c of grid) {
    const box = { x: c.x, y: c.y, w: m.w, h: m.h };
    if (placed.some((p) => intersects(box, p.box, GAP))) continue;
    if (avoidList.some((r) => intersects(box, r, GAP))) continue;
    return { box, fallback: true };
  }
  return null;
}

function drawPlate(ctx, m, box, alpha) {
  const st = m.st, spec = m.spec;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (st.plate === 'ink') {
    ctx.shadowColor = 'rgba(0,0,0,0.38)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fillStyle = linear(ctx, box.x, box.y, box.x + box.w, box.y + box.h, [[0, 'rgba(9,34,39,0.94)'], [1, 'rgba(7,26,31,0.9)']]);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.strokeStyle = rgba(st.accent, 0.62); ctx.lineWidth = 2; ctx.stroke();
    roundRect(ctx, box.x, box.y + 11, 7, box.h - 22, 3); ctx.fillStyle = st.accent; ctx.fill();
  } else if (st.plate === 'paper') {
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    roundRect(ctx, box.x, box.y, box.w, box.h, 10);
    ctx.fillStyle = linear(ctx, box.x, box.y, box.x + box.w, box.y + box.h, [[0, '#FBF1D8'], [1, '#EBD8AE']]);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    roundRect(ctx, box.x, box.y, box.w, box.h, 10);
    ctx.strokeStyle = rgba(C.ink, 0.42); ctx.lineWidth = 2; ctx.stroke();
    roundRect(ctx, box.x, box.y + 9, 6, box.h - 18, 3); ctx.fillStyle = st.accent; ctx.fill();
  } else if (st.plate === 'chip') {
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    roundRect(ctx, box.x, box.y, box.w, box.h, box.h / 2);
    ctx.fillStyle = st.accent; ctx.fill();
    ctx.shadowColor = 'transparent';
    roundRect(ctx, box.x + 3, box.y + 3, box.w - 6, box.h - 6, (box.h - 6) / 2);
    ctx.strokeStyle = rgba(C.ink, 0.28); ctx.lineWidth = 1.5; ctx.stroke();
  } else if (st.plate === 'sign') {
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    roundRect(ctx, box.x, box.y, box.w, box.h, 6);
    ctx.fillStyle = '#F7EED7'; ctx.fill();
    ctx.shadowColor = 'transparent';
    roundRect(ctx, box.x, box.y, box.w, box.h, 6);
    ctx.strokeStyle = st.accent; ctx.lineWidth = 3; ctx.stroke();
    roundRect(ctx, box.x + 5, box.y + 5, box.w - 10, box.h - 10, 3);
    ctx.strokeStyle = rgba(C.ink, 0.26); ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.restore();
}

function drawLabelBlock(ctx, m, box, alpha) {
  const st = m.st, spec = m.spec;
  drawPlate(ctx, m, box, alpha);
  ctx.save();
  ctx.globalAlpha *= alpha;
  const contentX = box.x + m.padX + (st.plate === 'ink' ? 8 : 0);
  const contentW = box.w - m.padX * 2 - (st.plate === 'ink' ? 8 : 0);
  let yy = box.y + m.padY;
  for (let i = 0; i < m.lines.length; i++) {
    const ln = m.lines[i];
    let tx = contentX;
    if (st.align === 'center') tx = contentX + contentW / 2;
    else if (st.align === 'right') tx = contentX + contentW;
    ctx.font = ln.font;
    ctx.textAlign = st.align;
    ctx.textBaseline = 'alphabetic';
    const baseY = yy + (ln.lineH - ln.asc - ln.desc) / 2 + ln.asc;
    if (st.plate === 'none') { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; }
    ctx.fillStyle = ln.color;
    ctx.fillText(ln.text, tx, baseY);
    yy += ln.lineH + (i === 0 && m.lines.length > 1 ? 4 : 0);
  }
  ctx.restore();
  // leader line for point-anchored labels
  if (spec.point && spec.leader !== false) {
    const p = spec.point;
    const cx = clamp(p[0], box.x, box.x + box.w);
    const cy = clamp(p[1], box.y, box.y + box.h);
    const outside = p[0] < box.x ? box.x : p[0] > box.x + box.w ? box.x + box.w : p[1] < box.y ? box.y : p[1] > box.y + box.h ? box.y + box.h : null;
    ctx.save();
    ctx.globalAlpha *= alpha * 0.9;
    ctx.strokeStyle = rgba(spec.accent || C.cyan, 0.86); ctx.lineWidth = 2.2;
    const end = p[0] < box.x ? [box.x, cy] : p[0] > box.x + box.w ? [box.x + box.w, cy] : p[1] < box.y ? [cx, box.y] : [cx, box.y + box.h];
    ctx.beginPath(); ctx.moveTo(end[0], end[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
    ctx.fillStyle = spec.accent || C.cyan;
    ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(C.ink, 0.7); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
}

/**
 * Plan, place, draw and assert labels for one frame.
 * specs: array of objects:
 *  { id, text, sub, role:'title'|'label'|'note'|'brand'|'sign', size, anchor:'tl'|'tc'|'tr'|'bl'|'bc'|'br'|'custom'|'point',
 *    x, y, point:[x,y], align:'left'|'center'|'right', plate:'ink'|'paper'|'chip'|'sign'|'none', accent,
 *    appear:[t0,t1], disappear:[t0,t1], maxWidth, priority, leader:false }
 * opts: { avoid:[{x,y,w,h}], t: seconds, safe:boolean }
 */
function drawLabels(ctx, specs, t, opts = {}) {
  const visible = [];
  for (const raw of specs || []) {
    if (!raw) continue;
    let a = 1;
    if (raw.appear) {
      const [a0, a1] = raw.appear;
      if (t <= a0) continue;
      a = a1 === a0 ? 1 : easeOutCubic(clamp((t - a0) / (a1 - a0)));
    }
    let out = 1;
    if (raw.disappear) {
      const [d0, d1] = raw.disappear;
      if (t >= d1) continue;
      out = d1 === d0 ? 0 : 1 - easeInCubic(clamp((t - d0) / (d1 - d0)));
    }
    const alpha = Math.max(0, Math.min(1, a * out));
    if (alpha <= 0.004) continue;
    const spec = { ...raw, text: cleanText(raw.text), sub: raw.sub ? cleanText(raw.sub) : raw.sub };
    if (!spec.text) throw new Error(`empty text for label ${spec.id || ''}`);
    if (spec.text.includes('\uFFFD')) throw new Error(`replacement glyph in label ${spec.id || ''}`);
    const m = measureBlock(ctx, spec);
    m.alpha = alpha;
    m.priority = spec.priority === undefined ? ({ title: 0, brand: 0, label: 1, sign: 2, note: 3 }[m.st.role] ?? 1) : spec.priority;
    m._order = visible.length;
    visible.push(m);
  }
  visible.sort((a, b) => a.priority - b.priority || (b.spec.appear ? 1 : 0) - (a.spec.appear ? 1 : 0) || a._order - b._order);
  const placed = [];
  const avoidList = (opts.avoid || []).filter(Boolean).map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h }));
  const issues = [];
  for (const m of visible) {
    const cands = anchorCandidates(m, m.spec, avoidList);
    const found = findPlacement(m, cands, placed, avoidList);
    if (!found) {
      issues.push({ type: 'NO_SPACE', text: m.spec.text, id: m.spec.id || null });
      continue;
    }
    placed.push({ box: found.box, m, fallback: found.fallback });
  }
  // draw in the original authoring order (plates below leaders as needed)
  placed.sort((a, b) => a.m._order - b.m._order);
  for (const p of placed) drawLabelBlock(ctx, p.m, p.box, p.m.alpha);
  // assertions on final measured boxes
  const boxes = placed.map((p) => ({
    id: p.m.spec.id || null, text: p.m.lines.map((l) => l.text).join(' '), box: p.box,
    lines: p.m.lines.map((l) => ({ text: l.text, px: l.px, font: l.font, width: +l.width.toFixed(1) })),
    fallback: p.fallback, alpha: p.m.alpha,
  }));
  for (const b of boxes) {
    if (b.box.x < SAFE.x0 - 0.5 || b.box.y < SAFE.y0 - 0.5 || b.box.x + b.box.w > SAFE.x1 + 0.5 || b.box.y + b.box.h > SAFE.y1 + 0.5) {
      issues.push({ type: 'SAFE_MARGIN', id: b.id, text: b.text, box: b.box });
    }
    for (const ln of b.lines) {
      if (ln.role === 'note' && ln.px < 30) issues.push({ type: 'MIN_SIZE', id: b.id, text: ln.text, px: ln.px });
    }
  }
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (intersects(boxes[i].box, boxes[j].box, 0)) {
        issues.push({ type: 'OVERLAP', a: boxes[i].id || boxes[i].text, b: boxes[j].id || boxes[j].text });
      }
    }
  }
  if (opts.safe !== false && issues.length) {
    const err = new Error(`LABEL_LAYOUT_FAILED at t=${t}: ${JSON.stringify(issues).slice(0, 600)}`);
    err.code = 'LABEL_LAYOUT_FAILED'; err.issues = issues;
    throw err;
  }
  return { checked: boxes.length, labels: boxes, issues, boxes: boxes.map((b) => b.box), placed: boxes.map((b) => ({ id: b.id, fallback: b.fallback })) };
}

// Plain text measurement helper (for tests or layout previews; never draws).
function measureLabelsOnly(ctx, specs, t = 0, opts = {}) {
  const fake = { measureText: (s) => ctx.measureText(s), save() {}, restore() {}, font: '' };
  return drawLabelsOnContext(fake, specs, t, opts);
}
function drawLabelsOnContext() { throw new Error('use drawLabels with a canvas context'); }

module.exports = {
  W, H, SAFE, PX, MIN_FOR_SIZE, GAP, cleanText, wrapText, measureLine, measureBlock,
  drawLabels, intersects, anchorCandidates, findPlacement,
};
