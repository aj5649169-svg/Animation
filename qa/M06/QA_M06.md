# QA report — Minute M06 (S58–S67, [18000, 21600) = 05:00.000–06:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M06/M06.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `f14f25b81af484a27efe0ccee3cb84b39b2ac154e64b63d0696fc3c6016a222a` |
| Bytes | 60,934,329 |
| Render manifest | built 2026-12-25T22:42:52.804Z; 4 chunks of 900 frames; fpsSustained 11.216 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T22:43:29.923Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M06_proxy.json` — file `M06_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M06_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 9,002,982 B, sha256 `96166f5544ea29b5569333ebdd4afa44639e4130b05b2537ca847a44ce4b5bc0`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M06_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S58 118/204, S59 112/101, S60 124/392, S61 155/217, S62 112/101, S63 224/202, S64 155/217, S65 155/217, S66 118/204, S67 124/392 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 50.75–156.21; black frames 0; diff median 0.101; frozen runs [{"startFrame":1390,"endFrame":1419,"seconds":0.5},{"startFrame":1436,"endFrame":1465,"seconds":0.5},{"startFrame":1512,"endFrame":1534,"seconds":0.38},{"startFrame":1535,"endFrame":1580,"seconds":0.77},{"startFrame":1581,"endFrame":1603,"seconds":0.38},{"startFrame":1620,"endFrame":1651,"seconds":0.53},{"startFrame":1673,"endFrame":1715,"seconds":0.72},{"startFrame":1740,"endFrame":1787,"seconds":0.8},{"startFrame":1800,"endFrame":1919,"seconds":2},{"startFrame":1920,"endFrame":2149,"seconds":3.83}]; abrupt jumps >28: 7 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":1390,\"endFrame\":1419,\"seconds\":0.5},{\"startFrame\":1436,\"endFrame\":1465,\"seconds\":0.5},{\"startFrame\":1512,\"endFrame\":1534,\"seconds\":0.38},{\"startFrame\":1535,\"endFrame\":1580,\"seconds\":0.77},{\"startFrame\":1581,\"endFrame\":1603,\"seconds\":0.38},{\"startFrame\":1620,\"endFrame\":1651,\"seconds\":0.53},{\"startFrame\":1673,\"endFrame\":1715,\"seconds\":0.72},{\"startFrame\":1740,\"endFrame\":1787,\"seconds\":0.8},{\"startFrame\":1800,\"endFrame\":1919,\"seconds\":2},{\"startFrame\":1920,\"endFrame\":2149,\"seconds\":3.83}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 1390–1419 (0.5 s; S62): slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.
- Frames 1436–1465 (0.5 s; S62): slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.
- Frames 1512–1534 (0.38 s; S62): slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.
- Frames 1535–1580 (0.77 s; S62): slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.
- Frames 1581–1603 (0.38 s; S62): slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.
- Frames 1620–1651 (0.53 s; S62): slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.
- Frames 1673–1715 (0.72 s; S62): slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.
- Frames 1740–1787 (0.8 s; S62): slow push-in 1.00→1.04 on the specimen card with an idle worker; the picture changes from start to end (not a static hold); per-frame mean luma difference stays under the 0.08 heuristic threshold on this dark backdrop.
- Frames 1800–1919 (2 s; S63): deliberate hold: still split-screen comparison (two idle workers, barcode strips, title plate and arrow); no action move is intended in this 6 s shot.
- Frames 1920–2149 (3.83 s; S63): deliberate hold: still split-screen comparison (two idle workers, barcode strips, title plate and arrow); no action move is intended in this 6 s shot.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S58 300.00-303.83","S59 303.83-309.67","S60 309.67-316.50","S61 316.50-323.17","S62 323.17-329.83","S64 335.83-341.50","S65 341.50-347.00","S66 347.00-352.83","S67 352.83-360.00"]; 108 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 24 unique labels captured from live scene draws (30 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M06_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 330.6–333.2 s | `M06_01_item10_330.6-333.2s_1280x720_30fps.mp4` | 78 | 2.6 | 109,546 | `41665e790b75f97826951da1e76b595b1ab96205cb5d0e9fb908037a2f5440b5` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S58–S67 rendered at 4K60 through `src/scenes/planned_scene.js` and `src/shotkit/render.js`; the template camera now receives the shot `t0`/`t1` (it previously used absolute time with a 5 s default, so camera moves were stuck at the end position). All M06 shots now move as designed.
- Label-layout pass (56 px minimum): labels >= 32 px are clamped to 56 px and record their box; map micro-text under 32 px (graticule, scale notes, tiny place names) is drawn at its designed size and is not a label. S63 barcode strips moved to y 350 so their labels clear the title plate. 0 overflow or overlap on all 30 audited frames.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M06/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`QA_M06.md`, `STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (30 shot-boundary frames), `crops/`.
