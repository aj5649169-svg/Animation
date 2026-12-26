# AGENTS.md — binding production rules for this repository

The binding rules below are **RULES v4** (copy of the owner's `RULES-v4.txt`, also saved verbatim at
`docs/source/RULES-v4.txt`). RULES v4 is the only rules file and overrides conflicting text in the
production brief, launch prompt, earlier `AGENTS.md`, `README.md` and `STATUS.md`. The older
`docs/source/RULES.txt` (v2) is kept unchanged only as an archive so existing checkpoint input
hashes stay verifiable; it is superseded. Narrative coverage, factual checks, original visual
direction, audio permissions and delivery requirements from the brief remain in force.

---

DEBUNKER / ANT WARS | BINDING PRODUCTION RULES | v4

This is the only rules file. It replaces RULES.txt v2 and every v3 addendum. It overrides conflicting instructions in the production brief, launch prompt, AGENTS.md, README.md and STATUS.md. Keep the brief's narrative coverage, factual checks, original visual direction, audio permissions and delivery requirements. No laptop, desktop daemon, SSH tunnel or local MCP is available. No new paid resources. No public posting. Copy these rules into AGENTS.md before doing anything else.

THE FIVE RULES THAT MATTER MOST
1. NO ASSETS, NO ANIMATION.
2. THE SUPERVISOR APPROVES. You never approve your own work.
3. THE OWNER RECEIVES ONLY THE COMPLETE 16-MINUTE FILM.
4. REVIEW PREVIEWS ARE 1280x720 30 fps. THE FINAL IS 3840x2160 60 fps.
5. NEVER CLAIM WORK THAT WAS NOT DONE, TESTED AND SAVED.

1. READ AND IDENTIFY
Read the launch prompt, this file, FIXES-M01-M04.txt and the whole production brief. Work only inside this episode's folder and the Animation repository. Keep inputs intact. Use audio file 1zkHK0iLffOYPUmPd5QIliJ4DhZL34vvO as the timing source. There are two 15,812,105-byte entries: compare hashes, preserve both, never concatenate. Verify duration, channels and timestamps. The audio may already hold speech, music and effects; do not double the mix. Then read the existing code, STATUS.md and docs/PROGRESS.md and resume from them. Do not start over.

2. STYLE AND ORIGINALITY
Use DEBUNKER's earlier work only to understand palette, shape language, line weight, contrast, motion rhythm and label treatment. Describe these in words and design new art. No source video, tracing, imported frames, borrowed layouts, shot recreation, copied characters or reused HIV assets. Keep the current visual style of minutes 01-04.

3. ASSETS FIRST
Before creating, continuing or rendering any new shot (including M05), build the COMPLETE asset library for all 16 minutes. This is allowed for every minute at once.
An asset is reusable code that any shot can call with settings. It is not a screenshot, not a flat exported picture and not drawing code buried inside a shot.

3A. List. Go through the full narration. Write ASSET-LIST.md, one row per asset: ID, name, type, description, every shot/time that uses it, exists in code, status. Cover:
- characters: every worker variant, queen, native ant, eggs, larvae, anything else the script needs
- actions: idle, walk, run, turn, carry, fight, bite, recoil, fall, antenna tap, meet, merge, groups, swarm, front line, raft
- backgrounds and sets with foreground, middle and background layers
- props
- maps, routes, borders, arrows, charts, counters, timelines
- labels, chips, title cards, footers
- water, ripples, flood, dust, shadows, light, weather
- camera moves, transitions, shot templates
Every visible thing in every planned shot must be listed.

3B. Build. First turn existing art in src/ into assets. Then build every missing one. No placeholders, boxes, stubs or TODOs. Vector/procedural code, sharp at 3840x2160, grouped by type under src/assets/, with an index giving settings, an example call and which shots use each asset. Settings include position, scale, direction, palette color, timing and seed.

3C. Test. Put every asset on a preview sheet. Make a 720p30 clip for every action and camera move. Check anatomy, edges, clipping, overlaps and readability at 360 pixels wide. Fix and retest.

3D. Save. Commit and push code, index, list and preview sheets. Verify the remote commit SHA. Unsaved work is not done.

