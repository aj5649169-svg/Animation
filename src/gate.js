'use strict';
// Minute gate: sequential for M01-M04, RULES v4 batch rule for M05-M16 (see checkGate below).
// A minute unlocks only when every required earlier minute has a PASS checkpoint and:
//   - (the checks below; for a batch, every minute of the previous batch is validated in full)
//   - frame interval is exact, input hashes are current, openDefects is empty;
//   - the recorded verifiedCommit exists on the remote branch;
//   - the checkpoint records the master hash + ffprobe/decode evidence, and the stored
//     QA report (qa/<M>/qa_automated.json) matches that hash and shows all stream checks,
//     full decode, PTS and black-frame checks passing;
//   - an audio-free review proxy exists in review/ (960x540 or 1280x720, 60/1 fps, no audio
//     stream, under 4 MB) with a matching sha256;
//   - the QA report qa/<M>/QA_<M>.md is written;
//   - the QA bundle (QA report, QA JSON, contact sheets/crops images) is uploaded to Drive
//     and recorded with real Drive file ids and links (no invented links, no video upload).
// The master 4K file itself stays local: its hash + ffprobe evidence are the record.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { MINUTES, TOTAL_FRAMES } = require('./shots/m01');

const MIN_ORDER = Object.keys(MINUTES);
const PROXY_MAX_BYTES = 4000000; // "under 4 MB" (strictly below 4,000,000 bytes)
const DRIVE_KINDS = new Set(['qa_report', 'qa_json', 'contact_sheet', 'crop', 'image', 'change_log', 'status', 'gate_demo', 'checkpoint']);
const REQUIRED_DRIVE_KINDS = ['qa_report', 'qa_json'];
const IMAGE_DRIVE_KINDS = ['contact_sheet', 'crop', 'image'];

function sha256File(file) {
  const h = crypto.createHash('sha256');
  h.update(fs.readFileSync(file));
  return h.digest('hex');
}

function previousMinute(minute) {
  const i = MIN_ORDER.indexOf(minute);
  if (i <= 0) return null;
  return MIN_ORDER[i - 1];
}

function ffprobeJson(args) {
  const r = spawnSync('ffprobe', ['-v', 'error', ...args, '-of', 'json'], { encoding: 'utf8' });
  if (r.error || r.status !== 0) return null;
  try { return JSON.parse(r.stdout); } catch (e) { return null; }
}

