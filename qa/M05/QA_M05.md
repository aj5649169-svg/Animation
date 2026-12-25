# QA report — Minute M05 (S47 hand-off range 240.0–241.73 s only ([14400, 14504)) — M05 batch NOT started)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M05/M05.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `fdc817015aa632bb358151b3029c6327a690d03617983aa39aa3e9dcd942a788` |
| Bytes | 89,553,625 |
| Render manifest | built 2026-12-25T22:00:04.530Z; 4 chunks of 900 frames; fpsSustained 10.034 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T22:01:06.860Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M05_proxy.json` — file `M05_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M05_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 11,131,923 B, sha256 `6e4f2b6ea50cf233a233d479d7ca267a1159e66a8a2c41ca5b0228c428bbd635`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M05_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S47 273/393, S48 113/129, S49 204/264, S50 209/264, S51 210/264, S52 215/264, S53 227/264, S54 212/264, S55 218/264, S56 216/264, S57 110/129 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 58.31–146.2; black frames 0; diff median 0.171; frozen runs []; abrupt jumps >28: 5 | ok |
| Automated issues | none | PASS |

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S47 240.00-245.67","S47-handoff 240.00-241.70"]; 14 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots ["S47"]; 4 live scene layout samples (scene.crowdAt), up to 34 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 40 unique labels captured from live scene draws (36 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M05_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 0 | 240–241.73 s | `M05_01_item0_240.0-241.7s_1280x720_30fps.mp4` | 52 | 1.733 | 517,216 | `2658037e116ead61441e286e40bb8bbb8c9e19de05a332030525318079b8fe4a` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Hand-off defect (240.0–241.7 s): M05 S47 opens with the shared `src/art/swarm.js` swarm march (continues S46 exactly, absolute time) through the narration tail (ends 241.29 s), then cross-dissolves to the illustrative world chart at 241.42–241.72 s; plate enters at 241.85 s. Only a 240.0–241.7 s preview was rendered; M05 is NOT rendered, QAed as a minute, or PASSed.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: `qa/M05/drive_bundle.json` keeps the earlier real Drive upload entries for this minute; no new Drive upload was made during the fix pass, so the bundle is the historical QA bundle, not a re-upload of this re-pass.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (33 shot-boundary frames), `crops/`.
