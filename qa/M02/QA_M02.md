# QA report — Minute 02 (S13–S22, [3600, 7200) = 01:00.000–02:00.000)

| Field | Value |
|---|---|
| Deliverable | `out/M02/M02.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `bb11d0476becb68b11909e150eb02fd8fdcd1473066971a6aa5d51dc482c38f4` |
| Bytes | 130,143,799 (130.14 MB) |
| Render manifest | built 2026-12-24T21:43:20.156Z, 4 chunks of 900 frames (15 s): 3600–4500 (177.1 s, 5.08 fps), 4500–5400 (138.1 s, 6.52 fps), 5400–6300 (152.1 s, 5.92 fps), 6300–7200 (270.2 s, 3.33 fps); final `fpsSustained` 4.405 |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-24T21:51:21.076Z by `src/qa.js` |
| Review proxy (public, GitHub) | `review/M02_proxy.mp4` — 1280×720, h264 High, yuv420p, 60/1 fps, 3600 frames, 60.000 s, **no audio stream**, 3,731,978 bytes (< 4 MB), 490 kb/s, sha256 `219d56b83f499ffa3690b469c77273be3aa7519a4804d40a49ebb622fa5d69ce`; metadata `review/M02_proxy.json` |
| Evidence in repo | this file, `qa_automated.json`, `scene_details.json`, 6 contact sheets, 30 boundary frames (`frames/`), 4 native 4K crops (`crops/`), `drive_bundle.json`, `checkpoint.json` |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video codec / profile / level | h264 / High / 52 (High@5.2) | true |
| Resolution | 3840×2160 (native 3840×2160) | true |
| Pixel format / colour | yuv420p, bt709/bt709/bt709 | true |
| Frame rate | r_frame_rate 60/1, avg_frame_rate 60/1 | true |
| Frame count / duration | 3600 frames counted, 60.000000 s (expected 3600 / 60.000) | true |
| Video bitrate | 17.14 Mb/s (H.264 High@5.2, libx264 veryfast, CRF 17) | — |
| Audio | aac LC, 48000 Hz, 2 ch, 60.000000 s, 199.3 kb/s | true |
| A/V start drift | 0 frames | true |
| Full decode (all frames + audio) | exit 0, stderr empty: True | true |

## 2. PTS / timing

- frames with PTS: 3600; strictly monotonic: True; min gap 0.016666 s, max gap 0.016667 s; max deviation from 1/60 s: 1e-06 s. Pass: **true**. Every frame is rendered from the scene model at its own time f/60; no duplicated or interpolated frames.

## 3. Picture scan (192×108 luma, every frame)

- Frames analysed: 3600; mean luma 44.85–182.64; frame-diff median 0.357, min 0, max 98.674.
- Black frames: 0.
- Frozen runs (≥20 frames below 0.08): **0** [].
- Abrupt jumps over 28: 6 — all on intentional cut frames (minute-local frames 105, 510, 1260, 1860, 1980, 2538 = 61.75 s, 68.50 s, 81.00 s, 91.00 s, 93.00 s, 102.30 s); unexpected jumps off cuts: 0.
- Automated issues list: [].

## 4. Scene detail counts (designed foreground / background elements, excluding main subject)

| Shot | Range (frames) | fg | bg | Pass |
|---|---|---|---|---|
| S13 | 3600–3705 | 109 | 217 | PASS |
| S14 | 3705–4110 | 125 | 257 | PASS |
| S15 | 4110–4440 | 153 | 217 | PASS |
| S16 | 4440–4860 | 179 | 217 | PASS |
| S17 | 4860–5460 | 118 | 151 | PASS |
| S18 | 5460–5580 | 127 | 217 | PASS |
| S19 | 5580–6138 | 100 | 170 | PASS |
| S20 | 6138–6330 | 133 | 217 | PASS |
| S21 | 6330–6828 | 176 | 217 | PASS |
| S22 | 6828–7200 | 181 | 217 | PASS |

Every shot clears the 100/100 rule; the tightest is S19 at exactly 100 foreground (30 survey crosses, 24 border posts, 16 road markers, 12 parcel stakes, 12 corner brackets, 6 objective flags).

## 5. Defects found and fixed before/after the render

| ID | Stage | Defect | Root cause | Fix | Verification |
|---|---|---|---|---|---|
| M2-D1 | preview | S17 rolling estimate ghosted over the baked number and its hairline crossed the subline | counter/hairline drawn in screen space while the layer is drawn under the camera zoom | counter drawn inside the camera transform in layer space; hairline removed | preview re-shot (f5160, f5400) and QA frame review: one clean number |
| M2-D2 | preview | S19/S20 objective flags invisible | flags were baked into the map layer, then covered by the overlay tiles | flags redrawn in the overlay on captured tiles as the front passes | preview f6000/f6120: six flags planted on taken tiles |
| M2-D3 | preview | map footers touched the frame edge | right-aligned at x=1800 over the border | moved to x=1770 / 1768 | preview f5688/f6000 |
| M2-D4 | motion probe | S14 frozen runs 63.67–64.63 s and 65.12–65.80 s (61 and 42 frames) | camera plateau between pull-out and final push + ease-in/out on the line draw | continuous slow push from 63.15 s and a linear draw-on | 192×108 probe over S14: 0 runs, median diff 0.77 / 0.60 |
| M2-D5 | QA tool | boundary frames empty and 6 cuts flagged as unexpected for M02 | `src/qa.js` used absolute shot frames for minute-local motion frames and for ffmpeg seek times | cut set and boundary seeks converted to minute-local (`s.start - range.start`) | QA re-run: 30 boundary frames written, unexpectedJumps 0 |
| M2-D6 | QA tool | `make_checkpoint.py` stored the Drive bundle document, not its `files` array | JSON document passed straight through | unwrap `files`, keep document in `driveBundleSource` | gate accepted the array; unit tests 13/13 |

## 6. Visual review of the rendered master (agent, frames only)

- Contact sheets 0–60 s (1 s steps) and 30 shot-boundary frames from `out/M02/M02.mp4` were reviewed with the 4 native 4K crops: S14 map + line + callout, S17 estimate counter + ESTIMATE badge, S19 captured tiles + flags + posts, S22 fresh pile at the line.
- Confirmed in the rendered file: S13 matches the M01 S12 exit state; S14 line with 30 mile ticks + scale bar; S15/S16 one world (seed m02-s15, pebble at the line) with columns arriving and falling without vanishing; S17 counter lands on 30,000,000 with the estimate note; S18 locked camera with morning→evening tint; S19 push + tile flips + arrow; S20 clash pulses + braced workers; S21 five year ticks + permanent stalemate plate; S22 yesterday→today light + pile + 'the line has not moved'.
- Visual review is by agent on frames; no human played the file with audio.

## 7. Checkpoint, PASS criteria and sound

- Automated QA: **PASS** (`AUTOMATED_CHECKS_PASS_REVIEW_PENDING`); open defects: 0.
- PASS rule (owner change 21:03Z): master hash + ffprobe/decode evidence in the checkpoint cross-checked against `qa/M02/qa_automated.json`; audio-free review proxy `review/M02_proxy.mp4` (<4 MB, 1280×720, 60/1, 0 audio streams); Drive QA bundle of text/JSON/images with real ids (`qa/M02/drive_bundle.json`); QA report; verified commit on the remote branch. No Drive video link is claimed.

| Reviewer | Role | Verdict |
|---|---|---|
| Agent (Freebuff) | automated QA + frame review | automated PASS; visual PASS on frames; audio UNVERIFIED |
| Human | listen to full minute on the private master, confirm look/mix | **PENDING** |

*Generated from measured JSON by `work/make_qa_md_m02.py`.*
