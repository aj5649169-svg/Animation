'use strict';
// Final asset library: actors and other creatures. 54 named assets.
const { defineAsset } = require('../registry');
const { C, rgba, linear, roundRect } = require('../../final/theme');
const { TAU, clamp, lerp, makeRng, easeOutCubic, pulse } = require('../../final/motion');
const { FinalAnt, drawFallenAnt, SPECIES } = require('../../final/ant');

const E = { x: 960, y: 560, groundY: 830, scale: 2.4, t: 1.2, dist: 160, dir: 1, seed: 3 };
const settings = ['x', 'y', 'groundY', 'scale', 't', 'dist', 'dir', 'seed', 'alpha'];

function oneAnt(ctx, opts, o = {}) {
  const t = opts.t === undefined ? 1 : opts.t;
  const a = new FinalAnt({ seed: opts.seed || 1, variant: o.variant || 'argentine', caste: o.caste || 'worker' });
  a.draw(ctx, {
    x: opts.x === undefined ? 960 : opts.x, groundY: opts.groundY === undefined ? 830 : opts.groundY,
    scale: opts.scale === undefined ? 2.4 : opts.scale, dir: opts.dir === undefined ? 1 : opts.dir,
    t, dist: opts.dist === undefined ? 160 : opts.dist, species: o.species || o.variant || 'argentine',
    caste: o.caste || 'worker', pose: o.pose || {}, carry: o.carry, missingLegs: o.missingLegs, walk: 1,
    alpha: opts.alpha === undefined ? 1 : opts.alpha, shadow: opts.shadow,
  });
}
function fallen(ctx, opts, o = {}) {
  drawFallenAnt(ctx, {
    x: opts.x === undefined ? 960 : opts.x, y: opts.y === undefined ? 760 : opts.y,
    scale: opts.scale === undefined ? 2 : opts.scale, rot: o.rot || (opts.dir === -1 ? Math.PI : 0),
    species: o.species || 'argentine', alpha: opts.alpha === undefined ? 1 : opts.alpha, shadow: opts.shadow,
  });
}

function group(ctx, opts, count, layout, o = {}) {
  const t = opts.t === undefined ? 1 : opts.t;
  const baseX = opts.x === undefined ? 960 : opts.x;
  const gy = opts.groundY === undefined ? 800 : opts.groundY;
  const scale = opts.scale === undefined ? 1.5 : opts.scale;
  for (let i = 0; i < count; i++) {
    const L = layout(i, count);
    const a = new FinalAnt({ seed: (opts.seed || 1) * 31 + i, variant: o.variant || 'argentine', caste: o.caste || 'worker' });
    a.draw(ctx, {
      x: baseX + L.x * (opts.spread || 1), groundY: gy + (L.dy || 0),
      scale: scale * (L.s || 1), dir: L.dir === undefined ? 1 : L.dir,
      t: t + i * 0.37, dist: (opts.dist || 90) + i * 47 * (L.dir || 1), species: o.species || o.variant || 'argentine',
      caste: o.caste || 'worker', pose: L.pose || o.pose || {}, carry: L.carry || o.carry,
      alpha: (opts.alpha === undefined ? 1 : opts.alpha) * (L.a === undefined ? 1 : L.a), shadow: opts.shadow,
      missingLegs: L.missingLegs,
    });
  }
}

// --- characters (20) ---
const charDefs = [
  ['f.character.ant.argentine.worker', 'Argentine ant worker', 'Rust-brown worker, six legs, clear silhouette', { variant: 'argentine' }],
  ['f.character.ant.argentine.queen', 'Argentine ant queen', 'Larger gaster and wing scars, colony founder', { variant: 'queen', caste: 'queen' }],
  ['f.character.ant.argentine.male', 'Argentine ant male', 'Slim winged male, small head', { variant: 'male', caste: 'male' }],
  ['f.character.ant.argentine.major', 'Argentine ant major worker', 'Bigger head and mandibles, still a worker', { variant: 'argentine', caste: 'major' }],
  ['f.character.ant.argentine.callow', 'Argentine ant callow worker', 'Paler newly emerged worker', { variant: 'argentine', pale: true }],
  ['f.character.ant.argentine.carrier', 'Argentine ant carrier', 'Worker gripping a husk in its mandibles', { variant: 'argentine', carry: 'husk' }],
  ['f.character.ant.argentine.fighter', 'Argentine ant fighter', 'Worker with open mandibles and low stance', { variant: 'argentine', pose: { fight: 1, brace: 0.85, mandible: 0.95 } }],
  ['f.character.ant.argentine.raft', 'Argentine ant raft worker', 'Worker linking legs to form a living raft', { variant: 'argentine', pose: { brace: 1, fight: 0, antennaFar: { base: 0.4, fun: -0.2, curl: -0.6 }, antennaNear: { base: 0.6, fun: 0.5, curl: -0.8 } } }],
  ['f.character.ant.argentine.injured', 'Injured Argentine worker', 'Worker missing three legs, dragging forward', { variant: 'argentine', missingLegs: ['near0', 'far1', 'near2'], pose: { pitch: 0.08, crouch: 4 } }],
  ['f.character.ant.argentine.fallen', 'Fallen Argentine worker', 'Dead worker with curled legs and clear body segments', { fallen: true, species: 'argentine' }],
  ['f.character.ant.native.worker', 'Native garden ant worker', 'Dark slim native ant worker', { variant: 'native' }],
  ['f.character.ant.native.queen', 'Native garden ant queen', 'Native queen with broad gaster', { variant: 'native', caste: 'queen' }],
  ['f.character.ant.native.major', 'Native garden ant major', 'Native worker with enlarged head', { variant: 'native', caste: 'major' }],
  ['f.character.ant.native.fallen', 'Fallen native worker', 'Dead native worker, curled legs', { fallen: true, species: 'native' }],
  ['f.character.ant.harvester.worker', 'Harvester ant worker', 'Reddish seed-harvester worker', { variant: 'harvester' }],
  ['f.character.ant.harvester.queen', 'Harvester ant queen', 'Large reddish harvester queen', { variant: 'harvester', caste: 'queen' }],
  ['f.character.ant.harvester.fallen', 'Fallen harvester worker', 'Dead harvester worker on dry ground', { fallen: true, species: 'harvester' }],
  ['f.character.ant.queen.winged', 'Winged queen', 'Queen with transparent folded wings', { variant: 'queen', caste: 'queen', pose: { wings: true } }],
  ['f.character.ant.argentine.rear', 'Rearing worker', 'Worker raised on hind legs, antennae forward', { variant: 'argentine', pose: { rear: 0.9, mandible: 0.8, fight: 0.5 } }],
  ['f.character.ant.argentine.braced', 'Braced worker', 'Worker planted low against the line', { variant: 'argentine', pose: { brace: 1, crouch: 3 } }],
];
for (const [id, name, desc, o] of charDefs) {
  defineAsset({
    id, type: 'character', name, description: desc, settings,
    example: `drawAsset(ctx, '${id}', exampleOpts)`, exampleOpts: { ...E },
    render(ctx, opts = {}) {
      if (o.fallen) return fallen(ctx, { ...E, ...opts }, { species: o.species, rot: 0.2 });
      if (o.pale) {
        ctx.save(); ctx.filter = 'brightness(0.2)';
        // pale callow: draw with reduced contrast and cream overlay
        const a = new FinalAnt({ seed: (opts.seed || 3) + 70, variant: 'argentine' });
        a.draw(ctx, { x: opts.x ?? 960, groundY: opts.groundY ?? 830, scale: opts.scale ?? 2.4, dir: opts.dir ?? 1, t: opts.t ?? 1, dist: opts.dist ?? 160, species: 'argentine', pose: o.pose || {} });
        ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(255,225,180,0.18)'; ctx.fillRect(0, 0, 1920, 1080); ctx.restore();
        return;
      }
      oneAnt(ctx, { ...E, ...opts }, o);
    },
  });
}

