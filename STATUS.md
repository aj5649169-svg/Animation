# ANT WARS production status

Last updated: 2026-12-24T20:58Z (active session start 18:05Z; ~2 h 53 min active of the 5 h budget).

## Bottom line

| Minute | Range | State | Notes |
|---|---|---|---|
| **M01** | frames [0, 3600) = 00:00–01:00 | **Built, rendered, automated QA PASS, frame review PASS — checkpoint BLOCKED** | Master `out/M01/M01.mp4` sha256 `577516ac139740c1007e461fd5c65f9577814fc01c136f0e38d07037888b6c89`, 105,901,366 bytes, 3600 frames, 60.000 s. Blocked only on private Drive upload of the review MP4 (see Blockers). |
| M02–M16 | 3601–56,772 | **LOCKED — not started** | The gate refuses M02 while M01 is not PASS (`qa/M02/STATUS.txt`). No M02 source, previews or renders exist. |

The minute-by-minute gate works as designed: M01 is not declared PASS because its review
copy has not reached the private Drive Review folder, so the sequence stops at M01.

## What exists

- **Renderer** (`src/`): Node 22 + `@napi-rs/canvas` 0.1.80 (Skia) → raw RGBA → FFmpeg. Native
  3840×2160 design at 1920×1080 ×2, cached 4K layers, 15 s chunks with atomic rename and a
  render manifest, final concat + AAC mux with faststart. Scenes S01–S12 for M01:
  `s01_backyard`, `s02_drop`, `s03_worldmap`, `s04_battle`, `s08_sidewalk`, `s09_maps`,
  `s11_encounter`, shared rig `src/rig/ant.js` (six-leg IK with planted feet, antennae,
  mandibles, shadows), art `src/art/{palette,pavement,maps}.js`, engine
  `src/engine/{util,detail,draw}.js`, shot list `src/shots/m01.js`.
- **QA tool** (`src/qa.js`): ffprobe stream/format checks, full decode, PTS analysis, luma
  freeze/jump scan, 1 s contact sheets, 36 boundary frames, native 4K crops.
- **Gate** (`src/gate.js`, `scripts/make_checkpoint.py`, `tests/gate.test.mjs`): refuses minute
  N+1 unless N's checkpoint is PASS, input hashes are current, the recorded commit exists on
  the remote branch and `openDefects` is empty. `node --test tests/gate.test.mjs` → **8/8 pass**,
  including the refusal demo on the real M01 manifest and the ancestor-commit test.
- **Docs**: `AGENTS.md`, `README.md`, `docs/STYLE.md`, `docs/asset_recipes.md`,
  `docs/shots.csv` (19 rows, S01–S12 with sub-shots), `docs/checkpoint_schema.json`,
  `docs/integration_audit.md`, `docs/transcript/{README.md,credits_rights.md,fact_check_M01.md,fact_check_queue.md}`.
- **Private (NOT in the public repo)**: `private/input/{narration.mp3,visual_direction.png}`,
  `private/transcript/{transcript_verbatim.md,script_light_edit.md,change_log.csv}`, `out/`, `work/`.
  The verbatim transcript, lightly edited script and change log are private because RULES.txt
  forbids committing private audio or transcripts to a public repository; `change_log.csv` is
  also in the Drive Review folder (`M01_private_change_log.csv`).
- **M01 outputs**: `out/M01/M01.mp4` (4K60 master, private), `out/M01/Art-Style-Motion-Test.mp4`
  (1920×1080 60 fps, 18.0 s, cut 17–35 s with audio, link-only review asset),
  `out/M01/parts/` (4 chunks + video-only), `out/M01/render_manifest.json`.
- **M01 evidence** (`qa/M01/`): `QA_M01.md`, `qa_automated.json`, `scene_details.json`,
  `checkpoint.json`, `contact_00_10.jpg` … `contact_50_60.jpg`, 36 boundary frames, 4 native 4K
  crops, `kaggle_bench.json` + `kaggle_bench_summary.md`, `gate_refusal_demo.txt`.

## M01 verification summary

- Format: H.264 High@5.2, yuv420p, bt709, 3840×2160, 60/1 fps (r and avg), 3600 frames counted,
  60.000 s, video ≈ 14.1 Mb/s; AAC LC stereo 48 kHz, 60.000 s, ≈ 199 kb/s; A/V drift 0 frames;
  full decode exit 0; faststart atom order ftyp→moov→mdat.
- PTS: 3600 frames, strictly monotonic, gaps 0.016666–0.016667 s, max deviation 1e-6 s.
- Motion: 0 black frames; 6 abrupt jumps, all intentional cuts (762, 990, 1975, 2250, 2755, 3207);
  frozen-run flags: only the world-map hold 2250–2271 (0.37 s) — benign (see below). World-map hold 2250–2271 is benign (0.25 s sample: mean |Δluma| 0.480,
  3,229 px changed). The S10b static-hold defect (D8) was fixed by retiming the corridor draw-on
  and adding hotspot ripples: QA 192×108 per-frame diff median 0.198 through S10b, no 20-frame run.
