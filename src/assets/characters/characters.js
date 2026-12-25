'use strict';
// Character assets: worker variants, queens, brood, prey, predators, scavengers.
// Worker rig comes from src/rig/ant.js (existing art turned into a settings-driven asset).
const { defineAsset } = require('../registry');
const { AntRig, drawFallenWorkerSmall } = require('../../rig/ant');
const { PAL, rgba, mix } = require('../../art/palette');
const { clamp, lerp, smoothstep, easeInOut, TAU, makeRng } = require('../../engine/util');

const W = 1920, H = 1080;
const RIGS = new Map();
function rigFor(seed) {
  const k = String(seed);
  if (!RIGS.has(k)) RIGS.set(k, new AntRig(seed));
  return RIGS.get(k);
}

function bodyGradient(ctx, y0, y1, light, dark) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, light); g.addColorStop(1, dark);
  return g;
}

// Draw a worker via the rig with variant-specific anatomy and palette settings.
function workerRender(ctx, o, variant) {
  const rig = rigFor(o.seed === undefined ? variant : o.seed);
  const scale = (o.scale === undefined ? 2 : o.scale) * (variant === 'native' ? 0.82 : variant === 'harvester' ? 1.22 : variant === 'queen' ? 1 : 1);
  const x = o.x === undefined ? 960 : o.x;
  const groundY = o.groundY === undefined ? 760 : o.groundY;
  const dir = o.dir === undefined ? 1 : o.dir;
  const t = o.t || 0;
  const pose = o.pose || { crouch: 1.8, lean: 0.3, mandible: 0.12 };
  const bodyHeight = (o.bodyHeight || 33 * scale);
  const dist = o.dist !== undefined ? o.dist : (o.dist0 || 0) + (o.speed || 0) * t;
  // queen: a larger banded gaster sits behind the rig gaster (same cuticle palette)
  if (variant === 'queen') {
    ctx.save();
    ctx.translate(x, groundY - bodyHeight + 2 * scale);
    ctx.rotate(pose.pitch || 0);
    ctx.scale(dir * scale, scale);
    const qg = bodyGradient(ctx, -20, 20, PAL.antMid, PAL.antDark);
    ctx.fillStyle = qg;
    ctx.beginPath(); ctx.ellipse(-48, 1, 40, 21, -0.06, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(16,8,5,0.9)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = rgba(PAL.antRim, 0.4); ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-62 + i * 13, 0, 3, 17 - i * 1.5, 0, -1.2, 1.2); ctx.stroke(); }
    ctx.restore();
  }
  rig.draw(ctx, {
    x, groundY, scale, dir, t, dist, quality: o.quality === undefined ? 0 : o.quality, bodyHeight,
    shadow: o.shadow !== false, walk: o.walk === undefined ? 1 : o.walk,
    pose, carry: o.carry || null, alpha: o.alpha === undefined ? 1 : o.alpha,
  });
  // native / harvester identity marks: clay head capsule band and visible petiole node
  if (variant === 'native' || variant === 'harvester') {
    ctx.save();
    ctx.translate(x, groundY - bodyHeight);
    ctx.rotate(pose.pitch || 0);
    ctx.scale(dir * scale, scale);
    ctx.fillStyle = rgba(PAL.clayDark, variant === 'harvester' ? 0.75 : 0.55);
    ctx.beginPath(); ctx.ellipse(30, -2, 8.5, 7.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(PAL.clayLight, 0.6);
    ctx.beginPath(); ctx.ellipse(-10, -9, 3.4, 2.2, -0.4, 0, TAU); ctx.fill();
    ctx.restore();
  }
  return { fg: { [`character_${variant}`]: 1 } };
}

