# ANT WARS production status

Last updated: 2026-12-24T21:32Z (active session start 18:05Z; ~3 h 27 min active of the 5 h budget).

## Bottom line

| Minute | Range | State | Notes |
|---|---|---|---|
| **M01** | frames [0, 3600) = 00:00–01:00 | **PASS** (new gate rule; see below) | Master `out/M01/M01.mp4` sha256 `577516ac139740c1007e461fd5c65f9577814fc01c136f0e38d07037888b6c89`, 105,901,366 bytes, 3600 frames. Watchable silent proxy: `review/M01_proxy.mp4` (1280×720, 60 fps, 3,715,551 B < 4 MB, 0 audio streams, sha256 `11feede98c87e31186d9c51c1db728aebef2e48a4c3856ac5f2b95148be31f1d`). |
| **M02** | frames [3600, 7200) = 01:00–02:00 | **IN PROGRESS — authored, previewed, native render running** | 10 shots S13–S22 (`src/scenes/m02_map.js`, `src/scenes/m02_side.js`, `src/art/m02maps.js`); detail counts all pass (fg 100–181, bg 151–257); fast 192×108 motion probe shows no frozen run after fixing S14. |
| M03–M16 | 7200–56,772 | **LOCKED** | Gate refuses each minute until the previous one is PASS. |

## Gate rule change (owner instruction, 2026-12-24 21:03Z)

The Drive connector only accepts platform-staged files capped at 5 MB, so the 105.9 MB master can
never be uploaded there. PASS no longer requires a "review MP4 in Drive". `src/gate.js` now
requires for PASS (all enforced and covered by `tests/gate.test.mjs`, **13/13 pass**):

1. Master evidence in `checkpoint.json`: sha256 == `outputHash`, bytes, frames == expected, ffprobe
   video h264/High@5.2/3840×2160/yuv420p/60-1/bt709 and audio AAC 48 kHz stereo, full decode exit 0,
   PTS monotonic, 0 black frames — cross-checked against the stored `qa/<M>/qa_automated.json`
   (hash, bytes, stream checks, decode, PTS, motion) and against the local master if present.
2. Audio-free review proxy in `review/<M>_proxy.mp4`: < 4,000,000 bytes, 960×540 or 1280×720,
   60/1 fps, expected frame count, 0 audio streams, sha256 in the checkpoint, re-probed by ffprobe.
3. Drive QA bundle (array in `checkpoint.json`): ≥1 `qa_report`, ≥1 `qa_json`, ≥1 contact sheet/crop
   image; every entry needs a Drive id and a `https://drive.google.com/...` link containing that id;
   no `.mp4`/video entries.
4. Written QA report `qa/<M>/QA_<M>.md` (≥ 1000 bytes, size recorded), zero `openDefects`, no
   `videoLink` claimed, reviewers recorded, verified commit on the remote branch.

`scripts/make_proxy.js` builds the proxy (2-pass libx264 veryfast, `-an`, stepped bitrate until
< 3.9 MB); `scripts/make_checkpoint.py` builds the PASS checkpoint from manifest + QA JSON + proxy
JSON + Drive bundle + QA report. No Drive video link is claimed anywhere; the master stays local.

## M01 finalisation (this session)

- Proxy: `review/M01_proxy.mp4` + `review/M01_proxy.json` — 1280×720, High, yuv420p, 60/1, 3600
  frames, 60.000 s, no audio, 490 kb/s, 3,715,551 bytes.
- Drive QA bundle (`qa/M01/drive_bundle.json`, folder Review `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`):
  17 real entries — QA report, `qa_automated.json`, `scene_details.json`, `kaggle_bench.json`, bench
  summary, gate refusal demo, private change log CSV, 6 contact sheets, 4 native 4K crops. Every id
  came from a real upload result. No video uploaded.
- `qa/M01/checkpoint.json`: **PASS**, `verifiedCommit` `86be7f3ab400a1310439cdb6636f7d63971ac8c9`
  (on the remote branch), master evidence, proxy, Drive bundle, QA report, `videoLink: null`.
- Gate demo: `qa/M01/gate_allow_demo.txt` — M02 allowed=true, reasons [].
- M01 master was **not** re-rendered (per owner instruction); hash unchanged.

## M02 (in progress)

Shots [3600, 7200): S13 60.00–61.75 (S12 encounter continues, same scene), S14 61.75–68.50 territory
block map with illustrative front line + 30 one-mile ticks + scale bar, S15 68.50–74.00 two columns
march in from both sides of the dashed invisible line, S16 74.00–81.00 no man's land strip with
falling workers, S17 81.00–91.00 survey transect diagram and estimate counter to ≈ 30,000,000
(estimate badge), S18 91.00–93.00 locked border with morning→evening light, S19 93.00–102.30 generic
war map push (tiles flip to amber), S20 102.30–105.50 "but here," two arrows clash at the line,
S21 105.50–113.80 endless reinforcements + year timeline + permanent stalemate, S22 113.80–120.00
meat grinder, yesterday→today, "the line has not moved".

Detail counts (from `qa/M02/scene_details.json`): S13 109/217, S14 125/257, S15 153/217,
S16 179/217, S17 118/151, S18 127/217, S19 100/170, S20 133/217, S21 176/217, S22 181/217 — all ≥ 100/100.