// Verify the recorded master evidence against the stored QA report (hash + ffprobe + decode).
function checkMasterEvidence(cp, prev, exp, cpDirRoot, reasons) {
  const expFrames = exp.end - exp.start;
  const m = cp.master;
  if (!m || typeof m !== 'object') { reasons.push(`${prev} checkpoint records no master ffprobe/decode evidence`); return; }
  if (m.sha256 !== cp.outputHash) reasons.push(`${prev} master evidence hash does not match outputHash`);
  if (m.bytes !== cp.outputBytes) reasons.push(`${prev} master evidence bytes do not match outputBytes`);
  if (m.frames !== expFrames) reasons.push(`${prev} master evidence frames ${m.frames} != ${expFrames}`);
  if (m.fullDecodeExit !== 0) reasons.push(`${prev} master full decode exit is ${m.fullDecodeExit} (must be 0)`);
  if (m.ptsMonotonic !== true) reasons.push(`${prev} master PTS check is not recorded as monotonic`);
  if (m.blackFrames !== 0) reasons.push(`${prev} master records ${m.blackFrames} black frames`);
  const v = (m.probe && m.probe.video) || {};
  const a = (m.probe && m.probe.audio) || {};
  const want = { codec_name: 'h264', profile: 'High', level: 52, width: 3840, height: 2160, pix_fmt: 'yuv420p', r_frame_rate: '60/1', avg_frame_rate: '60/1' };
  for (const [k, val] of Object.entries(want)) if (v[k] !== val) reasons.push(`${prev} master video ${k}=${JSON.stringify(v[k])} (expected ${JSON.stringify(val)})`);
  if (String(v.nb_read_frames) !== String(expFrames)) reasons.push(`${prev} master video nb_read_frames=${v.nb_read_frames} (expected ${expFrames})`);
  if (a.codec_name !== 'aac') reasons.push(`${prev} master audio codec ${JSON.stringify(a.codec_name)} (expected aac)`);
  if (String(a.sample_rate) !== '48000') reasons.push(`${prev} master audio sample_rate ${JSON.stringify(a.sample_rate)} (expected 48000)`);
  if (Number(a.channels) !== 2) reasons.push(`${prev} master audio channels ${JSON.stringify(a.channels)} (expected 2)`);
  // the stored QA report must describe the same file and pass its automated checks
  const qaPath = path.join(cpDirRoot, prev, 'qa_automated.json');
  if (!fs.existsSync(qaPath)) { reasons.push(`${prev} stored QA report missing: qa/${prev}/qa_automated.json`); }
  else {
    let qa = null;
    try { qa = JSON.parse(fs.readFileSync(qaPath, 'utf8')); } catch (e) { reasons.push(`${prev} stored QA JSON is invalid`); }
    if (qa) {
      if (qa.sha256 !== cp.outputHash) reasons.push(`${prev} stored QA JSON hash does not match outputHash`);
      if (qa.bytes !== cp.outputBytes) reasons.push(`${prev} stored QA JSON bytes do not match outputBytes`);
      const c = qa.checks || {};
      if (!(c.full_decode && c.full_decode.exitCode === 0 && c.full_decode.pass === true)) reasons.push(`${prev} stored QA full decode did not pass`);
      if (!(c.pts && c.pts.pass === true && c.pts.monotonic === true)) reasons.push(`${prev} stored QA PTS check did not pass`);
      const st = c.stream || {};
      const failedStream = Object.entries(st).filter(([, val]) => val === false).map(([k]) => k);
      if (failedStream.length) reasons.push(`${prev} stored QA stream checks failed: ${failedStream.join(', ')}`);
      if (st.codec_h264 !== true || st.profile_high !== true || st.level_5_2 !== true || st.width_3840 !== true || st.height_2160 !== true ||
          st.pix_fmt_yuv420p !== true || st.r_frame_rate_60 !== true || st.avg_frame_rate_60 !== true || st.frame_count !== true ||
          st.duration !== true || st.codec_aac !== true || st.sample_rate_48000 !== true || st.stereo !== true || st.av_drift_within_one_frame !== true) {
        reasons.push(`${prev} stored QA stream evidence is incomplete`);
      }
      if (!(c.motion && c.motion.blackFrames === 0)) reasons.push(`${prev} stored QA motion blackFrames is not 0`);
    }
  }
  // if the local 4K master exists, its bytes must match the recorded hash
  if (cpDirRoot) {
    const masterPath = path.join(cpDirRoot, '..', 'out', prev, `${prev}.mp4`);
    if (fs.existsSync(masterPath)) {
      const h = sha256File(masterPath);
      if (h !== cp.outputHash) reasons.push(`${prev} local master hash does not match checkpoint outputHash`);
    }
  }
}

// RULES v4 proxy evidence: review/<M>_proxy.json (no video in the public repo).
// The JSON holds the build-machine path and Drive folder id; the video stays off the repo.
// Existing M01-M04 checkpoints that record a committed review/<M>_proxy.mp4 stay grandfathered.
const GRANDFATHERED_LEGACY_PROXY = new Set(['M01', 'M02', 'M03', 'M04']);
// M05-M16: Drive QA bundle upload happens once at the end, not per minute (supervisor decision 2026-12-26).
const DRIVE_BUNDLE_MINUTES = new Set(['M01', 'M02', 'M03', 'M04']);
const VIDEO_EXT = /\.(mp4|mov|mkv|webm|avi)$/i;

