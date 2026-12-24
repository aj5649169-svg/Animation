# ANT WARS production status

Last updated: 2026-12-24T22:52Z (session deadline ≈ 23:05–23:10Z).

## Bottom line

| Minute | Range | State | Notes |
|---|---|---|---|
| **M01** | [0, 3600) = 00:00–01:00 | **PASS** (new gate rule) | Master `out/M01/M01.mp4` sha256 `577516ac139740c1007e461fd5c65f9577814fc01c136f0e38d07037888b6c89`, 105,901,366 B, 3600 frames (not re-rendered). Proxy `review/M01_proxy.mp4` (1280×720, 60 fps, no audio, 3,715,551 B, sha256 `11feede98c87e31186d9c51c1db728aebef2e48a4c3856ac5f2b95148be31f1d`). Checkpoint commit `113492c` (evidence commit A `86be7f3`). |
| **M02** | [3600, 7200) = 01:00–02:00 | **PASS** (new gate rule) | Master `out/M02/M02.mp4` sha256 `bb11d0476becb68b11909e150eb02fd8fdcd1473066971a6aa5d51dc482c38f4`, 130,143,799 B, 3600 frames, 60.000 s. Proxy `review/M02_proxy.mp4` (1280×720, 60/1, 0 audio streams, 3,731,978 B, sha256 `219d56b83f499ffa3690b469c77273be3aa7519a4804d40a49ebb622fa5d69ce`). Evidence commit A `3167ecf`; checkpoint + bundle in the following commit B. |
| **M03** | [7200, 10800) = 02:00–03:00 | **PASS** (new gate rule) | Master `out/M03/M03.mp4` sha256 `0d61509aa125e341d95f6a30ec5efedb6e4ec5ff78fd2958888a28a4f29c7b68`, 76,488,111 B, 3600 frames, 60.000 s. Proxy `review/M03_proxy.mp4` (1280×720, 60/1, 0 audio streams, sha256/bytes in `review/M03_proxy.json`). Evidence commit A; checkpoint + bundle in the following commit B. |
| M04–M16 | 10800–56,772 | **LOCKED** | Gate refuses each minute until the previous one is PASS. |

## Gate rule change (owner instruction, 2026-12-24 21:03Z)

The Drive connector only accepts platform-staged files capped at 5 MB, so the 4K master can never be
uploaded there. PASS no longer requires a "review MP4 in Drive". `src/gate.js` requires for PASS
(tests `tests/gate.test.mjs` 13/13):

1. Master evidence in `checkpoint.json`: sha256 == `outputHash`, bytes, frames == expected, ffprobe
   video h264/High@5.2/3840×2160/yuv420p/60-1/bt709 + audio AAC 48 kHz stereo, full decode exit 0,
   PTS monotonic, 0 black frames — cross-checked against `qa/<M>/qa_automated.json` and the local master.
2. Audio-free review proxy `review/<M>_proxy.mp4`: < 4,000,000 B, 960×540 or 1280×720, 60/1, expected
   frames, 0 audio streams, sha256 in the checkpoint, re-probed with ffprobe.
3. Drive QA bundle array in the checkpoint: ≥1 qa_report, ≥1 qa_json, ≥1 contact sheet/crop image,
   each with a real Drive id and `https://drive.google.com/...` link containing that id; no video.
4. Written QA report `qa/<M>/QA_<M>.md` (≥ 1000 B), zero open defects, no `videoLink`, reviewers
   recorded, verified commit on the remote branch (`git ls-remote`).

`scripts/make_proxy.js` builds the proxy (2-pass libx264 veryfast, `-an`, stepped bitrate < 3.9 MB);
`scripts/make_checkpoint.py` builds the checkpoint from manifest + QA JSON + proxy JSON + bundle +
QA report. No Drive video link is claimed anywhere; masters stay local.

## M01 finalisation

