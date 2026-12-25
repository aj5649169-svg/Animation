'use strict';
// Shared top-down ant drawing (FIXES item 8 and the raft): six jointed legs, elbowed antennae,
// mandibles, gaster/mesosoma/head. Queens are bigger, amber, with a crown and wing pads.
const { PAL, rgba } = require('../art/palette');
const TAU = Math.PI * 2;

class TopDownAnt {
  constructor(seed = 1) { this.phase = (Number(seed) * 0.37) % 1; }
  draw(ctx, opt) {
    const { x, y, ang = 0, scale = 1, t = 0, ph = 0, queen = false, alpha = 1 } = opt;
    const body = queen ? 1.42 : 1;
    const s = scale * body;
    const step = t * 6.4 + ph + this.phase;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(s, s);
    // contact shadow
    ctx.fillStyle = 'rgba(5,9,8,0.34)';
    ctx.beginPath(); ctx.ellipse(-2, 6, 27, 12, 0, 0, TAU); ctx.fill();
    // six jointed legs (coxa -> femur -> tibia), alternating tripod swing
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const bx = 12 - k * 10, hipY = side * 5;
        const swing = Math.sin(step + k * 2.1 + (side > 0 ? Math.PI : 0)) * 5.5;
        const kneeX = bx + (k === 0 ? 14 : k === 1 ? 2 : -13) + swing * 0.6;
        const kneeY = hipY + side * (17 + (k === 1 ? 2 : 0));
        const footX = kneeX + (k === 0 ? 10 : k === 1 ? 0 : -12) + swing;
        const footY = kneeY + side * (17 + (k === 1 ? 2 : 0));
        ctx.strokeStyle = '#24130B';
        ctx.lineWidth = 2.7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(bx, hipY); ctx.lineTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke();
      }
    }
    // gaster with segment rings and a rim highlight
    const gg = ctx.createRadialGradient(-13, -5, 2, -8, 0, 22);
    gg.addColorStop(0, queen ? '#B86A3C' : PAL.antLight);
    gg.addColorStop(0.55, queen ? '#844222' : PAL.antMid);
    gg.addColorStop(1, PAL.antDark);
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(-11, 0, queen ? 20 : 15, queen ? 12.5 : 9.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,6,0.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = rgba(PAL.antRim, 0.7); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(-11, 0, (queen ? 20 : 15) - 4, (queen ? 12.5 : 9.2) - 3, 0, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    for (let r = 0; r < 3; r++) {
      ctx.strokeStyle = 'rgba(28,14,8,0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(-16 + r * 4.5, 0, 1.7, queen ? 11 : 8, 0, 0, TAU); ctx.stroke();
    }
    // petiole node
    ctx.fillStyle = PAL.antDark;
    ctx.beginPath(); ctx.ellipse(5, 0, 3.4, 2.6, 0, 0, TAU); ctx.fill();
    // mesosoma
    ctx.fillStyle = queen ? '#8C4A2A' : PAL.antMid;
    ctx.beginPath(); ctx.ellipse(12, 0, 8.8, 6.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,6,0.8)'; ctx.lineWidth = 1.7; ctx.stroke();
    // head
    ctx.fillStyle = queen ? '#7C3E24' : PAL.antDark;
    ctx.beginPath(); ctx.ellipse(23, 0, 7.6, 6.3, 0, 0, TAU); ctx.fill(); ctx.stroke();
    // eyes
    ctx.fillStyle = '#120A05';
    ctx.beginPath(); ctx.arc(24, -4.4, 1.7, 0, TAU); ctx.arc(24, 4.4, 1.7, 0, TAU); ctx.fill();
    // mandibles, working slightly
    ctx.strokeStyle = '#E8D2A6'; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
    const mo = Math.sin(step * 0.5) * 2;
    ctx.beginPath(); ctx.moveTo(29, -3); ctx.quadraticCurveTo(36, -4 - mo, 38, -1); ctx.moveTo(29, 3); ctx.quadraticCurveTo(36, 4 + mo, 38, 1); ctx.stroke();
    // elbowed antennae
    ctx.strokeStyle = '#2A160D'; ctx.lineWidth = 1.9;
    for (const side of [-1, 1]) {
      const w = Math.sin(step * 0.8 + (side > 0 ? 0.8 : 0)) * 2.6;
      ctx.beginPath(); ctx.moveTo(27, side * 3.5); ctx.lineTo(35, side * (8 + w)); ctx.lineTo(44, side * (10 + w * 1.5)); ctx.stroke();
    }
    if (queen) {
      // crown mark so queens are unmistakable from workers
      ctx.fillStyle = 'rgba(255,220,140,0.96)';
      ctx.strokeStyle = '#7A4A14'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(17, -8); ctx.lineTo(20, -16); ctx.lineTo(25, -11); ctx.lineTo(30, -17); ctx.lineTo(33, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,242,214,0.30)';
      ctx.beginPath(); ctx.ellipse(-3, -14, 19, 6, -0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-3, 14, 19, 6, 0.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

module.exports = { TopDownAnt };
