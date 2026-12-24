# QA report — Minute 03 (S23–S34, [7200, 10800) = 02:00.000–03:00.000)

| Field | Value |
|---|---|
| Deliverable | `out/M03/M03.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `0d61509aa125e341d95f6a30ec5efedb6e4ec5ff78fd2958888a28a4f29c7b68` |
| Bytes | 76,488,111 (76.49 MB) |
| Render manifest | built 2026-12-24T22:37:43.215Z, 4 chunks of 900 frames (15 s): 7200–8100 (123.6 s, 7.28 fps), 8100–9000 (132.4 s, 6.80 fps), 9000–9900 (129.2 s, 6.96 fps), 9900–10800 (103.4 s, 8.71 fps); effective chunk rate 122.1 s per chunk (7.37 fps). Chunks 1–3 were reused unchanged from the 22:18 render; chunk 4 (9900–10800, S33/S34) was re-rendered at 22:36 after the S33 motion boost (M3-D7), then re-muxed. Manifest `fpsSustained` 18.433 reflects only the final chunk-4 + mux pass |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-24T22:38:06.346Z by `src/qa.js` |
| Review proxy (public, GitHub) | `review/M03_proxy.mp4` — 1280×720, h264 High, yuv420p, 60/1 fps, 3600 frames, 60.000 s, **no audio stream**, 3,761,129 bytes (< 4 MB), 490 kb/s, sha256 `aee410f92d417137ccb35c7158004f1437995bb2de4e42ad4a78230dec42c8b5`; metadata `review/M03_proxy.json` |
| Evidence in repo | this file, `qa_automated.json`, `scene_details.json`, 6 contact sheets, 30 boundary frames (`frames/`), 4 native 4K crops (`crops/`), `drive_bundle.json`, `checkpoint.json` |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video codec / profile / level | h264 / High / 52 (High@5.2) | true |
| Resolution | 3840×2160 (native 3840×2160) | true |
| Pixel format / colour | yuv420p, bt709/bt709/bt709 | true |
| Frame rate | r_frame_rate 60/1, avg_frame_rate 60/1 | true |
| Frame count / duration | 3600 frames counted, 60.000000 s (expected 3600 / 60.000) | true |
| Video bitrate | 9.99 Mb/s (H.264 High@5.2, libx264 veryfast, CRF 17) | — |
| Audio | aac LC, 48000 Hz, 2 ch, 60.000000 s, 199.7 kb/s | true |
| A/V start drift | 0 frames | true |
| Full decode (all frames + audio) | exit 0, stderr empty: True | true |

## 2. PTS / timing

- frames with PTS: 3600; strictly monotonic: True; min gap 0.016666 s, max gap 0.016667 s; max deviation from 1/60 s: 1e-06 s. Pass: **true**. Every frame is rendered from the scene model at its own time f/60; no duplicated or interpolated frames.

## 3. Picture scan (192×108 luma, every frame)

- Frames analysed: 3600; mean luma 45.34–187.92; frame-diff median 0.164, min 0.023, max 131.499.
- Black frames: 0.
- Frozen runs (≥20 frames below 0.08): **0** [].
- Abrupt jumps over 28: 5 — intentional cuts inside the minute (local frame 840, 1020, 1320, 2340, 2700 = 134.00 s, 137.00 s, 142.00 s, 159.00 s, 165.00 s); unexpected jumps off cuts: 0.
- Automated issues list: [].

## 4. Scene detail counts (designed foreground / background elements, excluding main subject)

| Shot | Range (frames) | fg | bg | Pass |
|---|---|---|---|---|
| S23 | 7200–7380 | 115 | 122 | PASS |
| S24 | 7380–7680 | 126 | 122 | PASS |
| S25 | 7680–8040 | 148 | 122 | PASS |
| S26 | 8040–8220 | 124 | 101 | PASS |
| S27 | 8220–8520 | 103 | 120 | PASS |
| S28 | 8520–8760 | 110 | 155 | PASS |
| S29 | 8760–9120 | 134 | 155 | PASS |
| S30 | 9120–9360 | 108 | 155 | PASS |
| S31 | 9360–9540 | 144 | 101 | PASS |
| S32 | 9540–9900 | 121 | 122 | PASS |
| S33 | 9900–10260 | 118 | 155 | PASS |
| S34 | 10260–10800 | 224 | 119 | PASS |

Every shot clears the 100/100 rule; the tightest are S27 at 103 foreground and S31 at 101 background.

## 5. Defects found and fixed before/after the render

| ID | Stage | Defect | Root cause | Fix | Verification |
|---|---|---|---|---|---|
| M3-D1 | preview | Flood physics wrong: in S28/S29 the river and the soil flood did not read as water rising from the river and flooding the land top-down | ad-hoc per-scene height offsets | shared `landFlood()` (river stays right and rises, wavy front descends over the land) | preview sheets + real master contact 20–30 s / 30–40 s |
| M3-D2 | preview | S30 nesting chambers flooded from the bottom and the FOR SALE board clipped at the top | flood direction and sign anchor | flood from y≈436 down with a dry hump + 3 workers; sign lowered to board top ≈ y 102 | preview fix sheets, contact 30–40 s |
| M3-D3 | preview | S33 ants floated on the wrong side / on the water; S27 compass overlapped land, South America polygon too blocky | coordinates placed from the wrong bank and rough polygon | ants on the bank top ground (y 396/402), stops 916/1004, river 470→420, spill 402→660, raft cluster at (700,414), splash rings restricted to river side; compass moved to (250,404), polygon reshaped | preview fix sheets, contact 50–60 s |
| M3-D5 | frame review of first native render | S26 species card and S31 title specimen had stilt legs running past the bottom of the frame | `src/rig/ant.js` put the ground at `G` local units instead of `G / scale`, so feet at high scale landed G×(scale−1) px below groundY | `groundLocal = (G − crouch − bob) / scale` (feet now land exactly on groundY at any scale; shadow unchanged) | preview frames f8136/f8160 (S26) and f9480/f9540 (S31): normal six legs planted under the body; whole minute re-rendered and re-QA'd |
| M3-D6 | second motion probe after the rig fix | S33 frozen 167.32–167.73 s (26 frames) after the workers meet | workers held position until 167.4 s; rain started at 168.4 s | workers step together from 166.95 s over 1.5 s; rain ramps from 167.5 s | probe: frozen runs [] |
| M3-D7 | QA of the second native render | real master had one medium issue: 192×108 luma frozen 167.00–167.77 s (46 frames, 0.78 s) in S33 — the model probe had passed but the encoded master compressed the slow window below threshold | drizzle had not reached visible strength by 167.8 s and the cloud shadows were too weak at 0.22 alpha | S33 cloud shadows 0.32 alpha at 195 px/s, rain ramps 166.8–168.0 s, workers' together-fidget 6 px at 1.5 Hz; chunk 4 (9900–10800) re-rendered, chunks 1–3 reused verified, re-muxed | model probe 165–170 s: min 0.077, only 1 frame <0.08; QA of final master: frozenRuns [], issues [] |
| M3-D4 | motion probe | 7 frozen runs ≥20 frames (absolute 8006–8039, 8221–8251, 8500–8519, 9517–9539, 9850–9899, 9903–9922, 10138–10157) | eased camera zoom reached zero velocity at shot ends; no overlay motion in those windows | all 12 shot cameras linear over the full shot; S25 tape slides off + 18 strike dust puffs; S27 2 drifting cloud shadows + basin pulse ring + river draw from 137.02; S31 34 growing rain streaks + breathing spotlight + moving light sweep; S32 winner advances and postures over the fallen + 14 impact dust puffs; S33 cloud shadows from frame 0 + earlier rain ramp + faster drifting debris | probe re-run: frozen runs [], min diff 0.067, median 0.106–0.386 per 5 s |

## 6. Visual review of the rendered master (agent, frames only)

- Contact sheets 0–60 s (1 s steps), 30 shot-boundary frames from `out/M03/M03.mp4` and 4 native 4K crops were reviewed.
- Content confirmed in the rendered file: M03 opens on the quiet garden (S23); S24 caterpillar tussle; S25 mounds + tape struck through; S26 species card (Argentine ant / Linepithema humile); S27 illustrative South America with the Paraná basin; S28 storm + rising river; S29 chambers submerged; S30 FOR SALE sign in high water; S31 'TO SURVIVE / they had to adapt'; S32 normal ants kill a neighbour; S33 Argentine workers meet and the water spills; S34 floating raft merges and the queens move inside (continues into M04).
- Visual review is by agent on frames; no human played the file with audio.

## 7. Checkpoint, PASS criteria and sound

- Automated QA: **PASS**; open defects: 0.
- PASS rule (owner change 21:03Z): master hash + ffprobe/decode evidence in the checkpoint cross-checked against `qa/M03/qa_automated.json`; audio-free review proxy `review/M03_proxy.mp4` (<4 MB, 1280×720, 60/1, 0 audio streams); Drive QA bundle of text/JSON/images with real ids (`qa/M03/drive_bundle.json`); QA report; verified commit on the remote branch. No Drive video link is claimed.

| Reviewer | Role | Verdict |
|---|---|---|
| Agent (Freebuff) | automated QA + frame review | automated PASS; visual PASS on frames; audio UNVERIFIED |
| Human | listen to full minute on the private master, confirm look/mix | **PENDING** |

## 8. Content notes

- Maps in S27 are illustrative; the scale bar reads 'approx. 1000 km' and the footer says ILLUSTRATIVE. Species name: Argentine ant, *Linepithema humile*.
- S34 ends mid-sentence ('genius. and deeply horrifying.') and the raft + queens state must continue into M04.

*Generated from measured JSON by `work/make_qa_md_m03.py`.*