- Drive QA bundle `qa/M01/drive_bundle.json`: 17 real entries (QA report, qa_automated, scene_details,
  kaggle_bench, bench summary, gate refusal demo, change log CSV, 6 contact sheets, 4 native crops).
- Checkpoint PASS `qa/M01/checkpoint.json`, verifiedCommit `86be7f3`; checkpoint record commit `113492c`.
  Checkpoint + bundle copied to Drive folder Checkpoints `1P4yPGRBhHMBBCor7qkWf005VjRdpeu41`.

## M02 (PASS)

Shots S13 60.00–61.75 (S12 encounter continues), S14 61.75–68.50 territory block map + illustrative
front line + 30 one-mile ticks, S15 68.50–74.00 two columns around the invisible line, S16 74.00–81.00
no man's land with falling workers, S17 81.00–91.00 survey transect + estimate counter → 30,000,000,
S18 91.00–93.00 borders never move (morning→evening), S19 93.00–102.30 generic war map push (tiles
flip amber), S20 102.30–105.50 two arrows clash, S21 105.50–113.80 endless reinforcements +
year timeline + permanent stalemate, S22 113.80–120.00 meat grinder, yesterday→today.

- Detail counts: S13 109/217, S14 125/257, S15 153/217, S16 179/217, S17 118/151, S18 127/217,
  S19 100/170, S20 133/217, S21 176/217, S22 181/217.
- Render 21:29–21:43Z (817 s, fpsSustained 4.405; chunks 177/138/152/270 s).
- QA (re-run after tool fix): `AUTOMATED_CHECKS_PASS_REVIEW_PENDING`, issues [], frozenRuns [],
  unexpectedJumps [], 6 jumps all on intentional cuts (local frames 105, 510, 1260, 1860, 1980,
  2538 = 61.75, 68.50, 81.00, 91.00, 93.00, 102.30 s), 0 black frames, 30 boundary frames, 6 contact
  sheets, 4 native 4K crops (S14, S17, S19, S22), `QA_M02.md`.
- Defects found/fixed: S17 counter ghost/hairline; S19/S20 flags hidden under tiles; map footers at
  frame edge; S14 frozen runs (camera plateau + eased draw) → continuous push + linear draw-on;
  `src/qa.js` used absolute frames for minute-local cuts and boundary seeks → fixed to minute-local
  (this is why the first M02 QA listed the 6 cuts as unexpected and wrote 0 boundary frames);
  `make_checkpoint.py` Drive bundle unwrap (earlier commit).
- Drive QA bundle `qa/M02/drive_bundle.json`: 16 real entries (QA report → Google Doc, 2 JSON,
  6 contact sheets, 4 crops, 3 boundary frames). No video uploaded.
- Checkpoint `qa/M02/checkpoint.json` PASS, verifiedCommit `3167ecf57f7336834c6dfb1462f203b6db8d6f9f`,
  videoLink null, openDefects 0. Gate demo `qa/M02/gate_allow_demo.txt` → M03 allowed.

## M03 (PASS)

Shots [7200, 10800): S23 7200–7380 ordinary worker, S24 7380–7680 tussle over a dead caterpillar,
S25 7680–8040 mounds + struck-through measuring tape, S26 8040–8220 species card (Argentine ant /
Linepithema humile), S27 8220–8520 illustrative South America + Paraná basin, S28 8520–8760 storm
and rising river, S29 8760–9120 flood fills the nest chambers, S30 9120–9360 FOR SALE sign in high
water, S31 9360–9540 "to survive / they had to adapt", S32 9540–9900 normal ants kill a neighbour,
S33 9900–10260 Argentine workers meet + rain + spill + floating cluster, S34 10260–10800 raft
merges + queens (continues into M04).

- Detail counts: S23 115/122, S24 126/122, S25 148/122, S26 124/101, S27 103/120, S28 110/155,
  S29 134/155, S30 108/155, S31 144/101, S32 121/122, S33 118/155, S34 224/119.
