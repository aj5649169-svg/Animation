# ANT WARS production status

Last updated: 2026-12-25 (RULES v4 asset-first phase). Current production progress and next steps: `docs/PROGRESS.md`.
Superseded rules references below (RULES v2 `docs/source/RULES.txt`, sequential minute gate) are kept as history; RULES v4 (`docs/source/RULES-v4.txt`, copied into `AGENTS.md`) now overrides them.


## Current state (2026-12-26 IST, supervisor Buffy)
- **PASS minutes: M01–M16.** All sixteen minutes are rendered and PASS. Batch M14–M16 closed. Final 16-minute assembly is built and its automated checks PASS; only the human audio listen and the Drive upload remain.
- **QA report titles fixed:** `scripts/make_qa_report.js` now has SHOTS entries for M06–M10 with a fallback, so titles read `# QA report — Minute M06 (S58–S67, [18000, 21600) = 05:00.000–06:00.000)` and never `undefined`. M06–M10 reports regenerated from committed data.
- **Frozen-run findings checked in M06/M07:** the template camera did not receive the shot `t0`/`t1` (it used absolute time with a 5 s default), so planned-shot cameras were frozen at the end position. `src/assets/templates/templates.js` now forwards `t0`/`t1`. M06 and M07 were re-rendered (only those two affected minutes; M01–M05 untouched). M06 now has only S62 slow push (moves) and S63 deliberate split-screen hold; M07 has only the S70 deliberate split-screen hold. Every medium finding is listed in the QA report with its shot id and what the frames show — none dropped.
- **Label layout:** planned minutes M06–M10 pass the per-frame labelLayout audit with 0 overflow and 0 overlap. S63/S70 barcode strips moved to y 350; S91 plate top-right; S99/S103 plates bottom-left; `overlay.chartVolume` scales coordinates explicitly so its labels stay inside the frame.
- **Batch M08–M10 closed:** each minute has a 4K60 master, QA JSON (AUTOMATED_CHECKS_PASS_REVIEW_PENDING, only medium frozen-run notes), committed `qa/<M>/QA_<M>.md`, contact sheets, frames, `review/<M>_proxy.json` (1280×720, 30/1, 1800 frames, 0 audio streams, decode pass) and 1–3 fixed-range previews, plus a PASS checkpoint.
- **Audio listening: UNVERIFIED** for all minutes until a human listens (automated stream/decode checks only; proxies are silent).
- **Drive upload of M05–M16 QA bundles:** once at the end (amended rule).
- **Label audits M11–M16 before render:** M11 S106/S108 plates moved; M14 S146/S147 chips moved left; M15 S151 chip moved left and S153 barcodes moved down; M16 S161 now draws the closing question via `line1`/`line2`. All six minutes audit with 0 overflow and 0 overlap. Recorded medium frozen findings: M11 S105/S107/S110/S113; M12 S115 deliberate still hold, S117/S119/S120; M13 S129/S130/S136 and S131 deliberate still hold.
- **M14–M16 PASS:** M14 verified commit 0edc1c84 (checkpoint a8ecfcf0); M15 verified commit 43605f05 (checkpoint f0f58ce9); M16 verified commit 04848916 (checkpoint 619b56e9). Each has true master SHA in its QA report, proxy JSON and previews, 6 contact sheets, frames, QA report and openDefects []. Labels 84/106/37, 0 overflow, 0 overlap. M16 audio mux now pads with `-af apad` so its 46.2 s master has 0-frame A/V drift; only the M16 master was re-muxed, no video re-render.
- **Frozen-run verdicts M14–M16:** M14 S137–S146 real slow camera/action motion (start-end diff 5.20–11.63), S147 deliberate still split-screen hold (diff 0.07). M15 S149/S150/S151/S154 real camera/action motion (S151 diff 0.36 from moving frontLine workers), S153 deliberate still split-screen hold (diff 0.10). M16 S158/S161 real slow push (diff 4.57/4.35); S162 frames 2190–2459 worker trail moving, frames 2460–2771 deliberate parked end-card hold (diff 0.11). Each frozen bullet now gives measured frames, seconds and owning shot from its own run.
- **Final assembly:** `scripts/assemble_final.js`; film off-repo `work/final/ant-wars_4k60_final.mp4` sha256 `48e0778a…`, 1,326,480,087 B, 3840×2160 60/1, 56,772 decoded frames, 946.2 s, AAC audio 946.2 s from `private/input/narration.mp3`, drift 0 s, full decode clean, all 15 join steps exactly 1/60 s. Evidence in `qa/final/` (ASSEMBLY.md, assembly_report.json, 6 sheets + ending sheet), film not committed.
- **Assembly input proof (2026-12-26):** ffmpeg `streamhash` sha256 of `-map 0:v -c copy` on each PASS master `out/<M>/<M>.mp4` equals the video-only input `out/<M>/<M>_video_only.mp4` for all M01–M16 (`inputs[].masterVideoStreamHash`, `inputs[].videoStreamHash`, `equal: true` in `qa/final/assembly_report.json`). No minute needed rebuild and no video was re-rendered.
- **Narration source verified:** `private/input/narration.mp3` sha256 `ec2bdcd0…`, MD5 `8c5ed9ad81af7bb46935802ba9f129cd`, 15,812,105 B is the owner's Drive file `1zkHK0iLffOYPUmPd5QIliJ4DhZL34vvO` (`01 - Swarm Theory - Narration Reference.mp3`). Measured duration 946.200 s (equal to timeline; 90,832,006 decoded samples = 946.1667 s), mp3 48 kHz stereo. Read once whole, no cut, loop or concat. Tail 940.0–946.2 s has mean -20.3 dB, max -2.2 dB (film tail same), so the ending is not silent.
- **Drive QA upload M05–M16:** 48 text/JSON files uploaded once in one batch to Review folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ` (account `googledrive_els-rain`), 0 refusals; manifest `qa/final/drive_upload_m05_m16.json`.
- Audio UNVERIFIED until a human listens. Drive QA upload is now done.

## M05-M16 gate amendment (2026-12-26 IST, supervisor Buffy)

- **Drive QA bundle is no longer a PASS blocker for M05-M16.** For M05-M16 a minute PASSES with `review/<M>_proxy.json` (full proxy facts), a committed `qa/<M>/QA_<M>.md` whose sha256 matches the checkpoint record, committed `qa/<M>/qa_automated.json` matching the master record, committed contact sheets, defects `[]`, and the gate checks. Drive upload for these minutes happens once at the end. M01-M04 keep their Drive QA bundle records unchanged.
- The gate (`src/gate.js`) stays strict: missing/tampered/wrong-hash proxy JSON, missing QA report, QA hash mismatch, wrong frame rate, audio streams in the proxy and any video file in `review/` or `qa/` (legacy M01-M04 proxies excepted) are refused. `scripts/make_checkpoint.py` accepts no `--drive-bundle` for M05-M16. Rules v4 and AGENTS.md carry the amendment text.
- Tests: `tests/gate.test.mjs` 24/24 (one new test covers M05-M16 PASS without Drive bundle plus refusal for missing report, tampered report hash, missing contact sheet and repo video).


## FIXES-M01-M04 phase (2026-12-26 IST) — DONE, awaiting supervisor check

**Supervisor:** Buffy (on behalf of the owner). **Date:** 2026-12-26. **Phase at 87e0885:** ACCEPTED (asset library + sheets + clips, shotkit build system with workers=4, v4 batch gate, rule 10 gate conflict decision all APPROVED). **This turn:** all 12 `FIXES-M01-M04.txt` items + the M05 hand-off defect implemented in shared assets/settings; M01–M04 re-rendered and re-passed under RULES v4. **M05–M07 batch NOT started.**

### Rule 10 amendment (binding, record)

- Date **2026-12-26**, supervisor **Buffy**, owner decision: the repository STAYS PUBLIC and must not be made private. The sentence asking the supervisor to make it private was removed and replaced with the exact owner text in both `AGENTS.md` and `docs/source/RULES-v4.txt`: *"10. Privacy and repository state. The owner has decided the repository stays public. Do not make it private. While it is public: no new video files and no narration text may be pushed. Remove narration lines from docs/shots.csv (shot ids, times and your own short descriptions only). Do not commit credentials, private audio or transcripts. PASS proxy evidence is recorded as review/<M>_proxy.json with the file hash and ffprobe facts; the proxy video itself stays on the build machine and in Drive, never in the public repo."* Wording of the rest of rule 10 kept.

### Gate vs rule 10 decision (record)

- PASS evidence is now the committed JSON `review/<M>_proxy.json`: `repoPath: null`, file name, bytes, sha256, duration seconds, width 1280, height 720, frame rate `30/1`, audio-free ffprobe video facts and audio stream list, decode check result, location (build machine `localPath` + Drive folder id `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`), and the fixed-range preview facts. The proxy mp4 itself stays off the public repo (build machine `work/proxies/` + Drive).
- `src/gate.js`, `tests/gate.test.mjs`, `scripts/make_checkpoint.py`, `scripts/make_proxy_v4.js`, README and docs/PROGRESS updated. Gate checks proxy JSON fields, checkpoint `reviewProxy.jsonSha256` equals `sha256(review/<M>_proxy.json)`, checkpoint/JSON cross-check, local bytes+sha256 (when the build-machine file exists) and an ffprobe probe; it refuses missing, tampered and wrong-hash proxy JSON. `scripts/make_checkpoint.py` refuses a `.mp4` for `--proxy`.
- **Grandfathered:** existing M01–M04 checkpoints created before this decision (no `reviewProxy` JSON record / legacy committed `review/<M>_proxy.mp4`) remain valid as they are; the gate accepts committed legacy `review/<M>_proxy.mp4` only for M01–M04 (`GRANDFATHERED_LEGACY_PROXY`). The legacy `review/M01…M04_proxy.mp4` files are left untouched as history. All four minutes now carry NEW v4 PASS checkpoints with proxy JSON (old checkpoints replaced) so the M05 batch gate unlocks.

### Changes per fix item (shared asset / shot settings)

| Item | Defect | Change (file, asset) |
|---|---|---|
| 1 | S02 bottom black band on camera move | `src/scenes/s02_drop.js` PAD=420 extended background layer (5520×3840) drawn at -PAD..; shared check `partialBlackBand` on camera-move ranges. |
| 2 | S06/S07 crowd blob | `src/engine/crowd.js` shared pitch/row rules; `src/scenes/s04_battle.js` S06 heap 3 depth rows (dy 0/28/56, pitch 110) and S07 pair rows by y; `crowdAt()` for geometric audit. |
| 3 | S20–S22 dense rows overlap | `src/scenes/m02_side.js` row layouts: S20 stop pitch 134, S21/S20 travel independent of k, S22 4 pre-computed depth rows (6 holders + 12 fallen + 20 arrivals in outer slots, travel 40 px, row gap 170); `crowdAt()`. |
| 4 | S34 raft label entry animation | `src/scenes/m03_scenes.js` S34 plate slides in 171.35–171.85 (shared `plate` helper auto-sizes; chips moved to y 368/380). |
| 5 | S33/S34 raft red dash / queens unclear | `src/rig/topdown.js` shared TopDownAnt rig; `src/scenes/m03_scenes.js` S33/S34 raft + 3 distinct crowned amber queens (qTargets ±158/0, scale 2.05, workers 1.42 lattice); `src/scenes/m04_scenes.js` S35 uses the same rig. |
| 6 | S36 map + S42 sky soft dark smudges | `src/engine/atmosphere.js` shared `driftingClouds` shaped clouds; `src/art/m03art.js` buildGarden enriched (treelines, fence, climbing plants, branches); applied S33/S36/S37/S40/S42/S43, S35/S36 TopDownAnt raft. |
| 7 | S38 ants cover COFFEE/PRODUCE | `src/scenes/m04_scenes.js` S38 labels drawn after ants on opaque boards 64 px; ant climb 24. |
| 8 | S39 stowaways brown squares | `src/scenes/m04_scenes.js` S39 TopDownAnt grid of 30 on ant rig at scale 1.5. |
| 9 | S46 single crowded line | `src/art/swarm.js` shared `buildSwarm`; S46 four depth layers + `crowdAt()`. |
| 10 | Small labels/subtitles hard to read | `src/engine/type.js` shared MIN_LABEL_PX=56 + 360 px/1080p rules; `src/engine/draw.js` drawText clamps + records labels; shared `drawPlate`/`drawChip` in `src/engine/draw_base.js`; `clampFont` wrappers in `src/art/maps.js`, `src/art/m02maps.js`, `src/art/m03art.js`; used by m02_map.js, m02_side.js, m03_scenes.js. |
| 11 | 1:58–2:12 S22–S25 and 3:28–3:50 S41–S43 mostly empty sky/tiny ants | `src/scenes/m02_side.js` S22 closer + enriched pavement; `src/art/m03art.js` enriched garden + closer cameras S23–S25/S41–S43 in `src/scenes/m03_scenes.js`, `src/scenes/m04_scenes.js`. |
| 12 | S25 crossed-out 30-mile border unclear | `src/scenes/m03_scenes.js` S25 clear measuring tape between stakes + bold amber X + chips; S25 scuffle/mound ants respaced to 3 depth rows (28 gap) and 130 pitch so the crowd audit passes. |
| Hand-off | Picture ends before narration tail 240.0–241.7 s (narration ends 241.29 s) | `src/art/swarm.js` shared swarm used by M04 S46 and M05 S47; `src/scenes/m05_scenes.js` S47 draws the swarm at absolute 240.0–241.42 s, cross-dissolves to the chart 241.42–241.72 s, chart plate from 241.85 s; `crowdAt` returns [] outside 240–241.72. |

### New regression checks (`src/qa_fixchecks.js`, wired into `src/qa.js`, tests `tests/fixchecks.test.mjs`)

- `partialBlackBand`: camera-move ranges sampled at 2 fps; fails on a dark bottom/top band when the frame centre is real picture (full-black not counted as partial).
- `crowdLayout`: geometric `crowdAt()` audit — min pitch inside each depth row and ROW_MIN_GAP=24 between sharing rows; pixel dark-blob helper kept for synthetic tests only.
- `labelSize`: live draw capture of every label — min 56 px design, 10.5 px em at 360 px wide, 56 px at 1080p, 0 violations.
- `emptySky`: flat-sky test on the ranges listed in FIXES item 11 (M02 118–120 s, M03 120–132 s, M04 208–230 s).
- Fix-check ranges use minute-local time (minute start subtracted); fixed in `src/qa_fixchecks.js` during M02.

### New checks result per minute (from `qa/M0x/qa_automated.json`)

| Minute | QA status / issues | partialBlackBand | crowdLayout | labelSize | emptySky |
|---|---|---|---|---|---|
| M01 | AUTOMATED_CHECKS_PASS_REVIEW_PENDING; 1 medium frozen-run 0.37 s (heuristic), no high issues | 11 frames, 0 hits | 3 samples, max 12 workers, 0 hits | 13 labels, min 56 design / 10.5 em@360 / 56@1080p | skipped (no listed range) |
| M02 | pass, issues [] | 35 frames, 0 hits | 9 samples, max 48, 0 hits | 42 labels, min 56 | 2 frames, 0 flagged, worst edgeFraction 0.088 |
| M03 | pass, issues [] | 58 frames, 0 hits | 9 samples, max 14, 0 hits | 44 labels, min 56 | 12 frames, 0 flagged, worst edgeFraction 0.0386 |
| M04 | pass, issues [] | 60 frames, 0 hits | 3 samples, max 33, 0 hits | 51 labels, min 56 | 22 frames, 0 flagged, worst edgeFraction 0.0419 |

### Previews and re-PASS evidence per minute

All fixed-range previews are 1280×720, 30 fps, H.264, audio-free, decode pass; files live in `work/fix_previews/` (build machine, gitignored) and their facts+hashes are inside the matching `review/<M>_proxy.json` (`fixedRangePreviews[]`). Full proxy: `work/proxies/<M>_review_1280x720_30fps.mp4` (build machine). No video was pushed.

#### M01

- Master: `out/M01/M01.mp4`, 111060743 bytes, sha256 `650c725abd9db9349dc6746cd23ddb9196f6d7590b9d7103ec2b83862ff5fb62`.
- Proxy JSON: `review/M01_proxy.json`, 4662 bytes, sha256 `799829e20468e48c083e49224293ff05322eff3e27496d4b8a01415718f89dae`; file name `M01_review_1280x720_30fps.mp4`, proxy mp4 14336383 bytes, sha256 `cf1edfe0c975c3e45023169fc1ec25bc191f0d2f1232662ec27a94a411b4a0f2`, 1280×720, 30/1 fps, 1800 frames, 60 s, audio streams 0, decode pass true, build path `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M01_review_1280x720_30fps.mp4`, Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`.
- Re-PASS checkpoint: PASS, verified commit `9856341b7be99d5c78b74426efb5d22af46606c1`, QA report `qa/M01/QA_M01.md` sha256 `6181fd879a0999e3f1ef1d528c3c2ff6e3a4a6cc4e3bd89ee9cc702a4080a941`, master hash/bytes in checkpoint match QA.
- Fixed-range preview item 1 (S02 drop dive: extended background, no bottom black band): `M01_01_item1_6.2-10.2s_1280x720_30fps.mp4` 6.2–10.2 s, 1455955 bytes, sha256 `8ce001767155daab32778a862bf43cebaddb38c096312c3f4b76ab9cd278612f`.
- Fixed-range preview item 2 (S06 front line: heap and fighting pairs spaced, no dark blob): `M01_02_item2_22.5-29.9s_1280x720_30fps.mp4` 22.5–29.9 s, 1934053 bytes, sha256 `2e6f4cdac2fcac4dd425a5eb16a3799e9dfad0470a356f5948c0a1fe6f38ef52`.
- Fixed-range preview item 2 (S07 wide front line: spaced pairs and staggered columns): `M01_03_item2_30.1-32.8s_1280x720_30fps.mp4` 30.1–32.8 s, 981950 bytes, sha256 `ef82de0f72cec03c697a573c9ac10af43ed7851d83ac39d9b8aa45708f9229b0`.

