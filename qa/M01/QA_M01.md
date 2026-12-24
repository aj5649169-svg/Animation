# QA report — Minute 01 (S01–S12, [0, 3600) = 00:00.000–01:00.000)

| Field | Value |
|---|---|
| Deliverable | `out/M01/M01.mp4` (private 4K60 master; not stored in the public repo) |
| SHA-256 | `577516ac139740c1007e461fd5c65f9577814fc01c136f0e38d07037888b6c89` |
| Bytes | 105,901,366 (105.90 MB) |
| Render manifest | built 2026-12-24T20:49:36.655Z, 4 chunks of 900 frames (15 s): 0–900, 900–1800, 1800–2700, 2700–3600; final `fpsSustained` 15.92 |
| Automated QA | `AUTOMATED_CHECKS_PASS_REVIEW_PENDING` — checked 2026-12-24T20:50:04.866Z by `src/qa.js` |
| Review proxy (public, GitHub) | `review/M01_proxy.mp4` — 1280×720, h264 High, yuv420p, 60/1 fps, 3600 frames, 60.000 s, **no audio stream**, 3,715,551 bytes (< 4 MB), 490 kb/s, sha256 `11feede98c87e31186d9c51c1db728aebef2e48a4c3856ac5f2b95148be31f1d`; metadata `review/M01_proxy.json`; built by `scripts/make_proxy.js` (2-pass libx264 veryfast, `-an`) |
| Evidence in repo | this file, `qa_automated.json`, `scene_details.json`, 6 contact sheets, 36 boundary frames, 4 native 4K crops, `kaggle_bench.json` + `kaggle_bench_summary.md`, `gate_refusal_demo.txt`, `drive_bundle.json`, `checkpoint.json` |
| Source code commit rendered | `6891312bc97a251d0bbbcfb200deb4f1d5d5ac3e` (branch `debunker/ant-wars`) — the S10b retime (D8) was rendered afterwards from the working tree and is in the following evidence commit; the only source delta is `src/scenes/s09_maps.js` (S10b corridor timing + hotspot ripples) |

## 1. Format conformance (ffprobe + decode)

| Check | Measured | Result |
|---|---|---|
| Video codec / profile / level | h264 / High / 52 (High@5.2) | true |
| Resolution | 3840×2160 (native 3840×2160, no upscale) | true |
| Pixel format / colour | yuv420p, bt709/bt709/bt709 | true |
| Frame rate | r_frame_rate 60/1, avg_frame_rate 60/1 | true |
| Frame count / duration | 3600 frames counted, 60.000000 s (expected 3600 / 60.000) | true |
| Video bitrate | 13.91 Mb/s (H.264 High@5.2, libx264 veryfast, CRF 17) | — |
| Audio | aac LC, 48000 Hz, 2 ch, 60.000000 s, 199.0 kb/s | true |
| A/V start drift | 0 frames (AAC priming compensated) | true |
| Full decode (all frames + audio, errors counted) | exit 0, empty stderr (zero decode warnings) | true |
| Faststart (moov before mdat) | atom order read from the file: `ftyp` @0, `moov` @32 (88,613 B), `free` @88,645, `mdat` @88,653 | verified |

## 2. PTS / timing

- frames with PTS: 3600; strictly monotonic: True; min gap 0.016666 s, max gap 0.016667 s; max deviation from 1/60 s: 1e-06 s. Pass: **true**. No duplicated or interpolated frames; every frame is rendered from the scene model at its own time `f/60`.

## 3. Motion / freeze / jump analysis

- frames analysed: 3600; mean luma range 62.81–165.55; black frames: 0.
- consecutive-frame mean |luma| difference: median 0.206, min 0, max 90.007.
- abrupt jumps > 28 luma: 6 — 762, 990, 1975, 2250, 2755, 3207. All are shot cuts in the approved cut plan: 762 (S02→S03 drop into the map), 990 (S03→S04 world→close), 1975 (S06→S07), 2250 (S08→S09), 2755 (S09→S10), 3207 (S11→S12 cut to the two hero ants, 53.45 s). The QA tool's whitelist only lists map cuts, so 762 and 3207 appear as `unexpectedJumps`; both were reviewed frame-by-frame and are intentional.
- frozen runs (mean per-frame luma diff < 0.08 for ≥ 20 frames): 1 — 2250–2271 (0.37 s).
  - The world-map hold (2250–2271) is **benign**: the plate is held while route dashes travel and rings pulse. Measured on the final encode at 960×540, frames 2255→2270 (0.25 s): mean |Δluma| 0.480, 3,229 pixels changed >10 luma across the map (bbox x 0–482, y 12–526). Not a dead frame.
