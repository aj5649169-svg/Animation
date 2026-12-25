#!/usr/bin/env node
'use strict';
// Renders a 1280x720 30 fps review clip for every action, camera move and transition asset.
// Clips are written to work/asset_clips/ (gitignored: RULES v4 rule 10 - no new videos in the
// public repo while reuse rights are unconfirmed). Contact sheets of 3 frames per clip are
// written to previews/assets/clips/<type>.jpg (images, safe to commit).
// Usage: node scripts/asset_clips.js [--type action|camera|transition] [--only id1,id2] [--fps-check]
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const A = require('../src/assets');
const { registerFonts } = require('../src/engine/draw');
const { clamp } = require('../src/engine/util');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'work', 'asset_clips');
const SHEETS = path.join(ROOT, 'previews', 'assets', 'clips');
const FFMPEG = fs.existsSync('/opt/freebuff/ffmpeg/bin/ffmpeg') ? '/opt/freebuff/ffmpeg/bin/ffmpeg' : 'ffmpeg';
const FFPROBE = fs.existsSync('/opt/freebuff/ffmpeg/bin/ffprobe') ? '/opt/freebuff/ffmpeg/bin/ffprobe' : 'ffprobe';
const W = 1280, H = 720, FPS = 30;
const DUR = { action: 3.0, camera: 2.4, transition: 2.4 };

const args = process.argv.slice(2);
function arg(name) { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : null; }
const only = arg('only') ? arg('only').split(',') : null;
const typeFilter = arg('type');

let fonts = false;
function ensureFonts() { if (!fonts) { registerFonts(); fonts = true; } }

function drawActionScene(ctx, a, t, dur) {
  A.drawAsset(ctx, 'set.pavement.wet', { overscan: 1.18, t });
  const o = { ...(a.exampleOpts || {}) };
  // normalise timing to the clip duration and keep the motion inside the frame
  o.t0 = 0; o.t1 = dur; o.t = t;
  if (a.id === 'action.idle') o.t = 0.6;
  A.drawAsset(ctx, a.id, o);
  ctx.fillStyle = 'rgba(13,32,38,0.72)'; ctx.fillRect(24, 24, 560, 58);
  ctx.fillStyle = '#F5DFAC'; ctx.font = 'bold 28px "Barlow Condensed", sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText(a.id + '  ·  1280x720 · 30 fps', 40, 54);
}

function drawCameraScene(ctx, a, t, dur) {
  const o = { ...(a.exampleOpts || {}) };
  o.t0 = 0; o.t1 = dur; o.t = t;
  if (o.progress !== undefined) o.progress = clamp(t / dur);
  o.draw = (c) => {
    A.drawAsset(c, 'set.garden.calm', { overscan: 1.24, alpha: 1 });
    // landmark objects so the camera move is measurable on screen
    A.drawAsset(c, 'character.worker.argentine', { x: 760, groundY: 800, scale: 2.0, dir: 1, seed: 3 });
    A.drawAsset(c, 'prop.pebble', { x: 1180, y: 790, scale: 2.2, seed: 5 });
    A.drawAsset(c, 'prop.dewDrop', { x: 520, y: 520, scale: 1.2 });
    c.fillStyle = 'rgba(255,176,59,0.85)'; c.fillRect(80, 80, 300, 60);
    c.fillStyle = '#0D2930'; c.font = 'bold 34px "Barlow Condensed", sans-serif'; c.textBaseline = 'middle'; c.fillText('camera test target', 96, 112);
  };
  A.drawAsset(ctx, a.id, o);
  ctx.fillStyle = 'rgba(13,32,38,0.72)'; ctx.fillRect(24, 640, 560, 58);
  ctx.fillStyle = '#F5DFAC'; ctx.font = 'bold 28px "Barlow Condensed", sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText(a.id + '  ·  1280x720 · 30 fps', 40, 670);
}

function drawTransitionScene(ctx, a, t, dur) {
  const o = { ...(a.exampleOpts || {}) };
  o.progress = clamp(t / dur);
  o.a = (c) => { A.drawAsset(c, 'set.garden.calm', { overscan: 1.1 }); A.drawAsset(c, 'action.walk', { x: 960, groundY: 790, scale: 2.2, dir: 1, startX: 360, endX: 1400, t0: 0, t1: dur, t, seed: 3 }); };
  o.b = (c) => { A.drawAsset(c, 'set.pavement.frontLine', { overscan: 1.1 }); A.drawAsset(c, 'action.frontLine', { x: 960, groundY: 790, scale: 1.8, perSide: 4, rows: 2, line: true, accent: 'amber', seed: 7, t }); };
  A.drawAsset(ctx, a.id, o);
  ctx.fillStyle = 'rgba(13,32,38,0.72)'; ctx.fillRect(24, 640, 560, 58);
  ctx.fillStyle = '#F5DFAC'; ctx.font = 'bold 28px "Barlow Condensed", sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText(a.id + '  ·  1280x720 · 30 fps', 40, 670);
}

function probe(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,nb_frames,codec_name,pix_fmt', '-of', 'json', file], { encoding: 'utf8' });
  try { return JSON.parse(r.stdout).streams[0]; } catch (e) { return null; }
}

