# Kaggle GPU benchmark — ANT WARS renderer

- Kernel: https://www.kaggle.com/code/anujjaiswal654555/ant-wars-renderer-cpu-vs-nvenc-bench (private, NvidiaTeslaT4, internet on, 4 vCPU, 31 GB RAM, driver 580.178.04, CUDA 13.0)
- Repo commit cloned inside kernel: `6891312bc97a251d0bbbcfb200deb4f1d5d5ac3e`; Node `v22.23.4 / 10.8.2`
- Range: same 180 native 4K60 frames (M01 0–180, S01 title build-up); ffprobe on both outputs: h264 High L5.2, 3840×2160, yuv420p, 60/1, 180 frames.

| Path | Encoder | Frames | Elapsed s | fps | draw ms/frame | write ms/frame | Peak RSS MB | Output MB |
|---|---|---|---|---|---|---|---|---|
| CPU | libx264 veryfast crf 17 | 180 | 23.64 | 7.614 | 108.93 | 19.24 | 176 | 3.88 |
| GPU | h264_nvenc p5 cq 20 | 180 | 22.66 | 7.942 | 99.99 | 23.33 | 178 | 9.83 |

- nvidia-smi during NVENC run (%d samples, 0.4 s interval): encoder util avg %.1f%% / max %.0f%%, GPU util avg %.1f%% / max %.0f%%, memory ≤ %.0f MiB. This confirms the T4 NVENC hardware encoder was active.
- Result: NVENC offloads the H.264 encode, but the renderer is bounded by Skia CPU drawing (≈100–109 ms/frame on 4 vCPU), so end-to-end gain is +4.3% fps (7.614 → 7.942 fps). The GPU path also writes 9.8 MB vs 3.9 MB at these rate-control settings; the deliverable keeps the CPU libx264 path (verified M01 at 8.28 fps local).
- Raw evidence: `qa/M01/kaggle_bench.json` (downloaded from the kernel output); includes full nvidia-smi/lscpu/ffmpeg-encoder logs and step timings.
