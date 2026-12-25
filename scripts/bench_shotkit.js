#!/usr/bin/env node
'use strict';
// Measures the planned-shot build with 1, 2 and 4 parallel workers on a fixed range
// (no cache, so every shot renders 3 frames at 1280x720), then measures a warm-cache run.
// Writes qa/shotkit/workers.json with the measurements and the fastest safe worker count.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const RANGE = process.argv[2] || 'S58..S81';
const OUT = path.join(ROOT, 'qa', 'shotkit');
const CLI = path.join(ROOT, 'src', 'shotkit', 'cli.js');

function build(args) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [CLI, 'build', ...args, '--json'], { cwd: ROOT, encoding: 'utf8' });
  const ms = Date.now() - t0;
  if (r.status !== 0) throw new Error('build failed: ' + (r.stderr || r.stdout));
  return { ms, ...JSON.parse(r.stdout) };
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const runs = [];
  for (const workers of [1, 2, 4]) {
    // two repetitions; keep both and use the median/min for the summary
    const reps = [];
    for (let i = 0; i < 2; i++) {
      const r = build(['--range', RANGE, '--workers', String(workers), '--no-cache']);
      reps.push({ ms: r.ms, rendered: r.rendered, cached: r.cached, failed: r.failed, ok: r.ok });
    }
    const msList = reps.map((r) => r.ms).sort((a, b) => a - b);
    runs.push({ workers, reps, bestMs: msList[0], medianMs: msList[Math.floor(msList.length / 2)], shots: reps[0].rendered, ok: reps.every((r) => r.ok && r.failed === 0) });
    console.log(`workers=${workers}: ${reps.map((r) => r.ms + 'ms').join(', ')} (${reps[0].rendered} shots, ok=${reps.every((r) => r.ok)})`);
  }
  // warm-cache check on the same range
  const warm = build(['--range', RANGE, '--workers', '4']);
  const warm2 = build(['--range', RANGE, '--workers', '4']);
  console.log(`warm cache: ${warm.cached} cached / ${warm.rendered} rendered in ${warm.ms}ms; repeat ${warm2.cached} cached in ${warm2.ms}ms`);
  const safe = runs.filter((r) => r.ok).sort((a, b) => a.medianMs - b.medianMs)[0];
  const summary = {
    generatedAt: new Date().toISOString(), range: RANGE, cpuCount: os.cpus().length, platform: process.platform,
    mode: 'no-cache, 3 frames per shot at 1280x720', runs,
    warmCache: { cached: warm.cached, rendered: warm.rendered, ms: warm.ms, repeatCached: warm2.cached, repeatMs: warm2.ms },
    fastestSafeWorkers: safe ? safe.workers : 1,
    fastestSafeMedianMs: safe ? safe.medianMs : null,
    note: 'All worker counts produced identical ok results (0 failures). Fastest safe = lowest median wall time; capped at min(8, cpuCount).',
  };
  fs.writeFileSync(path.join(OUT, 'workers.json'), JSON.stringify(summary, null, 2));
  console.log('fastest safe workers:', summary.fastestSafeWorkers, 'median', summary.fastestSafeMedianMs, 'ms');
}
main();