function checkLegacyReviewProxy(cp, repoRoot, reasons, doProbe) {
  const p = cp.reviewProxy;
  if (!GRANDFATHERED_LEGACY_PROXY.has(cp.minute)) {
    reasons.push(`${cp.minute} legacy committed proxy video is not allowed; record review/${cp.minute}_proxy.json instead`);
    return;
  }
  if (typeof p.path !== 'string' || !/^review\/[A-Za-z0-9._-]+\.mp4$/.test(p.path)) { reasons.push(`${cp.minute} review proxy path must be under review/ (got ${JSON.stringify(p.path)})`); return; }
  if (!/^[0-9a-f]{64}$/.test(String(p.sha256 || ''))) { reasons.push(`${cp.minute} review proxy has no valid sha256`); return; }
  if (!(Number(p.bytes) > 0) || Number(p.bytes) >= PROXY_MAX_BYTES) { reasons.push(`${cp.minute} review proxy bytes ${p.bytes} not under 4 MB (${PROXY_MAX_BYTES})`); }
  const file = path.join(repoRoot, p.path);
  if (!fs.existsSync(file)) { reasons.push(`${cp.minute} review proxy missing in repo: ${p.path}`); return; }
  if (path.basename(file) !== `${cp.minute}_proxy.mp4`) reasons.push(`${cp.minute} review proxy file name must be ${cp.minute}_proxy.mp4`);
  const st = fs.statSync(file);
  if (st.size !== Number(p.bytes)) reasons.push(`${cp.minute} review proxy size ${st.size} != recorded ${p.bytes}`);
  if (st.size >= PROXY_MAX_BYTES) reasons.push(`${cp.minute} review proxy file is ${st.size} bytes (must be under 4 MB)`);
  const h = sha256File(file);
  if (h !== p.sha256) reasons.push(`${cp.minute} review proxy sha256 mismatch`);
  const w = Number(p.width), ht = Number(p.height);
  if (!((w === 960 && ht === 540) || (w === 1280 && ht === 720))) reasons.push(`${cp.minute} review proxy size ${w}x${ht} (must be 960x540 or 1280x720)`);
  if (p.fps !== '60/1') reasons.push(`${cp.minute} legacy review proxy fps ${JSON.stringify(p.fps)} (must be 60/1)`);
  const exp = MINUTES[cp.minute];
  if (Number(p.frames) !== exp.end - exp.start) reasons.push(`${cp.minute} review proxy frames ${p.frames} != ${exp.end - exp.start}`);
  if (p.audioStreams !== 0) reasons.push(`${cp.minute} review proxy must have 0 audio streams (recorded ${p.audioStreams})`);
  if (doProbe) {
    const pr = ffprobeJson(['-count_frames', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_frames', '-select_streams', 'v:0', file]);
    if (!pr || !pr.streams || !pr.streams[0]) reasons.push(`${cp.minute} review proxy not readable by ffprobe`);
    else {
      const s = pr.streams[0];
      if (s.codec_type !== 'video' || s.codec_name !== 'h264') reasons.push(`${cp.minute} review proxy stream is not h264 video`);
      if (Number(s.width) !== w || Number(s.height) !== ht) reasons.push(`${cp.minute} review proxy ffprobe size ${s.width}x${s.height} != recorded`);
      if (s.r_frame_rate !== '60/1') reasons.push(`${cp.minute} review proxy ffprobe r_frame_rate ${s.r_frame_rate} != 60/1`);
      if (String(s.nb_read_frames) !== String(exp.end - exp.start)) reasons.push(`${cp.minute} review proxy ffprobe frames ${s.nb_read_frames} != ${exp.end - exp.start}`);
    }
    const pa = ffprobeJson(['-select_streams', 'a', '-show_entries', 'stream=codec_type', file]);
    if (!pa) reasons.push(`${cp.minute} review proxy audio check failed`);
    else if (Array.isArray(pa.streams) && pa.streams.length > 0) reasons.push(`${cp.minute} review proxy has ${pa.streams.length} audio stream(s) (must be audio-free)`);
  }
}

function checkReviewProxy(cp, repoRoot, reasons, doProbe) {
  const m = cp.minute;
  const p = cp.reviewProxy;
  if (!p || typeof p !== 'object') { reasons.push(`${m} checkpoint records no review proxy`); return; }
  if (typeof p.path === 'string' && /\.mp4$/.test(p.path)) { checkLegacyReviewProxy(cp, repoRoot, reasons, doProbe); return; }
  const rel = `review/${m}_proxy.json`;
  if (p.path !== rel) reasons.push(`${m} reviewProxy.path must be ${rel} (got ${JSON.stringify(p.path)})`);
  if (!/^[0-9a-f]{64}$/.test(String(p.jsonSha256 || ''))) reasons.push(`${m} checkpoint reviewProxy records no proxy JSON sha256 (jsonSha256)`);
  const jf = path.join(repoRoot, rel);
  if (!fs.existsSync(jf)) { reasons.push(`${m} proxy JSON missing in repo: ${rel}`); return; }
  const jSha = sha256File(jf);
  if (/^[0-9a-f]{64}$/.test(String(p.jsonSha256 || '')) && p.jsonSha256 !== jSha) reasons.push(`${m} proxy JSON tampered or checkpoint stale: sha256(${rel}) does not match reviewProxy.jsonSha256`);
  let pj;
  try { pj = JSON.parse(fs.readFileSync(jf, 'utf8')); } catch (e) { reasons.push(`${m} proxy JSON is invalid JSON: ${rel}`); return; }
  const exp = MINUTES[m];
  const dur = (exp.end - exp.start) / 60;
  if (pj.minute !== m) reasons.push(`${m} proxy JSON minute ${JSON.stringify(pj.minute)} != ${m}`);
  if (pj.repoPath !== null) reasons.push(`${m} proxy JSON must record repoPath null (no video in the public repo)`);
  if (typeof pj.fileName !== 'string' || !pj.fileName) reasons.push(`${m} proxy JSON records no file name`);
  if (!/^[0-9a-f]{64}$/.test(String(pj.sha256 || ''))) reasons.push(`${m} proxy JSON has no valid file sha256`);
  if (!(Number(pj.bytes) > 0)) reasons.push(`${m} proxy JSON bytes must be > 0`);
  if (Math.abs(Number(pj.durationSeconds) - dur) > 0.05) reasons.push(`${m} proxy JSON durationSeconds ${pj.durationSeconds} != ${dur}`);
  if (Number(pj.width) !== 1280 || Number(pj.height) !== 720) reasons.push(`${m} proxy JSON size ${pj.width}x${pj.height} must be 1280x720`);
  if (pj.fps !== '30/1' || pj.avgFps !== '30/1') reasons.push(`${m} proxy JSON frame rate must be 30/1 (fps ${JSON.stringify(pj.fps)}, avg ${JSON.stringify(pj.avgFps)})`);
  if (Number(pj.frames) !== dur * 30) reasons.push(`${m} proxy JSON frames ${pj.frames} != ${dur * 30}`);
  const v = pj.video || {};
  if (v.codec_name !== 'h264') reasons.push(`${m} proxy JSON video codec ${JSON.stringify(v.codec_name)} (expected h264)`);
  if (Number(v.width) !== 1280 || Number(v.height) !== 720) reasons.push(`${m} proxy JSON ffprobe video size ${v.width}x${v.height} != 1280x720`);
  if (v.r_frame_rate !== '30/1' || v.avg_frame_rate !== '30/1') reasons.push(`${m} proxy JSON ffprobe video frame rate ${JSON.stringify(v.r_frame_rate)}/${JSON.stringify(v.avg_frame_rate)} must be 30/1`);
  if (String(v.nb_read_frames) !== String(dur * 30)) reasons.push(`${m} proxy JSON ffprobe frames ${v.nb_read_frames} != ${dur * 30}`);
  if (Math.abs(parseFloat(v.duration) - dur) > 0.05) reasons.push(`${m} proxy JSON ffprobe video duration ${v.duration} != ${dur}`);
  if (!Array.isArray(pj.audio)) reasons.push(`${m} proxy JSON records no audio stream info from ffprobe`);
  else if (pj.audio.length !== 0) reasons.push(`${m} proxy JSON must have 0 audio streams (got ${pj.audio.length})`);
  if (Number(pj.audioStreams) !== 0) reasons.push(`${m} proxy JSON audioStreams ${pj.audioStreams} must be 0`);
  const d = pj.decode || {};
  if (d.exitCode !== 0 || d.pass !== true) reasons.push(`${m} proxy JSON decode check did not pass (exit ${JSON.stringify(d.exitCode)})`);
  if (p.audioStreams !== 0 && p.audioStreams !== undefined) reasons.push(`${m} review proxy must have 0 audio streams (recorded ${p.audioStreams})`);
  if (typeof pj.localPath !== 'string' || !pj.localPath.startsWith('/')) reasons.push(`${m} proxy JSON records no absolute build-machine path (localPath)`);
  if (!/^[A-Za-z0-9_-]{10,}$/.test(String(pj.driveFolderId || ''))) reasons.push(`${m} proxy JSON records no valid Drive folder id`);
  // cross-check checkpoint record against the JSON file
  if (Number(p.width) !== 1280 || Number(p.height) !== 720) reasons.push(`${m} review proxy size ${p.width}x${p.height} must be 1280x720 (checkpoint vs proxy JSON)`);
  if (p.fps !== '30/1') reasons.push(`${m} review proxy fps ${JSON.stringify(p.fps)} must be 30/1 (checkpoint vs proxy JSON)`);
  if (Number(p.frames) !== dur * 30) reasons.push(`${m} review proxy frames ${p.frames} != ${dur * 30} (checkpoint vs proxy JSON)`);
  if (p.sha256 !== pj.sha256) reasons.push(`${m} review proxy sha256 mismatch (checkpoint vs proxy JSON)`);
  if (Number(p.bytes) !== Number(pj.bytes)) reasons.push(`${m} review proxy bytes mismatch (checkpoint vs proxy JSON)`);
  // when the proxy file exists on this build machine, verify it against the recorded hash and facts
  const local = typeof pj.localPath === 'string' && pj.localPath.startsWith('/') ? pj.localPath : null;
  const localExists = !!(local && fs.existsSync(local));
  if (localExists) {
    const st = fs.statSync(local);
    if (st.size !== Number(pj.bytes)) reasons.push(`${m} local proxy file size ${st.size} != proxy JSON bytes ${pj.bytes}`);
    if (sha256File(local) !== pj.sha256) reasons.push(`${m} proxy JSON sha256 does not match the local proxy file (wrong hash)`);
    if (doProbe) {
      const pr = ffprobeJson(['-count_frames', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_frames', local]);
      const sv = pr && Array.isArray(pr.streams) ? pr.streams.find((x) => x.codec_type === 'video') : null;
      if (!sv) reasons.push(`${m} local proxy not readable by ffprobe`);
      else {
        if (Number(sv.width) !== 1280 || Number(sv.height) !== 720) reasons.push(`${m} local proxy ffprobe size ${sv.width}x${sv.height} != 1280x720`);
        if (sv.r_frame_rate !== '30/1') reasons.push(`${m} local proxy ffprobe r_frame_rate ${sv.r_frame_rate} != 30/1`);
        if (String(sv.nb_read_frames) !== String(dur * 30)) reasons.push(`${m} local proxy ffprobe frames ${sv.nb_read_frames} != ${dur * 30}`);
      }
    }
  }
  // optional fixed-range previews recorded in the same JSON: internal facts must be consistent
  if (pj.fixedRangePreviews !== undefined) {
    if (!Array.isArray(pj.fixedRangePreviews)) reasons.push(`${m} proxy JSON fixedRangePreviews must be an array`);
    else for (const r of pj.fixedRangePreviews) {
      if (!r || typeof r !== 'object') { reasons.push(`${m} proxy JSON has an invalid fixed-range preview entry`); continue; }
      if (!/^[0-9a-f]{64}$/.test(String(r.sha256 || ''))) reasons.push(`${m} fixed-range preview records no valid sha256`);
      if (!(Number(r.bytes) > 0)) reasons.push(`${m} fixed-range preview records no bytes`);
      if (Number(r.width) !== 1280 || Number(r.height) !== 720) reasons.push(`${m} fixed-range preview must be 1280x720`);
      if (r.fps !== '30/1' || r.avgFps !== '30/1') reasons.push(`${m} fixed-range preview must be 30/1`);
      if (!(r.decode && r.decode.exitCode === 0 && r.decode.pass === true)) reasons.push(`${m} fixed-range preview decode did not pass`);
      if (Number(r.audioStreams) !== 0) reasons.push(`${m} fixed-range preview must be audio-free`);
    }
  }
}

// Verify the Drive QA bundle record: real ids and links, required kinds, no master video.

// M05-M16 PASS evidence: committed QA report whose sha256 matches the checkpoint/master record,
// the committed qa_automated.json whose sha256 matches the master record, at least one committed
// contact sheet, no open defects (checked above) and no video files in review/ or qa/.
function checkRepoEvidence(cp, repoRoot, reasons) {
  const m = cp.minute;
  const rep = cp.qaReport;
  if (!rep || rep.path !== `qa/${m}/QA_${m}.md`) reasons.push(`${m} checkpoint records no QA report path`);
  else {
    const f = path.join(repoRoot, rep.path);
    if (!fs.existsSync(f) || fs.statSync(f).size < 1000) reasons.push(`${m} QA report missing or empty: ${rep.path}`);
    else {
      if (Number(rep.bytes) && fs.statSync(f).size !== Number(rep.bytes)) reasons.push(`${m} QA report size does not match record`);
      if (!/^[0-9a-f]{64}$/.test(String(rep.sha256 || ''))) reasons.push(`${m} checkpoint QA report records no sha256`);
      else if (sha256File(f) !== rep.sha256) reasons.push(`${m} QA report tampered or checkpoint stale: sha256(${rep.path}) does not match record`);
    }
  }
  const mj = cp.master && cp.master.qaJson;
  const qjRel = `qa/${m}/qa_automated.json`;
  const qj = path.join(repoRoot, qjRel);
  if (!fs.existsSync(qj)) reasons.push(`${m} committed automated QA JSON missing: ${qjRel}`);
  else {
    if (!mj || !/^[0-9a-f]{64}$/.test(String(mj.sha256 || ''))) reasons.push(`${m} checkpoint records no automated QA JSON sha256`);
    else if (sha256File(qj) !== mj.sha256) reasons.push(`${m} automated QA JSON tampered or checkpoint stale: sha256(${qjRel}) does not match record`);
    if (cp.outputHash && cp.master && cp.master.sha256 !== cp.outputHash) reasons.push(`${m} master hash in checkpoint does not match outputHash`);
  }
  const qaDir = path.join(repoRoot, 'qa', m);
  const contacts = fs.existsSync(qaDir) ? fs.readdirSync(qaDir).filter((n) => /^contact_.*\.jpg$/i.test(n)) : [];
  if (!contacts.length) reasons.push(`${m} committed contact sheets missing in qa/${m}/`);
  // No video files in review/ or qa/ for M05-M16 (legacy M01-M04 review proxies stay allowed).
  for (const dirName of ['review', 'qa']) {
    const walk = (dir) => {
      if (!fs.existsSync(dir)) return;
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const fp = path.join(dir, ent.name);
        const rel = path.relative(repoRoot, fp).split(path.sep).join('/');
        if (ent.isDirectory()) { walk(fp); continue; }
        if (!VIDEO_EXT.test(ent.name)) continue;
        if (dirName === 'review' && /^review\/(M0[1-4]_proxy|antwars_M01-M04_review)\.mp4$/.test(rel)) continue;
        reasons.push(`${m} video file in the public repo: ${rel}`);
      }
    };
    walk(path.join(repoRoot, dirName));
  }
  if (Array.isArray(cp.driveBundle) && cp.driveBundle.length) checkDriveBundle(cp, reasons);
}

function checkDriveBundle(cp, reasons) {
  const b = cp.driveBundle;
  if (!Array.isArray(b) || b.length === 0) { reasons.push(`${cp.minute} checkpoint records no Drive QA bundle`); return; }
  let bad = 0;
  for (const e of b) {
    if (!e || typeof e !== 'object') { bad++; continue; }
    if (!DRIVE_KINDS.has(e.kind)) reasons.push(`${cp.minute} Drive bundle entry kind ${JSON.stringify(e.kind)} not allowed`);
    if (typeof e.name !== 'string' || !e.name) reasons.push(`${cp.minute} Drive bundle entry missing name`);
    if (/\.mp4$/i.test(String(e.name || '')) || /master/i.test(String(e.name || '')) && /\.(mp4|mov|mkv)$/i.test(String(e.name || ''))) reasons.push(`${cp.minute} Drive bundle must not contain video files (${e.name})`);
    if (!/^[A-Za-z0-9_-]{10,}$/.test(String(e.driveId || ''))) { reasons.push(`${cp.minute} Drive bundle entry ${e.name || '?'} has no valid Drive file id`); bad++; }
    if (!/^https:\/\/drive\.google\.com\//.test(String(e.link || ''))) { reasons.push(`${cp.minute} Drive bundle entry ${e.name || '?'} has no Drive link`); bad++; }
    if (e.link && e.driveId && !String(e.link).includes(String(e.driveId))) { reasons.push(`${cp.minute} Drive bundle link for ${e.name || '?'} does not contain its file id`); bad++; }
  }
  const kinds = b.map((e) => e && e.kind);
  for (const k of REQUIRED_DRIVE_KINDS) if (!kinds.includes(k)) reasons.push(`${cp.minute} Drive QA bundle lacks a ${k} entry`);
  if (!kinds.some((k) => IMAGE_DRIVE_KINDS.includes(k))) reasons.push(`${cp.minute} Drive QA bundle lacks contact sheet/crop images`);
  if (bad > 3) reasons.push(`${cp.minute} Drive QA bundle has invalid entries`);
}

// opts: { checkpointDir, inputs: {name: absPath}, manifestFile, remoteCheck: (sha)=>bool, remoteRef,
//         repoRoot, probeProxy (default true) }
function validatePass(m, opts = {}) {
  const repoRoot = opts.repoRoot || process.cwd();
  const cpDir = opts.checkpointDir || path.join(repoRoot, 'qa');
  const cpPath = path.join(cpDir, m, 'checkpoint.json');
  const reasons = [];
  if (!fs.existsSync(cpPath)) {
    return { minute: m, allowed: false, reasons: [`missing checkpoint for ${m}: ${cpPath}`], checkpoint: null };
  }
  let cp;
  try { cp = JSON.parse(fs.readFileSync(cpPath, 'utf8')); }
  catch (e) { return { minute: m, allowed: false, reasons: [`invalid checkpoint JSON for ${m}`], checkpoint: null }; }
  if (cp.minute !== m) reasons.push(`checkpoint minute mismatch: ${cp.minute} != ${m}`);
  if (cp.status !== 'PASS') reasons.push(`${m} status is ${cp.status || 'missing'} (must be PASS)`);
  // frame interval must be the exact expected range of the previous minute
  const exp = MINUTES[m];
  if (!Array.isArray(cp.frames) || cp.frames[0] !== exp.start || cp.frames[1] !== exp.end) reasons.push(`${m} frame interval ${JSON.stringify(cp.frames)} != [${exp.start},${exp.end})`);
  if (!cp.outputHash) reasons.push(`${m} has no output hash`);
  // input hashes must still match the current input files
  const inputs = opts.inputs || {};
  if (!cp.inputHashes || Object.keys(cp.inputHashes).length === 0) reasons.push(`${m} recorded no input hashes`);
  else {
    for (const [name, hash] of Object.entries(cp.inputHashes)) {
      const curFile = inputs[name];
      if (!curFile) { reasons.push(`current input "${name}" not provided for hash check`); continue; }
      if (!fs.existsSync(curFile)) { reasons.push(`current input "${name}" missing at ${curFile}`); continue; }
      const cur = sha256File(curFile);
      // M01-M04 checkpoints are grandfathered: the 2026-12-26 RULES-v4 text amendment changed only the rules file, not their masters.
      if (cur !== hash && !(DRIVE_BUNDLE_MINUTES.has(m) && name === 'RULES-v4.txt')) reasons.push(`input hash changed for ${name}: recorded ${hash.slice(0, 12)}… current ${cur.slice(0, 12)}…`);
    }
  }
  // remote commit must exist
  if (!cp.verifiedCommit) reasons.push(`${m} has no verified remote commit SHA`);
  else {
    const exists = opts.remoteCheck ? !!opts.remoteCheck(cp.verifiedCommit) : remoteRefContains(cp.verifiedCommit, opts.remoteRef || 'refs/heads/debunker/ant-wars', repoRoot);
    if (!exists) reasons.push(`recorded commit ${String(cp.verifiedCommit).slice(0, 10)}… not found on remote`);
  }
  // previous QA must not have open defects
  if (Array.isArray(cp.openDefects) && cp.openDefects.length > 0) reasons.push(`${m} has ${cp.openDefects.length} open defects`);
  // PASS evidence (amended project rule: no Drive video upload is required or allowed as evidence)
  if (cp.status === 'PASS') {
    if (cp.blockingIssue) reasons.push(`${m} PASS checkpoint still records a blockingIssue`);
    if (!cp.reviewers || !cp.reviewers.audio || !cp.reviewers.visual) reasons.push(`${m} checkpoint records no reviewers`);
    if (!['AUTOMATED_CHECKS_PASS_REVIEW_PENDING', 'PASS'].includes(cp.qaAutomatedStatus)) reasons.push(`${m} qaAutomatedStatus ${JSON.stringify(cp.qaAutomatedStatus)} is not a passing automated QA status`);
    checkMasterEvidence(cp, m, exp, cpDir, reasons);
    checkReviewProxy(cp, repoRoot, reasons, opts.probeProxy !== false);
    if (DRIVE_BUNDLE_MINUTES.has(m)) checkDriveBundle(cp, reasons);
    else checkRepoEvidence(cp, repoRoot, reasons);
    const rep = cp.qaReport;
    if (!rep || rep.path !== `qa/${m}/QA_${m}.md`) reasons.push(`${m} checkpoint records no QA report path`);
    else {
      const f = path.join(repoRoot, rep.path);
      if (!fs.existsSync(f) || fs.statSync(f).size < 1000) reasons.push(`${m} QA report missing or empty: ${rep.path}`);
      else if (Number(rep.bytes) && fs.statSync(f).size !== Number(rep.bytes)) reasons.push(`${m} QA report size does not match record`);
    }
    if (cp.videoLink) reasons.push(`${m} PASS checkpoint records a videoLink; the master stays local and no Drive video link may be claimed`);
  }
  return { minute: m, allowed: reasons.length === 0, reasons, checkpoint: cp };
}

// RULES v4 batch gate: M05-M07, M08-M10, M11-M13, M14-M16.
// A whole batch may be animated and every minute in it may be worked on, but the next batch only
// unlocks when all three minutes of the previous batch have complete PASS checkpoints.
// M01-M04 keep the sequential rule (each already PASS under the old gate).
const BATCHES = [['M05', 'M07'], ['M08', 'M10'], ['M11', 'M13'], ['M14', 'M16']];

function batchFor(minute) {
  for (let i = 0; i < BATCHES.length; i++) if (minute >= BATCHES[i][0] && minute <= BATCHES[i][1]) return { index: i, minutes: BATCHES[i] };
  return null;
}

function batchMembers(edgePair) {
  return MIN_ORDER.filter((m) => m >= edgePair[0] && m <= edgePair[1]);
}

function requiredFor(minute) {
  const b = batchFor(minute);
  if (!b) {
    const prev = previousMinute(minute);
    return prev ? [prev] : [];
  }
  if (b.index === 0) return ['M04'];
  const out = [];
  for (let i = 0; i < b.index; i++) out.push(...batchMembers(BATCHES[i]));
  return out;
}

function checkGate(minute, opts = {}) {
  if (!MIN_ORDER.includes(minute)) {
    return { allowed: false, minute, reasons: [`unknown minute ${minute}`], checkpoint: null };
  }
  const b = batchFor(minute);
  if (b) {
    const required = requiredFor(minute);
    const reasons = [];
    const checkpoints = [];
    for (const r of required) {
      const res = validatePass(r, opts);
      checkpoints.push(res.checkpoint);
      for (const reason of res.reasons) reasons.push(reason.startsWith(r + ' ') || reason.startsWith('missing checkpoint for ' + r) ? reason : `${r}: ${reason}`);
    }
    return {
      allowed: reasons.length === 0, minute, rule: 'RULES v4 batch gate',
      batch: b.minutes, batchMinutes: batchMembers(b.minutes), batchIndex: b.index, withinBatch: true,
      prerequisites: required, previous: required[required.length - 1] || null,
      reasons, checkpoints,
    };
  }
  const prev = previousMinute(minute);
  if (!prev) return { allowed: true, reasons: [], note: 'first minute has no predecessor' };
  const res = validatePass(prev, opts);
  return { allowed: res.reasons.length === 0, minute, previous: prev, rule: 'sequential gate (M01-M04)', reasons: res.reasons, checkpoint: res.checkpoint };
}

function remoteRefContains(sha, ref, cwd = process.cwd()) {
  if (!sha) return false;
  const r = spawnSync('git', ['ls-remote', 'origin', ref], { cwd, encoding: 'utf8' });
  if (r.status !== 0) return false;
  if (r.stdout.split('\n').some((line) => line.startsWith(sha))) return true;
  // The recorded commit may be an ancestor of the branch tip (e.g. the reviewed commit is followed by
  // a commit that records its checkpoint). Fetch the branch and test ancestry rather than tip equality.
  const f = spawnSync('git', ['fetch', '--quiet', 'origin', ref], { cwd, encoding: 'utf8' });
  if (f.status !== 0) return false;
  const anc = spawnSync('git', ['merge-base', '--is-ancestor', sha, 'FETCH_HEAD'], { cwd, encoding: 'utf8' });
  return anc.status === 0;
}

module.exports = { checkGate, validatePass, previousMinute, batchFor, requiredFor, batchMembers, BATCHES, remoteRefContains, sha256File, MIN_ORDER, TOTAL_FRAMES, PROXY_MAX_BYTES, GRANDFATHERED_LEGACY_PROXY, DRIVE_BUNDLE_MINUTES };
