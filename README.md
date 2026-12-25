# DEBUNKER / ANT WARS — procedural 4K60 animated documentary (PRIVATE REVIEW)

Episode 02, *The Border Under Our Feet*: a 946.2-second (56,772-frame) English animated documentary
at native 3840×2160, constant 60/1 fps, built by a code-driven vector renderer
(`@napi-rs/canvas` → raw RGBA → FFmpeg H.264 High@5.2 / AAC 48 kHz).

**Status: private review only — reuse rights for the source narration are not confirmed. RULES v4 asset phase approved by supervisor Buffy; FIXES-M01-M04 pass (all 12 items + M04→M05 hand-off) applied and M01–M04 re-rendered/re-passed under v4 on 2026-12-26. Batch M05–M07 not started. Repository stays public (rule 10 amended 2026-12-26).**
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
scripts/make_proxy_v4.js    1280×720 30 fps audio-free proxy on build machine + review/<M>_proxy.json
scripts/make_fix_previews.js fixed-range 1280×720 30 fps previews + work/fix_previews/<M>_ranges.json
scripts/make_qa_report.js    writes qa/<M>/QA_<M>.md for a re-passed minute
src/preview.js          PNG frames and low-res proxy clip with audio
src/qa.js               ffprobe/decode/PTS/motion checks, fix regression checks, sheets, frames, report
src/qa_fixchecks.js     partial-black-band (camera moves), crowd overlap, label-size 360px/1080p, empty-sky checks
src/engine/type.js      shared typography: MIN_LABEL_PX 56, clampFont, drawPlate, drawChip, label capture
src/engine/atmosphere.js shared clouds (shaped cloud + shadow, no dark smudges)
src/engine/crowd.js     crowd spacing helpers (minPitch, ROW_MIN_GAP, overlaps)
src/rig/topdown.js      TopDownAnt rig (raft workers/queens, crate stowaways)
src/art/swarm.js        shared S46/M05 hand-off swarm march (46 workers, 4 depth planes)
src/assets/             RULES v4 asset library: 161 reusable procedural assets (registry + 10 folders)
src/shotkit/            planned-shot build system: plan, per-shot cache, renderer, workers, CLI
src/shots/planned/      short settings files M06.js…M16.js (104 shots S58–S162, settings only)
src/gate.js             v4 batch gate (M05–M07, M08–M10, M11–M13, M14–M16; M01–M04 sequential)
tests/                  gate (23), fixchecks (6), assets, shotkit, detail tests (node --test tests/*.test.mjs)
ASSET-LIST.md           asset inventory: ID, name, type, description, shots/time, code, status
docs/ASSET-INDEX.md     how to call every asset (settings, example, used-by)
previews/assets/        preview sheets (31) and clip contact sheets (8); clips in work/asset_clips/
docs/                   rules copies, STYLE.md (words), asset_recipes.md, shots.csv (no narration text),
                        transcript/ (no narration quotes), fact-check logs, checkpoint_schema.json
qa/M01…qa/M16/          QA records per minute; qa/shotkit/ build bench + gate v4 check
review/M01…M04_proxy.json  committed proxy evidence JSON (no video in repo); M01–M04 legacy mp4 proxies grandfathered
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

## Review proxy policy (rule 10 amendment, 2026-12-26, owner decision via supervisor Buffy)
- The repository stays public and must not be made private. While it is public: no new video files
  and no narration text may be pushed.
- PASS evidence for the review proxy is the committed JSON `review/<M>_proxy.json`: `repoPath: null`,
  file name, bytes, sha256, duration, width/height, frame rate, ffprobe video facts, audio stream info
  (must be 0 audio streams), the full decode result, the build-machine path (`localPath`) and the
  Drive folder id. The audio-free 1280×720 30/1 proxy mp4 itself stays under gitignored `work/proxies/`
  on the build machine and in the Drive Review folder.
- `src/gate.js` validates the proxy JSON, the tamper hash (`checkpoint.reviewProxy.jsonSha256 ==
  sha256(review/<M>_proxy.json)`), the checkpoint/JSON cross-check and (when the local file exists on
  the build machine) the local bytes + sha256 + ffprobe facts. A missing, tampered or wrong-hash proxy
  JSON is refused (`tests/gate.test.mjs`).
- M01–M04 legacy checkpoints with committed `review/M0x_proxy.mp4` stay valid as grandfather records;
  new checkpoints (and re-passed M01–M04) use `review/<M>_proxy.json` only.
- Fixed-range previews for the fix list are recorded in the same JSON under `fixedRangePreviews`
  (1280×720 30/1, audio-free, decode pass, bytes, sha256).

## Output contract (native)
3840×2160, square pixels, progressive, Rec.709, 60/1 fps constant, yuv420p, H.264 High@5.2,
AAC stereo 48 kHz 192 kb/s, faststart. M01 = frames `[0,3600)` = 60.000 s. Frames are rendered at
design 1920×1080 scaled ×2 with native 4K cached layers — no 1080p upscale, no interpolation, no
duplicated frames.

## Private vs public
- `out/`, `private/`, `work/` are gitignored: no audio, MP4s, review clips or frame sequences in git.
- Review proxy videos and fixed-range previews are never committed; only `review/<M>_proxy.json` is tracked.
- `docs/transcript/` holds only credits/rights and fact-check records. The verbatim transcript, edited script and change log are private (`private/transcript/`, Drive Review); they are never committed to this public repo.
- Nothing is published anywhere; no paid services were used; no credentials live in this repo.
