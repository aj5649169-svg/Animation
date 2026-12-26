'use strict';
// Shared art direction for the final 1080p film.
// One palette, one lighting model, one grain source, one font set.
const path = require('path');
const { GlobalFonts, createCanvas } = require('@napi-rs/canvas');

const FONT_DIR = path.join(__dirname, '..', '..', 'assets', 'fonts');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'EBGaramond.ttf'), 'EB Garamond');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'EBGaramond-Italic.ttf'), 'EB Garamond Italic');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'Inter.ttf'), 'Inter');

const FONT = {
  display: '"Inter"',
  text: '"Inter"',
  serif: '"EB Garamond"',
  serifItalic: '"EB Garamond Italic"',
};

const C = {
  petrol: '#0B2B30',
  petrolDeep: '#061A1E',
  petrolMid: '#124048',
  petrolSoft: '#1D5A60',
  teal: '#2A7C7C',
  cyan: '#77E0D8',
  cyanSoft: '#A9EEE5',
  amber: '#FFB03B',
  gold: '#F6C453',
  goldPale: '#FFE3A3',
  parchment: '#F6E8C8',
  parchmentDim: '#D9C79F',
  paper: '#EFE0BC',
  paperShade: '#D7C49A',
  ink: '#122126',
  inkSoft: '#31474B',
  clay: '#C96A3D',
  rust: '#A84C2C',
  antLight: '#C77A4B',
  antMid: '#9A5533',
  antDark: '#5A2D1D',
  antDeep: '#2A1710',
  antRim: '#FFD9A8',
  native: '#3F2B1F',
  nativeLight: '#8B5E3C',
  leaf: '#5C9B4E',
  leafDeep: '#2E6238',
  leafLight: '#A8C96A',
  moss: '#7E9A4E',
  soil: '#7B5137',
  soilDark: '#3F2A1F',
  soilLight: '#B98254',
  sand: '#D8B27A',
  water: '#1A6570',
  waterDeep: '#0C3A46',
  waterLight: '#78C8C2',
  sky: '#CFE3D2',
  dusk: '#3B3A58',
  red: '#E4573D',
  white: '#FFF7E6',
  shadow: 'rgba(6,18,20,0.45)',
};

function rgba(hex, a = 1) {
  if (!hex || hex[0] !== '#') return hex;
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 255, ag = (pa >> 8) & 255, ab = pa & 255;
  const br = (pb >> 16) & 255, bg = (pb >> 8) & 255, bb = pb & 255;
  const k = Math.max(0, Math.min(1, t));
  return '#' + [0, 8, 16].map((s) => Math.round((((ar >> s) & 255) * (1 - k) + ((br >> s) & 255) * k))).map((v) => v.toString(16).padStart(2, '0')).join('');
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function linear(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}

function radial(ctx, x0, y0, r0, x1, y1, r1, stops) {
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}

let noiseCanvas = null;
function grainTile() {
  if (noiseCanvas) return noiseCanvas;
  const c = createCanvas(320, 180);
  const g = c.getContext('2d');
  const img = g.createImageData(320, 180);
  let s = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const v = 110 + ((s >>> 24) % 70);
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  noiseCanvas = c;
  return c;
}

// Subtle paper / film grain, drawn with a fixed tile so every frame has the same texture.
function drawGrain(ctx, w, h, alpha = 0.055) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(grainTile(), 0, 0, w, h);
  ctx.restore();
}

function drawVignette(ctx, w, h, strength = 0.38) {
  ctx.save();
  const g = ctx.createRadialGradient(w * 0.5, h * 0.46, h * 0.28, w * 0.5, h * 0.5, w * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.72, `rgba(4,16,18,${strength * 0.28})`);
  g.addColorStop(1, `rgba(4,14,16,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// Soft warm light shaft from upper-left. Used in garden, pavement and title scenes.
function drawLightShafts(ctx, w, h, t = 0, strength = 0.16, originX = w * 0.16) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 5; i++) {
    const x = originX + i * 150 + Math.sin(t * 0.12 + i) * 18;
    const wd = 110 + (i % 3) * 60;
    const g = ctx.createLinearGradient(x, 0, x + 330, h);
    g.addColorStop(0, `rgba(255,224,160,${strength * (0.8 + (i % 2) * 0.3)})`);
    g.addColorStop(0.55, `rgba(255,210,140,${strength * 0.35})`);
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, -20); ctx.lineTo(x + wd, -20); ctx.lineTo(x + wd + 380, h + 20); ctx.lineTo(x + 190, h + 20);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// Cream paper plate gradient for map screens, with ruler ticks and fold texture.
function paperPanel(ctx, x, y, w, h, opts = {}) {
  const { radius = 18, accent = C.cyan, alpha = 1, dark = false } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = dark ? linear(ctx, x, y, x + w, y + h, [[0, '#103940'], [1, '#0A242A']]) : linear(ctx, x, y, x + w, y + h, [[0, '#F8EED4'], [0.55, '#EFE1BE'], [1, '#E1CEA4']]);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  roundRect(ctx, x, y, w, h, radius);
  ctx.strokeStyle = rgba(accent, 0.55); ctx.lineWidth = 2; ctx.stroke();
  roundRect(ctx, x + 9, y + 9, w - 18, h - 18, Math.max(4, radius - 6));
  ctx.strokeStyle = dark ? 'rgba(255,227,163,0.12)' : 'rgba(40,58,55,0.16)'; ctx.lineWidth = 1.2; ctx.stroke();
  // very light paper lines
  ctx.save();
  roundRect(ctx, x, y, w, h, radius); ctx.clip();
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.022)' : 'rgba(70,55,30,0.035)';
  ctx.lineWidth = 1;
  for (let yy = y + 22; yy < y + h; yy += 26) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}

function star4(ctx, x, y, r, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i, rr = i % 2 === 0 ? r : r * 0.26;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

module.exports = {
  C, FONT, rgba, mix, roundRect, linear, radial, drawGrain, drawVignette, drawLightShafts,
  paperPanel, star4, grainTile, FONT_DIR,
};
