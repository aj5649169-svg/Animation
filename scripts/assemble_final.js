// Assemble the 16-minute film in order, mux the narration once, verify, and write evidence.
// The film stays on the build machine (work/final). Only qa/final evidence goes to the repo.
//
// Usage: node scripts/assemble_final.js
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'work', 'final');
const QA = path.join(ROOT, 'qa', 'final');
const AUDIO = path.join(ROOT, 'private', 'input', 'narration.mp3');
const FINAL = path.join(OUT, 'ant-wars_4k60_final.mp4');
const VIDEO = path.join(OUT, 'ant-wars_video_only.mp4');
const MINUTES = Array.from({ length: 16 }, (_, i) => `M${String(i + 1).padStart(2, '0')}`);
const TOTAL_FRAMES = 56772;
const DURATION = 946.2;

function run(cmd, args, opts = {}) {
  const r = cp.spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1024 * 1024 * 64, ...opts });
  if (r.status !== 0 && !opts.allowFail) {
    throw new Error(`${cmd} ${args.join(' ')} failed (${r.status}): ${(r.stderr || '').slice(0, 800)}`);
  }
  return r;
}
function sha256(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}
function probeJson(args) {
  const r = run('ffprobe', ['-v', 'error', ...args, '-of', 'json']);
  return JSON.parse(r.stdout);
}

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(QA, { recursive: true });

const inputs = [];
for (const m of MINUTES) {
  const p = path.join(ROOT, 'out', m, `${m}_video_only.mp4`);
  if (!fs.existsSync(p)) throw new Error(`missing video-only master: ${p}`);
  inputs.push({ minute: m, file: `out/${m}/${m}_video_only.mp4`, bytes: fs.statSync(p).size, sha256: sha256(p) });
}
const listFile = path.join(OUT, 'concat_list.txt');
fs.writeFileSync(listFile, inputs.map((i) => `file '${path.join(ROOT, i.file).replace(/'/g, "'\\''")}'`).join('\n') + '\n');

// 1. Join the video-only minute masters in order. No re-encode, no frame loss.
run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', VIDEO]);

// 2. Mux the narration once from the private input master. Video is stream-copied.
run('ffmpeg', ['-y', '-v', 'error', '-i', VIDEO, '-i', AUDIO, '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
  '-t', String(DURATION), '-movflags', '+faststart', FINAL]);

// 3. Verify.
const info = probeJson(['-count_frames', '-show_streams', '-show_format', FINAL]);
const vs = info.streams.find((s) => s.codec_type === 'video');
const as = info.streams.find((s) => s.codec_type === 'audio');
const frames = Number(vs.nb_read_frames);
const videoDuration = Number(info.format.duration);
const audioDuration = Number(as.duration);
const decode = run('ffmpeg', ['-v', 'error', '-i', FINAL, '-f', 'null', '-'], { allowFail: true });
const decodeVideo = run('ffmpeg', ['-v', 'error', '-i', FINAL, '-map', '0:v:0', '-f', 'null', '-'], { allowFail: true });
const decodeAudio = run('ffmpeg', ['-v', 'error', '-i', FINAL, '-map', '0:a:0', '-f', 'null', '-'], { allowFail: true });

// Frame timestamps: check every consecutive PTS step is exactly 1/60 s, including all joins.
const ptsRaw = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', FINAL]).stdout.trim().split('\n').map(Number);
let badPts = 0;
let maxStepErr = 0;
for (let i = 1; i < ptsRaw.length; i++) {
  const err = Math.abs(ptsRaw[i] - ptsRaw[i - 1] - 1 / 60);
  if (err > 1e-4) badPts++;
  if (err > maxStepErr) maxStepErr = err;
}
const joinChecks = [];
for (let k = 1; k < 16; k++) {
  const b = k * 3600;
  const before = ptsRaw[b - 1], after = ptsRaw[b];
  joinChecks.push({ frame: b, fromMinute: `M${String(k).padStart(2, '0')}`, toMinute: `M${String(k + 1).padStart(2, '0')}`, ptsBefore: before, ptsAfter: after, step: +(after - before).toFixed(6), ok: Math.abs(after - before - 1 / 60) < 1e-4 });
}
const audioDrift = +(audioDuration - videoDuration).toFixed(4);
const checks = {
  width_3840: Number(vs.width) === 3840 && Number(vs.height) === 2160,
  fps_60_1: vs.r_frame_rate === '60/1' && vs.avg_frame_rate === '60/1',
  frames_56772: frames === TOTAL_FRAMES,
  duration_946_2: Math.abs(videoDuration - DURATION) < 0.05,
  audio_present: !!as && as.codec_name === 'aac' && Number(as.sample_rate) === 48000 && Number(as.channels) === 2,
  video_decode_clean: decodeVideo.status === 0 && decodeVideo.stderr.trim() === '',
  audio_decode_clean: decodeAudio.status === 0 && decodeAudio.stderr.trim() === '',
  pts_all_steps_one_sixtieth: badPts === 0 && ptsRaw.length === TOTAL_FRAMES,
  all_joins_continuous: joinChecks.every((j) => j.ok),
  audio_within_one_frame: Math.abs(audioDrift) <= 1 / 30,
};
const pass = Object.values(checks).every(Boolean);

