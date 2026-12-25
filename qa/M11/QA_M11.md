# QA report — Minute M11 (S105–S114, [36000, 39600) = 10:00.000–11:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M11/M11.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `1df10de16b33632eac63f12f7deb11ce91c0c2f9ab69bf14ab85e050cc6cad98` |
| Bytes | 58,453,619 |
| Render manifest | built 2026-12-25T23:20:18.834Z; 4 chunks of 900 frames; fpsSustained 13.817 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T23:20:53.938Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M11_proxy.json` — file `M11_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M11_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 8,214,675 B, sha256 `88c86da07a8409d95aa5aee086e1cc5a4ce6d269643142007b49d53b7ebee860`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M11_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S105 101/66, S106 155/217, S107 112/101, S108 119/73, S109 109/217, S110 102/264, S111 102/264, S112 112/101, S113 68/81, S114 68/81 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 42.4–134.85; black frames 0; diff median 0.1; frozen runs [{"startFrame":0,"endFrame":119,"seconds":2},{"startFrame":120,"endFrame":239,"seconds":2},{"startFrame":240,"endFrame":299,"seconds":1},{"startFrame":845,"endFrame":877,"seconds":0.55},{"startFrame":1073,"endFrame":1105,"seconds":0.55},{"startFrame":1157,"endFrame":1185,"seconds":0.48},{"startFrame":2120,"endFrame":2143,"seconds":0.4},{"startFrame":3257,"endFrame":3299,"seconds":0.72},{"startFrame":3318,"endFrame":3350,"seconds":0.55}]; abrupt jumps >28: 5 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":0,\"endFrame\":119,\"seconds\":2},{\"startFrame\":120,\"endFrame\":239,\"seconds\":2},{\"startFrame\":240,\"endFrame\":299,\"seconds\":1},{\"startFrame\":845,\"endFrame\":877,\"seconds\":0.55},{\"startFrame\":1073,\"endFrame\":1105,\"seconds\":0.55},{\"startFrame\":1157,\"endFrame\":1185,\"seconds\":0.48},{\"startFrame\":2120,\"endFrame\":2143,\"seconds\":0.4},{\"startFrame\":3257,\"endFrame\":3299,\"seconds\":0.72},{\"startFrame\":3318,\"endFrame\":3350,\"seconds\":0.55}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 0–119 (2 s; S105): slow push-in 1.00→1.04 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.
- Frames 120–239 (2 s; S105): slow push-in 1.00→1.04 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.
- Frames 240–299 (1 s; S105): slow push-in 1.00→1.04 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.
- Frames 845–877 (0.55 s; S107): short 0.5 s lulls in the S107 volume diagram while the handheld drift moves over the dark backdrop; the picture changes from start to end.
- Frames 1073–1105 (0.55 s; S107): short 0.5 s lulls in the S107 volume diagram while the handheld drift moves over the dark backdrop; the picture changes from start to end.
- Frames 1157–1185 (0.48 s; S107): short 0.5 s lulls in the S107 volume diagram while the handheld drift moves over the dark backdrop; the picture changes from start to end.
- Frames 2120–2143 (0.4 s; S110): short 0.4 s lull inside the S110 fallen-pile close-up; the camera push and scavengers keep the picture moving.
- Frames 3257–3299 (0.72 s; S113): short 0.5–0.7 s lulls inside the S113 refuse-chamber push-in while the carrier moves slowly; the picture changes from start to end.
- Frames 3318–3350 (0.55 s; S113): short 0.5–0.7 s lulls inside the S113 refuse-chamber push-in while the carrier moves slowly; the picture changes from start to end.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S105 600.00-605.00","S106 605.00-611.00","S107 611.00-619.80","S108 619.80-625.50","S109 625.50-631.00","S110 631.00-638.00","S111 638.00-645.00","S112 645.00-651.50","S113 651.50-656.50","S114 656.50-660.00"]; 120 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 29 unique labels captured from live scene draws (30 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M11_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 606–609 s | `M11_01_item10_606.0-609.0s_1280x720_30fps.mp4` | 90 | 3 | 469,462 | `eb5aba393956fe9762262499b6611f72020b6b08d60f522a5f76872e8611d1ca` | pass |
| 10 | 620.2–623.2 s | `M11_02_item10_620.2-623.2s_1280x720_30fps.mp4` | 90 | 3 | 313,177 | `2ae09c1d34166ba711403a78cc3bba50d6bef7a6aecda9ce9726e62cf9a36811` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S105–S114 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S106 title plate moved bottom-left (y 880) clear of the top annotation; S108 title plate moved to x 1010 clear of the map label "30-mile front · one year of casualties". Audit after the moves: 30 frames, 87 labels, 0 overflow, 0 overlap.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M11/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (30 shot-boundary frames), `crops/`.
