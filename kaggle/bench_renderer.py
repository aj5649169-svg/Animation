# Kaggle benchmark kernel for the ANT WARS renderer.
# Clones the public repo branch, installs the pinned Node dependency, renders the same
# 180-frame native 4K60 range (M01 frames 0-180) twice: CPU path (libx264) and GPU path
# (h264_nvenc), while sampling nvidia-smi. Writes /kaggle/working/kaggle_bench.json.
import json, os, subprocess, threading, time, glob, sys, shutil, urllib.request

OUT = "/kaggle/working/kaggle_bench.json"
REPO = "/kaggle/working/Animation"
result = {"status": "started", "steps": [], "startedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}

def log(*a):
    print("[bench]", *a, flush=True)

def run(cmd, cwd=None, timeout=1500, env=None):
    e = dict(os.environ)
    if env: e.update(env)
    t0 = time.time()
    p = subprocess.run(cmd, cwd=cwd, shell=isinstance(cmd, str), capture_output=True, text=True, timeout=timeout, env=e)
    return {"cmd": cmd if isinstance(cmd, str) else " ".join(cmd), "code": p.returncode,
            "seconds": round(time.time() - t0, 2), "stdout": p.stdout[-4000:], "stderr": p.stderr[-3000:]}

def step(name, cmd, cwd=None, timeout=1500, env=None):
    r = run(cmd, cwd=cwd, timeout=timeout, env=env)
    r["step"] = name
    result["steps"].append(r)
    log(name, "exit", r["code"], r["seconds"], "s")
    if r["code"] != 0:
        log(r["stderr"][-800:])
    return r

def save():
    with open(OUT, "w") as f:
        json.dump(result, f, indent=2)

try:
    # 1. GPU probes
    r = step("nvidia-smi", "nvidia-smi; nvidia-smi --query-gpu=name,driver_version,memory.total,utilization.gpu,utilization.encoder --format=csv")
    result["gpuListing"] = r["stdout"]
    r = step("lscpu", "nproc; free -g | head -2; df -h /kaggle/working | tail -1; ffmpeg -hide_banner -encoders 2>/dev/null | grep -E 'nvenc|libx264'")
    result["env"] = r["stdout"]

    # 2. clone public repo (branch debunker/ant-wars)
    r = step("clone", ["git", "clone", "--branch", "debunker/ant-wars", "--depth", "1", "https://github.com/aj5649169-svg/Animation.git", REPO], timeout=300)
    if r["code"] != 0:
        raise RuntimeError("clone failed")
    r = step("commit", ["git", "rev-parse", "HEAD"], cwd=REPO)
    result["repoCommit"] = r["stdout"].strip()

    # 3. Node.js (use system node if present, else download official tarball)
    node = shutil.which("node")
    if not node:
        r = step("node-download", "curl -fsSL https://nodejs.org/dist/v24.11.0/node-v24.11.0-linux-x64.tar.xz -o /tmp/node.tar.xz && tar -xJf /tmp/node.tar.xz -C /tmp && ls /tmp/node-v24.11.0-linux-x64/bin", timeout=300)
        node_dir = glob.glob("/tmp/node-v24.11.0-linux-x64/bin")[0]
        os.environ["PATH"] = node_dir + ":" + os.environ["PATH"]
    r = step("node-version", "node -v; npm -v")
    result["node"] = r["stdout"].strip()

    # 4. install pinned JS deps
    r = step("npm-ci", "npm ci --no-audit --no-fund", cwd=REPO, timeout=900)
    if r["code"] != 0:
        raise RuntimeError("npm ci failed")

    # 5. CPU path: 180 native 4K60 frames, libx264 veryfast crf 17
    cpu_out = "/kaggle/working/bench_cpu_180.mp4"
    r = step("bench-cpu", ["node", "src/render.js", "range", "--minute", "M01", "--start", "0", "--end", "180",
                           "--out", cpu_out, "--preset", "veryfast", "--crf", "17"], cwd=REPO, timeout=1200)
    # parse the trailing JSON object printed by the CLI
    def parse_json(out):
        i = out.rfind("{\n")
        return json.loads(out[i:]) if i >= 0 else None
    result["cpu"] = parse_json(r["stdout"])
    result["cpuSteps"] = r

    # 6. GPU path: same 180 frames with h264_nvenc while sampling nvidia-smi
    gpu_out = "/kaggle/working/bench_nvenc_180.mp4"
    samples = []
    stop = threading.Event()
    def sampler():
        while not stop.is_set():
            try:
                p = subprocess.run(["nvidia-smi", "--query-gpu=utilization.gpu,utilization.encoder,memory.used",
                                    "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=5)
                line = p.stdout.strip().splitlines()[0]
                parts = [x.strip() for x in line.split(",")]
                samples.append([float(parts[0]), float(parts[1]), float(parts[2])])
            except Exception as ex:
                samples.append([-1, -1, -1])
            time.sleep(0.4)
    th = threading.Thread(target=sampler, daemon=True)
    th.start()
    r = step("bench-nvenc", ["node", "src/render.js", "range", "--minute", "M01", "--start", "0", "--end", "180",
                             "--out", gpu_out, "--encoder", "h264_nvenc", "--preset", "p5", "--crf", "20"], cwd=REPO, timeout=1200)
    stop.set(); th.join(timeout=2)
    result["gpu"] = parse_json(r["stdout"])
    result["gpuSteps"] = r
    if samples:
        result["nvidiaSmiDuringNvenc"] = {
            "samples": len(samples),
            "gpuUtilMax": max(s[0] for s in samples), "gpuUtilAvg": round(sum(s[0] for s in samples) / len(samples), 1),
            "encUtilMax": max(s[1] for s in samples), "encUtilAvg": round(sum(s[1] for s in samples) / len(samples), 1),
            "memUsedMaxMiB": max(s[2] for s in samples),
        }

    # 7. verify the two outputs with ffprobe
    for key, f in [("cpuProbe", cpu_out), ("gpuProbe", gpu_out)]:
        r = step(key, ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                       "stream=codec_name,profile,level,width,height,pix_fmt,r_frame_rate,nb_frames", "-of", "json", f])
        result[key] = r["stdout"]

    result["status"] = "ok"
    save()
    log("DONE ok")
except Exception as ex:
    result["status"] = "error"
    result["error"] = repr(ex)
    save()
    log("ERROR", repr(ex))
    sys.exit(1)
