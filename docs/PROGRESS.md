# ANT WARS — production progress

**Current status (RULES v4): asset library + shot build system + v4 batch gate submitted to supervisor (Buffy) for approval. Minute 04 PASS (old rules); Minute 05 authored, not rendered; M01–M04 12 fixes and all minute renders paused pending approval.**

Updated 2026-12-25. Sections A–E below describe the pre-v4 state and stay as history; the RULES v4 phase summary is in `STATUS.md` (top section) and `ASSET-LIST.md`.
`main` stays at `f726a5054a5c5ab75f6de257f358a1ff2382d389` (never pushed to).

## A. What is done and verified

### Timeline contract
- Native output: 3840×2160, 16:9, square pixels, progressive, constant 60/1 fps.
- Total: 946.2 s = 56,772 frames. M01–M15 are 3,600 frames each; M16 is 2,772 frames (`src/shots/m01.js`, `TOTAL_FRAMES`, `MINUTES`).
- Audio duration: 946.2 s, from the private narration MP3.
- Work order: one minute at a time. A PASS checkpoint for minute N unlocks minute N+1 (`src/gate.js`).

### PASS minutes (verified)

| Minute | Frames | Master bytes | Master sha256 | Proxy (in `review/`) | Proxy bytes | Proxy sha256 | Evidence commit A | Checkpoint commit B |
|---|---|---|---|---|---|---|---|---|
| M01 | [0,3600) | 105,901,366 | `577516ac139740c1007e461fd5c65f9577814fc01c136f0e38d07037888b6c89` | `review/M01_proxy.mp4` | 3,715,551 | `11feede98c87e31186d9c51c1db728aebef2e48a4c3856ac5f2b95148be31f1d` | `86be7f3` | `113492c` |
| M02 | [3600,7200) | 130,143,799 | `bb11d0476becb68b11909e150eb02fd8fdcd1473066971a6aa5d51dc482c38f4` | `review/M02_proxy.mp4` | 3,731,978 | `219d56b83f499ffa3690b469c77273be3aa7519a4804d40a49ebb622fa5d69ce` | `3167ecf` | `cf03296` |
| M03 | [7200,10800) | 76,488,111 | `0d61509aa125e341d95f6a30ec5efedb6e4ec5ff78fd2958888a28a4f29c7b68` | `review/M03_proxy.mp4` | 3,761,129 | `aee410f92d417137ccb35c7158004f1437995bb2de4e42ad4a78230dec42c8b5` | `4679328` | `41cd448` |
| M04 | [10800,14400) | 85,563,215 | `be9b267852f59d72fa6673eb2d6f647f448bf459428f0ee3fd5c085f146dd005` | `review/M04_proxy.mp4` | 3,660,571 | `d61a1f0bf2dba6d3c8f9f0ea57848cf059d0db9a7787c62996b1dcf4fc5d35df` | `bb37b82` | `e03a9da` |

The work-order line "one minute at a time" applies to M01–M04 only; RULES v4 §5 replaced it with batches M05–M07, M08–M10, M11–M13, M14–M16 (see `STATUS.md`).

Each minute has `qa/M0x/checkpoint.json` with:
- status `PASS`, 3,600 frames, 3840×2160 60/1, open defects `[]`, `videoLink` null, audio reviewer "UNVERIFIED".
- a 16-entry Drive QA bundle (`qa/M0x/drive_bundle.json`, text/JSON/images only).
- a written QA report `qa/M0x/QA_M0x.md`.

Masters stay on the build machine (`out/M0x/M0x.mp4`). Drive holds only proxies and QA evidence files; no video is uploaded.

### Combined silent review reel
- File: `review/antwars_M01-M04_review.mp4`, bytes 14,868,685, sha256 `41bf61b699b236bf83dd7bc004f83402c27c9bbd53b51430cf8f639ba2472743`.
- 14,400 frames / 240.000 s, 1280×720, 60/1, H.264 High@40, no audio stream.
- Built with the ffmpeg concat demuxer `-c copy` from the four proxies (no re-encode). Metadata: `review/antwars_M01-M04_review.json`.
- Public link: https://github.com/aj5649169-svg/Animation/blob/debunker/ant-wars/review/antwars_M01-M04_review.mp4

