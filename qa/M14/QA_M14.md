# QA report — Minute M14 (S137–S147, [46800, 50400) = 13:00.000–14:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M14/M14.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `b98bc1026689f2cadda9d9b904d4a03d9af04c0a361c78666e740f00d185ea81` |
| Bytes | 48,591,766 |
| Render manifest | built 2026-12-25T23:43:26.431Z; 4 chunks of 900 frames; fpsSustained 14.36 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T23:43:57.162Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M14_proxy.json` — file `M14_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M14_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 6,607,333 B, sha256 `d681cdc98c32ed6e94a9153e81b200b82ddb902087a125a1fa110b9d0b9a010a`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M14_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S137 82/68, S138 82/68, S139 82/68, S140 82/68, S141 63/60, S142 63/60, S143 63/60, S144 63/60, S145 63/60, S146 63/60, S147 145/128 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 135.51–154.2; black frames 0; diff median 0.069; frozen runs [{"startFrame":0,"endFrame":119,"seconds":2},{"startFrame":120,"endFrame":239,"seconds":2},{"startFrame":240,"endFrame":359,"seconds":2},{"startFrame":360,"endFrame":419,"seconds":1},{"startFrame":780,"endFrame":839,"seconds":1},{"startFrame":853,"endFrame":872,"seconds":0.33},{"startFrame":873,"endFrame":899,"seconds":0.45},{"startFrame":900,"endFrame":1019,"seconds":2},{"startFrame":1020,"endFrame":1079,"seconds":1},{"startFrame":1080,"endFrame":1139,"seconds":1},{"startFrame":1140,"endFrame":1205,"seconds":1.1},{"startFrame":1225,"endFrame":1259,"seconds":0.58},{"startFrame":1260,"endFrame":1379,"seconds":2},{"startFrame":1920,"endFrame":1969,"seconds":0.83},{"startFrame":2006,"endFrame":2039,"seconds":0.57},{"startFrame":2040,"endFrame":2069,"seconds":0.5},{"startFrame":2070,"endFrame":2159,"seconds":1.5},{"startFrame":2160,"endFrame":2279,"seconds":2},{"startFrame":2280,"endFrame":2399,"seconds":2},{"startFrame":2790,"endFrame":2819,"seconds":0.5},{"startFrame":2820,"endFrame":2939,"seconds":2},{"startFrame":2940,"endFrame":3059,"seconds":2},{"startFrame":3060,"endFrame":3089,"seconds":0.5},{"startFrame":3480,"endFrame":3599,"seconds":2}]; abrupt jumps >28: 1 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":0,\"endFrame\":119,\"seconds\":2},{\"startFrame\":120,\"endFrame\":239,\"seconds\":2},{\"startFrame\":240,\"endFrame\":359,\"seconds\":2},{\"startFrame\":360,\"endFrame\":419,\"seconds\":1},{\"startFrame\":780,\"endFrame\":839,\"seconds\":1},{\"startFrame\":853,\"endFrame\":872,\"seconds\":0.33},{\"startFrame\":873,\"endFrame\":899,\"seconds\":0.45},{\"startFrame\":900,\"endFrame\":1019,\"seconds\":2},{\"startFrame\":1020,\"endFrame\":1079,\"seconds\":1},{\"startFrame\":1080,\"endFrame\":1139,\"seconds\":1},{\"startFrame\":1140,\"endFrame\":1205,\"seconds\":1.1},{\"startFrame\":1225,\"endFrame\":1259,\"seconds\":0.58},{\"startFrame\":1260,\"endFrame\":1379,\"seconds\":2},{\"startFrame\":1920,\"endFrame\":1969,\"seconds\":0.83},{\"startFrame\":2006,\"endFrame\":2039,\"seconds\":0.57},{\"startFrame\":2040,\"endFrame\":2069,\"seconds\":0.5},{\"startFrame\":2070,\"endFrame\":2159,\"seconds\":1.5},{\"startFrame\":2160,\"endFrame\":2279,\"seconds\":2},{\"startFrame\":2280,\"endFrame\":2399,\"seconds\":2},{\"startFrame\":2790,\"endFrame\":2819,\"seconds\":0.5},{\"startFrame\":2820,\"endFrame\":2939,\"seconds\":2},{\"startFrame\":2940,\"endFrame\":3059,\"seconds\":2},{\"startFrame\":3060,\"endFrame\":3089,\"seconds\":0.5},{\"startFrame\":3480,\"endFrame\":3599,\"seconds\":2}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 0–119 measured (2 s): S137 (local frames 0–119): slow push-in 1.00→1.05 over the chaparral set with the horned lizard and two harvester workers; start-to-end frames differ (mean pixel diff 5.70), but the slow move over flat ground keeps the per-frame luma change under 0.08 for the whole shot.
- Frames 120–239 measured (2 s): S137 (local frames 120–239): slow push-in 1.00→1.05 over the chaparral set with the horned lizard and two harvester workers; start-to-end frames differ (mean pixel diff 5.70), but the slow move over flat ground keeps the per-frame luma change under 0.08 for the whole shot.
- Frames 240–359 measured (2 s): S137 (local frames 240–359): slow push-in 1.00→1.05 over the chaparral set with the horned lizard and two harvester workers; start-to-end frames differ (mean pixel diff 5.70), but the slow move over flat ground keeps the per-frame luma change under 0.08 for the whole shot.
- Frames 360–419 measured (1 s): S137 (local frames 360–419): slow push-in 1.00→1.05 over the chaparral set with the horned lizard and two harvester workers; start-to-end frames differ (mean pixel diff 5.70), but the slow move over flat ground keeps the per-frame luma change under 0.08 for the whole shot.
- Frames 780–839 measured (1 s): S139 (local frames 780–839): slow push-in 1.00→1.06 on the close-up of the Argentine worker beside the lizard snout; start-to-end frames differ (diff 6.75); real camera motion.
- Frames 853–872 measured (0.33 s): S139 (local frames 853–872): slow push-in 1.00→1.06 on the close-up of the Argentine worker beside the lizard snout; start-to-end frames differ (diff 6.75); real camera motion.
- Frames 873–899 measured (0.45 s): S139 (local frames 873–899): slow push-in 1.00→1.06 on the close-up of the Argentine worker beside the lizard snout; start-to-end frames differ (diff 6.75); real camera motion.
- Frames 900–1019 measured (2 s): S139 (local frames 900–1019): slow push-in 1.00→1.06 on the close-up of the Argentine worker beside the lizard snout; start-to-end frames differ (diff 6.75); real camera motion.
- Frames 1020–1079 measured (1 s): S139 (local frames 1020–1079): slow push-in 1.00→1.06 on the close-up of the Argentine worker beside the lizard snout; start-to-end frames differ (diff 6.75); real camera motion.
- Frames 1080–1139 measured (1 s): S140 (local frames 1080–1139): slow push-in 1.00→1.04 on the weaker lizard close-up with dust; start-to-end frames differ (diff 5.20); real camera motion.
- Frames 1140–1205 measured (1.1 s): S140 (local frames 1140–1205): slow push-in 1.00→1.04 on the weaker lizard close-up with dust; start-to-end frames differ (diff 5.20); real camera motion.
- Frames 1225–1259 measured (0.58 s): S140 (local frames 1225–1259): slow push-in 1.00→1.04 on the weaker lizard close-up with dust; start-to-end frames differ (diff 5.20); real camera motion.
- Frames 1260–1379 measured (2 s): S140 (local frames 1260–1379): slow push-in 1.00→1.04 on the weaker lizard close-up with dust; start-to-end frames differ (diff 5.20); real camera motion.
- Frames 1920–1969 measured (0.83 s): S142 (local frames 1920–1969): slow push-in 1.00→1.06 on the two aphids; start-to-end frames differ (diff 9.91); real camera motion.
- Frames 2006–2039 measured (0.57 s): S142 (local frames 2006–2039): slow push-in 1.00→1.06 on the two aphids; start-to-end frames differ (diff 9.91); real camera motion.
- Frames 2040–2069 measured (0.5 s): S142 (local frames 2040–2069): slow push-in 1.00→1.06 on the two aphids; start-to-end frames differ (diff 9.91); real camera motion.
- Frames 2070–2159 measured (1.5 s): S143 (local frames 2070–2159): slow push-in 1.00→1.05 on the aphid, honeydew drop and worker; start-to-end frames differ (diff 9.06); real camera motion.
- Frames 2160–2279 measured (2 s): S143 (local frames 2160–2279): slow push-in 1.00→1.05 on the aphid, honeydew drop and worker; start-to-end frames differ (diff 9.06); real camera motion.
- Frames 2280–2399 measured (2 s): S143 (local frames 2280–2399): slow push-in 1.00→1.05 on the aphid, honeydew drop and worker; start-to-end frames differ (diff 9.06); real camera motion.
- Frames 2790–2819 measured (0.5 s): S145 (local frames 2790–2819): slow push-in 1.00→1.05 on the milking action and approaching ladybird; start-to-end frames differ (diff 9.22); real camera and action motion.
- Frames 2820–2939 measured (2 s): S145 (local frames 2820–2939): slow push-in 1.00→1.05 on the milking action and approaching ladybird; start-to-end frames differ (diff 9.22); real camera and action motion.
- Frames 2940–3059 measured (2 s): S145 (local frames 2940–3059): slow push-in 1.00→1.05 on the milking action and approaching ladybird; start-to-end frames differ (diff 9.22); real camera and action motion.
- Frames 3060–3089 measured (0.5 s): S145 (local frames 3060–3089): slow push-in 1.00→1.05 on the milking action and approaching ladybird; start-to-end frames differ (diff 9.22); real camera and action motion.
- Frames 3480–3599 measured (2 s): S147 (local frames 3480–3599): deliberate still split-screen hold: broken native food chain beside the farmed aphid colony with the title plate; start-to-end frames match (diff 0.07); no camera or action move is intended in this closing shot.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S137 780.00-787.00","S138 787.00-793.00","S139 793.00-798.00","S140 798.00-803.00","S141 803.00-809.50","S142 809.50-814.50","S143 814.50-820.00","S144 820.00-826.50","S145 826.50-831.50","S146 831.50-838.00"]; 116 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 28 unique labels captured from live scene draws (33 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M14_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 832–835 s | `M14_01_item10_832.0-835.0s_1280x720_30fps.mp4` | 90 | 3 | 526,144 | `c5d5f95543f214100315cd6d8619f7e7cb5ef417a5eb0c8a3670b563cbc4f412` | pass |
| 12 | 838.2–839.8 s | `M14_02_item12_838.2-839.8s_1280x720_30fps.mp4` | 48 | 1.6 | 73,656 | `abe3731d11e1118df7a17c9705b052aba06192b01be0119689c9a4082a6b1e93` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S137–S147 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S146 chip moved to x 1080 and S147 right chip moved to x 1280 so both stay inside the right margin. Audit after the moves: 33 frames, 84 labels, 0 overflow, 0 overlap.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M14/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (33 shot-boundary frames), `crops/`.
