'use strict';
// Final asset library: particles, weather and atmospheric effects. 38 named assets.
const { defineAsset } = require('../registry');
const { C, rgba, linear, roundRect, star4 } = require('../../final/theme');
const { TAU, makeRng, clamp, easeOutCubic } = require('../../final/motion');
const { rain } = require('../../final/sets');
const E = { x: 960, y: 540, w: 1480, h: 720, t: 1.2, scale: 1, count: 16 };
const S = ['x', 'y', 'w', 'h', 'scale', 't', 'count', 'alpha', 'seed'];

function glowDot(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, rgba(color, alpha)); g.addColorStop(0.42, rgba(color, alpha * 0.38)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba('#FFF9E8', alpha * 0.8); ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, TAU); ctx.fill();
}

function effect(ctx, kind, o) {
  const t = o.t ?? 0, s = o.scale ?? 1, x = o.x ?? 960, y = o.y ?? 540, w = o.w ?? 1480, h = o.h ?? 720, count = o.count ?? 16, alpha = o.alpha ?? 1;
  const seed = o.seed || kind;
  const rng = makeRng('fx' + seed);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= alpha;
  const x0 = -w / 2, y0 = -h / 2;
  if (kind === 'pollenMote' || kind === 'dustMote' || kind === 'lanternMote' || kind === 'cargoDust' || kind === 'glint' || kind === 'fallingDust') {
    const cols = kind === 'lanternMote' || kind === 'cargoDust' ? ['#FFE3A3', '#FFD08A', '#FFF0C8'] : ['#FFF0C0', '#FFE3A3', '#E4F5EA'];
    for (let i = 0; i < count; i++) {
      const bx = x0 + rng.next() * w, by = y0 + rng.next() * h, sp = rng.range(0.3, 1);
      const px = bx + Math.sin(t * 0.34 * sp + i) * 36, py = y0 + (((by - y0) - t * (kind === 'fallingDust' ? 38 : 15) * sp) % h + h) % h;
      if (kind === 'glint') { if (Math.sin(t * 2.2 + i * 1.7) > 0.1) star4(ctx, px, py, rng.range(5, 13), cols[i % cols.length], 0.45 + 0.4 * Math.abs(Math.sin(t * 2.2 + i * 1.7))); }
      else glowDot(ctx, px, py, rng.range(1.6, 4.2) * (kind === 'fallingDust' ? 0.8 : 1), cols[i % cols.length], rng.range(0.3, 0.72) * (0.55 + 0.45 * Math.sin(t * 1.2 + i)));
    }
  } else if (kind === 'dustPuff') {
    for (let i = 0; i < count; i++) {
      const px = x0 + rng.next() * w, py = y0 + h * 0.55 + rng.range(-20, 20), ph = rng.next() * 5, r = 14 + ((t * 18 + ph * 30) % 80) * 0.5;
      const a = 0.24 * (1 - ((t * 18 + ph * 30) % 80) / 80);
      ctx.fillStyle = `rgba(214,186,142,${a})`; ctx.beginPath(); ctx.arc(px + Math.sin(t * 0.7 + i) * 14, py - ((t * 8 + ph * 9) % 50), r, 0, TAU); ctx.fill();
    }
  } else if (kind === 'rainStreak') {
    ctx.save(); ctx.translate(-x, -y); ctx.scale(1 / s, 1 / s); ctx.translate(x, y);
    ctx.save(); ctx.translate(x + x0, y + y0); rain(ctx, t, count, { w, h, alpha: 0.55, seed, len: 46, width: 2.4 });
    ctx.restore(); ctx.restore();
  } else if (kind === 'splashCrown') {
    // crown splash at local origin (o.x,o.y is impact)
    ctx.translate(-x, -y);
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * 0.9 + i * Math.PI * 0.9 / 11, sp = 0.8 + (i % 3) * 0.3;
      const u = ((t * 1.6 * sp + i * 0.11) % 1);
      const px = x + Math.cos(a) * (20 + u * 150 * Math.abs(Math.cos(a))), py = y + Math.sin(a) * (26 + u * 190) + u * u * 120;
      ctx.fillStyle = rgba('#D8F4EE', 0.75 * (1 - u)); ctx.beginPath(); ctx.ellipse(px, py, 7 * (1 - u * 0.5), 12 * (1 - u * 0.4), a, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = rgba('#D8F4EE', 0.6); ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y, 96, 26, 0, Math.PI, TAU); ctx.stroke();
  } else if (kind === 'rippleRing' || kind === 'shockRing' || kind === 'contagionRing') {
    ctx.translate(-x, -y);
    const col = kind === 'contagionRing' ? C.red : kind === 'shockRing' ? C.cyan : '#D8F4EE';
    for (let i = 0; i < Math.max(3, Math.min(7, count)); i++) {
      const u = ((t * 0.5 + i / 4) % 1), r = 30 + u * 360;
      ctx.strokeStyle = rgba(col, 0.6 * (1 - u)); ctx.lineWidth = 7 * (1 - u) + 2; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.42, 0, 0, TAU); ctx.stroke();
    }
  } else if (kind === 'waterBubble') {
    for (let i = 0; i < count; i++) {
      const bx = x0 + rng.next() * w, ph = rng.next() * 6, u = ((t * 0.35 + ph) % 1);
      const px = bx + Math.sin(t * 2 + i) * 9, py = y0 + h - u * h * 0.85;
      ctx.strokeStyle = rgba('#D5F2EE', 0.62 * (1 - u * 0.5)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, 5 + rng.next() * 8, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(px - 3, py - 3, 2.4, 0, TAU); ctx.fill();
    }
  } else if (kind === 'honeydewDrop') {
    ctx.translate(-x, -y);
    const u = (t * 0.35) % 1, py = y - 60 + u * 120;
    const g = ctx.createRadialGradient(x - 8, py - 8, 2, x, py, 26); g.addColorStop(0, 'rgba(255,253,230,0.96)'); g.addColorStop(0.5, 'rgba(250,221,130,0.82)'); g.addColorStop(1, 'rgba(166,120,34,0.6)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, py - 42); ctx.bezierCurveTo(x + 28, py - 6, x + 30, py + 18, x + 14, py + 32); ctx.bezierCurveTo(x - 6, py + 44, x - 28, py + 24, x - 28, py + 2); ctx.bezierCurveTo(x - 28, py - 16, x - 12, py - 28, x, py - 42); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(110,78,18,0.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,246,0.8)'; ctx.beginPath(); ctx.ellipse(x - 10, py, 5, 11, -0.4, 0, TAU); ctx.fill();
  } else if (kind === 'sugarCrystal' || kind === 'spark') {
    for (let i = 0; i < count; i++) {
      const px = x0 + rng.next() * w, py = y0 + rng.next() * h, r = rng.range(6, 16) * (0.7 + 0.3 * Math.sin(t * 2 + i));
      if (kind === 'spark') { star4(ctx, px, py, r * 1.7, i % 2 ? C.amber : C.goldPale, 0.85 * Math.abs(Math.sin(t * 2.6 + i))); }
      else { ctx.save(); ctx.translate(px, py); ctx.rotate(i + t * 0.2); ctx.fillStyle = 'rgba(250,244,226,0.86)'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.8, -r * 0.2); ctx.lineTo(r * 0.5, r * 0.9); ctx.lineTo(-r * 0.6, r * 0.7); ctx.lineTo(-r * 0.8, -r * 0.3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
    }
  } else if (kind === 'crumbBit') {
    for (let i = 0; i < count; i++) {
      const px = x0 + rng.next() * w, py = y0 + rng.next() * h, r = rng.range(4, 12);
      ctx.save(); ctx.translate(px, py); ctx.rotate(rng.next() * TAU); ctx.fillStyle = rng.pick(['#D9A35B', '#B8834B', '#F0CE8E']); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(60,36,16,0.45)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
  } else if (kind === 'alarmPheromone' || kind === 'sporeCloud' || kind === 'vapourWisp' || kind === 'smokeWisp' || kind === 'mistBank') {
    const col = kind === 'alarmPheromone' ? ['#FFB03B', '#FFD08A'] : kind === 'sporeCloud' ? ['#C9A8D9', '#E4D3EC'] : kind === 'vapourWisp' ? ['#D8ECEA', '#FFFFFF'] : kind === 'mistBank' ? ['#B7D2CE', '#E1EFEA'] : ['#B9AEA0', '#D8CFC2'];
    for (let i = 0; i < count; i++) {
      const bx = x0 + rng.next() * w, by = y0 + rng.next() * h, r = rng.range(30, 90);
      const px = bx + Math.sin(t * 0.5 + i) * 32, py = by - ((t * (kind === 'mistBank' ? 8 : 22) + i * 17) % 180) + (kind === 'mistBank' ? 0 : 60);
      const g = ctx.createRadialGradient(px, py, 2, px, py, r); g.addColorStop(0, rgba(col[0], 0.26)); g.addColorStop(1, rgba(col[1], 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    }
  } else if (kind === 'spore' || kind === 'floatingSeed') {
    for (let i = 0; i < count; i++) {
      const px = x0 + rng.next() * w + Math.sin(t * 0.5 + i) * 40, py = y0 + (((rng.next() * h) - t * 22) % h + h) % h, r = rng.range(5, 11);
      ctx.fillStyle = rgba(kind === 'spore' ? '#D6BEE4' : '#FFF6DD', 0.8); ctx.beginPath(); ctx.arc(px, py, r * 0.5, 0, TAU); ctx.fill();
      colsFan(ctx, px, py, r * 1.8, kind === 'spore' ? '#DDC6E8' : '#FFF8E6', i + t);
    }
  } else if (kind === 'dandelionSeed') {
    for (let i = 0; i < Math.max(1, Math.min(5, count)); i++) {
      const px = x0 + rng.next() * w + Math.sin(t * 0.7 + i) * 30, py = y0 + rng.next() * h - t * 20;
      ctx.strokeStyle = 'rgba(255,248,230,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 24, py - 20); ctx.stroke();
      colsFan(ctx, px + 24, py - 20, 24, '#FFF6DD', i + t);
    }
  } else if (kind === 'fungusThread') {
    ctx.strokeStyle = 'rgba(201,168,217,0.7)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let k = 0; k < count; k++) { let px = x0 + rng.next() * w, py = y0 + rng.next() * h; ctx.beginPath(); ctx.moveTo(px, py); for (let j = 0; j < 7; j++) { px += rng.range(-40, 40); py += rng.range(-34, 34); ctx.quadraticCurveTo(px + rng.range(-16, 16), py + rng.range(-16, 16), px, py); } ctx.stroke(); }
  } else if (kind === 'footprintTrail' || kind === 'trailDash') {
    const n = Math.max(6, count);
    for (let i = 0; i < n; i++) {
      const u = i / n, px = x0 + u * w, py = y0 + h * 0.5 + Math.sin(u * 5 + t * 0.3) * h * 0.16;
      if (kind === 'trailDash') { ctx.fillStyle = rgba(C.cyan, 0.4 + 0.3 * Math.sin(t * 3 + i)); roundRect(ctx, px - 16, py - 5, 32, 10, 5); ctx.fill(); }
      else { ctx.fillStyle = rgba('#2B1B12', 0.3 + 0.18 * Math.sin(t + i)); ctx.beginPath(); ctx.ellipse(px + (i % 2 ? 10 : -10), py + (i % 2 ? 8 : -8), 9, 5, i % 2 ? 0.4 : -0.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(px + (i % 2 ? 16 : -16), py + (i % 2 ? 14 : -14), 5, 3, 0, 0, TAU); ctx.fill(); }
    }
  } else if (kind === 'leafLitter') {
    for (let i = 0; i < count; i++) {
      const px = x0 + ((rng.next() * w + t * 26 * rng.range(0.4, 1)) % w), py = y0 + rng.next() * h + Math.sin(t * 0.8 + i) * 12;
      ctx.save(); ctx.translate(px, py); ctx.rotate(rng.next() * TAU + t * 0.2); ctx.fillStyle = rng.pick(['#B07C3E', '#8C6334', '#6B7F45', '#C99A4F']); ctx.beginPath(); ctx.ellipse(0, 0, rng.range(14, 26), rng.range(6, 11), 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(50,36,20,0.4)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
  } else if (kind === 'waterWave' || kind === 'wakeFoam') {
    const col = kind === 'wakeFoam' ? 'rgba(235,248,242,0.62)' : 'rgba(160,222,216,0.42)';
    for (let k = 0; k < Math.max(4, Math.min(9, count)); k++) {
      const yy = y0 + (k + 0.5) * (h / Math.max(4, Math.min(9, count))), amp = 14 + (k % 3) * 6;
      ctx.strokeStyle = rgba(kind === 'wakeFoam' ? '#EDF8F2' : '#A0DED8', 0.45 * (1 - k / 14)); ctx.lineWidth = 5;
      ctx.beginPath(); for (let xx = x0; xx <= x0 + w; xx += 28) { const py = yy + Math.sin(xx * 0.012 + t * 1.6 + k * 1.3) * amp; if (xx === x0) ctx.moveTo(xx, py); else ctx.lineTo(xx, py); } ctx.stroke();
    }
  } else if (kind === 'sunRay') {
    ctx.translate(-x, -y);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < Math.max(4, Math.min(8, count)); i++) {
      const rx = x - w * 0.3 + i * 110 + Math.sin(t * 0.2 + i) * 16, wd = 70 + (i % 3) * 46;
      const g = ctx.createLinearGradient(rx, y - h * 0.5, rx + 420, y + h * 0.5); g.addColorStop(0, 'rgba(255,231,164,0.2)'); g.addColorStop(0.6, 'rgba(255,220,140,0.07)'); g.addColorStop(1, 'rgba(255,210,130,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(rx, y - h * 0.5); ctx.lineTo(rx + wd, y - h * 0.5); ctx.lineTo(rx + wd + 460, y + h * 0.6); ctx.lineTo(rx + 260, y + h * 0.6); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  } else if (kind === 'cloudShadow') {
    ctx.translate(-x, -y);
    for (let i = 0; i < Math.max(1, Math.min(4, count)); i++) {
      const px = x + ((t * 24 + i * 600) % 2200) - 500, py = y - 80 + i * 240;
      const g = ctx.createRadialGradient(px, py, 20, px, py, 520); g.addColorStop(0, 'rgba(15,32,38,0.24)'); g.addColorStop(0.6, 'rgba(15,32,38,0.12)'); g.addColorStop(1, 'rgba(15,32,38,0)');
      ctx.fillStyle = g; ctx.save(); ctx.translate(px, py); ctx.scale(1.5, 0.55); ctx.translate(-px, -py); ctx.beginPath(); ctx.arc(px, py, 520, 0, TAU); ctx.fill(); ctx.restore();
    }
  } else if (kind === 'foamFleck') {
    for (let i = 0; i < count; i++) { const px = x0 + rng.next() * w, py = y0 + rng.next() * h, r = rng.range(3, 11); ctx.fillStyle = rgba('#E4F7EF', rng.range(0.25, 0.65)); ctx.beginPath(); ctx.arc(px + Math.sin(t + i) * 8, py, r, 0, TAU); ctx.fill(); }
  } else if (kind === 'antTrail') {
    for (let i = 0; i < count; i++) {
      const u = ((t * 0.18 + i / count) % 1), px = x0 + u * w, py = y0 + h * 0.5 + Math.sin(u * 4.5) * h * 0.2;
      ctx.fillStyle = '#B96B41'; ctx.beginPath(); ctx.ellipse(px - 10, py, 12, 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(px + 4, py, 8, 6, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(px + 16, py, 7, 6, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#E0B08A'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px - 4, py + 4); ctx.lineTo(px - 14, py + 18); ctx.moveTo(px + 4, py - 4); ctx.lineTo(px + 14, py - 16); ctx.stroke();
    }
  } else if (kind === 'debris') {
    for (let i = 0; i < count; i++) {
      const px = x0 + rng.next() * w + Math.sin(t * 0.5 + i) * 20, py = y0 + rng.next() * h + Math.cos(t * 0.4 + i) * 14;
      ctx.save(); ctx.translate(px, py); ctx.rotate(rng.next() * TAU + t * 0.12); ctx.fillStyle = rng.pick(['#C9B072', '#6B8E4C', '#8A6C4B', '#D8B27A']); ctx.fillRect(-rng.range(8, 22), -3, rng.range(16, 44), 6); ctx.restore();
    }
  } else if (kind === 'heatShimmer') {
    for (let i = 0; i < count; i++) { const yy = y0 + (i + 0.5) * (h / count); ctx.strokeStyle = rgba('#FFF0BE', 0.16 + 0.08 * Math.sin(t * 2.4 + i)); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, yy); for (let xx = x0; xx <= x0 + w; xx += 36) ctx.lineTo(xx, yy + Math.sin(xx * 0.02 + t * 2.6 + i) * 8); ctx.stroke(); }
  } else if (kind === 'rainSplash') {
    for (let i = 0; i < count; i++) {
      const px = x0 + rng.next() * w, py = y0 + rng.next() * h, u = ((t * 1.4 + rng.next()) % 1);
      ctx.strokeStyle = rgba('#D5F2EE', 0.55 * (1 - u)); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py, 8 + u * 34, (8 + u * 34) * 0.36, 0, 0, TAU); ctx.stroke();
    }
  } else if (kind === 'dandelionSeed' && false) {
    // unreachable; kept for safety
  }
  ctx.restore();
}
function colsFan(ctx, x, y, r, color, phase) {
  ctx.strokeStyle = rgba(color, 0.7); ctx.lineWidth = 2;
  for (let k = 0; k < 7; k++) { const a = -Math.PI * 0.5 + (k - 3) * 0.34 + Math.sin(phase + k) * 0.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); }
}

const fxDefs = [
  ['pollenMote', 'Pollen motes', 'Drifting sunlit pollen grains with soft halos'],
  ['dustMote', 'Dust motes', 'Slow floating dust grains in warm light'],
  ['dustPuff', 'Dust puffs', 'Low dust puffs kicked up at ground level'],
  ['rainStreak', 'Rain streaks', 'Slanted animated rain streaks'],
  ['splashCrown', 'Splash crown', 'Crown splash and droplets at a water impact'],
  ['rippleRing', 'Ripple rings', 'Expanding concentric puddle ripples'],
  ['waterBubble', 'Water bubbles', 'Rising bubbles under flood water'],
  ['honeydewDrop', 'Honeydew drop', 'Golden droplet falling with a glossy highlight'],
  ['sugarCrystal', 'Sugar crystals', 'Glinting crystalline sugar shards'],
  ['crumbBit', 'Crumb bits', 'Scattered food crumbs'],
  ['spark', 'Sparks', 'Amber star sparks for clashes'],
  ['alarmPheromone', 'Alarm pheromone cloud', 'Warm amber pheromone haze'],
  ['spore', 'Spores', 'Drifting spores with fan filaments'],
  ['sporeCloud', 'Spore cloud', 'Soft purple-grey spore cloud'],
  ['fungusThread', 'Fungal threads', 'Branching hyphal threads'],
  ['footprintTrail', 'Footprint trail', 'Fading ant footprints along a path'],
  ['trailDash', 'Trail dashes', 'Moving cyan dashes along a trail'],
  ['leafLitter', 'Blowing leaf litter', 'Floating autumn leaves and bits'],
  ['waterWave', 'Water wave lines', 'Animated wave crest lines'],
  ['sunRay', 'Sun rays', 'Warm screen-blended light shafts'],
  ['cloudShadow', 'Cloud shadows', 'Drifting soft cloud shadows'],
  ['mistBank', 'Mist bank', 'Low drifting mist'],
  ['foamFleck', 'Foam flecks', 'Small pale foam bubbles'],
  ['antTrail', 'Ant trail', 'Tiny moving ant silhouettes along a trail'],
  ['debris', 'Debris', 'Floating debris bits in water'],
  ['smokeWisp', 'Smoke wisps', 'Rising soft smoke curls'],
  ['glint', 'Glints', 'Twinkling star glints'],
  ['heatShimmer', 'Heat shimmer', 'Wavy heat shimmer strokes'],
  ['contagionRing', 'Contagion rings', 'Expanding red scenario rings'],
  ['shockRing', 'Shock rings', 'Expanding cyan impact rings'],
  ['rainSplash', 'Rain splashes', 'Small elliptical rain splash rings'],
  ['fallingDust', 'Falling dust', 'Slowly falling fine dust'],
  ['floatingSeed', 'Floating seeds', 'Drifting dandelion-like seeds'],
  ['wakeFoam', 'Wake foam', 'Foam lines trailing behind a ship'],
  ['lanternMote', 'Lantern motes', 'Warm motes floating in lantern light'],
  ['cargoDust', 'Cargo dust', 'Golden dust in a sun shaft'],
  ['vapourWisp', 'Vapour wisps', 'Pale rising vapour'],
  ['dandelionSeed', 'Dandelion seed', 'Single parachute seed with fan'],
];
for (const [key, name, desc] of fxDefs) {
  defineAsset({
    id: `f.fx.${key}`, type: 'effect', name, description: desc, settings: S, example: `drawAsset(ctx, 'f.fx.${key}', exampleOpts)`, exampleOpts: { ...E },
    render(ctx, opts = {}) { effect(ctx, key, { ...E, ...opts }); },
  });
}

module.exports = { effect, fxDefs };