#### M02

- Master: `out/M02/M02.mp4`, 131992277 bytes, sha256 `f9d45383cdc9605db2093b8b07611c2c249f57f40f669aabe7823cc5c98617b3`.
- Proxy JSON: `review/M02_proxy.json`, 4648 bytes, sha256 `eb526e1f26c60bd39b826bda85f9f3aad0bb7e6d1d29c557deeff59ae0c3cc28`; file name `M02_review_1280x720_30fps.mp4`, proxy mp4 17409181 bytes, sha256 `aa75fb513c721058c47bcfb6d2d95686245daf3eb776050b3dab495b39613355`, 1280×720, 30/1 fps, 1800 frames, 60 s, audio streams 0, decode pass true, build path `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M02_review_1280x720_30fps.mp4`, Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`.
- Re-PASS checkpoint: PASS, verified commit `15596ffdf12c623e48e301a0148e66ad31c8be38`, QA report `qa/M02/QA_M02.md` sha256 `b3aede60917ea0f1368d76a62aa9c8b5255a3a34ea3e66bc29095cc724d32600`, master hash/bytes in checkpoint match QA.
- Fixed-range preview item 3 (S20 braced border rows with safe pitch): `M02_01_item3_102.4-105.4s_1280x720_30fps.mp4` 102.4–105.4 s, 1035072 bytes, sha256 `5ca0aff78e6c52c08e03b37c47c5c89dc85177292106205bfa0cdddef9df99c2`.
- Fixed-range preview item 3 (S21 four staggered depth rows, no overlapping mass): `M02_02_item3_105.6-113.7s_1280x720_30fps.mp4` 105.6–113.7 s, 4177327 bytes, sha256 `397e262e413228f04e34ee348cc577e46fd1871b4113e32e0e117bd5cb538680`.
- Fixed-range preview item 3 (S22 closer day-later line and staggered pile): `M02_03_item3_113.9-120.0s_1280x720_30fps.mp4` 113.9–119.95 s, 1694900 bytes, sha256 `401084e97969a7d8b2d9c5dadba5da8335a55784444c550144135b912bd819f8`.

#### M03

- Master: `out/M03/M03.mp4`, 102024565 bytes, sha256 `060832212d6f379897f427a50aa53c52359071a8e45c8a6527974f31a424eb31`.
- Proxy JSON: `review/M03_proxy.json`, 7015 bytes, sha256 `e44100a902ef06971e95c937bd1e3462fdcd9cb4f7769f93158f4f0c3ce03c3a`; file name `M03_review_1280x720_30fps.mp4`, proxy mp4 13705920 bytes, sha256 `22e6c146dcf3c5359999c089eb1ac25d223965b562ee8994334f3ea689d6e63f`, 1280×720, 30/1 fps, 1800 frames, 60 s, audio streams 0, decode pass true, build path `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M03_review_1280x720_30fps.mp4`, Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`.
- Re-PASS checkpoint: PASS, verified commit `0a9d38d680867895c5f843fe9350eac11290c01d`, QA report `qa/M03/QA_M03.md` sha256 `eca4d3dbc4edac9017e946f5653066aa0cc0762caac9ce100015582da5ce134d`, master hash/bytes in checkpoint match QA.
- Fixed-range preview item 11 (S23 closer garden framing with fence, planting and treeline): `M03_01_item11_120.1-122.9s_1280x720_30fps.mp4` 120.1–122.9 s, 590453 bytes, sha256 `73cfbf765784be593f1b283986150b2edc5bd4fd3b5925e2b0053a3365286ff4`.
- Fixed-range preview item 11 (S24 closer garden framing, readable workers): `M03_02_item11_123.1-127.9s_1280x720_30fps.mp4` 123.1–127.9 s, 1047351 bytes, sha256 `8716d8f2991d780008027ed79277a817ef10305edd1062b5c5336861cb112ddd`.
- Fixed-range preview item 12 (S25 facing ants with clear crossed-out measuring tape): `M03_03_item12_128.2-133.6s_1280x720_30fps.mp4` 128.2–133.6 s, 1537202 bytes, sha256 `a2ed9cd7a715f6744654f036232911542f62a13a43dfb051b94e5ef2d410abc2`.
- Fixed-range preview item 5 (S33 small raft: top-down ant bodies and shaped clouds): `M03_04_item5_165.1-170.9s_1280x720_30fps.mp4` 165.1–170.9 s, 991701 bytes, sha256 `e6abf1aafcbaf9514d7006e3c9bcc055f4d9017111d04431327f4a32237a8a53`.
- Fixed-range preview item 4 (S34 raft: plate entry, top-down worker raft and distinct queens): `M03_05_item4_171.1-179.9s_1280x720_30fps.mp4` 171.1–179.9 s, 4411607 bytes, sha256 `b0337efc2bf397e12a08f73e43f9d4ff60b79ee6c04d0a674252e5dc9287231e`.

