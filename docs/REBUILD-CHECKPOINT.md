# Ant Wars final rebuild — checkpoint

Session: 2026-12-27 (IST). Branch: `debunker/ant-wars`. Target: 1920x1080, 60 fps, H.264 High, AAC 48 kHz stereo, same narration, 16 minutes (56,772 frames).

## Done
- Foundations in `src/final/`: `theme.js`, `motion.js`, `type.js` (measured `drawLabels`, 64/40/30 px minimums, 5% safe margin, collision assertions), `maps.js` (Natural Earth / world-atlas / us-atlas + d3-geo, one projection per sequence), `ant.js` (anti-blob ant with 6 legs, antennae, mandibles, species/caste variants), `sets.js` (13 sets, each >= 60 bg/fg details).
- Asset library: 526 registered assets (`src/assets/index.js` + `src/assets/final/{actors,nature,setassets,props,mapassets,overlays,effects}.js`), 365 new `f.*` assets, no padding.
- Timeline: `docs/shots.csv` owned; `src/final/plan.js` validates 168 shots, 56,772 frames, M16 = 2772 frames.
- Scene renderers: `scene-yard.js`, `scene-garden.js`, `scene-water.js`, `scene-field.js`, `scene-map.js`, `scene-diagram.js`, `scene.js` (dispatcher + label planner), `shots.js` (per-shot copy/cues). All 17 scene kinds implemented.
- `node src/final/render.js --mode check`: 504 frames, 1,345 labels, 0 errors, 0 low detail, 0 fallbacks.
- Visual review of all 168 shots at mid-shot through previews/contact sheets; fixes applied (labels, maps, blob spacing, missing assets S69/S91/S92/S122, S107 bags, S121 variation, S134/S137/S138 spacing, S111 bird scale, S84/S77 spacing, S50 tag tracking).
- Audio master: `work/audio/master.wav` (48 kHz, stereo, 24-bit, 946.2 s) from `private/input/narration.mp3` via two-pass loudnorm + alimiter. Measured: -16.0 LUFS, LRA 3.5 LU, true peak -1.5 dBFS (source was -16.44 LUFS, +0.90 dBTP). 16 minute WAVs `work/audio/M01..M16.wav` (60.0 s each, M16 46.2 s).
- `render.js` raw frame path fixed to `canvas.data()`; 5 s test segment rendered at 1920x1080 60 fps High yuv420p, AAC 48 kHz stereo, 13.5 fps single process.

## Next
1. Render 16 minutes (4 parallel workers) to `work/render/M01..M16.mp4`, each < 100 MB.
2. Per-minute QA scan (black/blank, frozen runs > 0.33 s, jumps, frame count, loudness/peak/silence) + contact sheets; fix and re-render failures.
3. Assemble full film, whole-film scan, 720p phone copy < 95 MB.
4. Deliver to `debunker/ant-wars` (staged pushes, per-minute 1080p files, full film as release asset or numbered parts + join README); update `delivery/README.md`.
5. Write `docs/ANT-WARS-1080p-FINAL-REPORT.md`.

## State
- Previous film on branch: `3f2c0a1b` (rejected). Rebuild sources committed on `debunker/ant-wars`.
- Never touch `main`, never commit `private/`.
