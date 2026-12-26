'use strict';
// Final film renderer CLI.
//   node src/final/render.js --mode check
//   node src/final/render.js --mode shots --shots S01,S12 --out work/preview --at 0.5
//   node src/final/render.js --mode frame --frame 1234 --out work/preview/f1234.png
//   node src/final/render.js --mode minute --minute M01 --out work/render/M01.mp4 --audio work/audio/M01.wav
//   node src/final/render.js --mode segment --start 0 --end 600 --out work/render/seg.mp4 --audio work/audio/M01.wav --offset 0
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { once } = require('events');
const { createCanvas } = require('@napi-rs/canvas');
const plan = require('./plan');
const { renderFrame } = require('./scene');

const W = 1920, H = 1080;

function args() {
  const a = {};
  for (let i = 2; i < process.argv.length; i++) {
    const k = process.argv[i];
    if (k.startsWith('--')) {
      const key = k.slice(2); const next = process.argv[i + 1];
      if (next === undefined || next.startsWith('--')) a[key] = true; else { a[key] = next; i++; }
    }
  }
  return a;
}
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
// Warm font + asset registration before first frame.
setTimeout(main, 300);

async function main() {
  const A = args();
  const mode = A.mode || 'check';
  if (mode === 'check') return check(A);
  if (mode === 'shots') return shots(A);
  if (mode === 'frame') return singleFrame(A);
  if (mode === 'minute') return renderMinute(A);
  if (mode === 'segment') return renderSegment(A);
  if (mode === 'asset-sheet') return assetSheet(A);
  console.error('unknown mode', mode); process.exit(2);
}

function writePng(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
}

function check(A) {
  const p = plan.load();
  const only = A.shots ? new Set(String(A.shots).split(',')) : null;
  const errors = []; const low = []; let frames = 0, labels = 0, checked = 0, fallbacks = 0;
  const t0 = Date.now();
  for (const s of p.shots) {
    if (only && !only.has(s.id)) continue;
    const dur = s.endSec - s.startSec;
    const times = [0.9, dur * 0.5, Math.max(1.0, dur - 0.35)];
    for (const lt of times) {
      if (lt >= dur) continue;
      const f = Math.min(s.endFrame - 1, Math.round((s.startSec + lt) * 60));
      try {
        const r = renderFrame(ctx, f);
        frames++; labels += r.labels.length; checked += r.labels.length;
        fallbacks += r.labels.filter((l) => l.fallback).length;
        if (r.counts.bg < 60 || r.counts.fg < 60) low.push({ shot: s.id, t: +r.t.toFixed(2), bg: r.counts.bg, fg: r.counts.fg });
      } catch (e) {
        errors.push({ shot: s.id, at: +lt.toFixed(2), frame: f, msg: String(e.message).slice(0, 420) });
      }
    }
  }
  console.log(JSON.stringify({ mode: 'check', frames, labels, fallbacks, errors: errors.length, lowDetail: low.length, ms: Date.now() - t0 }, null, 1));
  if (errors.length) { for (const e of errors.slice(0, 40)) console.log('ERR', e.shot, e.at, e.msg); }
  if (low.length) { const m = new Map(); for (const l of low) { if (!m.has(l.shot)) m.set(l.shot, l); } console.log('LOW', [...m.values()].slice(0, 40).map((l) => `${l.shot}:${l.bg}/${l.fg}`).join(' ')); }
  process.exit(errors.length ? 1 : 0);
}

function shots(A) {
  const p = plan.load();
  const ids = A.shots ? String(A.shots).split(',') : p.shots.map((s) => s.id);
  const outDir = A.out || 'work/preview';
  const at = A.at === undefined ? 0.5 : parseFloat(A.at);
  const errors = [];
  let i = 0;
  for (const id of ids) {
    const s = p.byId.get(id);
    if (!s) { errors.push('missing ' + id); continue; }
    const dur = s.endSec - s.startSec;
    const lt = Math.max(0.05, Math.min(dur - 0.05, dur * at));
    const f = Math.round((s.startSec + lt) * 60);
    try {
      const r = renderFrame(ctx, f);
      writePng(path.join(outDir, `${String(i).padStart(3, '0')}_${id}.png`)); i++;
      if (A.verbose) console.log('ok', id, r.counts.bg, r.counts.fg, 'labels', r.labels.length, 'fallbacks', r.labels.filter((l) => l.fallback).length);
    } catch (e) {
      errors.push(id + ': ' + String(e.message).slice(0, 500));
      console.log('ERR', id, String(e.message).slice(0, 500));
    }
  }
  console.log(JSON.stringify({ mode: 'shots', written: i, errors: errors.length }));
  process.exit(errors.length ? 1 : 0);
}