#### M04

- Master: `out/M04/M04.mp4`, 107009034 bytes, sha256 `ebbf16055d359adb4ec9405706263ccf94c5ecfffa82a60cff94a0c84b573c70`.
- Proxy JSON: `review/M04_proxy.json`, 12790 bytes, sha256 `b56be21ca114326a7332a97c19505d6a7cda27f425da62c21a2b52baad01dadf`; file name `M04_review_1280x720_30fps.mp4`, proxy mp4 14521370 bytes, sha256 `cdf1917e57850af3bb04e32f1c56babd44c95d6d885b16ba3f624036f8d24f05`, 1280×720, 30/1 fps, 1800 frames, 60 s, audio streams 0, decode pass true, build path `/workspace/chats/edbb036182061c99e74f92f1/work/proxies/M04_review_1280x720_30fps.mp4`, Drive folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ`.
- Re-PASS checkpoint: PASS, verified commit `568864060e4452c12a08883b674fbea51e25b2f9`, QA report `qa/M04/QA_M04.md` sha256 `b314dbd519facb8060da8b910c26e6095cc586a6b1b556d406eb74ba08f4c59f`, master hash/bytes in checkpoint match QA.
- Fixed-range preview item 5 (S35 raft on the chart: top-down ant rig, distinct queens): `M04_01_item5_180.1-184.2s_1280x720_30fps.mp4` 180.1–184.2 s, 2014761 bytes, sha256 `28ece0cc278816f0503c8fd9884d2e4b367cf98f563938caab19e497f20861d5`.
- Fixed-range preview item 6 (S36 South America chart: shaped clouds replace dark smudges, raft rig): `M04_02_item6_184.4-189.9s_1280x720_30fps.mp4` 184.4–189.9 s, 1120280 bytes, sha256 `654c61ad310daf765d033f5d9ad1b7bd6cdb8650b310fabdc575e99e7edff2ec`.
- Fixed-range preview item 6 (S37 chart: shaped drifting clouds): `M04_03_item6_190.1-195.6s_1280x720_30fps.mp4` 190.1–195.6 s, 975315 bytes, sha256 `6e7c40c5648a19d540b5403a3198831889288736ed98f4a5f8a78e58b0a0e395`.
- Fixed-range preview item 7 (S38 hold: SUGAR/COFFEE/PRODUCE boards clear above workers): `M04_04_item7_195.8-200.9s_1280x720_30fps.mp4` 195.8–200.95 s, 1691784 bytes, sha256 `94a41f5f6b0b6fb886e273fb72ea461be36cd72a1d6322fa5453b1631fc79c5b`.
- Fixed-range preview item 8 (S39 stowaways: shared top-down ant rig in the crate): `M04_05_item8_201.1-205.7s_1280x720_30fps.mp4` 201.1–205.7 s, 2270124 bytes, sha256 `1a2c9d6afabe36986dbef05e4bf210e5aee74dfd7269ed71c8794c50aecab111`.
- Fixed-range preview item 6 (S40 chart: shaped drifting clouds): `M04_06_item6_205.9-210.9s_1280x720_30fps.mp4` 205.9–210.9 s, 869127 bytes, sha256 `0b956491e292e928c3c0d016bda2e805bde13054e527c9bc0ab81c95509af44a`.
- Fixed-range preview item 11 (S41 closer garden framing, readable natives and Argentine ants): `M04_07_item11_211.1-215.9s_1280x720_30fps.mp4` 211.1–215.9 s, 1130226 bytes, sha256 `45a595fb6f5d77f892160cc36c10d171c290afa65ed0154f0182feda18434d49`.
- Fixed-range preview item 11 (S42 closer framing, shaped clouds, richer background): `M04_08_item11_216.1-220.9s_1280x720_30fps.mp4` 216.1–220.9 s, 1201234 bytes, sha256 `a8c3187ffb308324eaf412cf3b41cabf1e8927b4982aa41db87bcdb9c3ddde3c`.
- Fixed-range preview item 11 (S43 closer framing at the meeting point): `M04_09_item11_221.1-226.9s_1280x720_30fps.mp4` 221.1–226.9 s, 1180311 bytes, sha256 `e1775ff857a624bc80109cc80f02d8ce728b702ad169421174d8fa09f6389778`.
- Fixed-range preview item 9 (S46 swarm across four depth layers): `M04_10_item9_236.1-239.9s_1280x720_30fps.mp4` 236.05–239.95 s, 1621520 bytes, sha256 `b8ddc52c24e440968551eb90bb7927e6e3bb7f102fba2793703211a3da7e267b`.

### Tests

- `node --test tests/*.test.mjs`: **47/47 pass**, 0 fail (includes `tests/gate.test.mjs` 23 tests: valid proxy JSON PASS accepted, missing/tampered/wrong-hash refused; `tests/fixchecks.test.mjs` 6 tests; assets, shotkit, detail, others).

### Drive / evidence notes

- No new Drive uploads this turn. `qa/M0x/drive_bundle.json` is the existing historical QA bundle (real ids/links/kinds) reused by the gate; it was not re-uploaded. Proxy mp4s stay on the build machine and are recorded in the proxy JSON with the Drive folder id.
- Audio listening: UNVERIFIED (automated stream/decode checks only; needs a human listen). Visual review is by agent on frames/previews, not human playback.

### Open items

- M05–M07 batch not started (as instructed).
- Latent bug noticed out of scope: `src/scenes/m05_scenes.js` S48 calls `drawText` with the wrong positional signature; it will throw when M05 is rendered and must be fixed before M05 work.
- `qa/M05/STATUS.txt` note updated for the S47 handoff fix; M05 still NOT rendered / NOT PASS.



## RULES v4 phase (2026-12-25) — SUBMITTED FOR APPROVAL

**Supervisor:** Buffy (named on behalf of the owner). **Date:** 2026-12-25. **Decision:** REVIEW PENDING — no approval given; the owner/supervisor must approve before any FIXES-M01-M04 work or any minute render starts.

### What v4 changes (recorded decision)
- **Rules file:** `docs/source/RULES-v4.txt` (verbatim v4, copied into `AGENTS.md` first) is the only binding rules file. `docs/source/RULES.txt` (v2) is kept unchanged as an archive so old M01–M04 checkpoint input hashes stay valid.
- **Asset-first:** the complete 161-asset reusable library for all 16 minutes is built under `src/assets/` before any new shot: 18 characters, 27 actions, 21 props, 20 sets, 12 maps, 26 overlays, 16 effects, 8 cameras, 5 transitions, 8 templates. Inventory `ASSET-LIST.md`; call index `docs/ASSET-INDEX.md`.
- **Tests:** 31 preview sheets (`previews/assets/sheet_<type>_<n>.jpg`, 1600 px wide, 3×2 cells) covering all 161 assets; 40 clips at 1280×720 30 fps H.264 (27 actions, 8 cameras, 5 transitions) in gitignored `work/asset_clips/` with manifest and 8 contact sheets in `previews/assets/clips/`; `tests/assets.test.mjs` renders every asset example and checks metadata, placeholder ban, coverage and clip probes.
- **Shot settings + build system:** every planned shot is a short settings file (`src/shots/planned/M06.js`…`M16.js`, 104 shots S58–S162, frames 18000–56772, continuous 300.0–946.2 s) calling the library; no drawing code in shot files. `node src/shotkit/cli.js check|build|preview|detail --shot S58 | --range S58..S70 | --minute M06` builds/checks/previews a shot or range. Per-shot cache key = shot settings + every called asset's source hash + shared renderer/RULES hash (`work/shot_cache/`, gitignored). `tests/shotkit.test.mjs` proves changed settings re-key only that shot, changed shared asset re-keys dependents, second build renders 0 frames.
- **Parallel workers (measured, `qa/shotkit/workers.json`, range S58–S81, 24 shots, no cache, 3 frames/shot at 1280×720):** 1 worker 8.40–8.55 s; 2 workers 5.36–5.67 s; 4 workers 4.12–4.42 s; all ok with 0 failures. **Fastest safe worker count = 4** (4 vCPU host, capped at min(8, CPU)). Warm cache: 24/24 cached, 0 rendered, ~100 ms.
- **Detail rule (v4 §8):** `src/engine/detail.js` now enforces minimum 60 meaningful fg and 60 bg elements (target 100 each, main subject excluded); QA message updated. Planned-shot check: 104/104 render, 0 errors, 0 detail failures (`tests/detail.test.mjs`, `qa/shotkit/`). Reused M01–M04 sets retain their original designed element counts (some above the 100 target; no filler added).
- **Gate changed to v4 batch rule:** batches M05–M07, M08–M10, M11–M13, M14–M16 in `src/gate.js`. Inside a batch any minute may be worked on (e.g. M06/M07 allowed with only M04 PASS); the next batch unlocks only when every minute of the previous batch has a full PASS checkpoint (same evidence checks as before). M01–M04 keep sequential semantics. Tests: `tests/gate.test.mjs` 19/19 pass (13 existing + 6 new batch tests). Real-repo check `qa/shotkit/gate_v4_check.json`: M05/M06/M07 ALLOWED; M08–M16 REFUSED (missing PASS checkpoints for M05–M07). Gate change reported here for supervisor test/approval before use.
- **Previews / final:** all review previews 1280×720 30 fps; final masters stay 3840×2160 60/1, 56,772 frames; no upscaling or duplicated frames.
- **Privacy (rule 10):** narration lines removed from `docs/shots.csv` (rows keep shot IDs, timings, own descriptions; planned S58–S162 rows added), `src/shots/m01.js` cues, scene comments, `docs/transcript/fact_check_*.md` quotes and `qa/M0*/scene_details.json` cues. No credentials/private audio/transcripts newly committed. No new videos committed: 720p30 clips live in gitignored `work/asset_clips/`.
- **Open conflict reported to supervisor:** the current PASS gate still requires an audio-free `review/<M>_proxy.mp4` committed in the repo; RULES v4 rule 10 forbids adding new videos to the public repo while reuse rights are unconfirmed. Existing `review/M01…M04_proxy.mp4` are untouched. The gate needs a decision (keep committed proxy or accept a local-only proxy record) before any new PASS checkpoint is created.

### Current minute state under v4
| Minute | State |
|---|---|
| M01–M04 | PASS under the old sequential rules; 12 fixes in `FIXES-M01-M04.txt` NOT started (waiting for approval). No minute re-rendered. |
| M05 | Authored (S47–S57), NOT RENDERED, NOT PASS. No checkpoint. |
| M06–M16 | LOCKED for PASS; planned shot settings exist for all 104 shots (S58–S162). No master, QA, proxy or checkpoint. |

### Waiting for supervisor approval
1. Approve the asset library, `ASSET-LIST.md` / `docs/ASSET-INDEX.md`, preview sheets and clips (`previews/assets/`, `work/asset_clips/`).
2. Approve the shot-settings build system and measured worker count (4).
3. Approve the v4 batch gate change (`tests/gate.test.mjs` 19/19).
4. Decide the gate-video vs rule-10 privacy conflict for future PASS checkpoints.
5. Then start FIXES-M01-M04 (all 12 items, preferably inside assets, 720p30 preview of each fixed range), then batches M05–M07, M08–M10, M11–M13, M14–M16.

## Bottom line

| Minute | Range | State | Notes |
|---|---|---|---|
| **M01** | [0, 3600) = 00:00–01:00 | **PASS** (new gate rule) | Master `out/M01/M01.mp4` sha256 `577516ac139740c1007e461fd5c65f9577814fc01c136f0e38d07037888b6c89`, 105,901,366 B, 3600 frames (not re-rendered). Proxy `review/M01_proxy.mp4` (1280×720, 60 fps, no audio, 3,715,551 B, sha256 `11feede98c87e31186d9c51c1db728aebef2e48a4c3856ac5f2b95148be31f1d`). Checkpoint commit `113492c` (evidence commit A `86be7f3`). |
| **M02** | [3600, 7200) = 01:00–02:00 | **PASS** (new gate rule) | Master `out/M02/M02.mp4` sha256 `bb11d0476becb68b11909e150eb02fd8fdcd1473066971a6aa5d51dc482c38f4`, 130,143,799 B, 3600 frames, 60.000 s. Proxy `review/M02_proxy.mp4` (1280×720, 60/1, 0 audio streams, 3,731,978 B, sha256 `219d56b83f499ffa3690b469c77273be3aa7519a4804d40a49ebb622fa5d69ce`). Evidence commit A `3167ecf`; checkpoint + bundle in the following commit B. |
| **M03** | [7200, 10800) = 02:00–03:00 | **PASS** (new gate rule) | Master `out/M03/M03.mp4` sha256 `0d61509aa125e341d95f6a30ec5efedb6e4ec5ff78fd2958888a28a4f29c7b68`, 76,488,111 B, 3600 frames, 60.000 s. Proxy `review/M03_proxy.mp4` (1280×720, 60/1, 0 audio streams, sha256/bytes in `review/M03_proxy.json`). Evidence commit A; checkpoint + bundle in the following commit B. |
| **M04** | [10800, 14400) = 03:00–04:00 | **PASS** (new gate rule) | Master `out/M04/M04.mp4` sha256 `be9b267852f59d72fa6673eb2d6f647f448bf459428f0ee3fd5c085f146dd005`, 85,563,215 B, 3600 frames, 60.000 s. Proxy `review/M04_proxy.mp4` (1280×720, 60/1, 0 audio streams; hash in `review/M04_proxy.json`). Checkpoint commit below. |
| **M05** | [14400, 18000) = 04:00–05:00 | **AUTHORED, NOT RENDERED, NOT PASS** | Scenes S47–S57 in `src/scenes/m05_scenes.js`, registered in `src/shots/m01.js`, rows S47–S57 in `docs/shots.csv`, `qa/M05/scene_details.json` all PASS (v4 min 60/60), motion probe frozen runs `[]`. No master, QA, proxy or checkpoint. Open hand-off fix at 240.0–241.7 s. Under v4 the whole batch M05–M07 is animated together after approval. See `qa/M05/STATUS.txt` and `docs/PROGRESS.md`. |
| M06–M16 | 18000–56,772 | **PLANNED / LOCKED FOR PASS** | 104 planned shot settings S58–S162 in `src/shots/planned/M06.js`…`M16.js` (settings only, not rendered to master). v4 batch gate: M05–M07 allowed once M04 PASS is valid; M08–M16 refused until earlier batches are all PASS (see `qa/shotkit/gate_v4_check.json`). |

## Gate rule change (owner instruction, 2026-12-24 21:03Z)

The Drive connector only accepts platform-staged files capped at 5 MB, so the 4K master can never be
uploaded there. PASS no longer requires a "review MP4 in Drive". `src/gate.js` requires for PASS
(tests `tests/gate.test.mjs` 13/13):

1. Master evidence in `checkpoint.json`: sha256 == `outputHash`, bytes, frames == expected, ffprobe
   video h264/High@5.2/3840×2160/yuv420p/60-1/bt709 + audio AAC 48 kHz stereo, full decode exit 0,
   PTS monotonic, 0 black frames — cross-checked against `qa/<M>/qa_automated.json` and the local master.
2. Audio-free review proxy `review/<M>_proxy.mp4`: < 4,000,000 B, 960×540 or 1280×720, 60/1, expected
   frames, 0 audio streams, sha256 in the checkpoint, re-probed with ffprobe.
3. Drive QA bundle array in the checkpoint: ≥1 qa_report, ≥1 qa_json, ≥1 contact sheet/crop image,
   each with a real Drive id and `https://drive.google.com/...` link containing that id; no video.