### Minute 05 (authored only — NOT rendered, NOT PASS)
- Scenes: `src/scenes/m05_scenes.js`, shots S47–S57, frames [14400, 18000) = 04:00–05:00.
- Registered in `src/shots/m01.js` (`M05_SHOTS`, `SHOTS_BY_MINUTE`, cases `m05_scenes:S47`…`S57`).
- Shot rows S47–S57 are in `docs/shots.csv` (64 shot rows total, S01–S57).
- `qa/M05/scene_details.json`: all 11 shots PASS on detail counts (fg 111–227, bg 122–129).
- Motion probe (`node work/motion_probe.js M05 14400 18000`): 3,599 frames checked, frozen runs `[]`, cameras linear. Lowest per-10 s luma diff is 0.073 in 250–255 s (9 isolated frames below 0.08 in S49). Recorded in `qa/M05/STATUS.txt`.
- `qa/M05/STATUS.txt` states: "AUTHORED AND PROBED ONLY. NOT RENDERED. NOT QA'd. NOT PASS."
- No M05 master, QA JSON, proxy, Drive bundle or checkpoint exists.
- Only 4 of 7 preview frames were viewed (S47, S49, S53, S57). The other frames (S48, S50, S51, S52, S54, S55, S56) were not reviewed.
- M06 is locked. M05 is allowed to start because M04 is PASS (`qa/M04/checkpoint.json`).

### Known open issue on M05 (fix before render)
- Hand-off at 240.0–241.7 s: M04 S46 exits on a wide garden with a 46-worker swarm marching right. The narration tail "unchecked" ends at 241.29 s. M05 S47 starts at 240.0 on the illustrative world chart. The swarm is not carried across that gap. See `qa/M05/STATUS.txt`.
- Other checks listed there: S52–S55 petri dish scale/labels, S53 red accents against the palette rule, S48 chip layout. These are not verified.

### Git history on `debunker/ant-wars` (recent first)
- `b9a2da3` Author Minute 05 (S47–S57) scenes with probe and NOT PASS status
- `0bd77a5` Add silent review reel of passed minutes M01–M04
- `e03a9da` Mark M04 PASS under the evidence gate with its Drive QA bundle and verified commit
- `bb37b82` Add Minute 04 (S35–S46) with QA, silent review proxy and evidence
- `41cd448` Mark M03 PASS under the evidence gate with its Drive QA bundle and verified commit
- `4679328` Add Minute 03 (S23–S34) QA, review proxy and rig ground fix
- `cf03296` Mark M02 PASS under the evidence gate and record its Drive QA bundle and verified commit
- `3167ecf` Add Minute 02 (S13–S22) QA, review proxy and sources; auth M03 scenes
- `113492c` Mark M01 PASS under the new evidence gate and record its Drive QA bundle and verified commit
- `86be7f3` Change the PASS gate to evidence in the checkpoint and add the audio-free M01 review proxy
- Earlier: `6891312` (renderer, S01–S12, docs, gate, tests), `2e65647`, `49b3519`, `d719f7c`, `c39815f`, `534b4c7`.
- `STATUS.md` is the older status file; `docs/shots.csv` is the shot table. Binding rules: `AGENTS.md`, `docs/source/RULES.txt`.

### Review limits (true for every minute so far)
- Audio listening: **UNVERIFIED**. No person has listened to any master. Proxies are silent.
- Visual review: done by an agent on frames, contact sheets and 100 % 4K crops, not by a person playing the video.
- Close adaptation of the narration stays PRIVATE REVIEW until reuse rights are confirmed.

## B. How it was done

### Rules and inputs
- `AGENTS.md` and `docs/source/RULES.txt` (v2) set the render contract, style, detail counts and PASS gate.
- `docs/source/00-START-HERE.txt` and `docs/source/Freebuff-Launch.txt` are the brief copies.
- Private inputs (not in git): `private/input/narration.mp3` (Drive ID `1zkHK0iLffOYPUmPd5QIliJ4DhZL34vvO`, MD5 `8c5ed9ad81af7bb46935802ba9f129cd`), `private/input/visual_direction.png`.
- Input sha256 values are recorded in every checkpoint (`inputHashes`) and checked by the gate.