function singleFrame(A) {
  const f = parseInt(A.frame, 10);
  const out = A.out || `work/preview/f${f}.png`;
  let r;
  try { r = renderFrame(ctx, f); } catch (e) { console.error(String(e.message)); process.exit(1); }
  writePng(out);
  console.log(JSON.stringify({ frame: f, shot: r.shot, t: +r.t.toFixed(2), counts: r.counts, labels: r.labels.map((l) => ({ id: l.id, text: l.text, box: l.box, fb: l.fallback })) }));
}

async function renderRange(startFrame, endFrame, outFile, opts = {}) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(opts.fps || 60), '-i', 'pipe:0'];
  if (opts.audio) ffArgs.push('-ss', String(opts.audioOffset || 0), '-t', String((endFrame - startFrame) / (opts.fps || 60)), '-i', opts.audio);
  ffArgs.push('-c:v', 'libx264', '-preset', opts.preset || 'medium', '-crf', String(opts.crf || 17), '-pix_fmt', 'yuv420p',
    '-profile:v', 'high', '-level', '4.2', '-g', '120', '-bf', '2', '-movflags', '+faststart');
  if (opts.audio) ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-shortest');
  ffArgs.push('-r', String(opts.fps || 60), outFile);
  const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('close', (c) => c === 0 ? res() : rej(new Error('ffmpeg exit ' + c))); ff.on('error', rej); });
  const started = Date.now();
  let n = 0;
  const total = endFrame - startFrame;
  const log = opts.log;
  for (let f = startFrame; f < endFrame; f++) {
    let r;
    try { r = renderFrame(ctx, f); } catch (e) { console.error(`FRAME_FAIL ${f}: ${e.message}`); ff.kill('SIGKILL'); throw e; }
    if (r.counts.bg < 60 || r.counts.fg < 60) { console.error(`LOW_DETAIL frame ${f} shot ${r.shot} bg=${r.counts.bg} fg=${r.counts.fg}`); }
    const buf = canvas.data();
    if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
    n++;
    if (n % 300 === 0 && log) {
      const el = (Date.now() - started) / 1000;
      console.log(`${path.basename(outFile)} ${n}/${total} frames, ${(n / el).toFixed(1)} fps, eta ${(((total - n) / (n / el)) / 60).toFixed(1)} min, shot ${r.shot}`);
    }
  }
  ff.stdin.end();
  await done;
  const el = (Date.now() - started) / 1000;
  console.log(JSON.stringify({ outFile, frames: n, seconds: +el.toFixed(1), fps: +(n / el).toFixed(2), sizeBytes: fs.statSync(outFile).size }));
}

async function renderMinute(A) {
  const p = plan.load();
  const m = p.minutes.find((x) => x.id === A.minute);
  if (!m) { console.error('unknown minute', A.minute); process.exit(2); }
  const out = A.out || `work/render/${m.id}.mp4`;
  await renderRange(m.startFrame, m.endFrame, out, { audio: A.audio || `work/audio/${m.id}.wav`, audioOffset: 0, crf: A.crf || 17, preset: A.preset || 'medium', log: true });
}
async function renderSegment(A) {
  const start = parseInt(A.start, 10), end = parseInt(A.end, 10);
  await renderRange(start, end, A.out || 'work/render/segment.mp4', { audio: A.audio, audioOffset: parseFloat(A.offset || 0), fps: parseInt(A.fps || '60', 10), crf: A.crf || 20, preset: A.preset || 'veryfast', log: true });
}
function assetSheet(A) {
  // Render final-asset contact sheet via registry examples; used to verify every new asset visually.
  const outDir = A.out || 'work/assets_sheet';
  fs.mkdirSync(outDir, { recursive: true });
  const REG = require('../assets/registry');
  require('../assets');
  const list = REG.listAssets().filter((a) => a.id.startsWith('f.'));
  const c2 = createCanvas(480, 300), cx = c2.getContext('2d');
  const errs = [];
  list.forEach((a, i) => {
    cx.save(); cx.fillStyle = '#0C2C32'; cx.fillRect(0, 0, 480, 300);
    try {
      const o = { ...a.exampleOpts };
      // fit example opts to thumbnail
      if (o.x !== undefined) o.x = 240; if (o.y !== undefined) o.y = 160; if (o.groundY !== undefined) o.groundY = 250; if (o.scale !== undefined) o.scale = Math.min(o.scale, 1.0); if (o.t === undefined) o.t = 1.2;
      REG.drawAsset(cx, a.id, o);
    } catch (e) { errs.push(a.id + ': ' + e.message); }
    cx.fillStyle = 'rgba(0,0,0,0.6)'; cx.fillRect(0, 0, 480, 22); cx.fillStyle = '#F6E8C8'; cx.font = '13px sans-serif'; cx.fillText(a.id, 6, 15);
    cx.restore();
    fs.writeFileSync(path.join(outDir, `${String(i).padStart(3, '0')}.png`), c2.toBuffer('image/png'));
  });
  console.log(JSON.stringify({ assets: list.length, errors: errs.length })); if (errs.length) for (const e of errs.slice(0, 30)) console.log('AERR', e);
}