4. Written QA report `qa/<M>/QA_<M>.md` (≥ 1000 B), zero open defects, no `videoLink`, reviewers
   recorded, verified commit on the remote branch (`git ls-remote`).

`scripts/make_proxy.js` builds the proxy (2-pass libx264 veryfast, `-an`, stepped bitrate < 3.9 MB);
`scripts/make_checkpoint.py` builds the checkpoint from manifest + QA JSON + proxy JSON + bundle +
QA report. No Drive video link is claimed anywhere; masters stay local.

## M01 finalisation

- Drive QA bundle `qa/M01/drive_bundle.json`: 17 real entries (QA report, qa_automated, scene_details,
  kaggle_bench, bench summary, gate refusal demo, change log CSV, 6 contact sheets, 4 native crops).
- Checkpoint PASS `qa/M01/checkpoint.json`, verifiedCommit `86be7f3`; checkpoint record commit `113492c`.
  Checkpoint + bundle copied to Drive folder Checkpoints `1P4yPGRBhHMBBCor7qkWf005VjRdpeu41`.

## M02 (PASS)

Shots S13 60.00–61.75 (S12 encounter continues), S14 61.75–68.50 territory block map + illustrative
front line + 30 one-mile ticks, S15 68.50–74.00 two columns around the invisible line, S16 74.00–81.00
no man's land with falling workers, S17 81.00–91.00 survey transect + estimate counter → 30,000,000,
S18 91.00–93.00 borders never move (morning→evening), S19 93.00–102.30 generic war map push (tiles
flip amber), S20 102.30–105.50 two arrows clash, S21 105.50–113.80 endless reinforcements +
year timeline + permanent stalemate, S22 113.80–120.00 meat grinder, yesterday→today.