// --- actions (20) ---
const actDefs = [
  ['f.action.ant.walk', 'Worker walk cycle', 'Single worker in tripod walking gait'],
  ['f.action.ant.run', 'Worker run cycle', 'Faster stride and lower body'],
  ['f.action.ant.march', 'Marching file', 'Five workers in a moving file'],
  ['f.action.ant.meet', 'Antennae meet', 'Two workers facing, antennae touching'],
  ['f.action.ant.fight', 'Worker duel', 'Two workers clinched with open mandibles'],
  ['f.action.ant.rear', 'Rearing display', 'Two workers rearing and swiping'],
  ['f.action.ant.brace', 'Brace at line', 'Two opposing lines of braced workers'],
  ['f.action.ant.swarm', 'Swarm', 'Nine workers across three depth planes, clear spacing'],
  ['f.action.ant.column', 'Marching column', 'Seven workers marching in staggered column'],
  ['f.action.ant.frontline', 'Front line clash', 'Two lines with hero pair in centre'],
  ['f.action.ant.raft', 'Raft ring', 'Workers linked in a floating ring with queens inside'],
  ['f.action.ant.forage', 'Foraging workers', 'Four workers searching with probing antennae'],
  ['f.action.ant.carry', 'Carrying husk', 'Worker carrying a seed husk'],
  ['f.action.ant.carryDead', 'Corpse carrier', 'Worker carrying a fallen nestmate'],
  ['f.action.ant.drag', 'Dragging prey', 'Two workers dragging a larger item'],
  ['f.action.ant.climb', 'Climbing workers', 'Workers climbing a vertical surface'],
  ['f.action.ant.graze', 'Grooming and feeding', 'Workers gathered at a food drop'],
  ['f.action.ant.overrun', 'Overrunning native ground', 'Argentine workers advancing past native workers'],
  ['f.action.ant.contagionTrail', 'Contagion trail', 'Workers moving along a shared trail'],
  ['f.action.ant.guard', 'Guarding aphids', 'Workers standing over aphids'],
];
for (const [id, name, desc] of actDefs) {
  defineAsset({
    id, type: 'action', name, description: desc, settings,
    example: `drawAsset(ctx, '${id}', exampleOpts)`, exampleOpts: { ...E, scale: 1.5, groundY: 800 },
    render(ctx, opts = {}) {
      const t = opts.t ?? 1, x = opts.x ?? 960, gy = opts.groundY ?? 800, sc = opts.scale ?? 1.5, sd = opts.seed ?? 4;
      const kind = id.split('.').pop();
      if (kind === 'walk') return oneAnt(ctx, { ...opts, scale: sc, groundY: gy }, {});
      if (kind === 'run') return oneAnt(ctx, { ...opts, dist: (opts.dist ?? 160) * 1.8 }, { pose: { crouch: 3, lift: 15 } });
      if (kind === 'march') return group(ctx, { ...opts, spread: 190, groundY: gy }, 5, (i) => ({ x: (i - 2) * 170, dir: 1, s: 1 - i * 0.03 }), {});
      if (kind === 'meet') return group(ctx, { ...opts, spread: 66, groundY: gy }, 2, (i) => ({ x: i ? 62 : -62, dir: i ? -1 : 1, pose: { antennaNear: { base: 0.85, fun: 0.1, curl: -0.35 }, mandible: 0.12 } }), {});
      if (kind === 'fight') return group(ctx, { ...opts, spread: 62, groundY: gy }, 2, (i) => ({ x: i ? 58 : -58, dir: i ? -1 : 1, pose: { fight: 1, brace: 0.8, mandible: 0.9, pitch: i ? -0.07 : 0.07 } }), {});
      if (kind === 'rear') return group(ctx, { ...opts, spread: 72, groundY: gy }, 2, (i) => ({ x: i ? 70 : -70, dir: i ? -1 : 1, pose: { rear: 0.85 + 0.1 * Math.sin(t * 6 + i), mandible: 0.8, fight: 0.6 } }), {});
      if (kind === 'brace') return group(ctx, { ...opts, spread: 64, groundY: gy }, 6, (i) => { const left = i < 3; return { x: (left ? -1 : 1) * (80 + (i % 3) * 74), dir: left ? 1 : -1, s: 0.95, pose: { brace: 1, crouch: 3, mandible: 0.35 } }; }, {});
      if (kind === 'swarm') return group(ctx, { ...opts, spread: 1 }, 9, (i) => ({ x: (i % 5 - 2) * 180 + (i > 4 ? 70 : 0), dy: i > 4 ? -50 : 26, dir: i % 2 ? -1 : 1, s: i > 4 ? 1.0 : 0.82, a: i > 4 ? 0.9 : 1 }), {});
      if (kind === 'column') return group(ctx, { ...opts, spread: 1 }, 7, (i) => ({ x: (i - 3) * 150, dy: (i % 2) * 24, dir: 1, s: 1.12 - (i % 3) * 0.08 }), {});
      if (kind === 'frontline') return group(ctx, { ...opts, spread: 1 }, 8, (i) => { const left = i < 4; return { x: (left ? -1 : 1) * (72 + (i % 4) * 112), dy: (i % 2) * -36, dir: left ? 1 : -1, s: i % 4 === 0 ? 1.12 : 0.9, pose: { brace: 0.9, fight: 0.7, mandible: 0.75 } }; }, {});
      if (kind === 'raft') {
        // ring of workers around queens on water
        const cx = x, cy = gy - 40;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU, rx = 250, ry = 150;
          const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
          const ant = new FinalAnt({ seed: sd * 13 + i });
          ant.draw(ctx, { x: px, y: py, groundY: py + 24, scale: sc * 1.05, dir: Math.cos(a) > 0 ? 1 : -1, t: t + i * 0.2, dist: i * 9, pose: { brace: 0.9, antennaNear: { base: 0.55, fun: 0.4, curl: -0.8 }, antennaFar: { base: 0.5, fun: -0.3, curl: -0.6 } } });
        }
        for (let i = 0; i < 3; i++) {
          const ant = new FinalAnt({ seed: sd * 17 + i, variant: 'queen', caste: 'queen' });
          ant.draw(ctx, { x: cx - 110 + i * 110, groundY: cy + 20, scale: sc * 1.35, dir: i % 2 ? -1 : 1, t: t + i * 0.5, dist: i * 20, species: 'queen', caste: 'queen', pose: { antennaNear: { base: 0.8, fun: 0.2, curl: -0.5 } } });
        }
        return;
      }
      if (kind === 'forage') return group(ctx, { ...opts, spread: 1 }, 4, (i) => ({ x: (i - 1.5) * 230, dy: (i % 2) * 30, dir: i % 2 ? -1 : 1, s: 1.05, pose: { antennaNear: { base: 0.65 + 0.2 * Math.sin(t * 3 + i), fun: 0.45, curl: -0.9 }, antennaFar: { base: 0.8, fun: -0.2, curl: -0.7 } } }), {});
      if (kind === 'carry') return oneAnt(ctx, { ...opts, scale: sc, groundY: gy }, { carry: 'husk' });
      if (kind === 'carryDead') return oneAnt(ctx, { ...opts, scale: sc, groundY: gy }, { carry: 'dead' });
      if (kind === 'drag') return group(ctx, { ...opts, spread: 1 }, 2, (i) => ({ x: -80 + i * 74, dir: 1, s: 1.06, pose: { brace: 0.6, mandible: 0.8 } }), { carry: 'husk' });
      if (kind === 'climb') return group(ctx, { ...opts, spread: 1 }, 3, (i) => ({ x: -120 + i * 120, dy: -i * 70, dir: i % 2 ? -1 : 1, s: 1.0, pose: { pitch: -0.8, brace: 0.5, antennaNear: { base: 0.4, fun: 0.6, curl: -0.7 } } }), {});
      if (kind === 'graze') return group(ctx, { ...opts, spread: 1 }, 4, (i) => ({ x: -130 + i * 88, dy: (i % 2) * 18, dir: i < 2 ? 1 : -1, s: 0.95, pose: { crouch: 4, antennaNear: { base: 0.35, fun: -0.3, curl: -0.9 } } }), {});
      if (kind === 'overrun') return group(ctx, { ...opts, spread: 1 }, 6, (i) => ({ x: (i - 2.5) * 130, dy: (i % 2) * 26, dir: i < 4 ? 1 : -1, variant: i < 4 ? 'argentine' : 'native', s: i < 4 ? 1.05 : 0.86, pose: i < 4 ? { brace: 0.4 } : {} }), {});
      if (kind === 'contagionTrail') return group(ctx, { ...opts, spread: 1 }, 6, (i) => ({ x: (i - 2.5) * 128, dy: Math.sin(i * 0.9) * 44, dir: 1, s: 1.02, a: 0.95 }), {});
      if (kind === 'guard') return group(ctx, { ...opts, spread: 1 }, 3, (i) => ({ x: (i - 1) * 160, dir: i === 0 ? 1 : -1, s: 1.0, pose: { brace: 0.5, antennaNear: { base: 0.7, fun: 0.3, curl: -0.7 } } }), {});
    },
  });
}

