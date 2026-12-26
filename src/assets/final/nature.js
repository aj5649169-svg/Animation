'use strict';
// Final asset library: plants, leaves, flowers, seeds and natural materials. 55 named assets.
const { defineAsset } = require('../registry');
const { C, rgba, linear, roundRect } = require('../../final/theme');
const { TAU, makeRng, clamp } = require('../../final/motion');
const { leaf, grassBlade, pebble, crumb, seedHusk } = require('../../final/sets');
const E = { x: 960, y: 560, scale: 1.6, t: 1.2 };

function stem(ctx, x, y, len, rot, w, color = '#4E7B46') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-len * 0.1, -len * 0.5, 0, -len); ctx.stroke();
  ctx.strokeStyle = rgba('#D1E2A0', 0.32); ctx.lineWidth = w * 0.26; ctx.beginPath(); ctx.moveTo(-1, 0); ctx.quadraticCurveTo(-len * 0.1 - 1, -len * 0.5, -1, -len); ctx.stroke();
  ctx.restore();
}

function complexLeaf(ctx, type, o) {
  const x = o.x ?? 960, y = o.y ?? 560, s = o.scale ?? 1.6, t = o.t ?? 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot ?? 0);
  if (type === 'oak') {
    ctx.fillStyle = linear(ctx, -140, -70, 140, 70, [[0, '#9BB565'], [0.55, '#6A914B'], [1, '#3F6538']]);
    ctx.beginPath(); ctx.moveTo(-150, 0);
    const lobes = [[-120, -32, -92, -58], [-74, -38, -44, -74], [-14, -42, 14, -68], [54, -34, 76, -56], [112, -22, 132, -10]];
    for (const [ax, ay, bx, by] of lobes) { ctx.quadraticCurveTo(ax, ay, bx, by); ctx.quadraticCurveTo(bx + 18, by * 0.35, (bx + (lobes[lobes.indexOf(lobes.find(l => l[2] === bx)) + 1]?.[0] || 150)) / 2, 0); }
    ctx.lineTo(160, 0);
    for (const [ax, ay, bx, by] of lobes.slice().reverse()) { const c = lobes.find(l => l[2] === bx); ctx.quadraticCurveTo(bx + 18, -by * 0.35, ax, -ay); }
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2F4A26'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = rgba('#E6F0B6', 0.45); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-144, 0); ctx.lineTo(154, 0); ctx.stroke();
    for (const [ax, ay, bx, by] of lobes) { ctx.beginPath(); ctx.moveTo(bx * 0.45, 0); ctx.quadraticCurveTo(bx * 0.72, by * 0.45, bx, by); ctx.stroke(); ctx.beginPath(); ctx.moveTo(bx * 0.45, 0); ctx.quadraticCurveTo(bx * 0.72, -by * 0.45, bx, -by); ctx.stroke(); }
    ctx.restore(); return;
  }
  if (type === 'maple') {
    ctx.fillStyle = linear(ctx, -120, -130, 120, 130, [[0, '#B6C765'], [0.5, '#7B9A4A'], [1, '#49682F']]);
    ctx.beginPath();
    const pts = [[0, 140], [-46, 62], [-108, 102], [-92, 34], [-148, 8], [-86, -20], [-108, -94], [-46, -62], [-34, -124], [0, -86], [34, -124], [46, -62], [108, -94], [86, -20], [148, 8], [92, 34], [108, 102], [46, 62]];
    ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#334C24'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = rgba('#EAF2B8', 0.45); ctx.lineWidth = 3.2;
    for (const [tx, ty] of pts.slice(1)) { ctx.beginPath(); ctx.moveTo(0, 86); ctx.quadraticCurveTo(tx * 0.35, ty * 0.5, tx * 0.9, ty * 0.9); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, 140); ctx.lineTo(0, -76); ctx.stroke();
    ctx.restore(); return;
  }
  if (type === 'fern') {
    ctx.strokeStyle = '#3E6B3C'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 160); ctx.bezierCurveTo(-20, 40, 16, -80, 0, -200); ctx.stroke();
    ctx.strokeStyle = rgba('#C8DFA0', 0.4); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1, 158); ctx.bezierCurveTo(-18, 40, 18, -80, 2, -198); ctx.stroke();
    for (let i = 0; i < 18; i++) {
      const yy = 130 - i * 18, len = 96 - Math.abs(i - 8) * 6.2, ang = -0.42 - i * 0.025;
      for (const side of [-1, 1]) {
        ctx.save(); ctx.translate(0, yy); ctx.rotate(side * ang);
        ctx.fillStyle = i % 2 ? '#6C9950' : '#5B8848';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -13, len, 0); ctx.quadraticCurveTo(len * 0.5, 11, 0, 0); ctx.fill();
        ctx.strokeStyle = '#345B30'; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.strokeStyle = rgba('#DCEAAE', 0.4); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(len - 6, 0); ctx.stroke();
        for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(k * len / 5, 0); ctx.lineTo(k * len / 5 + 6, -7); ctx.stroke(); }
        ctx.restore();
      }
    }
    ctx.restore(); return;
  }
  if (type === 'willow') {
    for (let k = 0; k < 7; k++) {
      const a = -0.5 + k * 0.28;
      leaf(ctx, Math.sin(a) * 20, 0, 160, 22, a * 0.5 + 1.55, '#7FA55B', { veins: 6 });
    }
    ctx.restore(); return;
  }
  if (type === 'clover') {
    for (let k = 0; k < 3; k++) {
      ctx.save(); ctx.rotate(k * TAU / 3 + 0.4);
      ctx.fillStyle = linear(ctx, 0, 0, 0, -150, [[0, '#6E9B50'], [1, '#93BC63']]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-40, -40, -74, -96, -36, -142); ctx.bezierCurveTo(-16, -160, -6, -144, 0, -124); ctx.bezierCurveTo(6, -144, 16, -160, 36, -142); ctx.bezierCurveTo(74, -96, 40, -40, 0, 0); ctx.fill();
      ctx.strokeStyle = '#3C6234'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = rgba('#E3EFB4', 0.55); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -118); ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = '#4E7B46'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, 40, 0, 92); ctx.stroke();
    ctx.restore(); return;
  }
  if (type === 'ivy') {
    ctx.fillStyle = linear(ctx, -110, -130, 110, 110, [[0, '#7BA65A'], [1, '#365F3E']]);
    ctx.beginPath(); ctx.moveTo(0, 130); ctx.bezierCurveTo(-40, 70, -130, 40, -124, -36); ctx.bezierCurveTo(-72, -22, -40, -52, -48, -112); ctx.bezierCurveTo(-10, -86, 4, -60, 0, -142); ctx.bezierCurveTo(8, -62, 30, -90, 56, -112); ctx.bezierCurveTo(44, -48, 78, -26, 126, -38); ctx.bezierCurveTo(128, 42, 40, 72, 0, 130); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2C4E30'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.strokeStyle = rgba('#DCEBAA', 0.5); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(0, 122); ctx.lineTo(0, -132); ctx.stroke();
    for (const [tx, ty] of [[-110, -28], [-42, -96], [48, -94], [108, -30]]) { ctx.beginPath(); ctx.moveTo(0, 60); ctx.quadraticCurveTo(tx * 0.5, ty * 0.5, tx * 0.85, ty * 0.85); ctx.stroke(); }
    ctx.strokeStyle = rgba('#DCEBAA', 0.3); ctx.lineWidth = 2.2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-86 + i * 36, 48 + i * 8); ctx.lineTo(-42 + i * 30, 80 + i * 4); ctx.moveTo(86 - i * 36, 48 + i * 8); ctx.lineTo(42 - i * 30, 80 + i * 4); ctx.stroke(); }
    ctx.restore(); return;
  }
  if (type === 'dandelion') {
    const rng = makeRng('dandelion-leaf');
    for (let k = 0; k < 7; k++) {
      const a = -1.0 + k * 0.33;
      ctx.save(); ctx.rotate(a);
      ctx.fillStyle = linear(ctx, 0, 0, 170, 0, [[0, '#608B49'], [1, '#8FB55F']]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(60, -32, 126, -22); ctx.lineTo(104, -10); ctx.lineTo(154, 0); ctx.lineTo(104, 10); ctx.lineTo(126, 22); ctx.quadraticCurveTo(60, 32, 0, 0); ctx.fill();
      ctx.strokeStyle = '#385B2E'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = rgba('#E3EFB4', 0.45); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(146, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.restore(); return;
  }
  if (type === 'plantain') {
    for (let k = 0; k < 5; k++) {
      const a = -0.7 + k * 0.35;
      ctx.save(); ctx.rotate(a);
      ctx.fillStyle = linear(ctx, 0, 0, 0, -180, [[0, '#467043'], [1, '#7EA25A']]);
      ctx.beginPath(); ctx.moveTo(0, 40); ctx.bezierCurveTo(-58, -20, -52, -140, 0, -180); ctx.bezierCurveTo(52, -140, 58, -20, 0, 40); ctx.fill();
      ctx.strokeStyle = '#2F4E2C'; ctx.lineWidth = 4; ctx.stroke();
      for (const yy of [-50, -82, -112, -140]) { ctx.strokeStyle = rgba('#DBE9A8', 0.45); ctx.lineWidth = 2.6; for (let rr = 1; rr <= 3; rr++) { ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(0, yy - 8); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-30, yy); ctx.lineTo(0, yy); ctx.lineTo(30, yy); ctx.stroke(); }
      ctx.restore();
    }
    ctx.strokeStyle = '#3F6640'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, 112); ctx.stroke();
    ctx.restore(); return;
  }
  if (type === 'eucalyptus') {
    stem(ctx, 0, 150, 180, 0.05, 7, '#6C7A52');
    for (const [lx, ly, len, wid, rot, col] of [[-36, 50, 112, 42, -0.9, '#8FAE91'], [34, 18, 126, 46, 0.75, '#7C9E86'], [-30, -42, 118, 42, -1.15, '#A0BAA0'], [20, -96, 102, 38, 0.9, '#89AA8E']]) leaf(ctx, lx, ly, len, wid, rot, col, { veins: 5, stroke: 'rgba(52,76,62,0.6)' });
    ctx.restore(); return;
  }
  if (type === 'bay') {
    stem(ctx, 0, 150, 170, 0.06, 8, '#536B40');
    for (const [lx, ly, len, wid, rot] of [[-48, 20, 136, 34, -1.05], [44, -12, 146, 36, 0.9], [-28, -80, 130, 32, -0.6], [24, -132, 110, 28, 0.65]]) leaf(ctx, lx, ly, len, wid, rot, '#4D7446', { veins: 8, stroke: 'rgba(32,54,30,0.65)' });
    // bay berries
    for (const [bx, by] of [[-8, 64], [20, 46], [-24, 94]]) { ctx.fillStyle = '#2E3B32'; ctx.beginPath(); ctx.arc(bx, by, 12, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(200,220,200,0.4)'; ctx.beginPath(); ctx.arc(bx - 4, by - 4, 4, 0, TAU); ctx.fill(); }
    ctx.restore(); return;
  }
  if (type === 'citrus') {
    stem(ctx, 0, 160, 160, 0, 8, '#4C7442');
    ctx.save(); ctx.translate(0, -24); ctx.rotate(-0.4 + (o.t || 0) * 0.02);
    ctx.fillStyle = linear(ctx, -140, -30, 140, 30, [[0, '#4B7C46'], [0.5, '#3A673E'], [1, '#254A31']]);
    ctx.beginPath(); ctx.moveTo(-176, 0); ctx.bezierCurveTo(-96, -44, 86, -52, 176, 0); ctx.bezierCurveTo(86, 54, -96, 46, -176, 0); ctx.fill();
    ctx.strokeStyle = '#1E3D28'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.strokeStyle = rgba('#D6E7A6', 0.42); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-170, 0); ctx.lineTo(170, 0); ctx.stroke();
    for (let i = 0; i < 12; i++) { const x = -140 + i * 24; ctx.strokeStyle = rgba('#D6E7A6', 0.3); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 14, -22, x + 30, -32); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 14, 22, x + 30, 32); ctx.stroke(); }
    // tiny oil glands
    const rng = makeRng('citrus-glands'); for (let i = 0; i < 26; i++) { ctx.fillStyle = rgba('#DDE9A8', 0.22); ctx.beginPath(); ctx.arc(rng.range(-140, 140), rng.range(-28, 28), rng.range(1.4, 3.2), 0, TAU); ctx.fill(); }
    ctx.restore(); ctx.restore(); return;
  }
  if (type === 'rose') {
    stem(ctx, 0, 160, 170, -0.05, 8, '#47663B');
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = '#3A5230'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(i * 14 - 14, 60 + i * 16); ctx.lineTo(i * 14 + 6, 50 + i * 16); ctx.stroke(); }
    for (const [lx, ly, rot] of [[-42, -4, -0.9], [36, -42, 0.8], [-20, -94, -0.3]]) {
      leaf(ctx, lx, ly, 108, 30, rot, '#4E7444', { veins: 6 });
    }
    // serrated leaflets hint
    ctx.fillStyle = '#5C8A4C';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(Math.cos(i * 0.7) * 52, 10 + Math.sin(i * 0.7) * 22, 10, 5, i, 0, TAU); ctx.fill(); }
    ctx.restore(); return;
  }
  if (type === 'bamboo') {
    for (let k = 0; k < 7; k++) {
      const side = k % 2 ? 1 : -1, yy = 20 - k * 30, len = 128 - k * 6;
      leaf(ctx, side * 12, yy, len, 18, side * (0.55 + k * 0.08), k % 2 ? '#7BA556' : '#68924B', { veins: 5, stroke: 'rgba(40,70,34,0.55)' });
    }
    ctx.strokeStyle = '#5D8148'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 160); ctx.lineTo(0, -160); ctx.stroke();
    ctx.strokeStyle = rgba('#D6E8A4', 0.45); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-2, 150); ctx.lineTo(-2, -152); ctx.stroke();
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = '#3E5E32'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-9, 90 - i * 50); ctx.lineTo(9, 90 - i * 50); ctx.stroke(); }
    ctx.restore(); return;
  }
  if (type === 'cypress') {
    stem(ctx, 0, 170, 0, 0, 9, '#4B573B');
    for (let i = 0; i < 24; i++) {
      const yy = 150 - i * 13, len = 62 * Math.sin((i + 3) / 26 * Math.PI) + 16;
      for (const side of [-1, 1]) { ctx.strokeStyle = i % 2 ? '#4A6844' : '#5E7E50'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, yy); ctx.quadraticCurveTo(side * len * 0.5, yy - 16, side * len, yy - 30); ctx.stroke(); }
    }
    ctx.restore(); return;
  }
  if (type === 'succulent') {
    for (let ring = 3; ring >= 0; ring--) {
      const count = 5 + ring * 2, len = 48 + ring * 34, wid = 26 + ring * 12;
      for (let i = 0; i < count; i++) {
        ctx.save(); ctx.rotate((i / count) * TAU + ring * 0.3);
        const g = ctx.createLinearGradient(0, 0, 0, -len);
        g.addColorStop(0, '#5E8C6A'); g.addColorStop(0.6, ring % 2 ? '#8FB396' : '#7BA38A'); g.addColorStop(1, ring === 0 ? '#D28A7A' : '#B7C9A0');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-wid, -len * 0.3, -wid * 0.7, -len * 0.82, 0, -len); ctx.bezierCurveTo(wid * 0.7, -len * 0.82, wid, -len * 0.3, 0, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(36,64,46,0.55)'; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.strokeStyle = rgba('#F0E6C4', 0.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -len * 0.86); ctx.stroke(); ctx.restore();
      }
    }
    ctx.restore(); return;
  }
  leaf(ctx, 0, 0, 240, 80, o.rot ?? 0, o.color || '#5C8C4C', { veins: 8 });
  ctx.restore();
}

