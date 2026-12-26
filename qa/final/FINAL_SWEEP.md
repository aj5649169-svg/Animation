# Final whole-film sweep — Ant Wars (946.2 s, 56,772 frames)

- Film (off-repo): `work/final/ant-wars_4k60_final.mp4`, sha256 `48e0778ab894d9a38389fa882607df71cecc49759bb3315aeac48dd5579b11a9`, 1,326,480,087 B
- Video: 3840×2160, 60/1 fps, 56772 frames, 946.2 s; Audio: aac, 48000 Hz, 2 ch, 946.2 s
- Automated sweep checks: PASS — noBlackdetectRuns=true, noLumaBlackFrames=true, joinsCleanNoDuplicateNoFlash=true, joinsReadAsIntended=true, framesExactly56772=true, uniquePts56772=true, noDroppedFrameAtJoins=true, audioFullyPresent=true, noSilenceOver1s=true, last10sNotSilent=true

## 1. Black and freeze scan

- **Black:** ffmpeg blackdetect runs: 0; luma black frames (mean < 8): 0. PASS: no black run and no black frame in the whole film.
- **Freeze scan:** 56772 frames analyzed at 192×108 gray, same method and thresholds as per-minute QA (mean absolute luma difference < 0.08 for a run of at least 20 frames = 0.33 s). Runs over 0.33 s: **120**. Diff min/median/max: 0/0.156/149.684. Abrupt luma jumps over 28: 96: 94 at shot/minute cuts and 2 internal beat cuts in M01 (frames 762 and 3207).

Every frozen run over 0.33 s, with the minute and shot that own its frames:

