# AGENTS.md — binding production rules for this repository

This file carries the binding rules from `docs/source/RULES.txt` (v2) and the production brief
`docs/source/00-START-HERE.txt` (exact copies of the Drive documents, hashes recorded in `STATUS.md`).
RULES.txt overrides conflicting earlier scheduling, rendering, reference and fallback instructions.

## 1. Scope and inputs
- Work only inside this episode's folder and the Animation repository. Never change the input files.
- Private inputs (not in git): narration MP3 (Drive ID `1zkHK0iLffOYPUmPd5QIliJ4DhZL34vvO`,
  15,812,105 bytes, MD5 `8c5ed9ad81af7bb46935802ba9f129cd`), the duplicate MP3 entry (same bytes/MD5 —
  reported, both preserved, never concatenated), and the visual-direction image.
- Never commit private audio, private transcripts, review renders or credentials to the public repo.

## 2. Style and originality
- Use DEBUNKER's earlier work only to understand palette, shape language, line weight, contrast,
  motion rhythm and label treatment — written in words in `docs/STYLE.md`. Design all art from scratch.
- No source video, screenshot tracing, imported frames, borrowed layouts, shot recreation, copied
  characters or reused assets. No source video was fetched or watched for this production.
- Palette: dark petrol `#0D2930`, clay `#BD5933`, warm parchment `#F5DFAC`, leaf green `#658461`,
  gold `#FFBC53`. Cyan/amber only as explanatory overlays. Same species anatomy on both sides; no
  red-vs-blue armies, uniforms, weapons, anthropomorphic faces, glossy plastic or generic AI imagery.
- The private timing master uses the supplied mixed MP3 intact. Never add a second music bed.
- Close adaptation of the narration is **PRIVATE REVIEW** unless reuse rights are confirmed.

## 3. Timeline and render contract
- Native 3840×2160, 16:9, square pixels, progressive, constant 60/1 fps. Frame `i` occurs at `i/60` s.
- No upscaling 1080p output, no fake interpolation, no frame duplication for speed, no slideshow.
- Length 946.2 s = 56,772 frames. M01–M15: 3,600 frames each; M16: 2,772 frames. Zero-based,
  end-exclusive ranges (`M01 [0,3600)`, …, `M16 [54000,56772)`). Never reset an actor at a boundary.
- H.264 High@5.2, yuv420p, Rec.709, AAC stereo 48 kHz, faststart. Static layers cached at native 4K.
- Deterministic seeds and absolute-time animation so independently rendered chunks join cleanly.

## 4. Detail and animation
- Every scene: ≥100 visible designed foreground elements AND ≥100 visible background elements,
  excluding the main subject; log counts by family (`scene_details.json`, `tracker.summary()`).
- Articulated six-leg ants with planted feet, elbowed antennae, mandibles, weight shifts, recoil,
  contact shadows, ≥3 depth planes, no vanish after contact, no accidental intersections, no
   offscreen graph marks, labels inside a 5% margin. Occasional in-scene labels only; no caption band.
- Show the actual noun and action at the spoken cue; keep the first beat clear on a phone.

## 5. Order of work, gate and review loop
- Plan → preview → native render in restartable subchunks (atomic renames, hashes) → ffprobe/decode/
  motion checks → visual review (contact sheet 1 s, first/mid/last frames, labels, cuts) → fix →
  repeat → private review upload + checkpoint manifest → push source/QA → verify remote SHA →
  only then unlock the next minute.
- Gate: `src/gate.js` + `tests/gate.test.mjs` refuse N+1 unless N has a PASS checkpoint, input hashes
  are current, the recorded commit exists on the remote, frame interval is exact and no defects remain.
  Demonstration with a dummy manifest: `qa/M01/gate_refusal_demo.txt`.
- Audio listening by a human reviewer cannot be done by the agent: mark that check UNVERIFIED.
- Do not fake tests, renders, uploads, CI or completion. If Drive upload is blocked, mark the minute
  BLOCKED for the Drive checkpoint and keep local + GitHub evidence; never fabricate links.

## 6. Git and services
- Branch `debunker/ant-wars` only. Never push to `main`, never force push, never merge to main.
- Track AGENTS.md, README.md, pinned dependency files, renderer source, asset recipes, shot timing
  data (`docs/shots.csv`), tests, STATUS.md, `qa/M01`…`qa/M16`.
- Kaggle: never run `npx convex login` or `convex dev`. Do not read CI workflows as part of the
  render loop. Leave Gmail and unrelated integrations untouched; no public posting; no paid jobs.
