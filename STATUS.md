# ANT WARS production status

Last updated: 2026-12-25 (RULES v4 asset-first phase). Current production progress and next steps: `docs/PROGRESS.md`.
Superseded rules references below (RULES v2 `docs/source/RULES.txt`, sequential minute gate) are kept as history; RULES v4 (`docs/source/RULES-v4.txt`, copied into `AGENTS.md`) now overrides them.


## RULES v4 phase (2026-12-25) — SUBMITTED FOR APPROVAL

**Supervisor:** Buffy (named on behalf of the owner). **Date:** 2026-12-25. **Decision:** REVIEW PENDING — no approval given; the owner/supervisor must approve before any FIXES-M01-M04 work or any minute render starts.

### What v4 changes (recorded decision)
- **Rules file:** `docs/source/RULES-v4.txt` (verbatim v4, copied into `AGENTS.md` first) is the only binding rules file. `docs/source/RULES.txt` (v2) is kept unchanged as an archive so old M01–M04 checkpoint input hashes stay valid.
- **Asset-first:** the complete 161-asset reusable library for all 16 minutes is built under `src/assets/` before any new shot: 18 characters, 27 actions, 21 props, 20 sets, 12 maps, 26 overlays, 16 effects, 8 cameras, 5 transitions, 8 templates. Inventory `ASSET-LIST.md`; call index `docs/ASSET-INDEX.md`.
- **Tests:** 31 preview sheets (`previews/assets/sheet_<type>_<n>.jpg`, 1600 px wide, 3×2 cells) covering all 161 assets; 40 clips at 1280×720 30 fps H.264 (27 actions, 8 cameras, 5 transitions) in gitignored `work/asset_clips/` with manifest and 9 contact sheets in `previews/assets/clips/`; `tests/assets.test.mjs` renders every asset example and checks metadata, placeholder ban, coverage and clip probes.
- **Shot settings + build system:** every planned shot is a short settings file (`src/shots/planned/M06.js`…`M16.js`, 104 shots S58–S162, frames 18000–56772, continuous 300.0–946.2 s) calling the library; no drawing code in shot files. `node src/shotkit/cli.js check|build|preview|detail --shot S58 | --range S58..S70 | --minute M06` builds/checks/previews a shot or range. Per-shot cache key = shot settings + every called asset's source hash + shared renderer/RULES hash (`work/shot_cache/`, gitignored). `tests/shotkit.test.mjs` proves changed settings re-key only that shot, changed shared asset re-keys dependents, second build renders 0 frames.
- **Parallel workers (measured, `qa/shotkit/workers.json`, range S58–S81, 24 shots, no cache, 3 frames/shot at 1280×720):** 1 worker 8.40–8.55 s; 2 workers 5.36–5.67 s; 4 workers 4.12–4.42 s; all ok with 0 failures. **Fastest safe worker count = 4** (4 vCPU host, capped at min(8, CPU)). Warm cache: 24/24 cached, 0 rendered, ~100 ms.
- **Detail rule (v4 §8):** `src/engine/detail.js` now enforces minimum 60 meaningful fg and 60 bg elements (target 100 each, main subject excluded); QA message updated. Planned-shot check: 104/104 render, 0 errors, 0 detail failures (`tests/detail.test.mjs`, `qa/shotkit/`). Reused M01–M04 sets retain their original designed element counts (some above the 100 target; no filler added).
- **Gate changed to v4 batch rule:** batches M05–M07, M08–M10, M11–M13, M14–M16 in `src/gate.js`. Inside a batch any minute may be worked on (e.g. M06/M07 allowed with only M04 PASS); the next batch unlocks only when every minute of the previous batch has a full PASS checkpoint (same evidence checks as before). M01–M04 keep sequential semantics. Tests: `tests/gate.test.mjs` 19/19 pass (13 existing + 6 new batch tests). Real-repo check `qa/shotkit/gate_v4_check.json`: M05/M06/M07 ALLOWED; M08–M16 REFUSED (missing PASS checkpoints for M05–M07). Gate change reported here for supervisor test/approval before use.
- **Previews / final:** all review previews 1280×720 30 fps; final masters stay 3840×2160 60/1, 56,772 frames; no upscaling or duplicated frames.
- **Privacy (rule 10):** narration lines removed from `docs/shots.csv` (rows keep shot IDs, timings, own descriptions; planned S58–S162 rows added), `src/shots/m01.js` cues, scene comments, `docs/transcript/fact_check_*.md` quotes and `qa/M0*/scene_details.json` cues. No credentials/private audio/transcripts newly committed. No new videos committed: 720p30 clips live in gitignored `work/asset_clips/`.
- **Open conflict reported to supervisor:** the current PASS gate still requires an audio-free `review/<M>_proxy.mp4` committed in the repo; RULES v4 rule 10 forbids adding new videos to the public repo while reuse rights are unconfirmed. Existing `review/M01…M04_proxy.mp4` are untouched. The gate needs a decision (keep committed proxy or accept a local-only proxy record) before any new PASS checkpoint is created.

