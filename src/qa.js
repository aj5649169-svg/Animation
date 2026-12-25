#!/usr/bin/env node
'use strict';
// M01 QA: container/stream checks, full decode, PTS spacing, black/frozen/jump scan,
// contact sheets (1 s), shot-boundary frames, native 100 % crops, and a written report.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { shotsForMinute, FPS, MINUTES } = require('./shots/m01');
const { parseArgs, sha256 } = require('./render');
const fix = require('./qa_fixchecks');

const ROOT = path.join(__dirname, '..');

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, Object.assign({ encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }, opts));
  return r;
}

function analyzeFrames(file, width = 192, height = 108) {
  return new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${width}:${height}:flags=area,format=gray`, '-f', 'rawvideo', 'pipe:1'], { stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks = []; let err = '';
    ff.stdout.on('data', (d) => chunks.push(d));
    ff.stderr.on('data', (d) => { err += d.toString(); });
    ff.on('close', (code) => {
      if (code !== 0) return reject(new Error('frame decode failed: ' + err.slice(-1000)));
      const buf = Buffer.concat(chunks);
      const fsize = width * height;
      const n = Math.floor(buf.length / fsize);
      const means = new Float32Array(n), stds = new Float32Array(n), diffs = new Float32Array(n);
      for (let f = 0; f < n; f++) {
        const off = f * fsize;
        let sum = 0, sum2 = 0;
        for (let i = 0; i < fsize; i++) { const v = buf[off + i]; sum += v; sum2 += v * v; }
        const m = sum / fsize;
        means[f] = m; stds[f] = Math.sqrt(Math.max(0, sum2 / fsize - m * m));
        if (f > 0) {
          let d = 0; const poff = (f - 1) * fsize;
          for (let i = 0; i < fsize; i++) d += Math.abs(buf[off + i] - buf[poff + i]);
          diffs[f] = d / fsize;
        }
      }
      resolve({ n, means, stds, diffs });
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const minute = args.minute || 'M01';
  const range = MINUTES[minute];
  const file = args.file || path.join(ROOT, 'out', minute, `${minute}.mp4`);
  const qaDir = args.qaDir || path.join(ROOT, 'qa', minute);
  fs.mkdirSync(path.join(qaDir, 'frames'), { recursive: true });
  fs.mkdirSync(path.join(qaDir, 'crops'), { recursive: true });
  const expectedFrames = range.end - range.start;
  const expectedDur = expectedFrames / FPS;

  const report = {
    minute, file, checkedAt: new Date().toISOString(),
    expected: { frames: expectedFrames, duration: expectedDur, fps: '60/1', width: 3840, height: 2160, codec: 'h264 High@5.2 yuv420p + AAC stereo 48 kHz' },
    checks: {}, issues: [], flags: {},
  };

  console.error('[qa] 1 ffprobe');
  // 1. ffprobe -count_frames
  const probe = run('ffprobe', ['-v', 'error', '-count_frames', '-show_entries',
    'stream=index,codec_type,codec_name,profile,level,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_frames,duration,sample_rate,channels,bit_rate,display_aspect_ratio,color_space,color_primaries,color_transfer',
    '-of', 'json', file]);
  if (probe.status !== 0) throw new Error('ffprobe failed: ' + probe.stderr);
  const probeJson = JSON.parse(probe.stdout);
  const v = probeJson.streams.find((s) => s.codec_type === 'video');
  const a = probeJson.streams.find((s) => s.codec_type === 'audio');
  report.probe = { video: v, audio: a };
  const levelNum = v && v.level ? parseInt(v.level, 16) : null; // ffprobe reports level as hex-like? normalize below
  const levelStr = String(v.level);
  const isH264 = v.codec_name === 'h264';
  const isHigh = (v.profile || '').includes('High');
  const levelOk = String(v.level) === '52' || String(v.level) === '5.2' || parseInt(v.level, 10) === 52;
  const vChecks = {
    codec_h264: isH264, profile_high: isHigh, level_5_2: levelOk,
    width_3840: +v.width === 3840, height_2160: +v.height === 2160, pix_fmt_yuv420p: v.pix_fmt === 'yuv420p',
    r_frame_rate_60: v.r_frame_rate === '60/1', avg_frame_rate_60: v.avg_frame_rate === '60/1',
    frame_count: +v.nb_read_frames === expectedFrames, duration: Math.abs(parseFloat(v.duration) - expectedDur) < 0.02,
    color_bt709: v.color_space === 'bt709' || v.color_space === 'bt709',
  };
  const aChecks = a ? {
    codec_aac: a.codec_name === 'aac', sample_rate_48000: +a.sample_rate === 48000, stereo: +a.channels === 2,
    duration: Math.abs(parseFloat(a.duration) - expectedDur) < 0.05,
    av_drift_frames: +((parseFloat(v.duration) - parseFloat(a.duration)) * FPS).toFixed(2),
    av_drift_within_one_frame: Math.abs(parseFloat(v.duration) - parseFloat(a.duration)) <= 1 / FPS + 1e-3,
  } : { audio_present: false };
  report.checks.stream = Object.assign({}, vChecks, aChecks);
  for (const [k, ok] of Object.entries(report.checks.stream)) if (typeof ok === 'boolean' && ok === false) report.issues.push({ severity: 'high', stage: 'stream', check: k, detail: 'failed' });

  console.error('[qa] 2 decode');
  // 2. full decode with -xerror
  const dec = run('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-f', 'null', '-']);
  report.checks.full_decode = { exitCode: dec.status, stderr: (dec.stderr || '').trim().slice(-1000), pass: dec.status === 0 && !(dec.stderr || '').trim() };
  if (!report.checks.full_decode.pass) report.issues.push({ severity: 'high', stage: 'decode', detail: 'ffmpeg -xerror reported errors' });

  console.error('[qa] 3 pts');
  // 3. presentation timestamps
  const ptsRun = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts_time,pict_type', '-of', 'csv=p=0', file]);
  const pts = ptsRun.stdout.trim().split('\n').map((l) => parseFloat(l.split(',')[0])).filter((x) => !Number.isNaN(x));
  let mono = true, maxGap = 0, minGap = 1e9, maxDev = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = pts[i] - pts[i - 1];
    if (d <= 0) mono = false;
    maxGap = Math.max(maxGap, d); minGap = Math.min(minGap, d);
    maxDev = Math.max(maxDev, Math.abs(d - 1 / FPS));
  }
  report.checks.pts = { frames: pts.length, monotonic: mono, minGap: +minGap.toFixed(6), maxGap: +maxGap.toFixed(6), maxDeviationFrom_1_60: +maxDev.toFixed(6), pass: mono && pts.length === expectedFrames && maxDev < 0.002 };
  if (!report.checks.pts.pass) report.issues.push({ severity: 'high', stage: 'pts', detail: JSON.stringify(report.checks.pts) });

  console.error('[qa] 4 analyze');
  // 4. luma / freeze / jump analysis
  const ana = await analyzeFrames(file);
  const flaggedBlack = [], frozenRuns = [], jumps = [];
  let runStart = -1;
  for (let f = 0; f < ana.n; f++) {
    if (ana.means[f] < 8) flaggedBlack.push(f);
    if (f > 0 && ana.diffs[f] < 0.08) { if (runStart < 0) runStart = f - 1; }
    else { if (runStart >= 0) { if (f - runStart >= 20) frozenRuns.push({ startFrame: runStart, endFrame: f - 1, seconds: +((f - runStart) / FPS).toFixed(2) }); runStart = -1; } }
    if (f > 0 && ana.diffs[f] > 28) jumps.push({ frame: f, diff: +ana.diffs[f].toFixed(2) });
  }
  if (runStart >= 0 && ana.n - runStart >= 20) frozenRuns.push({ startFrame: runStart, endFrame: ana.n - 1, seconds: +((ana.n - runStart) / FPS).toFixed(2) });
  const diffArr = Array.from(ana.diffs).slice(1);
  const sortedDiff = diffArr.slice().sort((x, y) => x - y);
  report.checks.motion = {
    framesAnalyzed: ana.n, meanLumaMin: +Math.min(...ana.means).toFixed(2), meanLumaMax: +Math.max(...ana.means).toFixed(2),
    diffMedian: +sortedDiff[Math.floor(sortedDiff.length / 2)].toFixed(3),
    diffMin: +sortedDiff[0].toFixed(3), diffMax: +sortedDiff[sortedDiff.length - 1].toFixed(3),
    blackFrames: flaggedBlack.length, frozenRuns, abruptJumps: jumps.slice(0, 12),
    jumpsOver28: jumps.length,
  };
  if (flaggedBlack.length) report.issues.push({ severity: 'high', stage: 'picture', detail: `unexpected black frames: ${flaggedBlack.slice(0, 10).join(',')}` });
  if (frozenRuns.length) report.issues.push({ severity: 'medium', stage: 'picture', detail: `frozen runs >=0.33s: ${JSON.stringify(frozenRuns)}` });
  // abrupt jumps at shot cuts are expected; check jumps that are NOT on shot boundaries
  const shots = shotsForMinute(minute);
  // motion analysis frames are minute-local (0..expectedFrames-1); shot ranges are absolute
  const cutFrames = new Set(shots.map((s) => s.start - range.start));
  const unexpectedJumps = jumps.filter((j) => !cutFrames.has(j.frame) && Math.abs(j.frame - Math.round(j.frame)) === 0 && !cutFrames.has(j.frame - 1) && !cutFrames.has(j.frame + 1));
  report.checks.motion.unexpectedJumps = unexpectedJumps;
  if (unexpectedJumps.length > 6) report.issues.push({ severity: 'medium', stage: 'picture', detail: `many abrupt jumps off cuts: ${unexpectedJumps.length}` });

  console.error('[qa] 4b fixchecks');
  // 4b. FIXES-M01-M04 regression checks: partial black band, crowd blob, label size, empty sky
  try {
    const fixRes = fix.runMinuteChecks(minute, file, shots);
    report.checks.fixChecks = fixRes;
    for (const k of ['partialBlackBand', 'crowdLayout', 'labelSize', 'labelLayout', 'emptySky']) {
      if (fixRes[k] && fixRes[k].pass === false) report.issues.push({ severity: 'high', stage: 'fixcheck', check: k, detail: JSON.stringify(fixRes[k]).slice(0, 900) });
    }
  } catch (e) {
    report.checks.fixChecks = { pass: false, error: String(e && e.message || e) };
    report.issues.push({ severity: 'high', stage: 'fixcheck', detail: report.checks.fixChecks.error });
  }

  console.error('[qa] 5 sheets');
  // 5. contact sheets at 1 s intervals (6 sheets of 10 s)
  const sheets = [];
  for (let s = 0; s < expectedDur; s += 10) {
    const out = path.join(qaDir, `contact_${String(s).padStart(2, '0')}_${String(Math.min(expectedDur, s + 10)).padStart(2, '0')}.jpg`);
    const r = run('ffmpeg', ['-y', '-v', 'error', '-ss', String(s), '-t', String(Math.min(10, expectedDur - s)), '-i', file,
      '-vf', `fps=1,scale=480:270,tile=5x2:padding=4:margin=4:color=0x0D2930`, '-frames:v', '1', '-q:v', '3', out]);
    if (r.status === 0) sheets.push(path.relative(ROOT, out));
  }
  report.contactSheets = sheets;

  console.error('[qa] 6 boundary');
  // 6. shot-boundary frames (first, middle, last) from the rendered file
  const boundaryFrames = [];
  for (const shot of shots) {
    for (const [label, f] of [['first', shot.start], ['mid', Math.floor((shot.start + shot.end) / 2)], ['last', shot.end - 1]]) {
      const out = path.join(qaDir, 'frames', `${shot.id}_${label}_f${String(f).padStart(6, '0')}.jpg`);
      const localSec = (f - range.start) / FPS;
      const r = run('ffmpeg', ['-y', '-v', 'error', '-ss', Math.max(0, localSec - 0.004).toFixed(4), '-i', file, '-vf', 'scale=960:540', '-frames:v', '1', '-q:v', '3', out]);
      if (r.status === 0 && fs.existsSync(out)) boundaryFrames.push({ shot: shot.id, label, frame: f, time: +localSec.toFixed(3), file: path.relative(ROOT, out) });
    }
  }
  report.boundaryFrames = boundaryFrames;

  console.error('[qa] 7 details');
  // 7. hashes + scene details
  report.sha256 = await sha256(file);
  report.bytes = fs.statSync(file).size;
  const detPath = path.join(qaDir, 'scene_details.json');
  if (fs.existsSync(detPath)) {
    const det = JSON.parse(fs.readFileSync(detPath, 'utf8'));
    report.sceneDetails = det.shots.map((s) => ({ shotId: s.shotId, pass: s.details.pass, fg: s.details.foreground.total, bg: s.details.background.total }));
    for (const s of report.sceneDetails) if (!s.pass) report.issues.push({ severity: 'high', stage: 'detail', detail: `shot ${s.shotId} below the RULES v4 s.8 minimum detail count (60 fg + 60 bg; target 100 each)` });
  }

  console.error('[qa] 8 write');
  // 8. human-review items (must be checked by a reviewer watching/listening; agent may mark UNVERIFIED)
  report.humanReview = {
    listenedToFullMinute: 'UNVERIFIED (agent cannot listen; automated audio checks only)',
    audioCueAlignmentByEye: 'REVIEW REQUIRED',
    labelLegibilityAt360px: 'REVIEW REQUIRED',
    contactSheetReview: 'REVIEW REQUIRED',
    boundaryFramesReview: 'REVIEW REQUIRED',
  };
  report.status = report.issues.some((i) => i.severity === 'high') ? 'FAIL' : 'AUTOMATED_CHECKS_PASS_REVIEW_PENDING';
  fs.writeFileSync(path.join(qaDir, 'qa_automated.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ status: report.status, checks: report.checks, issues: report.issues, sheets: report.contactSheets.length, boundaryFrames: boundaryFrames.length }, null, 2));
}
main().catch((e) => { console.error(e); process.exit(1); });