- Detail counts: S13 109/217, S14 125/257, S15 153/217, S16 179/217, S17 118/151, S18 127/217,
  S19 100/170, S20 133/217, S21 176/217, S22 181/217.
- Render 21:29–21:43Z (817 s, fpsSustained 4.405; chunks 177/138/152/270 s).
- QA (re-run after tool fix): `AUTOMATED_CHECKS_PASS_REVIEW_PENDING`, issues [], frozenRuns [],
  unexpectedJumps [], 6 jumps all on intentional cuts (local frames 105, 510, 1260, 1860, 1980,
  2538 = 61.75, 68.50, 81.00, 91.00, 93.00, 102.30 s), 0 black frames, 30 boundary frames, 6 contact
  sheets, 4 native 4K crops (S14, S17, S19, S22), `QA_M02.md`.
- Defects found/fixed: S17 counter ghost/hairline; S19/S20 flags hidden under tiles; map footers at
  frame edge; S14 frozen runs (camera plateau + eased draw) → continuous push + linear draw-on;
  `src/qa.js` used absolute frames for minute-local cuts and boundary seeks → fixed to minute-local
  (this is why the first M02 QA listed the 6 cuts as unexpected and wrote 0 boundary frames);
  `make_checkpoint.py` Drive bundle unwrap (earlier commit).
