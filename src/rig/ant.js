'use strict';
// Articulated Argentine ant (Linepithema humile) worker rig.
// Local space: origin = center of mesosoma, +x = heading, +y = down.
// Ground is at y = bodyHeight. Six legs: near (N1..N3) and far (F1..F3) tripods.
// Deterministic: all motion comes from absolute time t plus per-ant seed.
const { PAL, rgba, mix } = require('../art/palette');
const { clamp, lerp, easeInOut, TAU, makeRng } = require('../engine/util');

const HIP = {
  near: [[13, 4], [1, 5], [-11, 4]],
  far: [[15, 1], [3, 2], [-9, 1]],
};
const FOOT_X = [36, 4, -34]; // neutral plant offset along heading
const FOOT_FAR_DX = 11;
const STRIDE = 32;
const STANCE = 0.62;
const FEMUR = 25;
const TIBIA = 27;

function ikUp(hx, hy, fx, fy, len1, len2) {
  let dx = fx - hx, dy = fy - hy;
  let rawD = Math.hypot(dx, dy) || 1e-4;
  const d = Math.min(Math.max(rawD, Math.abs(len1 - len2) + 1e-3), len1 + len2 - 1e-3);
  const ux = dx / rawD, uy = dy / rawD;
  const a = (len1 * len1 - len2 * len2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, len1 * len1 - a * a));
  const mx = hx + ux * a, my = hy + uy * a;
  const k1 = [mx + (-uy) * h, my + (ux) * h];
  const k2 = [mx - (-uy) * h, my - (ux) * h];
  const k = k1[1] < k2[1] ? k1 : k2;
  return { kx: k[0], ky: k[1], fx: hx + ux * d, fy: hy + uy * d };
}

// Compute per-leg state from distance travelled and gait phase offset.
function legPose(legIndex, side, dist, stride = STRIDE, lift = 8, strideScale = 1) {
  const offset = ([0.5, 0, 0.5, 0, 0.5, 0][side === 'near' ? legIndex : legIndex + 3]);
  const S = stride * strideScale;
  let ph = ((dist / S) + offset) % 1;
  if (ph < 0) ph += 1;
  let localX, liftY = 0, planted = true;
  if (ph < STANCE) {
    localX = -S * ph; // moves backwards relative to body, fixed in world
    planted = true;
  } else {
    const sw = (ph - STANCE) / (1 - STANCE);
    const e = easeInOut(sw);
    localX = lerp(-S * STANCE, 0, e);
    liftY = Math.sin(Math.PI * sw) * lift;
    planted = false;
  }
  return { localX, liftY, planted, ph };
}

class AntRig {
  constructor(seed = 1) {
    const rng = makeRng('ant-' + seed);
    this.seed = seed;
    this.size = rng.range(0.94, 1.06);
    // tiny natural wear marks so returning workers stay distinct
    this.wear = {
      scratch: rng.chance(0.75) ? { x: rng.range(-44, -24), y: rng.range(-8, 2), len: rng.range(4, 9), rot: rng.range(-0.6, 0.6) } : null,
      nick: rng.chance(0.5) ? rng.int(0, 3) : -1,
      spot: rng.chance(0.6) ? { x: rng.range(8, 20), y: rng.range(-7, -2), r: rng.range(1.2, 2.4) } : null,
    };
    this.phase = rng.range(0, TAU);
  }