- Render: first full render 22:18:51–22:29:01 (chunks 124/132/129/103 s, 7.3/6.8/7.0/8.4 fps) had
  stilt legs in S26/S31; fixed `src/rig/ant.js` ground line (`(G−crouch−bob)/scale`) and re-rendered
  all four chunks 22:20–22:29. Real-master QA then found a 0.78 s frozen window in S33 (167.00–167.77);
  S33 motion boosted (cloud shadows 0.32 alpha at 195 px/s, rain 166.8–168.0, fidget 6 px) and only
  chunk 4 re-rendered + re-muxed at 22:37:43 using verified chunk reuse (chunks 1–3 unchanged).
- QA of final master: `AUTOMATED_CHECKS_PASS_REVIEW_PENDING`, issues [], frozenRuns [],
  unexpectedJumps [], 0 black frames, 0 PTS drift, decode exit 0, 30+6 boundary frames, 6 contact
  sheets, 4 native 4K crops (S26, S28, S30, S34), `QA_M03.md`.
- Defects found/fixed: flood physics (`landFlood`), S30 dry hump + sign, S33 bank placement + S27
  compass/polygon (preview); 7 model-probe frozen runs (linear cameras + S25 dust + S27 clouds/ring,
  S31 rain/sweep, S32 advance+dust, S33 clouds); stilt legs in S26/S31 (`ant.js`); S33 real-master
  frozen window (M3-D7).
- Drive QA bundle `qa/M03/drive_bundle.json`: 16 real entries (QA report, 2 JSON, 6 sheets, 4 crops,
  3 boundary frames). No video uploaded.
- Checkpoint `qa/M03/checkpoint.json` PASS, verifiedCommit 46793289c759096e18da989010bacf2ccdfbc4c9, videoLink null, openDefects 0.
  Gate demo `qa/M03/gate_allow_demo.txt` → M04 allowed.

## What exists

- **Renderer**: Node + `@napi-rs/canvas` 0.1.80 → raw RGBA → FFmpeg; 3840×2160, 60 fps, 15 s chunks,
  manifest, concat + AAC mux + faststart. Sources: M01 scenes, `m02_map.js`, `m02_side.js`,
  `m02maps.js`, `m03_scenes.js`, `m03art.js`; registry `src/shots/m01.js` (`shotsForMinute`).
- **QA tool**: `src/qa.js` (ffprobe, full decode, PTS, luma scan, 6 contact sheets, 30 boundary
  frames, scene details; crops are made with ffmpeg crop at 100 %).
- **Docs**: `AGENTS.md`, `README.md`, `docs/STYLE.md`, `docs/shots.csv` (S01–S22 rows),
  `docs/checkpoint_schema.json`, `docs/integration_audit.md`, `docs/transcript/*`.
- **Private (not in repo)**: `private/input/*`, `private/transcript/*`, `out/`, `work/`.

## Measured performance

| Bench | Result |
|---|---|
| Local M01 rerun (older build) | 434.9 s = 8.28 fps |
| Local M02 render (2026-12-24) | 817.3 s = 4.405 fps sustained; 3600–4500 177 s, 4500–5400 138 s, 5400–6300 152 s, 6300–7200 270 s |
| Local M02 QA | ~330 s |
| Local M02 proxy (2-pass) | ~120 s |
| Kaggle T4 CPU path (libx264 veryfast CRF 17, 180 frames) | 7.61 fps; NVENC +4.3 % — CPU path kept |

## Integrations

| Integration | State |
|---|---|
| Google Drive `googledrive_els-rain` | `UPLOAD_FROM_URL` ✓ for text/JSON/images (M01 17 entries, M02 16 entries); binary upload of local files ✗ (5 MB platform cap) — not needed for PASS |
| Kaggle `kaggle_johan-galet` | benchmark kernel complete (`qa/M01/kaggle_bench.json`) |
| GitHub `aj5649169-svg/Animation` | branch `debunker/ant-wars` pushed via connector; remote SHA verified with `git ls-remote`; `main` untouched (`f726a50`) |
| Firecrawl / ElevenLabs | Firecrawl connector off; ElevenLabs auth unavailable → no AI voice swap |
| Gmail / CircleCI / Codemagic | Not touched |

