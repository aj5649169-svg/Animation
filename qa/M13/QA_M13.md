# QA report — Minute M13 (S126–S136, [43200, 46800) = 12:00.000–13:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M13/M13.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `aceaf439252df3ed4e772a0cc23ea15c4aa9f1bd7eea3023ca501ddbc745ff69` |
| Bytes | 81,150,221 |
| Render manifest | built 2026-12-25T23:32:38.916Z; 4 chunks of 900 frames; fpsSustained 9.243 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T23:33:03.473Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M13_proxy.json` — file `M13_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M13_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 11,504,973 B, sha256 `4e3199ae8630ee6791a52bfeaab7878c6ecf85f6fb8d94a77dfee70fccb424c0`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M13_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S126 118/204, S127 109/217, S128 118/204, S129 112/101, S130 112/101, S131 224/202, S132 82/68, S133 102/264, S134 102/264, S135 129/332, S136 82/68 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 49.43–138.15; black frames 0; diff median 0.113; frozen runs [{"startFrame":1098,"endFrame":1124,"seconds":0.45},{"startFrame":1410,"endFrame":1499,"seconds":1.5},{"startFrame":1500,"endFrame":1619,"seconds":2},{"startFrame":1620,"endFrame":1739,"seconds":2},{"startFrame":1740,"endFrame":1799,"seconds":1},{"startFrame":1800,"endFrame":1919,"seconds":2},{"startFrame":1920,"endFrame":2069,"seconds":2.5},{"startFrame":3330,"endFrame":3419,"seconds":1.5},{"startFrame":3420,"endFrame":3539,"seconds":2},{"startFrame":3540,"endFrame":3599,"seconds":1}]; abrupt jumps >28: 8 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":1098,\"endFrame\":1124,\"seconds\":0.45},{\"startFrame\":1410,\"endFrame\":1499,\"seconds\":1.5},{\"startFrame\":1500,\"endFrame\":1619,\"seconds\":2},{\"startFrame\":1620,\"endFrame\":1739,\"seconds\":2},{\"startFrame\":1740,\"endFrame\":1799,\"seconds\":1},{\"startFrame\":1800,\"endFrame\":1919,\"seconds\":2},{\"startFrame\":1920,\"endFrame\":2069,\"seconds\":2.5},{\"startFrame\":3330,\"endFrame\":3419,\"seconds\":1.5},{\"startFrame\":3420,\"endFrame\":3539,\"seconds\":2},{\"startFrame\":3540,\"endFrame\":3599,\"seconds\":1}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 1098–1124 (0.45 s; S129): short 0.45 s lull in the S129 diagram; handheld drift and the action.meet ants keep the picture moving.
- Frames 1410–1499 (1.5 s; S130): 1.5 s lull in the S130 theoretical timeline; the camera push 1.00→1.04 and the timeline progress move the picture from start to end.
- Frames 1500–1619 (2 s; S130): 1.5 s lull in the S130 theoretical timeline; the camera push 1.00→1.04 and the timeline progress move the picture from start to end.
- Frames 1620–1739 (2 s; S130): 1.5 s lull in the S130 theoretical timeline; the camera push 1.00→1.04 and the timeline progress move the picture from start to end.
- Frames 1740–1799 (1 s; S131): deliberate hold: still split-screen comparison (barcode and strength chart beside diversity chart and meter, title plate); start and end frames match, no action move is intended in this 5.5 s shot.
- Frames 1800–1919 (2 s; S131): deliberate hold: still split-screen comparison (barcode and strength chart beside diversity chart and meter, title plate); start and end frames match, no action move is intended in this 5.5 s shot.
- Frames 1920–2069 (2.5 s; S131): deliberate hold: still split-screen comparison (barcode and strength chart beside diversity chart and meter, title plate); start and end frames match, no action move is intended in this 5.5 s shot.
- Frames 3330–3419 (1.5 s; S136): slow push-in 1.00→1.05 on the chaparral set with two harvester workers; the picture changes from start to end; flat dry ground keeps the per-frame luma change under 0.08.
- Frames 3420–3539 (2 s; S136): slow push-in 1.00→1.05 on the chaparral set with two harvester workers; the picture changes from start to end; flat dry ground keeps the per-frame luma change under 0.08.
- Frames 3540–3599 (1 s; S136): slow push-in 1.00→1.05 on the chaparral set with two harvester workers; the picture changes from start to end; flat dry ground keeps the per-frame luma change under 0.08.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S126 720.00-726.00","S127 726.00-732.00","S128 732.00-737.00","S129 737.00-743.50","S130 743.50-749.00","S132 754.50-760.50","S133 760.50-766.00","S134 766.00-771.00","S135 771.00-775.50","S136 775.50-780.00"]; 109 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 33 unique labels captured from live scene draws (33 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M13_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 721–724 s | `M13_01_item10_721.0-724.0s_1280x720_30fps.mp4` | 90 | 3 | 685,085 | `d334fb61319db64c4b94eca4f93c198c1da55626de92eb853189393b456cecd2` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S126–S136 rendered at 4K60 through the planned-shot bridge. Label-layout audit before render: 33 frames, 97 labels, 0 overflow, 0 overlap.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M13/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (33 shot-boundary frames), `crops/`.
