#!/usr/bin/env python3
"""Build qa/<minute>/checkpoint.json from the render manifest, QA report, review proxy,
Drive QA bundle and input hashes.

Usage:
  python3 scripts/make_checkpoint.py --minute M01 --commit <verified-pushed-sha> --status PASS \
      [--proxy review/M01_proxy.json] [--drive-bundle qa/M01/drive_bundle.json] \
      [--audio-reviewer UNVERIFIED] [--visual-reviewer "..."] [--evidence-link URL ...] \
      [--defect-json '[]'] [--blocking ""]
PASS requires: master hash + ffprobe/decode evidence (from the manifest and qa_automated.json),
a review proxy JSON review/<M>_proxy.json (no video in the repo; the proxy stays on the build
machine and in Drive), a written QA report qa/<M>/QA_<M>.md. M01-M04 also require a Drive QA bundle
(real ids/links; no video); for M05-M16 the Drive upload happens once at the end, so
--drive-bundle is optional and the committed QA report, automated JSON and contact
sheets are the evidence. The gate (src/gate.js) enforces all of this.
"""
import argparse, hashlib, json, os, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INPUTS = {
    "narration.mp3": "private/input/narration.mp3",
    "visual_direction.png": "private/input/visual_direction.png",
    "RULES.txt": "docs/source/RULES.txt",
    "RULES-v4.txt": "docs/source/RULES-v4.txt",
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
    ap.add_argument("--proxy", default=None, help="review/<M>_proxy.json (or .mp4) path")
    ap.add_argument("--drive-bundle", default=None, help="JSON list of Drive QA bundle entries")
    ap.add_argument("--qa-report", default=None)
    ap.add_argument("--defect-json", default="[]")
    a = ap.parse_args()

    qa_dir = os.path.join(ROOT, "qa", a.minute)
    manifest = json.load(open(os.path.join(ROOT, "out", a.minute, "render_manifest.json")))
    final = manifest["final"]
    qa = json.load(open(os.path.join(qa_dir, "qa_automated.json")))

    if qa["sha256"] != final["sha256"]:
        sys.exit(f"hash mismatch: QA {qa['sha256']} != manifest {final['sha256']}")
    if qa["bytes"] != final["bytes"]:
        sys.exit("size mismatch between QA report and manifest")

    input_hashes = {}
    for name, rel in INPUTS.items():
        p = os.path.join(ROOT, rel)
        if os.path.exists(p):
            input_hashes[name] = sha256(p)

    fr = MINUTES[a.minute]
    pv, pa = qa["probe"]["video"], qa["probe"]["audio"]
    full_decode = qa["checks"]["full_decode"]
    pts = qa["checks"]["pts"]
    motion = qa["checks"]["motion"]
    master = {
        "sha256": final["sha256"],
        "bytes": final["bytes"],
        "frames": int(pv["nb_read_frames"]),
        "durationSeconds": float(pv["duration"]),
        "probe": {
            "video": {k: pv.get(k) for k in ["codec_name", "profile", "level", "width", "height", "pix_fmt", "r_frame_rate", "avg_frame_rate", "nb_read_frames", "duration", "bit_rate", "color_space", "color_primaries", "color_transfer"]},
            "audio": {k: pa.get(k) for k in ["codec_name", "profile", "sample_rate", "channels", "duration", "bit_rate"]},
        },
        "fullDecodeExit": full_decode["exitCode"],
        "fullDecodePass": full_decode["pass"],
        "ptsMonotonic": pts["monotonic"],
        "ptsPass": pts["pass"],
        "blackFrames": motion["blackFrames"],
        "videoBitrate": int(pv["bit_rate"]),
        "audioBitrate": int(pa["bit_rate"]),
        "avDriftFrames": qa["checks"]["stream"].get("av_drift_frames"),
        "qaJson": {"path": f"qa/{a.minute}/qa_automated.json", "sha256": sha256(os.path.join(qa_dir, "qa_automated.json"))},
        "note": "4K master stays local and private (contains private narration audio); its hash and ffprobe/decode evidence are the record. Proxy evidence is review/<M>_proxy.json; the preview video stays on the build machine and in Drive.",
    }

    review_proxy = None
    proxy_rel = f"review/{a.minute}_proxy.json"
    proxy_arg = a.proxy
    if proxy_arg and proxy_arg.endswith(".mp4"):
        sys.exit("RULES v4: a committed proxy mp4 is no longer accepted; pass review/%s_proxy.json" % a.minute)
    if proxy_arg:
        pp = proxy_arg if os.path.isabs(proxy_arg) else os.path.join(ROOT, proxy_arg)
    else:
        pp = os.path.join(ROOT, proxy_rel)
    if os.path.exists(pp):
        pj = json.load(open(pp))
        jrel = "review/" + os.path.basename(pp)
        errs = []
        if pj.get("minute") != a.minute: errs.append("minute mismatch")
        if pj.get("repoPath") is not None: errs.append("repoPath must be null (no video in the repo)")
        if not pj.get("fileName"): errs.append("fileName missing")
        if not (isinstance(pj.get("sha256"), str) and len(pj["sha256"]) == 64): errs.append("sha256 invalid")
        if not (isinstance(pj.get("bytes"), (int, float)) and pj["bytes"] > 0): errs.append("bytes invalid")
        if int(pj.get("width", 0)) != 1280 or int(pj.get("height", 0)) != 720: errs.append("size must be 1280x720")
        if pj.get("fps") != "30/1" or pj.get("avgFps") != "30/1": errs.append("fps must be 30/1")
        dur = (fr[1] - fr[0]) / 60.0
        if abs(float(pj.get("durationSeconds", -1)) - dur) > 0.05: errs.append("durationSeconds mismatch")
        if int(pj.get("frames", 0)) != dur * 30: errs.append("frames mismatch")
        v = pj.get("video") or {}
        if v.get("codec_name") != "h264" or int(v.get("width", 0)) != 1280 or int(v.get("height", 0)) != 720: errs.append("video ffprobe info invalid")
        if v.get("r_frame_rate") != "30/1" or v.get("avg_frame_rate") != "30/1": errs.append("video ffprobe frame rate invalid")
        if str(v.get("nb_read_frames")) != str(int(dur * 30)): errs.append("video ffprobe frame count invalid")
        if pj.get("audioStreams") != 0 or pj.get("audio") != []: errs.append("audio stream info invalid (must be empty)")
        d = pj.get("decode") or {}
        if d.get("exitCode") != 0 or d.get("pass") is not True: errs.append("decode check did not pass")
        if not (isinstance(pj.get("localPath"), str) and pj["localPath"].startswith("/")): errs.append("localPath must be absolute")
        if not (isinstance(pj.get("driveFolderId"), str) and len(pj["driveFolderId"]) >= 10): errs.append("driveFolderId missing")
        if os.path.exists(pj.get("localPath", "")):
            if os.path.getsize(pj["localPath"]) != pj["bytes"]: errs.append("local proxy bytes mismatch")
            if sha256(pj["localPath"]) != pj["sha256"]: errs.append("local proxy sha256 mismatch (wrong hash)")
        for r in pj.get("fixedRangePreviews", []):
            if int(r.get("width", 0)) != 1280 or int(r.get("height", 0)) != 720 or r.get("fps") != "30/1" or r.get("avgFps") != "30/1": errs.append("fixed-range preview facts invalid: " + str(r.get("label")))
            if not ((r.get("decode") or {}).get("pass") is True and (r.get("decode") or {}).get("exitCode") == 0): errs.append("fixed-range preview decode failed: " + str(r.get("label")))
            if int(r.get("audioStreams", -1)) != 0: errs.append("fixed-range preview must be audio-free")
            if os.path.exists(r.get("localPath", "")):
                if sha256(r["localPath"]) != r.get("sha256") or os.path.getsize(r["localPath"]) != r.get("bytes"): errs.append("fixed-range preview local hash mismatch: " + str(r.get("label")))
        if errs:
            sys.exit("invalid proxy JSON " + jrel + ": " + "; ".join(errs))
        review_proxy = {
            "format": "proxy-json", "path": jrel, "jsonSha256": sha256(pp),
            "fileName": pj["fileName"], "sha256": pj["sha256"], "bytes": pj["bytes"],
            "durationSeconds": pj["durationSeconds"], "width": pj["width"], "height": pj["height"],
            "fps": pj["fps"], "avgFps": pj["avgFps"], "frames": pj["frames"],
            "video": pj["video"], "audio": pj["audio"], "audioStreams": pj["audioStreams"],
            "decode": pj["decode"], "localPath": pj["localPath"],
            "driveFolderId": pj["driveFolderId"], "driveFolderName": pj.get("driveFolderName"),
            "fixedRangePreviews": pj.get("fixedRangePreviews", []),
            "note": "RULES v4: proxy evidence JSON committed; the audio-free 1280x720 30 fps preview stays on the build machine and in Drive, never in the public repo.",
        }

    drive_bundle = []
    drive_bundle_meta = None
    if a.drive_bundle:
        bp = a.drive_bundle if os.path.isabs(a.drive_bundle) else os.path.join(ROOT, a.drive_bundle)
        loaded = json.load(open(bp))
        drive_bundle = loaded.get("files", loaded) if isinstance(loaded, dict) else loaded
        drive_bundle_meta = loaded if isinstance(loaded, dict) else None

    qa_report_path = a.qa_report or f"qa/{a.minute}/QA_{a.minute}.md"
    qr = os.path.join(ROOT, qa_report_path)
    qa_report = {"path": qa_report_path, "bytes": os.path.getsize(qr), "sha256": sha256(qr)} if os.path.exists(qr) else None

    cp = {
        "minute": a.minute,
        "status": a.status,
        "frames": fr,
        "inputHashes": input_hashes,
        "outputHash": final["sha256"],
        "outputBytes": final["bytes"],
        "outputFile": f"out/{a.minute}/{a.minute}.mp4",
        "videoLink": None,
        "master": master,
        "reviewProxy": review_proxy,
        "driveBundle": drive_bundle,
        "driveBundleSource": drive_bundle_meta,
        "qaReport": qa_report,
        "evidenceLinks": a.evidence_link,
        "sceneCounts": qa.get("sceneDetails", []),
        "reviewers": {"audio": a.audio_reviewer, "visual": a.visual_reviewer},
        "openDefects": json.loads(a.defect_json),
        "verifiedCommit": a.commit,
        "verifiedRemote": "https://github.com/aj5649169-svg/Animation/tree/debunker/ant-wars",
        "verifiedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "qaAutomatedStatus": qa["status"],
    }
    if a.blocking:
        cp["blockingIssue"] = a.blocking

    if a.status == "PASS":
        missing = []
        if not review_proxy: missing.append("review/<M>_proxy.json proxy evidence (--proxy)")
        if a.minute in ("M01", "M02", "M03", "M04") and not drive_bundle: missing.append("Drive QA bundle (--drive-bundle)")
        if not qa_report: missing.append("QA report file " + qa_report_path)
        if qa.get("status") not in ("AUTOMATED_CHECKS_PASS_REVIEW_PENDING", "PASS"): missing.append("passing automated QA status")
        if missing:
            sys.exit("cannot write PASS checkpoint; missing: " + ", ".join(missing))

    with open(os.path.join(qa_dir, "checkpoint.json"), "w") as f:
        json.dump(cp, f, indent=2)
    print(json.dumps({k: cp[k] for k in ["minute", "status", "frames", "outputHash", "outputBytes", "verifiedCommit"] if k in cp} | {"proxy": review_proxy and review_proxy["path"], "driveEntries": len(drive_bundle), "qaReport": qa_report and qa_report["path"]}, indent=2))

if __name__ == "__main__":
    main()