function renderClip(a) {
  ensureFonts();
  const dur = DUR[a.type] || 3.0, frames = Math.round(dur * FPS);
  const file = path.join(OUT, a.id.replace(/\./g, '_') + '.mp4');
  const cv = createCanvas(W, H), ctx = cv.getContext('2d');
  const contactFrames = new Set([Math.round(frames * 0.1), Math.round(frames * 0.5), Math.round(frames * 0.85)]);
  const contact = [];
  return new Promise((resolve) => {
    const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', '-crf', '23', '-movflags', '+faststart', file], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = '';
    ff.stderr.on('data', (d) => { err += d.toString(); });
    let f = 0;
    const pump = () => {
      while (f < frames) {
        const t = f / FPS;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#0D2930'; ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.scale(W / 1920, H / 1080);
        if (a.type === 'action') drawActionScene(ctx, a, t, dur);
        else if (a.type === 'camera') drawCameraScene(ctx, a, t, dur);
        else drawTransitionScene(ctx, a, t, dur);
        ctx.restore();
        if (contactFrames.has(f)) {
          const small = createCanvas(426, 240); small.getContext('2d').drawImage(cv, 0, 0, 426, 240);
          contact.push(small.toBuffer('image/jpeg', 82));
        }
        const ok = ff.stdin.write(cv.data());
        f++;
        if (!ok) { ff.stdin.once('drain', pump); return; }
      }
      ff.stdin.end();
    };
    ff.on('close', (code) => {
      const info = code === 0 ? probe(file) : null;
      resolve({ id: a.id, type: a.type, file: path.relative(ROOT, file), frames, seconds: dur, code, error: err.trim().slice(0, 200), probe: info, contact });
    });
    pump();
  });
}

async function contactSheet(type, clips) {
  fs.mkdirSync(SHEETS, { recursive: true });
  const chunks = [];
  for (let i = 0; i < clips.length; i += 6) chunks.push(clips.slice(i, i + 6));
  for (let gi = 0; gi < chunks.length; gi++) {
    const group = chunks[gi];
    const cols = 3, rows = group.length;
    const cw = 426, ch = 240, pad = 10, head = 38;
    const cv = createCanvas(cols * (cw + pad) + pad, head + rows * (ch + pad));
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0D2026'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#F5DFAC'; ctx.font = 'bold 22px "Barlow Condensed", sans-serif'; ctx.textBaseline = 'middle';
    ctx.fillText(`${type.toUpperCase()} clips — contact sheet ${gi + 1} (frames at 10% / 50% / 85%)`, pad, head / 2 + 2);
    for (let row = 0; row < group.length; row++) {
      const c = group[row], y = head + row * (ch + pad);
      for (let k = 0; k < c.contact.length; k++) {
        const img = await loadImage(c.contact[k]);
        ctx.drawImage(img, pad + k * (cw + pad), y, cw, ch);
      }
      ctx.fillStyle = '#0D2026'; ctx.fillRect(pad + 2, y + 2, 170, 22);
      ctx.fillStyle = '#F5DFAC'; ctx.font = 'bold 15px sans-serif'; ctx.textBaseline = 'top'; ctx.fillText(c.id, pad + 6, y + 4);
    }
    const file = path.join(SHEETS, `clips_${type}_${gi + 1}.jpg`);
    fs.writeFileSync(file, cv.toBuffer('image/jpeg', 86));
    console.log('contact', path.relative(ROOT, file));
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const all = A.listAssets().filter((a) => ['action', 'camera', 'transition'].includes(a.type));
  const list = all.filter((a) => (!typeFilter || a.type === typeFilter) && (!only || only.includes(a.id)));
  console.log(`rendering ${list.length} clips (1280x720, 30 fps, H.264)`);
  const results = [];
  const manifestFile = path.join(OUT, 'manifest.json');
  const prev = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : { clips: [] };
  const keep = new Map((prev.clips || []).map((c) => [c.id, c]));
  for (const a of list) {
    const t0 = Date.now();
    const r = await renderClip(a);
    r.ms = Date.now() - t0;
    const keepContact = r.contact;
    const clean = { ...r }; delete clean.contact;
    results.push({ ...clean, contact: keepContact });
    keep.set(a.id, clean);
    console.log(`${r.code === 0 ? 'ok ' : 'FAIL'} ${r.id} ${r.frames}f ${r.ms}ms ${r.probe ? r.probe.width + 'x' + r.probe.height + ' ' + r.probe.r_frame_rate : r.error}`);
  }
  // contact sheets for the clips rendered in this run, per type
  for (const type of ['action', 'camera', 'transition']) {
    const group = results.filter((r) => r.type === type && r.code === 0 && r.contact.length);
    if (group.length) await contactSheet(type, group);
  }
  const clips = [...keep.values()].sort((a, b) => a.id.localeCompare(b.id));
  const summary = { generatedAt: new Date().toISOString(), spec: '1280x720 30 fps H.264 yuv420p', total: clips.length, dir: path.relative(ROOT, OUT), clips };
  fs.writeFileSync(manifestFile, JSON.stringify(summary, null, 2));
  const bad = results.filter((r) => r.code !== 0 || !r.probe || r.probe.width !== 1280 || r.probe.height !== 720 || r.probe.r_frame_rate !== '30/1');
  console.log(JSON.stringify({ rendered: results.length, ok: results.length - bad.length, failed: bad.length, totalInManifest: clips.length }));
  process.exit(bad.length ? 1 : 0);
}
main();
