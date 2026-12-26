'use strict';
// Final-film QA scanner. Usage:
//   node scripts/qa_final.js --minute M01 [--file work/render/M01.mp4]
//   node scripts/qa_final.js --all
//   node scripts/qa_final.js --file work/final/ant-wars_1080p60.mp4 --expect-frames 56772 --allow-plan
// Checks: stream specs, frame count, duration, black frames, frozen runs > 0.33 s,
// unscripted hard cuts (scene score > 0.30 away from plan shot boundaries),
// audio integrated loudness, true peak, clipping and silence.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1024 * 1024 * 512 });
  return { out: (r.stdout || '') + '\n' + (r.stderr || ''), status: r.status };
}
function probe(file) {
  const r = run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-count_frames', '-of', 'json', file]);
  return JSON.parse(r.out.slice(r.out.indexOf('{')));
}
function args() {
  const a = {}; const av = process.argv.slice(2);
  for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { const k = av[i].slice(2); const n = av[i + 1]; if (n === undefined || n.startsWith('--')) a[k] = true; else { a[k] = n; i++; } }
  return a;
}

function scan(file, opts = {}) {
  const plan = require('../src/final/plan');
  const P = plan.load();
  const p = probe(file);
  const v = p.streams.find((s) => s.codec_type === 'video');
  const au = p.streams.find((s) => s.codec_type === 'audio');
  const res = {
    file, sizeBytes: fs.statSync(file).size,
    video: v ? { codec: v.codec_name, profile: v.profile, w: v.width, h: v.height, fps: v.r_frame_rate, pix: v.pix_fmt, frames: parseInt(v.nb_read_frames || v.nb_frames, 10), dur: parseFloat(v.duration) } : null,
    audio: au ? { codec: au.codec_name, rate: parseInt(au.sample_rate, 10), ch: au.channels, dur: parseFloat(au.duration), bitrate: parseInt(au.bit_rate || 0, 10) } : null,
  };
  // video checks
  const vf = 'blackdetect=d=0.05:pix_th=0.08,freezedetect=n=-60dB:d=0.34,select=gt(scene\\,0.30),metadata=print';
  const a = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-an', '-vf', 'blackdetect=d=0.05:pix_th=0.08,freezedetect=n=-60dB:d=0.34', '-f', 'null', '-']);
  res.black = []; res.frozen = [];
  let cur = null;
  for (const line of a.out.split(/\r?\n/)) {
    const bm = line.match(/black_start:([\d.]+) black_end:([\d.]+) black_duration:([\d.]+)/);
    if (bm) res.black.push({ start: +bm[1], end: +bm[2], dur: +bm[3] });
    const fs = line.match(/freeze_start:\s*([\d.]+)/); if (fs) cur = { start: +fs[1], dur: 0 };
    const fd = line.match(/freeze_duration:\s*([\d.]+)/); if (fd && cur) cur.dur = +fd[1];
    const fe = line.match(/freeze_end:\s*([\d.]+)/); if (fe && cur) { cur.end = +fe[1]; res.frozen.push(cur); cur = null; }
  }
  if (cur) { cur.end = res.video ? res.video.dur : 0; cur.dur = cur.dur || Math.max(0, cur.end - cur.start); res.frozen.push(cur); }
  // hard cuts
  const c = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-an', '-vf', 'select=gt(scene\\,0.30),metadata=print', '-f', 'null', '-']);
  const cuts = [];
  let t = null;
  for (const line of c.out.split(/\r?\n/)) {
    const m = line.match(/pts_time:([\d.]+)/); if (m) t = +m[1];
    const s = line.match(/lavfi\.scene_score=([\d.]+)/); if (s && t !== null) { cuts.push({ t, score: +s[1] }); t = null; }
  }
  const base = opts.baseSec || 0, endSec = opts.endSec || (base + (res.video ? res.video.dur : 0));
  const boundaries = P.shots.map((s) => s.startSec).filter((b) => b > base + 0.05 && b < endSec - 0.05);
  res.cuts = cuts.filter((x) => !boundaries.some((b) => Math.abs((base + x.t) - b) < 0.12)).map((x) => ({ t: +(base + x.t).toFixed(3), score: x.score }));
  res.plannedCuts = cuts.length - res.cuts.length;
  // audio checks
  if (au) {
    const e = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
    const tail = e.out.slice(e.out.lastIndexOf('Summary:'));
    const I = tail.match(/I:\s*(-?[\d.]+)\s*LUFS/); const LRA = tail.match(/LRA:\s*([\d.]+)\s*LU/); const TP = tail.match(/Peak:\s*(-?[\d.]+)\s*dBFS/);
    res.loud = { I: I ? +I[1] : null, LRA: LRA ? +LRA[1] : null, TP: TP ? +TP[1] : null };
    const s = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'silencedetect=noise=-50dB:d=2', '-f', 'null', '-']);
    res.silence = [];
    for (const line of s.out.split(/\r?\n/)) { const m = line.match(/silence_start:\s*([\d.]+)/); const n = line.match(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/); if (m) res.silence.push({ start: +m[1] }); if (n) { const last = res.silence[res.silence.length - 1]; if (last) { last.end = +n[1]; last.dur = +n[2]; } } }
  }
  // verdicts
  const fails = [];
  if (!res.video) fails.push('no video'); else {
    if (res.video.codec !== 'h264') fails.push('codec ' + res.video.codec);
    if (res.video.profile !== 'High') fails.push('profile ' + res.video.profile);
    if (res.video.w !== 1920 || res.video.h !== 1080) fails.push(`dims ${res.video.w}x${res.video.h}`);
    if (res.video.fps !== '60/1') fails.push('fps ' + res.video.fps);
    if (res.video.pix !== 'yuv420p') fails.push('pix ' + res.video.pix);
    if (opts.expectFrames && res.video.frames !== opts.expectFrames) fails.push(`frames ${res.video.frames}/${opts.expectFrames}`);
  }
  if (!res.audio) { if (!opts.allowNoAudio) fails.push('no audio'); } else {
    if (res.audio.codec !== 'aac') fails.push('acodec ' + res.audio.codec);
    if (res.audio.rate !== 48000 || res.audio.ch !== 2) fails.push(`audio ${res.audio.rate}/${res.audio.ch}`);
    if (res.loud.TP !== null && res.loud.TP > -1.0) fails.push('true peak ' + res.loud.TP);
    if (res.loud.I !== null && Math.abs(res.loud.I + 16) > 1.0) fails.push('loudness ' + res.loud.I);
  }
  if (res.black.length) fails.push('black frames ' + res.black.length);
  if (res.frozen.length) fails.push('frozen runs ' + res.frozen.length);
  if (res.cuts.length) fails.push('unscripted cuts ' + res.cuts.length);
  if (opts.maxBytes && res.sizeBytes > opts.maxBytes) fails.push('size ' + res.sizeBytes);
  res.fails = fails;
  return res;
}

