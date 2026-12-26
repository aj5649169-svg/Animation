# Ant Wars — delivery

Public delivery of the finished 16-minute film, under the owner's public-repo delivery authorization of 2026-12-26. The narration MP3 and narration text are not in this repository.

## Watch now — one phone file

- **`ant-wars_phone_720p.mp4`** — the complete film in one file: 1280×720, H.264 High, 30/1 fps, AAC 48 kHz stereo, 946.2 s (video 946.200 s; container 946.218 s from AAC padding), **87,209,370 bytes**, sha256 `cbfdc8566e23c03cd9db7280349661dfd89a4e3926525bcb9330f1b69219fefb`. Decode check: ffmpeg full decode clean; first frame mean luma 91.59 and last frame mean luma 48.15 (neither black).
- Watch page: https://github.com/aj5649169-svg/Animation/blob/debunker/ant-wars/delivery/ant-wars_phone_720p.mp4
- Raw file: https://raw.githubusercontent.com/aj5649169-svg/Animation/debunker/ant-wars/delivery/ant-wars_phone_720p.mp4
- Source: the final film `work/final/ant-wars_4k60_final.mp4`, 1,326,480,087 bytes, sha256 `48e0778ab894d9a38389fa882607df71cecc49759bb3315aeac48dd5579b11a9`, 3840×2160, 60/1 fps, 56,772 frames, 946.2 s, AAC 48 kHz stereo.
- Audio status: verified by stream and loudness checks only; a person has not heard it.

## Known facts (final film)

- 3840×2160, 60/1 fps, constant frame rate, 56,772 frames, 946.2 s.
- Audio: AAC 48 kHz stereo, 946.2 s, one continuous track.
- Film sha256: `48e0778ab894d9a38389fa882607df71cecc49759bb3315aeac48dd5579b11a9`.
- QA evidence: `qa/final/assembly_report.json` and `qa/final/FINAL_SWEEP.md`.
- The 1.3 GB final film itself is not in this repository because GitHub rejects files over 100 MiB.

## 4K minute parts — planned but not published

The planned names are `ant-wars_4k60_M01.mp4` through `ant-wars_4k60_M16.mp4`; they were meant to be byte-identical copies of the 16 assembly masters, in this order. They are not in this repository: the build-machine master files (`out/M01/M01.mp4` … `out/M16/M16.mp4`, and the assembly inputs `out/Mxx/Mxx_video_only.mp4`) are absent from the restored workspace, and the recorded sizes of M01, M02 and M04 exceed GitHub's 100 MiB per-file hard limit. The table below records the expected values from `qa/Mxx/checkpoint.json` and `qa/final/assembly_report.json`; they could not be re-measured on disk.

