#!/usr/bin/env node
'use strict';
// Builds 1280x720 30 fps fixed-range preview clips on the build machine for FIXES-M01-M04 and
// the M04->M05 hand-off, then writes work/fix_previews/<M>_ranges.json for make_proxy_v4.js.
// No audio, no video committed to the repo (work/ is gitignored).
// Usage: node scripts/make_fix_previews.js [--minute M01] [--force]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { renderRange } = require('../src/render');

const ROOT = path.join(__dirname, '..');

// start/end in absolute seconds; frames are start*60 .. end*60 (source 60 fps, every 2nd frame -> 30 fps)
const PREVIEWS = {
  M01: [
    { item: 1, label: 'S02 drop dive: extended background, no bottom black band', startSeconds: 6.2, endSeconds: 10.2 },
    { item: 2, label: 'S06 front line: heap and fighting pairs spaced, no dark blob', startSeconds: 22.5, endSeconds: 29.9 },
    { item: 2, label: 'S07 wide front line: spaced pairs and staggered columns', startSeconds: 30.1, endSeconds: 32.8 },
  ],
  M02: [
    { item: 3, label: 'S20 braced border rows with safe pitch', startSeconds: 102.4, endSeconds: 105.4 },
    { item: 3, label: 'S21 four staggered depth rows, no overlapping mass', startSeconds: 105.6, endSeconds: 113.7 },
    { item: 3, label: 'S22 closer day-later line and staggered pile', startSeconds: 113.9, endSeconds: 119.95 },
  ],
  M03: [
    { item: 11, label: 'S23 closer garden framing with fence, planting and treeline', startSeconds: 120.1, endSeconds: 122.9 },
    { item: 11, label: 'S24 closer garden framing, readable workers', startSeconds: 123.1, endSeconds: 127.9 },
    { item: 12, label: 'S25 facing ants with clear crossed-out measuring tape', startSeconds: 128.2, endSeconds: 133.6 },
    { item: 5, label: 'S33 small raft: top-down ant bodies and shaped clouds', startSeconds: 165.1, endSeconds: 170.9 },
    { item: 4, label: 'S34 raft: plate entry, top-down worker raft and distinct queens', startSeconds: 171.1, endSeconds: 179.9 },
  ],
  M04: [
    { item: 5, label: 'S35 raft on the chart: top-down ant rig, distinct queens', startSeconds: 180.1, endSeconds: 184.2 },
    { item: 6, label: 'S36 South America chart: shaped clouds replace dark smudges, raft rig', startSeconds: 184.4, endSeconds: 189.9 },
    { item: 6, label: 'S37 chart: shaped drifting clouds', startSeconds: 190.1, endSeconds: 195.6 },
    { item: 7, label: 'S38 hold: SUGAR/COFFEE/PRODUCE boards clear above workers', startSeconds: 195.8, endSeconds: 200.95 },
    { item: 8, label: 'S39 stowaways: shared top-down ant rig in the crate', startSeconds: 201.1, endSeconds: 205.7 },
    { item: 6, label: 'S40 chart: shaped drifting clouds', startSeconds: 205.9, endSeconds: 210.9 },
    { item: 11, label: 'S41 closer garden framing, readable natives and Argentine ants', startSeconds: 211.1, endSeconds: 215.9 },
    { item: 11, label: 'S42 closer framing, shaped clouds, richer background', startSeconds: 216.1, endSeconds: 220.9 },
    { item: 11, label: 'S43 closer framing at the meeting point', startSeconds: 221.1, endSeconds: 226.9 },
    { item: 9, label: 'S46 swarm across four depth layers', startSeconds: 236.05, endSeconds: 239.95 },
  ],
  M05: [
    { item: 0, label: 'M04-M05 hand-off (open defect): S46 swarm march continues through the narration tail 240.0-241.7 s, then cross-dissolves to the chart', startSeconds: 240.0, endSeconds: 241.73 },
  ],
  M06: [
    { item: 10, label: 'S63 split compare: barcode strips and labels clear of the title plate', startSeconds: 330.6, endSeconds: 333.2 },
  ],
  M07: [
    { item: 10, label: 'S70 split compare: main and shifted barcode strips clear of the title plate', startSeconds: 371.0, endSeconds: 374.0 },
  ],
  M08: [
    { item: 10, label: 'S78 planned shot: icon list labels clear and 56 px minimum, camera push moves the frame', startSeconds: 421.0, endSeconds: 423.6 },
  ],
  M09: [
    { item: 10, label: 'S91 map plate moved top-right so its title clears the map label; camera push moves', startSeconds: 496.8, endSeconds: 499.8 },
  ],
  M10: [
    { item: 10, label: 'S99 plate moved bottom-left clear of the annotation label', startSeconds: 562.5, endSeconds: 565.5 },
    { item: 10, label: 'S103 plate moved bottom-left clear of the annotation label', startSeconds: 589.7, endSeconds: 592.5 },
    { item: 10, label: 'S104 volume chart labels scaled explicitly and inside the frame', startSeconds: 595.5, endSeconds: 598.5 },
  ],
  M11: [
    { item: 10, label: 'S106 plate moved bottom-left clear of the annotation label', startSeconds: 606.0, endSeconds: 609.0 },
    { item: 10, label: 'S108 plate moved left clear of the map label', startSeconds: 620.2, endSeconds: 623.2 },
  ],
  M12: [
    { item: 10, label: 'S115 planned shot: labels inside the frame, camera and action move', startSeconds: 661.0, endSeconds: 664.0 },
  ],
  M13: [
    { item: 10, label: 'S126 planned shot: labels inside the frame, reticle and camera move', startSeconds: 721.0, endSeconds: 724.0 },
  ],
  M14: [
    { item: 10, label: 'S146 chip moved left inside the frame', startSeconds: 832.0, endSeconds: 835.0 },
    { item: 12, label: 'S147 right chip moved left inside the frame', startSeconds: 838.2, endSeconds: 839.8 },
  ],
  M15: [
    { item: 10, label: 'S151 right chip moved left inside the frame', startSeconds: 864.0, endSeconds: 867.0 },
    { item: 10, label: 'S153 barcodes moved down clear of the title plate', startSeconds: 876.0, endSeconds: 879.0 },
  ],
  M16: [
    { item: 10, label: 'S161 closing question card draws both lines inside the frame', startSeconds: 932.0, endSeconds: 935.0 },
  ],
};