- The earlier S10b static hold (frames 2880–2925 and 2940–2965 had literally zero changed pixels; corridor draw-on started at 49.55 s while the plate cut in at 48.0 s) was fixed — see defect D8. After the fix, the 192×108 QA metric gives per-frame diffs with median 0.198 through S10b (480×270 check: 0.317) and no run of 20 frames below 0.08; the re-rendered QA report flags only the 2250–2271 world-map hold.

## 4. Scene detail counts (per shot, tracked by family)

| Shot | Time (s) | Designed fg | Designed bg | Pass (≥100 each) |
|---|---|---|---|---|
| S01 | 0–6 | 150 | 187 | true |
| S02 | 6–12 | 265 | 327 | true |
| S03 | 12–24 | 273 | 421 | true |
| S04 | 24–30 | 109 | 217 | true |
| S05 | 30–36 | 109 | 217 | true |
| S06 | 36–42 | 109 | 217 | true |
| S07 | 42–48 | 109 | 217 | true |
| S08 | 48–54 | 150 | 392 | true |
| S09 | 54–60 | 129 | 332 | true |
| S10 | 60–66 | 124 | 206 | true |
| S11 | 66–72 | 109 | 217 | true |
| S12 | 72–78 | 109 | 217 | true |

Counts come from `src/engine/detail.js` trackers filled while each scene builds its layers (every foreground and background element family is counted; `qa/M01/scene_details.json`). Every shot has ≥100 designed foreground and ≥100 designed background elements. The six-legged ants (rig `src/rig/ant.js`) add articulated legs with planted feet (two-bone IK, no sliding), antennae, mandibles, contact shadows and specular highlights; depth is built from ≥3 planes (sky/bokeh, mid-ground, foreground grass/rims).

## 5. Visual review record

Reviewed as frames and contact sheets by the agent (not human playback):

| Artifact | What was checked | Outcome |
|---|---|---|
| `qa/M01/contact_00_10.jpg` … `contact_50_60.jpg` | 6 contact sheets at 1 s spacing over the whole minute | shots, transitions, labels, composition continuous; no blank/corrupt frames |
| `qa/M01/frames/` (36 boundary frames) | first/mid/last frame of every shot at native 4K→960 px | no vanish/clipping; cut points land on designed frames (off-by-one seek D1 fixed) |
| `qa/M01/crops/` (4 native 4K 100% crops) | S01 ant + drop, S03 map labels, S08 label, S12 confrontation | clean linework and ant anatomy at 100 %; map text legible |
| Previews at 1920×1080 (`work/preview2/`, `work/preview3/`, re-rendered after each fix) | S10a California camera, S10b county plate (title, ocean, MEXICO, towns, scale bar, footer), corridor + hotspot ripples, S11a zoom, S11b ants | labels inside frame; no transparent/black bars (alpha fraction 0.0 on preview PNGs); county title clear of the callout plate; rings do not hide town names |
| 360 px phone check of labels | S03 world labels, S08 sidewalk label, S10 county title/towns, S11a 'front corridor' | readable at 360 px width; S08 label raised to 48 px font in a 760×120 plate for this |
| 5 % safe margin | all graphic plates, footer text, callouts | inside the 5 % margin; no graph mark or text clipped at frame edges |
| Audio | automated container/stream/decode checks only | **UNVERIFIED by listening** (agent has no audio perception). Script-to-picture cue alignment was set from faster-whisper word timestamps and verified by eye on the sheets; a human must listen once before release |

Cut list and cue times: `docs/shots.csv` (19 rows including sub-shots S10a/S10b/S11a). Private narration timing: word-level timestamps in `private/transcript/` (NOT committed; see `docs/transcript/README.md`).

## 6. Defect and correction log

