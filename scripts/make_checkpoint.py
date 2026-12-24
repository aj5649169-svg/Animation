#!/usr/bin/env python3
"""Build qa/<minute>/checkpoint.json from the render manifest, QA report and input hashes.

Usage:
  python3 scripts/make_checkpoint.py --minute M01 --commit <verified-remote-sha> --status BLOCKED \
      --blocking "reason" [--audio-reviewer UNVERIFIED] [--visual-reviewer self-agent] \
      [--evidence-link URL ...] [--video-link URL] [--defect-json '<json>']
The gate (src/gate.js) refuses minute N+1 unless status == PASS, frames match the timeline, every
recorded input hash still matches, the commit exists on the remote and openDefects is empty.
"""
import argparse, hashlib, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INPUTS = {
    "narration.mp3": "private/input/narration.mp3",
    "visual_direction.png": "private/input/visual_direction.png",
    "RULES.txt": "docs/source/RULES.txt",
    "00-START-HERE.txt": "docs/source/00-START-HERE.txt",
    "Freebuff-Launch.txt": "docs/source/Freebuff-Launch.txt",
}
MINUTES = {f"M{i:02d}": [3600 * (i - 1), 3600 * i] for i in range(1, 16)}
MINUTES["M16"] = [54000, 56772]

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--minute", required=True)
    ap.add_argument("--commit", required=True)
    ap.add_argument("--status", required=True, choices=["PASS", "FAIL", "BLOCKED"])
    ap.add_argument("--blocking", default="")
    ap.add_argument("--audio-reviewer", default="UNVERIFIED")
    ap.add_argument("--visual-reviewer", default="")
    ap.add_argument("--evidence-link", action="append", default=[])
    ap.add_argument("--video-link", default=None)
    ap.add_argument("--defect-json", default="[]")
    a = ap.parse_args()

    qa_dir = os.path.join(ROOT, "qa", a.minute)
    manifest_path = os.path.join(ROOT, "out", a.minute, "render_manifest.json")
    manifest = json.load(open(manifest_path))
    final = manifest["final"]
    qa = json.load(open(os.path.join(qa_dir, "qa_automated.json")))
    det = json.load(open(os.path.join(qa_dir, "scene_details.json")))

    # sanity: the manifest and the QA report must describe the same file
    if qa["sha256"] != final["sha256"]:
        sys.exit(f"hash mismatch: QA {qa['sha256']} != manifest {final['sha256']}")
    if qa["bytes"] != final["bytes"]:
        sys.exit("size mismatch between QA report and manifest")

    input_hashes = {}
    for name, rel in INPUTS.items():
        p = os.path.join(ROOT, rel)
        if os.path.exists(p):
            input_hashes[name] = sha256(p)

    cp = {
        "minute": a.minute,
        "status": a.status,
        "frames": MINUTES[a.minute],
        "inputHashes": input_hashes,
        "outputHash": final["sha256"],
        "outputBytes": final["bytes"],
        "outputFile": f"out/{a.minute}/{a.minute}.mp4",
        "videoLink": a.video_link,
        "evidenceLinks": a.evidence_link,
        "sceneCounts": qa.get("sceneDetails", []),
        "reviewers": {"audio": a.audio_reviewer, "visual": a.visual_reviewer},
        "openDefects": json.loads(a.defect_json),
        "verifiedCommit": a.commit,
        "verifiedRemote": "https://github.com/aj5649169-svg/Animation/tree/debunker/ant-wars",
        "verifiedAt": None,
        "qaAutomatedStatus": qa["status"],
    }
    import time
    cp["verifiedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    if a.blocking:
        cp["blockingIssue"] = a.blocking
    with open(os.path.join(qa_dir, "checkpoint.json"), "w") as f:
        json.dump(cp, f, indent=2)
    print(json.dumps({k: cp[k] for k in ["minute", "status", "frames", "outputHash", "outputBytes", "verifiedCommit", "blockingIssue"] if k in cp}, indent=2))

if __name__ == "__main__":
    main()
