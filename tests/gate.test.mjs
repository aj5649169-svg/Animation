import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { checkGate, validatePass, PROXY_MAX_BYTES } = require('../src/gate.js');

function tmpdir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'gate-test-')); }
function sha(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }

// One real tiny 1280x720 60/1 h264 mp4 with 3600 frames (no audio) for proxy tests (made once).
let FIXTURE_PROXY = null;
function fixtureProxy() {
  if (FIXTURE_PROXY) return FIXTURE_PROXY;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-proxy-fixture-'));
  const file = path.join(dir, 'proxy.mp4');
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=1280x720:r=60', '-frames:v', '3600',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '51', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { encoding: 'utf8' });
  assert.equal(r.status, 0, 'ffmpeg fixture failed: ' + r.stderr);
  FIXTURE_PROXY = file;
  return file;
}


// One real tiny 1280x720 30/1 h264 mp4 with 1800 frames (no audio) for proxy JSON tests (made once).
let FIXTURE_PROXY30 = null;
function fixtureProxy30() {
  if (FIXTURE_PROXY30) return FIXTURE_PROXY30;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-proxy30-fixture-'));
  const file = path.join(dir, 'proxy30.mp4');
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=1280x720:r=30', '-frames:v', '1800',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '51', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { encoding: 'utf8' });
  assert.equal(r.status, 0, 'ffmpeg proxy30 fixture failed: ' + r.stderr);
  FIXTURE_PROXY30 = file;
  return file;
}

