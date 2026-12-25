# QA report — Minute M08 (S78–S87, [25200, 28800) = 07:00.000–08:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M08/M08.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `e9bf9e197db6d254a0a15dc8a29de7c852a5d7c4b56ab743feff4e05da6b9344` |
| Bytes | 94,422,398 |
| Render manifest | built 2026-12-25T22:55:32.058Z; 4 chunks of 900 frames; fpsSustained 9.448 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T22:55:39.561Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M08_proxy.json` — file `M08_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M08_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 12,576,247 B, sha256 `bc30a0dc7835ebcad02a3ab60490ffea39343b9320577ea61083022dea74cacb`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M08_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S78 102/264, S79 109/217, S80 109/217, S81 125/257, S82 109/217, S83 102/264, S84 102/264, S85 109/217, S86 112/101, S87 109/217 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 53.71–168.26; black frames 0; diff median 0.191; frozen runs [{"startFrame":2655,"endFrame":2677,"seconds":0.38},{"startFrame":2957,"endFrame":2983,"seconds":0.45}]; abrupt jumps >28: 7 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":2655,\"endFrame\":2677,\"seconds\":0.38},{\"startFrame\":2957,\"endFrame\":2983,\"seconds\":0.45}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 2655–2677 (0.38 s; S86): short 0.4 s lull inside the logistics diagram (handheld drift plus the carrying worker near the end of its path); the shot itself moves and is not a static hold.
- Frames 2957–2983 (0.45 s; S86): short 0.4 s lull inside the logistics diagram (handheld drift plus the carrying worker near the end of its path); the shot itself moves and is not a static hold.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S78 420.00-424.67","S79 424.67-429.83","S80 429.83-434.67","S81 434.67-439.67","S82 439.67-444.83","S83 444.83-450.33","S84 450.33-457.33","S85 457.33-463.33","S86 463.33-470.33","S87 470.33-480.00"]; 119 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 27 unique labels captured from live scene draws (30 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M08_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 421–423.6 s | `M08_01_item10_421.0-423.6s_1280x720_30fps.mp4` | 78 | 2.6 | 670,034 | `941c1e4738e019daf2eac50dc97ea879a268d9a278156ab2483df7db4d2aa5fe` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S78–S87 rendered at 4K60 through the planned-shot bridge. Label-layout audit before render: 30 frames, 87 labels, 0 overflow, 0 overlap. Recorded labels stay >= 56 px; micro-text under 32 px is map/art detail.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M08/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (30 shot-boundary frames), `crops/`.
