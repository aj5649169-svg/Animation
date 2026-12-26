#!/usr/bin/env node
'use strict';
// Whole-film luma scan on work/final/ant-wars_4k60_final.mp4, same 192x108 gray
// method and thresholds as src/qa.js. Streams frames so memory stays small.
// Writes work/sweep_luma.json (summary, frozen runs, joins, jumps, black frames).
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const FINAL = path.join(ROOT, 'work', 'final', 'ant-wars_4k60_final.mp4');
const OUT = path.join(ROOT, 'work', 'sweep_luma.json');
const FPS = 60;
const W = 192, H = 108, FSIZE = W * H;
const MIN_RUN_FRAMES = 20; // 0.33 s at 60 fps
const FREEZE_DIFF = 0.08;
const BLACK_MEAN = 8;
const JUMP_DIFF = 28;

const shots = [];
for (let k = 1; k <= 16; k++) {
  const m = `M${String(k).padStart(2, '0')}`;
  const { shotsForMinute } = require(path.join(ROOT, 'src', 'shots', 'm01.js'));
  for (const s of shotsForMinute(m)) shots.push({ minute: m, id: s.id, start: s.start, end: s.end });
}

function frameRun(startFrame, endFrame) {
  const m = Math.floor(startFrame / 3600);
  const minute = `M${String(Math.min(16, m + 1)).padStart(2, '0')}`;
  const overlaps = [];
  for (const sh of shots) {
    const a = Math.max(startFrame, sh.start), b = Math.min(endFrame + 1, sh.end);
    if (a < b) overlaps.push({ minute: sh.minute, shot: sh.id, fromFrame: a, toFrame: b - 1, frames: b - a });
  }
  return { startFrame, endFrame, seconds: +(((endFrame + 1 - startFrame) / FPS)).toFixed(2), minute, shots: overlaps };
}

const ff = spawn('ffmpeg', ['-v', 'error', '-i', FINAL, '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', 'pipe:1'], { stdio: ['ignore', 'pipe', 'pipe'] });
let pending = Buffer.alloc(0);
let prev = null;
let n = 0;
const means = [], diffs = [];
let err = '';
ff.stderr.on('data', (d) => { err += d.toString(); });
ff.stdout.on('data', (chunk) => {
  pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
  let off = 0;
  while (pending.length - off >= FSIZE) {
    const frame = pending.subarray(off, off + FSIZE);
    let sum = 0, sum2 = 0;
    for (let i = 0; i < FSIZE; i++) { const v = frame[i]; sum += v; sum2 += v * v; }
    const m = sum / FSIZE;
    means.push(m);
    if (prev) {
      let d = 0;
      for (let i = 0; i < FSIZE; i++) d += Math.abs(frame[i] - prev[i]);
      diffs.push(d / FSIZE);
    } else diffs.push(0);
    prev = Buffer.from(frame);
    off += FSIZE;
    n++;
  }
  pending = pending.subarray(off);
});
ff.on('close', (code) => {
  if (code !== 0) { console.error('decode failed', code, err.slice(-1000)); process.exit(1); }
  const blackFrames = [];
  const jumps = [];
  const runs = [];
  let runStart = -1;
  for (let f = 0; f < n; f++) {
    if (means[f] < BLACK_MEAN) blackFrames.push(f);
    if (f > 0 && diffs[f] < FREEZE_DIFF) { if (runStart < 0) runStart = f - 1; }
    else {
      if (runStart >= 0) {
        if (f - runStart >= MIN_RUN_FRAMES) runs.push(frameRun(runStart, f - 1));
        runStart = -1;
      }
    }
    if (f > 0 && diffs[f] > JUMP_DIFF) jumps.push({ frame: f, diff: +diffs[f].toFixed(2) });
  }
  if (runStart >= 0 && n - runStart >= MIN_RUN_FRAMES) runs.push(frameRun(runStart, n - 1));

  const joins = [];
  for (let k = 1; k < 16; k++) {
    const b = k * 3600;
    const lastMean = means[b - 1], firstMean = means[b], nextMean = means[b + 1], prevMean = means[b - 2];
    joins.push({
      join: `M${String(k).padStart(2, '0')}->M${String(k + 1).padStart(2, '0')}`,
      frameLastOfPrev: b - 1, frameFirstOfNext: b, timeSeconds: b / FPS,
      diffLastToFirst: +diffs[b].toFixed(3),
      meanLumaLast: +lastMean.toFixed(2), meanLumaPrev: +prevMean.toFixed(2),
      meanLumaFirst: +firstMean.toFixed(2), meanLumaSecond: +nextMean.toFixed(2),
      duplicateFrame: diffs[b] < FREEZE_DIFF,
      firstFrameBlack: firstMean < BLACK_MEAN,
      hardCut: diffs[b] >= FREEZE_DIFF,
      lumaStepFirstToSecond: +Math.abs(nextMean - firstMean).toFixed(2),
    });
  }
  const sortedDiff = diffs.slice(1).sort((a, b) => a - b);
  const out = {
    source: 'work/final/ant-wars_4k60_final.mp4',
    method: `ffmpeg scale=${W}:${H}:flags=area,format=gray rawvideo streamed; per-frame mean luma and mean absolute luma difference; thresholds same as src/qa.js (freeze diff < ${FREEZE_DIFF}, run >= ${MIN_RUN_FRAMES} frames / 0.33 s, black mean < ${BLACK_MEAN}, abrupt jump > ${JUMP_DIFF}).`,
    framesAnalyzed: n,
    meanLumaMin: +Math.min(...means).toFixed(2), meanLumaMax: +Math.max(...means).toFixed(2),
    diffMin: +sortedDiff[0].toFixed(3), diffMedian: +sortedDiff[Math.floor(sortedDiff.length / 2)].toFixed(3), diffMax: +sortedDiff[sortedDiff.length - 1].toFixed(3),
    blackFramesCount: blackFrames.length, blackFramesFirst: blackFrames.slice(0, 20),
    frozenRunsOver033sCount: runs.length,
    frozenRuns: runs,
    abruptJumpsOver28Count: jumps.length, abruptJumpsOver28: jumps,
    joins,
  };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify({ framesAnalyzed: n, runs: runs.length, blackFrames: blackFrames.length, jumps: jumps.length, joins: joins.map(j => [j.join, j.diffLastToFirst, j.duplicateFrame, j.firstFrameBlack]) }));
});
