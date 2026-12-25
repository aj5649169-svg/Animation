# QA report — Minute M04 (S35–S46, [10800, 14400) = 03:00.000–04:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M04/M04.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `ebbf16055d359adb4ec9405706263ccf94c5ecfffa82a60cff94a0c84b573c70` |
| Bytes | 107,009,034 |
| Render manifest | built 2026-12-25T21:27:56.284Z; 4 chunks of 900 frames; fpsSustained 7.248 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T21:29:13.523Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M04_proxy.json` — file `M04_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M04_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 14,521,370 B, sha256 `cdf1917e57850af3bb04e32f1c56babd44c95d6d885b16ba3f624036f8d24f05`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M04_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S35 225/119, S36 170/120, S37 103/129, S38 109/156, S39 108/156, S40 105/129, S41 137/264, S42 145/264, S43 106/264, S44 184/264, S45 103/111, S46 162/264 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 42.98–189.27; black frames 0; diff median 0.24; frozen runs []; abrupt jumps >28: 9 | ok |
| Automated issues | none | PASS |

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S35 180.00-184.33","S36 184.33-190.00","S41 211.00-216.00","S42 216.00-221.00","S43 221.00-227.00","S46 236.00-240.00"]; 60 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots ["S46"]; 3 live scene layout samples (scene.crowdAt), up to 33 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 51 unique labels captured from live scene draws (36 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check** on the FIXES item 11 times ["208.00-230.00"]: 22 frames; upper-right sky band (x 0.46–0.98, y 0.01–0.17) needs edge fraction >= 0.012 or std >= 18; worst frame {"t":32,"mean":217.57,"std":13.74,"edgeFraction":0.0419}; flagged: **0** → PASS.

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M04_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 5 | 180.1–184.2 s | `M04_01_item5_180.1-184.2s_1280x720_30fps.mp4` | 123 | 4.1 | 2,014,761 | `28ece0cc278816f0503c8fd9884d2e4b367cf98f563938caab19e497f20861d5` | pass |
| 6 | 184.4–189.9 s | `M04_02_item6_184.4-189.9s_1280x720_30fps.mp4` | 165 | 5.5 | 1,120,280 | `654c61ad310daf765d033f5d9ad1b7bd6cdb8650b310fabdc575e99e7edff2ec` | pass |
| 6 | 190.1–195.6 s | `M04_03_item6_190.1-195.6s_1280x720_30fps.mp4` | 165 | 5.5 | 975,315 | `6e7c40c5648a19d540b5403a3198831889288736ed98f4a5f8a78e58b0a0e395` | pass |
| 7 | 195.8–200.95 s | `M04_04_item7_195.8-200.9s_1280x720_30fps.mp4` | 155 | 5.167 | 1,691,784 | `94a41f5f6b0b6fb886e273fb72ea461be36cd72a1d6322fa5453b1631fc79c5b` | pass |
| 8 | 201.1–205.7 s | `M04_05_item8_201.1-205.7s_1280x720_30fps.mp4` | 138 | 4.6 | 2,270,124 | `1a2c9d6afabe36986dbef05e4bf210e5aee74dfd7269ed71c8794c50aecab111` | pass |
| 6 | 205.9–210.9 s | `M04_06_item6_205.9-210.9s_1280x720_30fps.mp4` | 150 | 5 | 869,127 | `0b956491e292e928c3c0d016bda2e805bde13054e527c9bc0ab81c95509af44a` | pass |
| 11 | 211.1–215.9 s | `M04_07_item11_211.1-215.9s_1280x720_30fps.mp4` | 144 | 4.8 | 1,130,226 | `45a595fb6f5d77f892160cc36c10d171c290afa65ed0154f0182feda18434d49` | pass |
| 11 | 216.1–220.9 s | `M04_08_item11_216.1-220.9s_1280x720_30fps.mp4` | 144 | 4.8 | 1,201,234 | `a8c3187ffb308324eaf412cf3b41cabf1e8927b4982aa41db87bcdb9c3ddde3c` | pass |
| 11 | 221.1–226.9 s | `M04_09_item11_221.1-226.9s_1280x720_30fps.mp4` | 174 | 5.8 | 1,180,311 | `e1775ff857a624bc80109cc80f02d8ce728b702ad169421174d8fa09f6389778` | pass |
| 9 | 236.05–239.95 s | `M04_10_item9_236.1-239.9s_1280x720_30fps.mp4` | 117 | 3.9 | 1,621,520 | `b8ddc52c24e440968551eb90bb7927e6e3bb7f102fba2793703211a3da7e267b` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Item 5 — S35/S36 raft: S35 inherits the redrawn S34 raft (TopDownAnt workers + 3 amber crowned queens); S36 small raft on the South America chart draws 16 TopDownAnt workers + 3 TopDownAnt queens (`src/scenes/m04_scenes.js`).
- Item 6 — S36/S37/S40/S42 sky smudges replaced by shared `driftingClouds` from `src/engine/atmosphere.js` (recognisable cloud forms with offset shadows, never soft dark blobs).
- Item 7 — S38 crate words: `COFFEE`/`PRODUCE`/`SUGAR` stencil boards are now drawn after the ants on opaque dark boards at 64 px, and worker climb is limited to 24 px, so words stay fully clear.
- Item 8 — S39 stowaways: shared `TopDownAnt` rig (legs, elbowed antennae, mandibles, gaster) on a staggered 10×3 grid at scale 1.5 inside the crate, replacing the brown ellipse placeholders.
- Item 9 — S46 swarm: new shared asset `src/art/swarm.js` buildSwarm — 46 workers across four depth planes (y 792/820/852/892, scale 0.92–1.36, 11–12 per plane, pitch 250–332 design px), slow pull-back, dust between layers. S46 and the M05 hand-off use the same asset.
- Item 11 — S41–S43 closer framing (zoom 1.12–1.20 centred y 600–620), larger natives (0.96–1.02) and Argentine workers (1.5–1.58) in S42, richer shared garden background (treeline/fence/planting).
- Item 10 — Labels at 56 px minimum via shared typography; plates auto-size and no plate/chip overlap.
- Hand-off defect (240.0–241.7 s): `src/scenes/m05_scenes.js` S47 now continues the shared swarm march (same absolute-time motion and camera as S46 exit) from 240.0 to 241.42 s, then cross-dissolves to the world chart over 241.42–241.72 s; chart rings/plate start after 241.73 s. The M04 master itself still ends at 240.0 s; the continuation lives in M05 S47 (batch M05 not started otherwise).

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: `qa/M04/drive_bundle.json` keeps the earlier real Drive upload entries for this minute; no new Drive upload was made during the fix pass, so the bundle is the historical QA bundle, not a re-upload of this re-pass.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`QA_M04.md`, `STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `drive_bundle.json`, `gate_allow_demo.txt`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (36 shot-boundary frames), `crops/`.