3E. STOP. Report to the supervisor what is listed, built, tested, saved and missing. WAIT for approval. If no supervisor is named, ask. Record name, date and decision in STATUS.md.

4. BUILD SYSTEM (make it together with the assets)
- Each shot is a short settings file that calls the library. No copied drawing code.
- One command builds, checks and previews a shot or a range.
- Per-shot caching: changing one shot re-renders only that shot. A change to a shared asset re-renders every shot that uses it.
- Render independent chunks in parallel. Measure 1, 2 and 4 workers and use the fastest safe number.
- If a new asset is needed later: add it to the list, build, test, save, get supervisor approval, then use it.

5. FIXES
Fix every item in FIXES-M01-M04.txt, preferably inside the asset. Show the supervisor a 720p30 preview of each fixed range. A changed minute that had PASS must be checked and passed again.

6. ORDER AND CLOCK
Order: asset list, asset library and build system, supervisor approval, fixes for M01-M04, then batches M05-M07, M08-M10, M11-M13, M14-M16. Animate a whole batch of three minutes, then check every minute in it. Do not start the next batch until all three pass. The current gate works one minute at a time: change it to this batch rule, test it and report the change to the supervisor before using it.
Timeline: 946.2 s, 56,772 frames at constant 60/1 fps. M01-M15 have 3,600 frames each; M16 has 2,772. Ranges are zero-based, end-exclusive: M01 [0,3600), M02 [3600,7200), M16 [54000,56772). Frame i is at i/60 s. Never cut a word or reset an actor at a boundary. Keep one continuous final audio track. Do not change the timeline silently.

7. PREVIEW AND FINAL
All review previews: 1280x720, 30 fps. Final masters: native 3840x2160, 16:9, square pixels, progressive, 60/1. No upscaled previews, fake interpolation, duplicated frames or slideshows. Cache static layers at native resolution. Use deterministic seeds and shared global time.

8. DETAIL AND ANIMATION
Each scene: aim for up to 100 meaningful designed elements in the foreground and up to 100 in the background, and never fewer than 60 in each, not counting the main subject. No filler: hidden items, identical noise, empty shapes and padding particles do not count. Count what is actually visible by family. Keep clean silhouettes around the main action.
Articulated six-leg ants with planted feet, moving antennae, mandible contact, weight shifts, recoil and recovery, contact shadows, consistent scale. At least three depth planes. Characters never vanish after contact. Show the noun and action at the spoken cue. Only occasional in-scene terms, no caption band. Labels must be large enough to read on a phone. No accidental overlap, crowd blobs, clipping, covered words, off-screen marks or empty edges.

9. REVIEW LOOP FOR EVERY MINUTE
A. Plan shot IDs, cues, frame ranges, action, entry and exit states, focus, layers and counts. Check facts and species accuracy.
B. Preview at 720p30, review every shot, fix, then render native 4K60 in restartable chunks with atomic writes. Watch memory and save outputs before a session expires.
C. Run ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,avg_frame_rate,r_frame_rate,nb_read_frames,duration,sample_rate -of json FILE and ffmpeg -v error -xerror -i FILE -f null -
Check frame count, size, timestamps, sound duration, black or frozen frames, PARTIAL BLACK BANDS or blank edges, duplicate runs, jumps and damaged audio. Check audio sync within one frame at joins.
D. Inspect a one-second contact sheet, first/middle/last frame of every shot, all labels, impacts, handoffs, cuts and two seconds on each side of every minute boundary. Watch playback where possible.
E. Log each issue with severity, frames, cause, fix and retest. Fix all known defects and repeat C and D.
F. Save QA evidence to the private Drive review folder, push source and QA report, verify the SHA and record the checkpoint: minute, frames, input hashes, output hash, evidence links, counts, reviewers, open defects, commit, PASS/FAIL/BLOCKED. Uploading 4K masters to Drive is not required when the upload limit blocks it; record size and hash and keep them safe.
If you cannot listen to audio, mark it UNVERIFIED. A minute may pass with only that item open, but the film cannot be delivered until the supervisor has listened to it.