const leafDefs = [
  ['oak', 'English oak leaf', 'Rounded lobed oak leaf with midrib and vein pairs'],
  ['maple', 'Norway maple leaf', 'Five-lobed maple leaf with radiating veins'],
  ['willow', 'Willow leaf spray', 'Slender lance-shaped willow leaves on a stem'],
  ['clover', 'Clover trefoil', 'Three rounded heart leaflets with pale chevrons'],
  ['dandelion', 'Dandelion rosette leaf', 'Deeply toothed lance leaf in a rosette'],
  ['plantain', 'Ribwort plantain leaf', 'Broad ribbed leaf with parallel veins'],
  ['ivy', 'Common ivy leaf', 'Glossy lobed ivy leaf with pale veins'],
  ['fern', 'Garden fern frond', 'Feathered frond with paired pinnae'],
  ['eucalyptus', 'Eucalyptus leaf spray', 'Blue-green oval leaves on pale stem'],
  ['bay', 'Bay laurel sprig', 'Long glossy leaves with dark berries'],
  ['citrus', 'Orange leaf', 'Glossy oval citrus leaf with oil glands'],
  ['rose', 'Rose leaf sprig', 'Serrated rose leaflets on a thorny stem'],
  ['bamboo', 'Bamboo leaf spray', 'Narrow bamboo leaves with segmented cane'],
  ['cypress', 'Cypress frond', 'Scale-like evergreen cypress spray'],
  ['succulent', 'Garden succulent rosette', 'Thick pale-green leaves in a tight rosette'],
];
for (const [key, name, desc] of leafDefs) {
  defineAsset({
    id: `f.nature.leaf.${key}`, type: 'prop', name, description: desc, settings: ['x', 'y', 'scale', 'rot', 't'],
    example: `drawAsset(ctx, 'f.nature.leaf.${key}', exampleOpts)`, exampleOpts: { ...E },
    render(ctx, opts = {}) { complexLeaf(ctx, key, { ...E, ...opts }); },
  });
}

