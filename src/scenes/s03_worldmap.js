'use strict';
// M01 S03 [675,990) 11.25-16.50 s:
//   A 11.25-12.70 "a war going on."   — first clash on the wet pavement (continues S02)
//   B 12.70-16.50 "This is a global conflict spanning every single continent on Earth."
//     — world map with illustrative spread routes.
const { PAL, rgba, mix } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeInCubic, easeOutCubic, TAU, qpoint } = require('../engine/util');
const { DetailTracker } = require('../engine/detail');
const { buildPavement } = require('../art/pavement');
const { buildWorldMap } = require('../art/maps');
const { registerFonts, drawText } = require('../engine/draw');
const { AntRig } = require('../rig/ant');
const { STRIDE } = require('../rig/ant');

const W = 1920, H = 1080;

function drawTinyWorkerGlyph(ctx, x, y, ang, s, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round';
  // gaster, mesosoma, head
  ctx.beginPath(); ctx.ellipse(-11, 0, 9, 5.6, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-1, 0.5, 6, 4.2, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(8, 0, 4.6, 3.8, 0, 0, TAU); ctx.fill();
  // six legs
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    const bx = [-5, 0, 5][i];
    ctx.beginPath(); ctx.moveTo(bx, 2); ctx.lineTo(bx + [-6, 2, 8][i], 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, 2); ctx.lineTo(bx + [-10, -2, 5][i], 7); ctx.stroke();
  }
  // antennae + mandibles
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(11, -2); ctx.quadraticCurveTo(17, -8, 21, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.quadraticCurveTo(17, 5, 20, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12.5, 1); ctx.lineTo(15.5, 2.2); ctx.stroke();
  ctx.restore();
}

function build(env) {
  registerFonts();
  const tStart = 11.25, tCut = 12.70, tEnd = 16.5;
  // ---------- sub A: clash ----------
  const trackerA = new DetailTracker('S03a-clash');
  const pav = buildPavement(Object.assign({}, env, { tracker: trackerA }), {
    seed: 'm01-s02-pavement-wet', wet: true, horizonY: 420, sunX: 430,
    crack: [[-40, 880], [260, 846], [540, 816], [820, 800], [1100, 792], [1380, 772], [1660, 742], [1960, 716]],
  });
  // ---------- sub B: world map ----------
  const trackerB = new DetailTracker('S03b-worldmap');
  const world = buildWorldMap(Object.assign({}, env, { tracker: trackerB }));

  const rigs = {
    c1: new AntRig(201), c2: new AntRig(202), c3: new AntRig(203), c4: new AntRig(204),
    s1: new AntRig(211), s2: new AntRig(212), s3: new AntRig(213), s4: new AntRig(214),
    l1: new AntRig(131), l2: new AntRig(132),
    f1: new AntRig(221), f2: new AntRig(222), f3: new AntRig(223), f4: new AntRig(224),
  };

  function drawFightPair(ctx, t, rigA, rigB, cx, y, s, phaseOff = 0, intensity = 1) {
    const push = Math.sin(TAU * 2.6 * t + phaseOff) * 5 * intensity;
    const jitter = Math.sin(TAU * 7.3 * t + phaseOff * 2) * 1.6 * intensity;
    const xA = cx - 44 + push + jitter, xB = cx + 44 + push - jitter;
    const dA = 100 + t * 30, dB = 120 + t * 30;
    const fightPose = (tilt) => ({
      crouch: 5, lean: 0.4, brace: 1, mandible: 0.72 + 0.22 * Math.sin(TAU * 3.1 * t + phaseOff),
      headTilt: tilt, antNear: { base: 0.62 + 0.08 * Math.sin(TAU * 4 * t + phaseOff), fun: 0.05 + 0.12 * Math.sin(TAU * 5 * t + phaseOff), curl: -0.2 },
      antFar: { base: 0.5, fun: 0.12 + 0.1 * Math.sin(TAU * 4.4 * t + phaseOff + 1), curl: -0.25 },
    });
    rigA.draw(ctx, { x: xA, groundY: y, scale: s, dir: 1, t, dist: dA, quality: s > 1.25 ? 0 : 1, bodyHeight: 33 * s, pose: fightPose(0.06), shadow: true });
    rigB.draw(ctx, { x: xB, groundY: y + 4, scale: s, dir: -1, t, dist: dB, quality: s > 1.25 ? 0 : 1, bodyHeight: 33 * s, pose: fightPose(0.06), shadow: true });
  }

  function drawClash(ctx, t) {
    ctx.save();
    // slight push-in as the clash escalates
    const z = 1 + 0.035 * easeInOut(clamp((t - tStart) / (tCut - tStart)));
    ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
    ctx.drawImage(pav.layer, 0, 0, W, H);

    // background column workers converging from both sides (never vanish: they stop at a rank)
    const colA = [
      { rig: rigs.s1, xs: 90, xe: 560, y: 742, s: 1.05, t0: 11.1, t1: 12.1 },
      { rig: rigs.s2, xs: 360, xe: 660, y: 728, s: 1.16, t0: 11.2, t1: 12.25 },
      { rig: rigs.s3, xs: 620, xe: 790, y: 736, s: 1.28, t0: 11.35, t1: 12.3 },
    ];
    const colB = [
      { rig: rigs.s4, xs: 1830, xe: 1370, y: 800, s: 1.08, t0: 11.1, t1: 12.1 },
      { rig: rigs.f1, xs: 1570, xe: 1270, y: 806, s: 1.18, t0: 11.2, t1: 12.2 },
      { rig: rigs.f2, xs: 1320, xe: 1150, y: 796, s: 1.3, t0: 11.35, t1: 12.3 },
    ];
    const drawRunner = (c, dir) => {
      const u = clamp((t - c.t0) / (c.t1 - c.t0));
      const e = easeOutCubic(u);
      const x = lerp(c.xs, c.xe, e);
      const speed = (c.xs - c.xe) * (1 - u) * 2.2; // slows to a stop naturally
      const moving = Math.abs(speed) > 4;
      const dist = Math.abs(x - c.xs) + (moving ? 12 : 0);
      c.rig.draw(ctx, { x, groundY: c.y, scale: c.s, dir, t, dist: (moving ? Math.abs(x - c.xs) : Math.abs(c.xe - c.xs) + 14) / c.s, quality: c.s > 1.2 ? 0 : 1, bodyHeight: 33 * c.s, shadow: true,
        pose: { crouch: 2 + (moving ? 0 : 3), lean: moving ? 1 : 0, mandible: moving ? 0.2 : 0.45, headTilt: 0.04 } });
    };
    for (const c of colA) drawRunner(c, 1);
    for (const c of colB) drawRunner(c, -1);

    // fighting pairs (centre + flanks)
    drawFightPair(ctx, t, rigs.c1, rigs.c2, 960, 764, 1.42, 0, 1.0);
    drawFightPair(ctx, t, rigs.c3, rigs.c4, 330, 796, 1.06, 1.4, 0.8);
    drawFightPair(ctx, t, rigs.f3, rigs.f4, 1590, 776, 1.0, 2.3, 0.8);

    // the two lead workers from S02 charge in and collide at ~12.25
    const tA = clamp((t - 11.25) / 1.0);
    const eA = easeInCubic(tA) * 0.65 + tA * 0.35;
    const xA = lerp(656, 916, eA) - 4;
    const xB = lerp(1284, 1004, eA) + 4;
    const met = t > 12.25;
    const chargeDistA = (Math.abs(xA - 656) + 20) / 1.5;
    const chargeDistB = (Math.abs(xB - 1284) + 20) / 1.5;
    const clashPose = (side) => met ? {
      crouch: 6, lean: 0.55, brace: 1, mandible: 0.85 + 0.12 * Math.sin(TAU * 3 * t), headTilt: 0.08,
      antNear: { base: 0.58, fun: -0.02 + 0.1 * Math.sin(TAU * 5 * t), curl: -0.18 },
      antFar: { base: 0.46, fun: 0.06, curl: -0.22 },
    } : { crouch: 2, lean: 1, mandible: 0.15, headTilt: -0.04, antNear: { base: 0.95, fun: 0.18, curl: -0.3 }, antFar: { base: 0.8, fun: 0.26, curl: -0.34 } };
    rigs.l1.draw(ctx, { x: xA, groundY: 740, scale: 1.5, dir: 1, t, dist: met ? chargeDistA + 20 : chargeDistA, quality: 0, bodyHeight: 33 * 1.5, pose: clashPose(1), shadow: true });
    rigs.l2.draw(ctx, { x: xB, groundY: 800, scale: 1.5, dir: -1, t, dist: met ? chargeDistB + 20 : chargeDistB, quality: 0, bodyHeight: 33 * 1.5, pose: clashPose(-1), shadow: true });

    // dust puffs at the contact point
    for (let i = 0; i < 7; i++) {
      const ph = ((t * 0.9 + i * 0.13) % 1);
      const px = 952 + Math.sin(i * 2.1) * 26 * ph, py = 790 - ph * 26 - (i % 3) * 6;
      ctx.fillStyle = `rgba(245,223,172,${0.26 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(px, py, 10 + ph * 20, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ---------- map dynamics ----------
  const routeGroupStart = [13.05, 13.55, 13.95, 14.35, 14.8, 12.85];
  function drawMap(ctx, t) {
    ctx.save();
    // zoom-out reveal
    const zt = easeInOut(clamp((t - tCut) / (15.45 - tCut)));
    const zoom = lerp(1.20, 1.0, zt);
    const cx = lerp(870, 960, zt), cy = lerp(545, 540, zt);
    ctx.translate(960, 540); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
    ctx.drawImage(world.layer, 0, 0, W, H);

    const P = world.proj;
    const origin = world.origin;
    // route arcs
    world.routes.forEach((r, idx) => {
      const gStart = routeGroupStart[r.i] + (idx % 5) * 0.07;
      const p = easeInOut(clamp((t - gStart) / 0.85));
      if (p <= 0) return;
      const [x0, y0] = origin, [x1, y1] = r.to, [vx, vy] = r.via;
      // lift the control point for a graceful arc
      const mx = (x0 + x1) / 2 + (vx - (x0 + x1) / 2) * 0.6, my = (y0 + y1) / 2 + (vy - (y0 + y1) / 2) * 0.6 - 46;
      const pts = [];
      const n = 34;
      for (let k = 0; k <= n * p; k++) pts.push(qpoint([x0, y0], [mx, my], [x1, y1], k / n));
      if (pts.length > 1) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(PAL.overlayAmber, 0.22); ctx.lineWidth = 9; ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
        ctx.strokeStyle = rgba(PAL.goldPale, 0.92); ctx.lineWidth = 3.2; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -t * 26;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
        ctx.setLineDash([]);
      }
      // port node at destination
      const np = easeOutCubic(clamp((t - gStart - 0.55) / 0.35));
      if (np > 0) {
        ctx.save(); ctx.globalAlpha *= np;
        ctx.fillStyle = PAL.overlayCyan; ctx.beginPath(); ctx.arc(x1, y1, 4.6 * np, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.75); ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(x1, y1, 8.5 * np + 2 * Math.sin(TAU * 0.8 * t + idx), 0, TAU); ctx.stroke();
        ctx.restore();
      }
      // traveling worker glyphs on a subset of arcs
      if (idx % 2 === 0) {
        for (let g = 0; g < 2; g++) {
          const gp = (t * 0.16 + idx * 0.137 + g * 0.5) % 1;
          const pt = qpoint([x0, y0], [mx, my], [x1, y1], gp);
          const pt2 = qpoint([x0, y0], [mx, my], [x1, y1], Math.min(1, gp + 0.02));
          const ang = Math.atan2(pt2[1] - pt[1], pt2[0] - pt[0]);
          if (p > gp) drawTinyWorkerGlyph(ctx, pt[0], pt[1], ang, 0.82, PAL.petrolDeep, 0.92);
        }
      }
    });
    // origin node pulse
    ctx.save();
    ctx.strokeStyle = rgba(PAL.overlayAmber, 0.9); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(origin[0], origin[1], 14 + 4 * Math.sin(TAU * 0.7 * t), 0, TAU); ctx.stroke();
    ctx.fillStyle = PAL.overlayAmber; ctx.beginPath(); ctx.arc(origin[0], origin[1], 5, 0, TAU); ctx.fill();
    // label origin
    const la = smoothstep(12.9, 13.4, t);
    drawText(ctx, 'Paraná basin · native range', origin[0] - 8, origin[1] + 34, { font: '500 24px "Inter"', fill: PAL.parchment, align: 'center', alpha: la, shadow: { color: 'rgba(7,26,31,0.9)', blur: 6, dy: 2 } });
    ctx.restore();

    // small in-scene note on the claim, honest about range limits
    const na = smoothstep(14.6, 15.3, t);
    drawText(ctx, 'Introduced range · all continents except Antarctica', 1660, 856, { font: 'italic 500 25px "EB Garamond Italic"', fill: PAL.parchment, align: 'right', alpha: na, shadow: { color: 'rgba(7,26,31,0.85)', blur: 5, dy: 2 } });
    ctx.restore();
  }

  function draw(ctx, t, frame) {
    if (t < tCut) drawClash(ctx, t);
    else drawMap(ctx, t);
  }

  return {
    id: 'S03', draw,
    summary: () => {
      const a = trackerA.summary(), b = trackerB.summary();
      return {
        scene: 'S03', subscenes: { clash: a, worldMap: b },
        foreground: { total: a.foreground.total + b.foreground.total },
        background: { total: a.background.total + b.background.total },
        pass: a.pass && b.pass,
      };
    },
  };
}

module.exports = { build, drawTinyWorkerGlyph };
