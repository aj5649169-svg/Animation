'use strict';
// Final articulated ant rig. Clear silhouette at phone width and crisp detail in close-up.
// Local units: body centre at (0,0), facing +x, ground at y = G. Six legs use tripod gait
// with planted stance feet, raised swing arcs, antennae with follow-through, and rim light.
const { C, rgba, linear, roundRect } = require('./theme');
const { TAU, clamp, lerp, easeInOutCubic, easeOutCubic, makeRng } = require('./motion');

const G = 35;
const FEMUR = 27;
const TIBIA = 29;
const TARSUS = 7;
const STRIDE = 34;
const STANCE = 0.62;

const SPECIES = {
  argentine: { light: '#D28C5B', mid: '#A05A35', dark: '#5E301C', deep: '#2B160D', rim: '#FFD9A8', outline: '#1D0D07' },
  native: { light: '#8C6648', mid: '#5E3F2A', dark: '#332116', deep: '#1B100B', rim: '#F3D5A4', outline: '#120B07' },
  harvester: { light: '#B8744A', mid: '#7A4329', dark: '#432417', deep: '#24120B', rim: '#FFD2A0', outline: '#170C07' },
  queen: { light: '#C37B4D', mid: '#8B4A2D', dark: '#4A2618', deep: '#24120B', rim: '#FFE1B8', outline: '#1A0D08' },
  male: { light: '#B37350', mid: '#784633', dark: '#3F231A', deep: '#1D100C', rim: '#F5D9B8', outline: '#160C09' },
};

const HIP = {
  near: [[13, 6], [2, 7], [-9, 6]],
  far: [[15, 2], [4, 3], [-8, 2]],
};
const FOOT_X = [35, 4, -34];

function ik2(hx, hy, fx, fy, l1, l2) {
  let dx = fx - hx, dy = fy - hy;
  const raw = Math.hypot(dx, dy) || 1e-5;
  const maxD = l1 + l2 - 0.4;
  const minD = Math.abs(l1 - l2) + 0.4;
  const d = clamp(raw, minD, maxD);
  const ux = dx / raw, uy = dy / raw;
  const fxx = hx + ux * d, fyy = hy + uy * d;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = hx + ux * a, my = hy + uy * a;
  const k1 = [mx - uy * h, my + ux * h];
  const k2 = [mx + uy * h, my - ux * h];
  const k = k1[1] < k2[1] ? k1 : k2; // knee bends upward (smaller y)
  return { kx: k[0], ky: k[1], fx: fxx, fy: fyy };
}

function legGait(index, side, dist, stride, lift, disabled) {
  const offsNear = [0.5, 0, 0.5];
  const offsFar = [0, 0.5, 0];
  const off = (side === 'near' ? offsNear : offsFar)[index] + (disabled ? 0.37 : 0);
  const S = stride;
  let ph = (dist / S + off) % 1; if (ph < 0) ph += 1;
  if (ph < STANCE) {
    const x = lerp(S * 0.5, -S * 0.5, ph / STANCE);
    return { x, lift: 0, planted: true, ph, swing: 0 };
  }
  const sw = (ph - STANCE) / (1 - STANCE);
  const e = easeInOutCubic(sw);
  const x = lerp(-S * 0.5, S * 0.5, e);
  const l = Math.sin(Math.PI * sw) * lift;
  return { x, lift: l, planted: false, ph, swing: sw };
}

class FinalAnt {
  constructor(opts = {}) {
    this.seed = opts.seed !== undefined ? opts.seed : 1;
    const rng = makeRng('final-ant-' + this.seed);
    this.jitter = rng.range(0.93, 1.07);
    this.phase = rng.range(0, TAU);
    this.wear = { nick: rng.chance(0.5) ? rng.int(0, 2) : -1, spot: rng.chance(0.5) ? rng.range(-40, -22) : null };
    this.species = opts.variant || opts.species || 'argentine';
    this.caste = opts.caste || (this.species === 'queen' ? 'queen' : 'worker');
    if (this.species === 'queen') this.caste = 'queen';
    if (this.species === 'male') this.caste = 'male';
  }

