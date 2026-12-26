#!/usr/bin/env node
'use strict';
// Writes qa/<M>/QA_<M>.md for a re-rendered minute after the RULES v4 fix pass, from
// qa_automated.json, render_manifest.json and review/<M>_proxy.json (proxy + fixed-range previews).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');

const SHOTS = {
  M01: 'S01–S12, [0, 3600) = 00:00.000–01:00.000',
  M02: 'S13–S22, [3600, 7200) = 01:00.000–02:00.000',
  M03: 'S23–S34, [7200, 10800) = 02:00.000–03:00.000',
  M04: 'S35–S46, [10800, 14400) = 03:00.000–04:00.000',
  M05: 'S47 hand-off range 240.0–241.73 s only ([14400, 14504)) — M05 batch NOT started',
  M06: 'S58–S67, [18000, 21600) = 05:00.000–06:00.000',
  M07: 'S68–S77, [21600, 25200) = 06:00.000–07:00.000',
  M08: 'S78–S87, [25200, 28800) = 07:00.000–08:00.000',
  M09: 'S88–S95, [28800, 32400) = 08:00.000–09:00.000',
  M10: 'S96–S104, [32400, 36000) = 09:00.000–10:00.000',
  M11: 'S105–S114, [36000, 39600) = 10:00.000–11:00.000',
  M12: 'S115–S124, [39600, 43200) = 11:00.000–12:00.000',
  M13: 'S126–S136, [43200, 46800) = 12:00.000–13:00.000',
  M14: 'S137–S147, [46800, 50400) = 13:00.000–14:00.000',
  M15: 'S148–S156, [50400, 54000) = 14:00.000–15:00.000',
  M16: 'S157–S162, [54000, 56772) = 15:00.000–15:46.200',
};

