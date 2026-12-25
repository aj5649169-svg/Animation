'use strict';
// Shared atmosphere pieces (FIXES item 6): clouds must read as clouds, not as dark smudges.
const TAU = Math.PI * 2;

// A recognisable cream cloud with a soft offset shadow beneath it. Use wherever a moving
// cloud shadow crosses a map, garden or sky. x/y is the cloud centre in design units.
function drawCloudShadow(ctx, x, y, scale = 1, alpha = 0.26) {
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // soft shadow on the ground / sea, clearly offset below the cloud body
  const sh = ctx.createRadialGradient(0, 34, 10, 0, 34, 230);
  sh.addColorStop(0, `rgba(6,18,22,${0.30 * alpha})`);
  sh.addColorStop(0.62, `rgba(6,18,22,${0.16 * alpha})`);
  sh.addColorStop(1, 'rgba(6,18,22,0)');
  ctx.save();
  ctx.translate(0, 42); ctx.scale(1, 0.5);
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.arc(0, 0, 230, 0, TAU); ctx.fill();
  ctx.restore();
  // cloud body: overlapping rounded lobes in cream with a shaded underside
  const lobes = [[-128, 4, 70], [-62, -24, 88], [22, -36, 96], [104, -12, 80], [162, 12, 58], [-18, 22, 80], [76, 24, 72]];
  ctx.fillStyle = `rgba(255,244,218,${0.58 * alpha})`;
  for (const [lx, ly, r] of lobes) { ctx.beginPath(); ctx.arc(lx, ly, r, 0, TAU); ctx.fill(); }
  ctx.fillStyle = `rgba(214,196,164,${0.34 * alpha})`;
  for (const [lx, ly, r] of [[-90, 30, 54], [0, 44, 64], [96, 36, 56]]) { ctx.beginPath(); ctx.ellipse(lx, ly, r * 1.25, r * 0.5, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = `rgba(255,252,240,${0.72 * alpha})`;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-62, -24, 86, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  ctx.beginPath(); ctx.arc(22, -36, 94, Math.PI * 1.12, Math.PI * 1.66); ctx.stroke();
  ctx.restore();
}

// Two clouds drifting across the frame in a loop (used by map and garden scenes).
function driftingClouds(ctx, t, t0, speed, alpha, opt = {}) {
  const y0 = opt.y0 !== undefined ? opt.y0 : 300;
  const dy = opt.dy !== undefined ? opt.dy : 290;
  const scale = opt.scale !== undefined ? opt.scale : 1;
  for (let i = 0; i < 2; i++) {
    const sx = ((t - t0) * speed + i * 1500) % 3000 - 400;
    const sy = y0 + i * dy;
    drawCloudShadow(ctx, sx, sy, scale, alpha);
  }
}

module.exports = { drawCloudShadow, driftingClouds };