| ID | Where | Symptom (confirmed by) | Root cause | Fix | Verification |
|---|---|---|---|---|---|
| D1 | `src/qa.js` | Boundary frames showed the frame before the requested one (contact sheets/boundary review) | `-ss f/60` landed on the previous frame for some f (float seek inside the frame interval) | Seek to `max(0, f/60 − 0.004)` then take one frame | 36 boundary frames now match their PTS; contact sheets consistent |
| D2 | `src/art/maps.js` `drawGraticule` | World-map graticule degree labels were clipped at the plate edges / overlapped the legend band | Labels drawn outside the frame edge to the north/west and in the Greenland/legend area | Added `'inside'` label placement (latitudes along left inside, longitudes along top inside, equator `0°`), skip Greenland and legend bands | S03 previews: all labels inside plate and readable at 360 px |
| D3 | S03 world map | Map text could overstate the narration ('every continent') | Narration claim too broad (fact-check) | Map plate states 'every continent except Antarctica'; claim corrected in private edit log CL-01 (`docs/transcript/fact_check_M01.md`) | Visual + fact-check record |
| D4 | `src/scenes/s08_sidewalk.js` | Sidewalk place label unreadable at 360 px width | 32 px caption on a small plate | Label raised to 600 48 px in a 760×120 plate, repositioned inside safe margin | Readable at 360 px in 1920 preview |
| D5 | `src/scenes/s09_maps.js` S10a | Pull-out zoom 1.5→1.0 exposed transparent layer edges (black bars at encode) | Camera centre not clamped inside the 4K layer bounds while zoomed | Camera centre clamped to `[halfW, W−halfW]`/`[halfH, H−halfH]` for the whole move | Preview PNG alpha fraction 0.0 across 2756–2880 |
| D6 | S10a locator | Full locator rectangle covered the baked 'San Diego' label | Box outline over the label | Corner brackets only (pulse), label untouched | Preview 2775/2830 readable |
| D7 | `src/art/maps.js` `buildCountyMap` + `src/engine/draw.js` | Stray clipped italic glyph bottoms at the top-left of the county layer (native x≈192–216 / 429–441, y 0–18) and missing 'San Diego County', 'PACIFIC OCEAN', 'MEXICO' labels (isolated layer + `fillText` trace) | Three `drawText` calls passed the projected point array `P(lon,lat)` as `x` (options object became `y`), so `ctx.translate(NaN, object)` left the text at the layer origin with the default font | Pass `pt[0], pt[1]`; added a finite-number `TypeError` guard in `drawText`; title moved to lon −116.98 and ocean label to −117.63 (28 px, tracking 4) so they sit inside land/ocean and clear of the callout plate | County layer top-left clean; title/ocean/MEXICO readable in 2925/3050/3180 previews; all 15 shot frames still draw |
| D8 | `src/scenes/s09_maps.js` S10b | 1.55 s dead hold at the start of the county plate (frames 2880–2925 and 2940–2965: 0 pixels changed >10 luma between samples) | Corridor draw-on started at 49.55 s although the plate cut in at 48.0 s; only the near-invisible border pulse was active | Corridor retimed to start 48.12 s (line 1 over 1.7 s to 49.82 s, line 2 from 48.67 s to 50.37 s, meeting the callout at 50.35 s); added continuous pulsing hotspot ripples at the 5 corridor hubs (3 rings/hub, 0.5 s cycle, 12 px stroke, radius 12→134 px) from 48.12 s | At the QA 192×108 scale, S10b per-frame mean luma diff median 0.198 with no 20-frame run below 0.08 (previously 0.00 for 1.55 s); 480×270 median 0.317; previews 2910/3000/3070 show progressive corridor, readable town labels and the callout plate |
| D9 | `src/scenes/s11_encounter.js` S11a | Zoom 1.0→1.5 drifted toward the coast and exposed layer edges / cut labels; footer and scale bar cropped mid-word at frame bottom | Unclamped target centre; bottom edge of the visible window crossed the scale-bar box | Centre `lerp(960, min(target, 685), u)`, `cy = lerp(540, 510, u)` (bottom edge at end = 870 design < scale-bar top 880) | Preview 3180/3260: no transparent bar, scale bar/footer off frame, town labels whole |
| D10 | S10b camera | A pan/zoom on the county plate risked moving plate graphics out of the safe frame | Camera drift on a plate with footer/scale bar | Camera locked at z=1.0, centre 960/540 for S10b; S11a takes over from that exact state | Previews 2925–3089 show full plate + footer + scale bar inside frame |
| D11 | QA `motion.frozenRuns` | Medium flag for the world-map hold 2250–2271 (0.37 s) | Global mean-luma metric cannot see small travelling dashes on a static plate | No change to film; documented as benign with local-motion measurement (0.480 mean over 0.25 s, 3,229 px changed) | Reviewed frames 2255/2270 |
| D12 | Repository | Verbatim transcript, edited script and change log were staged for the public repo | RULES.txt: never commit private audio or transcripts to a public repository | Moved to `private/transcript/` (gitignored); `change_log.csv` also uploaded to private Drive Review as text; repo keeps only credits/rights + fact-check records and `docs/transcript/README.md` | `git ls-files` has no transcript file; private files exist locally |
| D13 | Narration | AI voice swap / outro replacement not performed | ElevenLabs authorization not available (earlier probe refused); copyright/rights of the supplied narration not confirmed | Private timing master keeps the supplied MP3 [0,60) unaltered; close adaptation (viewer question + DEBUNKER close) is PRIVATE REVIEW text only, no second music bed | `docs/transcript/credits_rights.md`; audio stream checks |