- Drive QA bundle `qa/M02/drive_bundle.json`: 16 real entries (QA report → Google Doc, 2 JSON,
  6 contact sheets, 4 crops, 3 boundary frames). No video uploaded.
- Checkpoint `qa/M02/checkpoint.json` PASS, verifiedCommit `3167ecf57f7336834c6dfb1462f203b6db8d6f9f`,
  videoLink null, openDefects 0. Gate demo `qa/M02/gate_allow_demo.txt` → M03 allowed.

## M03 (PASS)

Master `out/M03/M03.mp4` sha256 `0d61509a…c7b68`, 76,488,111 B, 3600 frames; proxy `review/M03_proxy.mp4` 3,761,129 B sha256 `aee410f9…c8b5`; evidence commit `4679328`; checkpoint `41cd448`; QA `qa/M03/QA_M03.md`; 16-entry Drive bundle; defects M3-D1…D7 fixed (see QA_M03.md); gate demo `qa/M03/gate_allow_demo.txt` → M04 allowed.

## M04 (PASS)

Shots [10800, 14400): S35 10800–11060 raft continuation (S34 builder at absolute time) + chip "turned off their aggression towards their own kind"; S36 11060–11400 illustrative basin flood + raft (SA chart); S37 11400–11744 late-1800s sailing trade route chart; S38 11744–12060 cargo hold with SUGAR/COFFEE/PRODUCE crates + 8 workers; S39 12060–12348 open crate with 30 stowaways, then sealed; S40 12348–12660 four destinations flagged (California, Europe, Japan, South Africa); S41 12660–12960 dry sunny garden, one worker; S42 12960–13260 food pile, 3 native ants vs 2 Argentine workers; S43 13260–13620 two workers meet without fighting; S44 13620–13920 12 nests / 24 trails / 30 workers in one supercolony boundary; S45 13920–14160 queen chamber (8 queens, 6 nurses, 50 eggs, 18 larvae); S46 14160–14400 46-worker swarm marching right (hands to M05).