### Current minute state under v4
| Minute | State |
|---|---|
| M01–M04 | PASS under the old sequential rules; 12 fixes in `FIXES-M01-M04.txt` NOT started (waiting for approval). No minute re-rendered. |
| M05 | Authored (S47–S57), NOT RENDERED, NOT PASS. No checkpoint. |
| M06–M16 | LOCKED for PASS; planned shot settings exist for all 104 shots (S58–S162). No master, QA, proxy or checkpoint. |

### Waiting for supervisor approval
1. Approve the asset library, `ASSET-LIST.md` / `docs/ASSET-INDEX.md`, preview sheets and clips (`previews/assets/`, `work/asset_clips/`).
2. Approve the shot-settings build system and measured worker count (4).
3. Approve the v4 batch gate change (`tests/gate.test.mjs` 19/19).
4. Decide the gate-video vs rule-10 privacy conflict for future PASS checkpoints.
5. Then start FIXES-M01-M04 (all 12 items, preferably inside assets, 720p30 preview of each fixed range), then batches M05–M07, M08–M10, M11–M13, M14–M16.

## Bottom line

| Minute | Range | State | Notes |
|---|---|---|---|
| **M01** | [0, 3600) = 00:00–01:00 | **PASS** (new gate rule) | Master `out/M01/M01.mp4` sha256 `577516ac139740c1007e461fd5c65f9577814fc01c136f0e38d07037888b6c89`, 105,901,366 B, 3600 frames (not re-rendered). Proxy `review/M01_proxy.mp4` (1280×720, 60 fps, no audio, 3,715,551 B, sha256 `11feede98c87e31186d9c51c1db728aebef2e48a4c3856ac5f2b95148be31f1d`). Checkpoint commit `113492c` (evidence commit A `86be7f3`). |
| **M02** | [3600, 7200) = 01:00–02:00 | **PASS** (new gate rule) | Master `out/M02/M02.mp4` sha256 `bb11d0476becb68b11909e150eb02fd8fdcd1473066971a6aa5d51dc482c38f4`, 130,143,799 B, 3600 frames, 60.000 s. Proxy `review/M02_proxy.mp4` (1280×720, 60/1, 0 audio streams, 3,731,978 B, sha256 `219d56b83f499ffa3690b469c77273be3aa7519a4804d40a49ebb622fa5d69ce`). Evidence commit A `3167ecf`; checkpoint + bundle in the following commit B. |
| **M03** | [7200, 10800) = 02:00–03:00 | **PASS** (new gate rule) | Master `out/M03/M03.mp4` sha256 `0d61509aa125e341d95f6a30ec5efedb6e4ec5ff78fd2958888a28a4f29c7b68`, 76,488,111 B, 3600 frames, 60.000 s. Proxy `review/M03_proxy.mp4` (1280×720, 60/1, 0 audio streams, sha256/bytes in `review/M03_proxy.json`). Evidence commit A; checkpoint + bundle in the following commit B. |
| **M04** | [10800, 14400) = 03:00–04:00 | **PASS** (new gate rule) | Master `out/M04/M04.mp4` sha256 `be9b267852f59d72fa6673eb2d6f647f448bf459428f0ee3fd5c085f146dd005`, 85,563,215 B, 3600 frames, 60.000 s. Proxy `review/M04_proxy.mp4` (1280×720, 60/1, 0 audio streams; hash in `review/M04_proxy.json`). Checkpoint commit below. |
| **M05** | [14400, 18000) = 04:00–05:00 | **AUTHORED, NOT RENDERED, NOT PASS** | Scenes S47–S57 in `src/scenes/m05_scenes.js`, registered in `src/shots/m01.js`, rows S47–S57 in `docs/shots.csv`, `qa/M05/scene_details.json` all PASS (v4 min 60/60), motion probe frozen runs `[]`. No master, QA, proxy or checkpoint. Open hand-off fix at 240.0–241.7 s. Under v4 the whole batch M05–M07 is animated together after approval. See `qa/M05/STATUS.txt` and `docs/PROGRESS.md`. |
| M06–M16 | 18000–56,772 | **PLANNED / LOCKED FOR PASS** | 104 planned shot settings S58–S162 in `src/shots/planned/M06.js`…`M16.js` (settings only, not rendered to master). v4 batch gate: M05–M07 allowed once M04 PASS is valid; M08–M16 refused until earlier batches are all PASS (see `qa/shotkit/gate_v4_check.json`). |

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