// --- other creatures (14) ---
function drawLizard(ctx, o = {}) {
  const s = o.scale ?? 1;
  const t = o.t ?? 0;
  const weak = o.weak || 0;
  const juv = !!o.juvenile;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 760); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  // contact shadow
  ctx.fillStyle = 'rgba(8,12,8,0.34)'; ctx.beginPath(); ctx.ellipse(0, 76, 290, 44, 0, 0, TAU); ctx.fill();
  const skin = juv ? '#B3986C' : '#9A8862';
  const skinDark = '#5E5338';
  const skinLight = '#D6C295';
  // tail (tapering, banded, curves behind)
  ctx.save(); ctx.translate(-170, -4); ctx.rotate(0.12 + Math.sin(t * 1.2) * 0.025);
  for (let i = 0; i < 12; i++) {
    const x = -i * 34, w = 42 * (1 - i / 15), y = Math.sin(i * 0.55) * 22 - weak * i * 4;
    const g = ctx.createLinearGradient(x, y - w, x, y + w);
    g.addColorStop(0, i % 2 ? skinLight : skin); g.addColorStop(0.5, i % 2 ? skin : skinDark); g.addColorStop(1, '#463D2A');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 28, w, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(28,22,14,0.55)'; ctx.lineWidth = 3; ctx.stroke();
    // keeled scale marks
    ctx.strokeStyle = 'rgba(255,238,200,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 6, y - w * 0.35); ctx.lineTo(x + 10, y - w * 0.15); ctx.stroke();
  }
  ctx.restore();
  // far legs
  const leg = (hx, hy, fx, fy, far) => {
    const g = ctx.createLinearGradient(hx, hy, fx, fy);
    g.addColorStop(0, far ? skinDark : skin); g.addColorStop(1, far ? '#3E3525' : '#7A6B4A');
    ctx.strokeStyle = g; ctx.lineWidth = far ? 18 : 22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const kx = (hx + fx) / 2 + 34, ky = (hy + fy) / 2 - 28;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    // toes with claws
    ctx.strokeStyle = far ? '#342C1E' : '#5D5036'; ctx.lineWidth = 7;
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + k * 14 + 10, fy + 14 + Math.abs(k) * -2); ctx.stroke(); }
  };
  leg(60, 20, 150, 54, true); leg(-100, 18, -58, 54, true);
  // body: broad flattened torso with dorsal fringe
  const bg = ctx.createLinearGradient(0, -90, 0, 64);
  bg.addColorStop(0, skinLight); bg.addColorStop(0.42, skin); bg.addColorStop(1, '#66583C');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-220, -8); ctx.bezierCurveTo(-170, -66, -50, -86, 70, -72); ctx.bezierCurveTo(130, -66, 172, -52, 192, -24);
  ctx.bezierCurveTo(216, 10, 180, 46, 106, 54); ctx.bezierCurveTo(30, 66, -90, 56, -176, 30);
  ctx.bezierCurveTo(-212, 18, -230, 2, -220, -8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#332B1C'; ctx.lineWidth = 5; ctx.stroke();
  // dorsal spots and keeled scales
  ctx.save(); ctx.clip();
  const rng = makeRng('lizard-skin');
  for (let i = 0; i < 24; i++) {
    const px = rng.range(-190, 170), py = rng.range(-62, 40);
    ctx.fillStyle = rgba(i % 3 === 0 ? '#4D422D' : '#E2CDA3', rng.range(0.28, 0.55));
    ctx.beginPath(); ctx.ellipse(px, py, rng.range(8, 22), rng.range(5, 13), rng.range(-0.4, 0.4), 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 18; i++) { const px = -190 + i * 22, py = -52 + Math.sin(i * 1.8) * 30; ctx.strokeStyle = rgba('#3A3020', 0.32); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 5, py + 12); ctx.stroke(); }
  ctx.restore();
  // dorsal fringe of keeled scales along flank
  ctx.strokeStyle = rgba('#4A3E29', 0.65); ctx.lineWidth = 3;
  for (let i = 0; i < 11; i++) { const px = -180 + i * 32, py = 34 + Math.sin(i * 0.7) * 10 + weak * 10; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 5, py + 16); ctx.stroke(); }
  // near legs
  leg(84, 22, 186, 62, false); leg(-116, 22, -92, 62, false);
  // neck + head (triangular crown with horns)
  ctx.save(); ctx.translate(188, -20 - weak * 12); ctx.rotate(0.1 + weak * 0.22);
  const hg = ctx.createLinearGradient(-10, -60, 80, 52);
  hg.addColorStop(0, skinLight); hg.addColorStop(0.55, skin); hg.addColorStop(1, skinDark);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-22, -24); ctx.bezierCurveTo(10, -62, 74, -66, 122, -32);
  ctx.bezierCurveTo(148, -16, 146, 10, 120, 26); ctx.bezierCurveTo(80, 48, 10, 40, -22, 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#332B1C'; ctx.lineWidth = 5; ctx.stroke();
  // crown horns (four occipital + temporal spikes)
  for (const [hx, hy, tx, ty, w] of [[6, -48, -2, -88, 15], [28, -58, 30, -102, 16], [56, -58, 68, -94, 14], [82, -50, 102, -78, 12]]) {
    ctx.fillStyle = '#8B7A56'; ctx.beginPath(); ctx.moveTo(hx - w / 2, hy); ctx.quadraticCurveTo(hx - 2, (hy + ty) / 2, tx, ty); ctx.quadraticCurveTo(hx + w, (hy + ty) / 2, hx + w / 2, hy); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#332B1C'; ctx.lineWidth = 4; ctx.stroke();
  }
  // cheek scale spikes
  for (const [sx, sy, ex, ey] of [[16, 6, 2, 30], [38, 20, 28, 44], [66, 26, 62, 50]]) { ctx.fillStyle = '#7D6D4C'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(sx + 12, sy + 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#332B1C'; ctx.lineWidth = 3; ctx.stroke(); }
  // mouth line
  ctx.strokeStyle = '#2F271A'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(140, 8); ctx.quadraticCurveTo(80, 20, 20, 14); ctx.stroke();
  // eye (alert, round, dark with gold iris)
  ctx.fillStyle = '#2A2417'; ctx.beginPath(); ctx.ellipse(82, -18, 16, 13, -0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#D6A84C'; ctx.beginPath(); ctx.arc(82, -18, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = '#120E08'; ctx.beginPath(); ctx.ellipse(84, -18, 4, 7, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,240,0.85)'; ctx.beginPath(); ctx.arc(78, -23, 3, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3A3020'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(82, -18, 19, 16, -0.2, Math.PI * 0.95, Math.PI * 1.75); ctx.stroke();
  // nostril
  ctx.fillStyle = '#322A1B'; ctx.beginPath(); ctx.ellipse(130, -10, 3.6, 2.5, 0.2, 0, TAU); ctx.fill();
  ctx.restore();
  // pale belly line
  ctx.strokeStyle = 'rgba(236,216,170,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(130, 46); ctx.quadraticCurveTo(20, 62, -150, 40); ctx.stroke();
  ctx.restore();
}

function drawLadybird(ctx, o = {}) {
  const s = o.scale ?? 1.6, t = o.t ?? 0;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 700); ctx.scale(s * (o.dir === -1 ? -1 : 1), s); ctx.rotate(o.rot || 0);
  ctx.fillStyle = 'rgba(8,12,8,0.3)'; ctx.beginPath(); ctx.ellipse(0, 46, 86, 20, 0, 0, TAU); ctx.fill();
  // legs
  ctx.strokeStyle = '#1F1712'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const bx = -42 + (i % 3) * 38, by = 24 - (i > 2 ? 8 : 0); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 16, by + 20 + (i % 2) * 6); ctx.lineTo(bx + 26, by + 34); ctx.stroke(); }
  // head
  ctx.fillStyle = '#221A16'; ctx.beginPath(); ctx.ellipse(70, 8, 26, 24, 0.1, 0, TAU); ctx.fill();
  ctx.fillStyle = '#F2E5CF'; ctx.beginPath(); ctx.ellipse(64, 2, 8, 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#120C09'; ctx.beginPath(); ctx.arc(68, 4, 4, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#241A14'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(84, -8); ctx.quadraticCurveTo(110, -24, 120, -10); ctx.stroke();
  // shell
  const sg = ctx.createRadialGradient(-26, -32, 8, 0, 0, 100);
  sg.addColorStop(0, '#F06A44'); sg.addColorStop(0.45, '#D84028'); sg.addColorStop(1, '#7D1D16');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(-8, 4, 84, 66, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#39120D'; ctx.lineWidth = 5; ctx.stroke();
  // wing split line
  ctx.strokeStyle = '#2B0F0B'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(38, -54); ctx.quadraticCurveTo(62, 4, 38, 60); ctx.stroke();
  // spots
  const spots = [[-40, -30, 15], [-22, 12, 17], [-58, 22, 13], [8, -38, 12], [10, 34, 12], [-62, -4, 10], [-6, -4, 10]];
  for (const [x, y, r] of spots) { ctx.fillStyle = '#1B1310'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,235,200,0.34)'; ctx.beginPath(); ctx.ellipse(-38, -36, 26, 12, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawAphid(ctx, o = {}) {
  const s = o.scale ?? 1.4, t = o.t ?? 0, winged = !!o.winged;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 700); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  ctx.fillStyle = 'rgba(8,14,8,0.26)'; ctx.beginPath(); ctx.ellipse(0, 42, 58, 14, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6B8E4E'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const bx = -34 + (i % 3) * 28, by = 20; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 16, by + 24); ctx.lineTo(bx + 8, by + 40); ctx.stroke(); }
  // pear-shaped body
  const bg = ctx.createRadialGradient(-18, -24, 4, 0, 0, 70);
  bg.addColorStop(0, '#D6EBA6'); bg.addColorStop(0.55, '#9FC67A'); bg.addColorStop(1, '#5D8A4C');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(-4, 0, 62, 44, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3C5E32'; ctx.lineWidth = 4; ctx.stroke();
  // segmentation hints
  for (let i = 0; i < 4; i++) { ctx.strokeStyle = rgba('#3C5E32', 0.32); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-18 - i * 8, 0, 40 - i * 2, -0.9, 0.9); ctx.stroke(); }
  // head
  ctx.fillStyle = '#A9CC80'; ctx.beginPath(); ctx.ellipse(54, 0, 26, 22, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3C5E32'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#201A12'; ctx.beginPath(); ctx.arc(68, -4, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,240,0.8)'; ctx.beginPath(); ctx.arc(66.5, -6, 1.6, 0, TAU); ctx.fill();
  // antennae
  ctx.strokeStyle = '#50753F'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(70, -12); ctx.quadraticCurveTo(96, -38, 112, -30 + Math.sin(t * 2) * 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(62, -18); ctx.quadraticCurveTo(80, -48, 100, -44); ctx.stroke();
  // cornicles (twin tailpipes)
  ctx.strokeStyle = '#5D7F45'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-48, -8); ctx.lineTo(-76, -24); ctx.moveTo(-50, 4); ctx.lineTo(-78, 2); ctx.stroke();
  // honeydew droplet
  if (o.honeydew) { const g = ctx.createRadialGradient(-88, 22, 2, -84, 26, 14); g.addColorStop(0, 'rgba(255,250,210,0.95)'); g.addColorStop(1, 'rgba(220,190,90,0.6)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-84, 26, 13, 10, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba('#8A6A22', 0.5); ctx.lineWidth = 2; ctx.stroke(); }
  if (winged) {
    ctx.fillStyle = 'rgba(230,248,244,0.5)'; ctx.strokeStyle = 'rgba(60,90,70,0.5)'; ctx.lineWidth = 3;
    for (const [rx, ry, rot] of [[-30, -52, -0.35], [8, -46, 0.18]]) { ctx.beginPath(); ctx.ellipse(rx, ry, 68, 22, rot, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(60,90,70,0.3)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-68, -38); ctx.lineTo(18, -66); ctx.stroke();
  }
  ctx.restore();
}

function drawSpider(ctx, o = {}) {
  const s = o.scale ?? 1.6, t = o.t ?? 0;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 700); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  ctx.fillStyle = 'rgba(8,10,8,0.3)'; ctx.beginPath(); ctx.ellipse(0, 50, 100, 22, 0, 0, TAU); ctx.fill();
  // 8 jointed legs
  const legs = [[-28, -8, 60, -58, 118, 24], [-24, 0, 72, -32, 132, 52], [-18, 8, 64, 8, 120, 76], [-12, 14, 50, 34, 88, 96], [16, -8, 74, -72, 132, -8], [18, 0, 90, -42, 148, 34], [18, 8, 84, 0, 140, 66], [14, 14, 66, 30, 108, 90]];
  for (const [hx, hy, kx, ky, fx, fy] of legs) {
    const sw = Math.sin(t * 2 + hx * 0.1) * 4;
    ctx.strokeStyle = '#3A2A1E'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky + sw); ctx.lineTo(fx, fy + sw * 0.5); ctx.stroke();
    ctx.strokeStyle = rgba('#D9B78A', 0.4); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky + sw); ctx.stroke();
    ctx.fillStyle = '#2A1C14'; ctx.beginPath(); ctx.arc(kx, ky + sw, 5, 0, TAU); ctx.fill();
  }
  // abdomen
  const ag = ctx.createRadialGradient(-10, -16, 6, -30, 4, 80);
  ag.addColorStop(0, '#6B4A35'); ag.addColorStop(0.55, '#3F2C20'); ag.addColorStop(1, '#1C130E');
  ctx.fillStyle = ag; ctx.beginPath(); ctx.ellipse(-34, 2, 64, 54, -0.08, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#160F0B'; ctx.lineWidth = 5; ctx.stroke();
  // hourglass/banding mark
  ctx.fillStyle = 'rgba(210,150,90,0.55)'; ctx.beginPath(); ctx.ellipse(-38, -4, 22, 9, 0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(-38, 12, 14, 6, -0.2, 0, TAU); ctx.fill();
  // cephalothorax
  ctx.fillStyle = '#4B3426'; ctx.beginPath(); ctx.ellipse(30, 6, 34, 28, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#160F0B'; ctx.lineWidth = 5; ctx.stroke();
  // eyes
  for (const [x, y, r] of [[48, -4, 6], [54, 4, 5], [42, 8, 4], [50, -12, 4]]) { ctx.fillStyle = '#0A0806'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,245,220,0.85)'; ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, r * 0.36, 0, TAU); ctx.fill(); }
  // pedipalps
  ctx.strokeStyle = '#4B3426'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(52, 14); ctx.lineTo(72, 28); ctx.lineTo(68, 40); ctx.stroke();
  ctx.restore();
}

function drawBeetle(ctx, o = {}) {
  const s = o.scale ?? 1.6, t = o.t ?? 0;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 700); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  ctx.fillStyle = 'rgba(8,10,8,0.32)'; ctx.beginPath(); ctx.ellipse(0, 42, 86, 18, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1B1510'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const bx = -40 + (i % 3) * 36, by = 22; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 20, by + 18); ctx.lineTo(bx + 28, by + 36); ctx.stroke(); }
  // head
  ctx.fillStyle = '#2E241C'; ctx.beginPath(); ctx.ellipse(76, 4, 26, 22, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#110C09'; ctx.lineWidth = 4; ctx.stroke();
  // antennae
  ctx.strokeStyle = '#2E241C'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(92, -6); ctx.quadraticCurveTo(122, -24, 136, -10); ctx.stroke(); ctx.beginPath(); ctx.moveTo(94, 10); ctx.quadraticCurveTo(126, 12, 134, 28); ctx.stroke();
  // elytra
  const eg = ctx.createLinearGradient(-70, -50, 40, 60);
  eg.addColorStop(0, '#5D6E4E'); eg.addColorStop(0.35, '#2F4A3A'); eg.addColorStop(0.7, '#1E322C'); eg.addColorStop(1, '#0E1B18');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(-8, 0, 92, 62, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0D1412'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(10,18,15,0.75)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(72, 0); ctx.lineTo(-96, 0); ctx.stroke();
  // striae
  ctx.strokeStyle = rgba('#C9D9B8', 0.24); ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { const yy = -42 + i * 20; ctx.beginPath(); ctx.moveTo(52, yy * 0.4); ctx.quadraticCurveTo(-20, yy, -88, yy * 0.3); ctx.stroke(); }
  ctx.fillStyle = rgba('#DDF0CC', 0.3); ctx.beginPath(); ctx.ellipse(-30, -34, 34, 12, -0.2, 0, TAU); ctx.fill();
  // pronotum
  ctx.fillStyle = '#31443A'; ctx.beginPath(); ctx.ellipse(52, 2, 34, 38, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0D1412'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = 'rgba(8,12,10,0.75)'; ctx.beginPath(); ctx.arc(96, -2, 5, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawCentipede(ctx, o = {}) {
  const s = o.scale ?? 1.2, t = o.t ?? 0;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 720); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  ctx.fillStyle = 'rgba(8,10,8,0.25)'; ctx.beginPath(); ctx.ellipse(-20, 40, 260, 24, 0, 0, TAU); ctx.fill();
  const n = 18;
  for (let i = n - 1; i >= 0; i--) {
    const x = 230 - i * 30, y = Math.sin(i * 0.6 + t * 2) * 26;
    // legs two per segment
    ctx.strokeStyle = '#C58A4D'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y + side * 20); ctx.lineTo(x - 10, y + side * 44); ctx.lineTo(x + 8, y + side * 62); ctx.stroke(); }
    const g = ctx.createLinearGradient(x, y - 28, x, y + 28);
    g.addColorStop(0, '#D9A25F'); g.addColorStop(0.5, '#B06B3A'); g.addColorStop(1, '#69361F');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 21, 28, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3C1F10'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.strokeStyle = rgba('#FFE0B0', 0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 17, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
  }
  // head with long antennae and forcipules
  const hx = 246, hy = Math.sin((n - 1) * 0.6 + t * 2) * 26;
  ctx.fillStyle = '#8B4A2A'; ctx.beginPath(); ctx.ellipse(hx, hy, 26, 22, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3C1F10'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#6E3A20'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(hx + 18, hy - 12); ctx.bezierCurveTo(hx + 62, hy - 48, hx + 110, hy - 40, hx + 128, hy - 22); ctx.stroke(); ctx.beginPath(); ctx.moveTo(hx + 20, hy + 10); ctx.bezierCurveTo(hx + 62, hy + 44, hx + 108, hy + 40, hx + 130, hy + 22); ctx.stroke();
  ctx.strokeStyle = '#F0D9A6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx + 20, hy + 2); ctx.quadraticCurveTo(hx + 38, hy + 8, hx + 46, hy + 22); ctx.stroke();
  ctx.fillStyle = '#140D08'; ctx.beginPath(); ctx.arc(hx + 10, hy - 6, 5, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawCaterpillar(ctx, o = {}) {
  const s = o.scale ?? 1.4, t = o.t ?? 0;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 720); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  ctx.fillStyle = 'rgba(8,12,8,0.26)'; ctx.beginPath(); ctx.ellipse(-10, 46, 150, 20, 0, 0, TAU); ctx.fill();
  const n = 12;
  for (let i = n - 1; i >= 0; i--) {
    const x = -150 + i * 28, y = Math.sin(i * 0.8 + t * 2.4) * 10 - (1 - Math.sin(i / n * Math.PI)) * 8;
    // prolegs
    if (i > 1 && i < n - 1) { ctx.strokeStyle = '#5B7A47'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x + 4, y + 42); ctx.stroke(); ctx.fillStyle = '#3F5D34'; ctx.beginPath(); ctx.ellipse(x + 6, y + 44, 10, 6, 0, 0, TAU); ctx.fill(); }
    // segment body
    const g = ctx.createRadialGradient(x - 6, y - 12, 2, x, y, 32);
    g.addColorStop(0, '#BFD48B'); g.addColorStop(0.55, '#7FA35E'); g.addColorStop(1, '#3F6238');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 21, 25, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2F4A2B'; ctx.lineWidth = 3.5; ctx.stroke();
    // pale stripe and dark band
    ctx.strokeStyle = rgba('#F0E6A6', 0.6); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 19, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.fillStyle = rgba('#2F4A2B', 0.55); ctx.beginPath(); ctx.arc(x + (i % 2 ? 6 : -4), y - 6, 4, 0, TAU); ctx.fill();
    // setae
    ctx.strokeStyle = rgba('#3A522F', 0.65); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y - 24); ctx.lineTo(x - 8, y - 34); ctx.stroke();
  }
  // head capsule
  ctx.fillStyle = '#4F6E3D'; ctx.beginPath(); ctx.ellipse(182, 2 + Math.sin(t * 2.4) * 4, 30, 28, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#25391F'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#F1E3B4'; ctx.beginPath(); ctx.arc(192, -6, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#17110A'; ctx.beginPath(); ctx.arc(194, -6, 3, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#25391F'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(188, 10, 10, 0.2, Math.PI * 0.8); ctx.stroke();
  ctx.restore();
}

function drawWasp(ctx, o = {}) {
  const s = o.scale ?? 1.5, t = o.t ?? 0;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 620); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  // wings
  ctx.fillStyle = 'rgba(224,244,238,0.46)'; ctx.strokeStyle = 'rgba(34,54,48,0.62)'; ctx.lineWidth = 4;
  for (const [rot, rx, ry] of [[-0.5, 96, 32], [-0.05, 86, 27]]) {
    ctx.save(); ctx.translate(-12, -16); ctx.rotate(rot + Math.sin(t * 14) * 0.05);
    ctx.beginPath(); ctx.ellipse(-rx * 0.55, 0, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(34,54,48,0.34)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-rx * 1.35, 0); ctx.stroke(); ctx.strokeStyle = 'rgba(34,54,48,0.62)'; ctx.lineWidth = 4; ctx.restore();
  }
  // legs
  ctx.strokeStyle = '#292018'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const bx = -10 + (i % 3) * 34, by = 18; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + (i < 3 ? 16 : -8), by + 34); ctx.lineTo(bx + (i < 3 ? 28 : -22), by + 62); ctx.stroke(); }
  // abdomen with bands
  ctx.save(); ctx.translate(-88, 8); ctx.rotate(0.18);
  ctx.fillStyle = '#F0C34D'; ctx.beginPath(); ctx.ellipse(0, 0, 58, 30, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1E1710'; ctx.lineWidth = 5; ctx.stroke();
  ctx.save(); ctx.clip();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = '#201811'; ctx.beginPath(); ctx.ellipse(-40 + i * 26, 0, 8, 34, 0.15, 0, TAU); ctx.fill(); }
  ctx.restore(); ctx.restore();
  // thorax
  ctx.fillStyle = '#2B2118'; ctx.beginPath(); ctx.ellipse(-12, 4, 42, 30, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#120D09'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = 'rgba(240,195,77,0.75)'; ctx.beginPath(); ctx.ellipse(2, -4, 12, 7, 0.2, 0, TAU); ctx.fill();
  // waist
  ctx.strokeStyle = '#1E1710'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-36, 8); ctx.lineTo(-58, 12); ctx.stroke();
  // head + eyes + antennae
  ctx.fillStyle = '#2B2118'; ctx.beginPath(); ctx.ellipse(44, 0, 28, 26, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#120D09'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#D9A62E'; ctx.beginPath(); ctx.ellipse(54, -8, 11, 15, 0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(54, 12, 10, 13, -0.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1E1710'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(64, -14); ctx.quadraticCurveTo(96, -44, 128, -28 + Math.sin(t * 3) * 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(64, -6); ctx.quadraticCurveTo(92, -26, 118, -12); ctx.stroke();
  // stinger
  ctx.strokeStyle = '#18110C'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-138, 22); ctx.lineTo(-164, 32); ctx.stroke();
  ctx.restore();
}

function drawBird(ctx, o = {}) {
  const s = o.scale ?? 1.4, t = o.t ?? 0;
  ctx.save(); ctx.translate(o.x ?? 960, o.y ?? 760); ctx.scale(s * (o.dir === -1 ? -1 : 1), s);
  ctx.fillStyle = 'rgba(8,12,8,0.24)'; ctx.beginPath(); ctx.ellipse(0, 160, 140, 26, 0, 0, TAU); ctx.fill();
  // legs
  ctx.strokeStyle = '#5A4636'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6, 96); ctx.lineTo(-4, 152); ctx.moveTo(22, 96); ctx.lineTo(20, 152); ctx.stroke();
  for (const x of [-4, 20]) { ctx.lineWidth = 5; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x, 152); ctx.lineTo(x + 22 + k * 8, 162); ctx.stroke(); } }
  // tail
  ctx.fillStyle = '#6B563F'; ctx.beginPath(); ctx.moveTo(-116, -10); ctx.lineTo(-214, 34); ctx.lineTo(-196, 62); ctx.lineTo(-104, 30); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#33291F'; ctx.lineWidth = 5; ctx.stroke();
  // body
  const bg = ctx.createRadialGradient(-30, -70, 10, 0, 0, 170);
  bg.addColorStop(0, '#C5A67A'); bg.addColorStop(0.5, '#987B56'); bg.addColorStop(1, '#5D4A35');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(-12, 24, 132, 100, -0.15, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2E251C'; ctx.lineWidth = 6; ctx.stroke();
  // wing (folded, with feather layers)
  ctx.fillStyle = linear(ctx, -100, -30, 60, 100, [[0, '#8A6C4B'], [1, '#4E3C2B']]);
  ctx.beginPath(); ctx.moveTo(-90, 10); ctx.bezierCurveTo(-40, -50, 60, -36, 92, 26); ctx.bezierCurveTo(46, 70, -30, 80, -92, 58); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2B2118'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = rgba('#E9D4A8', 0.32); ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-62 + i * 26, 18 + i * 4); ctx.quadraticCurveTo(-24 + i * 20, 52, 26 + i * 12, 44); ctx.stroke(); }
  // head
  ctx.fillStyle = '#8F7352'; ctx.beginPath(); ctx.ellipse(92, -44, 66, 60, -0.1, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2E251C'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#5D4A35'; ctx.beginPath(); ctx.ellipse(128, -36, 22, 20, -0.2, 0, TAU); ctx.fill();
  // beak
  ctx.fillStyle = '#3A3128'; ctx.beginPath(); ctx.moveTo(142, -46); ctx.quadraticCurveTo(194, -36, 190, -22 + Math.sin(t * 3) * 4); ctx.quadraticCurveTo(158, -20, 138, -24); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1F1A14'; ctx.lineWidth = 4; ctx.stroke();
  // eye
  ctx.fillStyle = '#120D08'; ctx.beginPath(); ctx.arc(112, -58, 9, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,250,235,0.9)'; ctx.beginPath(); ctx.arc(109, -61, 3, 0, TAU); ctx.fill();
  // breast speckles
  ctx.fillStyle = rgba('#3E3023', 0.55); for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(58 + (i % 3) * 20, 6 + Math.floor(i / 3) * 26, 7, 5, 0.2, 0, TAU); ctx.fill(); }
  ctx.restore();
}

function drawOther(ctx, kind, opts = {}) {
  const t = opts.t ?? 1, s = opts.scale ?? 1.5, x = opts.x ?? 960, y = opts.y ?? 700;
  if (kind === 'hornedLizard') return drawLizard(ctx, { x, y, scale: s, t, dir: opts.dir, weak: opts.weak }, opts);
  if (kind === 'juvenileLizard') return drawLizard(ctx, { x, y, scale: s, t, dir: opts.dir, juvenile: true });
  if (kind === 'sparrow') return drawBird(ctx, { x, y: y - 40, scale: s, t, dir: opts.dir });
  if (kind === 'ladybird') return drawLadybird(ctx, { x, y, scale: s, t, dir: opts.dir, rot: opts.rot });
  if (kind === 'aphidWingless') return drawAphid(ctx, { x, y, scale: s, t, dir: opts.dir, honeydew: true });
  if (kind === 'aphidWinged') return drawAphid(ctx, { x, y, scale: s, t, dir: opts.dir, winged: true });
  if (kind === 'spider') return drawSpider(ctx, { x, y, scale: s, t, dir: opts.dir });
  if (kind === 'beetle') return drawBeetle(ctx, { x, y, scale: s, t, dir: opts.dir });
  if (kind === 'centipede') return drawCentipede(ctx, { x, y, scale: s, t, dir: opts.dir });
  if (kind === 'caterpillar') return drawCaterpillar(ctx, { x, y, scale: s, t, dir: opts.dir });
  if (kind === 'wasp') return drawWasp(ctx, { x, y: y - 60, scale: s, t, dir: opts.dir });
  if (kind === 'snail') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (opts.dir === -1 ? -1 : 1), s);
    ctx.fillStyle = 'rgba(8,10,8,0.25)'; ctx.beginPath(); ctx.ellipse(0, 46, 110, 18, 0, 0, TAU); ctx.fill();
    // body
    ctx.fillStyle = '#D3B57C'; ctx.beginPath(); ctx.moveTo(-112, 34); ctx.bezierCurveTo(-60, 22, -30, 24, 10, 18); ctx.bezierCurveTo(50, 12, 86, 0, 98, -22); ctx.bezierCurveTo(112, -44, 132, -44, 132, -24); ctx.bezierCurveTo(130, 10, 104, 42, 60, 50); ctx.bezierCurveTo(0, 58, -70, 52, -112, 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6C5836'; ctx.lineWidth = 5; ctx.stroke();
    // eye stalks
    ctx.strokeStyle = '#C9A96E'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(112, -34); ctx.lineTo(108, -84); ctx.moveTo(94, -36); ctx.lineTo(82, -92); ctx.stroke();
    ctx.fillStyle = '#3A2D1C'; ctx.beginPath(); ctx.arc(108, -88, 9, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(81, -96, 9, 0, TAU); ctx.fill();
    // shell spiral
    const sg = ctx.createRadialGradient(-18, -40, 6, -10, -10, 92);
    sg.addColorStop(0, '#E2B364'); sg.addColorStop(0.55, '#B77B3F'); sg.addColorStop(1, '#6C4020');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(-10, -24, 86, 70, -0.1, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3B2412'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = rgba('#4A2C14', 0.75); ctx.lineWidth = 6; ctx.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.12) { const r = 4 + a * 4.2; const px = -10 + Math.cos(a) * r, py = -24 + Math.sin(a) * r * 0.8; if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.stroke();
    ctx.restore(); return;
  }
  if (kind === 'earwig') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (opts.dir === -1 ? -1 : 1), s);
    ctx.fillStyle = 'rgba(8,10,8,0.25)'; ctx.beginPath(); ctx.ellipse(0, 40, 100, 16, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3A2A1A'; ctx.lineWidth = 6; for (let i = 0; i < 6; i++) { const bx = -50 + (i % 3) * 36; ctx.beginPath(); ctx.moveTo(bx, 18); ctx.lineTo(bx + 12, 34); ctx.lineTo(bx + 6, 48); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { const px = -78 + i * 22; const g = ctx.createLinearGradient(0, -20, 0, 22); g.addColorStop(0, '#A9713D'); g.addColorStop(1, '#5A331B'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, 0, 20, 22, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#331C0E'; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.fillStyle = '#7B4A26'; ctx.beginPath(); ctx.ellipse(76, 0, 28, 23, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#331C0E'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#3A2414'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(92, -8); ctx.quadraticCurveTo(130, -16, 138, 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(90, 10); ctx.quadraticCurveTo(126, 22, 144, 10); ctx.stroke();
    ctx.strokeStyle = '#3A2414'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(50, -12); ctx.quadraticCurveTo(84, -44, 112, -30); ctx.stroke(); ctx.beginPath(); ctx.moveTo(50, 10); ctx.quadraticCurveTo(88, 34, 118, 24); ctx.stroke();
    ctx.fillStyle = '#130C07'; ctx.beginPath(); ctx.arc(84, -4, 6, 0, TAU); ctx.fill();
    ctx.restore(); return;
  }
  if (kind === 'cricket') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (opts.dir === -1 ? -1 : 1), s);
    ctx.fillStyle = 'rgba(8,10,8,0.25)'; ctx.beginPath(); ctx.ellipse(0, 50, 110, 18, 0, 0, TAU); ctx.fill();
    // big hind legs
    ctx.strokeStyle = '#4F6B32'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const off of [-18, 18]) { ctx.beginPath(); ctx.moveTo(-36, 12 + off * 0.2); ctx.lineTo(-74, -34 + off * 0.4); ctx.lineTo(-104 + off, 52); ctx.stroke(); }
    ctx.strokeStyle = '#3C5126'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { const bx = -10 + i * 24; ctx.beginPath(); ctx.moveTo(bx, 20); ctx.lineTo(bx + 14, 46 + (i % 2) * 8); ctx.stroke(); }
    // body
    const bg = ctx.createLinearGradient(0, -30, 0, 30); bg.addColorStop(0, '#9DB962'); bg.addColorStop(0.5, '#6D8A43'); bg.addColorStop(1, '#3D5127');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(-20, 0, 82, 36, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#27351A'; ctx.lineWidth = 5; ctx.stroke();
    // wings
    ctx.strokeStyle = rgba('#2E3E20', 0.66); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-86, -18); ctx.quadraticCurveTo(-20, -32, 42, -8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-84, -6); ctx.quadraticCurveTo(-10, -10, 48, 4); ctx.stroke();
    // head + long antennae
    ctx.fillStyle = '#7D9C4E'; ctx.beginPath(); ctx.ellipse(64, -2, 30, 28, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#27351A'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#D9C57A'; ctx.beginPath(); ctx.ellipse(74, -12, 13, 15, 0.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#17110A'; ctx.beginPath(); ctx.ellipse(77, -12, 5, 9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4C6131'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(84, -22); ctx.quadraticCurveTo(150, -86, 210, -66 + Math.sin(t * 2) * 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(82, -12); ctx.quadraticCurveTo(148, -62, 194, -40); ctx.stroke();
    ctx.restore(); return;
  }
}