| Frames | Seconds | Time (s) | Owning minute and shot (frame overlap) |
|---|---|---|---|
| 2250–2271 | 0.37 | 37.5–37.867 | M01 S09 (2250–2271, 22 fr) |
| 19390–19419 | 0.5 | 323.167–323.667 | M06 S62 (19390–19419, 30 fr) |
| 19436–19465 | 0.5 | 323.933–324.433 | M06 S62 (19436–19465, 30 fr) |
| 19512–19534 | 0.38 | 325.2–325.583 | M06 S62 (19512–19534, 23 fr) |
| 19535–19580 | 0.77 | 325.583–326.35 | M06 S62 (19535–19580, 46 fr) |
| 19581–19603 | 0.38 | 326.35–326.733 | M06 S62 (19581–19603, 23 fr) |
| 19620–19651 | 0.53 | 327–327.533 | M06 S62 (19620–19651, 32 fr) |
| 19673–19715 | 0.72 | 327.883–328.6 | M06 S62 (19673–19715, 43 fr) |
| 19740–19787 | 0.8 | 329–329.8 | M06 S62 (19740–19787, 48 fr) |
| 19800–19919 | 2 | 330–332 | M06 S63 (19800–19919, 120 fr) |
| 19920–20149 | 3.83 | 332–335.833 | M06 S63 (19920–20149, 230 fr) |
| 22230–22319 | 1.5 | 370.5–372 | M07 S70 (22230–22319, 90 fr) |
| 22320–22499 | 3 | 372–375 | M07 S70 (22320–22499, 180 fr) |
| 22500–22549 | 0.83 | 375–375.833 | M07 S70 (22500–22549, 50 fr) |
| 27855–27877 | 0.38 | 464.25–464.633 | M08 S86 (27855–27877, 23 fr) |
| 28157–28183 | 0.45 | 469.283–469.733 | M08 S86 (28157–28183, 27 fr) |
| 30220–30245 | 0.43 | 503.667–504.1 | M09 S92 (30220–30245, 26 fr) |
| 30323–30347 | 0.42 | 505.383–505.8 | M09 S92 (30323–30347, 25 fr) |
| 30378–30398 | 0.35 | 506.3–506.65 | M09 S92 (30378–30398, 21 fr) |
| 30486–30506 | 0.35 | 508.1–508.45 | M09 S92 (30486–30506, 21 fr) |
| 30507–30526 | 0.33 | 508.45–508.783 | M09 S92 (30507–30526, 20 fr) |
| 30579–30599 | 0.35 | 509.65–510 | M09 S92 (30579–30599, 21 fr) |
| 30737–30759 | 0.38 | 512.283–512.667 | M09 S92 (30737–30759, 23 fr) |
| 32573–32593 | 0.35 | 542.883–543.233 | M10 S96 (32573–32593, 21 fr) |
| 32936–32999 | 1.07 | 548.933–550 | M10 S97 (32936–32999, 64 fr) |
| 33000–33055 | 0.93 | 550–550.933 | M10 S97 (33000–33055, 56 fr) |
| 33236–33299 | 1.07 | 553.933–555 | M10 S97 (33236–33299, 64 fr) |
| 34950–35039 | 1.5 | 582.5–584 | M10 S102 (34950–35039, 90 fr) |
| 35040–35099 | 1 | 584–585 | M10 S102 (35040–35099, 60 fr) |
| 35100–35219 | 2 | 585–587 | M10 S102 (35100–35219, 120 fr) |
| 35220–35339 | 2 | 587–589 | M10 S102 (35220–35339, 120 fr) |
| 35340–35379 | 0.67 | 589–589.667 | M10 S102 (35340–35379, 40 fr) |
| 35380–35459 | 1.33 | 589.667–591 | M10 S103 (35380–35459, 80 fr) |
| 35460–35579 | 2 | 591–593 | M10 S103 (35460–35579, 120 fr) |
| 35580–35699 | 2 | 593–595 | M10 S103 (35580–35699, 120 fr) |
| 35700–35729 | 0.5 | 595–595.5 | M10 S103 (35700–35729, 30 fr) |
| 35820–35845 | 0.43 | 597–597.433 | M10 S104 (35820–35845, 26 fr) |
| 36000–36119 | 2 | 600–602 | M11 S105 (36000–36119, 120 fr) |
| 36120–36239 | 2 | 602–604 | M11 S105 (36120–36239, 120 fr) |
| 36240–36299 | 1 | 604–605 | M11 S105 (36240–36299, 60 fr) |
| 36845–36877 | 0.55 | 614.083–614.633 | M11 S107 (36845–36877, 33 fr) |
| 37073–37105 | 0.55 | 617.883–618.433 | M11 S107 (37073–37105, 33 fr) |
| 37157–37185 | 0.48 | 619.283–619.767 | M11 S107 (37157–37185, 29 fr) |
| 38120–38143 | 0.4 | 635.333–635.733 | M11 S110 (38120–38143, 24 fr) |
| 39257–39299 | 0.72 | 654.283–655 | M11 S113 (39257–39299, 43 fr) |
| 39318–39350 | 0.55 | 655.3–655.85 | M11 S113 (39318–39350, 33 fr) |
| 39600–40019 | 7 | 660–667 | M12 S115 (39600–40019, 420 fr) |
| 40647–40666 | 0.33 | 677.45–677.783 | M12 S117 (40647–40666, 20 fr) |
| 40695–40724 | 0.5 | 678.25–678.75 | M12 S117 (40695–40724, 30 fr) |
| 40740–40772 | 0.55 | 679–679.55 | M12 S117 (40740–40772, 33 fr) |
| 40794–40826 | 0.55 | 679.9–680.45 | M12 S117 (40794–40826, 33 fr) |
| 40860–40879 | 0.33 | 681–681.333 | M12 S117 (40860–40879, 20 fr) |
| 41267–41324 | 0.97 | 687.783–688.75 | M12 S119 (41267–41324, 58 fr) |
| 41520–41557 | 0.63 | 692–692.633 | M12 S119 (41520–41557, 38 fr) |
| 41558–41602 | 0.75 | 692.633–693.383 | M12 S120 (41558–41602, 45 fr) |
| 44298–44324 | 0.45 | 738.3–738.75 | M13 S129 (44298–44324, 27 fr) |
| 44610–44699 | 1.5 | 743.5–745 | M13 S130 (44610–44699, 90 fr) |
| 44700–44819 | 2 | 745–747 | M13 S130 (44700–44819, 120 fr) |
| 44820–44939 | 2 | 747–749 | M13 S130 (44820–44939, 120 fr) |
| 44940–44999 | 1 | 749–750 | M13 S131 (44940–44999, 60 fr) |
| 45000–45119 | 2 | 750–752 | M13 S131 (45000–45119, 120 fr) |
| 45120–45269 | 2.5 | 752–754.5 | M13 S131 (45120–45269, 150 fr) |
| 46530–46619 | 1.5 | 775.5–777 | M13 S136 (46530–46619, 90 fr) |
| 46620–46739 | 2 | 777–779 | M13 S136 (46620–46739, 120 fr) |
| 46740–46799 | 1 | 779–780 | M13 S136 (46740–46799, 60 fr) |
| 46800–46919 | 2 | 780–782 | M14 S137 (46800–46919, 120 fr) |
| 46920–47039 | 2 | 782–784 | M14 S137 (46920–47039, 120 fr) |
| 47040–47159 | 2 | 784–786 | M14 S137 (47040–47159, 120 fr) |
| 47160–47219 | 1 | 786–787 | M14 S137 (47160–47219, 60 fr) |
| 47580–47639 | 1 | 793–794 | M14 S139 (47580–47639, 60 fr) |
| 47653–47672 | 0.33 | 794.217–794.55 | M14 S139 (47653–47672, 20 fr) |
| 47673–47699 | 0.45 | 794.55–795 | M14 S139 (47673–47699, 27 fr) |
| 47700–47819 | 2 | 795–797 | M14 S139 (47700–47819, 120 fr) |
| 47820–47879 | 1 | 797–798 | M14 S139 (47820–47879, 60 fr) |
| 47880–47939 | 1 | 798–799 | M14 S140 (47880–47939, 60 fr) |
| 47940–48005 | 1.1 | 799–800.1 | M14 S140 (47940–48005, 66 fr) |
| 48025–48059 | 0.58 | 800.417–801 | M14 S140 (48025–48059, 35 fr) |
| 48060–48179 | 2 | 801–803 | M14 S140 (48060–48179, 120 fr) |
| 48720–48769 | 0.83 | 812–812.833 | M14 S142 (48720–48769, 50 fr) |
| 48806–48839 | 0.57 | 813.433–814 | M14 S142 (48806–48839, 34 fr) |
| 48840–48869 | 0.5 | 814–814.5 | M14 S142 (48840–48869, 30 fr) |
| 48870–48959 | 1.5 | 814.5–816 | M14 S143 (48870–48959, 90 fr) |
| 48960–49079 | 2 | 816–818 | M14 S143 (48960–49079, 120 fr) |
| 49080–49199 | 2 | 818–820 | M14 S143 (49080–49199, 120 fr) |
| 49590–49619 | 0.5 | 826.5–827 | M14 S145 (49590–49619, 30 fr) |
| 49620–49739 | 2 | 827–829 | M14 S145 (49620–49739, 120 fr) |
| 49740–49859 | 2 | 829–831 | M14 S145 (49740–49859, 120 fr) |
| 49860–49889 | 0.5 | 831–831.5 | M14 S145 (49860–49889, 30 fr) |
| 50280–50399 | 2 | 838–840 | M14 S147 (50280–50399, 120 fr) |
| 50940–50999 | 1 | 849–850 | M15 S149 (50940–50999, 60 fr) |
| 51000–51119 | 2 | 850–852 | M15 S149 (51000–51119, 120 fr) |
| 51120–51239 | 2 | 852–854 | M15 S149 (51120–51239, 120 fr) |
| 51240–51299 | 1 | 854–855 | M15 S149 (51240–51299, 60 fr) |
| 51300–51419 | 2 | 855–857 | M15 S149 (51300–51419, 120 fr) |
| 51420–51499 | 1.33 | 857–858.333 | M15 S149 (51420–51499, 80 fr) |
| 51500–51539 | 0.67 | 858.333–859 | M15 S150 (51500–51539, 40 fr) |
| 51540–51659 | 2 | 859–861 | M15 S150 (51540–51659, 120 fr) |
| 51660–51779 | 2 | 861–863 | M15 S150 (51660–51779, 120 fr) |
| 51780–51819 | 0.67 | 863–863.667 | M15 S150 (51780–51819, 40 fr) |
| 51820–51899 | 1.33 | 863.667–865 | M15 S151 (51820–51899, 80 fr) |
| 51900–52199 | 5 | 865–870 | M15 S151 (51900–52199, 300 fr) |
| 52500–52559 | 1 | 875–876 | M15 S153 (52500–52559, 60 fr) |
| 52560–52919 | 6 | 876–882 | M15 S153 (52560–52919, 360 fr) |
| 53077–53099 | 0.38 | 884.617–885 | M15 S154 (53077–53099, 23 fr) |
| 53313–53332 | 0.33 | 888.55–888.883 | M15 S154 (53313–53332, 20 fr) |
| 54500–54599 | 1.67 | 908.333–910 | M16 S158 (54500–54599, 100 fr) |
| 54600–54719 | 2 | 910–912 | M16 S158 (54600–54719, 120 fr) |
| 54720–54839 | 2 | 912–914 | M16 S158 (54720–54839, 120 fr) |
| 54840–54899 | 1 | 914–915 | M16 S158 (54840–54899, 60 fr) |
| 54900–55019 | 2 | 915–917 | M16 S158 (54900–55019, 120 fr) |
| 55860–55901 | 0.7 | 931–931.7 | M16 S161 (55860–55901, 42 fr) |
| 55938–55973 | 0.6 | 932.3–932.9 | M16 S161 (55938–55973, 36 fr) |
| 55983–56039 | 0.95 | 933.05–934 | M16 S161 (55983–56039, 57 fr) |
| 56040–56109 | 1.17 | 934–935.167 | M16 S161 (56040–56109, 70 fr) |
| 56110–56159 | 0.83 | 935.167–936 | M16 S161 (56110–56159, 50 fr) |
| 56160–56189 | 0.5 | 936–936.5 | M16 S161 (56160–56189, 30 fr) |
| 56190–56279 | 1.5 | 936.5–938 | M16 S162 (56190–56279, 90 fr) |
| 56280–56399 | 2 | 938–940 | M16 S162 (56280–56399, 120 fr) |
| 56400–56699 | 5 | 940–945 | M16 S162 (56400–56699, 300 fr) |
| 56700–56771 | 1.2 | 945–946.2 | M16 S162 (56700–56771, 72 fr) |

