# DEBUNKER / ANT WARS — procedural 4K60 animated documentary (PRIVATE REVIEW)

Episode 02, *The Border Under Our Feet*: a 946.2-second (56,772-frame) English animated documentary
at native 3840×2160, constant 60/1 fps, built by a code-driven vector renderer
(`@napi-rs/canvas` → raw RGBA → FFmpeg H.264 High@5.2 / AAC 48 kHz).

**Status: private review only — reuse rights for the source narration are not confirmed. RULES v4 asset-first phase submitted to supervisor (Buffy) for approval; no M01–M04 fixes and no minute renders started.**
Binding rules: `AGENTS.md` (contains RULES v4 verbatim; `docs/source/RULES-v4.txt`), `docs/source/00-START-HERE.txt`.
`docs/source/RULES.txt` (v2) is kept unchanged as an archive only for old M01–M04 checkpoint hashes.
Live progress and measured numbers: `STATUS.md`. Shot table: `docs/shots.csv`.

## Layout
```
src/rig/ant.js          six-leg IK ant rig (pose, gait, LOD, carry, shadows)
src/art/                palette, pavement, maps (procedural layered vector art, native 4K caches)
src/engine/             seeded RNG/IK/easing, DetailTracker, fonts/text/grain helpers
src/scenes/             s01…s11 scene builders (S01–S12 of minute 01)
src/shots/m01.js        minute registry: zero-based half-open frame ranges, lazy scene build/release
src/render.js           native renderer, chunked minute render, concat + audio mux, manifest
src/preview.js          PNG frames and low-res proxy clip with audio
src/qa.js               ffprobe/decode/PTS/motion checks, contact sheets, boundary frames, report
src/assets/             RULES v4 asset library: 161 reusable procedural assets (registry + 10 folders)
src/shotkit/            planned-shot build system: plan, per-shot cache, renderer, workers, CLI
src/shots/planned/      short settings files M06.js…M16.js (104 shots S58–S162, settings only)
src/gate.js             v4 batch gate (M05–M07, M08–M10, M11–M13, M14–M16; M01–M04 sequential)
tests/                  gate (19), assets, shotkit, detail tests (node --test)
ASSET-LIST.md           asset inventory: ID, name, type, description, shots/time, code, status
docs/ASSET-INDEX.md     how to call every asset (settings, example, used-by)
previews/assets/        preview sheets (31) and clip contact sheets (9); clips in work/asset_clips/
docs/                   rules copies, STYLE.md (words), asset_recipes.md, shots.csv (no narration text),
                        transcript/ (no narration quotes), fact-check logs, checkpoint_schema.json
qa/M01…qa/M16/          QA records per minute; qa/shotkit/ build bench + gate v4 check
out/                    private renders (gitignored; MP4s are never committed)
private/                private inputs (gitignored)
```

## Setup
Requirements: Node.js 24+, FFmpeg/ffprobe 7 with libx264 + AAC (system `ffmpeg`), optional Python
venv for transcription (`requirements.txt`). Fonts are vendored under `assets/fonts/` (EB Garamond,
Inter, OFL licences).

```bash
npm ci                                   # installs @napi-rs/canvas 0.1.80 per package-lock.json
# private inputs are NOT in git; place them at:
#   private/input/narration.mp3           (Drive ID 1zkHK0iLffOYPUmPd5QIliJ4DhZL34vvO, MD5 8c5ed9ad…)
#   private/input/visual_direction.png
python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt   # optional
```

## Commands
```bash
# 1. Style / motion checks (any frame or range, native or proxy)
node src/preview.js frames --minute M01 --frames 60,480,1440,2400,3480 --scale 0.5 --outdir work/preview2
node src/preview.js clip   --minute M01 --start 0 --end 3600 --frameStep 2 --width 960 --height 540 \
     --audio private/input/narration.mp3 --out work/M01_preview.mp4

# 2. Dense 180-frame native benchmark inside M01 (sustained fps incl. H.264 encode)
node src/render.js range --minute M01 --start 0 --end 180 --out work/bench_native_180.mp4 \
     --preset veryfast --crf 17

# 3. Render one minute at native 4K60 in restartable 15 s subchunks, concat, mux continuous audio
node src/render.js minute --minute M01 --audio private/input/narration.mp3 \
     --preset veryfast --crf 17 --chunkSeconds 15
#    Resume after interruption: run the same command again (existing chunks whose sha256 and
#    frame count match are reused; pass --force to re-render everything).

# 4. Detail counts (>=100 fg and >=100 bg designed elements per scene, by family)
node src/render.js details --minute M01 --out qa/M01/scene_details.json

# 5. Verify one minute (stream, decode, PTS, motion scan, 1 s contact sheets, boundary frames)
node src/qa.js --minute M01 --file out/M01/M01.mp4 --qaDir qa/M01

# 6. Sequential gate tests and dummy-manifest refusal demonstration
node --test tests/gate.test.mjs
node -e "const{checkGate}=require('./src/gate.js');console.log(checkGate('M02',{checkpointDir:'work/dummy_gate',inputs:{},remoteCheck:()=>false}))"

# 7. Assemble (only after 16 PASS checkpoints; the continuous master is concatenated once and the
#    audio is muxed once for the full 56,772-frame / 946.2 s timeline)
node src/assemble.js        # not implemented yet — M02+ stay locked until M01 PASSes (see STATUS.md)

# 8. Kaggle GPU benchmark kernel (source: kaggle/bench_renderer.py; run through KAGGLE_SAVE_KERNEL
#    with machine_shape NvidiaTeslaT4, enable_internet true, is_private true)
#    It clones this public repo branch, runs `npm ci`, then the same 180-frame native range with
#    libx264 (CPU) and h264_nvenc (GPU) while sampling nvidia-smi. Results: STATUS.md.
```
Integration audit with measured results: `docs/integration_audit.md`.
`src/assemble.js` is intentionally absent until the gate unlocks later minutes; do not fabricate
coverage for M02–M16.

## Output contract (native)
3840×2160, square pixels, progressive, Rec.709, 60/1 fps constant, yuv420p, H.264 High@5.2,
AAC stereo 48 kHz 192 kb/s, faststart. M01 = frames `[0,3600)` = 60.000 s. Frames are rendered at
design 1920×1080 scaled ×2 with native 4K cached layers — no 1080p upscale, no interpolation, no
duplicated frames.

## Private vs public
- `out/`, `private/`, `work/` are gitignored: no audio, MP4s, review clips or frame sequences in git.
- `docs/transcript/` holds only credits/rights and fact-check records. The verbatim transcript, edited script and change log are private (`private/transcript/`, Drive Review); they are never committed to this public repo.
- Nothing is published anywhere; no paid services were used; no credentials live in this repo.