- Detail counts: every shot ≥100 designed foreground and ≥100 designed background elements
  (S01 150/187, S02 265/327, S03 273/421, S04–S07 109/217, S08 150/392, S09 129/332,
  S10 124/206, S11/S12 109/217).
- Visual review (agent, frames/previews only): contact sheets 0–60 s, boundary frames, 4 native
  4K crops, 1920 previews of the fixed S10a/S10b/S11a states, 360 px label checks — pass.
  Audio listening: **UNVERIFIED** (no human/agent has listened to the mix).
- Checkpoint: `qa/M01/checkpoint.json` — status **BLOCKED** (not PASS), automated QA
  `AUTOMATED_CHECKS_PASS_REVIEW_PENDING`, visual reviewer "agent frame review (not human playback)",
  audio reviewer UNVERIFIED. The gate therefore refuses M02.

## Measured performance

| Bench | Result |
|---|---|
| Local M01 final chunk 2700–3600 (900 native frames, includes the new S10b ripples) | 111.3 s = 8.09 fps; chunk rss ≤ 299 MB |
| Local M01 full fresh rerun | 434.9 s for 3600 frames = 8.28 fps (earlier code state); final assembly with 3 reused chunks = 226.1 s |
| Dense native benchmark, S01 180 frames (local) | 10.97 fps sustained, draw 71.7 ms/frame, peak 173 MB |
| x264 preset sweep (testsrc2 4K60) | superfast 26.9 fps, veryfast 20.6, faster ~12.5, medium 9.6 |
| Kaggle T4 kernel CPU path (libx264 veryfast CRF 17, 180 frames from commit `6891312`) | 7.61 fps, draw 108.9 ms/frame, 23.6 s |
| Kaggle T4 kernel GPU path (h264_nvenc p5 CQ 20, same 180 frames) | 7.94 fps (+4.3 %), draw 100.0 ms/frame, 22.7 s; encoder util avg 25.4 % / max 53 %, GPU util avg 1.2 %; output 9.83 MB vs 3.88 MB |

Conclusion: the renderer is bound by CPU drawing, not encoding; NVENC is verified working on the
T4 but does not materially speed up this pipeline, so deliverables stay on libx264 (CRF 17,
veryfast). Local ETA for the remaining 15 minutes: ≈ 8–9 min render per minute (3600 frames at
~7.5–8 fps + assembly) → ≈ 2 h 10 min of pure local rendering, plus authoring/QA per minute.
At ~106 MB/min the full film at these settings is ≈ 1.55 GB. Kaggle free GPU quota adds no
speed for this renderer.

## Integrations (details in `docs/integration_audit.md`)

| Integration | State | Evidence |
|---|---|---|
| Google Drive `googledrive_els-rain` | Read/download from episode folder ✓; folders created ✓; text upload ✓ (`M01_gate_refusal_demo.txt`, `M01_private_change_log.csv` in Review); `UPLOAD_FROM_URL` ✓ for public HTTPS text (`M01_drive_url_upload_test_STATUS.txt`); **binary upload of local/private files ✗** (connector requires a platform-staged s3key → 403) | Blocked only the private MP4/artefact delivery |
| Kaggle `kaggle_johan-galet` | GPU probe ✓ (2× T4, driver 580.178.04, CUDA 13.0); benchmark kernel `anujjaiswal654555/ant-wars-renderer-cpu-vs-nvenc-bench` complete ✓, output retrieved ✓ | `qa/M01/kaggle_bench.json` |
| GitHub `aj5649169-svg/Animation` | Branch `debunker/ant-wars` pushed via connector; remote SHA verified with `git ls-remote`; `main` untouched (f726a50) | commits below |
| Firecrawl / ElevenLabs | Firecrawl connector off → used built-in web search for fact checks; ElevenLabs authorization unavailable → no AI voice swap | `docs/transcript/credits_rights.md` |
| Gmail / CircleCI / Codemagic | Not touched | — |

## Git state (public repo — source, docs, QA evidence only; no audio/video)

- Branch `debunker/ant-wars` from `main` f726a50; no push to `main`, no force push.
- `6891312bc97a251d0bbbcfb200deb4f1d5d5ac3e` — renderer, scenes S01–S12, docs, transcript tooling, gate, tests (66 files; verified on remote).
- `2e656479292bbb7ea5ecc6c5dd2c6d03b0c76605` — M01 QA evidence, `QA_M01.md`, `checkpoint.json` (BLOCKED), final S10b retime in `src/scenes/s09_maps.js`, integration audit, this STATUS; a follow-up commit only records this SHA as the checkpoint `verifiedCommit`.
- PR link (not opened): https://github.com/aj5649169-svg/Animation/pull/new/debunker/ant-wars
- Gate refusal with the real M01 checkpoint (M02: allowed=false, reason "M01 status is BLOCKED (must be PASS)"; input hashes current and verifiedCommit on remote, so BLOCKED is the only reason): see `qa/M01/gate_refusal_demo.txt`.