- Detail counts: S35 225/119, S36 170/120, S37 103/129, S38 109/156, S39 108/156, S40 105/129, S41 137/122, S42 145/122, S43 106/122, S44 184/122, S45 103/111, S46 163/122.
- New sources: `src/art/m04art.js` (buildTradeMap, buildHold), `src/scenes/m04_scenes.js` (S35–S46), `m03_scenes` exports helpers, registry M04 in `src/shots/m01.js`.
- Preview fixes: S38 stencil labels blank on layer → drawn live via drawText; S40 California chip overlapped plate → moved; S38 workers clumped → spread. Details fixes: added real drawn families to S37/S38/S39/S40/S45 to clear 100/100.
- Motion: model probe frozen runs []; every camera linear over its full shot.
- First native render 23:03:26 found a 0.42 s frozen window in S42 (220.28–220.68 s); added drifting cloud shadows to S42, re-rendered only chunk 3 (12600–13500) with verified reuse of chunks 1, 2 and 4, re-muxed 23:12:22.
- QA of final master: `AUTOMATED_CHECKS_PASS_REVIEW_PENDING`, issues [], frozenRuns [], 0 black frames, PTS monotonic, 36 boundary frames (see `qa/M04/qa_automated.json`, `qa/M04/QA_M04.md`).
- Drive QA bundle `qa/M04/drive_bundle.json`: 16 real entries. No video uploaded.
- Checkpoint `qa/M04/checkpoint.json` PASS, verifiedCommit bb37b82674cd49986f4fea265671dd602479a892, videoLink null, openDefects 0. Gate demo `qa/M04/gate_allow_demo.txt` → M05 allowed.

## What exists

- **RULES v4 asset library**: `src/assets/` (registry, layers cache, characters, actions, props, sets, maps, overlays, effects, camera+transitions, templates), `ASSET-LIST.md`, `docs/ASSET-INDEX.md`, `previews/assets/` (31 sheets + 8 clip contact sheets), `scripts/asset_sheets.js`, `scripts/asset_clips.js`, `scripts/build_asset_list.js`.
- **Shot build system**: `src/shotkit/` (`plan.js`, `cache.js`, `render.js`, `worker.js`, `cli.js`), `src/shots/planned/M06.js`–`M16.js`, `scripts/bench_shotkit.js`, `qa/shotkit/workers.json`, `scripts/gate_v4_check.js`. Tests: `tests/assets.test.mjs`, `tests/shotkit.test.mjs`, `tests/detail.test.mjs`, `tests/gate.test.mjs` (19).

- **Renderer**: Node + `@napi-rs/canvas` 0.1.80 → raw RGBA → FFmpeg; 3840×2160, 60 fps, 15 s chunks,
  manifest, concat + AAC mux + faststart. Sources: M01 scenes, `m02_map.js`, `m02_side.js`,
  `m02maps.js`, `m03_scenes.js`, `m03art.js`; registry `src/shots/m01.js` (`shotsForMinute`).
- **QA tool**: `src/qa.js` (ffprobe, full decode, PTS, luma scan, 6 contact sheets, 30 boundary
  frames, scene details; crops are made with ffmpeg crop at 100 %).
- **Docs**: `AGENTS.md`, `README.md`, `docs/STYLE.md`, `docs/shots.csv` (S01–S22 rows),
  `docs/checkpoint_schema.json`, `docs/integration_audit.md`, `docs/transcript/*`.
- **Private (not in repo)**: `private/input/*`, `private/transcript/*`, `out/`, `work/`.

## Measured performance

| Bench | Result |
|---|---|
| Local M01 rerun (older build) | 434.9 s = 8.28 fps |
| Local M02 render (2026-12-24) | 817.3 s = 4.405 fps sustained; 3600–4500 177 s, 4500–5400 138 s, 5400–6300 152 s, 6300–7200 270 s |
| Local M02 QA | ~330 s |
| Local M02 proxy (2-pass) | ~120 s |
| Kaggle T4 CPU path (libx264 veryfast CRF 17, 180 frames) | 7.61 fps; NVENC +4.3 % — CPU path kept |

