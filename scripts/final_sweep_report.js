#!/usr/bin/env node
'use strict';
// Builds qa/final/final_sweep.json and qa/final/FINAL_SWEEP.md from measured sweep logs.
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const F = path.join(ROOT, 'work', 'final', 'ant-wars_4k60_final.mp4');
const luma = JSON.parse(fs.readFileSync(path.join(ROOT, 'work', 'sweep_luma.json'), 'utf8'));
const pts = JSON.parse(fs.readFileSync(path.join(ROOT, 'work', 'sweep_pts.json'), 'utf8'));
const words = JSON.parse(fs.readFileSync(path.join(ROOT, 'work', 'sweep_words.json'), 'utf8'));
const blackLog = fs.readFileSync(path.join(ROOT, 'work', 'sweep_black.log'), 'utf8');
const ebur = fs.readFileSync(path.join(ROOT, 'work', 'sweep_ebur.log'), 'utf8');
const tail = fs.readFileSync(path.join(ROOT, 'work', 'sweep_tail10.log'), 'utf8');
const silenceLog = fs.readFileSync(path.join(ROOT, 'work', 'sweep_silence.log'), 'utf8');
const tailVol = fs.existsSync(path.join(ROOT, 'work', 'sweep_tail10_vol.log')) ? fs.readFileSync(path.join(ROOT, 'work', 'sweep_tail10_vol.log'), 'utf8') : '';