  draw(ctx, o) {
    const speciesKey = o.species || this.species || 'argentine';
    const pal = SPECIES[speciesKey] || SPECIES.argentine;
    const caste = o.caste || this.caste || 'worker';
    const scale = (o.scale || 1) * this.jitter;
    const dir = o.dir === undefined ? 1 : o.dir;
    const t = o.t || 0;
    const dist = o.dist || 0;
    const pose = o.pose || {};
    const alpha = o.alpha === undefined ? 1 : o.alpha;
    const walking = o.walking === undefined ? 1 : o.walking;
    const stride = (o.stride || STRIDE) * (caste === 'queen' ? 0.86 : 1);
    const crouch = pose.crouch || 0;
    const bob = pose.bob !== undefined ? pose.bob : -Math.abs(Math.sin(TAU * (dist / stride))) * 1.4 * walking;
    const bodyH = pose.bodyHeight || (caste === 'queen' ? G * 1.12 : caste === 'male' ? G * 0.96 : G);
    const gy = G - crouch - bob;
    const pitch = pose.pitch || 0;

    ctx.save();
    ctx.globalAlpha *= alpha;

    // soft contact shadow (always in world space so it stays on the ground during rear-up)
    if (o.shadow !== false) {
      const sw = (caste === 'queen' ? 78 : 66) * scale;
      const sh = 12 * scale;
      ctx.save();
      ctx.translate(o.x, o.groundY + 2 * scale);
      ctx.scale(1, sh / sw);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sw);
      g.addColorStop(0, 'rgba(6,14,12,0.46)');
      g.addColorStop(0.55, 'rgba(6,14,12,0.22)');
      g.addColorStop(1, 'rgba(6,14,12,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, sw, 0, TAU); ctx.fill();
      ctx.restore();
    }

    ctx.translate(o.x, o.groundY - bodyH * scale + bob);
    if (pitch) ctx.rotate(pitch * dir);
    const rear = pose.rear || 0;
    ctx.scale(dir * scale, scale);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    const lean = pose.lean || 0;
    const brace = pose.brace || 0;
    const fight = pose.fight || 0;
    const deadLegs = o.missingLegs || pose.missingLegs || [];
    const isMissing = (i, side) => deadLegs.includes(`${side}${i}`) || deadLegs.includes(i);

    // rear-up rotates front of body up around the mid legs
    if (rear) {
      ctx.translate(-2, 0);
      ctx.rotate(-rear * 0.26);
      ctx.translate(2, 0);
    }

    const drawOneLeg = (i, side) => {
      const far = side === 'far';
      if (isMissing(i, side)) {
        // stump at hip
        const hip = (far ? HIP.far : HIP.near)[i];
        ctx.strokeStyle = far ? pal.deep : pal.dark; ctx.lineWidth = 5.2;
        ctx.beginPath(); ctx.moveTo(hip[0] + lean * 0.5, hip[1]); ctx.lineTo(hip[0] + (i === 0 ? 4 : i === 2 ? -4 : 0), hip[1] + 5); ctx.stroke();
        return;
      }
      const hip = (far ? HIP.far : HIP.near)[i];
      const hx = hip[0] + lean * (i === 0 ? 1.5 : i === 2 ? -1.2 : 0.2);
      const hy = hip[1];
      const gait = legGait(i, side, dist * (o.gaitScale || 1), stride, pose.lift === undefined ? 13 : pose.lift, far);
      let tx = FOOT_X[i] + (far ? 9 : 0) + gait.x + (pose.footShift || 0);
      let ty = gy - gait.lift - (far ? 3 : 0);
      if (i === 0 && rear > 0) {
        // front legs lift and reach forward when rearing
        tx += 16 * rear; ty -= 16 * rear + (pose.frontCurl || 0) * 8;
      } else if (i === 0 && brace > 0) {
        tx += 13 * brace; ty = gy - (far ? 3 : 0) - Math.min(4, brace * 3);
      }
      if (i === 2 && brace > 0) { tx -= 8 * brace; ty = gy - (far ? 3 : 0); }
      const l1 = i === 0 ? FEMUR + 1.5 : i === 2 ? FEMUR + 2.5 : FEMUR;
      const l2 = i === 0 ? TIBIA + 1 : i === 2 ? TIBIA + 2 : TIBIA;
      const ik = ik2(hx, hy, tx, ty, l1, l2);
      const footX = ik.fx, footY = ik.fy;
      // tarsus curls onto the ground plane
      const padX = footX + (gait.planted ? 5.5 : 3.8) * (i === 0 ? 1 : i === 2 ? -0.7 : 0.5);
      const padY = footY + (gait.planted ? 0 : -0.5);

      if (gait.planted && o.footShadow !== false) {
        ctx.save(); ctx.globalAlpha *= far ? 0.2 : 0.3;
        ctx.fillStyle = '#07100D';
        ctx.beginPath(); ctx.ellipse(padX + 2, gy + 1.5, 6.4, 2.1, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
      const legColor = far ? pal.dark : pal.mid;
      const legDark = far ? pal.deep : pal.dark;
      // tarsus (slender, 3 joint feel)
      ctx.strokeStyle = legDark; ctx.lineWidth = far ? 2.2 : 2.6;
      ctx.beginPath(); ctx.moveTo(footX, footY);
      ctx.quadraticCurveTo((footX + padX) / 2 + 1.2, (footY + padY) / 2 - (gait.planted ? 0.8 : 1.8), padX, padY);
      ctx.stroke();
      // tiny claws
      ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(padX, padY); ctx.lineTo(padX + 3.2, padY - 1.2); ctx.moveTo(padX, padY); ctx.lineTo(padX + 2.6, padY + 1.6); ctx.stroke();
      // tibia
      ctx.strokeStyle = legColor; ctx.lineWidth = far ? 4.6 : 5.4;
      ctx.beginPath(); ctx.moveTo(ik.kx, ik.ky); ctx.lineTo(footX, footY); ctx.stroke();
      // knee highlight
      if (!far) { ctx.strokeStyle = rgba(pal.rim, 0.25); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(lerp(ik.kx, footX, 0.15), lerp(ik.ky, footY, 0.15) - 1.2); ctx.lineTo(lerp(ik.kx, footX, 0.8), lerp(ik.ky, footY, 0.8) - 1.2); ctx.stroke(); }
      // femur, thicker at hip
      const fg = ctx.createLinearGradient(hx, hy, ik.kx, ik.ky);
      fg.addColorStop(0, far ? pal.deep : pal.dark); fg.addColorStop(0.5, legColor); fg.addColorStop(1, far ? pal.dark : pal.light);
      ctx.strokeStyle = fg; ctx.lineWidth = far ? 6.0 : 7.2;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ik.kx, ik.ky); ctx.stroke();
      // coxa joint
      ctx.fillStyle = legDark; ctx.beginPath(); ctx.arc(hx, hy, far ? 3.2 : 3.8, 0, TAU); ctx.fill();
      // knee joint
      ctx.fillStyle = far ? pal.deep : pal.dark; ctx.beginPath(); ctx.arc(ik.kx, ik.ky, far ? 2.7 : 3.2, 0, TAU); ctx.fill();
      if (!far) { ctx.fillStyle = rgba(pal.rim, 0.55); ctx.beginPath(); ctx.arc(ik.kx - 0.8, ik.ky - 0.9, 1.15, 0, TAU); ctx.fill(); }
      // femur edge highlight
      if (!far) { ctx.strokeStyle = rgba(pal.rim, 0.32); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(lerp(hx, ik.kx, 0.12), lerp(hy, ik.ky, 0.12) - 1.6); ctx.lineTo(lerp(hx, ik.kx, 0.86), lerp(hy, ik.ky, 0.86) - 1.4); ctx.stroke(); }
    };

    const drawAntenna = (far) => {
      const key = far ? 'antennaFar' : 'antennaNear';
      const custom = pose[key] || {};
      const ph = this.phase + (far ? 1.8 : 0);
      const sway = Math.sin(TAU * 0.55 * t + ph) * 0.18 + Math.sin(TAU * 0.21 * t + ph * 1.3) * 0.08;
      const baseAng = custom.base !== undefined ? custom.base : (fight || rear ? 0.42 : 1.08) + sway * (fight ? 0.3 : 1);
      const funAng = custom.fun !== undefined ? custom.fun : (fight ? -0.05 : 0.02) + Math.sin(TAU * 0.72 * t + ph + 0.9) * 0.22;
      const curl = custom.curl !== undefined ? custom.curl : (fight ? -0.95 : -0.5) + Math.sin(TAU * 0.9 * t + ph + 1.8) * 0.18;
      const bx = 42.5 + (far ? -1.2 : 0), by = -9.8 - (far ? 1.4 : 0);
      const scape = 16.5;
      const ex = bx + Math.cos(baseAng) * scape;
      const ey = by - Math.sin(baseAng) * scape;
      const n = 5, funLen = 25;
      const pts = [[ex, ey]];
      let px = ex, py = ey, a = funAng;
      for (let i = 0; i < n; i++) { a += curl / n; px += Math.cos(a) * funLen / n; py -= Math.sin(a) * funLen / n; pts.push([px, py]); }
      ctx.strokeStyle = far ? pal.deep : pal.dark; ctx.lineWidth = far ? 3.2 : 3.8;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
      if (!far) { ctx.strokeStyle = rgba(pal.rim, 0.4); ctx.lineWidth = 1.0; ctx.beginPath(); ctx.moveTo(bx + 0.7, by - 1); ctx.lineTo(ex - 0.7, ey - 1); ctx.stroke(); }
      // segments with joints slightly thicker
      for (let i = 0; i < n; i++) {
        ctx.strokeStyle = far ? pal.dark : pal.mid; ctx.lineWidth = far ? 2.2 : 2.6;
        ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
        if (!far) { ctx.fillStyle = rgba(pal.rim, 0.42); ctx.beginPath(); ctx.arc(pts[i + 1][0], pts[i + 1][1], i === n - 1 ? 2.0 : 1.45, 0, TAU); ctx.fill(); }
      }
      // elbow
      ctx.fillStyle = far ? pal.deep : pal.dark; ctx.beginPath(); ctx.arc(ex, ey, far ? 2.7 : 3.2, 0, TAU); ctx.fill();
      if (!far) { ctx.fillStyle = rgba(pal.rim, 0.5); ctx.beginPath(); ctx.arc(ex - 0.7, ey - 0.8, 1.15, 0, TAU); ctx.fill(); }
      // tiny setae
      if (!far) {
        ctx.strokeStyle = rgba(pal.deep, 0.55); ctx.lineWidth = 0.8;
        for (let i = 0; i < n; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 1.4, my - 2.8); ctx.stroke(); }
      }
    };

    const drawMandibles = (open) => {
      for (const far of [true, false]) {
        ctx.save();
        ctx.translate(46, 2.2 - (far ? 1 : 0));
        const ang = (far ? -1 : 1) * open * 0.62 + (far ? -0.1 : 0.08);
        ctx.rotate(ang);
        const mg = ctx.createLinearGradient(0, 0, 14, 0);
        mg.addColorStop(0, far ? pal.dark : pal.mid); mg.addColorStop(0.7, far ? pal.deep : pal.dark); mg.addColorStop(1, '#120A07');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(-1, -3.4); ctx.quadraticCurveTo(7, -4.8, 14.5, 0.6); ctx.quadraticCurveTo(8.5, 1.2, 3.6, 3.4); ctx.quadraticCurveTo(0.4, 3.8, -1, 2.5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(12,6,4,0.9)'; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = rgba(pal.rim, far ? 0.22 : 0.45); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(1, -2.2); ctx.quadraticCurveTo(8, -3.2, 13, 0.3); ctx.stroke();
        ctx.restore();
      }
    };

    // 1. far legs
    for (let i = 0; i < 3; i++) drawOneLeg(i, 'far');
    // 2. far antenna
    drawAntenna(true);
    // 3. far wings for queens / males
    if (caste === 'queen' || caste === 'male' || pose.wings) {
      ctx.save();
      ctx.translate(-15, -13);
      ctx.rotate(-0.16 + Math.sin(t * 2.1) * 0.02);
      ctx.fillStyle = rgba(C.cyanSoft, 0.17);
      ctx.strokeStyle = rgba(C.parchment, 0.38); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(4, 2); ctx.bezierCurveTo(-10, -20, -50, -28, -76, -10); ctx.bezierCurveTo(-56, 2, -24, 10, 4, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = rgba(C.parchment, 0.2); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, -16, -68, -10); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(-36, -8, -56, -2); ctx.stroke();
      ctx.restore();
    }
    // 4. gaster
    const gScale = caste === 'queen' ? 1.32 : caste === 'male' ? 0.86 : 1;
    ctx.save();
    ctx.translate(-34, 0 + (pose.gasterLift || 0));
    ctx.rotate((pose.gasterYaw || 0) + Math.sin(TAU * (dist / stride) * 2 + this.phase) * 0.018 * walking);
    ctx.scale(gScale, gScale);
    const gg = ctx.createLinearGradient(0, -24, 0, 22);
    gg.addColorStop(0, pal.light); gg.addColorStop(0.3, pal.mid); gg.addColorStop(0.72, pal.dark); gg.addColorStop(1, pal.deep);
    ctx.beginPath();
    ctx.moveTo(22, -4);
    ctx.bezierCurveTo(18, -17, 6, -24, -10, -23);
    ctx.bezierCurveTo(-27, -22, -39, -10, -40, 2);
    ctx.bezierCurveTo(-40, 15, -25, 23, -7, 21);
    ctx.bezierCurveTo(10, 19, 21, 10, 22, -4);
    ctx.closePath(); ctx.fillStyle = gg; ctx.fill();
    ctx.save(); ctx.clip();
    // tergite bands
    for (let i = 0; i < 4; i++) {
      const bx = 8 - i * 11;
      ctx.strokeStyle = rgba(pal.deep, 0.55); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(bx + 4, -26); ctx.quadraticCurveTo(bx - 3, 0, bx + 2, 25); ctx.stroke();
      ctx.strokeStyle = rgba(pal.rim, 0.24); ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(bx + 5.4, -26); ctx.quadraticCurveTo(bx - 1.6, 0, bx + 3.4, 25); ctx.stroke();
    }
    // fine contour hatching low on the flank
    ctx.strokeStyle = rgba(pal.deep, 0.25); ctx.lineWidth = 0.9;
    for (let i = 0; i < 6; i++) { const yy = 7 + i * 2.2; ctx.beginPath(); ctx.moveTo(-26 + i * 2, yy + 3); ctx.quadraticCurveTo(-8, yy + 6, 12, yy - 2); ctx.stroke(); }
    ctx.restore();
    // top rim light
    ctx.strokeStyle = rgba(pal.rim, 0.62); ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(12, -17); ctx.bezierCurveTo(0, -23, -22, -21, -35, -9); ctx.stroke();
    ctx.fillStyle = rgba(C.goldPale, 0.2);
    ctx.beginPath(); ctx.ellipse(-10, -14, 12, 4, -0.1, 0, TAU); ctx.fill();
    // setae on rear and underside
    ctx.strokeStyle = rgba(pal.deep, 0.75); ctx.lineWidth = 1.0;
    for (let i = 0; i < 10; i++) {
      const a = -0.65 + i * 0.24;
      const px = -14 + Math.cos(a) * 22, py = 3 + Math.sin(a) * 17;
      if (py > 2) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 2.6, py + 3.6); ctx.stroke(); }
    }
    // outline
    ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(22, -4); ctx.bezierCurveTo(18, -17, 6, -24, -10, -23); ctx.bezierCurveTo(-27, -22, -39, -10, -40, 2); ctx.bezierCurveTo(-40, 15, -25, 23, -7, 21); ctx.bezierCurveTo(10, 19, 21, 10, 22, -4); ctx.stroke();
    if (this.wear.spot !== null) { ctx.fillStyle = rgba(C.parchmentDim, 0.28); ctx.beginPath(); ctx.arc(this.wear.spot, -5, 2.4, 0, TAU); ctx.fill(); }
    ctx.restore();