defineAsset({
  id: 'character.worker.argentine', name: 'Argentine ant worker', type: 'character',
  description: 'Articulated six-leg Linepithema humile worker via the shared rig: elbowed antennae, mandibles, petiole scale, banded gaster, wear marks, contact shadow.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 'seed', 'quality', 'pose', 'carry', 'walk', 'dist', 'speed', 'shadow', 'alpha'],
  example: "drawAsset(ctx, 'character.worker.argentine', { x: 960, y: 760, groundY: 760, scale: 2.4, dir: 1, t, seed: 3, pose: { crouch: 2, lean: 0.3, mandible: 0.15 } })",
  exampleOpts: { x: 960, groundY: 760, scale: 2.6, dir: 1, seed: 3 },
  usedBy: ['S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08', 'S11', 'S12', 'S13', 'S15', 'S16', 'S18', 'S20', 'S21', 'S22', 'S23', 'S24', 'S25', 'S32', 'S33', 'S34', 'S35', 'S38', 'S39', 'S41', 'S42', 'S43', 'S44', 'S46', 'S50', 'S51', 'S52', 'S53', 'S54', 'S55', 'S56', 'S57'],
  render: (ctx, o) => workerRender(ctx, o, 'argentine'),
});
defineAsset({
  id: 'character.worker.native', name: 'Native ant worker', type: 'character',
  description: 'Smaller native ant worker (distinct proportions and clay head band) used against Argentine workers.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 'seed', 'pose', 'carry', 'dist'],
  example: "drawAsset(ctx, 'character.worker.native', { x: 760, groundY: 760, scale: 2.0, dir: 1, seed: 11 })",
  exampleOpts: { x: 760, groundY: 760, scale: 2.0, dir: 1, seed: 11 },
  usedBy: ['S42', 'S81', 'S83'],
  render: (ctx, o) => workerRender(ctx, o, 'native'),
});
defineAsset({
  id: 'character.worker.harvester', name: 'Harvester ant worker', type: 'character',
  description: 'Larger native harvester ant (seed-eater) for the horned lizard diet sequence.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 'seed', 'pose', 'carry', 'dist'],
  example: "drawAsset(ctx, 'character.worker.harvester', { x: 900, groundY: 780, scale: 2.2, dir: 1, seed: 21, carry: { type: 'husk' } })",
  exampleOpts: { x: 900, groundY: 780, scale: 2.2, dir: 1, seed: 21 },
  usedBy: ['S134', 'S135', 'S136'],
  render: (ctx, o) => workerRender(ctx, o, 'harvester'),
});
defineAsset({
  id: 'character.worker.injured', name: 'Injured worker (missing legs)', type: 'character',
  description: 'Worker with fewer than six legs that still drags forward and bites; never vanishes.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 'seed', 'missingLegs', 'pose', 'drag'],
  example: "drawAsset(ctx, 'character.worker.injured', { x: 900, groundY: 780, scale: 2.2, dir: 1, seed: 31, missingLegs: 3 })",
  exampleOpts: { x: 900, groundY: 780, scale: 2.2, dir: 1, seed: 31, missingLegs: 3 },
  usedBy: ['S101', 'S102'],
  render: (ctx, o) => {
    // Draw the rig, then mask two/three leg roots with cuticle so the missing legs read clearly.
    const out = workerRender(ctx, { ...o, pose: { ...(o.pose || {}), crouch: 5, lean: 0.42, pitch: 0.06, mandible: 0.55 } }, 'argentine');
    const n = o.missingLegs === undefined ? 3 : o.missingLegs;
    const scale = (o.scale === undefined ? 2 : o.scale), x = o.x === undefined ? 960 : o.x, groundY = o.groundY === undefined ? 760 : o.groundY;
    const bodyY = groundY - 33 * scale + 5 * scale;
    ctx.save(); ctx.translate(x, bodyY); ctx.scale((o.dir === -1 ? -1 : 1) * scale, scale);
    ctx.fillStyle = PAL.antDark;
    for (let i = 0; i < n; i++) {
      const px = i === 0 ? 14 : i === 1 ? 2 : -10;
      ctx.beginPath(); ctx.ellipse(px, 5.5, 4.2, 3.4, 0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(PAL.antRim, 0.45); ctx.beginPath(); ctx.arc(px + 1, 4.4, 1.2, 0, TAU); ctx.fill();
      ctx.fillStyle = PAL.antDark;
    }
    ctx.restore();
    return out;
  },
});
defineAsset({
  id: 'character.queen.argentine', name: 'Argentine ant queen', type: 'character',
  description: 'Dealate queen: larger body and banded gaster behind the worker rig, six legs and elbowed antennae retained.',
  settings: ['x', 'groundY', 'scale', 'dir', 't', 'seed', 'pose', 'walk', 'dist'],
  example: "drawAsset(ctx, 'character.queen.argentine', { x: 960, groundY: 760, scale: 2.4, dir: 1, seed: 5 })",
  exampleOpts: { x: 960, groundY: 760, scale: 2.6, dir: 1, seed: 5 },
  usedBy: ['S34', 'S35', 'S36', 'S45', 'S104'],
  render: (ctx, o) => workerRender(ctx, { ...o, pose: o.pose || { crouch: 1.2, lean: 0.16, mandible: 0.08 } }, 'queen'),
});
defineAsset({
  id: 'character.egg', name: 'Ant egg', type: 'character',
  description: 'Parchment-white egg with soft highlight and shadow, settings for size, rotation and pile context.',
  settings: ['x', 'y', 'scale', 'rot', 'alpha'],
  example: "drawAsset(ctx, 'character.egg', { x: 960, y: 780, scale: 1.6, rot: 0.2 })",
  exampleOpts: { x: 960, y: 780, scale: 3.2 },
  usedBy: ['S34', 'S35', 'S45', 'S104'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y, r = o.rot || 0;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(10,16,14,0.25)'; ctx.beginPath(); ctx.ellipse(1.5, 3, 9, 4.5, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, PAL.white); g.addColorStop(0.6, PAL.parchment); g.addColorStop(1, PAL.parchmentShade);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 8, 5.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(PAL.inkSoft, 0.6); ctx.lineWidth = 0.7; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-2.5, -2, 2.6, 1.1, -0.3, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.larva', name: 'Ant larva', type: 'character',
  description: 'Segmented curled grub with pale cuticle, mouth hook and segment folds.',
  settings: ['x', 'y', 'scale', 'rot', 'curl', 't', 'seed'],
  example: "drawAsset(ctx, 'character.larva', { x: 960, y: 780, scale: 2.2, t })",
  exampleOpts: { x: 960, y: 780, scale: 3.0, t: 0.4 },
  usedBy: ['S45'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y, t = o.t || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot || 0);
    ctx.fillStyle = 'rgba(10,16,14,0.22)'; ctx.beginPath(); ctx.ellipse(1, 7, 15, 4, 0, 0, TAU); ctx.fill();
    const segs = 7; const curl = (o.curl === undefined ? 1 : o.curl) * (1 + 0.05 * Math.sin(TAU * 0.6 * t));
    for (let i = 0; i < segs; i++) {
      const u = i / (segs - 1);
      const px = -18 + u * 36, py = Math.sin(u * Math.PI) * 4 * curl + Math.sin(TAU * 0.3 * t + i) * 0.4;
      const r = 3.2 + Math.sin(u * Math.PI) * 3.4;
      ctx.fillStyle = i % 2 ? PAL.parchmentDim : PAL.parchment;
      ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(PAL.clayDark, 0.45); ctx.lineWidth = 0.7; ctx.stroke();
    }
    ctx.fillStyle = PAL.clayDark; ctx.beginPath(); ctx.ellipse(19, 1, 2.2, 1.6, 0.5, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.pupa', name: 'Ant pupa', type: 'character',
  description: 'Cream capsule pupa with eye spots and abdominal segment lines.',
  settings: ['x', 'y', 'scale', 'rot'],
  example: "drawAsset(ctx, 'character.pupa', { x: 960, y: 780, scale: 2.4 })",
  exampleOpts: { x: 960, y: 780, scale: 3.2 },
  usedBy: ['S45'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(10,16,14,0.22)'; ctx.beginPath(); ctx.ellipse(1, 7.5, 14, 3.6, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(0, -7, 0, 7); g.addColorStop(0, PAL.white); g.addColorStop(1, PAL.parchmentShade);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 15, 7, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(PAL.inkSoft, 0.55); ctx.lineWidth = 0.8; ctx.stroke();
    ctx.strokeStyle = rgba(PAL.clayDark, 0.4); ctx.lineWidth = 0.7;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 4, -6.2); ctx.quadraticCurveTo(0 + i * 4, 0, -2 + i * 4, 6.2); ctx.stroke(); }
    ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(10, -1.5, 1.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(12.5, 1.2, 1.1, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.fallen', name: 'Fallen worker', type: 'character',
  description: 'Curled dead worker (existing drawFallenWorkerSmall) with wear marks; stays visible on the ground.',
  settings: ['x', 'y', 'scale', 'rot', 'marks', 'alpha'],
  example: "drawAsset(ctx, 'character.fallen', { x: 960, y: 800, scale: 2.6, rot: 0.1, marks: 2 })",
  exampleOpts: { x: 960, y: 800, scale: 3.0, rot: 0.12, marks: 2 },
  usedBy: ['S06', 'S16', 'S22', 'S32', 'S84', 'S85', 'S91', 'S93', 'S94', 'S95', 'S96', 'S110', 'S111', 'S112', 'S113'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot || 0);
    ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    drawFallenWorkerSmall(ctx, { marks: o.marks || 0, rot: 0 }, 1);
    ctx.restore();
  },
});
defineAsset({
  id: 'character.aphid', name: 'Aphid', type: 'character', layerPlane: 'fg',
  description: 'Tiny green sap-sucking aphid: oval segmented body, six legs, antennae, cornicles, rosy eye; settings for herd direction and size.',
  settings: ['x', 'y', 'scale', 'dir', 't', 'seed', 'color', 'feed'],
  example: "drawAsset(ctx, 'character.aphid', { x: 960, y: 760, scale: 2.2, dir: 1, seed: 2 })",
  exampleOpts: { x: 960, y: 760, scale: 3.2, dir: 1, seed: 2 },
  usedBy: ['S122', 'S123', 'S124', 'S125', 'S126', 'S127', 'S128', 'S129', 'S130'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    const t = o.t || 0, dir = o.dir === undefined ? 1 : o.dir, seed = o.seed || 1;
    const col = o.color || '#8FBA6A';
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.rotate(0.08 * Math.sin(TAU * 0.4 * t + seed));
    ctx.fillStyle = 'rgba(10,18,12,0.28)'; ctx.beginPath(); ctx.ellipse(2, 13, 13, 3.4, 0, 0, TAU); ctx.fill();
    // legs (three per side, planted)
    ctx.strokeStyle = '#3F5A32'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const lx = -7 + i * 8;
      ctx.beginPath(); ctx.moveTo(lx, 6); ctx.lineTo(lx - 4 - i * 2, 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx + 1, 5); ctx.lineTo(lx + 7 + i, 15); ctx.stroke();
    }
    // body
    const g = ctx.createLinearGradient(0, -10, 0, 10); g.addColorStop(0, mix(col, '#FFFFFF', 0.35)); g.addColorStop(1, mix(col, '#20301A', 0.4));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-2, 0, 13.5, 9.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2C4024'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.strokeStyle = rgba('#24371C', 0.5); ctx.lineWidth = 0.8;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 5, -8); ctx.quadraticCurveTo(-4 + i * 5, 0, -2 + i * 5, 8); ctx.stroke(); }
    // head + eye + antennae
    ctx.fillStyle = mix(col, '#2C4024', 0.3); ctx.beginPath(); ctx.ellipse(11, 1, 5.4, 4.6, 0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1B2A16'; ctx.beginPath(); ctx.arc(13, -0.6, 1.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3F5A32'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(14, -3); ctx.quadraticCurveTo(21, -9, 25, -3 + 2 * Math.sin(TAU * 0.8 * t + seed)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -1); ctx.quadraticCurveTo(20, -6, 24, 0); ctx.stroke();
    // cornicles at rear
    ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-20, -9); ctx.moveTo(-12, 1); ctx.lineTo(-20, 2); ctx.stroke();
    // honeydew droplet hint when feeding
    if (o.feed) { ctx.fillStyle = rgba(PAL.goldPale, 0.9); ctx.beginPath(); ctx.moveTo(-19, 9); ctx.quadraticCurveTo(-16, 14, -19, 17); ctx.quadraticCurveTo(-22, 14, -19, 9); ctx.fill(); }
    ctx.restore();
  },
});
defineAsset({
  id: 'character.ladybird', name: 'Ladybird beetle', type: 'character', layerPlane: 'fg',
  description: 'Ladybird predator: domed clay-red elytra with black spots, black head and pronotum, six legs, antennae; animated walk and mandible open.',
  settings: ['x', 'y', 'scale', 'dir', 't', 'seed', 'walk', 'mandible'],
  example: "drawAsset(ctx, 'character.ladybird', { x: 960, y: 760, scale: 2.0, dir: -1, t, mandible: 0.4 })",
  exampleOpts: { x: 960, y: 760, scale: 2.8, dir: -1, mandible: 0.5 },
  usedBy: ['S129', 'S130', 'S131', 'S132'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    const t = o.t || 0, dir = o.dir === undefined ? 1 : o.dir, walk = o.walk === undefined ? 1 : o.walk;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    ctx.fillStyle = 'rgba(10,14,10,0.32)'; ctx.beginPath(); ctx.ellipse(2, 15, 30, 6, 0, 0, TAU); ctx.fill();
    // legs
    ctx.strokeStyle = '#1A1410'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const lx = -18 + i * 17, ph = Math.sin(TAU * 1.4 * t + i * 2.1) * 4 * walk;
      ctx.beginPath(); ctx.moveTo(lx, 9); ctx.lineTo(lx - 5 + ph, 23); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx + 2, 9); ctx.lineTo(lx + 9 - ph, 21); ctx.stroke();
    }
    // domed elytra
    const g = ctx.createLinearGradient(0, -24, 0, 12); g.addColorStop(0, '#E0704A'); g.addColorStop(0.55, '#BD5933'); g.addColorStop(1, '#7E3824');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-4, -2, 29, 21, -0.05, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2A140D'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(42,20,13,0.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-4, -23); ctx.lineTo(-4, 19); ctx.stroke();
    ctx.fillStyle = '#1B120E';
    for (const [px, py, pr] of [[-16, -8, 4.2], [-13, 5, 3.6], [5, -10, 4], [8, 4, 3.8], [-2, -1, 2.6], [-24, 1, 2.8], [16, -2, 3.1]]) { ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill(); }
    // pronotum, head, antennae, mandibles
    ctx.fillStyle = '#18110D'; ctx.beginPath(); ctx.ellipse(27, -3, 11, 9, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#221711'; ctx.beginPath(); ctx.ellipse(36, 0, 6.5, 5.2, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.white; ctx.beginPath(); ctx.ellipse(35, -4, 3.2, 1.4, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#18110D'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(39, -3); ctx.quadraticCurveTo(48, -9, 53, -4 + 2 * Math.sin(TAU * 0.9 * t)); ctx.stroke();
    const open = o.mandible === undefined ? 0.2 : o.mandible;
    ctx.strokeStyle = '#100B08'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(41, 1); ctx.lineTo(46 + open * 4, 1 - open * 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(41, 2.4); ctx.lineTo(46 + open * 3, 4 + open * 4); ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.lizard.horned', name: 'Coastal horned lizard', type: 'character', layerPlane: 'fg',
  description: 'Coastal horned lizard in three-quarter profile: flat spiny body, crown of horns, banded clay scales, clawed legs, eye line; animated breathing and head turn.',
  settings: ['x', 'y', 'scale', 'dir', 't', 'seed', 'head', 'blink', 'alpha'],
  example: "drawAsset(ctx, 'character.lizard.horned', { x: 960, y: 760, scale: 1.5, dir: -1, t })",
  exampleOpts: { x: 960, groundY: 770, y: 770, scale: 1.5, dir: -1, t: 0.6 },
  usedBy: ['S133', 'S134', 'S135', 'S136', 'S137'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = (o.y === undefined ? (o.groundY === undefined ? 760 : o.groundY) : o.y);
    const dir = o.dir === undefined ? -1 : o.dir, t = o.t || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    // contact shadow
    ctx.fillStyle = 'rgba(12,16,10,0.34)'; ctx.beginPath(); ctx.ellipse(4, 8, 138, 20, 0, 0, TAU); ctx.fill();
    // tail
    ctx.fillStyle = '#B07B4E'; ctx.strokeStyle = '#3A2516'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-100, -18); ctx.quadraticCurveTo(-160, -26, -196, -6 + 5 * Math.sin(TAU * 0.5 * t)); ctx.quadraticCurveTo(-160, 2, -100, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    // far legs
    ctx.fillStyle = '#8E613C';
    ctx.beginPath(); ctx.ellipse(-64, 4, 24, 12, 0.4, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(62, 2, 26, 12, -0.4, 0, TAU); ctx.fill(); ctx.stroke();
    // body: wide flat torso with keel spines
    const g = ctx.createLinearGradient(0, -46, 0, 26); g.addColorStop(0, '#D29B63'); g.addColorStop(0.55, '#BD7E4C'); g.addColorStop(1, '#8A5A34');
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(-120, -8); ctx.quadraticCurveTo(-90, -48, -10, -46); ctx.quadraticCurveTo(80, -46, 116, -16);
    ctx.quadraticCurveTo(126, 8, 82, 22); ctx.quadraticCurveTo(0, 34, -80, 20); ctx.quadraticCurveTo(-116, 12, -120, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    // scale bands and dorsal speckles
    ctx.strokeStyle = 'rgba(58,37,22,0.55)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) { const sx = -84 + i * 26; ctx.beginPath(); ctx.moveTo(sx, -40 + Math.abs(i - 3) * 4); ctx.quadraticCurveTo(sx + 8, -8, sx - 4, 20); ctx.stroke(); }
    ctx.fillStyle = 'rgba(245,223,172,0.5)';
    for (let i = 0; i < 16; i++) { const sx = -90 + (i % 8) * 24, sy = -28 + Math.floor(i / 8) * 22; ctx.beginPath(); ctx.ellipse(sx, sy, 3.2, 1.8, 0.2, 0, TAU); ctx.fill(); }
    // fringed body spines along the flank
    ctx.fillStyle = '#E1B67E';
    for (let i = 0; i < 9; i++) { const sx = -100 + i * 24; ctx.beginPath(); ctx.moveTo(sx - 5, 18); ctx.lineTo(sx + 2, 34 + Math.sin(TAU * 0.4 * t + i) * 1.5); ctx.lineTo(sx + 7, 18); ctx.closePath(); ctx.fill(); }
    // near legs with claws
    ctx.fillStyle = '#A06E42';
    for (const [lx, la] of [[-58, 0.5], [70, -0.4]]) {
      ctx.save(); ctx.translate(lx, 10); ctx.rotate(la);
      ctx.beginPath(); ctx.ellipse(0, 8, 26, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#3A2516'; ctx.lineWidth = 2;
      for (let c = -1; c <= 1; c++) { ctx.beginPath(); ctx.moveTo(c * 8 + 16, 16); ctx.lineTo(c * 8 + 26, 26); ctx.stroke(); }
      ctx.restore();
    }
    // head with crown of horns
    const headTurn = (o.head === undefined ? 0.03 * Math.sin(TAU * 0.3 * t) : o.head);
    ctx.save(); ctx.translate(112, -8); ctx.rotate(headTurn);
    ctx.fillStyle = '#C68D5A'; ctx.beginPath();
    ctx.moveTo(-34, -18); ctx.quadraticCurveTo(-12, -44, 26, -40); ctx.quadraticCurveTo(58, -36, 66, -14);
    ctx.quadraticCurveTo(70, 12, 38, 24); ctx.quadraticCurveTo(4, 34, -30, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    // horns (crown)
    ctx.fillStyle = '#E8C18D'; ctx.strokeStyle = '#3A2516'; ctx.lineWidth = 1.6;
    for (const [hx, hy, hw, hh] of [[22, -38, 7, 26], [38, -34, 6, 22], [8, -40, 6, 24], [-10, -36, 5, 18]]) {
      ctx.beginPath(); ctx.moveTo(hx - hw / 2, hy); ctx.lineTo(hx + 2, hy - hh); ctx.lineTo(hx + hw / 2, hy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // cheek spines
    ctx.beginPath(); ctx.moveTo(10, 20); ctx.lineTo(-4, 38); ctx.lineTo(18, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    // eye with eyelid
    const blink = o.blink === undefined ? (Math.sin(TAU * 0.17 * t + 1.3) > 0.985 ? 1 : 0) : o.blink;
    ctx.fillStyle = '#1E140D'; ctx.beginPath(); ctx.ellipse(36, -10, 8, 7 * (1 - 0.85 * blink), 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,228,0.85)'; ctx.beginPath(); ctx.ellipse(38.5, -12, 2.2, 1.7, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3A2516'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(26, -16); ctx.quadraticCurveTo(36, -22, 46, -15); ctx.stroke();
    // nostril and mouth line
    ctx.fillStyle = '#2B1B12'; ctx.beginPath(); ctx.arc(58, -8, 1.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(43,27,18,0.8)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(64, 0); ctx.quadraticCurveTo(42, 8, 18, 6); ctx.stroke();
    ctx.restore();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.spider', name: 'Scavenger spider', type: 'character', layerPlane: 'fg',
  description: 'Eight-legged ground spider scavenging a dead-ant pile: spun body, jointed legs, pedipalps, moving leg pairs.',
  settings: ['x', 'y', 'scale', 'dir', 't', 'seed', 'walk'],
  example: "drawAsset(ctx, 'character.spider', { x: 960, y: 780, scale: 1.8, dir: 1, t })",
  exampleOpts: { x: 960, y: 780, scale: 2.6, dir: 1, t: 0.5 },
  usedBy: ['S111', 'S112'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.8 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y, t = o.t || 0, dir = o.dir === undefined ? 1 : o.dir;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    ctx.fillStyle = 'rgba(10,14,10,0.3)'; ctx.beginPath(); ctx.ellipse(0, 16, 40, 8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2A1E16'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const ph = Math.sin(TAU * 1.2 * t + i * 1.6) * 5 * (o.walk === undefined ? 1 : o.walk);
      for (const side of [-1, 1]) {
        const sx = -12 + i * 9;
        const kx = sx + side * (18 + i * 3) + ph * 0.4, ky = -26 - i * 2;
        const fx = sx + side * (30 + i * 4) + ph, fy = 12 + (i % 2) * 3;
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      }
    }
    const g = ctx.createRadialGradient(-6, -8, 2, 0, 0, 26); g.addColorStop(0, '#8A613A'); g.addColorStop(1, '#3D2A1B');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-10, -4, 20, 16, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1E140D'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#5A3E28'; ctx.beginPath(); ctx.ellipse(15, -2, 11, 9, 0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1B120D'; for (const [ex, ey] of [[18, -6], [21, -2], [16, -1], [20, 2]]) { ctx.beginPath(); ctx.arc(ex, ey, 1.5, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#2A1E16'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(24, 2); ctx.lineTo(33, 8 + 2 * Math.sin(TAU * 1.5 * t)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(34, 4 - 2 * Math.sin(TAU * 1.5 * t)); ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.beetle', name: 'Scavenger beetle', type: 'character', layerPlane: 'fg',
  description: 'Ground beetle with ridged elytra, pronotum, six legs and antennae, walking over a dead-ant pile.',
  settings: ['x', 'y', 'scale', 'dir', 't', 'seed', 'walk'],
  example: "drawAsset(ctx, 'character.beetle', { x: 960, y: 780, scale: 2.0, dir: 1, t })",
  exampleOpts: { x: 960, y: 780, scale: 2.8, dir: 1, t: 0.4 },
  usedBy: ['S111', 'S112'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y, t = o.t || 0, dir = o.dir === undefined ? 1 : o.dir;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    ctx.fillStyle = 'rgba(10,14,10,0.3)'; ctx.beginPath(); ctx.ellipse(0, 12, 34, 6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1D1712'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const ph = Math.sin(TAU * 1.3 * t + i * 2) * 4; ctx.beginPath(); ctx.moveTo(-16 + i * 14, 6); ctx.lineTo(-22 + i * 14 + ph, 18); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-14 + i * 14, 6); ctx.lineTo(-8 + i * 14 - ph, 17); ctx.stroke(); }
    const g = ctx.createLinearGradient(0, -16, 0, 10); g.addColorStop(0, '#3F4A3A'); g.addColorStop(1, '#15201A');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-4, -2, 25, 14, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0F1510'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(146,168,119,0.45)'; ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-4 + i * 8, -15); ctx.quadraticCurveTo(-6 + i * 8, 0, -4 + i * 8, 11); ctx.stroke(); }
    ctx.fillStyle = '#2E3327'; ctx.beginPath(); ctx.ellipse(24, -1, 9, 8, 0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1D1712'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(32, -3); ctx.lineTo(42, -8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(42, 3); ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.centipede', name: 'Centipede scavenger', type: 'character', layerPlane: 'fg',
  description: 'Segmented centipede with paired legs waving in a travelling wave, long antennae, amber-brown plates.',
  settings: ['x', 'y', 'scale', 'dir', 't', 'seed', 'speed'],
  example: "drawAsset(ctx, 'character.centipede', { x: 960, y: 800, scale: 2.0, dir: 1, t })",
  exampleOpts: { x: 960, y: 800, scale: 2.6, dir: 1, t: 0.5 },
  usedBy: ['S111', 'S112'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y, t = o.t || 0, dir = o.dir === undefined ? 1 : o.dir;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    ctx.fillStyle = 'rgba(10,14,10,0.26)'; ctx.beginPath(); ctx.ellipse(0, 10, 46, 6, 0, 0, TAU); ctx.fill();
    ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const px = -52 + i * 8, wave = Math.sin(TAU * 1.6 * t + i * 0.7) * 5;
      ctx.strokeStyle = '#2B1D12'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(px, 4); ctx.lineTo(px + wave * 0.5 - 2, 14 + wave); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + 2, 4); ctx.lineTo(px + 6 + wave * 0.4, 12 - wave * 0.5); ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const px = -52 + i * 8, py = -2 + Math.sin(TAU * 1.2 * t + i * 0.5) * 1.4;
      ctx.fillStyle = i % 2 ? '#B67A43' : '#9A6234';
      ctx.beginPath(); ctx.ellipse(px, py, 5.4, 4.6, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3A2516'; ctx.lineWidth = 0.9; ctx.stroke();
    }
    ctx.fillStyle = '#A66C3A'; ctx.beginPath(); ctx.ellipse(60, 0, 7, 5.4, 0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3A2516'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(67, -2); ctx.quadraticCurveTo(82, -10, 92, -2 + 3 * Math.sin(TAU * 1.5 * t)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(67, 2); ctx.quadraticCurveTo(82, 8, 92, 4 - 3 * Math.sin(TAU * 1.5 * t)); ctx.stroke();
    ctx.fillStyle = '#1D120B'; ctx.beginPath(); ctx.arc(62, -2, 1.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(63, 1.5, 1.2, 0, TAU); ctx.fill();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.bird', name: 'Scavenger bird', type: 'character', layerPlane: 'bg',
  description: 'Small ground bird silhouette in three-quarter profile with tail, folded wing, beak, legs and pecking head motion.',
  settings: ['x', 'y', 'scale', 'dir', 't', 'seed', 'peck'],
  example: "drawAsset(ctx, 'character.bird', { x: 960, y: 760, scale: 1.4, dir: -1, t, peck: 0.5 })",
  exampleOpts: { x: 960, y: 760, scale: 1.3, dir: -1, t: 0.5, peck: 0.5 },
  usedBy: ['S111', 'S112'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.3 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y, dir = o.dir === undefined ? 1 : o.dir, t = o.t || 0;
    const peck = (o.peck === undefined ? 0.5 + 0.5 * Math.sin(TAU * 0.8 * t) : o.peck);
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    ctx.fillStyle = 'rgba(10,14,10,0.28)'; ctx.beginPath(); ctx.ellipse(0, 8, 48, 7, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2A1E15'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-8, 34); ctx.stroke(); ctx.beginPath(); ctx.moveTo(8, 2); ctx.lineTo(10, 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, 35); ctx.lineTo(-2, 35); ctx.moveTo(7, 35); ctx.lineTo(14, 35); ctx.stroke();
    ctx.fillStyle = '#6B5336'; ctx.beginPath();
    ctx.moveTo(-64, 4); ctx.quadraticCurveTo(-106, 10, -122, 30); ctx.quadraticCurveTo(-90, 20, -40, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8A6C45'; ctx.beginPath(); ctx.ellipse(-8, -4, 42, 24, -0.14, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2A1E15'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#745A3A'; ctx.beginPath(); ctx.moveTo(-46, -8); ctx.quadraticCurveTo(-8, -22, 26, 2); ctx.quadraticCurveTo(-6, 16, -38, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(42,30,21,0.5)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-28 + i * 12, -6 + i * 1.5); ctx.quadraticCurveTo(-22 + i * 12, 2, -30 + i * 12, 9); ctx.stroke(); }
    ctx.save(); ctx.translate(28, -20); ctx.rotate(peck * 0.6);
    ctx.fillStyle = '#94764C'; ctx.beginPath(); ctx.ellipse(6, 0, 16, 14, -0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D8B77A'; ctx.beginPath(); ctx.moveTo(20, -2); ctx.lineTo(36, 2); ctx.lineTo(20, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#17110D'; ctx.beginPath(); ctx.arc(10, -3, 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,228,0.8)'; ctx.beginPath(); ctx.arc(10.6, -3.6, 0.8, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.caterpillar', name: 'Dead caterpillar (prey)', type: 'character', layerPlane: 'fg',
  description: 'Curled dead caterpillar prey with segmented pale-green body, prolegs and dark head capsule.',
  settings: ['x', 'y', 'scale', 'rot', 't'],
  example: "drawAsset(ctx, 'character.caterpillar', { x: 960, y: 800, scale: 2.0, rot: 0.2 })",
  exampleOpts: { x: 960, y: 800, scale: 2.8, rot: 0.2 },
  usedBy: ['S24'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 2 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 760 : o.y;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot || 0);
    ctx.fillStyle = 'rgba(10,14,10,0.28)'; ctx.beginPath(); ctx.ellipse(0, 18, 48, 6, 0, 0, TAU); ctx.fill();
    const n = 11;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), px = -52 + u * 104, py = Math.sin(u * Math.PI * 1.2) * 6 - 6;
      const r = 7 + Math.sin(u * Math.PI) * 4.5;
      ctx.fillStyle = i % 2 ? '#A9BE7B' : '#8FA868';
      ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(34,54,43,0.6)'; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.fillStyle = 'rgba(245,223,172,0.5)'; ctx.beginPath(); ctx.arc(px - 2, py - r * 0.4, 1.6, 0, TAU); ctx.fill();
      if (i % 2 === 0) { ctx.fillStyle = '#6C7F4E'; ctx.beginPath(); ctx.ellipse(px + 2, py + r - 1, 2.6, 2.2, 0, 0, TAU); ctx.fill(); }
    }
    ctx.fillStyle = '#4E3A22'; ctx.beginPath(); ctx.ellipse(56, -5, 8, 7, 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1F150D'; ctx.stroke();
    ctx.restore();
  },
});
defineAsset({
  id: 'character.fungus', name: 'Hypothetical fungal pathogen (conceptual)', type: 'character', layerPlane: 'bg',
  description: 'Conceptual spore and hypha cluster used only with a "hypothetical" label; branching pale filaments and spore dots.',
  settings: ['x', 'y', 'scale', 't', 'seed', 'spread', 'alpha'],
  example: "drawAsset(ctx, 'character.fungus', { x: 960, y: 700, scale: 1.4, seed: 'fungus', t })",
  exampleOpts: { x: 960, y: 700, scale: 1.4, seed: 'fungus', t: 0.5 },
  usedBy: ['S114', 'S115', 'S116', 'S117', 'S118', 'S119', 'S120'],
  render: (ctx, o) => {
    const s = o.scale === undefined ? 1.4 : o.scale, x = o.x === undefined ? 960 : o.x, y = o.y === undefined ? 700 : o.y;
    const rng = makeRng(o.seed || 'fungus'), spread = o.spread === undefined ? 1 : o.spread;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
    const branch = (bx, by, ang, len, depth) => {
      if (depth <= 0 || len < 6) return;
      const ex = bx + Math.cos(ang) * len * spread, ey = by + Math.sin(ang) * len * spread;
      ctx.strokeStyle = rgba('#DCE8D2', 0.65 - depth * 0.05); ctx.lineWidth = Math.max(1.4, depth * 1.3);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + Math.cos(ang + 0.3) * len * 0.55, by + Math.sin(ang + 0.3) * len * 0.55, ex, ey); ctx.stroke();
      for (let k = 0; k < 2; k++) branch(ex, ey, ang + (k ? 1 : -1) * rng.range(0.35, 0.8), len * rng.range(0.58, 0.72), depth - 1);
      ctx.fillStyle = rgba('#FFE0A0', 0.55); ctx.beginPath(); ctx.arc(ex + rng.range(-3, 3), ey + rng.range(-3, 3), rng.range(1.2, 2.6), 0, TAU); ctx.fill();
    };
    for (let i = 0; i < 4; i++) branch(-260 + i * 170, 40, -1.25 + i * 0.32, 78, 4);
    ctx.restore();
  },
});

module.exports = { workerRender, rigFor };
