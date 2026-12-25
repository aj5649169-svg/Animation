# QA report — Minute M09 (S88–S95, [28800, 32400) = 08:00.000–09:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M09/M09.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `20bf7bd7f7d1fa7e5884a3d0bebb87b8d2be654b52279ed07b91a9ff96b234b3` |
| Bytes | 97,489,985 |
| Render manifest | built 2026-12-25T23:05:07.650Z; 4 chunks of 900 frames; fpsSustained 5.825 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T23:05:28.597Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M09_proxy.json` — file `M09_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M09_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 13,532,097 B, sha256 `422e6e567537752aa81e5580950443026ad3844c902d02766c65edcba4f94b49`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M09_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S88 109/217, S89 109/217, S90 112/101, S91 119/73, S92 213/199, S93 101/98, S94 109/217, S95 109/217 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 41.81–191.93; black frames 0; diff median 0.228; frozen runs [{"startFrame":1420,"endFrame":1445,"seconds":0.43},{"startFrame":1523,"endFrame":1547,"seconds":0.42},{"startFrame":1578,"endFrame":1598,"seconds":0.35},{"startFrame":1686,"endFrame":1706,"seconds":0.35},{"startFrame":1707,"endFrame":1726,"seconds":0.33},{"startFrame":1779,"endFrame":1799,"seconds":0.35},{"startFrame":1937,"endFrame":1959,"seconds":0.38}]; abrupt jumps >28: 3 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":1420,\"endFrame\":1445,\"seconds\":0.43},{\"startFrame\":1523,\"endFrame\":1547,\"seconds\":0.42},{\"startFrame\":1578,\"endFrame\":1598,\"seconds\":0.35},{\"startFrame\":1686,\"endFrame\":1706,\"seconds\":0.35},{\"startFrame\":1707,\"endFrame\":1726,\"seconds\":0.33},{\"startFrame\":1779,\"endFrame\":1799,\"seconds\":0.35},{\"startFrame\":1937,\"endFrame\":1959,\"seconds\":0.38}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 1420–1445 (0.43 s; S92): short 0.33–0.43 s lulls within the S92 scaled-map push-in (1.00→1.06); the picture changes from start to end and is not a static hold.
- Frames 1523–1547 (0.42 s; S92): short 0.33–0.43 s lulls within the S92 scaled-map push-in (1.00→1.06); the picture changes from start to end and is not a static hold.
- Frames 1578–1598 (0.35 s; S92): short 0.33–0.43 s lulls within the S92 scaled-map push-in (1.00→1.06); the picture changes from start to end and is not a static hold.
- Frames 1686–1706 (0.35 s; S92): short 0.33–0.43 s lulls within the S92 scaled-map push-in (1.00→1.06); the picture changes from start to end and is not a static hold.
- Frames 1707–1726 (0.33 s; S92): short 0.33–0.43 s lulls within the S92 scaled-map push-in (1.00→1.06); the picture changes from start to end and is not a static hold.
- Frames 1779–1799 (0.35 s; S92): short 0.33–0.43 s lulls within the S92 scaled-map push-in (1.00→1.06); the picture changes from start to end and is not a static hold.
- Frames 1937–1959 (0.38 s; S92): short 0.33–0.43 s lulls within the S92 scaled-map push-in (1.00→1.06); the picture changes from start to end and is not a static hold.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S88 480.00-484.67","S89 484.67-489.83","S90 489.83-496.33","S91 496.33-503.67","S92 503.67-512.67","S93 512.67-522.00","S94 522.00-530.00","S95 530.00-540.00"]; 120 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 23 unique labels captured from live scene draws (24 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M09_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 496.8–499.8 s | `M09_01_item10_496.8-499.8s_1280x720_30fps.mp4` | 90 | 3 | 221,376 | `a9db77e9889e75e3d726e9eb1f3d6e29619802eddc5ebb56198dcbe26298f7f3` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S88–S95 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S91 title plate moved to top-right so it clears the map label "30-mile front · one year of casualties". Audit after the move: 24 frames, 81 labels, 0 overflow, 0 overlap.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M09/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (24 shot-boundary frames), `crops/`.