10. Privacy and repository state. The owner has decided the repository stays public. Do not make it private. While it is public: no new video files and no narration text may be pushed. Exception: the owner authorized public repo delivery of this film on 2026-12-26; delivery/ film files for this film are allowed, while the narration MP3 and narration text stay out of the repo. Remove narration lines from docs/shots.csv (shot ids, times and your own short descriptions only). Do not commit credentials, private audio or transcripts. PASS proxy evidence is recorded as review/<M>_proxy.json with the file hash and ffprobe facts; the proxy video itself stays on the build machine and in Drive, never in the public repo. For M05-M16 a minute PASSES when it has review/<M>_proxy.json with full proxy facts, a committed qa/<M>/QA_<M>.md whose hash matches the master, committed contact sheets, defects [], and the gate checks pass. Drive upload of the QA bundle for these minutes happens once at the end, not per minute. M01-M04 keep their Drive QA bundle records.
Use https://github.com/aj5649169-svg/Animation, branch debunker/ant-wars. Never force push, merge to main or overwrite unrelated changes. Track AGENTS.md, README.md, dependencies, source, assets, ASSET-LIST.md, shot data, tests, STATUS.md and qa/M01-M16. Keep README and STATUS current.

11. TOOLS
Record tools used, limits and failures. Prefer the scripted vector renderer and FFmpeg. Skip Blender. Use Playwright only if a browser renderer truly needs it. The earlier Kaggle GPU test gave little gain, so do not repeat it without a new renderer. Use verification tools for facts and only authorized quota elsewhere. Leave Gmail and unrelated services alone.

12. TIME AND FINAL DELIVERY
There is no fixed hour limit. If time or credits run out, save and push everything, update ASSET-LIST.md and STATUS.md, report what remains and the exact resume command, and continue from there next session. Do not rush, lower quality, fake evidence or skip ahead.
When all 16 minutes pass: assemble in order, mux the audio once, verify 56,772 decoded frames and full duration, check all joins and the ending, check visual continuity and audio drift. After the supervisor approves, deliver to the owner ONE complete 4K60 film plus a phone copy, privately, with source and QA records. If a large upload fails, supply tested numbered parts with joining instructions. Never send the owner partial videos.

---

## Operational notes (only where v4 is silent or needs local paths)

- **Supervisor**: Buffy, named supervisor for the owner. The agent never approves its own work.
  Supervisor name, dates and decisions are recorded in `STATUS.md`.
- **Inputs (private, not in git)**: `private/input/narration.mp3` (MD5 `8c5ed9ad81af7bb46935802ba9f129cd`,
  946.200 s, 48 kHz stereo), `private/input/visual_direction.png`. Input sha256 values are recorded in
  checkpoints; `scripts/make_checkpoint.py` and the gate now also hash `docs/source/RULES-v4.txt`.
- **Render contract**: `node src/render.js minute --minute <M> --audio private/input/narration.mp3 --preset veryfast --crf 17`
  (3840×2160, 60/1, libx264 High@5.2 yuv420p bt709, AAC 48 kHz stereo, faststart).
  Review previews: `node src/shotkit/cli.js preview --shot <id>` or `node src/preview.js clip` at 1280×720, 30 fps.
- **Asset library**: `src/assets/` (grouped by type, registry in `src/assets/index.js`), inventory in
  `ASSET-LIST.md`, build system in `src/shotkit/`, shot settings in `src/shots/planned/`.
- **Assets first**: no new shot is authored, continued or rendered before the supervisor approves the
  asset library and build system. Gaps and approvals are recorded in `STATUS.md`.
- **Git**: branch `debunker/ant-wars` only; commit footer `🤖 Generated with Freebuff` /
  `Co-Authored-By: Freebuff <noreply@freebuff.com>`; commit with
  `git -c user.name="Freebuff" -c user.email="noreply@freebuff.com" commit`.
- **Privacy**: while the repository is public, do not add new videos or narration text. The owner
  authorized public repo delivery of this film on 2026-12-26, so `delivery/` film files for this film
  are allowed; the narration MP3 and narration text stay out. The existing M01-M04 `review/*.mp4`
  proxies stay as they are. PASS evidence is `review/<M>_proxy.json`; M05-M16 need no per-minute
  Drive bundle (supervisor Buffy, 2026-12-26).
- **Services**: do not run `npx convex login/dev`. Ignore Debug/Release APK workflows. Leave Gmail,
  CircleCI and Codemagic alone. Never fake tests, renders, uploads or completion.