### Joins: last frame of minute N vs first frame of minute N+1

| Join | Time (s) | Frames | Last→first luma diff | Mean luma last / first (second) | Verdict |
|---|---|---|---|---|---|
| M01->M02 | 60 | 3599→3600 | 0.344 | 100.19 / 100.09 (100.08) | intentional continuation across boundary (M01 S12 to M02 S13, colony-border encounter); frame differs slightly from last frame, no duplicate, no flash |
| M02->M03 | 120 | 7199→7200 | 61.039 | 112.94 / 140.42 (140.43) | hard cut, no duplicate frame, no flash |
| M03->M04 | 180 | 10799→10800 | 0.545 | 50.19 / 50.14 (50.15) | intentional continuation across boundary (M03 S34 to M04 S35, top-down living raft); frame differs slightly from last frame, no duplicate, no flash |
| M04->M05 | 240 | 14399→14400 | 7.019 | 131.62 / 135.85 (135.86) | hard cut, no duplicate frame, no flash |
| M05->M06 | 300 | 17999→18000 | 57.138 | 66.78 / 82.47 (82.52) | hard cut, no duplicate frame, no flash |
| M06->M07 | 360 | 21599→21600 | 15.126 | 150.85 / 155.54 (155.53) | hard cut, no duplicate frame, no flash |
| M07->M08 | 420 | 25199→25200 | 61.527 | 102.33 / 129.98 (129.99) | hard cut, no duplicate frame, no flash |
| M08->M09 | 480 | 28799→28800 | 15.637 | 105.84 / 103.62 (103.63) | hard cut, no duplicate frame, no flash |
| M09->M10 | 540 | 32399→32400 | 43.379 | 91.41 / 55.21 (55.21) | hard cut, no duplicate frame, no flash |
| M10->M11 | 600 | 35999→36000 | 86.919 | 54.93 / 134.79 (134.79) | hard cut, no duplicate frame, no flash |
| M11->M12 | 660 | 39599→39600 | 52.329 | 50.92 / 93.68 (93.68) | hard cut, no duplicate frame, no flash |
| M12->M13 | 720 | 43199→43200 | 3.564 | 100.93 / 100.25 (100.23) | hard cut, no duplicate frame, no flash |
| M13->M14 | 780 | 46799→46800 | 8.236 | 137.93 / 137.63 (137.63) | hard cut, no duplicate frame, no flash |
| M14->M15 | 840 | 50399→50400 | 84.627 | 137.57 / 55.51 (55.51) | hard cut, no duplicate frame, no flash |
| M15->M16 | 900 | 53999→54000 | 60.04 | 52.7 / 103.87 (103.87) | hard cut, no duplicate frame, no flash |

