#!/usr/bin/env node
'use strict';
// Real-repo gate check under RULES v4 batch rule. Prints the decisions for M05..M16 and writes
// qa/shotkit/gate_v4_check.json (evidence for the supervisor, not a gate-bypass tool).
const fs = require('fs');
const path = require('path');
const { checkGate, requiredFor } = require('../src/gate');
const ROOT = path.join(__dirname, '..');
const INPUTS = {
  'narration.mp3': path.join(ROOT, 'private/input/narration.mp3'),
  'visual_direction.png': path.join(ROOT, 'private/input/visual_direction.png'),
  'RULES.txt': path.join(ROOT, 'docs/source/RULES.txt'),
  'RULES-v4.txt': path.join(ROOT, 'docs/source/RULES-v4.txt'),
  '00-START-HERE.txt': path.join(ROOT, 'docs/source/00-START-HERE.txt'),
  'Freebuff-Launch.txt': path.join(ROOT, 'docs/source/Freebuff-Launch.txt'),
};
const out = { generatedAt: new Date().toISOString(), inputsPresent: Object.fromEntries(Object.entries(INPUTS).map(([k, v]) => [k, fs.existsSync(v)])), decisions: {} };
for (const m of ['M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12', 'M13', 'M14', 'M15', 'M16']) {
  const r = checkGate(m, { repoRoot: ROOT, checkpointDir: path.join(ROOT, 'qa'), inputs: INPUTS, remoteCheck: () => true, probeProxy: true });
  out.decisions[m] = { allowed: r.allowed, batch: r.batch, prerequisites: r.prerequisites || requiredFor(m), reasons: r.reasons.slice(0, 8), reasonCount: r.reasons.length };
  console.log(`${m}: ${r.allowed ? 'ALLOWED' : 'REFUSED'}${r.reasons.length ? ' — ' + r.reasons.slice(0, 3).join(' | ') : ''}`);
}
fs.mkdirSync(path.join(ROOT, 'qa/shotkit'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'qa/shotkit/gate_v4_check.json'), JSON.stringify(out, null, 2));
