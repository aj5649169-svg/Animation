'use strict';
// Final asset library: ships, cargo, field and garden props. 46 named assets.
const { defineAsset } = require('../registry');
const { C, rgba, linear, roundRect, star4 } = require('../../final/theme');
const { TAU, makeRng, clamp, easeOutCubic } = require('../../final/motion');
const { leaf, pebble, crumb, seedHusk, grassBlade } = require('../../final/sets');
const E = { x: 960, y: 620, scale: 1.2, t: 1.2 };
const S = ['x', 'y', 'scale', 't', 'dir', 'progress', 'open'];
function reg(id, name, desc, render, exampleOpts = {}, settings = S) {
  defineAsset({ id, type: 'prop', name, description: desc, settings, example: `drawAsset(ctx, '${id}', exampleOpts)`, exampleOpts, render });
}

function crate(ctx, x, y, w, h, o = {}) {
  const rng = makeRng('crate' + (o.kind || '') + w);
  ctx.save(); ctx.translate(x - w / 2, y - h);
  // shadow
  if (o.shadow !== false) { ctx.fillStyle = 'rgba(6,10,8,0.34)'; ctx.beginPath(); ctx.ellipse(w / 2 + 10, h + 10, w * 0.56, h * 0.08 + 10, 0, 0, TAU); ctx.fill(); }
  const base = o.kind === 'coffee' ? '#7A5335' : o.kind === 'produce' ? '#8B5E3A' : o.kind === 'sealed' ? '#6F4B31' : '#A07448';
  // body planks
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, base); g.addColorStop(0.5, '#6B482E'); g.addColorStop(1, '#3C281A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2E1D12'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, w, h);
  // plank grooves
  ctx.strokeStyle = 'rgba(36,22,13,0.55)'; ctx.lineWidth = 4;
  const planks = Math.max(3, Math.round(h / 62));
  for (let i = 1; i < planks; i++) { const yy = (h / planks) * i; ctx.beginPath(); ctx.moveTo(4, yy); ctx.lineTo(w - 4, yy); ctx.stroke(); }
  for (let i = 0; i < planks; i++) { const yy = (h / planks) * (i + 0.5); ctx.strokeStyle = rgba('#D6AB78', 0.16); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(8, yy); ctx.lineTo(w - 20 - rng.next() * 20, yy - 2); ctx.stroke(); }
  // frame battens
  ctx.fillStyle = '#553A25'; ctx.strokeStyle = '#2A1A10'; ctx.lineWidth = 3;
  for (const bx of [0, w - 38]) { ctx.fillRect(bx, 0, 38, h); ctx.strokeRect(bx, 0, 38, h); }
  for (const by of [0, h - 36]) { ctx.fillRect(0, by, w, 36); ctx.strokeRect(0, by, w, 36); }
  // diagonal brace
  ctx.strokeStyle = 'rgba(54,35,22,0.85)'; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(42, h - 42); ctx.lineTo(w - 46, 42); ctx.stroke();
  ctx.strokeStyle = rgba('#D2A16B', 0.26); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(42, h - 52); ctx.lineTo(w - 46, 32); ctx.stroke();
  // nails
  ctx.fillStyle = '#2A2622';
  for (const nx of [18, w - 18]) for (const ny of [18, h - 18]) { ctx.beginPath(); ctx.arc(nx, ny, 5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,240,210,0.35)'; ctx.beginPath(); ctx.arc(nx - 1.5, ny - 1.5, 1.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#2A2622'; }
  // stencil plate (text added by scene via label system; strip colour distinguishes cargo)
  const strip = o.kind === 'coffee' ? '#5C3B26' : o.kind === 'produce' ? '#4F7D45' : o.kind === 'sealed' ? '#385E62' : '#C9853B';
  ctx.fillStyle = 'rgba(245,230,192,0.82)'; ctx.fillRect(w * 0.2, h * 0.26, w * 0.6, h * 0.26);
  ctx.strokeStyle = 'rgba(40,28,16,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(w * 0.2, h * 0.26, w * 0.6, h * 0.26);
  ctx.fillStyle = strip; ctx.fillRect(w * 0.2, h * 0.26, w * 0.6, 12);
  // content when open
  if (o.open) {
    ctx.save();
    ctx.beginPath(); ctx.rect(40, 36, w - 80, h - 78); ctx.clip();
    ctx.fillStyle = '#2C1E14'; ctx.fillRect(36, 30, w - 72, h - 68);
    for (let i = 0; i < 16; i++) { const sx = 44 + rng.next() * (w - 96), sy = 44 + rng.next() * (h - 96); ctx.strokeStyle = rng.pick(['#D9B66F', '#B9914E', '#EAD08E']); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + rng.range(-36, 36), sy + rng.range(-10, 10)); ctx.stroke(); }
    if (o.kind === 'produce') for (let i = 0; i < 7; i++) { const sx = 60 + rng.next() * (w - 120), sy = 56 + rng.next() * (h - 140); const col = rng.pick(['#D8753A', '#E0A340', '#8FAE4C', '#C84C36']); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, 20, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(40,20,10,0.55)'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = 'rgba(255,245,210,0.4)'; ctx.beginPath(); ctx.arc(sx - 6, sy - 7, 6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // lid partly covering
  if (o.lid) {
    const lp = clamp(o.progress === undefined ? 0.5 : o.progress);
    ctx.save(); ctx.translate(lp * w * 0.9 - w * 0.05, 0);
    ctx.fillStyle = '#6C4A2F'; ctx.fillRect(-26, -28, w + 26, 36); ctx.strokeStyle = '#2A1A10'; ctx.lineWidth = 5; ctx.strokeRect(-26, -28, w + 26, 36);
    ctx.fillStyle = '#2A2622'; for (const nx of [10, w - 20, w / 2]) { ctx.beginPath(); ctx.arc(nx, -10, 4.5, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // moisture / glint
  if (o.glint) { for (let i = 0; i < 4; i++) star4(ctx, 30 + i * (w / 5), -8 + (i % 2) * 20, 9, '#FFF4D0', 0.6 + 0.3 * Math.sin((o.t || 0) * 3 + i)); }
  ctx.restore();
}

function ship(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  // wake
  ctx.fillStyle = 'rgba(166,224,218,0.35)'; ctx.beginPath(); ctx.ellipse(-70, 150, 330, 44, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(232,248,240,0.55)'; ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-190 - i * 50, 140 + i * 16); ctx.quadraticCurveTo(-310 - i * 40, 128 + i * 16, -420 - i * 30, 152 + i * 16); ctx.stroke(); }
  // hull
  const hg = ctx.createLinearGradient(0, 40, 0, 160);
  hg.addColorStop(0, '#5E4129'); hg.addColorStop(0.5, '#3F2B1B'); hg.addColorStop(1, '#1C130D');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-270, 44); ctx.quadraticCurveTo(-290, 110, -232, 146); ctx.lineTo(242, 146); ctx.quadraticCurveTo(306, 108, 316, 40); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#150E09'; ctx.lineWidth = 7; ctx.stroke();
  // copper stripe / gunwale
  ctx.strokeStyle = '#C9853B'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-264, 66); ctx.lineTo(300, 62); ctx.stroke();
  ctx.strokeStyle = rgba('#FFE1B0', 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-254, 82); ctx.lineTo(286, 78); ctx.stroke();
  // hull plank lines
  for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgba('#1A100A', 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-250 + i * 12, 100 + i * 14); ctx.lineTo(274 - i * 16, 96 + i * 14); ctx.stroke(); }
  // portholes
  for (let i = 0; i < 5; i++) { ctx.fillStyle = '#F7D58F'; ctx.beginPath(); ctx.arc(-126 + i * 80, 92, 8, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2B1B10'; ctx.lineWidth = 3; ctx.stroke(); }
  // deck rail
  ctx.fillStyle = '#6C4A2F'; ctx.fillRect(-236, 26, 500, 16); ctx.strokeStyle = '#2A1A10'; ctx.lineWidth = 4; ctx.strokeRect(-236, 26, 500, 16);
  if (o.mode === 'sail') {
    // masts and sails
    for (const [mx, top] of [[-130, -280], [10, -330], [150, -270]]) {
      ctx.strokeStyle = '#3A281A'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(mx, 32); ctx.lineTo(mx, top); ctx.stroke();
      const sg = ctx.createLinearGradient(mx, top, mx + 120, 24); sg.addColorStop(0, '#F6E9C6'); sg.addColorStop(1, '#CBB286');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(mx + 4, top + 24); ctx.quadraticCurveTo(mx + 122, top + 90, mx + 120, 20); ctx.lineTo(mx + 6, 26); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#5A462C'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = rgba('#7A6240', 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx + 10, top + 78); ctx.lineTo(mx + 110, top + 74); ctx.moveTo(mx + 10, top + 126); ctx.lineTo(mx + 116, top + 114); ctx.stroke();
      // rigging
      ctx.strokeStyle = rgba('#2A1C12', 0.65); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mx, top); ctx.lineTo(mx - 110, 28); ctx.moveTo(mx, top); ctx.lineTo(mx + 150, 28); ctx.stroke();
    }
    // flag
    ctx.fillStyle = '#D8753A'; ctx.beginPath(); ctx.moveTo(10, -330); ctx.quadraticCurveTo(40, -320, 66, -310); ctx.lineTo(10, -296); ctx.closePath(); ctx.fill();
  } else {
    // steam cargo ship: funnel, superstructure, derricks
    ctx.fillStyle = '#D9C7A2'; ctx.fillRect(-180, -44, 210, 70); ctx.strokeStyle = '#3A2A1B'; ctx.lineWidth = 5; ctx.strokeRect(-180, -44, 210, 70);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#274C50'; ctx.fillRect(-158 + i * 52, -28, 32, 24); ctx.strokeStyle = rgba('#F7E4B8', 0.6); ctx.lineWidth = 2; ctx.strokeRect(-158 + i * 52, -28, 32, 24); }
    ctx.fillStyle = '#8B4A2E'; ctx.fillRect(-18, -132, 70, 90); ctx.strokeStyle = '#2A1A10'; ctx.lineWidth = 6; ctx.strokeRect(-18, -132, 70, 90);
    ctx.fillStyle = '#2C2A27'; ctx.fillRect(-18, -132, 70, 26);
    ctx.strokeStyle = '#C9853B'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-18, -100); ctx.lineTo(52, -100); ctx.stroke();
    // mast + derrick + crates on deck
    ctx.strokeStyle = '#3A281A'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(150, 28); ctx.lineTo(170, -250); ctx.stroke();
    ctx.strokeStyle = rgba('#2A1C12', 0.7); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(150, -80); ctx.lineTo(236, 28); ctx.moveTo(150, -80); ctx.lineTo(66, 30); ctx.stroke();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? '#8C613B' : '#73502F'; ctx.fillRect(74 + i * 24, 6 - (i === 1 ? 24 : 0), 30, 26); ctx.strokeStyle = '#2E1D12'; ctx.lineWidth = 3; ctx.strokeRect(74 + i * 24, 6 - (i === 1 ? 24 : 0), 30, 26); }
    // smoke
    const tt = o.t || 0;
    for (let i = 0; i < 5; i++) { const px = 20 + i * 34 + Math.sin(tt * 0.7 + i) * 12, py = -160 - i * 32 + Math.cos(tt + i) * 8, r = 22 + i * 12; ctx.fillStyle = rgba('#D8CFC0', 0.3 - i * 0.04); ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); }
  }
  // bow wave
  ctx.strokeStyle = 'rgba(232,248,240,0.7)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(292, 122); ctx.quadraticCurveTo(346, 136, 380, 164); ctx.stroke();
  ctx.restore();
}