### Renderer and tools
- `src/render.js`: Node + `@napi-rs/canvas` 0.1.80 draws each frame at its own absolute time f/60, streams raw RGBA to FFmpeg (libx264, High@5.2, yuv420p, bt709, 60/1). `minute` mode renders 15 s chunks (900 frames) into `out/<M>/`, writes `out/<M>/render_manifest.json`, reuses verified chunks on resume, then concats and muxes AAC stereo 48 kHz with faststart.
- `src/preview.js`: PNG frames and low-res preview clips.
- `src/qa.js`: ffprobe, full decode, PTS check, 192×108 luma scan (black frames, frozen runs, jumps), 6 contact sheets (1 s steps), boundary frames (first/mid/last of every shot), a per-shot detail pass, and `qa/<M>/qa_automated.json`.
- `src/gate.js` + `tests/gate.test.mjs`: the PASS gate. It checks the previous minute's checkpoint: status PASS, exact frame range, current input hashes, verified commit on the remote, no open defects, master hash and probe evidence matching `qa_automated.json`, proxy in `review/` (under 4 MB, 1280×720 or 960×540, 60/1, 0 audio streams), a Drive QA bundle with real ids and links and no video, and a QA report of at least 1000 B. `videoLink` must be null.
- `scripts/make_proxy.js`: 2-pass libx264 veryfast, `-an`, 1280×720, 60/1, steps the bitrate down until the file is under 4 MB. Writes `review/<M>_proxy.mp4` and `review/<M>_proxy.json`.
- `scripts/make_checkpoint.py`: builds `qa/<M>/checkpoint.json` from the render manifest, `qa_automated.json`, proxy JSON, Drive bundle and QA report.
- Scene registry: `src/shots/m01.js` (`shotsForMinute`, `shotForFrame`, `Renderer`, `MINUTES`).
- Scene code: `src/scenes/` (s01…s11, `m02_map.js`, `m02_side.js`, `m03_scenes.js`, `m04_scenes.js`, `m05_scenes.js`), art layers in `src/art/`, ant rig in `src/rig/ant.js`, helpers in `src/engine/`.

