#!/usr/bin/env node
'use strict';
// Preview helpers: single native/preview frames as PNG, and low-res proxy clips with audio.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const { Renderer, FPS, shotForFrame } = require('./shots/m01');
const { renderRange, parseArgs } = require('./render');

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  const minute = args.minute || 'M01';
  if (cmd === 'frames') {
    const frames = String(args.frames || '0,60,120').split(',').map(Number);
    const width = args.width ? +args.width : (args.scale ? Math.round(3840 * +args.scale) : 3840);
    const height = args.height ? +args.height : Math.round(width * 9 / 16);
    const outdir = args.outdir || 'work/preview_frames';
    fs.mkdirSync(outdir, { recursive: true });
    const r = new Renderer(minute);
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    for (const f of frames) {
      const shot = shotForFrame(f, minute);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, width, height);
      const scene = r.ensure(shot);
      ctx.scale(width / 1920, height / 1080);
      scene.draw(ctx, f / FPS, f);
      ctx.restore();
      const out = path.join(outdir, `${minute}_f${String(f).padStart(6, '0')}_${width}x${height}.png`);
      fs.writeFileSync(out, canvas.toBuffer('image/png'));
      console.log('wrote', out);
    }
  } else if (cmd === 'clip') {
    const start = +(args.start ?? 0), end = +(args.end ?? 3600);
    const frameStep = +(args.frameStep || 2);
    const width = +(args.width || 960), height = +(args.height || 540);
    const out = args.out || `work/${minute}_preview_${start}_${end}.mp4`;
    const videoOnly = out.replace(/\.mp4$/, '_silent.mp4');
    const res = await renderRange({ minute, startFrame: start, endFrame: end, outFile: videoOnly, width, height,
      encoder: 'libx264', preset: args.preset || 'veryfast', crf: args.crf ? +args.crf : 20, frameStep, fpsOut: FPS / frameStep,
      onProgress: (p) => { if (p.frames % 120 === 0) console.log(`frame ${p.frames}/${p.total} ${p.fps.toFixed(2)} fps`); } });
    const audio = args.audio;
    if (audio) {
      const dur = (end - start) / FPS;
      const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', videoOnly, '-ss', String(start / FPS), '-t', String(dur), '-i', audio,
        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', '-t', String(dur), '-movflags', '+faststart', out], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(r.stderr);
      console.log('preview with audio:', out, JSON.stringify(res));
    } else console.log('preview:', videoOnly, JSON.stringify(res));
  } else {
    console.error('usage: preview.js frames|clip ...');
    process.exit(2);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
