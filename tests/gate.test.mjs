import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { checkGate } = require('../src/gate.js');

function tmpdir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'gate-test-')); }
function sha(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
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
  writeCheckpoint(dir, 'M01', { minute: 'M01', status: 'FAIL', frames: [0, 3600], outputHash: 'abc', inputHashes: { narration: 'h' }, verifiedCommit: 'deadbeef', openDefects: [] });
  const res = checkGate('M02', { checkpointDir: dir, inputs: {}, remoteCheck: () => true });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /status is FAIL/);
});

test('gate refuses M02 when input hash is stale', () => {
  const dir = tmpdir();
  const audio = path.join(dir, 'narration.mp3');
  fs.writeFileSync(audio, 'original audio bytes');
  const good = sha(audio);
  writeCheckpoint(dir, 'M01', { minute: 'M01', status: 'PASS', frames: [0, 3600], outputHash: 'abc', inputHashes: { narration: 'stale-hash' }, verifiedCommit: 'cafe', openDefects: [] });
  const res = checkGate('M02', { checkpointDir: dir, inputs: { narration: audio }, remoteCheck: () => true });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /input hash changed/);
  fs.writeFileSync(audio, 'different audio bytes');
  writeCheckpoint(dir, 'M01', { minute: 'M01', status: 'PASS', frames: [0, 3600], outputHash: 'abc', inputHashes: { narration: good }, verifiedCommit: 'cafe', openDefects: [] });
  const res2 = checkGate('M02', { checkpointDir: dir, inputs: { narration: audio }, remoteCheck: () => true });
  assert.equal(res2.allowed, false);
  assert.match(res2.reasons.join(' '), /input hash changed/);
});

test('gate refuses M02 when the recorded commit is not on the remote', () => {
  const dir = tmpdir();
  writeCheckpoint(dir, 'M01', { minute: 'M01', status: 'PASS', frames: [0, 3600], outputHash: 'abc', inputHashes: { narration: 'h' }, verifiedCommit: 'abc123', openDefects: [] });
  const res = checkGate('M02', { checkpointDir: dir, inputs: {}, remoteCheck: () => false });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /not found on remote/);
});

test('gate refuses M02 when M01 has open defects or wrong frame interval', () => {
  const dir = tmpdir();
  writeCheckpoint(dir, 'M01', { minute: 'M01', status: 'PASS', frames: [0, 3599], outputHash: 'abc', inputHashes: { narration: 'h' }, verifiedCommit: 'abc123', openDefects: [{ id: 1 }] });
  const res = checkGate('M02', { checkpointDir: dir, inputs: {}, remoteCheck: () => true });
  assert.equal(res.allowed, false);
  assert.match(res.reasons.join(' '), /frame interval/);
  assert.match(res.reasons.join(' '), /open defects/);
});

test('gate unlocks M02 only when M01 passed, hashes current, commit on remote, no defects', () => {
  const dir = tmpdir();
  const audio = path.join(dir, 'narration.mp3');
  fs.writeFileSync(audio, 'restored audio bytes');
  writeCheckpoint(dir, 'M01', { minute: 'M01', status: 'PASS', frames: [0, 3600], outputHash: 'abc', inputHashes: { narration: sha(audio) }, verifiedCommit: 'remote-sha-1', openDefects: [] });
  const res = checkGate('M02', { checkpointDir: dir, inputs: { narration: audio }, remoteCheck: (s) => s === 'remote-sha-1' });
  assert.equal(res.allowed, true, res.reasons.join('; '));
  // M01 itself is always allowed (no predecessor)
  assert.equal(checkGate('M01', { checkpointDir: dir }).allowed, true);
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

test('remoteRefContains accepts a recorded commit that is an ancestor of the remote tip', async () => {
  const { remoteRefContains } = require('../src/gate.js');
  const os2 = await import('node:os');
  const cp = await import('node:child_process');
  const base = fs.mkdtempSync(path.join(os2.tmpdir(), 'gate-git-'));
  const work = path.join(base, 'work'); const bare = path.join(base, 'bare.git');
  fs.mkdirSync(work); fs.mkdirSync(bare);
  const git = (args, cwd) => cp.spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } });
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