## Blockers and how to unblock

1. **Private review MP4 not on Drive (blocks M01 PASS → blocks M02).** The MP4 exists locally
   (`out/M01/M01.mp4`, sha256 `577516ac…`, 105.9 MB) and all evidence is on GitHub, but the Drive
   connector cannot upload a binary from this workspace (both `GOOGLEDRIVE_UPLOAD_FILE` and
   `GOOGLEDRIVE_RESUMABLE_UPLOAD` need `file_to_upload.s3key` staged by the platform; a local path
   returns 403 "file key does not belong to this project"). `GOOGLEDRIVE_UPLOAD_FROM_URL` only
   works for public HTTPS URLs, which would expose private narration audio (forbidden). No paid
   service was used. To unblock: enable platform file staging for `GOOGLEDRIVE_UPLOAD_FILE`, or
   copy `out/M01/M01.mp4` + `out/M01/Art-Style-Motion-Test.mp4` into Drive `Review`
   (`1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`) manually, then set checkpoint status PASS with the Drive
   link and re-run the gate for M02.
2. **Audio not listened to.** Automated stream/decode/drift checks pass; a human must listen once
   to M01 and confirm cue timing (contact-sheet/cue alignment is by eye only).
3. **Rights.** The close adaptation and any re-recorded narration are PRIVATE REVIEW until reuse
   rights for the supplied narration are confirmed. ElevenLabs authorization was unavailable, so
   no AI voice or outro replacement was generated; the private timing master keeps the supplied
   MP3 for 00:00–01:00 with no added music bed.

## Resume commands

```bash
# renderer deps (already installed here): npm ci
# 1. re-render a minute (chunked, resumable; deletes only missing/changed chunks)
node src/render.js minute --minute M01 --audio private/input/narration.mp3 --preset veryfast --crf 17 --chunkSeconds 15
# 2. automated QA + contact sheets + boundary frames + crops
node src/qa.js --minute M01 --file out/M01/M01.mp4 --qaDir qa/M01
# 3. QA report
python3 work/make_qa_md.py
# 4. checkpoint (uses manifest + QA + input hashes); status BLOCKED until Drive upload is fixed
python3 scripts/make_checkpoint.py --minute M01 --commit 6891312bc97a251d0bbbcfb200deb4f1d5d5ac3e --status BLOCKED \
  --blocking "Drive binary upload blocked (connector requires staged s3key, 403)" --audio-reviewer UNVERIFIED \
  --visual-reviewer "agent frame review (not human playback)"
# 5. gate tests and gate check for the next minute
node --test tests/gate.test.mjs
node -e "const {checkGate}=require('./src/gate');checkGate('M02',{checkpointDir:'qa',inputs:{'narration.mp3':'private/input/narration.mp3','visual_direction.png':'private/input/visual_direction.png','RULES.txt':'docs/source/RULES.txt','00-START-HERE.txt':'docs/source/00-START-HERE.txt','Freebuff-Launch.txt':'docs/source/Freebuff-Launch.txt'},remoteRef:'refs/heads/debunker/ant-wars'}).then(r=>console.log(r))"
# 6. private transcript rebuild (needs the private MP3)
python3 scripts/transcribe.py && python3 scripts/build_transcript_docs.py
# 7. Kaggle GPU benchmark (kernel already run; source in kaggle/bench_renderer.py)
```

## Time and credits

- Active session time: ≈ 2 h 53 min (start 18:05 UTC, status written 20:58 UTC) of the 5 h budget.
- Paid credits: none. Kaggle: free GPU quota only. Drive/GitHub: free tier.
- Wall time lost to two Cloud-runner restarts; work recovered from the worktree (no rework of
  earlier steps, only the final S10b fix + re-render + QA after the restart).

## Limitations

- Audio content/mix is unverified by listening (UNVERIFIED).
- Visual review was done by the agent on frames, contact sheets, crops and previews, not on a
  played-back video with audio in a theatre/phone setting.
- M01 review master and motion test are not in Drive yet (blocker 1); the private transcripts
  `private/transcript/transcript_verbatim.md` and `script_light_edit.md` are local + reproducible
  from the private MP3 (only `change_log.csv` was uploaded to Drive Review as text).
- `KAGGLE_KERNEL_STATUS` tool name in the schema lookup was wrong; the working tool is
  `KAGGLE_KERNELS_STATUS`. `GOOGLEDRIVE_UPLOAD_FILE`/`RESUMABLE_UPLOAD` remain unusable without
  platform staging.
- The QA `frozenRuns` heuristic uses a 192×108 luma average and cannot see small local motion;
  its remaining flag on the world-map hold is documented, not hidden.
- 2 vCPU workspace: renders take ~8 min per minute locally; no parallel minute authoring.
