#!/usr/bin/env node
'use strict';
// Streamed vector renderer -> FFmpeg. Native output: 3840x2160, 60/1 fps, H.264 High@5.2.
// Usage:
//   node src/render.js range --minute M01 --start 0 --end 900 --out out/M01/part.mp4
//   node src/render.js minute --minute M01 --audio private/input/narration.mp3
//   node src/render.js preview --minute M01 --start 0 --end 3600 --scale 0.5 --fps 30
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const { Renderer, FPS, MINUTES, M01_SHOTS, shotForFrame } = require('./shots/m01');

const ROOT = path.join(__dirname, '..');

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true;
      out[k] = v;
    } else out._.push(a);
  }
  return out;
}

function sha256(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    const s = fs.createReadStream(file);
    s.on('error', reject); s.on('data', (d) => h.update(d)); s.on('end', () => resolve(h.digest('hex')));
  });
}

function ffmpegEncoderArgs({ encoder, preset, crf, width, height, fpsOut }) {
  const common = [
    '-an',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-profile:v', 'high', '-level', '5.2',
  ];
  if (encoder === 'h264_nvenc') {
    return ['-c:v', 'h264_nvenc', '-preset', preset || 'p5', '-tune', 'hq', '-rc', 'vbr', '-cq', String(crf || 20),
      '-b:v', '0', '-maxrate', '80M', '-bufsize', '160M', '-g', '120', '-bf', '2', ...common];
  }
  return ['-c:v', 'libx264', '-preset', preset || 'veryfast', '-crf', String(crf || 17),
    '-g', '120', '-keyint_min', '60', '-bf', '2', '-x264-params', 'scenecut=0:open-gop=0', ...common];
}

