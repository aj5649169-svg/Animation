#!/usr/bin/env node
'use strict';
// Audio-free review proxy per minute: 1280x720 (or 960x540), 60/1 fps, H.264, NO audio track,
// strictly under 4 MB, committed in review/ on the branch. The 4K master stays local/private.
// Usage: node scripts/make_proxy.js --minute M01 [--height 720] [--targetBytes 3700000]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const FPS = 60;
const LIMIT = 4000000; // must be strictly under 4,000,000 bytes

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { out[argv[i].slice(2)] = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true; }
  }
  return out;
}
function sha256(file) {
  const h = crypto.createHash('sha256'); h.update(fs.readFileSync(file)); return h.digest('hex');
}
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${cmd} failed (${r.status}): ${(r.stderr || '').slice(-1500)}`);
  return r.stdout;
}
function probe(file) {
  const v = JSON.parse(run('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries',
    'stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_frames,duration,bit_rate', '-of', 'json', file])).streams[0];
  const a = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index,codec_name', '-of', 'json', file])).streams || [];
  return { video: v, audioStreams: a.length };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const minute = args.minute || 'M01';
  const height = +(args.height || 720);
  if (![540, 720].includes(height)) throw new Error('height must be 540 or 720');
  const width = height === 720 ? 1280 : 960;
  const target = +(args.targetBytes || 3700000);
  const src = path.join(ROOT, 'out', minute, `${minute}.mp4`);
  if (!fs.existsSync(src)) throw new Error('missing master: ' + src);
  const m = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'json', src])).streams[0];
  const expectedFrames = Number(m.nb_frames);
  if (!expectedFrames) throw new Error('master has no frame count');
  const dur = expectedFrames / FPS;
  const reviewDir = path.join(ROOT, 'review');
  fs.mkdirSync(reviewDir, { recursive: true });
  const outRel = `review/${minute}_proxy.mp4`;
  const out = path.join(ROOT, outRel);
  const work = path.join(ROOT, 'work');
  fs.mkdirSync(work, { recursive: true });
  const passlog = path.join(work, `proxy_pass_${minute}`);

  const attempts = [];
  for (let kbps = Math.floor((target * 8 / dur) / 1000 / 10) * 10; kbps >= 240; kbps -= 60) {
    const tmp = out + '.tmp.mp4';
    const vf = `scale=${width}:${height}:flags=lanczos,format=yuv420p`;
    const common = ['-y', '-v', 'error', '-i', src, '-an', '-vf', vf, '-r', '60', '-c:v', 'libx264', '-preset', 'veryfast',
      '-profile:v', 'high', '-level', '4.0', '-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps * 1.6)}k`, '-bufsize', `${Math.round(kbps * 3.2)}k`,
      '-g', '120', '-keyint_min', '60', '-bf', '2', '-x264-params', 'scenecut=0:open-gop=0', '-pix_fmt', 'yuv420p',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-passlogfile', passlog];
    run('ffmpeg', [...common, '-pass', '1', '-f', 'null', '/dev/null']);
    run('ffmpeg', [...common, '-pass', '2', '-movflags', '+faststart', '-f', 'mp4', tmp]);
    const size = fs.statSync(tmp).size;
    attempts.push({ kbps, bytes: size });
    if (size < LIMIT - 100000) {
      fs.renameSync(tmp, out);
      for (const ext of ['-0.log', '-0.log.mbtree', '']) { try { fs.unlinkSync(passlog + ext); } catch (e) {} }
      const pr = probe(out);
      const bytes = fs.statSync(out).size;
      const info = {
        minute, path: outRel, sha256: sha256(out), bytes,
        width: Number(pr.video.width), height: Number(pr.video.height), fps: pr.video.r_frame_rate,
        avgFps: pr.video.avg_frame_rate, codec: pr.video.codec_name, profile: pr.video.profile, pixFmt: pr.video.pix_fmt,
        frames: Number(pr.video.nb_read_frames), expectedFrames, durationSeconds: +(expectedFrames / FPS).toFixed(3),
        audioStreams: pr.audioStreams, limitBytes: LIMIT, sizeUnder4MB: bytes < LIMIT,
        bitrateKbps: kbps, passes: 2, encoder: 'libx264 veryfast', targetBytes: target, attempts,
        builtAt: new Date().toISOString(),
      };
      if (info.audioStreams !== 0) throw new Error('proxy unexpectedly has audio');
      if (info.frames !== expectedFrames || info.fps !== '60/1' || !info.sizeUnder4MB) throw new Error('proxy verification failed: ' + JSON.stringify(info));
      fs.writeFileSync(path.join(reviewDir, `${minute}_proxy.json`), JSON.stringify(info, null, 2));
      console.log(JSON.stringify(info, null, 2));
      return;
    }
    try { fs.unlinkSync(tmp); } catch (e) {}
    for (const ext of ['-0.log', '-0.log.mbtree', '']) { try { fs.unlinkSync(passlog + ext); } catch (e) {} }
  }
  throw new Error('could not bring proxy under 4 MB: ' + JSON.stringify(attempts));
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message || e); process.exit(1); }
}