  // Draw a worker.
  // o: {x, groundY, scale, dir (+1 right / -1 left), t, dist, bodyHeight, quality,
  //     pose:{bob, pitch, mandible, antNear:{base,fun,curl}, antFar:{...}, headTilt, brace, lean, crouch},
  //     carry, alpha, tint, shadow}
  draw(ctx, o) {
    const scale = (o.scale || 1) * this.size;
    const dir = o.dir === undefined ? 1 : o.dir;
    const t = o.t || 0;
    const quality = o.quality === undefined ? 0 : o.quality;
    const pose = o.pose || {};
    const dist = o.dist || 0;
    const G = o.bodyHeight || 34;
    const bob = pose.bob !== undefined ? pose.bob : Math.sin(TAU * 2 * (dist / STRIDE) + this.phase) * 1.1 * clamp((o.walk !== undefined ? o.walk : 1));
    const crouch = pose.crouch || 0;
    const bodyY = o.groundY - (G - crouch) + bob;
    const pitch = pose.pitch || 0;
    const alpha = o.alpha === undefined ? 1 : o.alpha;

    ctx.save();
    ctx.globalAlpha *= alpha;
    if (o.shadow !== false) {
      // body contact shadow on the ground
      const shX = o.x;
      ctx.save();
      ctx.translate(shX, o.groundY + 1.5 * scale);
      const sw = 52 * scale, sh = 10 * scale;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sw);
      g.addColorStop(0, 'rgba(10,14,12,0.42)');
      g.addColorStop(0.6, 'rgba(10,14,12,0.24)');
      g.addColorStop(1, 'rgba(10,14,12,0)');
      ctx.scale(1, sh / sw);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, sw, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.translate(o.x, bodyY);
    if (pitch) ctx.rotate(pitch);
    ctx.scale(dir * scale, scale);

    // Manual pose offsets (brace / lean / recoil)
    const lean = pose.lean || 0;
    const brace = pose.brace || 0;
    // ground in local rig units: G is the body height in screen px, so the local
    // distance from body to ground is G / scale.
    const groundLocal = (G - crouch - bob) / scale;

    const shadowAlpha = 0.35 * alpha;
    const drawFootShadow = (fx, fy, planted, liftY) => {
      if (!planted) return;
      ctx.save();
      ctx.translate(fx, groundLocal + 1.2);
      ctx.scale(1, 0.32);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 5.5);
      g.addColorStop(0, `rgba(8,12,10,${shadowAlpha})`);
      g.addColorStop(1, 'rgba(8,12,10,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, TAU); ctx.fill();
      ctx.restore();
    };

    const drawLeg = (idx, side) => {
      const far = side === 'far';
      const hip = (far ? HIP.far : HIP.near)[idx];
      const hx = hip[0] + lean * (idx === 0 ? 1 : idx === 2 ? -1 : 0) + (pose.shiftX || 0);
      const hy = hip[1];
      const lp = legPose(idx, side, dist, STRIDE, pose.lift || 8, o.strideScale || 1);
      let targetX = FOOT_X[idx] + (far ? FOOT_FAR_DX : 0) + lp.localX;
      let targetY = groundLocal - lp.liftY - (far ? 4 : 0);
      // brace: front legs reach forward and low
      if (idx === 0 && brace) {
        targetX += brace * (far ? 10 : 12);
        targetY = Math.min(targetY, groundLocal - (far ? 4 : 0));
      }
      if (pose.recoil && idx === 0) targetX -= pose.recoil * 6;
      const ik = ikUp(hx, hy, targetX, targetY, FAR_L(idx, far), TIB_L(idx, far));
      // tarsus: ankle to foot pad, slightly curved forward on the ground
      const ax = ik.fx, ay = ik.fy;
      const padX = ax + (lp.planted ? 4.5 : 3.0) * (idx === 0 ? 1 : idx === 2 ? -0.6 : 0.4);
      const padY = groundLocal - (far ? 4 : 0) - (lp.planted ? 0 : lp.liftY + 2.0);
      const legColor = far ? mix(PAL.antDark, PAL.petrolDeep, 0.35) : PAL.antMid;
      const legDark = far ? '#1B110D' : '#23140E';
      drawFootShadow(padX, padY, lp.planted, lp.liftY);

      // tarsus (several tiny segments)
      const segs = quality >= 2 ? 1 : 4;
      const tx0 = ax, ty0 = ay, tx1 = padX, ty1 = padY;
      ctx.lineCap = 'round';
      ctx.strokeStyle = legDark;
      ctx.lineWidth = quality >= 2 ? 2.6 : 2.0;
      ctx.beginPath();
      ctx.moveTo(tx0, ty0);
      if (segs === 1) ctx.lineTo(tx1, ty1);
      else {
        const mx = (tx0 + tx1) / 2, my = (ty0 + ty1) / 2 - 1.4;
        ctx.quadraticCurveTo(mx, my, tx1, ty1);
      }
      ctx.stroke();
      if (quality <= 1) {
        ctx.strokeStyle = rgba(PAL.antRim, far ? 0.12 : 0.28);
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.quadraticCurveTo((tx0 + tx1) / 2, (ty0 + ty1) / 2 - 1.2, tx1, ty1); ctx.stroke();
      }
      // tiny claw
      if (quality <= 1) {
        ctx.strokeStyle = legDark; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(padX, padY); ctx.lineTo(padX + 2.0, padY + 0.7); ctx.stroke();
      }

      // tibia: knee to ankle
      ctx.strokeStyle = legColor; ctx.lineWidth = quality >= 2 ? 3.2 : 3.3;
      ctx.beginPath(); ctx.moveTo(ik.kx, ik.ky); ctx.lineTo(ax, ay); ctx.stroke();
      // femur: hip to knee (thicker near hip)
      const mx = (hx + ik.kx) / 2, my = (hy + ik.ky) / 2;
      const fgrad = ctx.createLinearGradient(hx, hy, ik.kx, ik.ky);
      fgrad.addColorStop(0, far ? '#2A1711' : PAL.antMid);
      fgrad.addColorStop(0.55, far ? '#382015' : PAL.antLight);
      fgrad.addColorStop(1, legColor);
      ctx.strokeStyle = fgrad; ctx.lineWidth = quality >= 2 ? 4.4 : 5.0;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ik.kx, ik.ky); ctx.stroke();
      // coxa
      ctx.strokeStyle = legDark; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(hx - 2.2, hy - 0.5); ctx.lineTo(hx + 2.6, hy + 1.0); ctx.stroke();

      if (quality <= 1) {
        // engraved highlight along femur and tibia
        ctx.strokeStyle = rgba(PAL.antRim, far ? 0.14 : 0.42);
        ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lerp(hx, ik.kx, 0.15), lerp(hy, ik.ky, 0.15) - 1.2);
        ctx.lineTo(lerp(hx, ik.kx, 0.85), lerp(hy, ik.ky, 0.85) - 1.0); ctx.stroke();
        // knee joint
        ctx.fillStyle = far ? '#1D120D' : '#3B2418';
        ctx.beginPath(); ctx.arc(ik.kx, ik.ky, 2.6, 0, TAU); ctx.fill();
        ctx.fillStyle = rgba(PAL.antRim, far ? 0.16 : 0.45);
        ctx.beginPath(); ctx.arc(ik.kx - 0.6, ik.ky - 0.7, 1.1, 0, TAU); ctx.fill();
        // tibial spines (tiny)
        if (idx === 2 && quality === 0) {
          ctx.strokeStyle = rgba(PAL.antDark, 0.7); ctx.lineWidth = 0.8;
          for (let s = 0.3; s < 0.9; s += 0.28) {
            const sx = lerp(ik.kx, ax, s), sy = lerp(ik.ky, ay, s);
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 2.2, sy - 1.6); ctx.stroke();
          }
        }
      }
    };

    const FAR_L = (idx, far) => femLen(idx) * (far ? 0.96 : 1);
    const TIB_L = (idx, far) => tibLen(idx) * (far ? 0.96 : 1);

    // 1. far legs
    for (let i = 0; i < 3; i++) drawLeg(i, 'far');
    // 2. far antenna
    this.drawAntenna(ctx, o, pose, t, true, quality, alpha);
    // 3. gaster
    this.drawGaster(ctx, quality, alpha);
    // 4. petiole
    this.drawPetiole(ctx, quality);
    // 5. mesosoma
    this.drawMesosoma(ctx, quality, pose, brace);
    // 6. head + mandibles
    this.drawHead(ctx, quality, pose, t);
    // 7. near legs
    for (let i = 0; i < 3; i++) drawLeg(i, 'near');
    // 8. near antenna (in front of head)
    this.drawAntenna(ctx, o, pose, t, false, quality, alpha);
    // 9. carried item
    if (o.carry) this.drawCarry(ctx, o.carry, quality);
    ctx.restore();
  }

  drawGaster(ctx, q, alpha) {
    // Teardrop gaster: rear tip at x=-55, front joins petiole near x=-14
    const grad = ctx.createLinearGradient(0, -18, 0, 16);
    grad.addColorStop(0, PAL.antLight);
    grad.addColorStop(0.32, PAL.antMid);
    grad.addColorStop(0.75, '#4A2718');
    grad.addColorStop(1, PAL.antDark);
    ctx.beginPath();
    ctx.moveTo(-13, -7);
    ctx.bezierCurveTo(-19, -16, -40, -17.5, -50, -7);
    ctx.bezierCurveTo(-56, -1, -54, 10, -43, 13);
    ctx.bezierCurveTo(-31, 15.5, -18, 11, -13, 4);
    ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    if (q <= 1) {
      // cuticle plate bands (tergites)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-13, -7); ctx.bezierCurveTo(-19, -16, -40, -17.5, -50, -7);
      ctx.bezierCurveTo(-56, -1, -54, 10, -43, 13); ctx.bezierCurveTo(-31, 15.5, -18, 11, -13, 4); ctx.closePath();
      ctx.clip();
      for (let i = 0; i < 4; i++) {
        const bx = -22 - i * 7.5;
        ctx.strokeStyle = rgba('#1E100A', 0.55); ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(bx, -18); ctx.quadraticCurveTo(bx - 4, -2, bx + 2, 15); ctx.stroke();
        ctx.strokeStyle = rgba(PAL.antRim, 0.26); ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(bx + 1.6, -18); ctx.quadraticCurveTo(bx - 2.4, -2, bx + 3.6, 15); ctx.stroke();
      }
      // engraved shading lines on lower flank
      for (let i = 0; i < 7; i++) {
        const y0 = 2 + i * 1.7;
        ctx.strokeStyle = rgba('#160C08', 0.32); ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-44 + i * 2.2, y0 + 4); ctx.quadraticCurveTo(-32, y0 + 6.5, -18, y0 + 1.5); ctx.stroke();
      }
      ctx.restore();
      // rim light along the top of the gaster
      ctx.strokeStyle = rgba(PAL.antRim, 0.62); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-22, -13.2); ctx.bezierCurveTo(-31, -16.5, -42, -15.6, -49, -8.4); ctx.stroke();
      // matte specular sliver
      ctx.fillStyle = rgba(PAL.goldPale, 0.16);
      ctx.beginPath(); ctx.ellipse(-35, -11, 9, 3.4, -0.22, 0, TAU); ctx.fill();
      // setae along underside and rear
      ctx.strokeStyle = rgba('#1A0E09', 0.72); ctx.lineWidth = 0.8;
      for (let i = 0; i < 13; i++) {
        const a = -0.9 + i * 0.2;
        const px = -36 + Math.cos(a) * 19, py = 2 + Math.sin(a) * 12;
        if (py < 2) continue;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 2.2, py + 3.0 + (i % 3)); ctx.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const px = -50 + i * 1.2, py = -4 + i * 2.4;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 3.2, py + 1.3); ctx.stroke();
      }
      // wear marks
      if (this.wear.scratch) {
        const s = this.wear.scratch;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        ctx.strokeStyle = rgba(PAL.parchment, 0.42); ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(-s.len / 2, 0); ctx.quadraticCurveTo(0, -1.6, s.len / 2, 0.3); ctx.stroke();
        ctx.restore();
      }
      if (this.wear.spot) {
        ctx.fillStyle = rgba(PAL.parchmentDim, 0.28);
        ctx.beginPath(); ctx.arc(this.wear.spot.x, this.wear.spot.y, this.wear.spot.r, 0, TAU); ctx.fill();
      }
    }
    // outline
    ctx.strokeStyle = 'rgba(18,9,6,0.82)'; ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-13, -7); ctx.bezierCurveTo(-19, -16, -40, -17.5, -50, -7);
    ctx.bezierCurveTo(-56, -1, -54, 10, -43, 13); ctx.bezierCurveTo(-31, 15.5, -18, 11, -13, 4);
    ctx.stroke();
  }

  drawPetiole(ctx, q) {
    // upright scale-like petiole node (single node, Linepithema humile)
    ctx.beginPath();
    ctx.moveTo(-17, 3); ctx.quadraticCurveTo(-18, -8, -14.5, -10.5);
    ctx.quadraticCurveTo(-11, -8, -10.5, 2); ctx.closePath();
    const g = ctx.createLinearGradient(-17, -10, -11, 3);
    g.addColorStop(0, PAL.antMid); g.addColorStop(1, PAL.antDark);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(18,9,6,0.8)'; ctx.lineWidth = 1.0; ctx.stroke();
    if (q <= 1) {
      ctx.strokeStyle = rgba(PAL.antRim, 0.4); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-15.6, -7.5); ctx.quadraticCurveTo(-15.2, -4, -14.8, -1); ctx.stroke();
    }
  }

  drawMesosoma(ctx, q, pose, brace) {
    const grad = ctx.createLinearGradient(0, -14, 0, 12);
    grad.addColorStop(0, '#B4663D');
    grad.addColorStop(0.3, PAL.antLight);
    grad.addColorStop(0.68, PAL.antMid);
    grad.addColorStop(1, '#3D2015');
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.bezierCurveTo(-13, -6, -7, -9, 1, -9.5);
    ctx.bezierCurveTo(6, -13.5, 15, -12.5, 19, -6);
    ctx.bezierCurveTo(22, -2, 21, 3, 18, 6);
    ctx.bezierCurveTo(12, 10, 2, 10.5, -5, 8);
    ctx.bezierCurveTo(-9, 7, -12, 5, -12, 2);
    ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    if (q <= 1) {
      ctx.save(); ctx.clip();
      // pronotum / mesonotum sutures
      ctx.strokeStyle = rgba('#1D0E08', 0.55); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(9, -13); ctx.quadraticCurveTo(8, -3, 11, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1, -10); ctx.quadraticCurveTo(0, -1, 2, 8); ctx.stroke();
      ctx.strokeStyle = rgba(PAL.antRim, 0.35); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(10.2, -12); ctx.quadraticCurveTo(9.2, -3, 12.2, 7); ctx.stroke();
      // engraved hatching under flank
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = rgba('#150B07', 0.3); ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-6 + i * 4, 5); ctx.quadraticCurveTo(-3 + i * 4, 7.5, 1 + i * 4, 7.8); ctx.stroke();
      }
      ctx.restore();
      // top rim light
      ctx.strokeStyle = rgba(PAL.antRim, 0.7); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-6, -6.6); ctx.bezierCurveTo(2, -8.6, 6, -11.6, 13, -10.6); ctx.stroke();
      // setae on dorsal crest
      ctx.strokeStyle = rgba('#1A0E09', 0.7); ctx.lineWidth = 0.8;
      for (let i = 0; i < 7; i++) {
        const px = -6 + i * 3.4, py = -8.2 - Math.sin(i / 6 * Math.PI) * 3.2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 1.2, py - 3.2); ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(18,9,6,0.85)'; ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-12, 2); ctx.bezierCurveTo(-13, -6, -7, -9, 1, -9.5);
    ctx.bezierCurveTo(6, -13.5, 15, -12.5, 19, -6); ctx.bezierCurveTo(22, -2, 21, 3, 18, 6);
    ctx.bezierCurveTo(12, 10, 2, 10.5, -5, 8); ctx.bezierCurveTo(-9, 7, -12, 5, -12, 2);
    ctx.stroke();
  }

  drawHead(ctx, q, pose, t) {
    const tilt = pose.headTilt || 0;
    const open = clamp(pose.mandible || 0);
    ctx.save();
    ctx.translate(19, -3);
    ctx.rotate(tilt);
    ctx.translate(-19, 3);
    // far mandible
    this.drawMandible(ctx, 1, open, true);
    // head capsule
    const grad = ctx.createLinearGradient(0, -17, 0, 8);
    grad.addColorStop(0, '#B96B41');
    grad.addColorStop(0.35, PAL.antLight);
    grad.addColorStop(0.72, PAL.antMid);
    grad.addColorStop(1, '#3B1E14');
    ctx.beginPath();
    ctx.moveTo(20, -8);
    ctx.bezierCurveTo(26, -16, 36, -15.5, 42, -8.5);
    ctx.bezierCurveTo(45, -4.5, 44, 3, 39, 6.5);
    ctx.bezierCurveTo(33, 10, 23, 8.5, 19, 3);
    ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    if (q <= 1) {
      ctx.save(); ctx.clip();
      // clypeus and frontal ridges
      ctx.strokeStyle = rgba('#1C0D08', 0.55); ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(35, -4); ctx.quadraticCurveTo(39, -1, 41, 1.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(33, -11); ctx.quadraticCurveTo(36, -6, 36, -1); ctx.stroke();
      // engraved hatch on cheek
      for (let i = 0; i < 5; i++) {
        ctx.strokeStyle = rgba('#150B07', 0.28); ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(23 + i * 2.4, 4.6); ctx.quadraticCurveTo(27 + i * 2.4, 6, 31 + i * 2.4, 5.4); ctx.stroke();
      }
      ctx.restore();
      // rim light on vertex
      ctx.strokeStyle = rgba(PAL.antRim, 0.72); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(24, -11.6); ctx.bezierCurveTo(29, -14.6, 35, -14.2, 39.5, -10.4); ctx.stroke();
      // setae on head
      ctx.strokeStyle = rgba('#1A0E09', 0.65); ctx.lineWidth = 0.8;
      for (let i = 0; i < 5; i++) {
        const px = 26 + i * 3.0, py = -12.8 - Math.sin((i + 0.5) / 5 * Math.PI) * 1.4;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 0.8, py - 2.8); ctx.stroke();
      }
      // compound eye
      const ex = 31.5, ey = -3.2;
      ctx.fillStyle = '#160D0A';
      ctx.beginPath(); ctx.ellipse(ex, ey, 4.1, 3.0, -0.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(PAL.parchment, 0.36); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(ex, ey, 4.1, 3.0, -0.3, 0, Math.PI * 1.2); ctx.stroke();
      ctx.fillStyle = rgba(PAL.goldPale, 0.7);
      ctx.beginPath(); ctx.arc(ex - 1.2, ey - 1.1, 0.9, 0, TAU); ctx.fill();
      // tiny facet dots
      ctx.fillStyle = rgba(PAL.parchmentDim, 0.25);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.arc(ex - 1.6 + (i % 3) * 1.5, ey - 0.4 + Math.floor(i / 3) * 1.4, 0.45, 0, TAU); ctx.fill();
      }
    } else {
      // simplified eye for crowd LOD
      ctx.fillStyle = '#160D0A';
      ctx.beginPath(); ctx.ellipse(31.5, -3.2, 4.0, 2.9, -0.3, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(18,9,6,0.85)'; ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(20, -8); ctx.bezierCurveTo(26, -16, 36, -15.5, 42, -8.5);
    ctx.bezierCurveTo(45, -4.5, 44, 3, 39, 6.5); ctx.bezierCurveTo(33, 10, 23, 8.5, 19, 3);
    ctx.stroke();
    // near mandible
    this.drawMandible(ctx, 0, open, false);
    ctx.restore();
  }

  drawMandible(ctx, idx, open, far) {
    // base near front lower head; two curved blades open sideways (shown vertically in 3/4 view)
    ctx.save();
    ctx.translate(40.5, 2.2);
    const ang = (far ? -1 : 1) * open * 0.62 + (far ? -0.12 : 0.06);
    ctx.rotate(ang);
    const grad = ctx.createLinearGradient(0, 0, 13, 2);
    grad.addColorStop(0, far ? '#3B2015' : '#5A3020');
    grad.addColorStop(0.65, far ? '#2A170F' : '#33190F');
    grad.addColorStop(1, '#120B08');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-1.5, -3.2);
    ctx.quadraticCurveTo(7, -4.6, 13.5, 1.2);
    ctx.quadraticCurveTo(8, 1.4, 3.5, 3.2);
    ctx.quadraticCurveTo(0.5, 3.8, -1.5, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(14,7,5,0.9)'; ctx.lineWidth = 1.0; ctx.stroke();
    // inner serration edge hint
    ctx.strokeStyle = rgba(PAL.antRim, far ? 0.2 : 0.4); ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(1, -2.2); ctx.quadraticCurveTo(7.5, -3.2, 12, 0.6); ctx.stroke();
    // dark tip
    ctx.fillStyle = '#0F0907';
    ctx.beginPath(); ctx.arc(13, 1.1, 1.4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  drawAntenna(ctx, o, pose, t, far, q, alpha) {
    const p = far ? (pose.antFar || {}) : (pose.antNear || {});
    const autoSweep = p.base === undefined;
    const ph = this.phase + (far ? 1.7 : 0);
    const baseAng = p.base !== undefined ? p.base : 1.12 + 0.2 * Math.sin(TAU * 0.55 * t + ph);
    const funAng = p.fun !== undefined ? p.fun : 0.08 + 0.28 * Math.sin(TAU * 0.72 * t + ph + 0.9);
    const curl = p.curl !== undefined ? p.curl : -0.45 + 0.22 * Math.sin(TAU * 0.9 * t + ph + 1.9);
    // base at head front-top
    const bx = 34.5, by = -11.2 - (far ? 1.6 : 0);
    const scapeLen = 17.5;
    // slight vertical offset for far antenna
    const ex = bx + Math.cos(baseAng) * scapeLen;
    const ey = by - Math.sin(baseAng) * scapeLen;
    const funLen = 25;
    const color = far ? '#2A1710' : PAL.antMid;
    const dark = far ? '#1A0F0A' : '#21120C';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // scape
    const sg = ctx.createLinearGradient(bx, by, ex, ey);
    sg.addColorStop(0, color); sg.addColorStop(1, far ? '#331C13' : PAL.antLight);
    ctx.strokeStyle = sg; ctx.lineWidth = q >= 2 ? 3.0 : 3.2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    if (q <= 1) {
      ctx.strokeStyle = rgba(PAL.antRim, far ? 0.16 : 0.45); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(bx + 1, by - 1); ctx.lineTo(ex - 1, ey - 1); ctx.stroke();
    }
    // funiculus in 5 segments, bending by curl
    const nSeg = q >= 2 ? 2 : 5;
    let px = ex, py = ey;
    let a = funAng;
    const segLen = funLen / nSeg;
    const pts = [[px, py]];
    for (let i = 0; i < nSeg; i++) {
      a += curl / nSeg;
      px += Math.cos(a) * segLen;
      py -= Math.sin(a) * segLen;
      pts.push([px, py]);
    }
    ctx.strokeStyle = color; ctx.lineWidth = q >= 2 ? 2.2 : 2.0;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    if (q <= 1) {
      // elbow joint + segment joints + slightly clubbed tip
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(ex, ey, 2.6, 0, TAU); ctx.fill();
      for (let i = 1; i < pts.length; i++) {
        ctx.fillStyle = rgba(PAL.antRim, far ? 0.2 : 0.5);
        ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], i === pts.length - 1 ? 1.9 : 1.2, 0, TAU); ctx.fill();
      }
      // fine setae on funiculus
      ctx.strokeStyle = rgba('#1A0E09', 0.55); ctx.lineWidth = 0.6;
      for (let i = 0; i < pts.length - 1; i++) {
        const midX = (pts[i][0] + pts[i + 1][0]) / 2, midY = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.beginPath(); ctx.moveTo(midX, midY); ctx.lineTo(midX + 1.4, midY - 2.2); ctx.stroke();
      }
    }
    // wear nick on near antenna elbow (distinct returning worker)
    if (!far && this.wear.nick === 0 && q === 0) {
      ctx.fillStyle = rgba(PAL.goldPale, 0.5);
      ctx.beginPath(); ctx.arc(ex - 1, ey + 0.6, 1.0, 0, TAU); ctx.fill();
    }
  }

  drawCarry(ctx, carry, q) {
    ctx.save();
    ctx.translate(50, 3);
    if (carry.type === 'husk') {
      // tiny seed husk held in mandibles
      ctx.rotate(-0.25);
      const g = ctx.createLinearGradient(0, -8, 6, 8);
      g.addColorStop(0, PAL.goldPale); g.addColorStop(0.55, PAL.gold); g.addColorStop(1, PAL.clay);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(5, 0, 9, 5.2, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(PAL.ink, 0.7); ctx.lineWidth = 1.0; ctx.stroke();
      ctx.strokeStyle = rgba(PAL.ink, 0.35); ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(0, -1.4); ctx.quadraticCurveTo(5, -2.4, 10, -0.4); ctx.stroke();
    } else if (carry.type === 'egg') {
      const g = ctx.createLinearGradient(0, -5, 0, 5);
      g.addColorStop(0, PAL.parchment); g.addColorStop(1, PAL.parchmentShade);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(4, 0, 6.5, 4.2, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(PAL.inkSoft, 0.6); ctx.lineWidth = 0.8; ctx.stroke();
    } else if (carry.type === 'leafbit') {
      ctx.rotate(-0.5);
      ctx.fillStyle = PAL.leaf;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -7, 13, -2); ctx.quadraticCurveTo(7, 4, 0, 0); ctx.fill();
      ctx.strokeStyle = rgba(PAL.leafDeep, 0.8); ctx.lineWidth = 0.8; ctx.stroke();
    } else if (carry.type === 'sugar') {
      ctx.fillStyle = rgba(PAL.goldPale, 0.9);
      ctx.beginPath();
      ctx.moveTo(0, -3); ctx.lineTo(4, -4.5); ctx.lineTo(8, -2); ctx.lineTo(7, 3.2); ctx.lineTo(2, 4); ctx.closePath();
      ctx.fill(); ctx.strokeStyle = rgba(PAL.inkSoft, 0.5); ctx.lineWidth = 0.7; ctx.stroke();
    } else if (carry.type === 'worker') {
      // fallen nestmate carried above the head, mandibles gripping the waist
      ctx.translate(12, -12);
      drawFallenWorkerSmall(ctx, carry, q);
    }
    ctx.restore();
  }
}

function femLen(idx) { return idx === 2 ? FEMUR + 1.5 : idx === 0 ? FEMUR - 0.5 : FEMUR; }
function tibLen(idx) { return idx === 2 ? TIBIA + 2.5 : idx === 0 ? TIBIA - 1.5 : TIBIA; }

// Small curled dead worker drawn horizontally for carrying / ground piles.
function drawFallenWorkerSmall(ctx, opt = {}, q = 1) {
  const m = opt.marks || 0;
  ctx.save();
  ctx.rotate(opt.rot !== undefined ? opt.rot : 0.08);
  // legs curled upward
  ctx.strokeStyle = '#24140E'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = -12 + (i % 3) * 10 + Math.floor(i / 3) * 3, by = 2 - Math.floor(i / 3) * 5;
    ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 2, by - 9 - (i % 2) * 2, bx - 2 + (i % 2) * 6, by - 12 - (i % 2) * 1.5);
    ctx.stroke();
  }
  // gaster
  const g = ctx.createLinearGradient(0, -8, 0, 8);
  g.addColorStop(0, PAL.antMid); g.addColorStop(1, PAL.antDark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(-13, 0, 13, 7.5, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(16,8,5,0.85)'; ctx.lineWidth = 1.1; ctx.stroke();
  // mesosoma
  ctx.fillStyle = PAL.antMid;
  ctx.beginPath(); ctx.ellipse(2, 0, 7.5, 5.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
  // head
  ctx.beginPath(); ctx.ellipse(13, 1, 6.2, 5, 0, 0, TAU); ctx.fill(); ctx.stroke();
  // antennae curled
  ctx.strokeStyle = '#2A1710'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(17, -2); ctx.quadraticCurveTo(23, -7, 27, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(17, 1); ctx.quadraticCurveTo(22, 6, 26, 3); ctx.stroke();
  if (m) {
    ctx.fillStyle = rgba(PAL.parchmentDim, 0.55);
    for (let i = 0; i < m; i++) { ctx.beginPath(); ctx.arc(-10 + i * 5, -2 + (i % 2) * 3, 1.0, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

module.exports = { AntRig, drawFallenWorkerSmall, STRIDE, STANCE, ikUp };
