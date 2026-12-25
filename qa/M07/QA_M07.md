# QA report — Minute M07 (S68–S77, [21600, 25200) = 06:00.000–07:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M07/M07.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `31e60dffbd5e8bd8f376556c5e59b44168e8fbd4f75f8daa31bfca2db621bb4a` |
| Bytes | 98,455,815 |
| Render manifest | built 2026-12-25T22:45:11.858Z; 4 chunks of 900 frames; fpsSustained 7.826 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T22:45:20.315Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M07_proxy.json` — file `M07_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M07_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 13,850,916 B, sha256 `fce2eb53a8119ea83d961ee9a0e476b9708e480b9252770b477bb384ee9e8a99`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M07_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S68 124/392, S69 112/101, S70 224/202, S71 124/392, S72 124/392, S73 124/392, S74 124/392, S75 109/217, S76 109/217, S77 109/217 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 50.56–162.83; black frames 0; diff median 0.181; frozen runs [{"startFrame":630,"endFrame":719,"seconds":1.5},{"startFrame":720,"endFrame":899,"seconds":3},{"startFrame":900,"endFrame":949,"seconds":0.83}]; abrupt jumps >28: 5 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":630,\"endFrame\":719,\"seconds\":1.5},{\"startFrame\":720,\"endFrame\":899,\"seconds\":3},{\"startFrame\":900,\"endFrame\":949,\"seconds\":0.83}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 630–719 (1.5 s; S70): deliberate hold: still split-screen barcode comparison (two idle workers, main vs shifted barcode strips, title plate); no action move is intended in this 5.4 s shot.
- Frames 720–899 (3 s; S70): deliberate hold: still split-screen barcode comparison (two idle workers, main vs shifted barcode strips, title plate); no action move is intended in this 5.4 s shot.
- Frames 900–949 (0.83 s; S70): deliberate hold: still split-screen barcode comparison (two idle workers, main vs shifted barcode strips, title plate); no action move is intended in this 5.4 s shot.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S68 360.00-364.83","S69 364.83-370.50","S71 375.83-381.67","S72 381.67-387.50","S73 387.50-394.17","S74 394.17-401.67","S75 401.67-407.50","S76 407.50-411.67","S77 411.67-420.00"]; 110 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 27 unique labels captured from live scene draws (30 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M07_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 371–374 s | `M07_01_item10_371.0-374.0s_1280x720_30fps.mp4` | 90 | 3 | 117,413 | `e956c48a9234a8ee3c7ed168d458d796fbcd5f9999673336ee151d604f69190b` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S68–S77 rendered at 4K60 through the planned-shot bridge with the template camera fix (`t0`/`t1` forwarded so push, pull, pan and track moves animate).
- Label-layout pass (56 px minimum): S70 barcode strips moved to y 350 so their labels clear the title plate. 0 overflow or overlap on all 30 audited frames.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M07/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`QA_M07.md`, `STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (30 shot-boundary frames), `crops/`.
