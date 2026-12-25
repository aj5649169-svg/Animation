'use strict';
// Shotkit worker: builds one chunk of shots in its own process and prints JSON lines.
const { getShot } = require('./plan');
const { buildShot } = require('./render');

const ids = JSON.parse(process.argv[2] || '[]');
const opts = JSON.parse(process.argv[3] || '{}');
let ok = 0, failed = 0;
for (const id of ids) {
  try {
    const shot = getShot(id);
    const r = buildShot(shot, opts);
    process.stdout.write(JSON.stringify({ ok: true, id: r.id, cached: r.cached, rendered: r.rendered, detailPass: r.detail ? r.detail.pass : null, fg: r.detail ? r.detail.foreground.total : null, bg: r.detail ? r.detail.background.total : null }) + '\n');
    ok++;
  } catch (e) {
    failed++;
    process.stdout.write(JSON.stringify({ ok: false, id, error: e.message }) + '\n');
  }
}
process.exit(failed ? 1 : 0);