const creatureDefs = [
  ['f.creature.hornedLizard', 'Coastal horned lizard', 'Broad flattened lizard with crown horns, keeled scales and tapered banded tail', { kind: 'hornedLizard', scale: 1.35, y: 650 }],
  ['f.creature.hornedLizard.juvenile', 'Juvenile horned lizard', 'Smaller pale horned lizard', { kind: 'juvenileLizard', scale: 0.8, y: 700 }],
  ['f.creature.houseSparrow', 'House sparrow', 'Perched brown garden bird with folded wing and seed beak', { kind: 'sparrow', scale: 1.25, y: 620 }],
  ['f.creature.gardenSpider', 'Garden spider', 'Eight-legged hunter with banded abdomen and palps', { kind: 'spider', scale: 1.35, y: 660 }],
  ['f.creature.groundBeetle', 'Ground beetle', 'Dark metallic elytra, six legs and antennae', { kind: 'beetle', scale: 1.45, y: 680 }],
  ['f.creature.centipede', 'Garden centipede', 'Long segmented body with 18 pairs of legs and long antennae', { kind: 'centipede', scale: 1.05, y: 700 }],
  ['f.creature.ladybird', 'Seven-spot ladybird', 'Red domed beetle with black spots and pale cheeks', { kind: 'ladybird', scale: 1.55, y: 680 }],
  ['f.creature.aphid.wingless', 'Wingless aphid', 'Pear-shaped green sap feeder with cornicles', { kind: 'aphidWingless', scale: 1.4, y: 680 }],
  ['f.creature.aphid.winged', 'Winged aphid', 'Green aphid with two transparent wings', { kind: 'aphidWinged', scale: 1.35, y: 640 }],
  ['f.creature.caterpillar', 'Garden caterpillar', 'Segmented green caterpillar with prolegs and pale stripe', { kind: 'caterpillar', scale: 1.3, y: 690 }],
  ['f.creature.parasitoidWasp', 'Parasitoid wasp', 'Slender banded wasp with wings and long antennae', { kind: 'wasp', scale: 1.25, y: 600 }],
  ['f.creature.honeybee', 'Honeybee', 'Fuzzy banded bee with wings and pollen basket', { kind: 'wasp', scale: 1.0, y: 600, dir: -1 }],
  ['f.creature.gardenSnail', 'Garden snail', 'Spiral shell, eye stalks and pale body', { kind: 'snail', scale: 1.25, y: 690 }],
  ['f.creature.earwig', 'Common earwig', 'Segmented brown body with tail pincers', { kind: 'earwig', scale: 1.35, y: 690 }],
  ['f.creature.cricket', 'Garden cricket', 'Green cricket with large jumping hind legs and long antennae', { kind: 'cricket', scale: 1.25, y: 690 }],
];
for (const [id, name, desc, o] of creatureDefs) {
  defineAsset({
    id, type: 'character', name, description: desc, settings: ['x', 'y', 'scale', 't', 'dir', 'seed', 'alpha'],
    example: `drawAsset(ctx, '${id}', exampleOpts)`, exampleOpts: { ...o },
    render(ctx, opts = {}) { drawOther(ctx, o.kind, { ...o, ...opts }); },
  });
}

module.exports = { drawLizard, drawLadybird, drawAphid, drawSpider, drawBeetle, drawCentipede, drawCaterpillar, drawWasp, drawBird, drawOther, creatureDefs };