// Write a valid RULES v4 review/<M>_proxy.json (no video in the repo). The video lives on the
// build machine at localPath (created here so the gate can verify its hash) and in Drive.
function makeProxyJson(repoRoot, minute, frames, dur, overrides = {}) {
  const reviewDir = path.join(repoRoot, 'review');
  fs.mkdirSync(reviewDir, { recursive: true });
  const localDir = fs.mkdtempSync(path.join(os.tmpdir(), 'proxy-local-'));
  const fileName = `${minute}_review_1280x720_30fps.mp4`;
  const localPath = path.join(localDir, fileName);
  if (dur === 60) fs.copyFileSync(fixtureProxy30(), localPath);
  else fs.writeFileSync(localPath, Buffer.from('virtual review proxy ' + minute + ' ' + frames));
  const bytes = fs.statSync(localPath).size;
  const pj = {
    minute, repoPath: null, fileName, bytes, sha256: sha(localPath),
    durationSeconds: dur, width: 1280, height: 720, fps: '30/1', avgFps: '30/1',
    frames: dur * 30,
    video: { codec_type: 'video', codec_name: 'h264', width: 1280, height: 720, pix_fmt: 'yuv420p', r_frame_rate: '30/1', avg_frame_rate: '30/1', nb_read_frames: String(dur * 30), duration: String(dur) },
    audio: [], audioStreams: 0,
    decode: { cmd: 'ffmpeg -v error -xerror -i FILE -f null -', exitCode: 0, stderr: '', pass: true },
    localPath, driveFolderId: '1CGSI_HZW7Lgwtg_cEA_rwsmktz1TqMyZ', driveFolderName: 'Review',
    fixedRangePreviews: [],
    recordedAt: '2026-12-26T00:00:00Z',
  };
  deepMerge(pj, overrides);
  const jsonPath = path.join(reviewDir, `${minute}_proxy.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(pj, null, 2));
  return { jsonPath, pj, localPath, bytes, sha256: pj.sha256 };
}

// Build a complete, valid PASS checkpoint directory (repoRoot/qa/M01 + repoRoot/review/M01_proxy.json).
function validPass(overrides = {}) {
  const repoRoot = tmpdir();
  const qaDir = path.join(repoRoot, 'qa');
  fs.mkdirSync(path.join(qaDir, 'M01'), { recursive: true });
  fs.mkdirSync(path.join(repoRoot, 'review'), { recursive: true });
  const audio = path.join(repoRoot, 'narration.mp3');
  fs.writeFileSync(audio, 'restored audio bytes');
  const px = makeProxyJson(repoRoot, 'M01', 3600, 60);
  const proxyFile = px.jsonPath;
  const outHash = 'a'.repeat(64);
  const outBytes = 105901366;
  const qa = {
    minute: 'M01', file: 'out/M01/M01.mp4', sha256: outHash, bytes: outBytes, status: 'AUTOMATED_CHECKS_PASS_REVIEW_PENDING',
    checks: {
      stream: { codec_h264: true, profile_high: true, level_5_2: true, width_3840: true, height_2160: true, pix_fmt_yuv420p: true,
        r_frame_rate_60: true, avg_frame_rate_60: true, frame_count: true, duration: true, color_bt709: true, codec_aac: true,
        sample_rate_48000: true, stereo: true, av_drift_frames: 0, av_drift_within_one_frame: true },
      full_decode: { exitCode: 0, stderr: '', pass: true },
      pts: { frames: 3600, monotonic: true, pass: true },
      motion: { blackFrames: 0, framesAnalyzed: 3600 },
    },
    probe: {
      video: { codec_name: 'h264', profile: 'High', level: 52, width: 3840, height: 2160, pix_fmt: 'yuv420p', r_frame_rate: '60/1', avg_frame_rate: '60/1', nb_read_frames: '3600', duration: '60.000000', bit_rate: '13909290', color_space: 'bt709', color_primaries: 'bt709', color_transfer: 'bt709' },
      audio: { codec_name: 'aac', profile: 'LC', sample_rate: '48000', channels: 2, duration: '60.000000', bit_rate: '198989' },
    },
    sceneDetails: [],
  };
  fs.writeFileSync(path.join(qaDir, 'M01', 'qa_automated.json'), JSON.stringify(qa));
  const report = path.join(qaDir, 'M01', 'QA_M01.md');
  fs.writeFileSync(report, '# QA report\n' + 'Measured evidence line.\n'.repeat(80));
  const cp = {
    minute: 'M01', status: 'PASS', frames: [0, 3600], inputHashes: { 'narration.mp3': sha(audio) },
    outputHash: outHash, outputBytes: outBytes, outputFile: 'out/M01/M01.mp4', videoLink: null,
    master: {
      sha256: outHash, bytes: outBytes, frames: 3600, durationSeconds: 60, fullDecodeExit: 0, ptsMonotonic: true, blackFrames: 0,
      probe: { video: qa.probe.video, audio: qa.probe.audio },
      qaJson: { path: 'qa/M01/qa_automated.json', sha256: sha(path.join(qaDir, 'M01', 'qa_automated.json')) },
    },
    reviewProxy: { path: 'review/M01_proxy.json', jsonSha256: sha(proxyFile), sha256: px.sha256, bytes: px.bytes, width: 1280, height: 720, fps: '30/1', frames: 1800, audioStreams: 0 },
    driveBundle: [
      { kind: 'qa_report', name: 'M01_QA_M01.md', driveId: '1ucPLHbObe-Vuub9WU9agLrB-zZ7WtAS2', link: 'https://drive.google.com/file/d/1ucPLHbObe-Vuub9WU9agLrB-zZ7WtAS2/view', mime: 'text/plain' },
      { kind: 'qa_json', name: 'M01_qa_automated.json', driveId: '1AbCdEfGhIjKlMnOpQrStUvWxYz012345', link: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view', mime: 'application/json' },
      { kind: 'contact_sheet', name: 'M01_contact_00_10.jpg', driveId: '1ContactSheetId0123456789', link: 'https://drive.google.com/file/d/1ContactSheetId0123456789/view', mime: 'image/jpeg' },
    ],
    qaReport: { path: 'qa/M01/QA_M01.md', bytes: fs.statSync(report).size },
    reviewers: { audio: 'UNVERIFIED (automated checks only)', visual: 'agent frame review' },
    openDefects: [], verifiedCommit: 'remote-sha-1', verifiedAt: '2026-12-24T21:00:00Z',
    qaAutomatedStatus: 'AUTOMATED_CHECKS_PASS_REVIEW_PENDING',
  };
  deepMerge(cp, overrides);
  fs.writeFileSync(path.join(qaDir, 'M01', 'checkpoint.json'), JSON.stringify(cp, null, 2));
  return { repoRoot, qaDir, audio, cp, proxyFile, proxyLocalPath: px.localPath, outHash, outBytes };
}
function deepMerge(dst, src) {
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) deepMerge(dst[k], v);
    else if (v === undefined) delete dst[k];
    else dst[k] = v;
  }
}
function gate(fx, extra = {}) {
  return checkGate('M02', { repoRoot: fx.repoRoot, checkpointDir: fx.qaDir, inputs: { 'narration.mp3': fx.audio }, remoteCheck: (s) => s === 'remote-sha-1', ...extra });
}
function writeCheckpoint(dir, minute, cp) {
  fs.mkdirSync(path.join(dir, minute), { recursive: true });
  fs.writeFileSync(path.join(dir, minute, 'checkpoint.json'), JSON.stringify(cp, null, 2));
}

test('gate refuses M02 when M01 checkpoint is missing', () => {
  const dir = tmpdir();
  const res = checkGate('M02', { checkpointDir: dir, inputs: {} });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /missing checkpoint/);
});

test('gate refuses M02 when M01 status is not PASS (FAIL / BLOCKED)', () => {
  const dir = tmpdir();
  writeCheckpoint(dir, 'M01', { minute: 'M01', status: 'BLOCKED', frames: [0, 3600], outputHash: 'abc', inputHashes: { narration: 'h' }, verifiedCommit: 'deadbeef', openDefects: [] });
  const res = checkGate('M02', { checkpointDir: dir, inputs: {}, remoteCheck: () => true });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /status is BLOCKED/);
});

test('gate refuses M02 when input hash is stale', () => {
  const fx = validPass({ inputHashes: { 'narration.mp3': 'stale-hash' } });
  const res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /input hash changed/);
});

test('gate refuses M02 when the recorded commit is not on the remote', () => {
  const fx = validPass();
  const res = gate(fx, { remoteCheck: () => false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /not found on remote/);
});

test('gate refuses M02 when M01 has open defects or wrong frame interval', () => {
  const fx = validPass({ frames: [0, 3599], openDefects: [{ id: 1 }] });
  const res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /frame interval/);
  assert.match(res.reasons.join(' '), /open defects/);
});

test('gate unlocks M02 when the PASS evidence is complete (hash + ffprobe + decode, proxy, Drive bundle, QA report)', () => {
  const fx = validPass();
  const res = gate(fx);
  assert.equal(res.allowed, true, res.reasons.join('; '));
  // M01 itself is always allowed (no predecessor)
  assert.equal(checkGate('M01', { checkpointDir: fx.qaDir }).allowed, true);
});

test('gate refuses PASS when master ffprobe/decode evidence is missing or fails', () => {
  let fx = validPass({ master: undefined });
  let res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /no master ffprobe\/decode evidence/);
  fx = validPass({ master: { fullDecodeExit: 1, ptsMonotonic: false, blackFrames: 3 } });
  res = gate(fx);
  assert.equal(res.allowed, false);
  const r = res.reasons.join(' ');
  assert.match(r, /full decode exit is 1/);
  assert.match(r, /PTS check is not recorded as monotonic/);
  assert.match(r, /3 black frames/);
  fx = validPass({ master: { probe: { video: { width: 1920 } } } });
  res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /master video width=1920 \(expected 3840\)/);
});

test('gate refuses PASS when the stored QA report does not match the master hash', () => {
  const fx = validPass();
  const qaPath = path.join(fx.qaDir, 'M01', 'qa_automated.json');
  const qa = JSON.parse(fs.readFileSync(qaPath, 'utf8'));
  qa.sha256 = 'b'.repeat(64);
  fs.writeFileSync(qaPath, JSON.stringify(qa));
  const res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /stored QA JSON hash does not match outputHash/);
});

test('gate refuses PASS when the review proxy JSON is missing, tampered, has audio or is too big', () => {
  let fx = validPass();
  fs.unlinkSync(path.join(fx.repoRoot, 'review', 'M01_proxy.json'));
  let res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /proxy JSON missing in repo/);

  // tampered JSON: file changes after the checkpoint recorded its hash
  fx = validPass();
  fs.appendFileSync(path.join(fx.repoRoot, 'review', 'M01_proxy.json'), '\n');
  res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /proxy JSON tampered/);

  fx = validPass({ reviewProxy: { audioStreams: 1 } });
  res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /must have 0 audio streams/);

  fx = validPass({ reviewProxy: { bytes: PROXY_MAX_BYTES + 1 } });
  res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /bytes mismatch \(checkpoint vs proxy JSON\)/);

  fx = validPass({ reviewProxy: { width: 1920, height: 1080 } });
  res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /must be 1280x720|checkpoint vs proxy JSON/);

  fx = validPass({ reviewProxy: { path: 'qa/M01_proxy.json' } });
  res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /reviewProxy\.path must be review\/M01_proxy\.json/);
});

test('gate accepts a PASS with a valid review/<M>_proxy.json (1280x720 30/1, decode pass, build path + Drive folder id, no video in repo)', () => {
  const fx = validPass();
  assert.equal(fs.existsSync(path.join(fx.repoRoot, 'review', 'M01_proxy.mp4')), false, 'no video may be needed in the repo');
  const res = gate(fx, { probeProxy: false });
  assert.equal(res.allowed, true, res.reasons.join('; '));
});

test('gate refuses PASS when the proxy JSON records a wrong hash for the local proxy file', () => {
  const fx = validPass();
  // change the local file so its bytes no longer match the recorded sha256
  fs.appendFileSync(fx.proxyLocalPath, Buffer.from('tamper'));
  // keep the JSON and checkpoint consistent with each other, but the file hash is wrong
  const jsonPath = path.join(fx.repoRoot, 'review', 'M01_proxy.json');
  const pj = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  pj.bytes = fs.statSync(fx.proxyLocalPath).size;
  fs.writeFileSync(jsonPath, JSON.stringify(pj));
  const cpPath = path.join(fx.qaDir, 'M01', 'checkpoint.json');
  const cp = JSON.parse(fs.readFileSync(cpPath, 'utf8'));
  cp.reviewProxy.jsonSha256 = sha(jsonPath);
  cp.reviewProxy.bytes = pj.bytes;
  fs.writeFileSync(cpPath, JSON.stringify(cp));
  const res = gate(fx, { probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /proxy JSON sha256 does not match the local proxy file \(wrong hash\)/);

  // wrong hash between checkpoint and proxy JSON is also refused
  const fx2 = validPass({ reviewProxy: { sha256: 'c'.repeat(64) } });
  const res2 = gate(fx2, { probeProxy: false });
  assert.equal(res2.allowed, false);
  assert.match(res2.reasons.join(' '), /review proxy sha256 mismatch \(checkpoint vs proxy JSON\)/);
});

test('gate refuses PASS when proxy JSON facts are wrong (frame rate, audio streams, decode, repo path, Drive folder)', () => {
  const cases = [
    [{ avgFps: '60/1' }, /frame rate must be 30\/1/],
    [{ audioStreams: 1, audio: [{ codec_type: 'audio', codec_name: 'aac' }] }, /must have 0 audio streams/],
    [{ decode: { exitCode: 1, stderr: 'error', pass: false } }, /decode check did not pass/],
    [{ repoPath: 'review/M01_proxy.mp4' }, /repoPath null/],
    [{ driveFolderId: '' }, /valid Drive folder id/],
    [{ localPath: 'relative/path.mp4' }, /absolute build-machine path/],
  ];
  for (const [ov, re] of cases) {
    const fx = validPass();
    const jsonPath = path.join(fx.repoRoot, 'review', 'M01_proxy.json');
    const pj = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    deepMerge(pj, ov);
    fs.writeFileSync(jsonPath, JSON.stringify(pj));
    const cpPath = path.join(fx.qaDir, 'M01', 'checkpoint.json');
    const cp = JSON.parse(fs.readFileSync(cpPath, 'utf8'));
    cp.reviewProxy.jsonSha256 = sha(jsonPath);
    fs.writeFileSync(cpPath, JSON.stringify(cp));
    const res = gate(fx, { probeProxy: false });
    assert.equal(res.allowed, false, JSON.stringify(ov));
    assert.match(res.reasons.join(' '), re, JSON.stringify(ov) + ' -> ' + res.reasons.join('; '));
  }
});

test('legacy committed review/<M>_proxy.mp4 checkpoints stay valid for M01-M04 only (grandfathered)', () => {
  const fx = validPass();
  // rebuild the old-style record with the real fixture mp4
  fs.copyFileSync(fixtureProxy(), path.join(fx.repoRoot, 'review', 'M01_proxy.mp4'));
  fs.unlinkSync(path.join(fx.repoRoot, 'review', 'M01_proxy.json'));
  const cpPath = path.join(fx.qaDir, 'M01', 'checkpoint.json');
  const cp = JSON.parse(fs.readFileSync(cpPath, 'utf8'));
  cp.reviewProxy = { path: 'review/M01_proxy.mp4', sha256: sha(path.join(fx.repoRoot, 'review', 'M01_proxy.mp4')), bytes: fs.statSync(path.join(fx.repoRoot, 'review', 'M01_proxy.mp4')).size, width: 1280, height: 720, fps: '60/1', frames: 3600, audioStreams: 0, sizeUnder4MB: true };
  fs.writeFileSync(cpPath, JSON.stringify(cp));
  let res = gate(fx, { probeProxy: true });
  assert.equal(res.allowed, true, res.reasons.join('; '));

  // a new minute cannot use a committed mp4 any more
  const fx2 = validPassFor('M05');
  fs.cpSync(path.join(fx2.repoRoot, 'qa', 'M05'), path.join(fx.qaDir, 'M05'), { recursive: true });
  fs.copyFileSync(fixtureProxy(), path.join(fx.repoRoot, 'review', 'M05_proxy.mp4'));
  const cp2Path = path.join(fx.qaDir, 'M05', 'checkpoint.json');
  const cp2 = JSON.parse(fs.readFileSync(cp2Path, 'utf8'));
  cp2.reviewProxy = { path: 'review/M05_proxy.mp4', sha256: sha(path.join(fx.repoRoot, 'review', 'M05_proxy.mp4')), bytes: fs.statSync(path.join(fx.repoRoot, 'review', 'M05_proxy.mp4')).size, width: 1280, height: 720, fps: '60/1', frames: 3600, audioStreams: 0 };
  fs.writeFileSync(cp2Path, JSON.stringify(cp2));
  res = validatePass('M05', { repoRoot: fx.repoRoot, checkpointDir: fx.qaDir, inputs: { 'narration.mp3': fx.audio }, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /M05 legacy committed proxy video is not allowed/);
});

test('gate refuses PASS when the Drive QA bundle is missing, has fake ids/links, no images, or video entries', () => {
  let fx = validPass({ driveBundle: [] });
  let res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /no Drive QA bundle/);

  fx = validPass({ driveBundle: [{ kind: 'qa_report', name: 'M01_QA_M01.md', driveId: 'not-an-id', link: 'https://example.com/x' }] });
  res = gate(fx);
  assert.equal(res.allowed, false);
  const r1 = res.reasons.join(' ');
  assert.match(r1, /no valid Drive file id/);
  assert.match(r1, /no Drive link/);
  assert.match(r1, /lacks a qa_json entry/);
  assert.match(r1, /lacks contact sheet\/crop images/);

  fx = validPass({ driveBundle: [
    { kind: 'qa_report', name: 'M01_QA_M01.md', driveId: '1ucPLHbObe-Vuub9WU9agLrB-zZ7WtAS2', link: 'https://drive.google.com/file/d/1ucPLHbObe-Vuub9WU9agLrB-zZ7WtAS2/view' },
    { kind: 'qa_json', name: 'M01_qa.json', driveId: '1AbCdEfGhIjKlMnOpQrStUvWxYz012345', link: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view' },
    { kind: 'contact_sheet', name: 'M01_proxy.mp4', driveId: '1ContactSheetId0123456789', link: 'https://drive.google.com/file/d/1ContactSheetId0123456789/view' },
    { kind: 'master_video', name: 'M01.mp4', driveId: '1MasterVideoId0123456789', link: 'https://drive.google.com/file/d/1MasterVideoId0123456789/view' },
  ] });
  res = gate(fx);
  assert.equal(res.allowed, false);
  const r2 = res.reasons.join(' ');
  assert.match(r2, /must not contain video files/);
  assert.match(r2, /kind "master_video" not allowed/);
});

test('gate refuses PASS when the QA report is missing or a videoLink is claimed', () => {
  let fx = validPass();
  fs.unlinkSync(path.join(fx.qaDir, 'M01', 'QA_M01.md'));
  let res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /QA report missing or empty/);

  fx = validPass({ videoLink: 'https://drive.google.com/file/d/fake/view' });
  res = gate(fx);
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /records a videoLink/);
});

test('dummy manifest refusal demonstration (fixture)', () => {
  // A deliberately minimal dummy manifest that must be refused for M02.
  const dir = tmpdir();
  const dummy = { minute: 'M01', status: 'AUTOMATED_CHECKS_PASS_REVIEW_PENDING', frames: [0, 3600], outputHash: null, inputHashes: {}, verifiedCommit: null, openDefects: [{ id: 'review-pending' }] };
  writeCheckpoint(dir, 'M01', dummy);
  const res = checkGate('M02', { checkpointDir: dir, inputs: {}, remoteCheck: () => false });
  assert.equal(res.allowed, false);
  assert.ok(res.reasons.length >= 3, 'expected multiple refusal reasons, got: ' + res.reasons.join('; '));
});

test('remoteRefContains accepts a recorded commit that is an ancestor of the remote tip', () => {
  const { remoteRefContains } = require('../src/gate.js');
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-git-'));
  const work = path.join(base, 'work'); const bare = path.join(base, 'bare.git');
  fs.mkdirSync(work); fs.mkdirSync(bare);
  const git = (args, cwd) => spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } });
  git(['init', '--bare', '-q', bare], base);
  git(['init', '-q', '-b', 'work'], work);
  fs.writeFileSync(path.join(work, 'a.txt'), 'a');
  git(['add', 'a.txt'], work); git(['commit', '-q', '-m', 'first'], work);
  const first = git(['rev-parse', 'HEAD'], work).stdout.trim();
  git(['remote', 'add', 'origin', bare], work);
  git(['push', '-q', 'origin', 'work'], work);
  fs.writeFileSync(path.join(work, 'b.txt'), 'b');
  git(['add', 'b.txt'], work); git(['commit', '-q', '-m', 'second'], work);
  git(['push', '-q', 'origin', 'work'], work);
  assert.equal(remoteRefContains(first, 'refs/heads/work', work), true, 'ancestor commit must be accepted');
  assert.equal(remoteRefContains('0'.repeat(40), 'refs/heads/work', work), false, 'unknown commit must be refused');
});

// ---------------- RULES v4 batch gate tests ----------------
// Batches: M05-M07, M08-M10, M11-M13, M14-M16. Whole batch may be worked on; next batch
// unlocks only when every minute of the previous batch has a complete PASS checkpoint.
const { batchFor, requiredFor, BATCHES } = require('../src/gate.js');
const { MINUTES: SHOT_MINUTES } = require('../src/shots/m01.js');

function validPassFor(minute, overrides = {}) {
  const repoRoot = tmpdir();
  const qaDir = path.join(repoRoot, 'qa');
  fs.mkdirSync(path.join(qaDir, minute), { recursive: true });
  fs.mkdirSync(path.join(repoRoot, 'review'), { recursive: true });
  const audio = path.join(repoRoot, 'narration.mp3');
  fs.writeFileSync(audio, 'restored audio bytes');
  const exp = SHOT_MINUTES[minute];
  const frames = exp.end - exp.start;
  const px = makeProxyJson(repoRoot, minute, frames, frames / 60);
  const proxyFile = px.jsonPath;
  const outHash = 'a'.repeat(64), outBytes = 105901366;
  const qa = {
    minute, file: `out/${minute}/${minute}.mp4`, sha256: outHash, bytes: outBytes, status: 'AUTOMATED_CHECKS_PASS_REVIEW_PENDING',
    checks: {
      stream: { codec_h264: true, profile_high: true, level_5_2: true, width_3840: true, height_2160: true, pix_fmt_yuv420p: true,
        r_frame_rate_60: true, avg_frame_rate_60: true, frame_count: true, duration: true, color_bt709: true, codec_aac: true,
        sample_rate_48000: true, stereo: true, av_drift_frames: 0, av_drift_within_one_frame: true },
      full_decode: { exitCode: 0, stderr: '', pass: true },
      pts: { frames, monotonic: true, pass: true },
      motion: { blackFrames: 0, framesAnalyzed: frames },
    },
    probe: {
      video: { codec_name: 'h264', profile: 'High', level: 52, width: 3840, height: 2160, pix_fmt: 'yuv420p', r_frame_rate: '60/1', avg_frame_rate: '60/1', nb_read_frames: String(frames), duration: '60.000000', bit_rate: '13909290', color_space: 'bt709', color_primaries: 'bt709', color_transfer: 'bt709' },
      audio: { codec_name: 'aac', profile: 'LC', sample_rate: '48000', channels: 2, duration: '60.000000', bit_rate: '198989' },
    },
    sceneDetails: [],
  };
  fs.writeFileSync(path.join(qaDir, minute, 'qa_automated.json'), JSON.stringify(qa));
  const report = path.join(qaDir, minute, `QA_${minute}.md`);
  fs.writeFileSync(report, '# QA report\n' + 'Measured evidence line.\n'.repeat(80));
  fs.writeFileSync(path.join(qaDir, minute, 'contact_00_10.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  const cp = {
    minute, status: 'PASS', frames: [exp.start, exp.end], inputHashes: { 'narration.mp3': sha(audio) },
    outputHash: outHash, outputBytes: outBytes, outputFile: `out/${minute}/${minute}.mp4`, videoLink: null,
    master: {
      sha256: outHash, bytes: outBytes, frames, durationSeconds: 60, fullDecodeExit: 0, ptsMonotonic: true, blackFrames: 0,
      probe: { video: qa.probe.video, audio: qa.probe.audio },
      qaJson: { path: `qa/${minute}/qa_automated.json`, sha256: sha(path.join(qaDir, minute, 'qa_automated.json')) },
    },
    reviewProxy: { path: `review/${minute}_proxy.json`, jsonSha256: sha(proxyFile), sha256: px.sha256, bytes: px.bytes, width: 1280, height: 720, fps: '30/1', frames: frames / 2, audioStreams: 0 },
    driveBundle: [
      { kind: 'qa_report', name: `${minute}_QA_${minute}.md`, driveId: '1ucPLHbObe-Vuub9WU9agLrB-zZ7WtAS2', link: 'https://drive.google.com/file/d/1ucPLHbObe-Vuub9WU9agLrB-zZ7WtAS2/view', mime: 'text/plain' },
      { kind: 'qa_json', name: `${minute}_qa_automated.json`, driveId: '1AbCdEfGhIjKlMnOpQrStUvWxYz012345', link: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view', mime: 'application/json' },
      { kind: 'contact_sheet', name: `${minute}_contact_00_10.jpg`, driveId: '1ContactSheetId0123456789', link: 'https://drive.google.com/file/d/1ContactSheetId0123456789/view', mime: 'image/jpeg' },
    ],
    qaReport: { path: `qa/${minute}/QA_${minute}.md`, bytes: fs.statSync(report).size, sha256: sha(report) },
    reviewers: { audio: 'UNVERIFIED (automated checks only)', visual: 'agent frame review' },
    openDefects: [], verifiedCommit: 'remote-sha-1', verifiedAt: '2026-12-25T00:00:00Z',
    qaAutomatedStatus: 'AUTOMATED_CHECKS_PASS_REVIEW_PENDING',
  };
  deepMerge(cp, overrides);
  fs.writeFileSync(path.join(qaDir, minute, 'checkpoint.json'), JSON.stringify(cp, null, 2));
  return { repoRoot, qaDir, audio, cp, proxyFile, proxyLocalPath: px.localPath, minute };
}

test('batch structure matches RULES v4 (M05-M07, M08-M10, M11-M13, M14-M16)', () => {
  assert.deepEqual(BATCHES, [['M05', 'M07'], ['M08', 'M10'], ['M11', 'M13'], ['M14', 'M16']]);
  assert.deepEqual(SHOT_MINUTES.M05, { start: 14400, end: 18000 });
  assert.equal(SHOT_MINUTES.M16.end, 56772);
  assert.deepEqual(batchFor('M06'), { index: 0, minutes: ['M05', 'M07'] });
  assert.deepEqual(batchFor('M09'), { index: 1, minutes: ['M08', 'M10'] });
  assert.equal(batchFor('M04'), null);
  assert.deepEqual(requiredFor('M05'), ['M04']);
  assert.deepEqual(requiredFor('M07'), ['M04']);
  assert.deepEqual(requiredFor('M08'), ['M05', 'M06', 'M07']);
  assert.deepEqual(requiredFor('M16'), ['M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12', 'M13']);
});

// Build a repo root that holds both a valid M04 PASS and any extra PASS minutes given as fixtures.
function batchRepo(minutes = []) {
  const root = tmpdir();
  const qaDir = path.join(root, 'qa');
  const fixtures = [];
  for (const m of minutes) {
    const fx = validPassFor(m);
    fs.cpSync(path.join(fx.repoRoot, 'qa'), qaDir, { recursive: true });
    fs.cpSync(path.join(fx.repoRoot, 'review'), path.join(root, 'review'), { recursive: true });
    fs.writeFileSync(path.join(root, `${m}_audio.mp3`), fs.readFileSync(fx.audio));
    fixtures.push({ m, audio: path.join(root, `${m}_audio.mp3`) });
  }
  const inputs = {};
  // every fixture shares the same audio bytes; checkpoints record sha of those bytes under narration.mp3
  if (fixtures.length) inputs['narration.mp3'] = fixtures[0].audio;
  return { repoRoot: root, qaDir, inputs };
}

test('batch gate refuses M05 until M04 has a PASS checkpoint; a valid M04 unlocks the whole M05-M07 batch', () => {
  const empty = tmpdir();
  let res = checkGate('M05', { checkpointDir: empty, inputs: {}, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /missing checkpoint for M04/);

  const repo = batchRepo(['M04']);
  for (const m of ['M05', 'M06', 'M07']) {
    res = checkGate(m, { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
    assert.equal(res.allowed, true, `${m} should be allowed inside batch M05-M07: ${res.reasons.join('; ')}`);
    assert.equal(res.rule, 'RULES v4 batch gate');
    assert.deepEqual(res.batch, ['M05', 'M07']);
    assert.deepEqual(res.prerequisites, ['M04']);
  }
});

test('batch gate allows M06 and M07 even when M05 has no checkpoint yet (whole batch animated together)', () => {
  const repo = batchRepo(['M04']);
  const res = checkGate('M07', { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, true, res.reasons.join('; '));
  assert.equal(fs.existsSync(path.join(repo.qaDir, 'M05', 'checkpoint.json')), false);
});

test('batch gate refuses M08 until M05, M06 and M07 all PASS; partial batch keeps it locked', () => {
  let repo = batchRepo(['M04', 'M05', 'M06']);
  let res = checkGate('M08', { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /missing checkpoint for M07/);
  // non-PASS minutes in the batch do not unlock the next batch
  const cpPath = path.join(repo.qaDir, 'M07', 'checkpoint.json');
  fs.mkdirSync(path.dirname(cpPath), { recursive: true });
  fs.writeFileSync(cpPath, JSON.stringify({ minute: 'M07', status: 'AUTHORED', frames: [21600, 25200], outputHash: null, inputHashes: {}, verifiedCommit: null, openDefects: [] }));
  res = checkGate('M08', { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /M07 status is AUTHORED \(must be PASS\)/);

  repo = batchRepo(['M04', 'M05', 'M06', 'M07']);
  res = checkGate('M08', { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, true, res.reasons.join('; '));
  assert.deepEqual(res.prerequisites, ['M05', 'M06', 'M07']);
  assert.equal(res.rule, 'RULES v4 batch gate');
  // M09 and M10 in the same batch are allowed too
  for (const m of ['M09', 'M10']) {
    const r = checkGate(m, { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
    assert.equal(r.allowed, true, r.reasons.join('; '));
  }
});

test('batch gate refuses M11 until every minute of M05-M07 and M08-M10 is PASS; M14 needs all earlier batches', () => {
  const repo = batchRepo(['M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10']);
  let res = checkGate('M11', { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, true, res.reasons.join('; '));
  res = checkGate('M14', { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /missing checkpoint for M11/);
  assert.deepEqual(res.prerequisites, ['M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12', 'M13']);
});

test('batch gate validates the full PASS evidence of the previous batch (not only the status line)', () => {
  const repo = batchRepo(['M04', 'M05', 'M06']);
  // corrupt M07: PASS status but tampered review proxy -> M08 must stay locked
  const fx = validPassFor('M07');
  fs.cpSync(path.join(fx.repoRoot, 'qa', 'M07'), path.join(repo.qaDir, 'M07'), { recursive: true });
  fs.cpSync(path.join(fx.repoRoot, 'review'), path.join(repo.repoRoot, 'review'), { recursive: true });
  fs.appendFileSync(path.join(repo.repoRoot, 'review', 'M07_proxy.json'), ' ');
  let res = checkGate('M08', { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /M07 proxy JSON tampered|M07 review proxy sha256 mismatch/);
  // and a stale verified commit for M06 also keeps M08 locked
  const cpPath = path.join(repo.qaDir, 'M06', 'checkpoint.json');
  const cp = JSON.parse(fs.readFileSync(cpPath, 'utf8'));
  cp.verifiedCommit = 'not-on-remote';
  fs.writeFileSync(cpPath, JSON.stringify(cp));
  res = checkGate('M08', { repoRoot: repo.repoRoot, checkpointDir: repo.qaDir, inputs: repo.inputs, remoteCheck: (s) => s === 'remote-sha-1', probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /M06.*recorded commit .* not found on remote/);
});


test('M05-M16 PASS does not need a Drive bundle but needs committed QA evidence (report, hash, contact sheet) and no repo video', () => {
  // M05 PASS with no Drive bundle and committed QA report/JSON/contact sheet is accepted.
  const ok = validPassFor('M05', { driveBundle: [] });
  let res = validatePass('M05', { repoRoot: ok.repoRoot, checkpointDir: ok.qaDir, inputs: { 'narration.mp3': ok.audio }, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, true, res.reasons.join('; '));

  // A minute without a committed QA report is refused.
  const noRep = validPassFor('M05', { driveBundle: [] });
  fs.unlinkSync(path.join(noRep.repoRoot, 'qa', 'M05', 'QA_M05.md'));
  res = validatePass('M05', { repoRoot: noRep.repoRoot, checkpointDir: noRep.qaDir, inputs: { 'narration.mp3': noRep.audio }, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /QA report missing or empty/);

  // A QA report whose hash does not match the checkpoint record is refused.
  const tampered = validPassFor('M05', { driveBundle: [] });
  fs.appendFileSync(path.join(tampered.repoRoot, 'qa', 'M05', 'QA_M05.md'), '\nchanged after checkpoint\n');
  res = validatePass('M05', { repoRoot: tampered.repoRoot, checkpointDir: tampered.qaDir, inputs: { 'narration.mp3': tampered.audio }, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /QA report tampered|QA report size does not match/);

  // A minute without committed contact sheets is refused.
  const noSheet = validPassFor('M05', { driveBundle: [] });
  fs.unlinkSync(path.join(noSheet.repoRoot, 'qa', 'M05', 'contact_00_10.jpg'));
  res = validatePass('M05', { repoRoot: noSheet.repoRoot, checkpointDir: noSheet.qaDir, inputs: { 'narration.mp3': noSheet.audio }, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /contact sheets missing/);

  // A video file in qa/ or a new video in review/ is refused.
  const vid = validPassFor('M05', { driveBundle: [] });
  fs.writeFileSync(path.join(vid.repoRoot, 'qa', 'M05', 'leak.mp4'), 'not really video');
  fs.writeFileSync(path.join(vid.repoRoot, 'review', 'M05_proxy.mp4'), 'not really video');
  res = validatePass('M05', { repoRoot: vid.repoRoot, checkpointDir: vid.qaDir, inputs: { 'narration.mp3': vid.audio }, remoteCheck: () => true, probeProxy: false });
  assert.equal(res.allowed, false);
  const rr = res.reasons.join(' ');
  assert.match(rr, /video file in the public repo: qa\/M05\/leak\.mp4/);
  assert.match(rr, /video file in the public repo: review\/M05_proxy\.mp4/);

  // M01 still needs its Drive QA bundle.
  const m01 = validPass({ driveBundle: [] });
  const r01 = gate(m01);
  assert.equal(r01.allowed, false);
  assert.match(r01.reasons.join(' '), /no Drive QA bundle/);
});