// --- render routing ---
function renderProp(ctx, kind, o) {
  const x = o.x ?? E.x, y = o.y ?? E.y, s = o.scale ?? E.scale, t = o.t ?? 0;
  if (kind === 'cargoShip') return ship(ctx, x, y, s, { t });
  if (kind === 'sailingShip') return ship(ctx, x, y + 40, s * 0.95, { mode: 'sail', t });
  if (kind.startsWith('crate')) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (kind === 'crateSugar') crate(ctx, 0, 0, 230, 190, { kind: 'sugar', t });
    else if (kind === 'crateCoffee') crate(ctx, 0, 0, 230, 190, { kind: 'coffee', t });
    else if (kind === 'crateProduce') crate(ctx, 0, 0, 230, 190, { kind: 'produce', open: true, t });
    else if (kind === 'crateSealed') crate(ctx, 0, 0, 250, 210, { kind: 'sealed', glint: true, t });
    else if (kind === 'crateOpen') crate(ctx, 0, 0, 280, 220, { kind: 'sugar', open: true, glint: true, t });
    else if (kind === 'crateLid') crate(ctx, 0, 0, 260, 200, { kind: 'sugar', open: true, lid: true, progress: o.progress, t });
    else if (kind === 'crateStack') { crate(ctx, -122, 10, 220, 180, { kind: 'sugar', t }); crate(ctx, 122, 10, 220, 180, { kind: 'coffee', t }); crate(ctx, 0, -166, 220, 180, { kind: 'produce', t }); }
    else if (kind === 'crateClosed') crate(ctx, 0, 0, 230, 190, { kind: 'sealed', t });
    ctx.restore(); return;
  }
  if (kind === 'trashBag' || kind === 'trashBagRow') {
    const drawBag = (bx, by, sc, col) => {
      ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(6,10,10,0.34)'; ctx.beginPath(); ctx.ellipse(6, 118, 94, 26, 0, 0, TAU); ctx.fill();
      const g = ctx.createLinearGradient(-80, -60, 80, 120); g.addColorStop(0, col[0]); g.addColorStop(0.5, col[1]); g.addColorStop(1, col[2]);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-34, -98); ctx.bezierCurveTo(-20, -76, 24, -72, 36, -94); ctx.bezierCurveTo(66, -56, 96, -12, 86, 44); ctx.bezierCurveTo(76, 98, 40, 120, 0, 122); ctx.bezierCurveTo(-56, 124, -92, 82, -88, 26); ctx.bezierCurveTo(-86, -24, -64, -62, -34, -98); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,24,24,0.75)'; ctx.lineWidth = 5; ctx.stroke();
      // folded tie
      ctx.strokeStyle = '#222A2B'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-32, -84); ctx.quadraticCurveTo(0, -68, 34, -80); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.beginPath(); ctx.ellipse(-36, -14, 16, 46, 0.25, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(14,18,18,0.4)'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-54 + i * 26, 12 + i * 12); ctx.quadraticCurveTo(-30 + i * 24, 36 + i * 12, -8 + i * 20, 58 + i * 8); ctx.stroke(); }
      ctx.restore();
    };
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (kind === 'trashBag') drawBag(0, 0, 1, ['#4B5B5E', '#2D3B3E', '#172225']);
    else { drawBag(-150, 10, 0.92, ['#56666A', '#2E4144', '#192629']); drawBag(10, -22, 1.06, ['#3C5054', '#26383B', '#131F22']); drawBag(166, 18, 0.88, ['#5B6B6E', '#334548', '#1A272A']); }
    ctx.restore(); return;
  }
  if (kind === 'dumpster') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,10,0.34)'; ctx.beginPath(); ctx.ellipse(0, 156, 270, 34, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, '#3B6C63'); g.addColorStop(0.5, '#2A544D'); g.addColorStop(1, '#132E2B');
    ctx.fillStyle = g; roundRect(ctx, -236, -84, 472, 236, 14); ctx.fill(); ctx.strokeStyle = '#0D1D1B'; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = rgba('#B8E4D8', 0.25); ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-202 + i * 76, -62); ctx.lineTo(-202 + i * 76, 130); ctx.stroke(); }
    ctx.fillStyle = '#18302C'; ctx.beginPath(); ctx.moveTo(-250, -84); ctx.lineTo(254, -84); ctx.lineTo(226, -124); ctx.lineTo(-212, -124); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#0B1917'; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = '#2A2622'; for (const wx of [-180, 180]) { ctx.beginPath(); ctx.arc(wx, 148, 28, 0, TAU); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.stroke(); ctx.fillStyle = '#5D6662'; ctx.beginPath(); ctx.arc(wx, 148, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#2A2622'; }
    ctx.fillStyle = '#D9C7A2'; roundRect(ctx, -72, -18, 144, 70, 8); ctx.fill(); ctx.strokeStyle = '#20302D'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#2B4A44'; for (let i = 0; i < 4; i++) ctx.fillRect(-56 + i * 30, 0, 14, 34);
    ctx.restore(); return;
  }
  if (kind === 'refusePile') {
    const rng = makeRng('refusepile');
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.38)'; ctx.beginPath(); ctx.ellipse(0, 108, 300, 46, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#3D2B1E', '#4B3625', '#2E2118'][i % 3]; ctx.beginPath(); ctx.ellipse(-160 + i * 80, 64 - Math.abs(i - 2) * 26, 120, 60, 0, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 22; i++) { const px = rng.range(-230, 230), py = rng.range(-16, 86); ctx.save(); ctx.translate(px, py); ctx.rotate(rng.range(0, TAU)); ctx.fillStyle = rng.pick(['#D9B66F', '#B9914E', '#8E6337', '#F0D08E']); ctx.beginPath(); ctx.ellipse(0, 0, rng.range(10, 26), rng.range(4, 10), 0, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba('#2C1A10', 0.5); ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); }
    for (let i = 0; i < 12; i++) seedHusk(ctx, rng.range(-220, 220), rng.range(0, 96), rng.range(22, 44), rng.range(0, TAU), i + 70);
    ctx.restore(); return;
  }
  if (kind === 'graveMarker') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.34)'; ctx.beginPath(); ctx.ellipse(4, 112, 104, 22, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(-62, -150, 70, 110); g.addColorStop(0, '#C8BFA9'); g.addColorStop(0.5, '#948B78'); g.addColorStop(1, '#575044');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-64, 108); ctx.lineTo(-64, -72); ctx.quadraticCurveTo(-64, -146, 0, -152); ctx.quadraticCurveTo(64, -146, 64, -72); ctx.lineTo(64, 108); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3E382E'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = rgba('#F5EAD0', 0.35); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-46, -82); ctx.lineTo(-46, 88); ctx.stroke();
    ctx.fillStyle = 'rgba(52,46,36,0.6)'; ctx.fillRect(-30, -66, 60, 8); ctx.fillRect(-30, -36, 60, 8); ctx.fillRect(-4, -86, 8, 94);
    ctx.fillStyle = '#4E6B45'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-48 + i * 30, 104, 22, 8, 0, 0, TAU); ctx.fill(); }
    ctx.restore(); return;
  }
  if (kind === 'bodyBag') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.12);
    ctx.fillStyle = 'rgba(6,10,10,0.25)'; ctx.beginPath(); ctx.ellipse(0, 34, 110, 20, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(0, -30, 0, 30); g.addColorStop(0, '#343C3E'); g.addColorStop(1, '#161D1F');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-100, 0); ctx.bezierCurveTo(-82, -28, 62, -32, 100, 0); ctx.bezierCurveTo(62, 32, -82, 28, -100, 0); ctx.fill(); ctx.strokeStyle = '#0C1213'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = 'rgba(220,230,220,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-82, 0); ctx.lineTo(82, 0); ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'hoseCoil') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.32)'; ctx.beginPath(); ctx.ellipse(8, 48, 180, 46, 0, 0, TAU); ctx.fill();
    for (let r = 0; r < 4; r++) { const rr = 150 - r * 30; ctx.strokeStyle = r % 2 ? '#2F6C58' : '#3F8069'; ctx.lineWidth = 24; ctx.beginPath(); ctx.ellipse(r * 6, 24 - r * 14, rr, rr * 0.42, -0.06, 0, TAU); ctx.stroke(); ctx.strokeStyle = rgba('#C0E0C4', 0.3); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(r * 6 - 3, 18 - r * 14, rr, rr * 0.42, -0.06, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke(); }
    ctx.strokeStyle = '#C4A15E'; ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(140, -26); ctx.quadraticCurveTo(220, -40, 260, 4); ctx.stroke();
    ctx.strokeStyle = '#8B6B35'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(260, 4); ctx.lineTo(260, 28); ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'terracottaPot') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.34)'; ctx.beginPath(); ctx.ellipse(10, 172, 190, 34, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(-150, 0, 160, 0); g.addColorStop(0, '#E19A63'); g.addColorStop(0.45, '#C27344'); g.addColorStop(1, '#7E432A');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-132, 10); ctx.lineTo(150, 10); ctx.lineTo(122, 162); ctx.lineTo(-104, 162); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#4B2715'; ctx.lineWidth = 7; ctx.stroke();
    const rg = ctx.createLinearGradient(-160, -26, 170, 34); rg.addColorStop(0, '#E8A873'); rg.addColorStop(0.5, '#C77A4A'); rg.addColorStop(1, '#7E432A');
    ctx.fillStyle = rg; roundRect(ctx, -160, -16, 332, 54, 14); ctx.fill(); ctx.strokeStyle = '#4B2715'; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = '#543623'; ctx.beginPath(); ctx.ellipse(4, -8, 142, 18, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba('#FFE0BC', 0.5); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-138, 20); ctx.lineTo(-118, 148); ctx.stroke();
    const rng = makeRng('potchips'); for (let i = 0; i < 9; i++) { ctx.fillStyle = rgba('#F2BE91', 0.3); ctx.beginPath(); ctx.ellipse(rng.range(-110, 120), rng.range(34, 146), rng.range(5, 12), rng.range(3, 6), rng.range(-0.5, 0.5), 0, TAU); ctx.fill(); }
    ctx.restore(); return;
  }
  if (kind === 'fencePanel' || kind === 'picketSection') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const n = kind === 'fencePanel' ? 7 : 10, gap = kind === 'fencePanel' ? 54 : 44, x0 = -((n - 1) * gap) / 2;
    ctx.fillStyle = 'rgba(6,10,8,0.3)'; ctx.beginPath(); ctx.ellipse(0, 128, 230, 28, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < n; i++) {
      const px = x0 + i * gap, h = 218 + (i % 3) * 8;
      const g = ctx.createLinearGradient(px - 20, 0, px + 20, 0); g.addColorStop(0, '#D8C09B'); g.addColorStop(0.5, '#B49773'); g.addColorStop(1, '#755A3F');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px - 21, 118); ctx.lineTo(px - 21, 118 - h + 26); ctx.lineTo(px, 118 - h); ctx.lineTo(px + 21, 118 - h + 26); ctx.lineTo(px + 21, 118); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3F2E1F'; ctx.lineWidth = 4.5; ctx.stroke();
      ctx.strokeStyle = rgba('#F5E8CF', 0.28); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px - 8, 118 - h + 34); ctx.lineTo(px - 8, 100); ctx.stroke();
      ctx.fillStyle = '#2C2520'; ctx.beginPath(); ctx.arc(px, 118 - h * 0.5, 4, 0, TAU); ctx.arc(px, 118 - 54, 4, 0, TAU); ctx.fill();
    }
    for (const ry of [118 - 130, 118 - 48]) { ctx.fillStyle = '#9A7C58'; ctx.fillRect(-n * gap / 2 - 16, ry - 9, n * gap + 24, 18); ctx.strokeStyle = '#3F2E1F'; ctx.lineWidth = 4.5; ctx.strokeRect(-n * gap / 2 - 16, ry - 9, n * gap + 24, 18); }
    ctx.restore(); return;
  }
  if (kind === 'gardenBench') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.32)'; ctx.beginPath(); ctx.ellipse(0, 150, 280, 34, 0, 0, TAU); ctx.fill();
    // slatted seat
    for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#B08358', '#9C7049', '#8B643F', '#7B5838'][i]; ctx.fillRect(-250, 64 + i * 20, 500, 17); ctx.strokeStyle = '#33251A'; ctx.lineWidth = 3; ctx.strokeRect(-250, 64 + i * 20, 500, 17); }
    // legs
    for (const lx of [-214, 186]) { ctx.fillStyle = '#3F5D4B'; ctx.fillRect(lx, 66, 26, 84); ctx.strokeStyle = '#1E2E26'; ctx.lineWidth = 4; ctx.strokeRect(lx, 66, 26, 84); }
    // backrest
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#A97C53', '#987048', '#88633F'][i]; ctx.fillRect(-250, -84 + i * 30, 500, 22); ctx.strokeStyle = '#33251A'; ctx.lineWidth = 3; ctx.strokeRect(-250, -84 + i * 30, 500, 22); }
    ctx.strokeStyle = '#3F5D4B'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-240, 72); ctx.lineTo(-254, -96); ctx.moveTo(224, 72); ctx.lineTo(238, -96); ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'sampleTube') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,10,0.25)'; ctx.beginPath(); ctx.ellipse(8, 196, 74, 18, 0, 0, TAU); ctx.fill();
    // glass tube
    const g = ctx.createLinearGradient(-46, 0, 50, 0); g.addColorStop(0, 'rgba(238,252,246,0.7)'); g.addColorStop(0.35, 'rgba(160,206,198,0.3)'); g.addColorStop(0.7, 'rgba(236,252,246,0.55)'); g.addColorStop(1, 'rgba(80,124,120,0.55)');
    ctx.fillStyle = g; roundRect(ctx, -46, -142, 92, 320, 30); ctx.fill(); ctx.strokeStyle = 'rgba(30,62,62,0.75)'; ctx.lineWidth = 6; ctx.stroke();
    // stopper / rim
    ctx.fillStyle = '#C9955E'; roundRect(ctx, -54, -168, 108, 44, 12); ctx.fill(); ctx.strokeStyle = '#5F3E26'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,247,225,0.86)'; roundRect(ctx, -36, 58, 72, 84, 4); ctx.fill(); ctx.strokeStyle = 'rgba(40,45,35,0.45)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#C85B3C'; ctx.fillRect(-36, 58, 72, 13);
    // glare line
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-28, -116); ctx.lineTo(-28, 88); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(26, -88); ctx.lineTo(26, 42); ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'petriDish') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,10,0.3)'; ctx.beginPath(); ctx.ellipse(10, 32, 174, 42, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(214,240,232,0.6)'; ctx.beginPath(); ctx.ellipse(0, 0, 166, 120, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(30,62,62,0.7)'; ctx.lineWidth = 6; ctx.stroke();
    const ag = ctx.createRadialGradient(-30, -30, 6, 0, 0, 130); ag.addColorStop(0, 'rgba(247,238,196,0.94)'); ag.addColorStop(1, 'rgba(190,172,116,0.9)');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.ellipse(0, 0, 138, 98, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(40,50,42,0.5)'; ctx.lineWidth = 4; ctx.stroke();
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; ctx.strokeStyle = 'rgba(40,60,58,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 150, Math.sin(a) * 108); ctx.lineTo(Math.cos(a) * 166, Math.sin(a) * 120); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.62)'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(0, 0, 142, 102, 0, Math.PI * 1.05, Math.PI * 1.3); ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'barcodeCard') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    roundRect(ctx, -310, -120, 620, 240, 18); ctx.fillStyle = '#F7ECD2'; ctx.fill(); ctx.strokeStyle = '#2A2B25'; ctx.lineWidth = 6; ctx.stroke();
    const rng = makeRng('barcode'); let px = -262;
    for (let i = 0; i < 46; i++) { const ww = rng.pick([5, 8, 11, 16]), hh = 124 - (i % 9 === 0 ? 16 : 0); ctx.fillStyle = '#16201F'; ctx.fillRect(px, -68, ww, hh); px += ww + rng.pick([5, 7, 10]); if (px > 250) break; }
    ctx.strokeStyle = 'rgba(22,32,31,0.5)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.strokeStyle = 'rgba(247,236,210,0.25)'; ctx.beginPath(); ctx.moveTo(-300 + i * 130, -112); ctx.lineTo(-320 + i * 130, 112); ctx.stroke(); }
    ctx.restore(); return;
  }
  if (kind === 'scaleCard') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    roundRect(ctx, -280, -150, 560, 300, 18); ctx.fillStyle = '#0F343A'; ctx.fill(); ctx.strokeStyle = rgba(C.cyan, 0.7); ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#F6E8C8'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-220, 48); ctx.lineTo(220, 48); ctx.stroke();
    for (let i = 0; i <= 10; i++) { const xx = -220 + i * 44; ctx.lineWidth = i % 5 === 0 ? 8 : 4; ctx.beginPath(); ctx.moveTo(xx, 30); ctx.lineTo(xx, 72); ctx.stroke(); }
    ctx.strokeStyle = rgba(C.cyan, 0.7); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-220, -64); ctx.lineTo(220, -64); ctx.stroke();
    ctx.fillStyle = 'rgba(119,224,216,0.22)'; roundRect(ctx, -220, -98, 100, 24, 12); ctx.fill(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'clipboard' || kind === 'treatyClipboard') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,10,0.3)'; ctx.beginPath(); ctx.ellipse(8, 196, 190, 26, 0, 0, TAU); ctx.fill();
    roundRect(ctx, -160, -190, 320, 400, 18); ctx.fillStyle = '#8B623F'; ctx.fill(); ctx.strokeStyle = '#3C2818'; ctx.lineWidth = 7; ctx.stroke();
    roundRect(ctx, -138, -158, 276, 344, 8); ctx.fillStyle = '#F6EED9'; ctx.fill(); ctx.strokeStyle = '#8F8064'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#3D4B45'; roundRect(ctx, -64, -210, 128, 56, 14); ctx.fill(); ctx.strokeStyle = '#18221F'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = 'rgba(86,96,88,0.55)'; for (let i = 0; i < 8; i++) { ctx.fillRect(-104, -112 + i * 32, i === 7 ? 120 : 208, 8); }
    if (kind === 'treatyClipboard') {
      // wax seal + ribbon
      ctx.fillStyle = '#A93F2F'; ctx.beginPath(); ctx.arc(84, 128, 36, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5C1B12'; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = '#D5A64A'; ctx.beginPath(); ctx.arc(84, 128, 15, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#A93F2F'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(64, 150); ctx.lineTo(40, 190); ctx.moveTo(100, 150); ctx.lineTo(122, 190); ctx.stroke();
      ctx.fillStyle = '#1E4F54'; roundRect(ctx, -104, -130, 208, 48, 6); ctx.fill();
    } else {
      // check marks
      ctx.strokeStyle = '#2F7B5E'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-118, -102 + i * 32); ctx.lineTo(-108, -90 + i * 32); ctx.lineTo(-88, -114 + i * 32); ctx.stroke(); }
    }
    ctx.restore(); return;
  }
  if (kind === 'treatyScroll') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.28)'; ctx.beginPath(); ctx.ellipse(0, 42, 230, 34, 0, 0, TAU); ctx.fill();
    roundRect(ctx, -220, -48, 440, 110, 8); ctx.fillStyle = '#F4E8CA'; ctx.fill(); ctx.strokeStyle = '#9B8458'; ctx.lineWidth = 5; ctx.stroke();
    for (const xx of [-220, 220]) { ctx.fillStyle = '#E5D3A8'; ctx.beginPath(); ctx.ellipse(xx, 6, 33, 69, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7B633C'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = rgba('#7B633C', 0.45); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(xx, 6, 18, 54, 0, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(86,70,42,0.5)'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-142, -24 + i * 20); ctx.lineTo(120 - (i % 2) * 36, -24 + i * 20); ctx.stroke(); }
    ctx.fillStyle = '#A93F2F'; ctx.beginPath(); ctx.arc(146, 22, 24, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5C1B12'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#D5A64A'; ctx.beginPath(); ctx.arc(146, 22, 9, 0, TAU); ctx.fill();
    ctx.restore(); return;
  }
  if (kind === 'forSaleSign') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#5C4630'; ctx.fillRect(-9, -40, 18, 260); ctx.strokeStyle = '#2B1E12'; ctx.lineWidth = 4; ctx.strokeRect(-9, -40, 18, 260);
    ctx.fillStyle = '#F7EED7'; roundRect(ctx, -150, -164, 300, 148, 8); ctx.fill(); ctx.strokeStyle = '#C9573B'; ctx.lineWidth = 9; ctx.stroke();
    ctx.strokeStyle = '#C9573B'; ctx.lineWidth = 4; roundRect(ctx, -136, -150, 272, 120, 4); ctx.stroke();
    ctx.fillStyle = '#8B5E3A'; ctx.fillRect(-60, -18, 120, 10);
    ctx.restore(); return;
  }
  if (kind === 'trafficCone') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.28)'; ctx.beginPath(); ctx.ellipse(6, 42, 130, 26, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#B84A2E'; roundRect(ctx, -120, 20, 240, 32, 8); ctx.fill(); ctx.strokeStyle = '#4A1B10'; ctx.lineWidth = 5; ctx.stroke();
    const g = ctx.createLinearGradient(-60, -160, 70, 30); g.addColorStop(0, '#FF8A55'); g.addColorStop(0.5, '#E56338'); g.addColorStop(1, '#8E2D17');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-76, 24); ctx.lineTo(-22, -158); ctx.lineTo(22, -158); ctx.lineTo(76, 24); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#4A1B10'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#F7EAD0'; ctx.beginPath(); ctx.moveTo(-55, -42); ctx.lineTo(-39, -104); ctx.lineTo(39, -104); ctx.lineTo(55, -42); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(74,27,16,0.5)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,235,205,0.38)'; ctx.beginPath(); ctx.ellipse(-28, -24, 10, 40, 0.2, 0, TAU); ctx.fill();
    ctx.restore(); return;
  }
  if (kind === 'lotStake') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#6B4E32'; ctx.beginPath(); ctx.moveTo(-10, 150); ctx.lineTo(-14, -130); ctx.lineTo(0, -164); ctx.lineTo(14, -130); ctx.lineTo(10, 150); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2A1B0F'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = rgba('#D8B183', 0.45); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, 130); ctx.lineTo(-6, -112); ctx.stroke();
    ctx.fillStyle = '#F2E3BC'; roundRect(ctx, -70, -112, 140, 86, 5); ctx.fill(); ctx.strokeStyle = '#42301D'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#C9573B'; ctx.fillRect(-52, -96, 104, 56);
    ctx.restore(); return;
  }
  if (kind === 'boundaryMarker') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#6B4A2C'; ctx.fillRect(-7, -20, 14, 130); ctx.strokeStyle = '#2C1B0E'; ctx.lineWidth = 4; ctx.strokeRect(-7, -20, 14, 130);
    ctx.fillStyle = '#F5E5C0'; roundRect(ctx, -62, -82, 124, 70, 8); ctx.fill(); ctx.strokeStyle = '#364B45'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#2A7C7C'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-40, -46); ctx.lineTo(40, -46); ctx.stroke();
    ctx.fillStyle = '#F5E5C0'; ctx.beginPath(); ctx.arc(0, -82, 10, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#364B45'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'flagPin') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#E6D7B8'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 110); ctx.lineTo(0, -130); ctx.stroke();
    ctx.fillStyle = o.dir === "cyan" ? '#5EC7C4' : '#F0A43C'; ctx.beginPath(); ctx.moveTo(4, -130); ctx.bezierCurveTo(44, -144, 76, -102, 120, -116); ctx.lineTo(120, -52); ctx.bezierCurveTo(74, -38, 44, -78, 4, -66); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3A2A18'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#E8D8B6'; ctx.beginPath(); ctx.ellipse(0, 110, 20, 8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5E4A2F'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'buoy') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const col = o.dir === 'green' ? ['#7BC96A', '#3F874A'] : ['#F0784D', '#A93F2F'];
    ctx.fillStyle = 'rgba(160,225,218,0.32)'; ctx.beginPath(); ctx.ellipse(0, 60, 92, 22, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(-50, -60, 60, 60); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-48, 40); ctx.quadraticCurveTo(-54, -28, 0, -62); ctx.quadraticCurveTo(54, -28, 48, 40); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#30241A'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#F6E8C8'; ctx.fillRect(-44, 0, 88, 16); ctx.strokeStyle = '#30241A'; ctx.lineWidth = 4; ctx.strokeRect(-44, 0, 88, 16);
    ctx.fillStyle = '#4B5B5A'; ctx.fillRect(-7, -112, 14, 54); ctx.strokeStyle = '#1E2828'; ctx.lineWidth = 4; ctx.strokeRect(-7, -112, 14, 54);
    ctx.fillStyle = '#F5C24B'; ctx.beginPath(); ctx.arc(0, -120, 15, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5B4216'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'lantern') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 260); g.addColorStop(0, 'rgba(255,227,156,0.82)'); g.addColorStop(0.3, 'rgba(255,197,112,0.34)'); g.addColorStop(1, 'rgba(255,190,100,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 260, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1B1410'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, -86, 42, Math.PI, 0); ctx.stroke();
    roundRect(ctx, -46, -48, 92, 132, 14); ctx.fillStyle = '#FFD98E'; ctx.fill(); ctx.strokeStyle = '#231A14'; ctx.lineWidth = 8; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,225,0.65)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-16, -30); ctx.lineTo(-16, 64); ctx.moveTo(16, -30); ctx.lineTo(16, 64); ctx.stroke();
    ctx.fillStyle = '#C9853B'; roundRect(ctx, -58, 84, 116, 22, 6); ctx.fill(); ctx.strokeStyle = '#2A1A0E'; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'magnifier') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.35);
    ctx.strokeStyle = '#5C3E22'; ctx.lineWidth = 24; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(80, 80); ctx.lineTo(214, 214); ctx.stroke();
    ctx.strokeStyle = rgba('#D5A66F', 0.55); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(86, 74); ctx.lineTo(208, 196); ctx.stroke();
    ctx.fillStyle = 'rgba(170,220,214,0.26)'; ctx.beginPath(); ctx.arc(0, 0, 120, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#C9A05C'; ctx.lineWidth = 16; ctx.stroke(); ctx.strokeStyle = '#3E2A14'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 128, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 96, Math.PI * 1.08, Math.PI * 1.36); ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'thermometer') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    roundRect(ctx, -24, -210, 48, 330, 24); ctx.fillStyle = '#EAF4F0'; ctx.fill(); ctx.strokeStyle = '#26403F'; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = '#D84A36'; roundRect(ctx, -10, -30, 20, 126, 10); ctx.fill(); ctx.beginPath(); ctx.arc(0, 112, 40, 0, TAU); ctx.fill(); ctx.strokeStyle = '#4A1810'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = 'rgba(40,64,60,0.6)'; ctx.lineWidth = 4; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(18, -170 + i * 28); ctx.lineTo(38, -170 + i * 28); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; roundRect(ctx, -15, -194, 8, 270, 4); ctx.fill();
    ctx.restore(); return;
  }
  if (kind === 'wateringCan') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.3)'; ctx.beginPath(); ctx.ellipse(0, 122, 190, 30, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(-120, 0, 130, 0); g.addColorStop(0, '#6B9B8C'); g.addColorStop(0.5, '#48766B'); g.addColorStop(1, '#284C45');
    ctx.fillStyle = g; roundRect(ctx, -112, -62, 224, 176, 22); ctx.fill(); ctx.strokeStyle = '#15302B'; ctx.lineWidth = 8; ctx.stroke();
    ctx.strokeStyle = '#3D6A60'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(106, -18); ctx.lineTo(248, -114); ctx.stroke(); ctx.strokeStyle = '#17342F'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(106, -18); ctx.lineTo(248, -114); ctx.stroke();
    ctx.fillStyle = '#A9B48F'; ctx.beginPath(); ctx.ellipse(258, -122, 34, 52, -0.7, 0, TAU); ctx.fill(); ctx.strokeStyle = '#314A3D'; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = '#355F55'; for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(250 + i * 5 - k * 18, -128 - i * 4 + k * 26, 5, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#3D6A60'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(-22, -66, 92, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.strokeStyle = '#17342F'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-22, -66, 92, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.strokeStyle = rgba('#D3EFE4', 0.3); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-90, -34); ctx.lineTo(-90, 88); ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'bucket' || kind === 'spoon' || kind === 'seedPacket') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (kind === 'bucket') {
      ctx.fillStyle = 'rgba(6,10,8,0.3)'; ctx.beginPath(); ctx.ellipse(0, 120, 150, 28, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5B7B86'; ctx.beginPath(); ctx.moveTo(-118, -54); ctx.lineTo(118, -54); ctx.lineTo(96, 112); ctx.lineTo(-96, 112); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#233A42'; ctx.lineWidth = 7; ctx.stroke();
      ctx.fillStyle = '#314B55'; ctx.beginPath(); ctx.ellipse(0, -54, 118, 26, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#233A42'; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = '#B8C4C4'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, -58, 114, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.strokeStyle = rgba('#D4E6EA', 0.35); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-92, -34); ctx.lineTo(-76, 88); ctx.stroke();
    } else if (kind === 'spoon') {
      ctx.rotate(-0.35);
      const g = ctx.createLinearGradient(-160, 0, 170, 0); g.addColorStop(0, '#D7D9D2'); g.addColorStop(0.5, '#9AA19A'); g.addColorStop(1, '#5B6660');
      ctx.fillStyle = g; roundRect(ctx, -20, -30, 240, 32, 16); ctx.fill(); ctx.strokeStyle = '#3E4843'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-74, -20, 86, 56, 0.12, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3E4843'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = 'rgba(30,40,36,0.35)'; ctx.beginPath(); ctx.ellipse(-74, -14, 64, 36, 0.12, 0, TAU); ctx.fill();
      // sugar crystals in spoon
      for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#FFFDF2' : '#E5DFC9'; ctx.beginPath(); ctx.moveTo(-104 + i * 7, -34 - (i % 3) * 6); ctx.lineTo(-92 + i * 7, -42 - (i % 2) * 8); ctx.lineTo(-80 + i * 7, -30 - (i % 3) * 4); ctx.closePath(); ctx.fill(); }
    } else {
      ctx.fillStyle = '#EAD9B2'; roundRect(ctx, -86, -120, 172, 240, 12); ctx.fill(); ctx.strokeStyle = '#7B5C34'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#4E8A58'; roundRect(ctx, -86, -120, 172, 92, 12); ctx.fill(); ctx.strokeStyle = '#284B31'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#F4E4BD'; ctx.beginPath(); ctx.arc(0, -76, 28, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7B5C34'; ctx.lineWidth = 4; ctx.stroke();
      leaf(ctx, 0, -38, 66, 22, -0.4, '#4E8A58', { veins: 4 });
      ctx.fillStyle = 'rgba(86,72,42,0.45)'; for (let i = 0; i < 3; i++) ctx.fillRect(-60, 10 + i * 24, 120 - i * 20, 7);
    }
    ctx.restore(); return;
  }
  if (kind === 'nestMound') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const rng = makeRng('mound');
    ctx.fillStyle = 'rgba(6,10,8,0.32)'; ctx.beginPath(); ctx.ellipse(12, 78, 260, 46, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(-40, -30, 20, 0, 30, 250); g.addColorStop(0, '#C18B58'); g.addColorStop(0.55, '#91623C'); g.addColorStop(1, '#4F3220');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-230, 74); ctx.bezierCurveTo(-180, 22, -126, -10, -76, -62); ctx.bezierCurveTo(-22, -88, 50, -82, 110, -42); ctx.bezierCurveTo(170, -8, 208, 30, 238, 76); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3A2416'; ctx.lineWidth = 6; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#20130C'; ctx.beginPath(); ctx.ellipse(14, -28, 42, 22, 0.1, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba('#D6A47A', 0.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(14, -28, 42, 22, 0.1, Math.PI * 1.05, Math.PI * 1.8); ctx.stroke();
    for (let i = 0; i < 26; i++) { ctx.fillStyle = rgba(rng.chance(0.5) ? '#E0B382' : '#2E1D12', rng.range(0.2, 0.5)); ctx.beginPath(); ctx.ellipse(rng.range(-200, 200), rng.range(-50, 66), rng.range(6, 20), rng.range(4, 10), rng.range(0, TAU), 0, TAU); ctx.fill(); }
    ctx.restore();
    for (const [px, py] of [[-150, 34], [-74, -52], [104, 8], [160, 34]]) pebble(ctx, px, py, 24, 14, 0.3, px);
    ctx.restore(); return;
  }
  if (kind === 'pebbleLandmark') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    pebble(ctx, 0, 0, 128, 82, 0.18, 44);
    ctx.strokeStyle = rgba('#FFF7E0', 0.35); ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(-32, -28, 44, 22, -0.3, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'trailMarker') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.28)'; ctx.beginPath(); ctx.ellipse(150, 14, 150, 28, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#F0E1BC'; ctx.strokeStyle = '#7A5F3A'; ctx.lineWidth = 5;
    for (const [px, py, rot] of [[0, 0, 0.2], [86, -26, -0.2], [170, 10, 0.1]]) { ctx.save(); ctx.translate(px, py); ctx.rotate(rot); roundRect(ctx, -34, -46, 68, 92, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#B9583B'; ctx.fillRect(-34, -24, 68, 12); ctx.fillStyle = '#4E7C76'; ctx.fillRect(-34, 22, 68, 12); ctx.restore(); }
    ctx.restore(); return;
  }
  if (kind === 'sprinkler') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#7C8A8C'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-30, 80); ctx.lineTo(-30, -20); ctx.quadraticCurveTo(0, -70, 90, -54); ctx.stroke();
    ctx.fillStyle = '#D8A84E'; ctx.beginPath(); ctx.ellipse(110, -50, 34, 20, 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5A3D18'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#495B5E'; roundRect(ctx, -64, 70, 80, 28, 8); ctx.fill(); ctx.strokeStyle = '#1F2A2C'; ctx.lineWidth = 5; ctx.stroke();
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = rgba('#BCE8E0', 0.65 - i * 0.1); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(140 + i * 18, -52 - i * 8 * 0); ctx.quadraticCurveTo(190 + i * 30, -60 - i * 2, 226 + i * 34, -38 + i * 12); ctx.stroke(); }
    ctx.restore(); return;
  }
  if (kind === 'cargoHatch') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#12282B'; roundRect(ctx, -300, -160, 600, 320, 22); ctx.fill(); ctx.strokeStyle = '#081417'; ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = '#3A2A1A'; ctx.lineWidth = 16; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 112, -156); ctx.lineTo(i * 112, 156); ctx.stroke(); }
    ctx.fillStyle = '#2C2017'; roundRect(ctx, -320, -184, 640, 34, 10); ctx.fill(); ctx.strokeStyle = '#0E1717'; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = '#1A3032'; ctx.strokeStyle = '#081417'; ctx.lineWidth = 6; roundRect(ctx, -318, 148, 636, 34, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C9853B'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-260 + i * 104, -168, 9, 0, TAU); ctx.fill(); }
    ctx.restore(); return;
  }
  if (kind === 'pallet') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,10,8,0.3)'; ctx.beginPath(); ctx.ellipse(0, 90, 250, 32, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#B08A5E', '#9A784F', '#8B6A45', '#A17E54'][i]; ctx.fillRect(-230, 16 + i * 22, 460, 16); ctx.strokeStyle = '#3E2E1D'; ctx.lineWidth = 4; ctx.strokeRect(-230, 16 + i * 22, 460, 16); }
    for (const bx of [-210, -20, 170]) { ctx.fillStyle = '#6B5135'; ctx.fillRect(bx, 10, 40, 94); ctx.strokeStyle = '#332515'; ctx.lineWidth = 4; ctx.strokeRect(bx, 10, 40, 94); }
    ctx.restore(); return;
  }
  // fallback impossible
}

