# Final assembly — Ant Wars, 16 minutes

- Film (off-repo): `work/final/ant-wars_4k60_final.mp4`
- SHA-256: `48e0778ab894d9a38389fa882607df71cecc49759bb3315aeac48dd5579b11a9`
- Bytes: 1326480087
- Video: 3840×2160, 60/1 fps, 56772 decoded frames, 946.2 s
- Audio: aac, 946.2 s, muxed once from `private/input/narration.mp3` (sha256 `ec2bdcd0fb0edd76326888655119a6529b9097359e257b16212fc261b19741fa`), drift 0 s
- Narration source: owner Drive file `1zkHK0iLffOYPUmPd5QIliJ4DhZL34vvO` (`01 - Swarm Theory - Narration Reference.mp3`, audio/mpeg), 15,812,105 B, MD5 `8c5ed9ad81af7bb46935802ba9f129cd`, sha256 `ec2bdcd0fb0edd76326888655119a6529b9097359e257b16212fc261b19741fa`, mp3 48 kHz stereo, measured duration 946.200 s (container and stream; 90,832,006 decoded samples = 946.1667 s). Read once whole at its original length, no cut, loop or concat. Tail 940.0–946.2 s: mean -20.3 dB, max -2.2 dB (film tail -20.3 / -2.2 dB), so the end is not silent.
- Video stream hash (ffmpeg streamhash sha256, `-map 0:v -c copy`): every minute's PASS master `out/<M>/<M>.mp4` equals the video-only input used for assembly. Values in `assembly_report.json` under `inputs[].masterVideoStreamHash` and `inputs[].videoStreamHash`, all `equal: true` (M01–M16).
- Automated checks: PASS — width_3840=true, fps_60_1=true, frames_56772_decoded=true, duration_946_2=true, audio_present=true, full_decode_clean=true, pts_all_steps_one_sixtieth=true, all_joins_continuous=true, audio_within_one_frame=true
- Join PTS steps (all 15 minute joins): all exactly 1/60 s (packet PTS sorted from decode order to presentation order)
- Contact sheets: contact_00.jpg, contact_01.jpg, contact_02.jpg, contact_03.jpg, contact_04.jpg, contact_05.jpg, contact_ending.jpg
- Audio review: UNVERIFIED (automated stream/decode checks only; needs a human listen)
- Drive QA upload (M05–M16): 48 text/JSON files (QA report, qa_automated, scene_details, checkpoint for each minute) uploaded once in one batch to folder `1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ` with account `googledrive_els-rain`; 0 refusals. Manifest: `qa/final/drive_upload_m05_m16.json`.