function drawFlower(ctx, kind, o) {
  const x = o.x ?? 960, y = o.y ?? 560, s = o.scale ?? 1.6, t = o.t ?? 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stem(ctx, 0, 170, 200, 0.02, 8, '#4F7D47');
  const headY = -34;
  if (kind === 'daisy') {
    for (let k = 0; k < 16; k++) { ctx.save(); ctx.translate(0, headY); ctx.rotate(k * TAU / 16 + Math.sin(t + k) * 0.01); ctx.fillStyle = k % 2 ? '#FFF8E6' : '#F2E9D0'; ctx.beginPath(); ctx.ellipse(0, -66, 16, 46, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(120,100,70,0.35)'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = radialGrad(ctx, 0, headY, 34, '#FFD35C', '#D9982A'); ctx.beginPath(); ctx.arc(0, headY, 34, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8F5D18'; ctx.lineWidth = 4; ctx.stroke();
    for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 6 + (i % 4) * 7; ctx.fillStyle = 'rgba(120,74,20,0.45)'; ctx.beginPath(); ctx.arc(Math.cos(a) * r, headY + Math.sin(a) * r, 3, 0, TAU); ctx.fill(); }
  } else if (kind === 'poppy') {
    for (let k = 0; k < 4; k++) { ctx.save(); ctx.translate(0, headY); ctx.rotate(k * TAU / 4 + 0.3); ctx.fillStyle = k % 2 ? '#E45838' : '#CC4129'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-80, -34, -74, -112, 0, -82); ctx.bezierCurveTo(74, -112, 80, -34, 0, 0); ctx.fill(); ctx.strokeStyle = 'rgba(100,24,14,0.5)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = '#1E1B17'; ctx.beginPath(); ctx.arc(0, headY, 24, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E8C768'; ctx.lineWidth = 4; ctx.stroke();
    for (let i = 0; i < 10; i++) { ctx.strokeStyle = '#D9B75B'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, headY); ctx.lineTo(Math.cos(i * 0.63) * 20, headY + Math.sin(i * 0.63) * 20); ctx.stroke(); }
  } else if (kind === 'buttercup') {
    for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(0, headY); ctx.rotate(k * TAU / 5); ctx.fillStyle = '#FFD447'; ctx.beginPath(); ctx.ellipse(0, -50, 42, 50, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(150,100,10,0.45)'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = 'rgba(255,245,180,0.45)'; ctx.beginPath(); ctx.arc(-4, -64, 18, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#C08B24'; ctx.beginPath(); ctx.arc(0, headY, 22, 0, TAU); ctx.fill();
  } else if (kind === 'cloverBlossom') {
    for (let i = 0; i < 40; i++) { const a = i * 0.9, r = 12 + i * 1.6; ctx.fillStyle = i % 3 === 0 ? '#E495B0' : i % 3 === 1 ? '#D57998' : '#F2B6C6'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.55, headY - 40 + Math.sin(a) * r * 0.7, 12, 20, a, 0, TAU); ctx.fill(); }
  } else if (kind === 'lavender') {
    for (let k = 0; k < 7; k++) {
      const sx = -80 + k * 26, top = -140 - (k % 3) * 36;
      ctx.strokeStyle = '#688256'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx * 0.4, 110); ctx.quadraticCurveTo(sx, 0, sx, top); ctx.stroke();
      for (let i = 0; i < 9; i++) { const yy = top + i * 17; ctx.fillStyle = i % 2 ? '#8A6BAE' : '#6F5697'; ctx.beginPath(); ctx.ellipse(sx + Math.sin(t + i) * 4, yy, 13, 9, 0.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(sx - 9 + Math.sin(t + i) * 4, yy + 6, 12, 8, -0.5, 0, TAU); ctx.fill(); }
    }
  } else if (kind === 'sunflower') {
    for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 18; k++) { ctx.save(); ctx.translate(0, headY); ctx.rotate(k * TAU / 18 + ring * 0.17); ctx.fillStyle = ring ? '#F2B62C' : '#FFD24C'; ctx.beginPath(); ctx.ellipse(0, -84 + ring * 12, 18, 48, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(130,82,10,0.4)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = radialGrad(ctx, 0, headY, 62, '#6E4726', '#35200F'); ctx.beginPath(); ctx.arc(0, headY, 58, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2A180B'; ctx.lineWidth = 5; ctx.stroke();
    const rng = makeRng('sunflower'); for (let i = 0; i < 60; i++) { const a = i * 2.4, r = Math.sqrt(i) * 7.5; ctx.fillStyle = i % 3 ? '#9A6C3F' : '#2A180B'; ctx.beginPath(); ctx.arc(Math.cos(a) * r, headY + Math.sin(a) * r, 3.4, 0, TAU); ctx.fill(); }
  } else if (kind === 'dandelionPuff') {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996, r = 10 + Math.sqrt(i) * 16;
      const px = Math.cos(a) * r, py = headY + Math.sin(a) * r;
      ctx.strokeStyle = 'rgba(255,250,235,0.65)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, headY); ctx.lineTo(px, py); ctx.stroke();
      for (let k = 0; k < 5; k++) { const aa = a + (k - 2) * 0.35; ctx.strokeStyle = 'rgba(255,250,235,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(aa) * 17, py + Math.sin(aa) * 17); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,248,230,0.85)'; ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#B79C6C'; ctx.beginPath(); ctx.arc(0, headY, 20, 0, TAU); ctx.fill();
    // drifting seeds
    for (let i = 0; i < 4; i++) { const dx = 70 + i * 34 + Math.sin(t + i) * 12, dy = headY - 80 - i * 20; ctx.strokeStyle = 'rgba(255,250,235,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 10, dy - 8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(dx + 10, dy - 8); ctx.lineTo(dx + 22, dy - 14); ctx.stroke(); }
  } else if (kind === 'morningGlory') {
    for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(0, headY); ctx.rotate(k * TAU / 5 + ring * 0.6); ctx.fillStyle = ring ? '#7B78C9' : '#9A97E0'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-74, -22, -58, -98, 0, -90); ctx.bezierCurveTo(58, -98, 74, -22, 0, 0); ctx.fill(); ctx.strokeStyle = 'rgba(50,44,110,0.45)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = '#F5EBC0'; ctx.beginPath(); ctx.arc(0, headY, 18, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E2B54A'; ctx.lineWidth = 4; ctx.stroke();
  }
  ctx.restore();
}
function radialGrad(ctx, x, y, r, a, b) { const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 3, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); return g; }

const flowerDefs = [
  ['daisy', 'Ox-eye daisy', 'White ray petals around a golden disc'],
  ['poppy', 'California poppy', 'Four orange petals around a dark centre'],
  ['buttercup', 'Meadow buttercup', 'Five glossy yellow petals'],
  ['cloverBlossom', 'Clover blossom', 'Pink ball of many small clover florets'],
  ['lavender', 'Lavender flower spikes', 'Purple spikes on grey-green stems'],
  ['sunflower', 'Sunflower head', 'Yellow ray petals and seeded brown disc'],
  ['dandelionPuff', 'Dandelion seed head', 'Radial pappus seeds with drifting parachutes'],
  ['morningGlory', 'Morning glory', 'Trumpet flower with pale star throat'],
];
for (const [key, name, desc] of flowerDefs) {
  defineAsset({
    id: `f.nature.flower.${key}`, type: 'prop', name, description: desc, settings: ['x', 'y', 'scale', 't'],
    example: `drawAsset(ctx, 'f.nature.flower.${key}', exampleOpts)`, exampleOpts: { ...E },
    render(ctx, opts = {}) { drawFlower(ctx, key, { ...E, ...opts }); },
  });
}

function drawSeed(ctx, kind, o) {
  const x = o.x ?? 960, y = o.y ?? 560, s = o.scale ?? 1.6, t = o.t ?? 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (kind === 'acorn') {
    ctx.fillStyle = 'rgba(8,10,6,0.26)'; ctx.beginPath(); ctx.ellipse(4, 86, 82, 20, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(-50, -20, 60, 96); g.addColorStop(0, '#DBA76B'); g.addColorStop(0.5, '#B77B45'); g.addColorStop(1, '#6B3D21');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-48, -12); ctx.bezierCurveTo(-70, 34, -44, 88, 12, 90); ctx.bezierCurveTo(66, 88, 76, 26, 44, -12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3A2212'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#7A5A32'; ctx.beginPath(); ctx.moveTo(-60, -8); ctx.bezierCurveTo(-46, -48, 46, -48, 60, -8); ctx.lineTo(48, 14); ctx.quadraticCurveTo(0, 24, -48, 14); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#352514'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = rgba('#3A2815', 0.5); ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-48 + i * 18, -16); ctx.quadraticCurveTo(-36 + i * 14, -34, -10 + i * 7, -8); ctx.stroke(); }
    ctx.strokeStyle = '#4A3520'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(4, -66); ctx.stroke();
    ctx.fillStyle = rgba('#FFE6B8', 0.45); ctx.beginPath(); ctx.ellipse(-20, 30, 12, 28, -0.25, 0, TAU); ctx.fill();
  } else if (kind === 'pinecone') {
    for (let row = 9; row >= 0; row--) {
      const yy = 70 - row * 22, w = Math.sin((row + 1) / 10 * Math.PI) * 72 + 14;
      for (let k = -3; k <= 3; k++) {
        const px = k * (w / 3.4) + (row % 2 ? 8 : 0), py = yy + Math.abs(k) * 5;
        ctx.fillStyle = (row + k) % 2 ? '#8A5B34' : '#6E4629';
        ctx.beginPath(); ctx.moveTo(px, py - 12); ctx.quadraticCurveTo(px + 16, py, px, py + 16); ctx.quadraticCurveTo(px - 16, py, px, py - 12); ctx.fill();
        ctx.strokeStyle = '#3A2313'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = rgba('#E5B77E', 0.35); ctx.beginPath(); ctx.arc(px, py + 2, 4, 0, TAU); ctx.fill();
      }
    }
  } else if (kind === 'sunflowerSeed') {
    ctx.rotate(0.3); ctx.fillStyle = '#2C241E'; ctx.beginPath(); ctx.ellipse(0, 0, 28, 62, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E8D5B0'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = rgba('#F5E6C8', 0.55); ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-10, -46 + i * 16); ctx.lineTo(10, -52 + i * 16); ctx.stroke(); }
  } else if (kind === 'sesame') {
    for (const [dx, dy, rot] of [[-26, 8, -0.4], [22, -10, 0.3], [4, 22, 0.9]]) { ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot); ctx.fillStyle = '#F2E4BF'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8D774E'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  } else if (kind === 'sugarCube') {
    ctx.fillStyle = 'rgba(8,10,10,0.25)'; ctx.beginPath(); ctx.ellipse(8, 78, 86, 22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#EAE3D0'; ctx.beginPath(); ctx.moveTo(-72, 6); ctx.lineTo(10, -46); ctx.lineTo(82, -8); ctx.lineTo(82, 58); ctx.lineTo(0, 84); ctx.lineTo(-72, 42); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8B8474'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#FBF7EA'; ctx.beginPath(); ctx.moveTo(-72, 6); ctx.lineTo(10, -46); ctx.lineTo(82, -8); ctx.lineTo(0, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D4CDBC'; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(82, -8); ctx.lineTo(82, 58); ctx.lineTo(0, 84); ctx.closePath(); ctx.fill(); ctx.stroke();
    const rng = makeRng('sugar'); for (let i = 0; i < 22; i++) { ctx.fillStyle = rgba(i % 2 ? '#FFFFFF' : '#8D8574', 0.5); ctx.beginPath(); ctx.arc(rng.range(-56, 68), rng.range(-20, 64), rng.range(2, 4), 0, TAU); ctx.fill(); }
  } else if (kind === 'breadCrumb') {
    crumb(ctx, 0, 0, 64, 5, '#D9A35B');
    crumb(ctx, 56, 30, 24, 9, '#C18A47');
  } else if (kind === 'husk') {
    seedHusk(ctx, -34, -14, 110, 0.2, 3); seedHusk(ctx, 30, 20, 96, -0.5, 8);
  } else if (kind === 'honeydew') {
    const g = ctx.createRadialGradient(-22, -30, 4, 0, 0, 74); g.addColorStop(0, 'rgba(255,255,238,0.96)'); g.addColorStop(0.36, 'rgba(250,224,140,0.82)'); g.addColorStop(1, 'rgba(170,124,38,0.62)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -72); ctx.bezierCurveTo(46, -28, 66, 8, 48, 46); ctx.bezierCurveTo(30, 82, -32, 82, -48, 46); ctx.bezierCurveTo(-66, 8, -44, -30, 0, -72); ctx.fill();
    ctx.strokeStyle = 'rgba(110,78,18,0.55)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,246,0.85)'; ctx.beginPath(); ctx.ellipse(-20, -12, 12, 20, -0.5, 0, TAU); ctx.fill();
  } else if (kind === 'egg') {
    for (const [dx, dy, rot] of [[-44, 10, 0.2], [30, -8, -0.2], [0, 26, 0.05]]) { ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot); const g = ctx.createLinearGradient(0, -22, 0, 22); g.addColorStop(0, '#FFFBEF'); g.addColorStop(1, '#E6D6B1'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 44, 26, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#9D8D6C'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-14, -8, 12, 6, -0.3, 0, TAU); ctx.fill(); ctx.restore(); }
  } else if (kind === 'larva') {
    for (let i = 0; i < 8; i++) { const px = -84 + i * 24, py = Math.sin(i * 0.8 + t) * 10; const g = ctx.createLinearGradient(0, py - 24, 0, py + 24); g.addColorStop(0, '#FFFBEC'); g.addColorStop(1, '#E7D9B4'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, 19, 22 - Math.abs(i - 3.5) * 1.8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#A99A76'; ctx.lineWidth = 3.5; ctx.stroke(); }
    ctx.fillStyle = '#D7C59B'; ctx.beginPath(); ctx.ellipse(104, 4, 22, 20, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8E7D5B'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = 'rgba(90,70,40,0.5)'; ctx.beginPath(); ctx.arc(110, 0, 4, 0, TAU); ctx.fill();
  } else if (kind === 'pupa') {
    const g = ctx.createLinearGradient(-50, -20, 60, 80); g.addColorStop(0, '#F4E7C4'); g.addColorStop(0.5, '#D8BD82'); g.addColorStop(1, '#9A7745');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-22, -72); ctx.bezierCurveTo(30, -66, 58, -18, 44, 36); ctx.bezierCurveTo(34, 76, 0, 84, -24, 54); ctx.bezierCurveTo(-48, 22, -42, -40, -22, -72); ctx.fill(); ctx.strokeStyle = '#6B4E2A'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = rgba('#6B4E2A', 0.45); ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-22 + i * 4, -44 + i * 26); ctx.quadraticCurveTo(8, -38 + i * 26, 36 - i * 2, -42 + i * 26); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,248,228,0.5)'; ctx.beginPath(); ctx.ellipse(2, -44, 12, 22, 0.2, 0, TAU); ctx.fill();
  } else if (kind === 'aphidEggs') {
    for (let i = 0; i < 7; i++) { const px = -80 + i * 26, py = 10 + Math.sin(i * 1.1) * 22; const g = ctx.createRadialGradient(px - 5, py - 6, 1, px, py, 18); g.addColorStop(0, '#221C15'); g.addColorStop(0.6, '#120E0A'); g.addColorStop(1, '#3D3325'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, 17, 22, i * 0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(180,160,120,0.3)'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  ctx.restore();
}

const seedDefs = [
  ['acorn', 'Acorn', 'Oak acorn with scaly cup and glossy nut'],
  ['pinecone', 'Pinecone', 'Open pinecone with layered woody scales'],
  ['sunflowerSeed', 'Sunflower seed', 'Striped black-and-white sunflower seed'],
  ['sesame', 'Sesame seeds', 'Three pale teardrop sesame seeds'],
  ['sugarCube', 'Sugar cube', 'White crystalline cube with grain texture'],
  ['breadCrumb', 'Bread crumbs', 'Two golden bread crumbs'],
  ['husk', 'Seed husks', 'Two empty golden seed husks'],
  ['honeydew', 'Honeydew droplet', 'Golden translucent droplet of aphid honeydew'],
  ['egg', 'Ant eggs', 'Three cream oval ant eggs'],
  ['larva', 'Ant larva', 'Segmented white ant larva'],
  ['pupa', 'Ant pupa', 'Pale silken ant pupa'],
  ['aphidEggs', 'Aphid egg cluster', 'Cluster of shiny black aphid eggs'],
];
for (const [key, name, desc] of seedDefs) {
  defineAsset({
    id: `f.nature.food.${key}`, type: 'prop', name, description: desc, settings: ['x', 'y', 'scale', 't'],
    example: `drawAsset(ctx, 'f.nature.food.${key}', exampleOpts)`, exampleOpts: { ...E, scale: 1.3 },
    render(ctx, opts = {}) { drawSeed(ctx, key, { ...E, ...opts }); },
  });
}

function drawMaterial(ctx, kind, o) {
  const x = o.x ?? 960, y = o.y ?? 560, s = o.scale ?? 1.6, t = o.t ?? 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (kind === 'pebbleSmooth') { pebble(ctx, 0, 0, 86, 56, 0.24, 17); ctx.strokeStyle = 'rgba(255,248,224,0.4)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(-22, -18, 34, 20, -0.3, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke(); }
  else if (kind === 'pebbleRough') { for (let i = 0; i < 4; i++) pebble(ctx, -54 + i * 38, i % 2 ? 18 : -8, 42 - i * 4, 30 - i * 2, i * 0.5, i + 22); }
  else if (kind === 'twig') {
    ctx.strokeStyle = 'rgba(8,10,6,0.25)'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-150, 30); ctx.lineTo(156, 18); ctx.stroke();
    const g = ctx.createLinearGradient(0, -16, 0, 40); g.addColorStop(0, '#A07850'); g.addColorStop(0.5, '#755234'); g.addColorStop(1, '#3F2A1A'); ctx.strokeStyle = g; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(-150, 18); ctx.quadraticCurveTo(0, 2, 156, 8); ctx.stroke();
    ctx.strokeStyle = '#6A4A2F'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(24, 4); ctx.lineTo(82, -62); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-70, 12); ctx.lineTo(-110, 64); ctx.stroke();
    ctx.strokeStyle = rgba('#DDBB8C', 0.4); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-134, 10); ctx.quadraticCurveTo(0, -5, 146, 1); ctx.stroke();
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = rgba('#3A2617', 0.6); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(-96 + i * 54, 8 + (i % 2) * 4, 10, 5, 0.2, 0, TAU); ctx.stroke(); }
  } else if (kind === 'barkChip') {
    for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(-50 + k * 54, k % 2 ? 18 : -8); ctx.rotate(-0.2 + k * 0.25); ctx.fillStyle = k % 2 ? '#8A603C' : '#5F4027'; ctx.beginPath(); ctx.moveTo(-52, -14); ctx.lineTo(48, -22); ctx.lineTo(60, 10); ctx.lineTo(-34, 24); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2E1E12'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = rgba('#D7A878', 0.35); ctx.lineWidth = 2.4; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-34, -8 + i * 7); ctx.quadraticCurveTo(10, -12 + i * 7, 44, -14 + i * 7); ctx.stroke(); } ctx.restore(); }
  } else if (kind === 'leafLitter') {
    leaf(ctx, -70, 10, 130, 48, 0.35, '#B07C3E', { veins: 6 }); leaf(ctx, 58, -14, 120, 42, -0.6, '#8C6334', { veins: 6 }); leaf(ctx, 10, 36, 100, 34, 1.1, '#6B7F45', { veins: 5 });
  } else if (kind === 'straw') {
    for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.25; ctx.save(); ctx.rotate(a); ctx.strokeStyle = i % 2 ? '#D9B66F' : '#B9914E'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-160, i * 16 - 28); ctx.lineTo(160, i * 16 - 36); ctx.stroke(); ctx.strokeStyle = rgba('#FFF0BE', 0.4); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-150, i * 16 - 30); ctx.lineTo(150, i * 16 - 38); ctx.stroke(); ctx.restore(); }
  } else if (kind === 'coffeeBean') {
    for (const [dx, dy, rot] of [[-34, 10, -0.4], [34, -8, 0.35], [2, 34, 0.9]]) { ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot); const g = ctx.createLinearGradient(0, -26, 0, 26); g.addColorStop(0, '#8B5A36'); g.addColorStop(0.5, '#5E3A23'); g.addColorStop(1, '#332015'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 38, 24, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1F120B'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = rgba('#D8AE7D', 0.5); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.bezierCurveTo(-10, -8, 10, 8, 30, 0); ctx.stroke(); ctx.restore(); }
  } else if (kind === 'sugarCrystal') {
    const pts = [[0, -72], [54, -38], [42, 42], [-10, 74], [-58, 28], [-44, -42]];
    const g = ctx.createLinearGradient(-50, -70, 50, 70); g.addColorStop(0, 'rgba(255,255,246,0.96)'); g.addColorStop(0.5, 'rgba(228,222,200,0.88)'); g.addColorStop(1, 'rgba(160,154,138,0.82)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = 'rgba(90,90,80,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(8, 0); ctx.lineTo(42, 42); ctx.moveTo(8, 0); ctx.lineTo(-58, 28); ctx.stroke();
  } else if (kind === 'soilClod') {
    const rng = makeRng('clod'); for (let i = 0; i < 7; i++) { ctx.fillStyle = rng.pick(['#5A3B27', '#724B31', '#3D281B', '#8A5F3E']); ctx.beginPath(); ctx.ellipse(rng.range(-70, 70), rng.range(-34, 34), rng.range(26, 52), rng.range(18, 34), rng.range(0, TAU), 0, TAU); ctx.fill(); ctx.strokeStyle = rgba('#2A1A11', 0.5); ctx.lineWidth = 3; ctx.stroke(); }
    for (let i = 0; i < 12; i++) crumb(ctx, rng.range(-90, 90), rng.range(-54, 50), rng.range(4, 10), i + 40, '#7B5237');
  } else if (kind === 'waterBead') {
    const g = ctx.createRadialGradient(-18, -26, 4, 0, 0, 76); g.addColorStop(0, 'rgba(255,255,250,0.95)'); g.addColorStop(0.4, 'rgba(174,226,214,0.55)'); g.addColorStop(1, 'rgba(40,100,94,0.4)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 72, 62, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(230,250,246,0.65)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(-24, -24, 14, 22, -0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(190,235,222,0.45)'; ctx.beginPath(); ctx.ellipse(14, 30, 34, 14, 0.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
const materialDefs = [
  ['pebbleSmooth', 'Smooth pebble', 'Rounded grey-tan pebble with highlight'],
  ['pebbleRough', 'Rough pebble cluster', 'Four smaller angular pebbles'],
  ['twig', 'Twig with side shoots', 'Forked dry twig with nodes'],
  ['barkChip', 'Bark chips', 'Three curled bark chips with grain'],
  ['leafLitter', 'Leaf litter', 'Three fallen autumn leaves'],
  ['straw', 'Straw bundle', 'Five golden straw stalks'],
  ['coffeeBean', 'Coffee beans', 'Three roasted coffee beans'],
  ['sugarCrystal', 'Sugar crystal', 'Faceted translucent crystal'],
  ['soilClod', 'Soil clod', 'Clump of dark soil crumbs'],
  ['waterBead', 'Water bead', 'Clear dome of water with refraction'],
];
for (const [key, name, desc] of materialDefs) {
  defineAsset({
    id: `f.nature.material.${key}`, type: 'prop', name, description: desc, settings: ['x', 'y', 'scale', 't'],
    example: `drawAsset(ctx, 'f.nature.material.${key}', exampleOpts)`, exampleOpts: { ...E, scale: 1.3 },
    render(ctx, opts = {}) { drawMaterial(ctx, key, { ...E, ...opts }); },
  });
}

function drawPlant(ctx, kind, o) {
  const x = o.x ?? 960, y = o.y ?? 720, s = o.scale ?? 1.6, t = o.t ?? 1;
  const rng = makeRng('plant-' + kind);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (kind === 'grassTuft') {
    const cols = ['#5F8B4A', '#7DA556', '#3F6D44', '#A6B966'];
    for (let i = 0; i < 16; i++) grassBlade(ctx, rng.range(-52, 52), rng.range(-4, 14), rng.range(90, 210), rng.range(-70, 70), rng.range(7, 13), rng.pick(cols), 0.96);
  } else if (kind === 'cloverPatch') {
    for (let i = 0; i < 9; i++) {
      const px = rng.range(-100, 100), py = rng.range(-30, 30), sz = rng.range(26, 46);
      ctx.strokeStyle = '#4E7B46'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + rng.range(-8, 8), py + sz * 1.6); ctx.stroke();
      for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(px, py); ctx.rotate(k * TAU / 3 + i); ctx.fillStyle = k % 2 ? '#6E9B50' : '#84AF5C'; ctx.beginPath(); ctx.ellipse(0, -sz * 0.55, sz * 0.45, sz * 0.55, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3B6133'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); }
    }
  } else if (kind === 'dandelionPlant') {
    complexLeaf(ctx, 'dandelion', { x: 0, y: 0, scale: 0.7, rot: 0, t });
    stem(ctx, 0, 0, 150, 0, 7, '#6B8F4C');
    ctx.fillStyle = '#FFD24C'; for (let k = 0; k < 9; k++) { ctx.save(); ctx.translate(0, -150); ctx.rotate(k * TAU / 9); ctx.beginPath(); ctx.ellipse(0, -32, 13, 34, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(140,94,12,0.4)'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = '#D9A52A'; ctx.beginPath(); ctx.arc(0, -150, 18, 0, TAU); ctx.fill();
  } else if (kind === 'fernPlant') {
    for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(0, 20); ctx.rotate(-0.9 + k * 0.45); complexLeaf(ctx, 'fern', { x: 0, y: 40, scale: 0.62, rot: 0, t }); ctx.restore(); }
  } else if (kind === 'mossPatch') {
    for (let i = 0; i < 46; i++) { const px = rng.range(-120, 120), py = rng.range(-36, 36); const g = ctx.createRadialGradient(px - 6, py - 6, 1, px, py, 26); g.addColorStop(0, rng.pick(['#B9D178', '#94B85E', '#D2E09A'])); g.addColorStop(1, '#4D733E'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rng.range(12, 28), 0, TAU); ctx.fill(); }
    for (let i = 0; i < 12; i++) { ctx.strokeStyle = 'rgba(200,225,130,0.6)'; ctx.lineWidth = 2; const px = rng.range(-100, 100), py = rng.range(-30, 30); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + rng.range(-12, 12), py - rng.range(12, 26)); ctx.stroke(); }
  } else if (kind === 'hedgeSprig') {
    for (let i = 0; i < 12; i++) { const a = -1.1 + i * 0.2; leaf(ctx, Math.cos(a) * 60 * (i / 12), -Math.sin(a) * 130 * (i / 12), 82, 26, a + 0.3, i % 2 ? '#4D7B4B' : '#649254', { veins: 5 }); }
    ctx.strokeStyle = '#4A3A27'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 80); ctx.quadraticCurveTo(-6, -20, 20, -110); ctx.stroke();
  } else if (kind === 'ivySprig') {
    stem(ctx, 0, 90, 190, -0.12, 7, '#4B6B3B'); complexLeaf(ctx, 'ivy', { x: -26, y: -10, scale: 0.5, rot: -0.7, t }); complexLeaf(ctx, 'ivy', { x: 24, y: -80, scale: 0.46, rot: 0.6, t });
  } else if (kind === 'wheatStalk') {
    stem(ctx, 0, 170, 230, 0.06, 7, '#9E9B54');
    for (let i = 0; i < 11; i++) { const yy = -30 - i * 18, side = i % 2 ? 1 : -1; ctx.fillStyle = '#D9BC6E'; ctx.beginPath(); ctx.ellipse(side * 16, yy, 15, 26, side * 0.5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8E6E3A'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.strokeStyle = 'rgba(245,224,160,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(side * 26, yy - 14); ctx.lineTo(side * 44, yy - 44); ctx.stroke(); }
    leaf(ctx, -30, 90, 120, 16, -1.6, '#A0A45B', { veins: 4 });
  } else if (kind === 'chickweed') {
    for (let i = 0; i < 9; i++) { const a = -1 + i * 0.25; stem(ctx, 0, 70, 120, a, 4, '#6B8B4E'); leaf(ctx, Math.sin(a) * 70, 70 - Math.cos(a) * 98, 46, 18, a, '#83A65E', { veins: 4 }); if (i % 3 === 0) { ctx.fillStyle = '#FFF9E8'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(Math.sin(a) * 80 + Math.cos(k * 1.256) * 8, 70 - Math.cos(a) * 112 + Math.sin(k * 1.256) * 8, 8, 5, k * 1.256, 0, TAU); ctx.fill(); } } }
  } else if (kind === 'plantainRosette') {
    for (let k = 0; k < 7; k++) { ctx.save(); ctx.rotate(-0.95 + k * 0.32); leaf(ctx, 0, -20, 180, 42, -1.57, '#5E8850', { veins: 7 }); ctx.restore(); }
  }
  ctx.restore();
}
const plantDefs = [
  ['grassTuft', 'Grass tuft', 'Sixteen curved lawn grass blades'],
  ['cloverPatch', 'Clover patch', 'Nine three-leaf clovers'],
  ['dandelionPlant', 'Dandelion plant', 'Toothed rosette, stem and yellow flower'],
  ['fernPlant', 'Fern plant', 'Five arching fern fronds'],
  ['mossPatch', 'Moss patch', 'Cushion of moss with sporophytes'],
  ['hedgeSprig', 'Hedge sprig', 'Woody sprig with twelve leaves'],
  ['ivySprig', 'Ivy sprig', 'Trailing ivy with two lobed leaves'],
  ['wheatStalk', 'Wheat stalk', 'Bent stalk with a head of grain'],
  ['chickweed', 'Chickweed plant', 'Branching stems with small white flowers'],
  ['plantainRosette', 'Plantain rosette', 'Seven broad ribbed leaves in a rosette'],
];
for (const [key, name, desc] of plantDefs) {
  defineAsset({
    id: `f.nature.plant.${key}`, type: 'prop', name, description: desc, settings: ['x', 'y', 'scale', 't'],
    example: `drawAsset(ctx, 'f.nature.plant.${key}', exampleOpts)`, exampleOpts: { ...E, y: 700, scale: 1.25 },
    render(ctx, opts = {}) { drawPlant(ctx, key, { ...E, y: 700, ...opts }); },
  });
}

module.exports = { complexLeaf, drawFlower, drawSeed, drawMaterial, drawPlant };
