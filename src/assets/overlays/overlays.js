'use strict';
// Overlay assets: labels, plates, chips, title cards, footers, counters, timelines, charts,
// arrows, borders and explanatory graphics (cyan/amber only as explanatory colours).
const { defineAsset } = require('../registry');
const { PAL, rgba, mix } = require('../../art/palette');
const { clamp, lerp, smoothstep, easeOutCubic, easeOutBack, TAU, makeRng } = require('../../engine/util');
const { makeGrainTile, roundRect, drawText } = require('../../engine/draw');
const { clampFont, wrapLines } = require('../../engine/type');

const W = 1920, H = 1080;
const SAFE = { x: 96, y: 54 }; // 5% margin

function alphaOf(o) { return o.alpha === undefined ? 1 : clamp(o.alpha); }

function plateDraw(ctx, o) {
  const x = o.x === undefined ? 140 : o.x, y = o.y === undefined ? 140 : o.y;
  const titleFont = clampFont(o.font || '600 40px Inter');
  const subFont = clampFont('500 26px Inter');
  const padX = 28, padY = 22, maxTextW = 1660;
  const titleLines = o.title ? wrapLines(ctx, o.title, titleFont, maxTextW, 2) : [];
  const subLines = o.sub ? wrapLines(ctx, o.sub, subFont, maxTextW, 2) : [];
  const tSize = parseFloat((titleFont.match(/(\d+(?:\.\d+)?)px/) || [0, 56])[1]);
  const sSize = parseFloat((subFont.match(/(\d+(?:\.\d+)?)px/) || [0, 56])[1]);
  const lineH = (sz) => Math.round(sz * 1.16);
  const needW = (lines, font) => {
    if (!lines.length) return 0;
    ctx.save(); ctx.font = font;
    const m = Math.max(...lines.map((l) => ctx.measureText(l).width));
    ctx.restore();
    return m;
  };
  const contentW = Math.max(needW(titleLines, titleFont), needW(subLines, subFont));
  const w = Math.min(1800, Math.max(o.w ? Math.min(o.w, 1800) : 0, Math.round(contentW + padX * 2)));
  const gap = titleLines.length && subLines.length ? 12 : 0;
  const contentH = titleLines.length * lineH(tSize) + gap + subLines.length * lineH(sSize);
  const h = Math.max(o.sub ? 120 : 96, contentH + padY * 2, o.h && !(contentW > (o.w || 0) - padX * 2) ? o.h : 0);
  const a = alphaOf(o), accent = o.accent || PAL.gold;
  ctx.save(); ctx.globalAlpha *= a;
  if (o.slide) ctx.translate(0, (1 - easeOutCubic(a)) * (o.slide === true ? 24 : o.slide));
  ctx.fillStyle = 'rgba(7,26,31,0.35)'; roundRect(ctx, x + 5, y + 7, w, h, 10); ctx.fill();
  ctx.fillStyle = o.theme === 'parchment' ? PAL.parchment : PAL.petrolDeep;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  let cy = y + padY + Math.round(contentH / 2 - (contentH - (titleLines.length * lineH(tSize) + gap + subLines.length * lineH(sSize))) / 2);
  // vertically centre the text block inside the plate
  cy = y + Math.round((h - contentH) / 2);
  for (const line of titleLines) {
    cy += lineH(tSize);
    drawText(ctx, line, x + padX, cy - Math.round(tSize * 0.26), { font: titleFont, fill: o.theme === 'parchment' ? PAL.clayDeep : PAL.parchment });
  }
  if (gap) cy += gap;
  for (const line of subLines) {
    cy += lineH(sSize);
    drawText(ctx, line, x + padX, cy - Math.round(sSize * 0.24), { font: subFont, fill: o.theme === 'parchment' ? PAL.inkSoft : PAL.parchmentDim });
  }
  ctx.restore();
}
defineAsset({
  id: 'overlay.labelPlate', name: 'Label plate', type: 'overlay', countsAsDetail: false,
  description: 'Rounded petrol or parchment plate with gold hairline, title and subtitle; fades/slides in, placed inside the 5% safe margin.',
  settings: ['x', 'y', 'w', 'h', 'title', 'sub', 'accent', 'theme', 'alpha', 'slide', 'font'],
  example: "drawAsset(ctx, 'overlay.labelPlate', { x: 140, y: 120, w: 760, h: 104, title: 'illustrative map', sub: 'generalised, not a survey', alpha: 1 })",
  exampleOpts: { x: 140, y: 120, w: 760, h: 104, title: 'illustrative map', sub: 'generalised, not a survey' },
  usedBy: ['S01', 'S04', 'S08', 'S09', 'S10', 'S11', 'S12', 'S14', 'S15', 'S17', 'S18', 'S19', 'S20', 'S21', 'S22', 'S26', 'S27', 'S30', 'S31', 'S36', 'S40', 'S47', 'S48', 'S49', 'S50', 'S51', 'S52', 'S53', 'S54', 'S55', 'S56', 'S57'],
  render: plateDraw,
});
defineAsset({
  id: 'overlay.chip', name: 'Chip callout', type: 'overlay', countsAsDetail: false,
  description: 'Small pill callout with tinted dot; used for short terms near the object.',
  settings: ['x', 'y', 'text', 'accent', 'size', 'alpha', 'theme'],
  example: "drawAsset(ctx, 'overlay.chip', { x: 1240, y: 180, text: 'cyan = explanatory overlay', accent: PAL.overlayCyan })",
  exampleOpts: { x: 1240, y: 180, text: 'cyan = explanatory overlay', accent: PAL.overlayCyan },
  usedBy: ['S04', 'S10', 'S16', 'S19', 'S20', 'S35', 'S36', 'S40', 'S47', 'S48', 'S57'],
  render: (ctx, o) => {
    const size = o.size || 32, text = o.text || '', a = alphaOf(o);
    ctx.save(); ctx.globalAlpha *= a;
    ctx.font = `600 ${size}px Inter`;
    const w = ctx.measureText(text).width + size * 2.5, h = size * 1.9;
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 120 : o.y;
    ctx.fillStyle = o.theme === 'parchment' ? PAL.parchment : PAL.petrolDeep; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = o.accent || PAL.gold; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = o.accent || PAL.gold; ctx.beginPath(); ctx.arc(x + size * 0.95, y + h / 2, size * 0.24, 0, TAU); ctx.fill();
    drawText(ctx, text, x + size * 1.6, y + h * 0.66, { font: `600 ${size}px Inter`, fill: o.theme === 'parchment' ? PAL.clayDeep : PAL.parchment });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.titleCard', name: 'Title card', type: 'overlay', countsAsDetail: false,
  description: 'Editorial title card: large EB Garamond display line, italic subtitle, gold rule and optional kicker.',
  settings: ['x', 'y', 'title', 'sub', 'kicker', 'align', 'alpha', 'fill', 'size'],
  example: "drawAsset(ctx, 'overlay.titleCard', { x: 960, y: 420, title: 'THE COMBATANTS', sub: 'the Argentine ant', kicker: 'species card', align: 'center' })",
  exampleOpts: { x: 960, y: 430, title: 'THE COMBATANTS', sub: 'Linepithema humile', kicker: 'species card', align: 'center' },
  usedBy: ['S26', 'S31', 'S59', 'S142', 'S160'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 420 : o.y, align = o.align || 'left', fill = o.fill || PAL.parchment;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    if (o.kicker) drawText(ctx, o.kicker.toUpperCase(), x, y - (o.size || 84) * 1.25, { font: '600 30px Inter', fill: PAL.gold, align, tracking: 6 });
    drawText(ctx, o.title || '', x, y, { font: `italic 600 ${o.size || 84}px "EB Garamond"`, fill, align });
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(align === 'center' ? x - 120 : x, y + 24); ctx.lineTo(align === 'center' ? x + 120 : x + 240, y + 24); ctx.stroke();
    if (o.sub) drawText(ctx, o.sub, x, y + 78, { font: '500 34px Inter', fill: PAL.parchmentDim, align });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.footer', name: 'Footer / source note', type: 'overlay', countsAsDetail: false,
  description: 'Small footer line inside the bottom safe margin: illustrative note, estimate caveat or source tag.',
  settings: ['x', 'y', 'text', 'align', 'size', 'fill', 'alpha'],
  example: "drawAsset(ctx, 'overlay.footer', { x: 960, y: 1020, text: 'illustrative · not to scale', align: 'center' })",
  exampleOpts: { x: 960, y: 1020, text: 'illustrative · generalised, not a survey', align: 'center' },
  usedBy: ['S03', 'S09', 'S10', 'S14', 'S17', 'S19', 'S27', 'S36', 'S40', 'S44', 'S47', 'S48', 'S57', 'S60', 'S103'],
  render: (ctx, o) => {
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    drawText(ctx, o.text || '', o.x === undefined ? 960 : o.x, o.y === undefined ? 1020 : o.y, { font: '500 ' + (o.size || 26) + 'px Inter', fill: o.fill || PAL.inkSoft, align: o.align || 'center' });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.legend', name: 'Legend box', type: 'overlay', countsAsDetail: false,
  description: 'Legend with colour swatches and short labels, drawn on a petrol plate in the corner.',
  settings: ['x', 'y', 'items', 'title', 'alpha'],
  example: "drawAsset(ctx, 'overlay.legend', { x: 140, y: 800, title: 'legend', items: [{ color: PAL.overlayCyan, label: 'colony border' }, { color: PAL.overlayAmber, label: 'front line' }] })",
  exampleOpts: { x: 140, y: 800, title: 'legend', items: [{ color: PAL.overlayCyan, label: 'colony border' }, { color: PAL.overlayAmber, label: 'front line' }, { color: PAL.gold, label: 'route (illustrative)' }] },
  usedBy: ['S03', 'S14', 'S40', 'S57'],
  render: (ctx, o) => {
    const items = o.items || [], x = o.x === undefined ? 140 : o.x, y = o.y === undefined ? 800 : o.y;
    const w = o.w || 430, h = 40 + items.length * 44 + (o.title ? 42 : 0);
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.fillStyle = rgba(PAL.petrolDeep, 0.9); roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.strokeStyle = rgba(PAL.goldPale, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
    let yy = y + 40;
    if (o.title) { drawText(ctx, o.title.toUpperCase(), x + 22, yy, { font: '600 22px Inter', fill: PAL.gold, tracking: 3 }); yy += 42; }
    for (const it of items) {
      ctx.strokeStyle = it.color; ctx.lineWidth = 5; ctx.setLineDash(it.dash ? [10, 8] : []); ctx.beginPath(); ctx.moveTo(x + 24, yy - 6); ctx.lineTo(x + 84, yy - 6); ctx.stroke(); ctx.setLineDash([]);
      drawText(ctx, it.label, x + 102, yy, { font: '500 26px Inter', fill: PAL.parchment }); yy += 44;
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.counter', name: 'Estimate counter', type: 'overlay', countsAsDetail: false,
  description: 'Rolling numeric counter with label, badge and footnote; value driven by progress.',
  settings: ['x', 'y', 'value', 'max', 'label', 'sub', 'badge', 'format', 'alpha', 'w'],
  example: "drawAsset(ctx, 'overlay.counter', { x: 960, y: 300, value: 1000000, max: 30000000, label: 'workers a year', sub: \"researchers' estimate\", badge: 'ESTIMATE' })",
  exampleOpts: { x: 960, y: 300, value: 14000000, max: 30000000, label: 'workers a year', sub: "researchers' estimate", badge: 'ESTIMATE' },
  usedBy: ['S17', 'S59'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 300 : o.y, w = o.w || 720;
    const v = Math.round(o.value === undefined ? 0 : o.value);
    const str = o.format ? o.format(v) : v.toLocaleString('en-US');
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.fillStyle = rgba(PAL.petrolDeep, 0.92); roundRect(ctx, x - w / 2, y - 70, w, 220, 18); ctx.fill(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4; ctx.stroke();
    drawText(ctx, str, x, y + 34, { font: '700 92px Inter', fill: PAL.goldPale, align: 'center', tracking: 4 });
    drawText(ctx, o.label || '', x, y + 82, { font: '600 30px Inter', fill: PAL.parchment, align: 'center' });
    if (o.sub) drawText(ctx, o.sub, x, y + 120, { font: '500 24px Inter', fill: PAL.parchmentDim, align: 'center' });
    if (o.badge) { ctx.fillStyle = PAL.overlayAmber; roundRect(ctx, x + w / 2 - 170, y - 96, 170, 46, 10); ctx.fill(); drawText(ctx, o.badge, x + w / 2 - 85, y - 65, { font: '700 22px Inter', fill: PAL.petrolDeep, align: 'center', tracking: 2 }); }
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.timeline', name: 'Timeline', type: 'overlay', countsAsDetail: false,
  description: 'Horizontal timeline with labelled ticks and a moving marker; progress fills ticks.',
  settings: ['x', 'y', 'w', 'ticks', 'progress', 'label', 'fill', 'alpha'],
  example: "drawAsset(ctx, 'overlay.timeline', { x: 200, y: 900, w: 1520, ticks: ['1850s', '1900', '1950', '2000', 'today'], progress: 0.6 })",
  exampleOpts: { x: 200, y: 880, w: 1520, ticks: ['1850s', '1900', '1950', '2000', 'today'], progress: 0.62, label: 'one shared barcode for over a century' },
  usedBy: ['S21', 'S68', 'S69', 'S70', 'S96'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 200 : o.x, y = o.y === undefined ? 880 : o.y, w = o.w || 1520, ticks = o.ticks || [], p = o.progress === undefined ? 0.5 : clamp(o.progress);
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = rgba(PAL.parchment, 0.45); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
    ctx.strokeStyle = o.fill || PAL.gold; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * p, y); ctx.stroke();
    ticks.forEach((tk, i) => {
      const tx = x + w * (ticks.length > 1 ? i / (ticks.length - 1) : 0);
      ctx.fillStyle = i / Math.max(1, ticks.length - 1) <= p ? (o.fill || PAL.gold) : PAL.parchmentDim; ctx.beginPath(); ctx.arc(tx, y, 11, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.petrolDeep; ctx.lineWidth = 3; ctx.stroke();
      drawText(ctx, String(tk), tx, y + 48, { font: '600 26px Inter', fill: PAL.parchment, align: 'center' });
    });
    const px = x + w * p; ctx.fillStyle = PAL.white; ctx.beginPath(); ctx.moveTo(px, y - 34); ctx.lineTo(px + 18, y - 14); ctx.lineTo(px - 18, y - 14); ctx.closePath(); ctx.fill();
    if (o.label) drawText(ctx, o.label, x + w / 2, y - 52, { font: 'italic 600 38px "EB Garamond"', fill: PAL.parchment, align: 'center' });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.meter', name: 'Horizontal meter / bar', type: 'overlay', countsAsDetail: false,
  description: 'Labelled bar meter with value fill; used for diversity, volume and comparison diagrams.',
  settings: ['x', 'y', 'w', 'h', 'value', 'label', 'valueText', 'fill', 'alpha'],
  example: "drawAsset(ctx, 'overlay.meter', { x: 300, y: 700, w: 900, h: 44, value: 0.12, label: 'genetic diversity', valueText: 'very low' })",
  exampleOpts: { x: 270, y: 720, w: 980, h: 48, value: 0.12, label: 'genetic diversity', valueText: 'very low', fill: PAL.overlayAmber },
  usedBy: ['S68', 'S106', 'S107', 'S108', 'S115', 'S117'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 300 : o.x, y = o.y === undefined ? 700 : o.y, w = o.w || 900, h = o.h || 44, v = clamp(o.value === undefined ? 0.5 : o.value);
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    if (o.label) drawText(ctx, o.label, x, y - 18, { font: '600 30px Inter', fill: PAL.parchment });
    ctx.fillStyle = rgba(PAL.parchment, 0.2); roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = o.fill || PAL.gold; roundRect(ctx, x, y, Math.max(h, w * v), h, h / 2); ctx.fill();
    ctx.strokeStyle = rgba(PAL.parchment, 0.5); ctx.lineWidth = 2.5; roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
    if (o.valueText) drawText(ctx, o.valueText, x + w + 24, y + h * 0.72, { font: '600 28px Inter', fill: o.fill || PAL.goldPale });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.arrow', name: 'Arrow', type: 'overlay', countsAsDetail: false,
  description: 'Straight or curved arrow with head, optional dashed shaft and draw-on progress; explanatory cyan/amber or palette/gold.',
  settings: ['x1', 'y1', 'x2', 'y2', 'progress', 'color', 'width', 'dash', 'curve', 'head'],
  example: "drawAsset(ctx, 'overlay.arrow', { x1: 400, y1: 720, x2: 1400, y2: 720, color: PAL.overlayAmber, progress: 1, dash: true })",
  exampleOpts: { x1: 380, y1: 740, x2: 1460, y2: 640, color: PAL.overlayAmber, progress: 1, dash: true, curve: -90 },
  usedBy: ['S14', 'S19', 'S20', 'S46', 'S96', 'S105', 'S109', 'S149'],
  render: (ctx, o) => {
    const p = o.progress === undefined ? 1 : clamp(o.progress), x1 = o.x1 === undefined ? 400 : o.x1, y1 = o.y1 === undefined ? 720 : o.y1;
    const x2 = o.x2 === undefined ? 1400 : o.x2, y2 = o.y2 === undefined ? 720 : o.y2, curve = o.curve || 0;
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + curve;
    const col = o.color || PAL.gold, w = o.width || 14;
    const pt = (u) => { const mt = 1 - u; return [mt * mt * x1 + 2 * mt * u * cx + u * u * x2, mt * mt * y1 + 2 * mt * u * cy + u * u * y2]; };
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; if (o.dash) ctx.setLineDash([28, 18]);
    ctx.beginPath(); ctx.moveTo(x1, y1);
    const steps = 30;
    for (let i = 1; i <= steps * p; i++) { const [px, py] = pt(i / steps); ctx.lineTo(px, py); }
    ctx.stroke(); ctx.setLineDash([]);
    if (p > 0.05) {
      const [tx, ty] = pt(p), [bx, by] = pt(Math.max(0, p - 0.06)), ang = Math.atan2(ty - by, tx - bx), hs = (o.head || 46);
      ctx.fillStyle = col; ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(hs, 0); ctx.lineTo(-hs * 0.6, -hs * 0.55); ctx.lineTo(-hs * 0.3, 0); ctx.lineTo(-hs * 0.6, hs * 0.55); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.borderLine', name: 'Border line with ticks', type: 'overlay', countsAsDetail: false,
  description: 'Explanatory dashed border line with ticks and travelling dashes; cyan colony border or amber front line.',
  settings: ['x', 'y0', 'y1', 't', 'accent', 'alpha', 'ticks', 'width', 'horizontal'],
  example: "drawAsset(ctx, 'overlay.borderLine', { x: 960, y0: 400, y1: 900, t, accent: PAL.overlayCyan, ticks: 12 })",
  exampleOpts: { x: 960, y0: 360, y1: 880, t: 0.6, accent: PAL.overlayCyan, ticks: 12 },
  usedBy: ['S12', 'S14', 'S18', 'S20', 'S21', 'S44', 'S56', 'S70', 'S74', 'S144'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y0 = o.y0 === undefined ? 360 : o.y0, y1 = o.y1 === undefined ? 900 : o.y1, t = o.t || 0;
    const col = o.accent || PAL.overlayCyan, n = o.ticks || 12, w = o.width || 4;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -t * 30; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i <= n; i++) { const yy = lerp(y0, y1, i / n); ctx.beginPath(); ctx.moveTo(x - 16, yy); ctx.lineTo(x + 16, yy); ctx.lineWidth = 2.6; ctx.stroke(); }
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.callout', name: 'Callout with leader line', type: 'overlay', countsAsDetail: false,
  description: 'Leader line from an anchor point to a label plate; plate stays inside the safe margin.',
  settings: ['ax', 'ay', 'x', 'y', 'w', 'h', 'title', 'accent', 'alpha'],
  example: "drawAsset(ctx, 'overlay.callout', { ax: 980, ay: 560, x: 1180, y: 220, title: 'front corridor' })",
  exampleOpts: { ax: 900, ay: 560, x: 1180, y: 240, w: 420, h: 96, title: 'front corridor', accent: PAL.overlayCyan },
  usedBy: ['S10', 'S11', 'S14', 'S47', 'S48', 'S51', 'S57', 'S60', 'S66', 'S134'],
  render: (ctx, o) => {
    const ax = o.ax === undefined ? 900 : o.ax, ay = o.ay === undefined ? 560 : o.ay, x = o.x === undefined ? 1180 : o.x, y = o.y === undefined ? 240 : o.y;
    const w = o.w || 420, h = o.h || 96, col = o.accent || PAL.overlayCyan;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ax, ay, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.petrolDeep; roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    drawText(ctx, o.title || '', x + 24, y + h * 0.64, { font: '600 34px Inter', fill: PAL.parchment });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.annotation', name: 'Inline annotation', type: 'overlay', countsAsDetail: false,
  description: 'Short text with a hairline underline and optional tick, for terms beside the object.',
  settings: ['x', 'y', 'text', 'sub', 'align', 'fill', 'alpha', 'size'],
  example: "drawAsset(ctx, 'overlay.annotation', { x: 960, y: 240, text: 'ants smell, they do not recognise by sight', sub: 'cuticular hydrocarbons' })",
  exampleOpts: { x: 960, y: 200, text: 'recognition is chemical', sub: 'conceptual · explanatory overlay', align: 'center' },
  usedBy: ['S61', 'S62', 'S63', 'S64', 'S67', 'S69', 'S72', 'S117', 'S120', 'S121', 'S122'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 200 : o.y, align = o.align || 'left';
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    drawText(ctx, o.text || '', x, y, { font: '600 ' + (o.size || 36) + 'px Inter', fill: o.fill || PAL.parchment, align });
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(align === 'center' ? x - 90 : x, y + 16); ctx.lineTo(align === 'center' ? x + 90 : x + (o.size || 36) * 4, y + 16); ctx.stroke();
    if (o.sub) drawText(ctx, o.sub, x, y + 52, { font: 'italic 500 28px "EB Garamond"', fill: PAL.parchmentDim, align });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.illustrativeTag', name: 'Illustrative watermark tag', type: 'overlay', countsAsDetail: false,
  description: 'Corner tag marking a map or diagram as illustrative / conceptual; small but phone-legible.',
  settings: ['x', 'y', 'text', 'alpha', 'theme'],
  example: "drawAsset(ctx, 'overlay.illustrativeTag', { x: 96, y: 1004, text: 'illustrative · not a survey' })",
  exampleOpts: { x: 96, y: 1000, text: 'illustrative · not a survey' },
  usedBy: ['S03', 'S09', 'S10', 'S27', 'S36', 'S40', 'S57', 'S62', 'S103', 'S108', 'S116'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 96 : o.x, y = o.y === undefined ? 1000 : o.y;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.font = '600 22px Inter'; const w = ctx.measureText(o.text || '').width + 32;
    ctx.fillStyle = o.theme === 'parchment' ? rgba(PAL.parchment, 0.85) : rgba(PAL.petrolDeep, 0.78); roundRect(ctx, x, y - 26, w, 38, 8); ctx.fill();
    drawText(ctx, o.text || '', x + 16, y, { font: '600 22px Inter', fill: o.theme === 'parchment' ? PAL.clayDeep : PAL.parchmentDim });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.contactRing', name: 'Contact ring (cyan)', type: 'overlay', countsAsDetail: false,
  description: 'Cyan explanatory contact ring with pulse expanding from a point.',
  settings: ['x', 'y', 'r', 't', 'alpha', 'color'],
  example: "drawAsset(ctx, 'overlay.contactRing', { x: 960, y: 640, r: 60, t })",
  exampleOpts: { x: 960, y: 600, r: 70, t: 0.4 },
  usedBy: ['S12', 'S43', 'S53', 'S54', 'S55', 'S65'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 600 : o.y, r = o.r || 60, t = o.t || 0;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = o.color || PAL.overlayCyan; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r + 6 * Math.sin(TAU * 0.9 * t), 0, TAU); ctx.stroke();
    ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(x, y, r + 28 + 14 * ((t * 0.4) % 1), 0, TAU); ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.targetRing', name: 'Target ring (amber)', type: 'overlay', countsAsDetail: false,
  description: 'Amber explanatory target reticle with ticks and rotating dashed ring.',
  settings: ['x', 'y', 'r', 't', 'alpha', 'color'],
  example: "drawAsset(ctx, 'overlay.targetRing', { x: 960, y: 560, r: 120, t })",
  exampleOpts: { x: 960, y: 540, r: 150, t: 0.5 },
  usedBy: ['S68', 'S71', 'S72'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 540 : o.y, r = o.r || 130, t = o.t || 0, col = o.color || PAL.overlayAmber;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = col; ctx.lineWidth = 4;
    ctx.setLineDash([18, 12]); ctx.lineDashOffset = -t * 26; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r - 16), y + Math.sin(a) * (r - 16)); ctx.lineTo(x + Math.cos(a) * (r + 22), y + Math.sin(a) * (r + 22)); ctx.stroke(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.pathArc', name: 'Dashed route arc / travelling pulse', type: 'overlay', countsAsDetail: false,
  description: 'Quadratic dashed route arc with travelling pulse dots; used for spread routes, supercolony arcs and network links.',
  settings: ['points', 't', 'progress', 'color', 'width', 'pulse', 'alpha', 'nodeDots'],
  example: "drawAsset(ctx, 'overlay.pathArc', { points: [[300, 760], [960, 220], [1600, 700]], t, color: PAL.overlayCyan, pulse: true })",
  exampleOpts: { points: [[260, 800], [960, 160], [1660, 760]], t: 0.6, color: PAL.overlayCyan, pulse: true, nodeDots: true },
  usedBy: ['S03', 'S37', 'S40', 'S44', 'S47', 'S48', 'S57', 'S58', 'S59', 'S65'],
  render: (ctx, o) => {
    const pts = o.points || [[260, 800], [960, 160], [1660, 760]], p = o.progress === undefined ? 1 : clamp(o.progress), t = o.t || 0;
    const col = o.color || PAL.overlayCyan, w = o.width || 4;
    const [A, C, B] = pts, q = (u) => { const mt = 1 - u; return [mt * mt * A[0] + 2 * mt * u * C[0] + u * u * B[0], mt * mt * A[1] + 2 * mt * u * C[1] + u * u * B[1]]; };
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -t * 30; ctx.lineCap = 'round';
    ctx.beginPath(); for (let i = 0; i <= 40 * p; i++) { const [px, py] = q(i / 40); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.setLineDash([]);
    if (o.pulse) for (let k = 0; k < 3; k++) { const u = ((t * 0.35 + k / 3) % 1) * p, [px, py] = q(u); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.fill(); ctx.fillStyle = rgba(PAL.white, 0.8); ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU); ctx.fill(); }
    if (o.nodeDots) for (const pt of [A, B]) { ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(pt[0], pt[1], 9, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.petrolDeep; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.barcode', name: 'Chemical barcode (conceptual cuticular hydrocarbon strip)', type: 'overlay', countsAsDetail: false,
  description: 'Conceptual hydrocarbon barcode: a strip of bars whose pattern shifts between colonies; marked conceptual. Used as an explanatory overlay only.',
  settings: ['x', 'y', 'w', 'h', 'pattern', 'shift', 't', 'color', 'alpha', 'label'],
  example: "drawAsset(ctx, 'overlay.barcode', { x: 420, y: 360, w: 1080, h: 140, pattern: 'main', shift: 0.04, t, label: 'main megacolony' })",
  exampleOpts: { x: 360, y: 420, w: 1200, h: 150, pattern: 'shifted', shift: 0.18, t: 0.5, label: 'Lake Hodges colony' },
  usedBy: ['S62', 'S63', 'S64', 'S65', 'S66', 'S67', 'S68', 'S69', 'S70', 'S71', 'S72', 'S73', 'S74', 'S75', 'S118', 'S144', 'S145', 'S146', 'S157'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 360 : o.x, y = o.y === undefined ? 420 : o.y, w = o.w || 1200, h = o.h || 150;
    const pat = o.pattern || 'main', shift = o.shift === undefined ? (pat === 'shifted' ? 0.16 : 0) : o.shift, t = o.t || 0;
    const rng = makeRng('barcode-' + pat);
    const bars = pat === 'main' ? [3, 1, 2, 4, 1, 2, 3, 1, 4, 2, 1, 3, 2, 4, 1, 3] : [3, 1, 2, 4, 1, 2, 3, 1, 3, 1, 4, 2, 1, 3, 2, 4];
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.fillStyle = rgba(PAL.petrolDeep, 0.9); roundRect(ctx, x - 26, y - 26, w + 52, h + 86, 16); ctx.fill();
    ctx.strokeStyle = o.color || PAL.overlayCyan; ctx.lineWidth = 4; ctx.stroke();
    const unit = w / (bars.length * 5 + 2);
    let cx = x;
    bars.forEach((bn, i) => {
      const bw = bn * unit, mid = Math.abs(i - bars.length / 2);
      const shiftPx = shift * w * (i % 2 ? 1 : -1) * 0.5 * (0.4 + mid / bars.length);
      const bh = h * (0.55 + 0.35 * Math.abs(Math.sin(i * 1.7 + (pat === 'shifted' ? shift * 8 : 0)))) + 4 * Math.sin(TAU * 0.7 * t + i);
      ctx.fillStyle = i % 3 === 0 ? (o.color || PAL.overlayCyan) : PAL.parchment;
      const bx = cx + shiftPx;
      roundRect(ctx, bx, y + (h - bh) / 2, bw * 0.62, bh, 4); ctx.fill();
      if (pat === 'shifted' && i === 8) { ctx.fillStyle = PAL.overlayAmber; ctx.beginPath(); ctx.arc(bx + bw * 0.31, y - 4, 9, 0, TAU); ctx.fill(); }
      cx += bw;
    });
    // tick marks + label
    ctx.strokeStyle = rgba(PAL.parchmentDim, 0.5); ctx.lineWidth = 2;
    for (let i = 0; i <= 20; i++) { const tx = x + (i / 20) * w; ctx.beginPath(); ctx.moveTo(tx, y + h + 4); ctx.lineTo(tx, y + h + 16); ctx.stroke(); }
    if (o.label) drawText(ctx, o.label, x, y - 42, { font: 'italic 600 40px "EB Garamond"', fill: PAL.parchment });
    drawText(ctx, 'conceptual overlay', x + w, y - 42, { font: '500 24px Inter', fill: PAL.parchmentDim, align: 'right' });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.scentPattern', name: 'Scent pattern cloud (conceptual)', type: 'overlay', countsAsDetail: false,
  description: 'Simplified conceptual scent pattern: concentric dashed hydrocarbon rings around a worker, removed before returning to the physical scene.',
  settings: ['x', 'y', 'r', 't', 'color', 'alpha', 'label', 'shift'],
  example: "drawAsset(ctx, 'overlay.scentPattern', { x: 760, y: 500, r: 150, t, color: PAL.overlayCyan, label: 'scent: main' })",
  exampleOpts: { x: 960, y: 500, r: 170, t: 0.5, color: PAL.overlayCyan, label: 'conceptual scent pattern' },
  usedBy: ['S61', 'S62', 'S63', 'S67', 'S69'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 500 : o.y, r = o.r || 160, t = o.t || 0, col = o.color || PAL.overlayCyan;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = rgba(col, 0.85 - i * 0.18); ctx.lineWidth = 4 - i * 0.5; ctx.setLineDash([12 + i * 6, 10 + i * 4]); ctx.lineDashOffset = (i % 2 ? -1 : 1) * t * 22;
      ctx.beginPath(); ctx.arc(x, y, r * (0.35 + i * 0.22) + 4 * Math.sin(TAU * 0.6 * t + i), 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
    for (let k = 0; k < 3; k++) { const a = t * 0.6 + k * 2.1; ctx.fillStyle = rgba(PAL.goldPale, 0.75); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.8, y + Math.sin(a * 0.8) * r * 0.6, 6, 0, TAU); ctx.fill(); }
    if (o.label) drawText(ctx, o.label, x, y + r + 44, { font: '600 28px Inter', fill: col, align: 'center' });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.chartBars', name: 'Bar chart comparison', type: 'overlay', countsAsDetail: false,
  description: 'Horizontal or vertical bar chart with labels and values; used for diversity, volume and strength/flaw diagrams.',
  settings: ['x', 'y', 'w', 'h', 'bars', 'title', 'alpha', 'vertical'],
  example: "drawAsset(ctx, 'overlay.chartBars', { x: 300, y: 260, w: 1320, h: 560, title: 'genetic diversity', bars: [{ label: 'normal colony', value: 0.8 }, { label: 'megacolony', value: 0.1, accent: PAL.overlayAmber }] })",
  exampleOpts: { x: 300, y: 250, w: 1320, h: 560, title: 'genetic diversity', bars: [{ label: 'normal population', value: 0.82 }, { label: 'mega colony', value: 0.1, accent: PAL.overlayAmber }] },
  usedBy: ['S106', 'S107', 'S115', 'S117', 'S118', 'S119', 'S120'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 300 : o.x, y = o.y === undefined ? 250 : o.y, w = o.w || 1320, h = o.h || 560, bars = o.bars || [];
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.fillStyle = rgba(PAL.petrolDeep, 0.88); roundRect(ctx, x - 40, y - 60, w + 80, h + 110, 18); ctx.fill(); ctx.strokeStyle = rgba(PAL.goldPale, 0.4); ctx.lineWidth = 3; ctx.stroke();
    if (o.title) drawText(ctx, o.title, x, y - 6, { font: 'italic 600 46px "EB Garamond"', fill: PAL.parchment });
    const rowH = (h - 80) / Math.max(1, bars.length);
    bars.forEach((b, i) => {
      const by = y + 60 + i * rowH;
      drawText(ctx, b.label, x, by, { font: '600 30px Inter', fill: PAL.parchment });
      ctx.fillStyle = rgba(PAL.parchment, 0.18); roundRect(ctx, x, by + 20, w, 48, 24); ctx.fill();
      ctx.fillStyle = b.accent || PAL.gold; roundRect(ctx, x, by + 20, Math.max(48, w * clamp(b.value)), 48, 24); ctx.fill();
      ctx.strokeStyle = rgba(PAL.parchment, 0.4); ctx.lineWidth = 2.5; roundRect(ctx, x, by + 20, w, 48, 24); ctx.stroke();
      if (b.valueText) drawText(ctx, b.valueText, x + w + 0, by + 56, { font: '600 26px Inter', fill: b.accent || PAL.goldPale, align: 'right' });
    });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.chartVolume', name: 'Volume comparison (ants to trash bags)', type: 'overlay', countsAsDetail: false,
  description: 'Volume comparison block: dead-ant pile icon count equals two standard trash bags, with equation line and labelled values.',
  settings: ['x', 'y', 'scale', 't', 'alpha', 'label'],
  example: "drawAsset(ctx, 'overlay.chartVolume', { x: 960, y: 620, scale: 1.2 })",
  exampleOpts: { x: 960, y: 600, scale: 1.4 },
  usedBy: ['S109', 'S110'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 600 : o.y, s = o.scale === undefined ? 1.2 : o.scale;
    const { drawAsset } = require('../registry');
    // Positions and sizes are scaled explicitly (no ctx.scale) so label boxes are recorded in 1920x1080 design space.
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    // ant pile block (left)
    for (let i = 0; i < 26; i++) {
      const px = -520 + (i % 9) * 22 + (Math.floor(i / 9) % 2) * 10, py = 40 - Math.floor(i / 9) * 16 + (i % 3) * 4;
      ctx.save(); ctx.translate(x + px * s, y + py * s); ctx.scale(0.34 * s, 0.34 * s); drawAsset(ctx, 'character.fallen', { x: 0, y: 0, scale: 1, rot: (i % 5 - 2) * 0.3, marks: i % 3 }); ctx.restore();
    }
    drawText(ctx, '1,000,000 dead workers', x - 420 * s, y + 120 * s, { font: `600 ${Math.round(34 * s)}px Inter`, fill: PAL.parchment, align: 'center' });
    drawText(ctx, 'tiny individual volume', x - 420 * s, y + 160 * s, { font: `500 ${Math.round(26 * s)}px Inter`, fill: PAL.parchmentDim, align: 'center' });
    // equals sign
    drawText(ctx, '≈', x, y + 60 * s, { font: `700 ${Math.round(110 * s)}px Inter`, fill: PAL.gold, align: 'center' });
    // two bags (right)
    drawAsset(ctx, 'prop.trashBag', { x: x + 330 * s, y: y + 60 * s, scale: 1.25 * s });
    drawAsset(ctx, 'prop.trashBag', { x: x + 520 * s, y: y + 66 * s, scale: 1.15 * s });
    drawText(ctx, 'a couple of standard trash bags', x + 420 * s, y + 150 * s, { font: `600 ${Math.round(32 * s)}px Inter`, fill: PAL.parchment, align: 'center' });
    drawText(ctx, 'illustrative estimate', x + 420 * s, y + 188 * s, { font: `500 ${Math.round(24 * s)}px Inter`, fill: PAL.parchmentDim, align: 'center' });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.fractureLine', name: 'Fracture line (amber)', type: 'overlay', countsAsDetail: false,
  description: 'Jagged amber fracture line with ember ticks that splits a cooperative network into two factions.',
  settings: ['x', 'y0', 'y1', 't', 'progress', 'alpha', 'color'],
  example: "drawAsset(ctx, 'overlay.fractureLine', { x: 960, y0: 300, y1: 860, t, progress: 0.8 })",
  exampleOpts: { x: 960, y0: 300, y1: 860, t: 0.5, progress: 0.85 },
  usedBy: ['S60', 'S73', 'S74', 'S75', 'S123', 'S144', 'S145', 'S146'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y0 = o.y0 === undefined ? 300 : o.y0, y1 = o.y1 === undefined ? 860 : o.y1, p = o.progress === undefined ? 1 : clamp(o.progress), t = o.t || 0;
    const col = o.color || PAL.overlayAmber, rng = makeRng('fracture');
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
    const steps = 14, yEnd = lerp(y0, y1, p);
    ctx.beginPath(); ctx.moveTo(x, y0);
    for (let i = 1; i <= steps; i++) { const yy = lerp(y0, yEnd, i / steps); ctx.lineTo(x + (i % 2 ? 26 : -22) + rng.range(-6, 6), yy); }
    ctx.stroke();
    for (let i = 0; i < 5; i++) { const yy = lerp(y0, yEnd, (i + 0.5) / 5 + 0.03 * Math.sin(TAU * t + i)); ctx.fillStyle = rgba(PAL.goldPale, 0.7); ctx.beginPath(); ctx.arc(x + (i % 2 ? 40 : -36), yy, 5, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.supplyLine', name: 'Supply line diagram', type: 'overlay', countsAsDetail: false,
  description: 'Rear-to-front supply line with nodes, arrows, depot markers and a boundary; marked explanatory.',
  settings: ['x', 'y', 'w', 'h', 't', 'progress', 'alpha'],
  example: "drawAsset(ctx, 'overlay.supplyLine', { x: 240, y: 420, w: 1440, h: 320, t, progress: 0.7 })",
  exampleOpts: { x: 240, y: 420, w: 1440, h: 320, t: 0.5, progress: 0.7 },
  usedBy: ['S79', 'S87', 'S88', 'S89', 'S90'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 240 : o.x, y = o.y === undefined ? 420 : o.y, w = o.w || 1440, h = o.h || 320, t = o.t || 0, p = o.progress === undefined ? 0.7 : clamp(o.progress);
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = PAL.overlayCyan; ctx.lineWidth = 5; ctx.setLineDash([24, 14]); ctx.lineDashOffset = -t * 36;
    ctx.beginPath(); ctx.moveTo(x, y + h * 0.5); ctx.lineTo(x + w * p, y + h * 0.5); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 5; i++) {
      const nx = x + (w * p) * (i / 4), ny = y + h * 0.5;
      ctx.fillStyle = i === 4 ? PAL.overlayAmber : PAL.gold; ctx.beginPath(); ctx.arc(nx, ny, 14, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.petrolDeep; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = rgba(PAL.parchmentDim, 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(nx, ny - 18); ctx.lineTo(nx, y + h); ctx.stroke();
    }
    drawText(ctx, 'rear · depots', x, y + h + 44, { font: '600 26px Inter', fill: PAL.parchmentDim });
    drawText(ctx, 'front line', x + w, y + h + 44, { font: '600 26px Inter', fill: PAL.overlayAmber, align: 'right' });
    drawText(ctx, 'supply chain · illustrative', x + w / 2, y - 28, { font: 'italic 600 38px "EB Garamond"', fill: PAL.parchment, align: 'center' });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.dayNightDial', name: 'Day-night arc dial', type: 'overlay', countsAsDetail: false,
  description: 'Arc dial with travelling sun/moon marker showing 24 h continuous combat; explanatory, no text-heavy captions.',
  settings: ['x', 'y', 'r', 'progress', 'alpha'],
  example: "drawAsset(ctx, 'overlay.dayNightDial', { x: 240, y: 240, r: 90, progress: 0.6 })",
  exampleOpts: { x: 300, y: 250, r: 96, progress: 0.62 },
  usedBy: ['S18', 'S98', 'S99', 'S100'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 300 : o.x, y = o.y === undefined ? 250 : o.y, r = o.r || 90, p = o.progress === undefined ? 0.5 : clamp(o.progress);
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.strokeStyle = rgba(PAL.parchment, 0.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, Math.PI, TAU); ctx.stroke();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r, Math.PI, Math.PI + Math.PI * p); ctx.stroke();
    for (let i = 0; i <= 6; i++) { const a = Math.PI + Math.PI * (i / 6); ctx.fillStyle = PAL.parchmentDim; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 5, 0, TAU); ctx.fill(); }
    const a = Math.PI + Math.PI * p, mx = x + Math.cos(a) * r, my = y + Math.sin(a) * r;
    ctx.fillStyle = p < 0.5 ? PAL.gold : PAL.parchment; ctx.beginPath(); ctx.arc(mx, my, 13, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.petrolDeep; ctx.lineWidth = 3; ctx.stroke();
    drawText(ctx, '24 h', x, y + 34, { font: '600 24px Inter', fill: PAL.parchmentDim, align: 'center' });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.brandStamp', name: 'DEBUNKER close stamp + @DEBUNKER69', type: 'overlay', countsAsDetail: false,
  description: 'Final close motif: DEBUNKER stamp, @DEBUNKER69 handle and simple thanks with an ant-trail underline; no unrelated creator name or claims.',
  settings: ['x', 'y', 't', 'alpha', 'progress'],
  example: "drawAsset(ctx, 'overlay.brandStamp', { x: 960, y: 540, t, progress: 1 })",
  exampleOpts: { x: 960, y: 520, t: 0.5, progress: 1 },
  usedBy: ['S160'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 520 : o.y, p = o.progress === undefined ? 1 : clamp(o.progress), t = o.t || 0;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    ctx.fillStyle = rgba(PAL.petrolDeep, 0.9); roundRect(ctx, x - 430, y - 220, 860, 440, 26); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 5; ctx.stroke();
    drawText(ctx, 'DEBUNKER', x, y - 60, { font: '700 108px Inter', fill: PAL.parchment, align: 'center', tracking: 10 });
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 260, y - 24); ctx.lineTo(x + 260, y - 24); ctx.stroke();
    drawText(ctx, '@DEBUNKER69', x, y + 44, { font: '600 44px Inter', fill: PAL.goldPale, align: 'center', tracking: 4 });
    drawText(ctx, 'thanks for watching', x, y + 108, { font: 'italic 600 40px "EB Garamond"', fill: PAL.parchmentDim, align: 'center' });
    // ant-trail motif: tiny walking workers along the bottom edge
    for (let i = 0; i < 9; i++) {
      const ax = x - 300 + i * 74 + 10 * Math.sin(TAU * 0.5 * t + i), ay = y + 170;
      ctx.save(); ctx.translate(ax, ay); ctx.scale(0.34, 0.34); const { drawAsset } = require('../registry');
      drawAsset(ctx, 'character.worker.argentine', { x: 0, y: 0, groundY: 0, scale: 1.2, dir: 1, t, seed: i + 1, pose: { crouch: 2, lean: 0.3, mandible: 0.1 } }); ctx.restore();
    }
    ctx.strokeStyle = rgba(PAL.gold, 0.5 * p); ctx.lineWidth = 3; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.moveTo(x - 360, y + 190); ctx.lineTo(x + 360, y + 190); ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.questionCard', name: 'Closing question card', type: 'overlay', countsAsDetail: false,
  description: 'Authored closing question card (original wording, not narration) with two-line question and small subline.',
  settings: ['x', 'y', 'line1', 'line2', 'sub', 'align', 'alpha', 'size'],
  example: "drawAsset(ctx, 'overlay.questionCard', { x: 960, y: 500, line1: 'What turns neighbours into enemies?', line2: 'Territory, or chemistry?', align: 'center' })",
  exampleOpts: { x: 960, y: 500, line1: 'What turns neighbours into enemies?', line2: 'Territory, or chemistry?', sub: 'a question to sit with', align: 'center' },
  usedBy: ['S158', 'S159'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 500 : o.y, align = o.align || 'center', size = o.size || 76;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    if (o.sub) drawText(ctx, o.sub.toUpperCase(), x, y - size * 1.3, { font: '600 28px Inter', fill: PAL.gold, align, tracking: 6 });
    drawText(ctx, o.line1 || '', x, y, { font: `italic 600 ${size}px "EB Garamond"`, fill: PAL.parchment, align });
    if (o.line2) drawText(ctx, o.line2, x, y + size * 1.25, { font: `italic 600 ${size}px "EB Garamond"`, fill: PAL.goldPale, align });
    ctx.restore();
  },
});
defineAsset({
  id: 'overlay.iconList', name: 'Icon list (human war vs ant war items)', type: 'overlay', countsAsDetail: false,
  description: 'List of short items with drawn pictograms and optional cross-out; used for comparisons (treaties, morale, supply).',
  settings: ['x', 'y', 'items', 'title', 'alpha', 'size'],
  example: "drawAsset(ctx, 'overlay.iconList', { x: 300, y: 320, title: 'human wars end', items: [{ icon: 'treaty', label: 'treaties signed', cross: false }] })",
  exampleOpts: { x: 260, y: 300, title: 'human wars end', items: [{ icon: 'document', label: 'treaties signed', cross: false }, { icon: 'battery', label: 'morale drops', cross: true }, { icon: 'coin', label: 'economies strain', cross: true }] },
  usedBy: ['S99', 'S100', 'S101', 'S102', 'S144'],
  render: (ctx, o) => {
    const x = o.x === undefined ? 260 : o.x, y = o.y === undefined ? 300 : o.y, items = o.items || [], size = o.size || 32;
    ctx.save(); ctx.globalAlpha *= alphaOf(o);
    let yy = y;
    if (o.title) { drawText(ctx, o.title, x, yy, { font: 'italic 600 46px "EB Garamond"', fill: PAL.goldPale }); yy += 76; }
    for (const it of items) {
      // pictogram circle
      ctx.fillStyle = rgba(PAL.petrolDeep, 0.85); ctx.beginPath(); ctx.arc(x + 34, yy - 12, 34, 0, TAU); ctx.fill(); ctx.strokeStyle = it.cross ? PAL.clayLight : PAL.gold; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = PAL.parchment; ctx.lineWidth = 4; ctx.lineCap = 'round';
      if (it.icon === 'battery') { ctx.strokeRect(x + 16, yy - 22, 34, 20); ctx.beginPath(); ctx.moveTo(x + 50, yy - 16); ctx.lineTo(x + 58, yy - 16); ctx.lineTo(x + 58, yy - 8); ctx.lineTo(x + 50, yy - 8); ctx.stroke(); }
      else if (it.icon === 'coin') { ctx.beginPath(); ctx.arc(x + 34, yy - 12, 14, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 34, yy - 22); ctx.lineTo(x + 34, yy - 2); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(x + 20, yy - 22); ctx.lineTo(x + 48, yy - 22); ctx.lineTo(x + 48, yy - 2); ctx.lineTo(x + 20, yy - 2); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 26, yy - 16); ctx.lineTo(x + 42, yy - 16); ctx.moveTo(x + 26, yy - 10); ctx.lineTo(x + 42, yy - 10); ctx.stroke(); }
      drawText(ctx, it.label, x + 92, yy + 2, { font: '600 ' + size + 'px Inter', fill: it.cross ? PAL.parchmentDim : PAL.parchment });
      if (it.cross) { ctx.strokeStyle = PAL.clayLight; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 88, yy - 12); ctx.lineTo(x + 92 + ctx.measureText(it.label).width * 0.0 + 360, yy - 12); ctx.stroke(); }
      yy += 84;
    }
    ctx.restore();
  },
});

module.exports = { plateDraw, SAFE };