const FIXES = {
  M01: [
    'Item 1 — S02 dive camera: `src/scenes/s02_drop.js` background now extends by 420 design px on every side (layer canvas 2760×1920 design = 5520×3840 native content) so the dropping camera never exposes the frame edge. No bottom black band.',
    'Item 2 — S06/S07 crowd blob: `src/scenes/s04_battle.js` — body heap re-laid into 3 depth rows with safe within-row pitch (`src/engine/crowd.js` minPitch) and spread wider; fighting pairs spread across the line; carrier columns and dust reduced. S07 pair layout spread out.',
    'Item 10 — Typography: shared `src/engine/type.js` (`drawText` clamps every font to MIN_LABEL_PX = 56 design px and records labels; `drawPlate`/`drawChip` shared, auto-size/wrap; map/art direct fonts clamped via `clampFont`).',
  ],
  M02: [
    'Item 3 — S20/S21/S22 dense rows: `src/scenes/m02_side.js` — S20 3 depth rows re-pitched (min 134 px); S21 4 depth rows (y 794/826/860/896), 6 per side per row at pitch 116 px and safe 58·s front offset; workers walk in their own lanes (travel constant per row) so lanes never converge. S22 re-laid as 4 depth rows of pre-computed slots (12 old + 20 arrivals + 6 holders), all within-row pitches above minPitch and row gaps >= 24 px.',
    'Item 11 — S22 closer framing: camera zoom raised to 1.24–1.32 centred at y 560 (less empty sky, larger ants); background is the shared `src/art/pavement.js` layer.',
    'Item 10 — Labels at 56 px minimum via shared typography; title plates auto-height and chips moved below plates (no plate/chip overlap).',
  ],
  M03: [
    'Item 10 — Typography: all labels now >= 56 design px (10.5 px em at 360 px wide, 56 px at 1080p) via `src/engine/type.js`; shared `drawPlate`/`drawChip` replaced the three local copies.',
    'Item 11 — S23–S25 closer framing (zoom 1.12–1.19 centred y 580–600) + shared garden asset `src/art/m03art.js` buildGarden enriched with 14 treeline canopies, 18 fence posts + rails, 16 climbing plants/flowers, overhanging branches and leaf clusters (bg detail 250–264, up from 101–120 in these shots).',
    'Item 12 — S25 crossed-out 30-mile border: `src/scenes/m03_scenes.js` redraws a clear measuring tape between two nest stakes with ticks, then a bold amber X with dark casing; chip "not a 30-mile militarized border" moved below the plate; second chip "just a few metres between nests".',
    'Item 4 + 5 — S33/S34 raft: `src/rig/topdown.js` TopDownAnt bodies replace the red dash/ellipse lattice in S33 (14 workers) and S34 (linked worker raft, scale 1.42 in lattice spacing 54×46; 3 amber queens with crown and wing pads at scale 2.05, spread ±158 px so each is distinct). S34 plate now slides in from the left with easeOutCubic over 0.5 s at 171.35 s and is fully on screen by 171.85 s (auto width/height, readable).',
    'Item 6 — S33 drifting sky smudges replaced by shared `src/engine/atmosphere.js` `driftingClouds` (shaped cream cloud + soft offset shadow).',
  ],
  M04: [
    'Item 5 — S35/S36 raft: S35 inherits the redrawn S34 raft (TopDownAnt workers + 3 amber crowned queens); S36 small raft on the South America chart draws 16 TopDownAnt workers + 3 TopDownAnt queens (`src/scenes/m04_scenes.js`).',
    'Item 6 — S36/S37/S40/S42 sky smudges replaced by shared `driftingClouds` from `src/engine/atmosphere.js` (recognisable cloud forms with offset shadows, never soft dark blobs).',
    'Item 7 — S38 crate words: `COFFEE`/`PRODUCE`/`SUGAR` stencil boards are now drawn after the ants on opaque dark boards at 64 px, and worker climb is limited to 24 px, so words stay fully clear.',
    'Item 8 — S39 stowaways: shared `TopDownAnt` rig (legs, elbowed antennae, mandibles, gaster) on a staggered 10×3 grid at scale 1.5 inside the crate, replacing the brown ellipse placeholders.',
    'Item 9 — S46 swarm: new shared asset `src/art/swarm.js` buildSwarm — 46 workers across four depth planes (y 792/820/852/892, scale 0.92–1.36, 11–12 per plane, pitch 250–332 design px), slow pull-back, dust between layers. S46 and the M05 hand-off use the same asset.',
    'Item 11 — S41–S43 closer framing (zoom 1.12–1.20 centred y 600–620), larger natives (0.96–1.02) and Argentine workers (1.5–1.58) in S42, richer shared garden background (treeline/fence/planting).',
    'Item 10 — Labels at 56 px minimum via shared typography; plates auto-size and no plate/chip overlap.',
    'Hand-off defect (240.0–241.7 s): `src/scenes/m05_scenes.js` S47 now continues the shared swarm march (same absolute-time motion and camera as S46 exit) from 240.0 to 241.42 s, then cross-dissolves to the world chart over 241.42–241.72 s; chart rings/plate start after 241.73 s. The M04 master itself still ends at 240.0 s; the continuation lives in M05 S47 (batch M05 not started otherwise).',
  ],
  M05: [
    'Hand-off defect (240.0–241.7 s): M05 S47 opens with the shared `src/art/swarm.js` swarm march (continues S46 exactly, absolute time) through the narration tail (ends 241.29 s), then cross-dissolves to the illustrative world chart at 241.42–241.72 s; plate enters at 241.85 s. Only a 240.0–241.7 s preview was rendered; M05 is NOT rendered, QAed as a minute, or PASSed.',
  ],
  M06: [
    'Planned shots S58–S67 rendered at 4K60 through `src/scenes/planned_scene.js` and `src/shotkit/render.js`; the template camera now receives the shot `t0`/`t1` (it previously used absolute time with a 5 s default, so camera moves were stuck at the end position). All M06 shots now move as designed.',
    'Label-layout pass (56 px minimum): labels >= 32 px are clamped to 56 px and record their box; map micro-text under 32 px (graticule, scale notes, tiny place names) is drawn at its designed size and is not a label. S63 barcode strips moved to y 350 so their labels clear the title plate. 0 overflow or overlap on all 30 audited frames.',
  ],
  M07: [
    'Planned shots S68–S77 rendered at 4K60 through the planned-shot bridge with the template camera fix (`t0`/`t1` forwarded so push, pull, pan and track moves animate).',
    'Label-layout pass (56 px minimum): S70 barcode strips moved to y 350 so their labels clear the title plate. 0 overflow or overlap on all 30 audited frames.',
  ],
  M08: [
    'Planned shots S78–S87 rendered at 4K60 through the planned-shot bridge. Label-layout audit before render: 30 frames, 87 labels, 0 overflow, 0 overlap. Recorded labels stay >= 56 px; micro-text under 32 px is map/art detail.',
  ],
  M09: [
    'Planned shots S88–S95 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S91 title plate moved to top-right so it clears the map label "30-mile front · one year of casualties". Audit after the move: 24 frames, 81 labels, 0 overflow, 0 overlap.',
  ],
  M10: [
    'Planned shots S96–S104 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S99 and S103 title plates moved to bottom-left (y 880) so they clear the top annotation labels; overlay.chartVolume in S104 now scales its coordinates explicitly so "1,000,000 dead workers", "≈" and "a couple of standard trash bags" stay inside the frame. Audit after the moves: 27 frames, 96 labels, 0 overflow, 0 overlap.',
  ],
  M11: [
    'Planned shots S105–S114 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S106 title plate moved bottom-left (y 880) clear of the top annotation; S108 title plate moved to x 1010 clear of the map label "30-mile front · one year of casualties". Audit after the moves: 30 frames, 87 labels, 0 overflow, 0 overlap.',
  ],
  M12: [
    'Planned shots S115–S124 rendered at 4K60 through the planned-shot bridge. Label-layout audit before render: 30 frames, 81 labels, 0 overflow, 0 overlap.',
  ],
  M13: [
    'Planned shots S126–S136 rendered at 4K60 through the planned-shot bridge. Label-layout audit before render: 33 frames, 97 labels, 0 overflow, 0 overlap.',
  ],
  M14: [
    'Planned shots S137–S147 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S146 chip moved to x 1080 and S147 right chip moved to x 1280 so both stay inside the right margin. Audit after the moves: 33 frames, 84 labels, 0 overflow, 0 overlap.',
  ],
  M15: [
    'Planned shots S148–S156 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S151 right chip moved to x 1140; S153 barcodes moved from y 340 to y 400 so their labels clear the plate. Audit after the moves: 27 frames, 106 labels, 0 overflow, 0 overlap.',
  ],
  M16: [
    'Planned shots S157–S162 rendered at 4K60 through the planned-shot bridge. S161 now passes line1/line2 to overlay.questionCard so the closing question is drawn. Audit: 18 frames, 37 labels, 0 overflow, 0 overlap.',
  ],
};