| # | File | Frames | Frame range | Master bytes (recorded) | Master sha256 (recorded) | Video stream hash (assembly report) |
|---|---|---|---|---|---|---|
| 1 | ant-wars_4k60_M01.mp4 | 0–3599 | [0, 3600) | 111,060,743 | `650c725abd9db9349dc6746cd23ddb9196f6d7590b9d7103ec2b83862ff5fb62` | `8fc1dc124706e878a556a97ede17d87fe356af02a743f5ee5d7458f6a39155fd` |
| 2 | ant-wars_4k60_M02.mp4 | 3600–7199 | [3600, 7200) | 131,992,277 | `f9d45383cdc9605db2093b8b07611c2c249f57f40f669aabe7823cc5c98617b3` | `e51dcc79700514f9a43feec48c9e2bc3b0e7d5fe6ee639264eaf6ebbab15be09` |
| 3 | ant-wars_4k60_M03.mp4 | 7200–10799 | [7200, 10800) | 102,024,565 | `060832212d6f379897f427a50aa53c52359071a8e45c8a6527974f31a424eb31` | `5b9394e941459a4039cbbd2e6577162e906d2bb95feab1704d57e24a6e353c6c` |
| 4 | ant-wars_4k60_M04.mp4 | 10800–14399 | [10800, 14400) | 107,009,034 | `ebbf16055d359adb4ec9405706263ccf94c5ecfffa82a60cff94a0c84b573c70` | `1d2b2ebe8cc14dd6e26c585fa5541fad2fd7eab79e752e0006cd77385207ca3e` |
| 5 | ant-wars_4k60_M05.mp4 | 14400–17999 | [14400, 18000) | 89,553,625 | `fdc817015aa632bb358151b3029c6327a690d03617983aa39aa3e9dcd942a788` | `3547103aaecd04a35106d91fc47d627cfb36fded8ea3f6045f312a81258ec1e7` |
| 6 | ant-wars_4k60_M06.mp4 | 18000–21599 | [18000, 21600) | 60,934,329 | `f14f25b81af484a27efe0ccee3cb84b39b2ac154e64b63d0696fc3c6016a222a` | `81a4ff462e7636dc8190e78f170e630726ee49e56532e9506f44402858b380ed` |
| 7 | ant-wars_4k60_M07.mp4 | 21600–25199 | [21600, 25200) | 98,455,815 | `31e60dffbd5e8bd8f376556c5e59b44168e8fbd4f75f8daa31bfca2db621bb4a` | `ee8ea31ec234bbfe19915cf87901b543dae9053495534a492d2423807242b038` |
| 8 | ant-wars_4k60_M08.mp4 | 25200–28799 | [25200, 28800) | 94,422,398 | `e9bf9e197db6d254a0a15dc8a29de7c852a5d7c4b56ab743feff4e05da6b9344` | `ed0b41ef1f146ab1b6b0a81c7df76a503d8cb5e77c5cfcbd261e7b58cb94d72f` |
| 9 | ant-wars_4k60_M09.mp4 | 28800–32399 | [28800, 32400) | 97,489,985 | `20bf7bd7f7d1fa7e5884a3d0bebb87b8d2be654b52279ed07b91a9ff96b234b3` | `31d8cc19f3fc00562314545c52d9f907d74d362936f2c50161274e61f5e8318b` |
| 10 | ant-wars_4k60_M10.mp4 | 32400–35999 | [32400, 36000) | 71,865,777 | `34f5cb0f0854f7bd5d49354a764c82ab8f8dd202367ff5a8e0d4312d31b8a119` | `556b4f88a4504e8c4981f755b03b33277b15f65f6064ea8aba22c4a8f42c7942` |
| 11 | ant-wars_4k60_M11.mp4 | 36000–39599 | [36000, 39600) | 58,453,619 | `1df10de16b33632eac63f12f7deb11ce91c0c2f9ab69bf14ab85e050cc6cad98` | `ce76173105d826966db7b9b6735dfdaa3e044ed7e023b79294f2562d7b9fed8b` |
| 12 | ant-wars_4k60_M12.mp4 | 39600–43199 | [39600, 43200) | 57,007,290 | `ec46c5cb93f2896bb1e385ac285caf4498e69b08442656c36bda5c954d803c25` | `d53497c67ab23d502457feb163ba168beba20d1252d7c76e6ec09d6973c9a023` |
| 13 | ant-wars_4k60_M13.mp4 | 43200–46799 | [43200, 46800) | 81,150,221 | `aceaf439252df3ed4e772a0cc23ea15c4aa9f1bd7eea3023ca501ddbc745ff69` | `c9f44c03168d556636fbe0cbdc1b754c3cc00f58546616abfa070b9ed258fc04` |
| 14 | ant-wars_4k60_M14.mp4 | 46800–50399 | [46800, 50400) | 48,591,766 | `b98bc1026689f2cadda9d9b904d4a03d9af04c0a361c78666e740f00d185ea81` | `266a8709c2428fb4082e7137392ceec1cc24bc23ebb187145229fa5d97ad6dc4` |
| 15 | ant-wars_4k60_M15.mp4 | 50400–53999 | [50400, 54000) | 63,583,405 | `73c1794f932274199a3b7023d914cfee4290c2771c8b37000d1858199e4a06cf` | `0d3c54748f15388d9aeff1d524f1ebb47df722bfd78884ed485ceea43ee9a4fc` |
| 16 | ant-wars_4k60_M16.mp4 | 54000–56771 | [54000, 56772) | 52,934,327 | `8cb4bf5bd4969fe59a720e17ce61cb920b6b6556b65a90938e617657fa4539ff` | `508400c163201730156b8954328f11bff2c0007fc2e790d06049c7fde7f53a52` |

### Join command (when the 16 parts exist)

```bash
cat > concat_list.txt <<'LIST'
file 'delivery/ant-wars_4k60_M01.mp4'
file 'delivery/ant-wars_4k60_M02.mp4'
file 'delivery/ant-wars_4k60_M03.mp4'
file 'delivery/ant-wars_4k60_M04.mp4'
file 'delivery/ant-wars_4k60_M05.mp4'
file 'delivery/ant-wars_4k60_M06.mp4'
file 'delivery/ant-wars_4k60_M07.mp4'
file 'delivery/ant-wars_4k60_M08.mp4'
file 'delivery/ant-wars_4k60_M09.mp4'
file 'delivery/ant-wars_4k60_M10.mp4'
file 'delivery/ant-wars_4k60_M11.mp4'
file 'delivery/ant-wars_4k60_M12.mp4'
file 'delivery/ant-wars_4k60_M13.mp4'
file 'delivery/ant-wars_4k60_M14.mp4'
file 'delivery/ant-wars_4k60_M15.mp4'
file 'delivery/ant-wars_4k60_M16.mp4'
LIST
ffmpeg -f concat -safe 0 -i concat_list.txt -c copy ant-wars_join.mp4
ffprobe -v error -count_frames -select_streams v:0 \
  -show_entries stream=nb_read_frames,duration -of default=nw=1 ant-wars_join.mp4
```

The join must report **56,772 frames** and **946.2 s**. The final film was assembled from the byte-identical video streams of these 16 minute masters in this order, then the continuous 946.2 s narration track was muxed once as AAC 48 kHz stereo. The narration MP3 is private and is not in this repository.