All 15 joins were compared directly (last frame of minute N vs first frame of N+1, and first vs second frame of N+1). No duplicate frame, no black frame, and no flash: the first frame of the next minute has a luma step of 0.05 or less to the following frame. Thirteen joins are hard cuts; M01->M02 and M03->M04 are intentional continuing shots (documented S12->S13 and S34->S35).
Abrupt luma jumps over 28: 96; 94 fall on a shot or minute cut, and 2 are internal beat cuts inside M01 S03 (frame 762, 12.700 s) and M01 S11 (frame 3207, 53.450 s), already recorded in the accepted M01 per-minute QA.

## 2. Audio sweep

- Integrated loudness: **-16.5 LUFS**; loudness range **3.9 LU**; true peak **0.6 dBFS**.
- Silence gaps longer than 1.0 s at -50 dB: **0**.
- Last 10 s (936.2–946.2 s): integrated **-14.4 LUFS**, LRA 5 LU, true peak 0 dBFS; volumedetect mean -18.8 dB, max 0 dB over 961792 samples. The end carries sound and is not cut.
- Integrated true peak is above 0 dBFS; decoded AAC may contain inter-sample overs. Automated measurement only; human listen needed.

### Narration timeline against the 15 minute boundaries

Timeline: measure zero, one continuous narration track from 0 to 946.2 s. At every 60 s boundary the narration time inside the film equals the film time. Flags use private ASR word timestamps (machine, not human-verified); no narration text is committed. A flagged word spans the boundary in the ASR timeline. The audio itself is not cut at the boundary because it is one continuous track.