    // 5. petiole
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-14, 4); ctx.quadraticCurveTo(-15, -9, -10.5, -11); ctx.quadraticCurveTo(-6, -7, -6, 4); ctx.closePath();
    ctx.fillStyle = linear(ctx, -14, -10, -6, 5, [[0, pal.mid], [1, pal.dark]]); ctx.fill();
    ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();

    // 6. thorax (mesosoma)
    ctx.save();
    ctx.translate(lean * 2 * 0, 0);
    const tg = ctx.createLinearGradient(0, -16, 0, 12);
    tg.addColorStop(0, pal.light); tg.addColorStop(0.45, pal.mid); tg.addColorStop(1, pal.dark);
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.bezierCurveTo(-10, -8, -4, -12, 5, -11.5);
    ctx.bezierCurveTo(10, -15, 20, -13, 23, -6);
    ctx.bezierCurveTo(25, 0, 22, 8, 14, 11);
    ctx.bezierCurveTo(4, 13, -5, 10, -8, 5);
    ctx.closePath(); ctx.fillStyle = tg; ctx.fill();
    ctx.save(); ctx.clip();
    // sutures
    ctx.strokeStyle = rgba(pal.deep, 0.55); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(12, -16); ctx.quadraticCurveTo(10, -2, 14, 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -12); ctx.quadraticCurveTo(0, 0, 3, 12); ctx.stroke();
    ctx.strokeStyle = rgba(pal.rim, 0.32); ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(13.2, -15); ctx.quadraticCurveTo(11.2, -2, 15.2, 12); ctx.stroke();
    // setae crest
    ctx.strokeStyle = rgba(pal.deep, 0.65); ctx.lineWidth = 0.9;
    for (let i = 0; i < 6; i++) { const px = -2 + i * 3.4, py = -10.8 - Math.sin((i + 0.5) / 6 * Math.PI) * 2.6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 0.8, py - 3.4); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = rgba(pal.rim, 0.72); ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(-4, -8.2); ctx.bezierCurveTo(5, -10, 10, -13, 17, -11); ctx.stroke();
    ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(-8, 1); ctx.bezierCurveTo(-10, -8, -4, -12, 5, -11.5); ctx.bezierCurveTo(10, -15, 20, -13, 23, -6); ctx.bezierCurveTo(25, 0, 22, 8, 14, 11); ctx.bezierCurveTo(4, 13, -5, 10, -8, 5); ctx.stroke();
    ctx.restore();

    // 7. head, with small head-tilt follow-through
    const headTilt = pose.headTilt || (fight ? Math.sin(t * 10) * 0.06 : Math.sin(TAU * dist / stride + this.phase) * 0.015 * walking);
    ctx.save();
    ctx.translate(22, 0); ctx.rotate(headTilt); ctx.translate(-22, 0);
    // neck/mandible base
    const hg = ctx.createLinearGradient(20, -16, 34, 12);
    hg.addColorStop(0, pal.light); hg.addColorStop(0.45, pal.mid); hg.addColorStop(1, pal.dark);
    const hScale = caste === 'major' ? 1.2 : 1;
    ctx.save(); ctx.translate(34, -1); ctx.scale(hScale, hScale); ctx.translate(-34, 1);
    ctx.beginPath();
    ctx.moveTo(20, -4);
    ctx.bezierCurveTo(23, -13, 34, -16, 43, -11);
    ctx.bezierCurveTo(49, -7, 50, 1, 45, 8);
    ctx.bezierCurveTo(39, 13, 27, 11, 22, 5);
    ctx.closePath(); ctx.fillStyle = hg; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = rgba(pal.deep, 0.5); ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(38, -13); ctx.quadraticCurveTo(41, -7, 41, -1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(35, -7); ctx.quadraticCurveTo(41, -4, 45, 1); ctx.stroke();
    // clypeus highlight
    ctx.fillStyle = rgba(pal.rim, 0.18); ctx.beginPath(); ctx.ellipse(40, -8, 8, 4, 0.25, 0, TAU); ctx.fill();
    ctx.restore();
    // compound eye
    ctx.fillStyle = '#120A07';
    ctx.beginPath(); ctx.ellipse(37.5, -4.2, 5.0, 4.0, -0.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(pal.rim, 0.45); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(37.5, -4.2, 5.0, 4.0, -0.3, 0, Math.PI * 1.3); ctx.stroke();
    ctx.fillStyle = rgba(C.white, 0.85); ctx.beginPath(); ctx.arc(36.2, -5.4, 1.25, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(C.white, 0.4); ctx.beginPath(); ctx.arc(39.0, -3.0, 0.6, 0, TAU); ctx.fill();
    // head rim light
    ctx.strokeStyle = rgba(pal.rim, 0.75); ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(24, -11); ctx.bezierCurveTo(30, -14.6, 38, -14, 43, -10.2); ctx.stroke();
    // setae
    ctx.strokeStyle = rgba(pal.deep, 0.6); ctx.lineWidth = 0.85;
    for (let i = 0; i < 5; i++) { const px = 26 + i * 3.1, py = -12.2 - Math.sin((i + 0.6) / 5 * Math.PI) * 1.3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 0.7, py - 3.0); ctx.stroke(); }
    // outline
    ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(20, -4); ctx.bezierCurveTo(23, -13, 34, -16, 43, -11); ctx.bezierCurveTo(49, -7, 50, 1, 45, 8); ctx.bezierCurveTo(39, 13, 27, 11, 22, 5); ctx.stroke();
    ctx.restore(); // head scale
    // mandibles (in head space)
    const openAmt = pose.mandible !== undefined ? pose.mandible : (fight ? 0.55 + 0.2 * Math.sin(t * 12) : 0.08);
    ctx.save(); ctx.translate(34, -1); ctx.scale(hScale, hScale); ctx.translate(-34, 1);
    drawMandibles(clamp(openAmt, 0, 1.2));
    ctx.restore();
    ctx.restore(); // head tilt

    // 8. near legs
    for (let i = 0; i < 3; i++) drawOneLeg(i, 'near');
    // 9. near antenna
    drawAntenna(false);
    // 10. carried item
    if (o.carry) drawCarry(ctx, o.carry, t);
    // 11. feedback marks (e.g. fighting sparks) not drawn here; scenes add overlays

    ctx.restore();
    return { groundY: o.groundY, scale, dir };
  }
}

