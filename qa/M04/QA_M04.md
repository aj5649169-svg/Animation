# QA report — Minute 04 (S35–S46, [10800, 14400) = 03:00.000–04:00.000)

| Field | Value |
|---|---|
| Deliverable | `out/M04/M04.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `be9b267852f59d72fa6673eb2d6f647f448bf459428f0ee3fd5c085f146dd005` |
| Bytes | 85,563,215 (85.56 MB) |
| Render manifest | built 2026-12-24T23:12:22.083Z, 4 chunks of 900 frames (15 s): 10800–11700 (73.5 s, 12.24 fps), 11700–12600 (91.3 s, 9.85 fps), 12600–13500 (78.3 s, 11.49 fps), 13500–14400 (116.6 s, 7.72 fps); effective 90.0 s per chunk (10.00 fps) |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-24T23:12:40.750Z by `src/qa.js` |
| Review proxy (public, GitHub) | `review/M04_proxy.mp4` — 1280×720, h264 High, yuv420p, 60/1 fps, 3600 frames, 60.000 s, **no audio stream**, 3,660,571 bytes (< 4 MB), 490 kb/s, sha256 `d61a1f0bf2dba6d3c8f9f0ea57848cf059d0db9a7787c62996b1dcf4fc5d35df`; metadata `review/M04_proxy.json` |
| Evidence in repo | this file, `qa_automated.json`, `scene_details.json`, 6 contact sheets, 36 boundary frames (`frames/`), 4 native 4K crops (`crops/`), `drive_bundle.json`, `checkpoint.json` |
| Entry state | Identical to M03 S34 exit: merged top-down raft of workers with three queens inside (S35 replays the S34 builder at absolute time) |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video codec / profile / level | h264 / High / 52 (High@5.2) | true |
| Resolution | 3840×2160 (native 3840×2160) | true |
| Pixel format / colour | yuv420p, bt709/bt709/bt709 | true |
| Frame rate | r_frame_rate 60/1, avg_frame_rate 60/1 | true |
| Frame count / duration | 3600 frames counted, 60.000000 s (expected 3600 / 60.000) | true |
| Video bitrate | 11.19 Mb/s (H.264 High@5.2, libx264 veryfast, CRF 17) | — |
| Audio | aac LC, 48000 Hz, 2 ch, 60.000000 s, 202.7 kb/s | true |
| A/V start drift | 0 frames | true |
| Full decode (all frames + audio) | exit 0, stderr empty: True | true |

## 2. PTS / timing

- frames with PTS: 3600; strictly monotonic: True; min gap 0.016666 s, max gap 0.016667 s; max deviation from 1/60 s: 1e-06 s. Pass: **true**. Every frame is rendered from the scene model at its own time f/60; no duplicated or interpolated frames.

## 3. Picture scan (192×108 luma, every frame)

- Frames analysed: 3600; mean luma 42.82–187.41; frame-diff median 0.169, min 0.041, max 140.32.
- Black frames: 0.
- Frozen runs (≥20 frames below 0.08): **0** [].
- Abrupt jumps over 28: 8 — on intentional cuts inside the minute (184.33 s, 190.00 s, 195.73 s, 201.00 s, 205.80 s, 211.00 s, 232.00 s, 236.00 s); unexpected jumps off cuts: 0.
- Automated issues list: [].

## 4. Scene detail counts (designed foreground / background elements, excluding main subject)

| Shot | Range (frames) | fg | bg | Pass |
|---|---|---|---|---|
| S35 | 10800–11060 | 225 | 119 | PASS |
| S36 | 11060–11400 | 170 | 120 | PASS |
| S37 | 11400–11744 | 103 | 129 | PASS |
| S38 | 11744–12060 | 109 | 156 | PASS |
| S39 | 12060–12348 | 108 | 156 | PASS |
| S40 | 12348–12660 | 105 | 129 | PASS |
| S41 | 12660–12960 | 137 | 122 | PASS |
| S42 | 12960–13260 | 145 | 122 | PASS |
| S43 | 13260–13620 | 106 | 122 | PASS |
| S44 | 13620–13920 | 184 | 122 | PASS |
| S45 | 13920–14160 | 103 | 111 | PASS |
| S46 | 14160–14400 | 163 | 122 | PASS |

Every shot clears the 100/100 rule; the tightest are S37 at 103 foreground, S45 at 103 foreground and 111 background, and S26-style title/garden layers carry the background counts.

## 5. Defects found and fixed before/after the render

| ID | Stage | Defect | Root cause | Fix | Verification |
|---|---|---|---|---|---|
| M4-D1 | details pass | S37 85 fg, S38 93 fg, S39 98 fg, S40 65 fg, S45 79 bg — below 100 | overlay element families insufficient in the new chart/hold/chamber scenes | added real drawn families: S37 buoys 10 + wake foam 8; S38 wood chips 8 + rope knots 8; S39 crumbs 16 + lid nails 6; S40 route ticks 20 + gulls 8 + wave marks 12; S45 root hairs 12 + small stones 12 + old tunnels 8 | `details`: all 12 shots PASS (fg 103–225, bg 111–156) |
| M4-D2 | preview | S38 crate stencil labels SUGAR/COFFEE/PRODUCE were blank on the layer | `fillText` with a generic `sans-serif` font in the layer is not supported by the canvas font set | stencil text removed from the layer; drawn live in the scene with `drawText` and the registered Inter font inside the sway transform | preview frames f011928/f012180: all three stencils readable |
| M4-D3 | preview | S40 chip California collided with the plate and its subline | chip placed at y 236 inside the plate rect (140..840 × 140..234) | chip moved to (270, 396) below the pin | preview frame f012588: plate, subline and chip clear |
| M4-D4 | preview | S38 eight workers overlapped in one clump on the produce crate | identical end target for all eight | staggered start x/y and distinct travel offsets (190 + 15 + i·22 px) | preview f011928: workers spread across all three crates |
| M4-D5 | QA of first native render | real master had one medium issue: 192×108 luma frozen 220.28–220.68 s (25 frames, 0.42 s) in S42 — model probe passed but the encoded file compressed the quiet tail below threshold | after both ant groups settled at the food pile only small antenna/food pulses and a weak sun-pool breath remained | added two drifting cloud shadows to S42 (alpha 0.34 at 195 px/s), invalidated only chunk 3 (12600–13500), reused verified chunks 1, 2 and 4, re-rendered chunk 3 (78.4 s) and re-muxed at 23:12:22 | QA of final master: frozenRuns [], issues [] |

## 6. Visual review of the rendered master (agent, frames only)

- Contact sheets 0–60 s (1 s steps), 36 shot-boundary frames from `out/M04/M04.mp4` and 4 native 4K crops were reviewed.
- Content confirmed in the rendered file: S35 raft continuation with chip 'turned off their aggression towards their own kind'; S36 illustrative basin flood + raft; S37 late-1800s chart with ship, route and stacked crates; S38 hold with SUGAR/COFFEE/PRODUCE crates and workers; S39 open crate with 30 stowaways then sealed; S40 California, Europe, Japan, South Africa flagged; S41 dry sunlit garden; S42 food pile, small native ants, larger Argentine workers; S43 two workers meet without fighting; S44 twelve nests in one supercolony boundary; S45 queen chamber; S46 46-worker swarm.
- Visual review is by agent on frames; no human played the file with audio.

## 7. Checkpoint, PASS criteria and sound

- Automated QA: **PASS**; open defects: 0.
- PASS rule (owner change 21:03Z): master hash + ffprobe/decode evidence in the checkpoint cross-checked against `qa/M04/qa_automated.json`; audio-free review proxy `review/M04_proxy.mp4` (<4 MB, 1280×720, 60/1, 0 audio streams); Drive QA bundle of text/JSON/images with real ids (`qa/M04/drive_bundle.json`); QA report; verified commit on the remote branch. No Drive video link is claimed.

| Reviewer | Role | Verdict |
|---|---|---|
| Agent (Freebuff) | automated QA + frame review | automated PASS; visual PASS on frames; audio UNVERIFIED |
| Human | listen to full minute on the private master, confirm look/mix | **PENDING** |

## 8. Content notes

- Maps in S36/S37/S40 are illustrative (footers say ILLUSTRATIVE; S37 chip 'routes illustrative'); land masses are stylised blobs, not measured geography.
- S38/S39: crates labelled sugar, coffee, produce; the narration's 'thousands' is represented by 30 drawn stowaways in the crate, with the plate reading 'thousands of ants in the cargo'.
- S45: 'hundreds of thousands of queens' is shown as 8 drawn queens over 6 egg piles with the plate carrying the spoken figure; no attempt to draw a literal count.
- S46 exits with the swarm marching right; state to hand into M05 ('For a long time, scientists just assumed...').

*Generated from measured JSON by `work/make_qa_md_m04.py`.*