## Integrations

| Integration | State |
|---|---|
| Google Drive `googledrive_els-rain` | `UPLOAD_FROM_URL` ✓ for text/JSON/images (M01 17 entries, M02 16 entries); binary upload of local files ✗ (5 MB platform cap) — not needed for PASS |
| Kaggle `kaggle_johan-galet` | benchmark kernel complete (`qa/M01/kaggle_bench.json`) |
| GitHub `aj5649169-svg/Animation` | branch `debunker/ant-wars` pushed via connector; remote SHA verified with `git ls-remote`; `main` untouched (`f726a50`) |
| Firecrawl / ElevenLabs | Firecrawl connector off; ElevenLabs auth unavailable → no AI voice swap |
| Gmail / CircleCI / Codemagic | Not touched |

## Git state (public repo — source, docs, QA evidence, silent proxies only)

- `6891312` renderer, S01–S12, docs, gate, tests.
- `2e65647`, `49b3519`, `d719f7c`, `c39815f`, `534b4c7` earlier QA/checkpoint records.
- `86be7f3` — new PASS gate (`src/gate.js`), `review/M01_proxy.mp4`, `scripts/make_proxy.js`,
  `scripts/make_checkpoint.py`, `tests/gate.test.mjs`, updated `qa/M01/QA_M01.md`.
- `113492c` — M01 checkpoint PASS, `qa/M01/drive_bundle.json`, `qa/M01/gate_allow_demo.txt`, `STATUS.md`.
- `3167ecf` — M02 sources (M02 + authored M03), `src/qa.js` local-frame fix, `src/render.js`,
  `qa/M02/*` (QA JSON, scene details, 6 sheets, 30 frames, 4 crops, `QA_M02.md`),
  `review/M02_proxy.mp4/.json`, `docs/shots.csv` S13–S22.
- `cf03296` — M02 checkpoint PASS, `qa/M02/drive_bundle.json`, `qa/M02/gate_allow_demo.txt`, `STATUS.md`.
- 46793289c759096e18da989010bacf2ccdfbc4c9 — M03 sources fix (`src/rig/ant.js`, `src/scenes/m03_scenes.js`), `qa/M03/*` (QA JSON,
  scene details, 6 sheets, 36 frames, 4 crops, `QA_M03.md`), `review/M03_proxy.mp4/.json`,
  `docs/shots.csv` S23–S34, `qa/M02/STATUS.txt`.
- `41cd448` — M03 checkpoint PASS, `qa/M03/drive_bundle.json`, `qa/M03/gate_allow_demo.txt`, `STATUS.md`.
- bb37b82674cd49986f4fea265671dd602479a892 — M04 sources (`src/art/m04art.js`, `src/scenes/m04_scenes.js`, `src/shots/m01.js`, `src/scenes/m03_scenes.js` helper exports), `qa/M04/*` (QA JSON, scene details, 6 sheets, 36 frames, 4 crops, `QA_M04.md`), `review/M04_proxy.mp4/.json`, `docs/shots.csv` S35–S46.
- Next commit (this one) — `qa/M04/checkpoint.json` PASS, `qa/M04/drive_bundle.json`, `qa/M04/gate_allow_demo.txt`, `STATUS.md`.
- PR link (not opened): https://github.com/aj5649169-svg/Animation/pull/new/debunker/ant-wars

## Unverified / limitations

- **Audio listening: UNVERIFIED** for M01 and M02 — automated stream/decode/drift checks only; needs
  a human listen on the private masters (proxies are silent).
- Visual review is by agent on frames/sheets/crops/previews, not human playback.
- Close adaptation and any re-recorded narration remain PRIVATE REVIEW until reuse rights are confirmed.
- Frozen-run heuristic is a 192×108 luma average; documented, not hidden.
- Fact caveats M02: the 30-million-casualties figure is spoken as a researcher estimate and the
  screen labels it "by researchers' estimate / published figures vary"; all maps are labelled
  illustrative. M03: South America map and basin are illustrative; scale bar "approx. 1000 km".
- 2 vCPU workspace: ~8–13 min native render per minute; QA ~5.5 min; no parallel heavy jobs.

## Resume commands

```bash
node work/motion_probe.js M03 7200 10800
node src/render.js minute --minute M03 --audio private/input/narration.mp3 --preset veryfast --crf 17 --chunkSeconds 15
node src/qa.js --minute M03 --file out/M03/M03.mp4 --qaDir qa/M03
node src/render.js details --minute M03
node scripts/make_proxy.js --minute M03
python3 scripts/make_checkpoint.py --minute M03 --commit <commit A SHA> --status PASS \
  --proxy review/M03_proxy.json --drive-bundle qa/M03/drive_bundle.json --qa-report qa/M03/QA_M03.md \
  --audio-reviewer "UNVERIFIED (automated stream/decode checks only; needs a human listen)" \
  --visual-reviewer "agent frame review of rendered master (not human playback)" --defect-json '[]'
node --test tests/gate.test.mjs
```

## Whole-film sweep (2026-12-26 IST, supervisor Buffy) — PASS

- Target: final film `work/final/ant-wars_4k60_final.mp4`, sha256 `48e0778ab894d9a38389fa882607df71cecc49759bb3315aeac48dd5579b11a9`, 1,326,480,087 B, 56,772 frames, 946.2 s. No picture change; film stays off-repo.
- Evidence: `qa/final/FINAL_SWEEP.md`, `qa/final/final_sweep.json`; scripts `scripts/final_sweep_scan.js`, `scripts/final_sweep_report.js`.
- Black: 0 blackdetect runs, 0 luma black frames. Freeze: 120 runs over 0.33 s listed with frame range, seconds, minute and shot; 96 abrupt jumps (94 at shot/minute cuts, 2 internal beat cuts in accepted M01 S03/S11).
- Joins: 15 clean (no duplicate, no black, no flash); 13 hard cuts, 2 intentional continuations (M01->M02, M03->M04).
- Audio: I -16.5 LUFS, LRA 3.9 LU, true peak +0.6 dBFS; 0 silence gaps >1.0 s at -50 dB; last 10 s I -14.4 LUFS, mean -18.8 dB, max 0 dB, end not cut. Narration timeline equals film time at all 15 boundaries; ASR word timestamps span 14/15 boundaries (M05->M06 pause 0.42 s); no word text committed. Audio listening still UNVERIFIED.
- Frame budget: 56,772 packets = 56,772 unique PTS, 0 duplicates, 0 bad steps; no dropped frame at the 15 joins.
- Automated sweep PASS. Open human-only items: sound listen, complete visual review, private owner delivery (not attempted; Drive connector refuses MP4 >5 MB; owner destination decision pending).
- 50/50 tests pass.