| Join | Film time (s) | Narration time (s) | Word split flag | Spanning word times (s) | Gap crossing boundary (s) |
|---|---|---|---|---|---|
| M01->M02 | 60.000 | 60.000 | YES | 59.91–60.39 (word #158) | 1.6 |
| M02->M03 | 120.000 | 120.000 | YES | 119.73–120.15 (word #327) | 1.32 |
| M03->M04 | 180.000 | 180.000 | YES | 179.57–180.37 (word #492) | 0.8 |
| M04->M05 | 240.000 | 240.000 | YES | 239.53–240.13 (word #656) | 0.6 |
| M05->M06 | 300.000 | 300.000 | no | none; pause 299.84–300.26 | 0.42 |
| M06->M07 | 360.000 | 360.000 | YES | 359.92–360.28 (word #974) | 0.36 |
| M07->M08 | 420.000 | 420.000 | YES | 419.96–420.2 (word #1142) | 0.76 |
| M08->M09 | 480.000 | 480.000 | YES | 479.62–480.06 (word #1303) | 0.6 |
| M09->M10 | 540.000 | 540.000 | YES | 539.7–540.06 (word #1498) | 0.36 |
| M10->M11 | 600.000 | 600.000 | YES | 599.98–600.4 (word #1660) | 1 |
| M11->M12 | 660.000 | 660.000 | YES | 659.76–660.22 (word #1842) | 0.46 |
| M12->M13 | 720.000 | 720.000 | YES | 719.46–720.34 (word #1990) | 0.88 |
| M13->M14 | 780.000 | 780.000 | YES | 779.86–780.22 (word #2147) | 0.36 |
| M14->M15 | 840.000 | 840.000 | YES | 839.84–840.08 (word #2309) | 0.24 |
| M15->M16 | 900.000 | 900.000 | YES | 899.97–900.43 (word #2462) | 0.46 |

Word-split flags: **14 of 15 joins**. All flagged spans sit inside the continuous single audio track; no audio is cut at a join.

## 3. Frame budget and presentation timestamps

- Packets/frames measured on the final file: **56772** (expected 56772); unique presentation timestamps: **56772**; duplicate PTS: **0**; bad PTS steps: **0**.
- PTS spacing: min 0.016666 s, max 0.016667 s, max deviation from 1/60 s 0.000001 s. First PTS 0 s, last PTS 946.183333 s. Keyframe packets: 505.

| Join | Frame index | Last PTS before (s) | First PTS after (s) | Step (s) | Dropped | Duplicate PTS |
|---|---|---|---|---|---|---|
| M01->M02 | 3600 | 59.983333 | 60 | 0.016667 | no | no |
| M02->M03 | 7200 | 119.983333 | 120 | 0.016667 | no | no |
| M03->M04 | 10800 | 179.983333 | 180 | 0.016667 | no | no |
| M04->M05 | 14400 | 239.983333 | 240 | 0.016667 | no | no |
| M05->M06 | 18000 | 299.983333 | 300 | 0.016667 | no | no |
| M06->M07 | 21600 | 359.983333 | 360 | 0.016667 | no | no |
| M07->M08 | 25200 | 419.983333 | 420 | 0.016667 | no | no |
| M08->M09 | 28800 | 479.983333 | 480 | 0.016667 | no | no |
| M09->M10 | 32400 | 539.983333 | 540 | 0.016667 | no | no |
| M10->M11 | 36000 | 599.983333 | 600 | 0.016667 | no | no |
| M11->M12 | 39600 | 659.983333 | 660 | 0.016667 | no | no |
| M12->M13 | 43200 | 719.983333 | 720 | 0.016667 | no | no |
| M13->M14 | 46800 | 779.983333 | 780 | 0.016667 | no | no |
| M14->M15 | 50400 | 839.983333 | 840 | 0.016667 | no | no |
| M15->M16 | 54000 | 899.983333 | 900 | 0.016667 | no | no |

## 4. Fit to watch

- Automated result: the film passes the whole-film black, freeze, join, audio-format, loudness, silence and frame-budget measurements above. No picture change was made for this sweep.
- **Human sound listen: still open.** Audio remains UNVERIFIED until a person listens. Note the integrated true peak of +0.6 dBFS.
- **Human visual review: still open.** No person has watched the complete film end to end.
- **Private delivery: still open.** The owner delivery did not happen in this turn; the film stays off-repo on the build machine.