// Render frames [startFrame, endFrame) with absolute timeline time = frame / 60.
// Output fps can be lower for previews; frames are sampled every `frameStep` source frames.
async function renderRange(opts) {
  const {
    minute = 'M01', startFrame, endFrame, outFile, width = 3840, height = 2160,
    encoder = 'libx264', preset, crf, fpsOut = 60, frameStep = 1, onProgress,
  } = opts;
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const tmp = outFile + '.tmp';
  const ffArgs = [
    '-y', '-loglevel', 'error', '-nostats',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(FPS / frameStep), '-i', 'pipe:0',
    ...ffmpegEncoderArgs({ encoder, preset, crf, width, height, fpsOut }),
    '-r', String(fpsOut), '-movflags', '+faststart', '-f', 'mp4', tmp,
  ];
  const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'pipe', 'pipe'] });
  let ffErr = '';
  ff.stderr.on('data', (d) => { ffErr += d.toString(); });
  ff.stdout.on('data', () => {});
  const done = new Promise((resolve) => ff.on('close', (code) => resolve(code)));

  const renderer = new Renderer(minute);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const frameTimes = [];
  let frames = 0;
  const stats = { start: Date.now(), drawMs: 0, writeMs: 0 };

  for (let f = startFrame; f < endFrame; f += frameStep) {
    const t0 = process.hrtime.bigint();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    // scene draws in 1920x1080 design units, scaled by (width/1920)
    const scene = renderer.ensure(shotForFrame(f, minute));
    ctx.scale(width / 1920, height / 1080);
    const tAbs = f / FPS;
    scene.draw(ctx, tAbs, f);
    ctx.restore();
    const buf = canvas.data(); // RGBA raw pixels
    const t1 = process.hrtime.bigint();
    stats.drawMs += Number(t1 - t0) / 1e6;
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    const t2 = process.hrtime.bigint();
    stats.writeMs += Number(t2 - t1) / 1e6;
    frames++;
    if (onProgress && frames % 30 === 0) {
      const el = (Date.now() - stats.start) / 1000;
      onProgress({ frames, total: Math.ceil((endFrame - startFrame) / frameStep), fps: frames / el, elapsed: el, rssMB: Math.round(process.memoryUsage().rss / 1048576) });
    }
  }
  ff.stdin.end();
  const code = await done;
  const elapsed = (Date.now() - stats.start) / 1000;
  if (code !== 0) {
    try { fs.unlinkSync(tmp); } catch (e) {}
    throw new Error(`ffmpeg exited ${code}: ${ffErr.slice(-2000)}`);
  }
  fs.renameSync(tmp, outFile);
  const outFrames = Math.ceil((endFrame - startFrame) / frameStep);
  return {
    outFile, frames: outFrames, sourceRange: [startFrame, endFrame], frameStep,
    width, height, fps: fpsOut, encoder: encoder === 'h264_nvenc' ? `h264_nvenc(${preset || 'p5'})` : `libx264(${preset || 'veryfast'}, crf ${crf || 17})`,
    elapsedSeconds: +elapsed.toFixed(2), fpsSustained: +(outFrames / elapsed).toFixed(3),
    drawMsPerFrame: +(stats.drawMs / outFrames).toFixed(2), writeMsPerFrame: +(stats.writeMs / outFrames).toFixed(2),
    peakRssMB: Math.round(process.memoryUsage().rss / 1048576),
    buildCount: renderer.buildCount,
    sha256: await sha256(outFile), bytes: fs.statSync(outFile).size,
  };
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed (${r.status}): ${(r.stderr || '').slice(-1500)}`);
  return r.stdout;
}

function ffprobeVideo(file) {
  const out = run('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries',
    'stream=codec_name,profile,level,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_frames,duration', '-of', 'json', file]);
  return JSON.parse(out).streams[0];
}

async function renderMinute(opts) {
  const { minute = 'M01', audio, chunkSeconds = 15, encoder = 'libx264', preset, crf, force = false } = opts;
  if (minute !== 'M01') throw new Error('only M01 scenes exist at this time');
  const range = MINUTES[minute];
  const outDir = path.join(ROOT, 'out', minute);
  fs.mkdirSync(outDir, { recursive: true });
  const manifestPath = path.join(outDir, 'render_manifest.json');
  let manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { minute, range, fps: FPS, chunks: [], complete: false };
  const chunkFrames = chunkSeconds * FPS;
  const parts = [];
  const totalStart = Date.now();
  for (let s = range.start; s < range.end; s += chunkFrames) {
    const e = Math.min(range.end, s + chunkFrames);
    const name = `${minute}_part_${String(s).padStart(6, '0')}_${String(e).padStart(6, '0')}.mp4`;
    const file = path.join(outDir, name);
    let entry = manifest.chunks.find((c) => c.start === s && c.end === e);
    let valid = false;
    if (!force && entry && fs.existsSync(file)) {
      try {
        const probe = ffprobeVideo(file);
        const sha = await sha256(file);
        if (Number(probe.nb_read_frames) === (e - s) && sha === entry.sha256 && entry.encoder === (encoder === 'h264_nvenc' ? `h264_nvenc(${preset || 'p5'})` : `libx264(${preset || 'veryfast'}, crf ${crf || 17})`)) valid = true;
      } catch (err) { valid = false; }
    }
    if (!valid) {
      console.log(`[${minute}] rendering chunk ${s}-${e} ...`);
      const res = await renderRange({
        minute, startFrame: s, endFrame: e, outFile: file, encoder, preset, crf,
        onProgress: (p) => { if (p.frames % 300 === 0) console.log(`  frame ${p.frames}/${p.total} ${p.fps.toFixed(2)} fps, rss ${p.rssMB} MB`); },
      });
      console.log(`[${minute}] chunk ${s}-${e} done in ${res.elapsedSeconds}s (${res.fpsSustained} fps)`);
      entry = { start: s, end: e, file: name, ...res };
      manifest.chunks = manifest.chunks.filter((c) => !(c.start === s && c.end === e));
      manifest.chunks.push(entry);
      manifest.chunks.sort((a, b) => a.start - b.start);
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    } else {
      console.log(`[${minute}] chunk ${s}-${e} verified, reusing`);
    }
    parts.push({ file, entry });
  }
  // concat video parts (stream copy)
  const listFile = path.join(outDir, 'concat_list.txt');
  fs.writeFileSync(listFile, parts.map((p) => `file '${p.file.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
  const videoOnly = path.join(outDir, `${minute}_video_only.mp4`);
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', '-movflags', '+faststart', videoOnly]);
  const finalOut = path.join(outDir, `${minute}.mp4`);
  const dur = (range.end - range.start) / FPS;
  if (audio) {
    const audioStart = range.start / FPS;
    run('ffmpeg', ['-y', '-v', 'error', '-i', videoOnly, '-ss', String(audioStart), '-t', String(dur), '-i', audio,
      '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      '-t', String(dur), '-movflags', '+faststart', finalOut]);
  } else {
    fs.copyFileSync(videoOnly, finalOut);
  }
  const probe = ffprobeVideo(finalOut);
  manifest.complete = true;
  manifest.final = {
    file: `${minute}.mp4`, tf: range, sha256: await sha256(finalOut), bytes: fs.statSync(finalOut).size,
    fpsSustained: +(((range.end - range.start) / ((Date.now() - totalStart) / 1000))).toFixed(3),
    elapsedSeconds: +((Date.now() - totalStart) / 1000).toFixed(1),
    probe, audioMuxed: !!audio, audio: audio ? path.basename(audio) : null,
    builtAt: new Date().toISOString(),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  return manifest;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (cmd === 'range') {
    const start = +(args.start ?? 0), end = +(args.end ?? 180);
    const out = args.out || `out/M01/range_${start}_${end}.mp4`;
    const res = await renderRange({ minute: args.minute || 'M01', startFrame: start, endFrame: end, outFile: out,
      encoder: args.encoder || 'libx264', preset: args.preset, crf: args.crf ? +args.crf : undefined,
      onProgress: (p) => { if (p.frames % 60 === 0) console.log(`frame ${p.frames}/${p.total} ${p.fps.toFixed(2)} fps rss ${p.rssMB}MB`); } });
    console.log(JSON.stringify(res, null, 2));
  } else if (cmd === 'minute') {
    const res = await renderMinute({ minute: args.minute || 'M01', audio: args.audio, chunkSeconds: args.chunkSeconds ? +args.chunkSeconds : 15,
      encoder: args.encoder || 'libx264', preset: args.preset, crf: args.crf ? +args.crf : undefined, force: !!args.force });
    console.log(JSON.stringify(res.final, null, 2));
  } else if (cmd === 'details') {
    const r = new Renderer(args.minute || 'M01');
    const details = r.allDetails();
    const out = args.out || `qa/${args.minute || 'M01'}/scene_details.json`;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify({ minute: args.minute || 'M01', fps: FPS, shots: details }, null, 2));
    console.log('wrote', out, details.map((d) => `${d.shotId}: ${d.details.pass ? 'PASS' : 'FAIL'} fg=${d.details.foreground.total} bg=${d.details.background.total}`).join(' | '));
  } else {
    console.error('usage: render.js [range|minute|details] ...');
    process.exit(2);
  }
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { renderRange, renderMinute, ffprobeVideo, ffmpegEncoderArgs, parseArgs, sha256 };
