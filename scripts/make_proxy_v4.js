#!/usr/bin/env node
'use strict';
// RULES v4 review proxy recorder. Builds an audio-free 1280x720 30/1 H.264 review preview of a
// finished master on the build machine (never in the public repo) and writes review/<M>_proxy.json
// with file name, bytes, sha256, duration, size, frame rate, ffprobe video/audio facts, the full
// decode check, the build-machine path and the Drive review folder id.
// Usage: node scripts/make_proxy_v4.js --minute M01 [--master out/M01/M01.mp4]
//        [--ranges work/fix_previews/M01_ranges.json] [--driveFolderId <id>]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const REVIEW_FOLDER_ID = '1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ';
const REVIEW_FOLDER_NAME = 'Review';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true;
  }
  return out;
}
function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return r;
}
function must(cmd, args) {
  const r = run(cmd, args);
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed (${r.status}): ${(r.stderr || '').slice(-1500)}`);
  return r.stdout;
}
function probeVideo(file, countFrames) {
  const args = ['-v', 'error'];
  if (countFrames) args.push('-count_frames');
  args.push('-show_entries', 'stream=index,codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_frames,duration,bit_rate', '-of', 'json', file);
  const j = JSON.parse(must('ffprobe', args));
  const streams = j.streams || [];
  return { video: streams.find((s) => s.codec_type === 'video') || null, audio: streams.filter((s) => s.codec_type === 'audio') };
}
function decodeCheck(file) {
  const r = run('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-f', 'null', '-']);
  return { cmd: 'ffmpeg -v error -xerror -i FILE -f null -', exitCode: r.status, stderr: (r.stderr || '').trim().slice(-1000), pass: r.status === 0 && !(r.stderr || '').trim() };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const minute = args.minute;
  if (!minute) throw new Error('--minute is required');
  const master = path.resolve(ROOT, args.master || `out/${minute}/${minute}.mp4`);
  if (!fs.existsSync(master)) throw new Error('missing master: ' + master);
  const outDir = path.join(ROOT, 'work', 'proxies');
  fs.mkdirSync(outDir, { recursive: true });
  const fileName = `${minute}_review_1280x720_30fps.mp4`;
  const outFile = path.join(outDir, fileName);
  // 60 -> 30 fps by dropping every second source frame (no duplicated frames), 1280x720, audio-free.
  must('ffmpeg', ['-y', '-v', 'error', '-i', master, '-an', '-vf', 'select=\'not(mod(n,2))\',setpts=N/(30*TB),scale=1280:720:flags=lanczos,format=yuv420p',
    '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-profile:v', 'high', '-g', '60', '-keyint_min', '30', '-bf', '2',
    '-x264-params', 'scenecut=0:open-gop=0', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
    '-movflags', '+faststart', outFile]);
  const pr = probeVideo(outFile, true);
  if (!pr.video) throw new Error('proxy has no video stream');
  const dec = decodeCheck(outFile);
  const bytes = fs.statSync(outFile).size;
  const seconds = Math.round(parseFloat(pr.video.duration) * 1000) / 1000;
  // fixed-range previews (optional manifest from scripts/make_fix_previews.js)
  let ranges = [];
  if (args.ranges) {
    const rp = path.resolve(ROOT, args.ranges);
    if (fs.existsSync(rp)) {
      const manifest = JSON.parse(fs.readFileSync(rp, 'utf8'));
      for (const r of (Array.isArray(manifest) ? manifest : manifest.previews || [])) {
        const rf = path.resolve(ROOT, r.file);
        if (!fs.existsSync(rf)) throw new Error('missing fixed-range preview: ' + rf);
        const rpr = probeVideo(rf, true);
        const rdec = decodeCheck(rf);
        ranges.push({
          item: r.item, label: r.label || '', startSeconds: r.startSeconds, endSeconds: r.endSeconds,
          fileName: path.basename(rf), localPath: rf, bytes: fs.statSync(rf).size, sha256: sha256(rf),
          durationSeconds: Math.round(parseFloat(rpr.video.duration) * 1000) / 1000,
          width: Number(rpr.video.width), height: Number(rpr.video.height),
          fps: rpr.video.r_frame_rate, avgFps: rpr.video.avg_frame_rate, frames: Number(rpr.video.nb_read_frames),
          video: rpr.video, audio: rpr.audio, audioStreams: rpr.audio.length, decode: rdec,
        });
      }
    }
  }
  const info = {
    minute,
    repoPath: null,
    fileName,
    bytes,
    sha256: sha256(outFile),
    durationSeconds: seconds,
    width: Number(pr.video.width),
    height: Number(pr.video.height),
    fps: pr.video.r_frame_rate,
    avgFps: pr.video.avg_frame_rate,
    frames: Number(pr.video.nb_read_frames),
    video: pr.video,
    audio: pr.audio,
    audioStreams: pr.audio.length,
    decode: dec,
    localPath: outFile,
    driveFolderId: args.driveFolderId || REVIEW_FOLDER_ID,
    driveFolderName: REVIEW_FOLDER_NAME,
    note: 'Audio-free review proxy. The video stays on the build machine and in Drive; it is not committed to the public repository.',
    fixedRangePreviews: ranges,
    recordedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(ROOT, 'review', `${minute}_proxy.json`), JSON.stringify(info, null, 2));
  console.log(JSON.stringify({ minute, fileName, localPath: outFile, bytes, sha256: info.sha256, width: info.width, height: info.height, fps: info.fps, frames: info.frames, decodePass: dec.pass, fixedRangePreviews: ranges.length }, null, 2));
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message || e); process.exit(1); }
}
module.exports = { sha256, probeVideo, decodeCheck };
