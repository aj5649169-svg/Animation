'use strict';
const fs = require('fs'), path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const { DetailTracker } = require('../src/engine/detail');
const { registerFonts } = require('../src/engine/draw');
registerFonts();
const name = process.argv[2];
const times = (process.argv[3] || '0.5,4.5').split(',').map(Number);
const W = +(process.argv[4] || 1920), H = +(process.argv[5] || 1080);
const mod = require(path.join(__dirname, '..', 'src', 'scenes', name));
const tracker = new DetailTracker(name);
const env = { createCanvas, W, H, designW: 1920, designH: 1080 };
if (mod.buildLayer) { // multi-scene modules
} else {
  env.tracker = tracker;
  const t0 = Date.now();
  const scene = mod.build(env);
  console.log('build ms', Date.now() - t0, JSON.stringify(scene.summary()));
  fs.mkdirSync('work/preview', { recursive: true });
  for (const t of times) {
    const c = createCanvas(W, H); const ctx = c.getContext('2d');
    ctx.save(); ctx.scale(W / 1920, H / 1080);
    const t1 = Date.now();
    scene.draw(ctx, t, Math.round(t * 60));
    ctx.restore();
    const f = `work/preview/${name}_${String(t).replace('.', '_')}.png`;
    fs.writeFileSync(f, c.toBuffer('image/png'));
    console.log('frame', t, 'ms', Date.now() - t1, f);
  }
}
