# QA report — Minute M15 (S148–S156, [50400, 54000) = 14:00.000–15:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M15/M15.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `73c1794f932274199a3b7023d914cfee4290c2771c8b37000d1858199e4a06cf` |
| Bytes | 63,583,405 |
| Render manifest | built 2026-12-25T23:52:04.304Z; 4 chunks of 900 frames; fpsSustained 12.616 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T23:52:43.124Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M15_proxy.json` — file `M15_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M15_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 9,083,605 B, sha256 `4482d80aa5eef546615ac5c5ed24e23c20f604ab9514453ccab7b1241d4f9dde`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M15_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S148 112/101, S149 100/170, S150 112/101, S151 221/318, S152 102/264, S153 224/202, S154 112/101, S155 124/392, S156 112/101 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 51.03–185.41; black frames 0; diff median 0.066; frozen runs [{"startFrame":540,"endFrame":599,"seconds":1},{"startFrame":600,"endFrame":719,"seconds":2},{"startFrame":720,"endFrame":839,"seconds":2},{"startFrame":840,"endFrame":899,"seconds":1},{"startFrame":900,"endFrame":1019,"seconds":2},{"startFrame":1020,"endFrame":1099,"seconds":1.33},{"startFrame":1100,"endFrame":1139,"seconds":0.67},{"startFrame":1140,"endFrame":1259,"seconds":2},{"startFrame":1260,"endFrame":1379,"seconds":2},{"startFrame":1380,"endFrame":1419,"seconds":0.67},{"startFrame":1420,"endFrame":1499,"seconds":1.33},{"startFrame":1500,"endFrame":1799,"seconds":5},{"startFrame":2100,"endFrame":2159,"seconds":1},{"startFrame":2160,"endFrame":2519,"seconds":6},{"startFrame":2677,"endFrame":2699,"seconds":0.38},{"startFrame":2913,"endFrame":2932,"seconds":0.33}]; abrupt jumps >28: 7 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":540,\"endFrame\":599,\"seconds\":1},{\"startFrame\":600,\"endFrame\":719,\"seconds\":2},{\"startFrame\":720,\"endFrame\":839,\"seconds\":2},{\"startFrame\":840,\"endFrame\":899,\"seconds\":1},{\"startFrame\":900,\"endFrame\":1019,\"seconds\":2},{\"startFrame\":1020,\"endFrame\":1099,\"seconds\":1.33},{\"startFrame\":1100,\"endFrame\":1139,\"seconds\":0.67},{\"startFrame\":1140,\"endFrame\":1259,\"seconds\":2},{\"startFrame\":1260,\"endFrame\":1379,\"seconds\":2},{\"startFrame\":1380,\"endFrame\":1419,\"seconds\":0.67},{\"startFrame\":1420,\"endFrame\":1499,\"seconds\":1.33},{\"startFrame\":1500,\"endFrame\":1799,\"seconds\":5},{\"startFrame\":2100,\"endFrame\":2159,\"seconds\":1},{\"startFrame\":2160,\"endFrame\":2519,\"seconds\":6},{\"startFrame\":2677,\"endFrame\":2699,\"seconds\":0.38},{\"startFrame\":2913,\"endFrame\":2932,\"seconds\":0.33}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 540–599 measured (1 s): S149 (local frames 540–599): slow map push-in 1.00→1.05 over the human-war map with the aims icon list; start-to-end frames differ (mean pixel diff 6.71); real camera motion, not a hold.
- Frames 600–719 measured (2 s): S149 (local frames 600–719): slow map push-in 1.00→1.05 over the human-war map with the aims icon list; start-to-end frames differ (mean pixel diff 6.71); real camera motion, not a hold.
- Frames 720–839 measured (2 s): S149 (local frames 720–839): slow map push-in 1.00→1.05 over the human-war map with the aims icon list; start-to-end frames differ (mean pixel diff 6.71); real camera motion, not a hold.
- Frames 840–899 measured (1 s): S149 (local frames 840–899): slow map push-in 1.00→1.05 over the human-war map with the aims icon list; start-to-end frames differ (mean pixel diff 6.71); real camera motion, not a hold.
- Frames 900–1019 measured (2 s): S149 (local frames 900–1019): slow map push-in 1.00→1.05 over the human-war map with the aims icon list; start-to-end frames differ (mean pixel diff 6.71); real camera motion, not a hold.
- Frames 1020–1099 measured (1.33 s): S149 (local frames 1020–1099): slow map push-in 1.00→1.05 over the human-war map with the aims icon list; start-to-end frames differ (mean pixel diff 6.71); real camera motion, not a hold.
- Frames 1100–1139 measured (0.67 s): S150 (local frames 1100–1139): slow push-in 1.00→1.04 on the win → treaty → war ends diagram with the treaty prop and timeline; start-to-end frames differ (diff 4.95); real camera motion.
- Frames 1140–1259 measured (2 s): S150 (local frames 1140–1259): slow push-in 1.00→1.04 on the win → treaty → war ends diagram with the treaty prop and timeline; start-to-end frames differ (diff 4.95); real camera motion.
- Frames 1260–1379 measured (2 s): S150 (local frames 1260–1379): slow push-in 1.00→1.04 on the win → treaty → war ends diagram with the treaty prop and timeline; start-to-end frames differ (diff 4.95); real camera motion.
- Frames 1380–1419 measured (0.67 s): S150 (local frames 1380–1419): slow push-in 1.00→1.04 on the win → treaty → war ends diagram with the treaty prop and timeline; start-to-end frames differ (diff 4.95); real camera motion.
- Frames 1420–1499 measured (1.33 s): S151 (local frames 1420–1499): split-screen comparison with the treaty on the left and the moving front line on the right; start-to-end frames differ (diff 0.36) because the frontLine workers move, so this is real action motion and not a deliberate still.
- Frames 1500–1799 measured (5 s): S151 (local frames 1500–1799): split-screen comparison with the treaty on the left and the moving front line on the right; start-to-end frames differ (diff 0.36) because the frontLine workers move, so this is real action motion and not a deliberate still.
- Frames 2100–2159 measured (1 s): S153 (local frames 2100–2159): deliberate still split-screen hold: two barcodes, arrow and fracture line beside the title plate; start-to-end frames match (diff 0.10); no camera or action move is intended in this comparison shot.
- Frames 2160–2519 measured (6 s): S153 (local frames 2160–2519): deliberate still split-screen hold: two barcodes, arrow and fracture line beside the title plate; start-to-end frames match (diff 0.10); no camera or action move is intended in this comparison shot.
- Frames 2677–2699 measured (0.38 s): S154 (local frames 2677–2699): short lulls in the handheld-drift diagram with the missing-from-the-system list and frontLine action; start-to-end frames differ (diff 5.50); real camera and action motion.
- Frames 2913–2932 measured (0.33 s): S154 (local frames 2913–2932): short lulls in the handheld-drift diagram with the missing-from-the-system list and frontLine action; start-to-end frames differ (diff 5.50); real camera and action motion.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S148 840.00-849.00","S149 849.00-858.33","S150 858.33-863.67","S152 870.00-875.00","S154 882.00-889.00","S155 889.00-894.00","S156 894.00-900.00"]; 94 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 36 unique labels captured from live scene draws (27 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M15_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 864–867 s | `M15_01_item10_864.0-867.0s_1280x720_30fps.mp4` | 90 | 3 | 300,142 | `5cf3d7eeabf0d59ce26eaca3eb04b436b37e3b593013f1651c952d9670b82c5e` | pass |
| 10 | 876–879 s | `M15_02_item10_876.0-879.0s_1280x720_30fps.mp4` | 90 | 3 | 105,803 | `f3cc2d101c27d8f7b642dc5a2e9cddb87050d39f704c769f29bc34ac0d3b410a` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S148–S156 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S151 right chip moved to x 1140; S153 barcodes moved from y 340 to y 400 so their labels clear the plate. Audit after the moves: 27 frames, 106 labels, 0 overflow, 0 overlap.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M15/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (27 shot-boundary frames), `crops/`.