Preview findings fixed before the render: S17 counter ghosted over the baked number and its hairline
crossed the subline (counter now drawn in layer space, hairline removed); S19/S20 objective flags
were hidden under overlay tiles (redrawn in overlay on captured tiles); map footers touched the
frame; S14 had two 192×108 frozen runs during the line draw-on (camera plateau + eased draw) — now a
continuous slow push with a linear draw-on (probe: no run ≥ 20 frames, min diff 0.000 only on the
first frame, 0.366+ later).

## What exists

- **Renderer** (`src/`): Node + `@napi-rs/canvas` 0.1.80 → raw RGBA → FFmpeg; native 3840×2160,
  60 fps, 15 s chunks, manifest, concat + AAC mux + faststart. M01 scenes + M02 scenes (`m02_map`,
  `m02_side`, art `m02maps`). Shot registry `src/shots/m01.js` now serves M01 and M02
  (`shotsForMinute`); `src/qa.js`, `src/render.js` use the registry.
- **QA tool** (`src/qa.js`): ffprobe checks, full decode, PTS, luma frozen/jump scan, contact sheets
  (1 s), 36 boundary frames, 4 native 4K crops, scene detail pass.
- **Docs**: `AGENTS.md`, `README.md`, `docs/STYLE.md`, `docs/shots.csv`, `docs/checkpoint_schema.json`,
  `docs/integration_audit.md`, `docs/transcript/*`.
- **Private (not in repo)**: `private/input/*`, `private/transcript/*`, `out/`, `work/`.

## Measured performance (unchanged from earlier session)

| Bench | Result |
|---|---|
| Local M01 chunk 2700–3600 (900 native frames) | 111.3 s = 8.09 fps |
| Local M01 full rerun | 434.9 s = 8.28 fps |
| Dense native benchmark S01 180 frames | 10.97 fps, draw 71.7 ms/frame |
| Kaggle T4 CPU path (libx264 veryfast CRF 17, 180 frames) | 7.61 fps, draw 108.9 ms/frame |
| Kaggle T4 NVENC p5 CQ 20 | 7.94 fps (+4.3 %), encoder util avg 25.4 %; CPU path kept |

## Integrations

| Integration | State |
|---|---|
| Google Drive `googledrive_els-rain` | Read/download ✓; `UPLOAD_FROM_URL` ✓ (M01 QA text/JSON/images, 17 bundle entries); binary upload of local files ✗ (5 MB platform cap) — no longer needed for PASS |
| Kaggle `kaggle_johan-galet` | GPU probe ✓; benchmark kernel complete ✓ (`qa/M01/kaggle_bench.json`) |
| GitHub `aj5649169-svg/Animation` | branch `debunker/ant-wars` pushed via connector; remote SHA verified with `git ls-remote`; `main` untouched (f726a50) |
| Firecrawl / ElevenLabs | Firecrawl connector off (built-in web search used); ElevenLabs auth unavailable → no AI voice swap |
| Gmail / CircleCI / Codemagic | Not touched |

## Git state (public repo — source, docs, QA evidence, silent proxies only)

- `6891312` renderer, S01–S12, docs, gate, tests.
- `2e65647` M01 QA evidence + S10b fix + BLOCKED checkpoint (superseded).
- `49b3519`, `d719f7c`, `c39815f`, `534b4c7` checkpoint record, refusal demo, tidy.
- `86be7f3` — new PASS gate (master evidence + proxy + Drive bundle + QA report), `review/M01_proxy.mp4`,
  `scripts/make_proxy.js`, `scripts/make_checkpoint.py`, `tests/gate.test.mjs` (13/13), updated
  `qa/M01/QA_M01.md`. Verified on remote.
- Next commit (this one) — `qa/M01/checkpoint.json` PASS, `qa/M01/drive_bundle.json`,
  `qa/M01/gate_allow_demo.txt`, `STATUS.md`, `make_checkpoint.py` bundle-array fix.
- PR link (not opened): https://github.com/aj5649169-svg/Animation/pull/new/debunker/ant-wars

## Unverified / limitations

- **Audio listening: UNVERIFIED** for M01 and M02 — automated stream/decode/drift checks only; needs
  a human listen on the private master (the proxies are silent).
- Visual review is by agent on frames/sheets/crops/previews, not human playback.
- Close adaptation and any re-recorded narration remain PRIVATE REVIEW until reuse rights are confirmed.
- QA frozen-run heuristic is a 192×108 luma average; documented, not hidden.
- 2 vCPU workspace: ~8–10 min native render per minute; QA ~6 min; no parallel heavy jobs.

## Resume commands

```bash
node src/render.js minute --minute M02 --audio private/input/narration.mp3 --preset veryfast --crf 17 --chunkSeconds 15
node src/qa.js --minute M02 --file out/M02/M02.mp4 --qaDir qa/M02
node src/render.js details --minute M02
node scripts/make_proxy.js --minute M02
python3 scripts/make_checkpoint.py --minute M02 --commit <commit A SHA> --status PASS \
  --proxy review/M02_proxy.json --drive-bundle qa/M02/drive_bundle.json --qa-report qa/M02/QA_M02.md \
  --audio-reviewer "UNVERIFIED (automated stream/decode checks only; needs a human listen)" \
  --visual-reviewer "agent frame review (not human playback)" --defect-json '[]'
node --test tests/gate.test.mjs
```
