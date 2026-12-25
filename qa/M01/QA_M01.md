# QA report — Minute M01 (S01–S12, [0, 3600) = 00:00.000–01:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M01/M01.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `650c725abd9db9349dc6746cd23ddb9196f6d7590b9d7103ec2b83862ff5fb62` |
| Bytes | 111,060,743 |
| Render manifest | built 2026-12-25T21:01:27.803Z; 4 chunks of 900 frames; fpsSustained 11.927 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T21:08:30.776Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M01_proxy.json` — file `M01_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M01_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 14,336,383 B, sha256 `cf1edfe0c975c3e45023169fc1ec25bc191f0d2f1232662ec27a94a411b4a0f2`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M01_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S01 150/187, S02 265/353, S03 273/421, S04 109/217, S05 109/217, S06 109/217, S07 109/217, S08 150/392, S09 129/332, S10 124/206, S11 109/217, S12 109/217 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 66.13–163.32; black frames 0; diff median 0.213; frozen runs [{"startFrame":2250,"endFrame":2271,"seconds":0.37}]; abrupt jumps >28: 7 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":2250,\"endFrame\":2271,\"seconds\":0.37}]"}] | CHECK |

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S02 5.75-11.25"]; 11 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots ["S06","S07"]; 3 live scene layout samples (scene.crowdAt), up to 12 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 13 unique labels captured from live scene draws (36 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M01_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 1 | 6.2–10.2 s | `M01_01_item1_6.2-10.2s_1280x720_30fps.mp4` | 120 | 4 | 1,455,955 | `8ce001767155daab32778a862bf43cebaddb38c096312c3f4b76ab9cd278612f` | pass |
| 2 | 22.5–29.9 s | `M01_02_item2_22.5-29.9s_1280x720_30fps.mp4` | 222 | 7.4 | 1,934,053 | `2e6f4cdac2fcac4dd425a5eb16a3799e9dfad0470a356f5948c0a1fe6f38ef52` | pass |
| 2 | 30.1–32.8 s | `M01_03_item2_30.1-32.8s_1280x720_30fps.mp4` | 81 | 2.7 | 981,950 | `ef82de0f72cec03c697a573c9ac10af43ed7851d83ac39d9b8aa45708f9229b0` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Item 1 — S02 dive camera: `src/scenes/s02_drop.js` background now extends by 420 design px on every side (layer canvas 2760×1920 design = 5520×3840 native content) so the dropping camera never exposes the frame edge. No bottom black band.
- Item 2 — S06/S07 crowd blob: `src/scenes/s04_battle.js` — body heap re-laid into 3 depth rows with safe within-row pitch (`src/engine/crowd.js` minPitch) and spread wider; fighting pairs spread across the line; carrier columns and dust reduced. S07 pair layout spread out.
- Item 10 — Typography: shared `src/engine/type.js` (`drawText` clamps every font to MIN_LABEL_PX = 56 design px and records labels; `drawPlate`/`drawChip` shared, auto-size/wrap; map/art direct fonts clamped via `clampFont`).

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: `qa/M01/drive_bundle.json` keeps the earlier real Drive upload entries for this minute; no new Drive upload was made during the fix pass, so the bundle is the historical QA bundle, not a re-upload of this re-pass.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`QA_M01.md`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `drive_bundle.json`, `gate_allow_demo.txt`, `gate_refusal_demo.txt`, `kaggle_bench.json`, `kaggle_bench_summary.md`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (36 shot-boundary frames), `crops/`.