const propDefs = [
  ['cargoShip', 'Cargo steamship', 'Late-1800s steam cargo ship with funnel, derricks, deck crates and smoke'],
  ['sailingShip', 'Sailing cargo ship', 'Three-masted cargo sailing ship with sails and rigging'],
  ['crateSugar', 'Sugar crate', 'Wooden cargo crate with amber sugar stencil strip'],
  ['crateCoffee', 'Coffee crate', 'Wooden cargo crate with dark coffee stencil strip'],
  ['crateProduce', 'Produce crate', 'Open crate with colourful produce and straw'],
  ['crateSealed', 'Sealed crate', 'Nailed cargo crate with teal stencil strip and glints'],
  ['crateOpen', 'Open crate', 'Open crate with straw, sugar cargo and moisture glints'],
  ['crateLid', 'Crate with sliding lid', 'Crate with a moving wooden lid'],
  ['crateStack', 'Stack of three crates', 'Three cargo crates stacked in a pyramid'],
  ['crateClosed', 'Closed crate', 'Plain closed cargo crate'],
  ['trashBag', 'Trash bag', 'Tied dark refuse bag with glossy folds'],
  ['trashBagRow', 'Three trash bags', 'Row of three tied refuse bags'],
  ['dumpster', 'Dock dumpster', 'Green steel dock dumpster with lid and wheels'],
  ['refusePile', 'Refuse pile', 'Heap of organic refuse, husks and debris'],
  ['graveMarker', 'Grave marker', 'Rounded stone marker with carved cross and moss'],
  ['bodyBag', 'Small body bag', 'Tiny dark body bag for a fallen worker'],
  ['hoseCoil', 'Garden hose coil', 'Coiled green garden hose with brass nozzle'],
  ['terracottaPot', 'Terracotta pot', 'Chipped terracotta garden pot'],
  ['fencePanel', 'Picket fence panel', 'Seven-picket wooden fence panel with rails and nails'],
  ['picketSection', 'Long picket section', 'Ten-picket fence section for background detail'],
  ['gardenBench', 'Garden bench', 'Slatted wooden bench with green frame'],
  ['sampleTube', 'Field sample tube', 'Glass sample tube with cork stopper and specimen label'],
  ['petriDish', 'Petri dish', 'Glass petri dish with agar and rim ticks'],
  ['barcodeCard', 'Hydrocarbon barcode card', 'Paper card with dense chemical barcode bars'],
  ['scaleCard', 'Scale card', 'Measuring scale card with tick marks and cyan marker'],
  ['clipboard', 'Field clipboard', 'Clipboard with checklist and metal clip'],
  ['treatyClipboard', 'Treaty clipboard', 'Clipboard with treaty page, blue header and wax seal'],
  ['treatyScroll', 'Treaty scroll', 'Rolled parchment treaty with wax seal'],
  ['forSaleSign', 'For sale sign', 'Bobbing real-estate sign with red border and post'],
  ['trafficCone', 'Traffic cone', 'Orange traffic cone with reflective band'],
  ['lotStake', 'Lot stake', 'Wooden lot stake with red-tagged card'],
  ['boundaryMarker', 'Boundary marker', 'Wooden boundary marker with plaque and cyan line'],
  ['flagPin', 'Flag pin', 'Pin with amber or cyan waving flag'],
  ['buoy', 'Channel buoy', 'Red or green channel buoy with amber light'],
  ['lantern', 'Cargo hold lantern', 'Hanging lantern casting warm radial glow'],
  ['magnifier', 'Magnifying glass', 'Brass magnifier with glass lens and wooden handle'],
  ['thermometer', 'Thermometer', 'Glass thermometer with red column and ticks'],
  ['wateringCan', 'Watering can', 'Teal watering can with rose spout'],
  ['bucket', 'Galvanised bucket', 'Galvanised bucket with wire handle'],
  ['spoon', 'Spoon with sugar', 'Metal spoon holding white sugar crystals'],
  ['seedPacket', 'Seed packet', 'Paper seed packet with green header and leaf emblem'],
  ['nestMound', 'Nest mound', 'Domed soil nest mound with entrance hole, pebbles and crumbs'],
  ['pebbleLandmark', 'Pebble landmark', 'Large smooth landmark pebble with highlight'],
  ['trailMarker', 'Trail markers', 'Three small trail marker cards on the ground'],
  ['sprinkler', 'Garden sprinkler', 'Metal impact sprinkler with water jets'],
  ['cargoHatch', 'Cargo hatch', 'Large open cargo hold hatch with beams and rivets'],
  ['pallet', 'Wooden pallet', 'Slatted cargo pallet'],
];
for (const [key, name, desc] of propDefs) {
  reg(`f.prop.${key}`, name, desc, (ctx, opts = {}) => renderProp(ctx, key, { ...E, ...opts }));
}

module.exports = { crate, ship, renderProp };