// What the medium frozen-run findings mean, per minute and shot. Agent frame check 2026-12-26:
// keep the findings in the report and state whether the shot really holds or has slow motion.
const FROZEN_NOTES = {
  M06: {
    S62: 'slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.',
    S63: 'deliberate hold: still split-screen comparison (two idle workers, barcode strips, title plate and arrow); no action move is intended in this 6 s shot.',
  },
  M07: {
    S70: 'deliberate hold: still split-screen barcode comparison (two idle workers, main vs shifted barcode strips, title plate); no action move is intended in this 5.4 s shot.',
  },
  M08: {
    S86: 'short 0.4 s lull inside the logistics diagram (handheld drift plus the carrying worker near the end of its path); the shot itself moves and is not a static hold.',
  },
  M09: {
    S92: 'short 0.33–0.43 s lulls within the S92 scaled-map push-in (1.00→1.06); the picture changes from start to end and is not a static hold.',
  },
  M16: {
    S158: 'slow push-in 1.00→1.05 on the top-down sidewalk with the worker front line and fallen figure; start-to-end frames differ (mean pixel diff 4.57); real camera motion, not a hold.',
    S161: 'slow push-in 1.00→1.03 on the closing question card; start-to-end frames differ (diff 4.35); the per-frame luma change is small because the card is flat, so the shot is real camera motion, not a still.',
    S162: 'DEBUNKER end card with a worker trail: frames 2190–2459 have the trail crossing the frame (start-to-end diffs 0.34–0.40; real action motion), and frames 2460–2771 hold the final card with the trail parked (start-to-end diff 0.11; frames match, deliberate end-card hold).',
  },
  M15: {
    S149: 'slow map push-in 1.00→1.05 over the human-war map with the aims icon list; start-to-end frames differ (mean pixel diff 6.71); real camera motion, not a hold.',
    S150: 'slow push-in 1.00→1.04 on the win → treaty → war ends diagram with the treaty prop and timeline; start-to-end frames differ (diff 4.95); real camera motion.',
    S151: 'split-screen comparison with the treaty on the left and the moving front line on the right; start-to-end frames differ (diff 0.36) because the frontLine workers move, so this is real action motion and not a deliberate still.',
    S153: 'deliberate still split-screen hold: two barcodes, arrow and fracture line beside the title plate; start-to-end frames match (diff 0.10); no camera or action move is intended in this comparison shot.',
    S154: 'short lulls in the handheld-drift diagram with the missing-from-the-system list and frontLine action; start-to-end frames differ (diff 5.50); real camera and action motion.',
  },
  M14: {
    S137: 'slow push-in 1.00→1.05 over the chaparral set with the horned lizard and two harvester workers; start-to-end frames differ (mean pixel diff 5.70), but the slow move over flat ground keeps the per-frame luma change under 0.08 for the whole shot.',
    S138: 'slow push-in 1.00→1.05 while the lizard and the Argentine worker group move; start-to-end frames differ (diff 5.73); real camera and action motion, not a hold.',
    S139: 'slow push-in 1.00→1.06 on the close-up of the Argentine worker beside the lizard snout; start-to-end frames differ (diff 6.75); real camera motion.',
    S140: 'slow push-in 1.00→1.04 on the weaker lizard close-up with dust; start-to-end frames differ (diff 5.20); real camera motion.',
    S141: 'slow push-in 1.00→1.05 on the leaf underside while walk and carry actions cross the frame; start-to-end frames differ (diff 9.47); real camera and action motion.',
    S142: 'slow push-in 1.00→1.06 on the two aphids; start-to-end frames differ (diff 9.91); real camera motion.',
    S143: 'slow push-in 1.00→1.05 on the aphid, honeydew drop and worker; start-to-end frames differ (diff 9.06); real camera motion.',
    S144: 'camera track -70→+70 at scale 1.06 while the herd action moves the colony; start-to-end frames differ (diff 11.63); real camera and action motion.',
    S145: 'slow push-in 1.00→1.05 on the milking action and approaching ladybird; start-to-end frames differ (diff 9.22); real camera and action motion.',
    S146: 'slow push-in 1.00→1.05 on the ladybird, worker group and dust; start-to-end frames differ (diff 9.63); real camera and action motion.',
    S147: 'deliberate still split-screen hold: broken native food chain beside the farmed aphid colony with the title plate; start-to-end frames match (diff 0.07); no camera or action move is intended in this closing shot.',
  },
  M13: {
    S129: 'short 0.45 s lull in the S129 diagram; handheld drift and the action.meet ants keep the picture moving.',
    S130: '1.5 s lull in the S130 theoretical timeline; the camera push 1.00→1.04 and the timeline progress move the picture from start to end.',
    S131: 'deliberate hold: still split-screen comparison (barcode and strength chart beside diversity chart and meter, title plate); start and end frames match, no action move is intended in this 5.5 s shot.',
    S136: 'slow push-in 1.00→1.05 on the chaparral set with two harvester workers; the picture changes from start to end; flat dry ground keeps the per-frame luma change under 0.08.',
  },
  M12: {
    S115: 'deliberate hold: still split-screen comparison (underground refuse chamber beside a clean sidewalk, title plate); start and end frames match, no action move is intended in this 7 s shot.',
    S117: 'short 0.33–0.55 s lulls inside the S117 world-map push-in (1.00→1.05); the picture changes from start to end and is not a static hold.',
    S119: '1 s lull at the start of the S119 split-screen while the two ants begin their antenna contact; the action.meet move continues across the shot and the picture changes from start to end.',
    S120: 'short lull at the start of the S120 diversity chart; handheld drift keeps the picture moving.',
  },
  M11: {
    S105: 'slow push-in 1.00→1.04 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.',
    S107: 'short 0.5 s lulls in the S107 volume diagram while the handheld drift moves over the dark backdrop; the picture changes from start to end.',
    S110: 'short 0.4 s lull inside the S110 fallen-pile close-up; the camera push and scavengers keep the picture moving.',
    S113: 'short 0.5–0.7 s lulls inside the S113 refuse-chamber push-in while the carrier moves slowly; the picture changes from start to end.',
  },
  M10: {
    S96: 'short 0.35 s lull inside the S96 diagram; handheld drift and the front-line action keep the picture moving.',
    S97: '1–2 s lulls on the dark split screen while the two illustrated walkers cross slowly; the picture changes from start to end and is not a static hold.',
    S102: 'slow push-in 1.00→1.06 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.',
    S103: 'slow push-in 1.00→1.05 on the small worker beside the pebble; the picture changes from start to end; flat sidewalk keeps the per-frame luma change under 0.08.',
    S104: 'short 0.43 s lull in the S104 volume diagram; handheld drift and the chart keep the picture moving.',
  },
};

