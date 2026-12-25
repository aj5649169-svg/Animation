# QA report — Minute M02 (S13–S22, [3600, 7200) = 01:00.000–02:00.000)

RULES v4 re-pass after the FIXES-M01-M04 pass (supervisor Buffy, 2026-12-26 IST).

| Field | Value |
|---|---|
| Deliverable | `out/M02/M02.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `f9d45383cdc9605db2093b8b07611c2c249f57f40f669aabe7823cc5c98617b3` |
| Bytes | 131,992,277 |
| Render manifest | built 2026-12-25T21:08:52.603Z; 4 chunks of 900 frames; fpsSustained 8.095 |
| Audio muxed | yes — private/input/narration.mp3, AAC 48 kHz stereo |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-25T21:23:20.530Z by `src/qa.js` |
| Proxy evidence (committed JSON) | `review/M02_proxy.json` — file `M02_review_1280x720_30fps.mp4` (off-repo: build machine `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M02_review_1280x720_30fps.mp4` + Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), 1280×720, 30/1 fps, 1800 frames, 60 s, 17,409,181 B, sha256 `aa75fb513c721058c47bcfb6d2d95686245daf3eb776050b3dab495b39613355`, audio streams 0, decode pass true |
| Review proxy video | Not in the public repo (repoPath null). Build machine path: `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M02_review_1280x720_30fps.mp4`. Drive folder: Review (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`). |
| Scene detail counts | S13 109/217, S14 125/257, S15 153/217, S16 179/217, S17 118/151, S18 127/217, S19 100/170, S20 133/217, S21 176/217, S22 181/217 |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video | h264 High@52, 3840×2160, yuv420p, bt709 | true |
| Frame rate / frames / duration | 60/1 / 60/1, 3600 frames, 60.000000 s | true |
| Audio | aac 48000 Hz 2 ch 60.000000 s | true |
| A/V drift | 0 frames | true |
| Full decode | exit 0, stderr "" | true |
| PTS | monotonic true, min gap 0.016666, max gap 0.016667, max deviation 0.000001 | true |
| Motion | mean luma 48.66–179.88; black frames 0; diff median 0.337; frozen runs []; abrupt jumps >28: 6 | ok |
| Automated issues | none | PASS |

## 2. New RULES v4 fix regression checks (src/qa_fixchecks.js)

- **Partial black band on camera moves**: ranges ["S20 102.30-105.50","S21 105.50-113.80","S22 113.80-120.00"]; 35 frames sampled at 2 fps (320×180 gray); edge-band threshold < 16 luma with centre >= 50; hits: **0** → PASS.
- **Crowd overlap/blob**: shots ["S20","S21","S22"]; 9 live scene layout samples (scene.crowdAt), up to 48 workers each; minPitch inside each depth row and ROW_MIN_GAP (24 px) between rows sharing horizontal space; hits: **0** → PASS.
- **Label size at 360 px wide and 1080p**: 42 unique labels captured from live scene draws (30 frames); minimum design size 56 px → 10.5 px em at 360 px wide (min 10) and 56 px at 1080p (min 56); violations: **0** → PASS.
- **Empty-sky check** on the FIXES item 11 times ["118.00-120.00"]: 2 frames; upper-right sky band (x 0.46–0.98, y 0.01–0.17) needs edge fraction >= 0.012 or std >= 18; worst frame {"t":58,"mean":70.27,"std":20.88,"edgeFraction":0.088}; flagged: **0** → PASS.

## 3. Fixed-range 1280×720 30 fps previews (build machine, hashed in review/M02_proxy.json)

| Item | Range | File (work/fix_previews) | Frames | Seconds | Bytes | SHA-256 | Decode |
|---|---|---|---|---|---|---|---|
| 3 | 102.4–105.4 s | `M02_01_item3_102.4-105.4s_1280x720_30fps.mp4` | 90 | 3 | 1,035,072 | `5ca0aff78e6c52c08e03b37c47c5c89dc85177292106205bfa0cdddef9df99c2` | pass |
| 3 | 105.6–113.7 s | `M02_02_item3_105.6-113.7s_1280x720_30fps.mp4` | 243 | 8.1 | 4,177,327 | `397e262e413228f04e34ee348cc577e46fd1871b4113e32e0e117bd5cb538680` | pass |
| 3 | 113.9–119.95 s | `M02_03_item3_113.9-120.0s_1280x720_30fps.mp4` | 182 | 6.067 | 1,694,900 | `401084e97969a7d8b2d9c5dadba5da8335a55784444c550144135b912bd819f8` | pass |

## 4. FIXES-M01-M04 changes applied in this minute

- Item 3 — S20/S21/S22 dense rows: `src/scenes/m02_side.js` — S20 3 depth rows re-pitched (min 134 px); S21 4 depth rows (y 794/826/860/896), 6 per side per row at pitch 116 px and safe 58·s front offset; workers walk in their own lanes (travel constant per row) so lanes never converge. S22 re-laid as 4 depth rows of pre-computed slots (12 old + 20 arrivals + 6 holders), all within-row pitches above minPitch and row gaps >= 24 px.
- Item 11 — S22 closer framing: camera zoom raised to 1.24–1.32 centred at y 560 (less empty sky, larger ants); background is the shared `src/art/pavement.js` layer.
- Item 10 — Labels at 56 px minimum via shared typography; title plates auto-height and chips moved below plates (no plate/chip overlap).

## 5. Review status and limits

- Audio listen: **UNVERIFIED** (agent cannot listen; stream/decode/drift checks only). Needs a human listen on the private master.
- Visual review: agent review of rendered preview frames and the fixed-range 1280×720 30 fps preview clips (not human playback).
- Drive QA bundle: `qa/M02/drive_bundle.json` keeps the earlier real Drive upload entries for this minute; no new Drive upload was made during the fix pass, so the bundle is the historical QA bundle, not a re-upload of this re-pass.
- No video file was added to the public repo: the proxy and fixed-range previews stay under gitignored `work/` on the build machine and in the Drive Review folder.

## 6. Evidence files in this folder

`QA_M02.md`, `STATUS.txt`, `contact_00_10.jpg`, `contact_10_20.jpg`, `contact_20_30.jpg`, `contact_30_40.jpg`, `contact_40_50.jpg`, `contact_50_60.jpg`, `drive_bundle.json`, `gate_allow_demo.txt`, `qa_automated.json`, `scene_details.json`, `checkpoint.json`, `frames/` (30 shot-boundary frames), `crops/`.
