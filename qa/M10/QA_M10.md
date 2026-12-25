# QA report — Minute M10 (S96–S104, [32400, 36000) = 09:00.000–10:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M10/M10.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `34f5cb0f0854f7bd5d49354a764c82ab8f8dd202367ff5a8e0d4312d31b8a119` |
| Bytes | 71,865,777 |
| Render manifest | built 2026-12-25T23:06:17.351Z; 4 chunks of 900 frames; fpsSustained 11.274 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T23:06:59.607Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M10_proxy.json` — file `M10_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M10_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 9,320,844 B, sha256 `015d0709b9fda0b120d8d816967c055fb7de32d545937dcf6d22f618fd82285f`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M10_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S96 112/101, S97 224/202, S98 112/101, S99 109/217, S100 109/217, S101 109/217, S102 101/66, S103 101/66, S104 112/101 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 52.47–140.75; black frames 0; diff median 0.096; frozen runs [{"startFrame":173,"endFrame":193,"seconds":0.35},{"startFrame":536,"endFrame":599,"seconds":1.07},{"startFrame":600,"endFrame":655,"seconds":0.93},{"startFrame":836,"endFrame":899,"seconds":1.07},{"startFrame":2550,"endFrame":2639,"seconds":1.5},{"startFrame":2640,"endFrame":2699,"seconds":1},{"startFrame":2700,"endFrame":2819,"seconds":2},{"startFrame":2820,"endFrame":2939,"seconds":2},{"startFrame":2940,"endFrame":2979,"seconds":0.67},{"startFrame":2980,"endFrame":3059,"seconds":1.33},{"startFrame":3060,"endFrame":3179,"seconds":2},{"startFrame":3180,"endFrame":3299,"seconds":2},{"startFrame":3300,"endFrame":3329,"seconds":0.5},{"startFrame":3420,"endFrame":3445,"seconds":0.43}]; abrupt jumps >28: 3 | ok |
| Automated issues | [{"severity":"medium","stage":"picture","detail":"frozen runs >=0.33s: [{\"startFrame\":173,\"endFrame\":193,\"seconds\":0.35},{\"startFrame\":536,\"endFrame\":599,\"seconds\":1.07},{\"startFrame\":600,\"endFrame\":655,\"seconds\":0.93},{\"startFrame\":836,\"endFrame\":899,\"seconds\":1.07},{\"startFrame\":2550,\"endFrame\":2639,\"seconds\":1.5},{\"startFrame\":2640,\"endFrame\":2699,\"seconds\":1},{\"startFrame\":2700,\"endFrame\":2819,\"seconds\":2},{\"startFrame\":2820,\"endFrame\":2939,\"seconds\":2},{\"startFrame\":2940,\"endFrame\":2979,\"seconds\":0.67},{\"startFrame\":2980,\"endFrame\":3059,\"seconds\":1.33},{\"startFrame\":3060,\"endFrame\":3179,\"seconds\":2},{\"startFrame\":3180,\"endFrame\":3299,\"seconds\":2},{\"startFrame\":3300,\"endFrame\":3329,\"seconds\":0.5},{\"startFrame\":3420,\"endFrame\":3445,\"seconds\":0.43}]"}] | CHECK |

### Frozen-run findings (medium, kept visible)

The motion scan flags any stretch where the frame-to-frame mean luma difference stays under 0.08. Each finding is listed with its shots and what the frames show:

- Frames 173–193 (0.35 s; S96): short 0.35 s lull inside the S96 diagram; handheld drift and the front-line action keep the picture moving.
- Frames 536–599 (1.07 s; S97): 1–2 s lulls on the dark split screen while the two illustrated walkers cross slowly; the picture changes from start to end and is not a static hold.
- Frames 600–655 (0.93 s; S97): 1–2 s lulls on the dark split screen while the two illustrated walkers cross slowly; the picture changes from start to end and is not a static hold.
- Frames 836–899 (1.07 s; S97): 1–2 s lulls on the dark split screen while the two illustrated walkers cross slowly; the picture changes from start to end and is not a static hold.
- Frames 2550–2639 (1.5 s; S102): slow push-in 1.00→1.06 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.
- Frames 2640–2699 (1 s; S102): slow push-in 1.00→1.06 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.
- Frames 2700–2819 (2 s; S102): slow push-in 1.00→1.06 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.
- Frames 2820–2939 (2 s; S102): slow push-in 1.00→1.06 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.
- Frames 2940–2979 (0.67 s; S102): slow push-in 1.00→1.06 on the top-down sidewalk with tiny workers; the picture changes from start to end; flat pavement keeps the per-frame luma change under 0.08.
- Frames 2980–3059 (1.33 s; S103): slow push-in 1.00→1.05 on the small worker beside the pebble; the picture changes from start to end; flat sidewalk keeps the per-frame luma change under 0.08.
- Frames 3060–3179 (2 s; S103): slow push-in 1.00→1.05 on the small worker beside the pebble; the picture changes from start to end; flat sidewalk keeps the per-frame luma change under 0.08.
- Frames 3180–3299 (2 s; S103): slow push-in 1.00→1.05 on the small worker beside the pebble; the picture changes from start to end; flat sidewalk keeps the per-frame luma change under 0.08.
- Frames 3300–3329 (0.5 s; S103): slow push-in 1.00→1.05 on the small worker beside the pebble; the picture changes from start to end; flat sidewalk keeps the per-frame luma change under 0.08.
- Frames 3420–3445 (0.43 s; S104): short 0.43 s lull in the S104 volume diagram; handheld drift and the chart keep the picture moving.

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S96 540.00-547.17","S98 555.00-562.50","S99 562.50-569.33","S100 569.33-576.00","S101 576.00-582.50","S102 582.50-589.67","S103 589.67-595.50","S104 595.50-600.00"]; 104 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots []; 0 live scene layout samples (scene.crowdAt), up to 0 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 32 unique labels captured from live scene draws (27 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check**: skipped for this minute (no item-11 times in this minute).

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M10_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 10 | 562.5–565.5 s | `M10_01_item10_562.5-565.5s_1280x720_30fps.mp4` | 90 | 3 | 543,781 | `ae2339e4561f5bc360730a1f215df542a35d1d8cfbac74c8a5c144615c556ce0` | pass |
| 10 | 589.7–592.5 s | `M10_02_item10_589.7-592.5s_1280x720_30fps.mp4` | 84 | 2.8 | 343,258 | `e27a5d6ba95915987a630e9872e78e4290a3148ca8ec4a1775e64fe9817976b3` | pass |
| 10 | 595.5–598.5 s | `M10_03_item10_595.5-598.5s_1280x720_30fps.mp4` | 90 | 3 | 498,396 | `b1ae2ed5a7dad4c903a1acfbfa605bd7a764e0a7f4dceea12b50ca44da2f0a60` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Planned shots S96–S104 rendered at 4K60 through the planned-shot bridge. Label-layout pass: S99 and S103 title plates moved to bottom-left (y 880) so they clear the top annotation labels; overlay.chartVolume in S104 now scales its coordinates explicitly so "1,000,000 dead workers", "≈" and "a couple of standard trash bags" stay inside the frame. Audit after the moves: 27 frames, 96 labels, 0 overflow, 0 overlap.

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: not required per minute for M05-M16 (supervisor decision 2026-12-26). The QA report, automated QA JSON, contact sheets and frames are committed in `qa/M10/`; the Drive upload happens once at the end.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (27 shot-boundary frames), `crops/`.