function drawCarry(ctx, carry, t) {
  ctx.save();
  ctx.translate(52, 4);
  let type = typeof carry === 'string' ? carry : carry.type;
  ctx.rotate(-0.22 + Math.sin(t * 4) * 0.05);
  if (type === 'husk' || type === 'crumb' || type === 'seed') {
    const g = ctx.createLinearGradient(0, -8, 8, 8);
    g.addColorStop(0, '#FFE3A3'); g.addColorStop(0.55, '#F2BC64'); g.addColorStop(1, '#B8753D');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(7, 0, type === 'seed' ? 10 : 9, type === 'seed' ? 5.6 : 5.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(C.ink, 0.72); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = rgba(C.ink, 0.35); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(1, -1.5); ctx.quadraticCurveTo(7, -2.6, 13, -0.4); ctx.stroke();
  } else if (type === 'egg') {
    ctx.fillStyle = '#F8EBCB'; ctx.beginPath(); ctx.ellipse(6, 0, 8, 5.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(C.inkSoft, 0.65); ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = rgba(C.white, 0.5); ctx.beginPath(); ctx.ellipse(4, -1.6, 2, 1, 0, 0, TAU); ctx.fill();
  } else if (type === 'leaf') {
    ctx.rotate(0.45 - 0.22);
    ctx.fillStyle = C.leaf; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -9, 17, -4); ctx.quadraticCurveTo(10, 5, 0, 0); ctx.fill();
    ctx.strokeStyle = C.leafDeep; ctx.lineWidth = 1.1; ctx.stroke();
  } else if (type === 'sugar' || type === 'crystal') {
    ctx.fillStyle = 'rgba(255,240,205,0.92)';
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(5, -6); ctx.lineTo(10, -2); ctx.lineTo(8, 4); ctx.lineTo(2, 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(C.inkSoft, 0.6); ctx.lineWidth = 0.9; ctx.stroke();
  } else if (type === 'dead') {
    ctx.translate(10, -12);
    drawFallenAnt(ctx, { x: 0, y: 0, scale: 0.72, rot: 0.1, species: 'argentine', simple: true, shadow: false });
  } else if (type === 'aphid') {
    ctx.fillStyle = C.leafLight; ctx.beginPath(); ctx.ellipse(6, 0, 8, 5.4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = C.leafDeep; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}

// Fallen / dead ant, clearly readable (head, thorax, gaster, curled legs), not a blob.
function drawFallenAnt(ctx, o = {}) {
  const pal = SPECIES[o.species || 'argentine'] || SPECIES.argentine;
  const s = (o.scale || 1) * (o.size || 1);
  const simple = !!o.simple;
  ctx.save();
  ctx.translate(o.x || 0, o.y || 0);
  ctx.rotate(o.rot || 0);
  ctx.scale(s, s);
  ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
  if (o.shadow !== false) {
    ctx.save(); ctx.scale(1, 0.3); ctx.fillStyle = 'rgba(6,14,12,0.32)';
    ctx.beginPath(); ctx.ellipse(0, 16, 56, 18, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  // curled legs (6, clearly jointed)
  ctx.strokeStyle = pal.dark; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = -8 + (i % 3) * 13 + (i > 2 ? -4 : 0);
    const by = 3 - (i > 2 ? 7 : 0);
    const dir = i < 3 ? 1 : -1;
    const kx = bx + dir * 9 + (i % 2) * 5, ky = by - 18 - (i % 2) * 4;
    const fx = bx + dir * 4 - (i % 2) * 3, fy = by - 31 - (i % 2) * 5;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.strokeStyle = rgba(pal.rim, 0.35); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = pal.dark; ctx.lineWidth = 3.4;
  }
  // gaster
  ctx.save(); ctx.translate(-27, 0); ctx.rotate(0.18);
  const gg = ctx.createLinearGradient(0, -16, 0, 16);
  gg.addColorStop(0, pal.light); gg.addColorStop(0.5, pal.mid); gg.addColorStop(1, pal.dark);
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.ellipse(0, 0, 27, 17, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.7; ctx.stroke();
  if (!simple) {
    ctx.save(); ctx.clip();
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgba(pal.deep, 0.45); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(12 - i * 11, -18); ctx.quadraticCurveTo(6 - i * 11, 0, 10 - i * 11, 18); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = rgba(pal.rim, 0.5); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-12, -13); ctx.quadraticCurveTo(-24, -9, -31, -2); ctx.stroke();
  }
  ctx.restore();
  // petiole
  ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.ellipse(-4, 0, 4.5, 3.8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.2; ctx.stroke();
  // thorax
  ctx.fillStyle = pal.mid;
  ctx.beginPath(); ctx.ellipse(8, 0, 15, 10.5, 0.08, 0, TAU); ctx.fill();
  ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = rgba(pal.rim, 0.5); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-2, -7); ctx.quadraticCurveTo(8, -10, 17, -6); ctx.stroke();
  // head
  ctx.save(); ctx.translate(28, 2); ctx.rotate(0.25);
  ctx.fillStyle = pal.mid;
  ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 11, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = rgba(pal.rim, 0.55); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-7, -7); ctx.quadraticCurveTo(2, -11, 8, -7); ctx.stroke();
  ctx.fillStyle = '#130A06'; ctx.beginPath(); ctx.ellipse(4, -2, 3.6, 2.8, -0.3, 0, TAU); ctx.fill();
  // antennae curled
  ctx.strokeStyle = pal.dark; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8, -7); ctx.quadraticCurveTo(20, -18, 26, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 3); ctx.quadraticCurveTo(22, 12, 27, 5); ctx.stroke();
  // open mandibles
  ctx.strokeStyle = pal.deep; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(12, 2); ctx.lineTo(21, 0); ctx.moveTo(12, 5); ctx.lineTo(20, 9); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

module.exports = { FinalAnt, drawFallenAnt, drawCarry, SPECIES, G };
