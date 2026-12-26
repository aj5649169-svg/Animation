# QA report — Minute M16 (S157–S162, [54000, 56772) = 15:00.000–15:46.200)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M16/M16.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `8cb4bf5bd4969fe59a720e17ce61cb920b6b6556b65a90938e617657fa4539ff` |
| Bytes | 52,934,327 |
| Render manifest | built 2026-12-26T00:03:20.322Z; 4 chunks of 900 frames; fpsSustained 7.745 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-26T00:13:35.240Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M16_proxy.json` — file `M16_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M16_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1386 frames, 46.2 s, 7,255,030 B, sha256 `7ad1cc753460e0c0fe07cecccc7be52ece832df67363707f935271783b2979d2`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M16_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S157 109/217, S158 101/66, S159 129/332, S160 150/187, S161 112/101, S162 112/101 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 2772 frames, 46.200000 s | true |
| Audio | aac 48000 Hz 2 ch 46.200000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 47.86–139.19; black frames 0; diff median 0.062; frozen runs [{"startFrame":500,"endFrame":599,"seconds":1.67},{"startFrame":600,"endFrame":719,"seconds":2},{"startFrame":720,"endFrame":839,"seconds":2},{"startFrame":840,"endFrame":899,"seconds":1},{"startFrame":900,"endFrame":1019,"seconds":2},{"startFrame":1860,"endFrame":1901,"seconds":0.7},{"startFrame":1938,"endFrame":1973,"seconds":0.6},{"startFrame":1983,"endFrame":2039,"seconds":0.95},{"startFrame":2040,"endFrame":2109,"seconds":1.17},{"startFrame":2110,"endFrame":2159,"seconds":0.83},{"startFrame":2160,"endFrame":2189,"seconds":0.5},{"startFrame":2190,"endFrame":2279,"seconds":1.5},{"startFrame":2280,"endFrame":2399,"seconds":2},{"startFrame":2400,"endFrame":2699,"seconds":5},{"startFrame":2700,"endFrame":2771,"seconds":1.2}]; abrupt jumps >28: 4 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":500,\"endFrame\":599,\"seconds\":1.67},{\"startFrame\":600,\"endFrame\":719,\"seconds\":2},{\"startFrame\":720,\"endFrame\":839,\"seconds\":2},{\"startFrame\":840,\"endFrame\":899,\"seconds\":1},{\"startFrame\":900,\"endFrame\":1019,\"seconds\":2},{\"startFrame\":1860,\"endFrame\":1901,\"seconds\":0.7},{\"startFrame\":1938,\"endFrame\":1973,\"seconds\":0.6},{\"startFrame\":1983,\"endFrame\":2039,\"seconds\":0.95},{\"startFrame\":2040,\"endFrame\":2109,\"seconds\":1.17},{\"startFrame\":2110,\"endFrame\":2159,\"seconds\":0.83},{\"startFrame\":2160,\"endFrame\":2189,\"seconds\":0.5},{\"startFrame\":2190,\"endFrame\":2279,\"seconds\":1.5},{\"startFrame\":2280,\"endFrame\":2399,\"seconds\":2},{\"startFrame\":2400,\"endFrame\":2699,\"seconds\":5},{\"startFrame\":2700,\"endFrame\":2771,\"seconds\":1.2}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 500–599 measured (1.67 s): S158 (local frames 500–599): slow push-in 1.00→1.05 on the top-down sidewalk with the worker front line and fallen figure; start-to-end frames differ (mean pixel diff 4.57); real camera motion, not a hold.
- Frames 600–719 measured (2 s): S158 (local frames 600–719): slow push-in 1.00→1.05 on the top-down sidewalk with the worker front line and fallen figure; start-to-end frames differ (mean pixel diff 4.57); real camera motion, not a hold.
- Frames 720–839 measured (2 s): S158 (local frames 720–839): slow push-in 1.00→1.05 on the top-down sidewalk with the worker front line and fallen figure; start-to-end frames differ (mean pixel diff 4.57); real camera motion, not a hold.
- Frames 840–899 measured (1 s): S158 (local frames 840–899): slow push-in 1.00→1.05 on the top-down sidewalk with the worker front line and fallen figure; start-to-end frames differ (mean pixel diff 4.57); real camera motion, not a hold.
- Frames 900–1019 measured (2 s): S158 (local frames 900–1019): slow push-in 1.00→1.05 on the top-down sidewalk with the worker front line and fallen figure; start-to-end frames differ (mean pixel diff 4.57); real camera motion, not a hold.
- Frames 1860–1901 measured (0.7 s): S161 (local frames 1860–1901): slow push-in 1.00→1.03 on the closing question card; start-to-end frames differ (diff 4.35); the per-frame luma change is small because the card is flat, so the shot is real camera motion, not a still.
- Frames 1938–1973 measured (0.6 s): S161 (local frames 1938–1973): slow push-in 1.00→1.03 on the closing question card; start-to-end frames differ (diff 4.35); the per-frame luma change is small because the card is flat, so the shot is real camera motion, not a still.
- Frames 1983–2039 measured (0.95 s): S161 (local frames 1983–2039): slow push-in 1.00→1.03 on the closing question card; start-to-end frames differ (diff 4.35); the per-frame luma change is small because the card is flat, so the shot is real camera motion, not a still.
- Frames 2040–2109 measured (1.17 s): S161 (local frames 2040–2109): slow push-in 1.00→1.03 on the closing question card; start-to-end frames differ (diff 4.35); the per-frame luma change is small because the card is flat, so the shot is real camera motion, not a still.
- Frames 2110–2159 measured (0.83 s): S161 (local frames 2110–2159): slow push-in 1.00→1.03 on the closing question card; start-to-end frames differ (diff 4.35); the per-frame luma change is small because the card is flat, so the shot is real camera motion, not a still.
- Frames 2160–2189 measured (0.5 s): S161 (local frames 2160–2189): slow push-in 1.00→1.03 on the closing question card; start-to-end frames differ (diff 4.35); the per-frame luma change is small because the card is flat, so the shot is real camera motion, not a still.
- Frames 2190–2279 measured (1.5 s): S162 (local frames 2190–2279): DEBUNKER end card with a worker trail: frames 2190–2459 have the trail crossing the frame (start-to-end diffs 0.34–0.40; real action motion), and frames 2460–2771 hold the final card with the trail parked (start-to-end diff 0.11; frames match, deliberate end-card hold).
- Frames 2280–2399 measured (2 s): S162 (local frames 2280–2399): DEBUNKER end card with a worker trail: frames 2190–2459 have the trail crossing the frame (start-to-end diffs 0.34–0.40; real action motion), and frames 2460–2771 hold the final card with the trail parked (start-to-end diff 0.11; frames match, deliberate end-card hold).
- Frames 2400–2699 measured (5 s): S162 (local frames 2400–2699): DEBUNKER end card with a worker trail: frames 2190–2459 have the trail crossing the frame (start-to-end diffs 0.34–0.40; real action motion), and frames 2460–2771 hold the final card with the trail parked (start-to-end diff 0.11; frames match, deliberate end-card hold).
- Frames 2700–2771 measured (1.2 s): S162 (local frames 2700–2771): DEBUNKER end card with a worker trail: frames 2190–2459 have the trail crossing the frame (start-to-end diffs 0.34–0.40; real action motion), and frames 2460–2771 hold the final card with the trail parked (start-to-end diff 0.11; frames match, deliberate end-card hold).

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S157 900.00-908.33","S158 908.33-917.00","S159 917.00-923.00","S160 923.00-931.00","S161 931.00-936.50"]; 73 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 13 unique labels captured from live scene draws (18 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M16_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 932–935 s | `M16_01_item10_932.0-935.0s_1280x720_30fps.mp4` | 90 | 3 | 372,898 | `f8a6c07a20cbdea9bcd01ca7ad26b0bb8c6246633476bfddb4456b9f8eeda0bc` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S157–S162 rendered at 4K60 through the planned-shot bridge. S161 now passes line1/line2 to overlay.questionCard so the closing question is drawn. Audit: 18 frames, 37 labels, 0 overflow, 0 overlap.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M16/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`QA_M16.md`, `STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_46.2.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (18 shot-boundary frames), `crops/`.