Master `out/M03/M03.mp4` sha256 `0d61509a…c7b68`, 76,488,111 B, 3600 frames; proxy `review/M03_proxy.mp4` 3,761,129 B sha256 `aee410f9…c8b5`; evidence commit `4679328`; checkpoint `41cd448`; QA `qa/M03/QA_M03.md`; 16-entry Drive bundle; defects M3-D1…D7 fixed (see QA_M03.md); gate demo `qa/M03/gate_allow_demo.txt` → M04 allowed.

## M04 (PASS)

Shots [10800, 14400): S35 10800–11060 raft continuation (S34 builder at absolute time) + chip "turned off their aggression towards their own kind"; S36 11060–11400 illustrative basin flood + raft (SA chart); S37 11400–11744 late-1800s sailing trade route chart; S38 11744–12060 cargo hold with SUGAR/COFFEE/PRODUCE crates + 8 workers; S39 12060–12348 open crate with 30 stowaways, then sealed; S40 12348–12660 four destinations flagged (California, Europe, Japan, South Africa); S41 12660–12960 dry sunny garden, one worker; S42 12960–13260 food pile, 3 native ants vs 2 Argentine workers; S43 13260–13620 two workers meet without fighting; S44 13620–13920 12 nests / 24 trails / 30 workers in one supercolony boundary; S45 13920–14160 queen chamber (8 queens, 6 nurses, 50 eggs, 18 larvae); S46 14160–14400 46-worker swarm marching right (hands to M05).

- Detail counts: S35 225/119, S36 170/120, S37 103/129, S38 109/156, S39 108/156, S40 105/129, S41 137/122, S42 145/122, S43 106/122, S44 184/122, S45 103/111, S46 163/122.
- New sources: `src/art/m04art.js` (buildTradeMap, buildHold), `src/scenes/m04_scenes.js` (S35–S46), `m03_scenes` exports helpers, registry M04 in `src/shots/m01.js`.
- Preview fixes: S38 stencil labels blank on layer → drawn live via drawText; S40 California chip overlapped plate → moved; S38 workers clumped → spread. Details fixes: added real drawn families to S37/S38/S39/S40/S45 to clear 100/100.
- Motion: model probe frozen runs []; every camera linear over its full shot.
- First native render 23:03:26 found a 0.42 s frozen window in S42 (220.28–220.68 s); added drifting cloud shadows to S42, re-rendered only chunk 3 (12600–13500) with verified reuse of chunks 1, 2 and 4, re-muxed 23:12:22.
- QA of final master: `AUTOMATED_CHECKS_PASS_REVIEW_PENDING`, issues [], frozenRuns [], 0 black frames, PTS monotonic, 36 boundary frames (see `qa/M04/qa_automated.json`, `qa/M04/QA_M04.md`).
- Drive QA bundle `qa/M04/drive_bundle.json`: 16 real entries. No video uploaded.
- Checkpoint `qa/M04/checkpoint.json` PASS, verifiedCommit bb37b82674cd49986f4fea265671dd602479a892, videoLink null, openDefects 0. Gate demo `qa/M04/gate_allow_demo.txt` → M05 allowed.

## What exists

- **RULES v4 asset library**: `src/assets/` (registry, layers cache, characters, actions, props, sets, maps, overlays, effects, camera+transitions, templates), `ASSET-LIST.md`, `docs/ASSET-INDEX.md`, `previews/assets/` (31 sheets + 9 clip contact sheets), `scripts/asset_sheets.js`, `scripts/asset_clips.js`, `scripts/build_asset_list.js`.
- **Shot build system**: `src/shotkit/` (`plan.js`, `cache.js`, `render.js`, `worker.js`, `cli.js`), `src/shots/planned/M06.js`–`M16.js`, `scripts/bench_shotkit.js`, `qa/shotkit/workers.json`, `scripts/gate_v4_check.js`. Tests: `tests/assets.test.mjs`, `tests/shotkit.test.mjs`, `tests/detail.test.mjs`, `tests/gate.test.mjs` (19).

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
- `41cd448` — M03 checkpoint PASS, `qa/M03/drive_bundle.json`, `qa/M03/gate_allow_demo.txt`, `STATUS.md`.
- bb37b82674cd49986f4fea265671dd602479a892 — M04 sources (`src/art/m04art.js`, `src/scenes/m04_scenes.js`, `src/shots/m01.js`, `src/scenes/m03_scenes.js` helper exports), `qa/M04/*` (QA JSON, scene details, 6 sheets, 36 frames, 4 crops, `QA_M04.md`), `review/M04_proxy.mp4/.json`, `docs/shots.csv` S35–S46.
- Next commit (this one) — `qa/M04/checkpoint.json` PASS, `qa/M04/drive_bundle.json`, `qa/M04/gate_allow_demo.txt`, `STATUS.md`.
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