if (require.main === module) {
  const A = args();
  const P = require('../src/final/plan').load();
  let list = [];
  if (A.all) list = P.minutes.map((m) => ({ id: m.id, file: `work/render/${m.id}.mp4`, base: m.startFrame / 60, dur: (m.endFrame - m.startFrame) / 60, frames: m.endFrame - m.startFrame }));
  else if (A.minute) { const m = P.minutes.find((x) => x.id === A.minute); list = [{ id: m.id, file: A.file || `work/render/${m.id}.mp4`, base: m.startFrame / 60, dur: (m.endFrame - m.startFrame) / 60, frames: m.endFrame - m.startFrame }]; }
  else if (A.file) list = [{ id: 'FULL', file: A.file, base: 0, dur: null, frames: A['expect-frames'] ? +A['expect-frames'] : null }];
  const out = [];
  for (const it of list) {
    if (!fs.existsSync(it.file)) { console.log(JSON.stringify({ id: it.id, file: it.file, missing: true })); continue; }
    const r = scan(it.file, { baseSec: it.base, endSec: it.base + (it.dur || 0), expectFrames: it.frames || null, maxBytes: A['max-bytes'] ? +A['max-bytes'] : null, allowNoAudio: !!A['allow-no-audio'] });
    r.id = it.id;
    out.push(r);
    console.log(JSON.stringify({ id: it.id, mb: +(r.sizeBytes / 1048576).toFixed(2), v: r.video && `${r.video.codec}/${r.video.profile}/${r.video.w}x${r.video.h}/${r.video.fps}/${r.video.pix}/frames=${r.video.frames}/dur=${(+r.video.dur).toFixed(3)}`, a: r.audio && `${r.audio.codec}/${r.audio.rate}/${r.audio.ch}/dur=${(+r.audio.dur).toFixed(3)}`, loud: r.loud, black: r.black.length, frozen: r.frozen.length, frozenRuns: r.frozen.slice(0, 12), cuts: r.cuts.length, cutList: r.cuts.slice(0, 12), plannedCuts: r.plannedCuts, silence: r.silence.length, fails: r.fails }));
  }
  if (A.out) fs.writeFileSync(A.out, JSON.stringify(out, null, 1));
}
module.exports = { scan };