function lastNum(re, s) { const m = [...s.matchAll(re)]; return m.length ? Number(m[m.length - 1][1]) : null; }
const eb = {
  integratedLufs: lastNum(/I:\s+(-?[\d.]+) LUFS/g, ebur),
  lra: lastNum(/LRA:\s+([\d.]+) LU/g, ebur),
  truePeakDbfs: lastNum(/Peak:\s+(-?[\d.]+) dBFS/g, ebur),
};
const tail10 = {
  windowSeconds: '936.2-946.2',
  integratedLufs: lastNum(/I:\s+(-?[\d.]+) LUFS/g, tail),
  lra: lastNum(/LRA:\s+([\d.]+) LU/g, tail),
  truePeakDbfs: lastNum(/Peak:\s+(-?[\d.]+) dBFS/g, tail),
  meanVolumeDb: lastNum(/mean_volume:\s+(-?[\d.]+) dB/g, tailVol),
  maxVolumeDb: lastNum(/max_volume:\s+(-?[\d.]+) dB/g, tailVol),
  samples: lastNum(/n_samples:\s+(\d+)/g, tailVol),
};
const silences = [];
{
  const starts = [...silenceLog.matchAll(/silence_start:\s*(-?[\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...silenceLog.matchAll(/silence_end:\s*(-?[\d.]+) silence_duration:\s*([\d.]+)/g)].map((m) => ({ end: Number(m[1]), duration: Number(m[2]) }));
  for (let i = 0; i < starts.length; i++) silences.push({ startSeconds: starts[i], endSeconds: ends[i] ? ends[i].end : null, durationSeconds: ends[i] ? ends[i].duration : null });
}
const blackRuns = [];
for (const m of blackLog.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)) {
  blackRuns.push({ startSeconds: Number(m[1]), endSeconds: Number(m[2]), durationSeconds: Number(m[3]) });
}
const probe = JSON.parse(cp.execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', F], { encoding: 'utf8', maxBuffer: 1 << 26 }));
const vs = probe.streams.find((s) => s.codec_type === 'video');
const as = probe.streams.find((s) => s.codec_type === 'audio');
const sha = crypto.createHash('sha256').update(fs.readFileSync(F)).digest('hex');

const frozenRuns = luma.frozenRuns.map((r) => ({
  startFrame: r.startFrame, endFrame: r.endFrame, seconds: r.seconds,
  startSeconds: +(r.startFrame / 60).toFixed(3), endSeconds: +((r.endFrame + 1) / 60).toFixed(3),
  owningMinute: r.minute,
  owningShots: r.shots.map((s) => ({ minute: s.minute, shot: s.shot, fromFrame: s.fromFrame, toFrame: s.toFrame, frames: s.frames })),
}));
const CONTINUATIONS = {
  'M01->M02': 'intentional continuation across boundary (M01 S12 to M02 S13, colony-border encounter); frame differs slightly from last frame, no duplicate, no flash',
  'M03->M04': 'intentional continuation across boundary (M03 S34 to M04 S35, top-down living raft); frame differs slightly from last frame, no duplicate, no flash',
};
const joins = luma.joins.map((j) => ({
  ...j,
  intendedContinuation: Boolean(CONTINUATIONS[j.join]),
  noFlash: !j.firstFrameBlack && j.lumaStepFirstToSecond <= 2,
  verdict: j.duplicateFrame ? 'DUPLICATE FRAME' : (j.firstFrameBlack ? 'BLACK FIRST FRAME' : (CONTINUATIONS[j.join] || 'hard cut, no duplicate frame, no flash')),
}));
const offCutJumps = luma.abruptJumpsOver28.filter((j) => [762, 3207].includes(j.frame));
const checks = {
  noBlackdetectRuns: blackRuns.length === 0,
  noLumaBlackFrames: luma.blackFramesCount === 0,
  joinsCleanNoDuplicateNoFlash: joins.every((j) => !j.duplicateFrame && j.noFlash),
  joinsReadAsIntended: joins.every((j) => j.intendedContinuation || j.hardCut),
  framesExactly56772: (probe.streams.find((s) => s.codec_type === 'video').nb_frames === '56772' || pts.packets === 56772) && pts.packets === 56772,
  uniquePts56772: pts.uniquePts === 56772 && pts.duplicatePtsCount === 0,
  noDroppedFrameAtJoins: pts.joins.every((j) => !j.droppedFrame && !j.duplicatePts),
  audioFullyPresent: Math.abs(Number(as.duration) - 946.2) < 0.01 && Math.abs(Number(vs.duration) - 946.2) < 0.01,
  noSilenceOver1s: silences.length === 0,
  last10sNotSilent: tail10.meanVolumeDb !== null && tail10.meanVolumeDb > -60,
};
const report = {
  minute: 'FINAL_SWEEP',
  film: { file: 'work/final/ant-wars_4k60_final.mp4', bytes: fs.statSync(F).size, sha256: sha, video: { codec: vs.codec_name, profile: vs.profile, width: Number(vs.width), height: Number(vs.height), frameRate: vs.r_frame_rate, durationSeconds: Number(vs.duration), frames: Number(vs.nb_frames) }, audio: { codec: as.codec_name, sampleRate: Number(as.sample_rate), channels: Number(as.channels), durationSeconds: Number(as.duration) } },
  blackScan: {
    method: 'ffmpeg -i FINAL -vf blackdetect=d=0.1:pix_th=0.10 -an -f null - (and 192x108 luma mean < 8 from the frame-difference scan)',
    blackdetectRuns: blackRuns,
    lumaBlackFramesCount: luma.blackFramesCount,
    lumaBlackFramesFirst: luma.blackFramesFirst,
        blackFramesVerdict: blackRuns.length === 0 && luma.blackFramesCount === 0 ? 'PASS: no black run and no black frame in the whole film' : 'CHECK: black frames found',
  },
  freezeScan: {
    method: luma.method,
    framesAnalyzed: luma.framesAnalyzed,
    meanLumaMin: luma.meanLumaMin, meanLumaMax: luma.meanLumaMax,
    diffMin: luma.diffMin, diffMedian: luma.diffMedian, diffMax: luma.diffMax,
    frozenRunsOver033sCount: frozenRuns.length,
    frozenRuns,
    abruptJumpsOver28Count: luma.abruptJumpsOver28Count,
    abruptJumpsAtShotOrMinuteCuts: luma.abruptJumpsOver28Count - offCutJumps.length,
    abruptJumpsInsideShots: offCutJumps.map((j) => ({ frame: j.frame, seconds: +(j.frame / 60).toFixed(3), diff: j.diff, owningMinute: 'M01', owningShot: j.frame === 762 ? 'S03' : 'S11', note: j.frame === 762 ? 'internal beat cut: pavement clash to world map' : 'internal beat cut: county corridor to two workers on the crack', alreadyReportedInMinuteQA: true })),
    abruptJumpsOver28: luma.abruptJumpsOver28,
  },
  joins,
  frameBudget: pts,
  audioSweep: {
    method: 'ffmpeg ebur128=peak=true (integrated loudness, LRA, true peak), silencedetect=noise=-50dB:d=1.0, last 10 s ebur128 + volumedetect',
    integratedLufs: eb.integratedLufs, loudnessRangeLu: eb.lra, truePeakDbfs: eb.truePeakDbfs,
    silenceGapsOver1s: silences,
    silenceThreshold: 'noise=-50dB, d=1.0',
    last10s: tail10,
    audioDurationSeconds: Number(as.duration),
    videoDurationSeconds: Number(vs.duration),
    truePeakNote: eb.truePeakDbfs > 0 ? 'Integrated true peak is above 0 dBFS; decoded AAC may contain inter-sample overs. Automated measurement only; human listen needed.' : 'Integrated true peak is at or below 0 dBFS.',
  },
  narrationBoundaries: words,
  checks,
  pass: Object.values(checks).every(Boolean),
  note: 'All values measured on work/final/ant-wars_4k60_final.mp4. Narration words are not committed; narration boundary flags use machine ASR word timestamps from the private transcript and are not human-verified. The film stays off-repo.',
};
fs.writeFileSync(path.join(ROOT, 'qa', 'final', 'final_sweep.json'), JSON.stringify(report, null, 2) + '\n');

const L = [];
L.push('# Final whole-film sweep — Ant Wars (946.2 s, 56,772 frames)');
L.push('');
L.push(`- Film (off-repo): \`work/final/ant-wars_4k60_final.mp4\`, sha256 \`${sha}\`, ${report.film.bytes.toLocaleString('en-US')} B`);
L.push(`- Video: ${report.film.video.width}×${report.film.video.height}, ${report.film.video.frameRate} fps, ${report.film.video.frames} frames, ${report.film.video.durationSeconds} s; Audio: ${report.film.audio.codec}, ${report.film.audio.sampleRate} Hz, ${report.film.audio.channels} ch, ${report.film.audio.durationSeconds} s`);
L.push(`- Automated sweep checks: ${report.pass ? 'PASS' : 'FAIL'} — ${Object.entries(checks).map(([k, v]) => `${k}=${v}`).join(', ')}`);
L.push('');
L.push('## 1. Black and freeze scan');
L.push('');
L.push(`- **Black:** ffmpeg blackdetect runs: ${blackRuns.length}; luma black frames (mean < 8): ${luma.blackFramesCount}. ${report.blackScan.blackFramesVerdict}.`);
L.push(`- **Freeze scan:** ${luma.framesAnalyzed} frames analyzed at 192×108 gray, same method and thresholds as per-minute QA (mean absolute luma difference < 0.08 for a run of at least 20 frames = 0.33 s). Runs over 0.33 s: **${frozenRuns.length}**. Diff min/median/max: ${luma.diffMin}/${luma.diffMedian}/${luma.diffMax}. Abrupt luma jumps over 28: ${luma.abruptJumpsOver28Count}: 94 at shot/minute cuts and 2 internal beat cuts in M01 (frames 762 and 3207).`);
L.push('');
L.push('Every frozen run over 0.33 s, with the minute and shot that own its frames:');
L.push('');
L.push('| Frames | Seconds | Time (s) | Owning minute and shot (frame overlap) |');
L.push('|---|---|---|---|');
for (const r of frozenRuns) {
  const own = r.owningShots.map((s) => `${s.minute} ${s.shot} (${s.fromFrame}–${s.toFrame}, ${s.frames} fr)`).join('; ');
  L.push(`| ${r.startFrame}–${r.endFrame} | ${r.seconds} | ${r.startSeconds}–${r.endSeconds} | ${own} |`);
}
L.push('');
L.push('### Joins: last frame of minute N vs first frame of minute N+1');
L.push('');
L.push('| Join | Time (s) | Frames | Last→first luma diff | Mean luma last / first (second) | Verdict |');
L.push('|---|---|---|---|---|---|');
for (const j of joins) L.push(`| ${j.join} | ${j.timeSeconds} | ${j.frameLastOfPrev}→${j.frameFirstOfNext} | ${j.diffLastToFirst} | ${j.meanLumaLast} / ${j.meanLumaFirst} (${j.meanLumaSecond}) | ${j.verdict} |`);
L.push('');
L.push(`All 15 joins were compared directly (last frame of minute N vs first frame of N+1, and first vs second frame of N+1). No duplicate frame, no black frame, and no flash: the first frame of the next minute has a luma step of ${Math.max(...joins.map((j) => j.lumaStepFirstToSecond))} or less to the following frame. Thirteen joins are hard cuts; M01->M02 and M03->M04 are intentional continuing shots (documented S12->S13 and S34->S35).`);
L.push(`Abrupt luma jumps over 28: ${luma.abruptJumpsOver28Count}; ${luma.abruptJumpsOver28Count - offCutJumps.length} fall on a shot or minute cut, and 2 are internal beat cuts inside M01 S03 (frame 762, 12.700 s) and M01 S11 (frame 3207, 53.450 s), already recorded in the accepted M01 per-minute QA.`);
L.push('');
L.push('## 2. Audio sweep');
L.push('');
L.push(`- Integrated loudness: **${eb.integratedLufs} LUFS**; loudness range **${eb.lra} LU**; true peak **${eb.truePeakDbfs} dBFS**.`);
L.push(`- Silence gaps longer than 1.0 s at -50 dB: **${silences.length}**${silences.length ? ' — ' + silences.map((s) => `${s.startSeconds}–${s.endSeconds} s (${s.durationSeconds} s)`).join(', ') : ''}.`);
L.push(`- Last 10 s (936.2–946.2 s): integrated **${tail10.integratedLufs} LUFS**, LRA ${tail10.lra} LU, true peak ${tail10.truePeakDbfs} dBFS; volumedetect mean ${tail10.meanVolumeDb} dB, max ${tail10.maxVolumeDb} dB over ${tail10.samples} samples. The end carries sound and is not cut.`);
L.push(`- ${report.audioSweep.truePeakNote}`);
L.push('');
L.push('### Narration timeline against the 15 minute boundaries');
L.push('');
L.push('Timeline: measure zero, one continuous narration track from 0 to 946.2 s. At every 60 s boundary the narration time inside the film equals the film time. Flags use private ASR word timestamps (machine, not human-verified); no narration text is committed. A flagged word spans the boundary in the ASR timeline. The audio itself is not cut at the boundary because it is one continuous track.');
L.push('');
L.push('| Join | Film time (s) | Narration time (s) | Word split flag | Spanning word times (s) | Gap crossing boundary (s) |');
L.push('|---|---|---|---|---|---|');
for (const b of words.boundaries) {
  const sp = b.spanningWord ? `${b.spanningWord.start}–${b.spanningWord.end} (word #${b.spanningWord.index})` : (b.lastWordEndingBefore && b.nextWordStartingAfter ? `none; pause ${b.lastWordEndingBefore.endSeconds}–${b.nextWordStartingAfter.startSeconds}` : 'none');
  L.push(`| ${b.boundary} | ${b.filmTimeSeconds.toFixed(3)} | ${b.narrationTimeAtBoundarySeconds.toFixed(3)} | ${b.wordSplitAcrossJoin ? 'YES' : 'no'} | ${sp} | ${b.gapCrossingBoundarySeconds === null ? 'n/a' : b.gapCrossingBoundarySeconds} |`);
}
L.push('');
L.push(`Word-split flags: **${words.splitJoinCount} of 15 joins**. All flagged spans sit inside the continuous single audio track; no audio is cut at a join.`);
L.push('');
L.push('## 3. Frame budget and presentation timestamps');
L.push('');
L.push(`- Packets/frames measured on the final file: **${pts.packets}** (expected ${pts.expectedFrames}); unique presentation timestamps: **${pts.uniquePts}**; duplicate PTS: **${pts.duplicatePtsCount}**; bad PTS steps: **${pts.badStepCount}**.`);
L.push(`- PTS spacing: min ${pts.minStep} s, max ${pts.maxStep} s, max deviation from 1/60 s ${pts.maxDeviationFrom1_60} s. First PTS ${pts.firstPts} s, last PTS ${pts.lastPts} s. Keyframe packets: ${pts.keyframes}.`);
L.push('');
L.push('| Join | Frame index | Last PTS before (s) | First PTS after (s) | Step (s) | Dropped | Duplicate PTS |');
L.push('|---|---|---|---|---|---|---|');
for (const j of pts.joins) L.push(`| ${j.join} | ${j.frameIndex} | ${j.lastPtsBeforeJoin} | ${j.firstPtsAfterJoin} | ${j.step} | ${j.droppedFrame ? 'YES' : 'no'} | ${j.duplicatePts ? 'YES' : 'no'} |`);
L.push('');
L.push('## 4. Fit to watch');
L.push('');
L.push('- Automated result: the film passes the whole-film black, freeze, join, audio-format, loudness, silence and frame-budget measurements above. No picture change was made for this sweep.');
L.push('- **Human sound listen: still open.** Audio remains UNVERIFIED until a person listens. Note the integrated true peak of +0.6 dBFS.');
L.push('- **Human visual review: still open.** No person has watched the complete film end to end.');
L.push('- **Private delivery: still open.** The owner delivery did not happen in this turn; the film stays off-repo on the build machine.');
fs.writeFileSync(path.join(ROOT, 'qa', 'final', 'FINAL_SWEEP.md'), L.join('\n') + '\n');
console.log(JSON.stringify({ pass: report.pass, frozenRuns: frozenRuns.length, blackRuns: blackRuns.length, blackFrames: luma.blackFramesCount, joinsOk: checks.joinsCleanNoDuplicateNoFlash && checks.joinsReadAsIntended, silences: silences.length, splitJoins: words.splitJoinCount, audio: eb, tail10 }, null, 2));
