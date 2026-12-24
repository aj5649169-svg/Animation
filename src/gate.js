'use strict';
// Sequential minute gate (RULES section 4/7).
// Refuses to unlock minute N+1 unless minute N has a PASS checkpoint, its recorded
// input hashes match the current inputs, and its recorded commit exists on the remote.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { MINUTES, TOTAL_FRAMES } = require('./shots/m01');

function sha256File(file) {
  const h = crypto.createHash('sha256');
  h.update(fs.readFileSync(file));
  return h.digest('hex');
}

const MIN_ORDER = Object.keys(MINUTES);

function previousMinute(minute) {
  const i = MIN_ORDER.indexOf(minute);
  if (i <= 0) return null;
  return MIN_ORDER[i - 1];
}

// opts: { checkpointDir, inputs: {name: absPath}, manifestFile, remoteCheck: (sha)=>bool, remoteRef }
function checkGate(minute, opts = {}) {
  const prev = previousMinute(minute);
  if (!prev) return { allowed: true, reasons: [], note: 'first minute has no predecessor' };
  const cpDir = opts.checkpointDir || path.join(process.cwd(), 'qa');
  const cpPath = path.join(cpDir, prev, 'checkpoint.json');
  const reasons = [];
  if (!fs.existsSync(cpPath)) {
    return { allowed: false, minute, previous: prev, reasons: [`missing checkpoint for ${prev}: ${cpPath}`], checkpoint: null };
  }
  let cp;
  try { cp = JSON.parse(fs.readFileSync(cpPath, 'utf8')); }
  catch (e) { return { allowed: false, minute, previous: prev, reasons: [`invalid checkpoint JSON for ${prev}`], checkpoint: null }; }
  if (cp.minute !== prev) reasons.push(`checkpoint minute mismatch: ${cp.minute} != ${prev}`);
  if (cp.status !== 'PASS') reasons.push(`${prev} status is ${cp.status || 'missing'} (must be PASS)`);
  // frame interval must be the exact expected range of the previous minute
  const exp = MINUTES[prev];
  if (!Array.isArray(cp.frames) || cp.frames[0] !== exp.start || cp.frames[1] !== exp.end) reasons.push(`${prev} frame interval ${JSON.stringify(cp.frames)} != [${exp.start},${exp.end})`);
  if (!cp.outputHash) reasons.push(`${prev} has no output hash`);
  // input hashes must still match the current input files
  const inputs = opts.inputs || {};
  if (!cp.inputHashes || Object.keys(cp.inputHashes).length === 0) reasons.push(`${prev} recorded no input hashes`);
  else {
    for (const [name, hash] of Object.entries(cp.inputHashes)) {
      const curFile = inputs[name];
      if (!curFile) { reasons.push(`current input "${name}" not provided for hash check`); continue; }
      if (!fs.existsSync(curFile)) { reasons.push(`current input "${name}" missing at ${curFile}`); continue; }
      const cur = sha256File(curFile);
      if (cur !== hash) reasons.push(`input hash changed for ${name}: recorded ${hash.slice(0, 12)}… current ${cur.slice(0, 12)}…`);
    }
  }
  // remote commit must exist
  if (!cp.verifiedCommit) reasons.push(`${prev} has no verified remote commit SHA`);
  else {
    const exists = opts.remoteCheck ? !!opts.remoteCheck(cp.verifiedCommit) : remoteRefContains(cp.verifiedCommit, opts.remoteRef || 'refs/heads/debunker/ant-wars');
    if (!exists) reasons.push(`recorded commit ${String(cp.verifiedCommit).slice(0, 10)}… not found on remote`);
  }
  // previous QA must not have open high-severity defects
  if (Array.isArray(cp.openDefects) && cp.openDefects.length > 0) reasons.push(`${prev} has ${cp.openDefects.length} open defects`);
  return { allowed: reasons.length === 0, minute, previous: prev, reasons, checkpoint: cp };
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

module.exports = { checkGate, previousMinute, remoteRefContains, sha256File, MIN_ORDER, TOTAL_FRAMES };