## 7. Rights and privacy status

- The MP4 contains the supplied private narration audio and is therefore **private review material**; it is not in the public GitHub repo. Public repo holds source, docs, QA evidence images and metadata only.
- Close adaptation and any re-recorded narration are private-review until reuse rights are confirmed.
- Fonts: EB Garamond + Inter (SIL OFL, licences in `assets/fonts/`).

## 8. Kaggle GPU benchmark (renderer verification)

- Private kernel `anujjaiswal654555/ant-wars-renderer-cpu-vs-nvenc-bench` (NvidiaTeslaT4, commit `6891312`): 180 native 4K60 frames rendered twice.
- CPU libx264 veryfast CRF 17: 7.614 fps (23.64 s, draw 108.93 ms/frame, peak 176 MB).
- GPU h264_nvenc p5 CQ 20: 7.942 fps (22.66 s, draw 99.99 ms/frame, peak 178 MB); nvidia-smi during run: encoder util avg 25.4% / max 53.0%, GPU util avg 1.2% / max 12.0%.
- Conclusion: NVENC works on the T4 and encodes valid H.264 High@5.2 yuv420p 3840×2160 60/1 output, but the pipeline is Skia-CPU-draw-bound (+4.3 % fps only; larger file at CQ 20). The deliverable therefore keeps the CPU libx264 path. Full evidence: `qa/M01/kaggle_bench.json`, `qa/M01/kaggle_bench_summary.md`.

## 9. Checkpoint status and reviewer sign-off

- Automated QA: **PASS** (`AUTOMATED_CHECKS_PASS_REVIEW_PENDING`).
- Visual review (agent, frames only): **completed** — see section 5.
- Audio listening: **UNVERIFIED** — needs a human with the private MP3/MP4 (the public proxy is silent).
- Gate rule change (owner instruction, 21:03Z): PASS no longer requires a review MP4 in Drive (the Drive connector only accepts platform-staged files capped at 5 MB, so the 105.9 MB master cannot go there). PASS now requires, and `src/gate.js` enforces: master sha256 + bytes + ffprobe + full-decode + PTS + black-frame evidence recorded in `checkpoint.json` and cross-checked against `qa/M01/qa_automated.json`; an audio-free review proxy committed in `review/` (< 4 MB, 960×540 or 1280×720, 60 fps, 0 audio streams, sha256 in the checkpoint); a Drive QA bundle uploaded as text/JSON/CSV/images with real file ids and links (no video, no invented links); zero open defects; a written QA report; and the verified commit on the remote. `checkpoint.json` is **PASS** under that rule; `tests/gate.test.mjs` covers the unlock and every refusal path (13/13 pass).
- Review MP4 on Drive: **not claimed and never will be** — the master stays private/local; the watchable proxy is `review/M01_proxy.mp4` on branch `debunker/ant-wars`.

| Reviewer | Role | Verdict |
|---|---|---|
| Agent (Freebuff) | automated QA + frame review | automated PASS; visual PASS on frames; audio UNVERIFIED |
| Human | listen to full minute, confirm look/mix (private master) | **PENDING** |

*Generated from measured JSON by `work/make_qa_md.py`; all numbers are read from the QA report, manifest and Kaggle output.*
