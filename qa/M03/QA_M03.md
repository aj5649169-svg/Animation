# QA report — Minute M03 (S23–S34, [7200, 10800) = 02:00.000–03:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M03/M03.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `060832212d6f379897f427a50aa53c52359071a8e45c8a6527974f31a424eb31` |
| Bytes | 102,024,565 |
| Render manifest | built 2026-12-25T21:40:43.158Z; 4 chunks of 900 frames; fpsSustained 8.189 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T21:41:41.918Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M03_proxy.json` — file `M03_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M03_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 13,705,920 B, sha256 `22e6c146dcf3c5359999c089eb1ac25d223965b562ee8994334f3ea689d6e63f`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M03_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S23 115/264, S24 126/264, S25 148/264, S26 124/101, S27 103/120, S28 110/155, S29 134/155, S30 108/155, S31 158/101, S32 121/264, S33 118/155, S34 224/119 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 45.75–186.97; black frames 0; diff median 0.197; frozen runs []; abrupt jumps >28: 5 | ok |
| Automated issues | none | PASS |

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S23 120.00-123.00","S24 123.00-128.00","S25 128.00-134.00","S33 165.00-171.00","S34 171.00-180.00"]; 58 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots ["S23","S24","S25"]; 9 live scene layout samples (scene.crowdAt), up to 14 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 44 unique labels captured from live scene draws (36 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check** on the FIXES item 11 times ["120.00-132.00"]: 12 frames; upper-right sky band (x 0.46–0.98, y 0.01–0.17) needs edge fraction >= 0.012 or std >= 18; worst frame {"t":2,"mean":212.21,"std":21.63,"edgeFraction":0.0386}; flagged: **0** → PASS.

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M03_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 11 | 120.1–122.9 s | `M03_01_item11_120.1-122.9s_1280x720_30fps.mp4` | 84 | 2.8 | 590,453 | `73cfbf765784be593f1b283986150b2edc5bd4fd3b5925e2b0053a3365286ff4` | pass |
| 11 | 123.1–127.9 s | `M03_02_item11_123.1-127.9s_1280x720_30fps.mp4` | 144 | 4.8 | 1,047,351 | `8716d8f2991d780008027ed79277a817ef10305edd1062b5c5336861cb112ddd` | pass |
| 12 | 128.2–133.6 s | `M03_03_item12_128.2-133.6s_1280x720_30fps.mp4` | 162 | 5.4 | 1,537,202 | `a2ed9cd7a715f6744654f036232911542f62a13a43dfb051b94e5ef2d410abc2` | pass |
| 5 | 165.1–170.9 s | `M03_04_item5_165.1-170.9s_1280x720_30fps.mp4` | 174 | 5.8 | 991,701 | `e6abf1aafcbaf9514d7006e3c9bcc055f4d9017111d04431327f4a32237a8a53` | pass |
| 4 | 171.1–179.9 s | `M03_05_item4_171.1-179.9s_1280x720_30fps.mp4` | 264 | 8.8 | 4,411,607 | `b0337efc2bf397e12a08f73e43f9d4ff60b79ee6c04d0a674252e5dc9287231e` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Item 10 — Typography: all labels now >= 56 design px (10.5 px em at 360 px wide, 56 px at 1080p) via `src/engine/type.js`; shared `drawPlate`/`drawChip` replaced the three local copies.
- Item 11 — S23–S25 closer framing (zoom 1.12–1.19 centred y 580–600) + shared garden asset `src/art/m03art.js` buildGarden enriched with 14 treeline canopies, 18 fence posts + rails, 16 climbing plants/flowers, overhanging branches and leaf clusters (bg detail 250–264, up from 101–120 in these shots).
- Item 12 — S25 crossed-out 30-mile border: `src/scenes/m03_scenes.js` redraws a clear measuring tape between two nest stakes with ticks, then a bold amber X with dark casing; chip "not a 30-mile militarized border" moved below the plate; second chip "just a few metres between nests".
- Item 4 + 5 — S33/S34 raft: `src/rig/topdown.js` TopDownAnt bodies replace the red dash/ellipse lattice in S33 (14 workers) and S34 (linked worker raft, scale 1.42 in lattice spacing 54×46; 3 amber queens with crown and wing pads at scale 2.05, spread ±158 px so each is distinct). S34 plate now slides in from the left with easeOutCubic over 0.5 s at 171.35 s and is fully on screen by 171.85 s (auto width/height, readable).
- Item 6 — S33 drifting sky smudges replaced by shared `src/engine/atmosphere.js` `driftingClouds` (shaped cream cloud + soft offset shadow).

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: `qa/M03/drive_bundle.json` keeps the earlier real Drive upload entries for this minute; no new Drive upload was made during the fix pass, so the bundle is the historical QA bundle, not a re-upload of this re-pass.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`QA_M03.md`, `STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `drive_bundle.json`, `gate_allow_demo.txt`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (36 shot-boundary frames), `crops/`.