### Workflow for one minute (as used for M01–M04)
1. **Plan**: add shot rows to `docs/shots.csv`, write scene builders in `src/scenes/`, register them in `src/shots/m01.js`. Maps carry an "illustrative" footer or chip.
2. **Details**: `node src/render.js details --minute <M>` writes `qa/<M>/scene_details.json`. Every shot needs at least 100 foreground and 100 background designed elements; fix by adding real drawn families, not by padding the tracker.
3. **Preview and motion**: view preview PNGs (e.g. `work/prev_m05/`), fix layout and label issues. Run the local motion probe `work/motion_probe.js <M> <startFrame> <endFrame>` and remove any frozen run. Note: `work/` is gitignored and not in the repo; the probe script exists only on the build machine.
4. **Native render**: `node src/render.js minute --minute <M> --audio private/input/narration.mp3 --preset veryfast --crf 17 --chunkSeconds 15` (add `--force` only for a full re-render). Run it in the background with a log file; on 2 vCPU a minute took roughly 7–10 min.
5. **QA**: `node src/qa.js --minute <M> --file out/<M>/<M>.mp4 --qaDir qa/<M>`. Make 100 % 4K crops with ffmpeg crop into `qa/<M>/crops/`. View the 6 contact sheets, boundary frames and crops. Fix defects; if only one chunk is affected, remove or invalidate that chunk in `out/<M>/render_manifest.json`, delete the part file, and re-run render without `--force` to reuse verified chunks (as done for M04 chunk 3). Re-run QA on the final master.
6. **Proxy**: `node scripts/make_proxy.js --minute <M>`. Commit `review/<M>_proxy.mp4` and `review/<M>_proxy.json`.
7. **QA report and Drive bundle**: write `qa/<M>/QA_<M>.md` (made with a local script such as `work/make_qa_md_m04.py`, which is not in git). Upload the QA bundle files (QA report, QA JSON, scene details, 6 contact sheets, 4 crops, 3 boundary frames = 16 entries) to the Drive Review folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ` with the `googledrive_els-rain` account, then write `qa/<M>/drive_bundle.json` with real ids and links (local template: `work/make_m04_bundle.py`, `work/m04_ids.json`, not in git). No video is uploaded.
8. **Evidence commit A** (sources, `qa/<M>/*`, proxy, `docs/shots.csv`), push to `debunker/ant-wars`, check the remote SHA.
9. **Checkpoint and gate demo**, commit B:
   - `python3 scripts/make_checkpoint.py --minute <M> --commit <commit A SHA> --status PASS --proxy review/<M>_proxy.json --drive-bundle qa/<M>/drive_bundle.json --qa-report qa/<M>/QA_<M>.md --audio-reviewer "UNVERIFIED (automated stream/decode checks only; needs a human listen)" --visual-reviewer "agent frame review of rendered master (not human playback)" --defect-json '[]'`
   - Save the gate result for the next minute as `qa/<M>/gate_allow_demo.txt` (example: `qa/M04/gate_allow_demo.txt`).
   - Update `STATUS.md` and `qa/<M>/STATUS.txt`.
10. **Push commit B**, verify `git ls-remote origin refs/heads/debunker/ant-wars refs/heads/main`, then upload the checkpoint and bundle to the Drive Checkpoints folder `1P4yPGRBhHMBBCor7qkWf005VjRdpeu41`. Only then start the next minute.
11. `node --test tests/gate.test.mjs` checks the gate logic (13 tests). Run it only when the gate code changes.

## C. What is still to do, in order

1. **Fix the M05 hand-off at 240.0–241.7 s.** Continue the S46 marching swarm to about 241.3 s (narration tail "unchecked"), or carry the state into S47 the same way M04 S35 wrapped the S34 builder. Record the decision in `qa/M05/STATUS.txt`.
2. **Finish the M05 preview review.** View S48, S50, S51, S52, S54, S55, S56. Check the petri dish ant scale (1.5–1.6 inside r≈330), label and chip placement, no clipping, S48 chip layout, and whether the red accents in S53 break the cyan/amber-only overlay rule. Fix any issue. Re-run details and the motion probe.
3. **Render M05 natively** (4 chunks, about 7–10 min), run `src/qa.js`, make crops, review sheets, fix defects by re-rendering only the affected chunk, re-run QA.
4. **Proxy, QA report, Drive bundle, commit A + push, checkpoint + gate demo (M06 allowed) + STATUS update + commit B + push, Drive checkpoints upload.** Run the gate test for M06 if needed. Leave audio UNVERIFIED.
5. **Minutes 06–16, one at a time through the same loop.** M16 is [54000, 56772) = 2,772 frames. M06 continues the megacolony network from M05 S57: M05 ends mid-sentence at 300.0 s ("trillions", ends at 303.80 s).
6. **Audio verification.** A person must listen to each private master (M01–M16) and confirm sync, cue alignment and levels. Until then every checkpoint keeps audio UNVERIFIED. Proxies are silent, so review requires the local masters.
7. **Final assembly.** Join the 16 passed minutes (native segments, one full audio mux at 56,772 frames / 946.2 s), then final QA and delivery. There is no `src/assemble.js` in the repo yet; README says it is not implemented. It must be written when 16 PASS checkpoints exist. Do not guess its interface.
8. **Optional:** extend the silent review reel with passed minutes (same concat `-c copy` method as `review/antwars_M01-M04_review.mp4`).

## D. How to do each remaining step (commands from the repo)

Setup (only if dependencies or private inputs are missing):
```bash
npm ci                                   # @napi-rs/canvas 0.1.80 per package-lock.json
# private/input/narration.mp3 and private/input/visual_direction.png are not in git
```

Preview frames and details:
```bash
node src/preview.js frames --minute M05 --frames 14600,14850,15350,15900,16450,17100,17800 --scale 0.25 --outdir work/prev_m05
node src/render.js details --minute M05 --out qa/M05/scene_details.json
node work/motion_probe.js M05 14400 18000          # local script, work/ is gitignored
```

Native render (resumable; `--force` only for a full re-render):
```bash
node src/render.js minute --minute M05 --audio private/input/narration.mp3 \
  --preset veryfast --crf 17 --chunkSeconds 15
# in the background: add  > work/render_m05.log 2>&1 < /dev/null &  and poll the log
sha256sum out/M05/M05.mp4
```

QA, crops and review:
```bash
node src/qa.js --minute M05 --file out/M05/M05.mp4 --qaDir qa/M05
ffmpeg -y -v error -ss <localSec> -i out/M05/M05.mp4 -vf crop=w:h:x:y -frames:v 1 -q:v 2 qa/M05/crops/<name>_100pct_4k.jpg
# localSec = absolute seconds - 240; view qa/M05/contact_00_10.jpg … contact_50_60.jpg, frames/, crops/
```

Proxy and fix-check evidence (RULES v4 rule 10 amended 2026-12-26: no video in the public repo):
```bash
node scripts/make_fix_previews.js --minute M01     # 1280x720 30 fps fixed-range previews -> work/fix_previews/
node scripts/make_proxy_v4.js --minute M01 --ranges work/fix_previews/M01_ranges.json
#   builds work/proxies/M01_review_1280x720_30fps.mp4 (audio-free, build machine + Drive only)
#   and writes review/M01_proxy.json (repoPath null, bytes, sha256, ffprobe facts, decode pass, localPath, driveFolderId, fixedRangePreviews)
node src/qa_fixchecks.js --minute M01 --file out/M01/M01.mp4 --out qa/M01/fixchecks.json
```
The audio-free proxy mp4 never goes into the repo; only `review/<M>_proxy.json` is committed. Old
`review/M01…M04_proxy.mp4` stay as grandfathered legacy records.

QA report, Drive bundle and checkpoint (copy the M04 templates in `work/`, which are local only):
```bash
# 1. write qa/M05/QA_M05.md (template: work/make_qa_md_m04.py)
# 2. upload the 16 QA files to Drive folder 1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ (account googledrive_els-rain)
#    and write qa/M05/drive_bundle.json (template: work/make_m04_bundle.py, work/m04_ids.json)
# 3. commit A (sources + qa/M05/* + review/M05_proxy.* + docs/shots.csv), push, read the remote SHA
python3 scripts/make_checkpoint.py --minute M05 --commit <commit A SHA> --status PASS \
  --proxy review/M05_proxy.json --drive-bundle qa/M05/drive_bundle.json --qa-report qa/M05/QA_M05.md \
  --audio-reviewer "UNVERIFIED (automated stream/decode checks only; needs a human listen)" \
  --visual-reviewer "agent frame review of rendered master (not human playback)" --defect-json '[]'
```

Gate check for the next minute (write the output to `qa/M05/gate_allow_demo.txt`):
```bash
node -e "const{checkGate}=require('./src/gate.js');const r=checkGate('M06',{checkpointDir:'qa',repoRoot:process.cwd(),inputs:{'narration.mp3':'private/input/narration.mp3','visual_direction.png':'private/input/visual_direction.png','RULES.txt':'docs/source/RULES.txt','00-START-HERE.txt':'docs/source/00-START-HERE.txt','Freebuff-Launch.txt':'docs/source/Freebuff-Launch.txt'},remoteRef:'refs/heads/debunker/ant-wars'});console.log(JSON.stringify(r,null,2))"
node --test tests/gate.test.mjs
```

Push and verify:
```bash
git -c user.name="Freebuff" -c user.email="noreply@freebuff.com" commit -m "<message>"
# push via the cloud_git connector: branch debunker/ant-wars
git ls-remote origin refs/heads/debunker/ant-wars refs/heads/main
```

Files to read before starting M05 render: `qa/M05/STATUS.txt`, `src/scenes/m05_scenes.js`, `src/shots/m01.js`, `qa/M04/QA_M04.md`, `qa/M04/checkpoint.json`, `docs/source/RULES.txt`, `AGENTS.md`, `docs/shots.csv` (S47–S57).

## E. Constraints and limits to keep in mind
- Branch `debunker/ant-wars` only. Never push to `main`, never force-push, merge or tag.
- Commit footer required: `🤖 Generated with Freebuff` / `Co-Authored-By: Freebuff <noreply@freebuff.com>`.
- No private audio, private transcript, credentials or 4K master in git. Masters in `out/`, inputs in `private/`, working files in `work/` are gitignored.
- Drive uploads work only for text/JSON/images from public URLs or platform text. Drive upload of binary MP4 fails (5 MB cap). No Drive video link may be claimed.
- Measured on the 2 vCPU workspace: M04 chunks 73–117 s each, QA about 3 min, proxy about 1 min. Do not run heavy jobs in parallel.
- Do not use `npx convex login/dev`. Do not touch Gmail, CircleCI, Codemagic. Do not fake tests, renders, uploads or completion.


## Current state (2026-12-26 IST, supervisor Buffy)
- PASS minutes: M01–M04 accepted and unchanged; M05 PASS under the amended M05–M16 rule; M06/M07 accepted at 3c4a4d4, then re-rendered at 4K60 after the template camera fix (`templates.js` now passes `t0`/`t1` so planned-shot push/pull/pan/track moves animate) and re-PASSed with refreshed checkpoints; M08 PASS (verified commit 81da95a, checkpoint e881ac0); M09 PASS (verified commit 56ee41a, checkpoint 58b0d22); M10 PASS (verified commit 440437b). M11–M16 not started.
- QA report generator: SHOTS entries for M06–M10 plus a fallback; titles carry the real minute name. Frozen-run findings stay visible in every QA report as medium, each run listed with shot id and a note saying whether the picture moves (S62/S92 slow push, S63/S70 deliberate split-screen hold, S86/S96/S97/S102/S103/S104 short lulls or slow moves).
- Label layout audit M06–M10: 0 bad frames. M06 76 labels, M07 90, M08 87, M09 81, M10 96.
- Batch M08–M10: masters 4K60; QA AUTOMATED_CHECKS_PASS_REVIEW_PENDING with only medium frozen-run notes; each has review/<M>_proxy.json (1280×720, 30/1, 1800 frames, 0 audio streams, decode pass) and fixed-range previews (M08 S78; M09 S91; M10 S99/S103/S104), QA reports, contact sheets and frames committed.
- Audio UNVERIFIED until a human listens. Drive upload of M05+ bundles happens once at the end.
- Next: M11–M13 batch (audit M11 labels, render M11, QA, previews, proxy JSON, report, checkpoint, push; then M12, M13), then M14–M16 and final assembly.

## F. Next steps
1. Batch M11–M13, then M14–M16, using the amended repo evidence rule.
2. Final assembly after M16: join masters, full-film QA, one Drive upload of M05–M16 QA bundles, human audio listen.


## Batch M11-M13 (2026-12-26 IST, supervisor Buffy)
- Label audits before render across M11-M16: all 0 overflow, 0 overlap (M11 87 labels, M12 81, M13 97, M14 84, M15 106, M16 37). Fixes: M11 S106 plate bottom-left, S108 plate x 1010; M14 S146/S147 chips moved left; M15 S151 chip moved left and S153 barcodes y 400; M16 S161 questionCard now receives line1/line2 so the closing question is drawn, and empty label sets no longer fail layout.
- M11 PASS: verified commit ec6cb1b, checkpoint 1d703c7 child; QA 87 labels 0/0; previews S106/S108; medium frozen notes S105/S107/S110/S113 all slow camera moves with start-end change.
- M12 PASS: verified commit c9db56b, checkpoint 3bb5e06; QA 81 labels 0/0; preview S115; S115 deliberate still split-screen hold (7 s), S117/S119/S120 short lulls with motion.
- M13 PASS: verified commit 82a6924; QA 97 labels 0/0; preview S126; S131 deliberate still split-screen hold, S129/S130/S136 short lulls or slow push.
- Audio UNVERIFIED until a human listens. Drive upload of M05+ bundles once at the end. Next: M14-M16.

## Batch M14-M16 and final assembly (2026-12-26 IST, supervisor Buffy)
- M14 PASS: master sha256 b98bc102..., 48,591,766 B, 3600 frames, 3840x2160 60/1; proxy sha256 d681cdc9... 1280x720 30/1 1800 frames 0 audio; labels 84, 0/0; verified commit 0edc1c84, checkpoint a8ecfcf0. Frozen: S137-S146 real push/track/action (diffs 5.20-11.63), S147 deliberate still split hold (0.07).
- M15 PASS: master sha256 73c1794f..., 63,583,405 B, 3600 frames; proxy sha256 4482d80a...; labels 106, 0/0; verified commit 43605f05, checkpoint f0f58ce9. Frozen: S149/S150/S151/S154 real motion (S151 0.36 from moving workers), S153 deliberate still split hold (0.10).
- M16 PASS: master sha256 8cb4bf5b..., 52,934,327 B, 2772 frames, 46.2 s; proxy sha256 7ad1cc75... 1386 frames; labels 37, 0/0; verified commit 04848916, checkpoint 619b56e9. Audio mux fix -af apad; M16 re-muxed only, drift 0. Frozen: S158/S161 real slow pushes, S162 trail moving 2190-2459 then deliberate parked end-card hold 2460-2771.
- Per-run frozen notes now print measured frames/seconds and owning local frame range; S115/S131 not regenerated as instructed.
- Final assembly: work/final/ant-wars_4k60_final.mp4 sha256 48e0778ab894d9a38389fa882607df71cecc49759bb3315aeac48dd5579b11a9, 1,326,480,087 B, 3840x2160 60/1, 56,772 decoded frames, 946.2 s, AAC 946.2 s from narration.mp3, drift 0 s, full decode clean, 15 joins exact 1/60 s. qa/final evidence committed; film stays off-repo. Audio UNVERIFIED until a human listens; Drive upload M05-M16 once at the end.

## Assembly evidence gap closed and Drive upload (2026-12-26 IST, supervisor Buffy)
- Per-minute video stream hash equality: ffmpeg `-map 0:v -c copy -f streamhash -hash sha256` on PASS master out/<M>/<M>.mp4 equals out/<M>/<M>_video_only.mp4 for all M01-M16; `videoStreamHash`, `masterVideoStreamHash`, `equal: true` added to qa/final/assembly_report.json inputs. No difference, no rebuild.
- Narration verified as owner Drive file 1zkHK0iLffOYPUmPd5QIliJ4DhZL34vvO (01 - Swarm Theory - Narration Reference.mp3), 15,812,105 B, MD5 8c5ed9ad81af7bb46935802ba9f129cd, sha256 ec2bdcd0..., mp3 48 kHz stereo, duration 946.200 s (90,832,006 decoded samples = 946.1667 s). Read once whole from 0; tail 940.0-946.2 s mean -20.3 dB / max -2.2 dB, film tail matches, end not silent.
- Drive M05-M16 QA text/JSON batch: 48 files uploaded (QA report, qa_automated, scene_details, checkpoint for M05-M16), 0 refusals; manifest qa/final/drive_upload_m05_m16.json.
- Audio UNVERIFIED until a human listens. Film stays off-repo.

## Whole-film sweep (2026-12-26 IST, supervisor Buffy)
- Measured on work/final/ant-wars_4k60_final.mp4 (sha256 48e0778a..., 1,326,480,087 B, 56,772 frames, 946.2 s), no picture change. Evidence: qa/final/FINAL_SWEEP.md and qa/final/final_sweep.json; scripts final_sweep_scan.js and final_sweep_report.js.
- Black: ffmpeg blackdetect d=0.1 pix_th=0.10 = 0 runs; luma mean < 8 = 0 frames. Freeze: 56,772 frames scanned at 192x108 with per-minute thresholds; 120 runs over 0.33 s listed with frame range, seconds, minute and shot (M01 1, M06 10, M07 3, M08 2, M09 7, M10 14, M11 9, M12 9, M13 10, M14 24, M15 16, M16 15). Abrupt jumps over 28: 96 (94 at shot/minute cuts; frames 762 and 3207 inside M01 S03/S11 already in accepted M01 QA).
- Joins 15: 13 hard cuts (including M12->M13 map refresh), 2 intentional continuing shots (M01->M02 S12->S13, M03->M04 S34->S35); no duplicate frame, no black frame, no flash (first->second luma step <= 0.05).
- Audio: integrated -16.5 LUFS, LRA 3.9 LU, true peak +0.6 dBFS; silence gaps >1.0 s at -50 dB = 0; last 10 s I -14.4 LUFS, true peak 0 dBFS, mean -18.8 dB, max 0 dB, 961,792 samples, end not cut. Narration timeline equals film time at all 15 boundaries (60 s steps); ASR word timestamps flag 14/15 boundaries as word-spanning (M05->M06 is a 0.42 s pause), all inside one continuous audio track; no word text committed.
- Frame budget: 56,772 packets = 56,772 unique PTS, 0 duplicate PTS, 0 bad steps, spacing 0.016666-0.016667 s, first PTS 0, last PTS 946.183333; no dropped or duplicate frame at any of the 15 joins.
- Automated sweep PASS. Audio listening, human visual review and private owner delivery remain open; delivery not attempted this turn.
