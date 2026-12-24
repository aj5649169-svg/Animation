'use strict';
// Visual development sheet for the ant rig. Not used in final render.
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const { AntRig } = require('../src/rig/ant');
const { PAL, rgba } = require('../src/art/palette');
const { registerFonts, drawText } = require('../src/engine/draw');

registerFonts();
const W = 1920, H = 1080;
const c = createCanvas(W, H);
const ctx = c.getContext('2d');
const bg = ctx.createLinearGradient(0, 0, 0, H);
bg.addColorStop(0, '#F5DFAC'); bg.addColorStop(1, '#D9B77A');
ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
ctx.fillStyle = rgba(PAL.clay, 0.25); ctx.fillRect(0, 700, W, 380);
ctx.strokeStyle = rgba(PAL.ink, 0.3); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 700); ctx.lineTo(W, 700); ctx.stroke();

const a1 = new AntRig(11);
a1.draw(ctx, { x: 330, groundY: 640, scale: 4.6, dir: 1, t: 1.2, dist: 42, quality: 0, shadow: true });
const a2 = new AntRig(23);
a2.draw(ctx, { x: 1120, groundY: 650, scale: 4.6, dir: -1, t: 2.1, dist: 0, quality: 0, shadow: true,
  pose: { mandible: 0.9, brace: 1, crouch: 4, headTilt: 0.12, antNear: { base: 0.62, fun: -0.05, curl: -0.5 }, antFar: { base: 0.55, fun: 0.05, curl: -0.4 } } });
const a3 = new AntRig(5);
a3.draw(ctx, { x: 1680, groundY: 660, scale: 3.6, dir: 1, t: 0.7, dist: 75, quality: 0, shadow: true, carry: { type: 'worker', marks: 3 } });
const a4 = new AntRig(7);
a4.draw(ctx, { x: 1500, groundY: 960, scale: 2.2, dir: -1, t: 1.7, dist: 30, quality: 1, shadow: true, carry: { type: 'husk' } });
const a5 = new AntRig(9);
a5.draw(ctx, { x: 1100, groundY: 960, scale: 0.9, dir: 1, t: 0.4, dist: 12, quality: 2, shadow: false });
const a6 = new AntRig(9);
a6.draw(ctx, { x: 1200, groundY: 980, scale: 0.45, dir: -1, t: 0.4, dist: 12, quality: 2, shadow: false });
drawText(ctx, 'AntRig check: worker walking / contact / carrying fallen nestmate / media / small', 60, 80, { font: '500 44px "EB Garamond"', fill: PAL.ink });
fs.mkdirSync(path.join(__dirname, '..', 'work'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'work', 'ant_sheet.png'), c.toBuffer('image/png'));
console.log('wrote work/ant_sheet.png');