## Git state (public repo — source, docs, QA evidence, silent proxies only)

- `6891312` renderer, S01–S12, docs, gate, tests.
- `2e65647`, `49b3519`, `d719f7c`, `c39815f`, `534b4c7` earlier QA/checkpoint records.
- `86be7f3` — new PASS gate (`src/gate.js`), `review/M01_proxy.mp4`, `scripts/make_proxy.js`,
  `scripts/make_checkpoint.py`, `tests/gate.test.mjs`, updated `qa/M01/QA_M01.md`.
- `113492c` — M01 checkpoint PASS, `qa/M01/drive_bundle.json`, `qa/M01/gate_allow_demo.txt`, `STATUS.md`.
- `3167ecf` — M02 sources (M02 + authored M03), `src/qa.js` local-frame fix, `src/render.js`,
  `qa/M02/*` (QA JSON, scene details, 6 sheets, 30 frames, 4 crops, `QA_M02.md`),
  `review/M02_proxy.mp4/.json`, `docs/shots.csv` S13–S22.
- `cf03296` — M02 checkpoint PASS, `qa/M02/drive_bundle.json`, `qa/M02/gate_allow_demo.txt`, `STATUS.md`.
- 46793289c759096e18da989010bacf2ccdfbc4c9 — M03 sources fix (`src/rig/ant.js`, `src/scenes/m03_scenes.js`), `qa/M03/*` (QA JSON,
  scene details, 6 sheets, 36 frames, 4 crops, `QA_M03.md`), `review/M03_proxy.mp4/.json`,
  `docs/shots.csv` S23–S34, `qa/M02/STATUS.txt`.
- Next commit (this one) — `qa/M03/checkpoint.json` PASS, `qa/M03/drive_bundle.json`,
  `qa/M03/gate_allow_demo.txt`, `STATUS.md`.
- PR link (not opened): https://github.com/aj5649169-svg/Animation/pull/new/debunker/ant-wars

## Unverified / limitations

- **Audio listening: UNVERIFIED** for M01 and M02 — automated stream/decode/drift checks only; needs
  a human listen on the private masters (proxies are silent).
- Visual review is by agent on frames/sheets/crops/previews, not human playback.
- Close adaptation and any re-recorded narration remain PRIVATE REVIEW until reuse rights are confirmed.
- Frozen-run heuristic is a 192×108 luma average; documented, not hidden.
- Fact caveats M02: the 30-million-casualties figure is spoken as a researcher estimate and the
  screen labels it "by researchers' estimate / published figures vary"; all maps are labelled
  illustrative. M03: South America map and basin are illustrative; scale bar "approx. 1000 km".
- 2 vCPU workspace: ~8–13 min native render per minute; QA ~5.5 min; no parallel heavy jobs.

## Resume commands

```bash
node work/motion_probe.js M03 7200 10800
node src/render.js minute --minute M03 --audio private/input/narration.mp3 --preset veryfast --crf 17 --chunkSeconds 15
node src/qa.js --minute M03 --file out/M03/M03.mp4 --qaDir qa/M03
node src/render.js details --minute M03
node scripts/make_proxy.js --minute M03
python3 scripts/make_checkpoint.py --minute M03 --commit <commit A SHA> --status PASS \
  --proxy review/M03_proxy.json --drive-bundle qa/M03/drive_bundle.json --qa-report qa/M03/QA_M03.md \
  --audio-reviewer "UNVERIFIED (automated stream/decode checks only; needs a human listen)" \
  --visual-reviewer "agent frame review of rendered master (not human playback)" --defect-json '[]'
node --test tests/gate.test.mjs
```