function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function parseArgs(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true;
  return o;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const minutes = args.minute ? [args.minute] : Object.keys(PREVIEWS);
  for (const minute of minutes) {
    const list = PREVIEWS[minute] || [];
    const outDir = path.join(ROOT, 'work', 'fix_previews');
    fs.mkdirSync(outDir, { recursive: true });
    const entries = [];
    let n = 0;
    for (const p of list) {
      n++;
      const slug = `${minute}_${String(n).padStart(2, '0')}_item${p.item}_${p.startSeconds.toFixed(1)}-${p.endSeconds.toFixed(1)}s_1280x720_30fps.mp4`;
      const outFile = path.join(outDir, slug);
      const startFrame = Math.round(p.startSeconds * 60), endFrame = Math.round(p.endSeconds * 60);
      let facts = null;
      if (!args.force && fs.existsSync(outFile) && fs.existsSync(outFile + '.json')) {
        facts = JSON.parse(fs.readFileSync(outFile + '.json', 'utf8'));
        console.log(`[${minute}] ${slug} exists, reusing`);
      } else {
        console.log(`[${minute}] rendering ${slug} frames ${startFrame}-${endFrame} ...`);
        const res = await renderRange({
          minute, startFrame, endFrame, outFile, width: 1280, height: 720, fpsOut: 30, frameStep: 2,
          encoder: 'libx264', preset: 'veryfast', crf: 20,
        });
        const probe = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,avg_frame_rate,nb_read_frames,duration', '-of', 'json', outFile], { encoding: 'utf8' });
        const st = JSON.parse(probe.stdout).streams[0];
        const dec = spawnSync('ffmpeg', ['-v', 'error', '-xerror', '-i', outFile, '-f', 'null', '-'], { encoding: 'utf8' });
        facts = {
          item: p.item, label: p.label, startSeconds: p.startSeconds, endSeconds: p.endSeconds,
          file: path.relative(ROOT, outFile),
          bytes: fs.statSync(outFile).size, sha256: sha256(outFile),
          durationSeconds: Math.round(parseFloat(st.duration) * 1000) / 1000,
          width: Number(st.width), height: Number(st.height),
          fps: st.r_frame_rate, avgFps: st.avg_frame_rate, frames: Number(st.nb_read_frames),
          audioStreams: 0,
          decode: { exitCode: dec.status, stderr: (dec.stderr || '').trim().slice(-500), pass: dec.status === 0 && !(dec.stderr || '').trim() },
          sourceRange: [startFrame, endFrame], renderSeconds: res.elapsedSeconds, renderFps: res.fpsSustained,
          renderedAt: new Date().toISOString(),
        };
        fs.writeFileSync(outFile + '.json', JSON.stringify(facts, null, 2));
        console.log(`[${minute}] done ${slug} ${facts.frames} frames ${facts.durationSeconds}s ${res.fpsSustained} fps`);
      }
      entries.push(facts);
    }
    const manifest = { minute, previews: entries };
    const mf = path.join(outDir, `${minute}_ranges.json`);
    fs.writeFileSync(mf, JSON.stringify(manifest, null, 2));
    console.log(`[${minute}] wrote ${path.relative(ROOT, mf)} (${entries.length} previews)`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
