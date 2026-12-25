#!/usr/bin/env node
'use strict';
// Shotkit CLI: one command builds, checks or previews a shot, a range, a minute or the whole plan.
// Usage:
//   node src/shotkit/cli.js check   [--shot S58 | --range S58..S70 | --minute M06 | --all] [--json]
//   node src/shotkit/cli.js build   [selector] [--workers N] [--no-cache] [--json]
//   node src/shotkit/cli.js preview [selector] [--out previews/shots]
//   node src/shotkit/cli.js detail  [selector]
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const plan = require('./plan');
const render = require('./render');
const { BuildCache, CACHE_DIR, shotKey } = require('./cache');
const { CACHE_VERSION } = require('./cache');

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      out[k] = v;
    } else out._.push(a);
  }
  return out;
}

function selectShots(args) {
  if (args.shot) return [plan.getShot(args.shot)];
  if (args.minute) {
    const list = plan.shotsForMinute(args.minute);
    if (!list.length) throw new Error('no planned shots for ' + args.minute);
    return list;
  }
  if (args.range) {
    const [a, b] = String(args.range).split('..');
    return plan.shotsInRange(a, b);
  }
  return plan.allPlanned();
}

function chunk(list, n) {
  const out = Array.from({ length: n }, () => []);
  list.forEach((x, i) => out[i % n].push(x));
  return out.filter((c) => c.length);
}

function runWorker(ids, opts) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(__dirname, 'worker.js'), JSON.stringify(ids), JSON.stringify(opts)], { cwd: plan.ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = '';
    const lines = [];
    child.stdout.on('data', (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (line) { try { lines.push(JSON.parse(line)); } catch (e) { lines.push({ ok: false, id: '?', error: 'bad worker output: ' + line }); } }
      }
    });
    child.on('close', (code) => resolve({ code, lines, ids }));
  });
}

async function buildShots(shots, args) {
  const workers = Math.max(1, Math.min(parseInt(args.workers, 10) || 1, os.cpus().length, 8));
  const opts = { noCache: !!args['no-cache'] };
  const groups = chunk(shots.map((s) => s.id), workers);
  const t0 = Date.now();
  const results = (await Promise.all(groups.map((g) => runWorker(g, opts)))).flatMap((r) => r.lines);
  const ms = Date.now() - t0;
  const byId = new Map(results.map((r) => [r.id, r]));
  const ordered = shots.map((s) => byId.get(s.id) || { ok: false, id: s.id, error: 'no result' });
  return { ordered, workers, ms, ok: ordered.every((r) => r.ok) };
}

function cmdCheck(args) {
  const v = plan.validatePlan();
  const shots = selectShots(args);
  const errors = [...v.errors];
  const detailFails = [];
  let bad = 0;
  for (const s of shots) {
    try {
      const mid = (s.start + s.end) / 2 / 60;
      const { detail } = render.renderPreview(s, mid, 480, 270);
      if (!detail.pass) { detailFails.push({ id: s.id, fg: detail.foreground.total, bg: detail.background.total, template: s.template }); }
    } catch (e) {
      bad++;
      errors.push(s.id + ': render error: ' + e.message);
    }
  }
  const res = { ok: errors.length === 0 && bad === 0 && detailFails.length === 0, planOk: v.ok, planErrors: v.errors, shotsChecked: shots.length, renderErrors: bad, detailRule: 'RULES v4 s.8 min 60 fg + 60 bg', detailFails: detailFails.length, detailFailSample: detailFails.slice(0, 12), errors };
  if (args.json) { console.log(JSON.stringify(res, null, 2)); return res.ok ? 0 : 1; }
  console.log(`shotkit check: plan ${v.ok ? 'OK' : 'FAIL'} (${v.shots} planned shots S58..S165)`);
  console.log(`  shots checked: ${shots.length}; render errors: ${bad}; detail rule (min 60 fg + 60 bg, RULES v4 s.8): ${detailFails.length} below minimum`);
  if (detailFails.length) {
    console.log('  below-minimum shots: ' + detailFails.slice(0, 12).map((d) => `${d.id} fg=${d.fg} bg=${d.bg}`).join(', ') + (detailFails.length > 12 ? ` ... (+${detailFails.length - 12})` : ''));
  }
  for (const e of errors.slice(0, 20)) console.log('  ERROR ' + e);
  return res.ok ? 0 : 1;
}