// 4. Contact sheets across the whole film + ending sheet.
for (const f of fs.readdirSync(QA)) if (/^contact_.*\.jpg$/.test(f)) fs.unlinkSync(path.join(QA, f));
run('ffmpeg', ['-y', '-v', 'error', '-i', FINAL, '-vf', 'fps=1/10,scale=480:270,tile=4x4', '-frames:v', '6', '-q:v', '3', path.join(QA, 'contact_%02d.jpg')]);
run('ffmpeg', ['-y', '-v', 'error', '-ss', '945.6', '-i', FINAL, '-vf', 'fps=10,scale=480:270,tile=3x2', '-frames:v', '1', '-q:v', '3', path.join(QA, 'contact_ending.jpg')]);

const report = {
  minute: 'FINAL',
  film: { file: 'work/final/ant-wars_4k60_final.mp4', bytes: fs.statSync(FINAL).size, sha256: sha256(FINAL), width: Number(vs.width), height: Number(vs.height), frameRate: vs.r_frame_rate, frames, videoDuration: +videoDuration.toFixed(4), audioCodec: as.codec_name, audioDuration: +audioDuration.toFixed(4), audioStreams: info.streams.filter((s) => s.codec_type === 'audio').length, videoStreams: info.streams.filter((s) => s.codec_type === 'video').length },
  audioSource: { file: 'private/input/narration.mp3', sha256: sha256(AUDIO) },
  inputs,
  joins: joinChecks,
  checks,
  pass,
  contactSheets: fs.readdirSync(QA).filter((f) => /^contact_.*\.jpg$/.test(f)).sort(),
  note: 'The film stays on the build machine. This report and the contact sheets are the committed assembly evidence.',
  audioReview: 'UNVERIFIED (automated stream/decode checks only; needs a human listen)',
};
fs.writeFileSync(path.join(QA, 'assembly_report.json'), JSON.stringify(report, null, 2) + '\n');
const lines = [
  '# Final assembly — Ant Wars, 16 minutes',
  '',
  `- Film (off-repo): \`${report.film.file}\``,
  `- SHA-256: \`${report.film.sha256}\``,
  `- Bytes: ${report.film.bytes}`,
  `- Video: ${report.film.width}×${report.film.height}, ${report.film.frameRate} fps, ${report.film.frames} decoded frames, ${report.film.videoDuration} s`,
  `- Audio: ${report.film.audioCodec}, ${report.film.audioDuration} s, muxed once from \`private/input/narration.mp3\` (sha256 \`${report.audioSource.sha256}\`), drift ${audioDrift} s`,
  `- Automated checks: ${pass ? 'PASS' : 'FAIL'} — ${Object.entries(checks).map(([k, v]) => `${k}=${v}`).join(', ')}`,
  `- Join PTS steps (all 15 minute joins): ${joinChecks.every((j) => j.ok) ? 'all exactly 1/60 s' : 'FAILED'}`,
  `- Contact sheets: ${report.contactSheets.join(', ')}`,
  `- Audio review: ${report.audioReview}`,
  '',
];
fs.writeFileSync(path.join(QA, 'ASSEMBLY.md'), lines.join('\n'));
console.log(JSON.stringify({ pass, frames, videoDuration, audioDuration, audioDrift, badPts, checks, sha256: report.film.sha256, bytes: report.film.bytes }, null, 2));
if (!pass) process.exit(1);