function main() {
  const minute = process.argv[2];
  if (!minute) throw new Error('usage: node scripts/make_qa_report.js <M01..M05>');
  const qaDir = path.join(ROOT, 'qa', minute);
  const qa = JSON.parse(fs.readFileSync(path.join(qaDir, 'qa_automated.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'out', minute, 'render_manifest.json'), 'utf8'));
  const final = manifest.final;
  const masterPath = path.join(ROOT, 'out', minute, `${minute}.mp4`);
  if (fs.existsSync(masterPath)) {
    // Always report the true master hash on disk (a re-mux changes it).
    final.sha256 = crypto.createHash('sha256').update(fs.readFileSync(masterPath)).digest('hex');
    final.bytes = fs.statSync(masterPath).size;
  }
  const proxy = JSON.parse(fs.readFileSync(path.join(ROOT, 'review', `${minute}_proxy.json`), 'utf8'));
  const det = JSON.parse(fs.readFileSync(path.join(qaDir, 'scene_details.json'), 'utf8'));
  const fc = qa.checks.fixChecks || {};
  const L = [];
  L.push(`# QA report — Minute ${minute} (${SHOTS[minute] || 'shots listed in qa/' + minute + '/qa_automated.json'})`);
  L.push('');
  L.push('RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).');
  L.push('');
  L.push('| Field | Value |');
  L.push('|---|---|');
  L.push(`| Deliverable | \`out/${minute}/${minute}.mp4\` (private 4K60 master; not stored in the public repo) |`);
  L.push(`| SHA-256 | \`${final.sha256}\` |`);
  L.push(`| Bytes | ${final.bytes.toLocaleString('en-US')} |`);
  L.push(`| Render manifest | built ${manifest.final.builtAt || manifest.final.renderedAt || 'n/a'}; ${manifest.chunks.length} chunks of ${manifest.chunks[0] ? manifest.chunks[0].end - manifest.chunks[0].start : 900} frames; fpsSustained ${final.fpsSustained} |`);
  L.push(`| Audio muxed | ${final.audioMuxed ? 'yes — private/input/narration.mp3, AAC 48 kHz stereo' : 'no'} |`);
  L.push(`| Automated QA | \`${qa.status}\` — checked ${qa.checkedAt} by \`src/qa.js\` |`);
  L.push(`| Proxy evidence (committed JSON) | \`review/${minute}_proxy.json\` — file \`${proxy.fileName}\` (off-repo: build machine \`${proxy.localPath}\` + Drive folder \`${proxy.driveFolderId}\`), ${proxy.width}×${proxy.height}, ${proxy.fps} fps, ${proxy.frames} frames, ${proxy.durationSeconds} s, ${proxy.bytes.toLocaleString('en-US')} B, sha256 \`${proxy.sha256}\`, audio streams ${proxy.audioStreams}, decode pass ${proxy.decode.pass} |`);
  L.push(`| Review proxy video | Not in the public repo (repoPath null). Build machine path: \`${proxy.localPath}\`. Drive folder: Review (\`${proxy.driveFolderId}\`). |`);
  L.push(`| Scene detail counts | ${det.shots.map((s) => `${s.shotId} ${s.details.foreground.total}/${s.details.background.total}`).join(', ')} |`);
  L.push('');
  L.push('## 1. Format conformance (ffprobe + decode)');
  L.push('');
  L.push('| Check | Measured | Result |');
  L.push('|---|---|---|');
  const st = qa.checks.stream;
  const pv = qa.probe.video, pa = qa.probe.audio;
  L.push(`| Video | ${pv.codec_name} ${pv.profile}@${pv.level}, ${pv.width}×${pv.height}, ${pv.pix_fmt}, ${pv.color_space || 'n/a'} | ${st.codec_h264 && st.profile_high && st.level_5_2 && st.width_3840 && st.height_2160 && st.pix_fmt_yuv420p} |`);
  L.push(`| Frame rate / frames / duration | ${pv.r_frame_rate} / ${pv.avg_frame_rate}, ${pv.nb_read_frames} frames, ${pv.duration} s | ${st.r_frame_rate_60 && st.avg_frame_rate_60 && st.frame_count && st.duration} |`);
  L.push(`| Audio | ${pa ? `${pa.codec_name} ${pa.sample_rate} Hz ${pa.channels} ch ${pa.duration} s` : 'none'} | ${pa ? st.codec_aac && st.sample_rate_48000 && st.stereo && st.duration : 'n/a'} |`);
  L.push(`| A/V drift | ${st.av_drift_frames} frames | ${st.av_drift_within_one_frame} |`);
  L.push(`| Full decode | exit ${qa.checks.full_decode.exitCode}, stderr ${JSON.stringify(qa.checks.full_decode.stderr)} | ${qa.checks.full_decode.pass} |`);
  L.push(`| PTS | monotonic ${qa.checks.pts.monotonic}, min gap ${qa.checks.pts.minGap}, max gap ${qa.checks.pts.maxGap}, max deviation ${qa.checks.pts.maxDeviationFrom_1_60} | ${qa.checks.pts.pass} |`);
  L.push(`| Motion | mean luma ${qa.checks.motion.meanLumaMin}–${qa.checks.motion.meanLumaMax}; black frames ${qa.checks.motion.blackFrames}; diff median ${qa.checks.motion.diffMedian}; frozen runs ${JSON.stringify(qa.checks.motion.frozenRuns)}; abrupt jumps >28: ${qa.checks.motion.jumpsOver28} | ${qa.checks.motion.blackFrames === 0 ? 'ok' : 'check'} |`);
  L.push(`| Automated issues | ${qa.issues.length ? JSON.stringify(qa.issues) : 'none'} | ${qa.issues.length === 0 ? 'PASS' : 'CHECK'} |`);
  L.push('');
  const frozen = qa.checks.motion.frozenRuns || [];
  if (frozen.length) {
    const { shotsForMinute } = require('../src/shots/m01.js');
    const shots = shotsForMinute(minute);
    const base = shots.length ? shots[0].start : 0;
    const notes = FROZEN_NOTES[minute] || {};
    L.push('### Frozen-run findings (medium, kept visible)');
    L.push('');
    L.push('The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:');
    L.push('');
    for (const f of frozen) {
      const a = base + f.startFrame, b = base + f.endFrame;
      const owns = shots.filter((sh) => a < sh.end && b >= sh.start).map((sh) => {
        const s = Math.max(a, sh.start), e = Math.min(b, sh.end);
        return { id: sh.id, from: s - base, to: e - base };
      });
      const noteText = owns.length ? owns.map((o) => `${o.id} (local frames ${o.from}–${o.to}): ${notes[o.id] || 'no hold note yet — check frames against this run'}`).join(' / ') : 'no shot owns these frames';
      L.push(`- Frames ${f.startFrame}–${f.endFrame} measured (${f.seconds} s): ${noteText}`);
    }
    L.push('');
  }
  L.push('## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)');
  L.push('');
  const pb = fc.partialBlackBand || {}, cl = fc.crowdLayout || {}, ls = fc.labelSize || {}, es = fc.emptySky || {};
  L.push(`- **Partial black band on camera moves**: ranges ${JSON.stringify(pb.ranges || [])}; ${pb.framesChecked} frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **${pb.hitCount}** → ${pb.pass ? 'PASS' : 'FAIL'}.`);
  L.push(`- **Crowd overlap/blob**: shots ${JSON.stringify(cl.shots || [])}; ${cl.samplesChecked} live scene layout samples (scene.crowdAt), up to ${cl.maxWorkers} workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **${cl.hitCount}** → ${cl.pass ? 'PASS' : 'FAIL'}.`);
  L.push(`- **Label size at 360 px wide and 1080p**: ${ls.checked} unique labels captured from live scene draws (${ls.framesDrawn} frames); minimum design size ${ls.minDesignPx} px → ${ls.minAt360EmPx} px em at 360 px wide (min 10) and ${ls.minAt1080Px} px at 1080p (min 56); violations: **${ls.violationCount}** → ${ls.pass ? 'PASS' : 'FAIL'}.`);
  if (es.skipped) L.push(`- **Empty-sky check**: skipped for this minute (${es.reason || 'no item-11 times'}).`);
  else L.push(`- **Empty-sky check** on the FIXES item 11 times ${JSON.stringify(es.ranges || [])}: ${es.framesChecked} frames; upper-right sky band (x 0.46–0.98, y 0.01–0.17) needs edge fraction >= ${es.minEdgeAllowed} or std >= ${es.minStdAllowed}; worst frame ${JSON.stringify(es.worst)}; flagged: **${es.flaggedCount}** → ${es.pass ? 'PASS' : 'FAIL'}.`);
  L.push('');
  L.push('## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/' + minute + '_proxy.json)');
  L.push('');
  if (proxy.fixedRangePreviews && proxy.fixedRangePreviews.length) {
    L.push('| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |');
    L.push('|---|---|---|---|---|---|---|---|');
    for (const r of proxy.fixedRangePreviews) {
      L.push(`| ${r.item} | ${r.startSeconds}–${r.endSeconds} s | \`${r.fileName}\` | ${r.frames} | ${r.durationSeconds} | ${r.bytes.toLocaleString('en-US')} | \`${r.sha256}\` | ${r.decode && r.decode.pass ? 'pass' : 'FAIL'} |`);
    }
  } else L.push('No fixed-range previews recorded for this minute.');
  L.push('');
  L.push('## 4. FIXES-M01-M04 changes applied in this minute');
  L.push('');
  for (const f of FIXES[minute] || []) L.push(`- ${f}`);
  L.push('');
  L.push('## 5. Review status and limits');
  L.push('');
  L.push('- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.');
  L.push('- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).');
  if (minute === 'M01' || minute === 'M02' || minute === 'M03' || minute === 'M04') L.push('- Drive QA bundle: `qa/' + minute + '/drive_bundle.json` keeps the real Drive upload entries for this minute. No new Drive upload was made during the fix pass.');
  else L.push('- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/' + minute + '/`; the Drive upload happens once at the end.');
  L.push('- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.');
  L.push('');
  L.push('## 6. Evidence files in this folder');
  L.push('');
  const files = fs.readdirSync(qaDir).filter((f) => !['frames', 'crops', 'checkpoint.json'].includes(f)).sort();
  L.push(files.map((f) => '`' + f + '`').join(', ') + ', `checkpoint.json`, `frames/` (' + (qa.boundaryFrames ? qa.boundaryFrames.length : 0) + ' shot-boundary frames), `crops/`.');
  L.push('');
  fs.writeFileSync(path.join(qaDir, `QA_${minute}.md`), L.join('\n'));
  console.log('wrote', path.relative(ROOT, path.join(qaDir, `QA_${minute}.md`)), fs.statSync(path.join(qaDir, `QA_${minute}.md`)).size, 'bytes');
}
main();