async function cmdBuild(args) {
  const shots = selectShots(args);
  const r = await buildShots(shots, args);
  const rendered = r.ordered.filter((x) => x.ok && !x.cached).length;
  const cached = r.ordered.filter((x) => x.ok && x.cached).length;
  const failed = r.ordered.filter((x) => !x.ok);
  const out = { ok: failed.length === 0, shots: shots.length, rendered, cached, failed: failed.length, workers: r.workers, ms: r.ms, failures: failed.slice(0, 10) };
  if (args.json) console.log(JSON.stringify(out, null, 2));
  else console.log(`shotkit build: ${shots.length} shots, ${rendered} rendered, ${cached} cached, ${failed.length} failed, workers=${r.workers}, ${r.ms} ms`);
  if (failed.length) for (const f of failed.slice(0, 10)) console.log('  FAIL ' + f.id + ': ' + f.error);
  return failed.length === 0 ? 0 : 1;
}

function cmdPreview(args) {
  const shots = selectShots(args);
  const outDir = path.resolve(plan.ROOT, args.out || 'previews/shots');
  const results = shots.map((s) => render.previewShot(s, outDir));
  const ok = results.every((r) => r.detail.pass);
  if (args.json) console.log(JSON.stringify({ ok, outDir: path.relative(plan.ROOT, outDir), count: results.length, detailFails: results.filter((r) => !r.detail.pass).map((r) => r.id) }, null, 2));
  else console.log(`shotkit preview: wrote ${results.length} JPG 1280x720 frames to ${path.relative(plan.ROOT, outDir)}` + (ok ? '' : ` (detail below minimum: ${results.filter((r) => !r.detail.pass).map((r) => r.id).slice(0, 12).join(', ')})`));
  return 0;
}

function cmdDetail(args) {
  const shots = selectShots(args);
  const rows = shots.map((s) => {
    const mid = (s.start + s.end) / 2 / 60;
    const { detail } = render.renderPreview(s, mid, 480, 270);
    return { id: s.id, template: s.template, fg: detail.foreground.total, bg: detail.background.total, pass: detail.pass };
  });
  if (args.json) console.log(JSON.stringify(rows, null, 2));
  else {
    for (const r of rows) console.log(`${r.id} ${r.template} fg=${r.fg} bg=${r.bg} ${r.pass ? 'PASS' : 'BELOW-MIN'}`);
    const pass = rows.filter((r) => r.pass).length;
    console.log(`detail: ${pass}/${rows.length} pass min 60 fg + 60 bg (target 100 each)`);
  }
  return 0;
}

function cmdInfo(args) {
  const v = plan.validatePlan();
  const shots = plan.allPlanned();
  const cache = new BuildCache(CACHE_DIR);
  console.log(JSON.stringify({ version: CACHE_VERSION, planned: shots.length, first: shots[0].id, last: shots[shots.length - 1].id, frames: [shots[0].start, shots[shots.length - 1].end], minutes: plan.MINUTES, planOk: v.ok, errors: v.errors, cacheDir: path.relative(plan.ROOT, CACHE_DIR) }, null, 2));
  return v.ok ? 0 : 1;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0] || 'info';
  let code = 0;
  if (cmd === 'check') code = cmdCheck(args);
  else if (cmd === 'build') code = await cmdBuild(args);
  else if (cmd === 'preview') code = cmdPreview(args);
  else if (cmd === 'detail') code = cmdDetail(args);
  else if (cmd === 'info') code = cmdInfo(args);
  else { console.error('unknown command ' + cmd); code = 2; }
  process.exit(code);
}
if (require.main === module) main();
module.exports = { parseArgs, selectShots, buildShots, cmdCheck };
