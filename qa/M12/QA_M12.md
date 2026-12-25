# QA report — Minute M12 (S115–S124, [39600, 43200) = 11:00.000–12:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M12/M12.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `ec46c5cb93f2896bb1e385ac285caf4498e69b08442656c36bda5c954d803c25` |
| Bytes | 57,007,290 |
| Render manifest | built 2026-12-25T23:27:01.910Z; 4 chunks of 900 frames; fpsSustained 9.129 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T23:27:05.829Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M12_proxy.json` — file `M12_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M12_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 8,470,564 B, sha256 `f4c5de455a311c4a165a0f715c38b199ffa5f366cd8b8b90cd9f1985cc1f4331`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M12_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S115 169/147, S116 118/204, S117 118/204, S118 118/204, S119 224/202, S120 112/101, S121 112/101, S122 102/264, S123 204/528, S124 118/204 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 50.64–139.19; black frames 0; diff median 0.106; frozen runs [{"startFrame":0,"endFrame":419,"seconds":7},{"startFrame":1047,"endFrame":1066,"seconds":0.33},{"startFrame":1095,"endFrame":1124,"seconds":0.5},{"startFrame":1140,"endFrame":1172,"seconds":0.55},{"startFrame":1194,"endFrame":1226,"seconds":0.55},{"startFrame":1260,"endFrame":1279,"seconds":0.33},{"startFrame":1667,"endFrame":1724,"seconds":0.97},{"startFrame":1920,"endFrame":1957,"seconds":0.63},{"startFrame":1958,"endFrame":2002,"seconds":0.75}]; abrupt jumps >28: 6 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":0,\"endFrame\":419,\"seconds\":7},{\"startFrame\":1047,\"endFrame\":1066,\"seconds\":0.33},{\"startFrame\":1095,\"endFrame\":1124,\"seconds\":0.5},{\"startFrame\":1140,\"endFrame\":1172,\"seconds\":0.55},{\"startFrame\":1194,\"endFrame\":1226,\"seconds\":0.55},{\"startFrame\":1260,\"endFrame\":1279,\"seconds\":0.33},{\"startFrame\":1667,\"endFrame\":1724,\"seconds\":0.97},{\"startFrame\":1920,\"endFrame\":1957,\"seconds\":0.63},{\"startFrame\":1958,\"endFrame\":2002,\"seconds\":0.75}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 0–419 (7 s; S115): deliberate hold: still split-screen comparison (underground refuse chamber beside a clean sidewalk, title plate); start and end frames match, no action move is intended in this 7 s shot.
- Frames 1047–1066 (0.33 s; S117): short 0.33–0.55 s lulls inside the S117 world-map push-in (1.00→1.05); the picture changes from start to end and is not a static hold.
- Frames 1095–1124 (0.5 s; S117): short 0.33–0.55 s lulls inside the S117 world-map push-in (1.00→1.05); the picture changes from start to end and is not a static hold.
- Frames 1140–1172 (0.55 s; S117): short 0.33–0.55 s lulls inside the S117 world-map push-in (1.00→1.05); the picture changes from start to end and is not a static hold.
- Frames 1194–1226 (0.55 s; S117): short 0.33–0.55 s lulls inside the S117 world-map push-in (1.00→1.05); the picture changes from start to end and is not a static hold.
- Frames 1260–1279 (0.33 s; S117): short 0.33–0.55 s lulls inside the S117 world-map push-in (1.00→1.05); the picture changes from start to end and is not a static hold.
- Frames 1667–1724 (0.97 s; S119): 1 s lull at the start of the S119 split-screen while the two ants begin their antenna contact; the action.meet move continues across the shot and the picture changes from start to end.
- Frames 1920–1957 (0.63 s; S119): 1 s lull at the start of the S119 split-screen while the two ants begin their antenna contact; the action.meet move continues across the shot and the picture changes from start to end.
- Frames 1958–2002 (0.75 s; S120): short lull at the start of the S120 diversity chart; handheld drift keeps the picture moving.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S116 667.00-673.67","S117 673.67-681.33","S118 681.33-687.78","S120 692.63-697.07","S121 697.07-702.62","S122 702.62-708.67","S124 714.88-720.00"]; 83 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 26 unique labels captured from live scene draws (30 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M12_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 661–664 s | `M12_01_item10_661.0-664.0s_1280x720_30fps.mp4` | 90 | 3 | 102,245 | `4638cf0fe02247ce2de0db34a38e09c39a0716deaa1dc83d0b4d6399b929f809` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S115–S124 rendered at 4K60 through the planned-shot bridge. Label-layout audit before render: 30 frames, 81 labels, 0 overflow, 0 overlap.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M12/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (30 shot-boundary frames), `crops/`.
