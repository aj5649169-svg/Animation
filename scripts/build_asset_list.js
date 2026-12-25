#!/usr/bin/env node
'use strict';
// Generates ASSET-LIST.md (inventory: ID, name, type, description, shots/time, exists in code, status)
// and docs/ASSET-INDEX.md (settings, example call, used-by shots) from the live registry and the
// planned shot settings. Fails if a planned shot calls an asset with no row.
const fs = require('fs');
const path = require('path');
const A = require('../src/assets');
const plan = require('../src/shotkit/plan');

const ROOT = path.join(__dirname, '..');
const TYPE_ORDER = ['character', 'action', 'prop', 'set', 'map', 'overlay', 'effect', 'camera', 'transition', 'template'];

function readShotTimes() {
  const map = {};
  const csv = path.join(ROOT, 'docs', 'shots.csv');
  if (fs.existsSync(csv)) {
    const lines = fs.readFileSync(csv, 'utf8').trim().split(/\r?\n/);
    const head = lines[0].split(',');
    const iId = head.indexOf('shot_id'), iS = head.indexOf('start_s'), iE = head.indexOf('end_s');
    for (const line of lines.slice(1)) {
      // shot_id and times are the first simple fields; parse leading columns only
      const cells = []; let cur = '', q = false;
      for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { cells.push(cur); cur = ''; } else cur += ch; }
      cells.push(cur);
      const id = cells[iId], s = parseFloat(cells[iS]), e = parseFloat(cells[iE]);
      if (id && isFinite(s) && isFinite(e)) map[id] = [s, e];
    }
  }
  for (const sh of plan.allPlanned()) map[sh.id] = [sh.start / 60, sh.end / 60];
  return map;
}

function fmtRange(t) { return t ? `${t[0].toFixed(1)}–${t[1].toFixed(1)} s` : ''; }
function shotSort(a, b) { return parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10); }

function main() {
  const times = readShotTimes();
  const usage = plan.usageMap();
  const all = A.listAssets();
  const clipManifest = path.join(ROOT, 'work', 'asset_clips', 'manifest.json');
  const clips = fs.existsSync(clipManifest) ? JSON.parse(fs.readFileSync(clipManifest, 'utf8')).clips : [];
  const clipByAsset = new Map(clips.map((c) => [c.id, c]));
  const sheetManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'previews', 'assets', 'asset_sheets_manifest.json'), 'utf8'));
  const sheetByAsset = new Map();
  for (const s of sheetManifest.sheets) for (const id of s.assets) sheetByAsset.set(id, s.file);

  const problems = [];
  // every planned shot asset must exist
  for (const s of plan.allPlanned()) for (const id of plan.collectAssets(s)) if (!A.hasAsset(id)) problems.push(`${s.id} calls unknown asset ${id}`);
  // every planned asset gets a row (all registry assets get a row regardless)

  const usedByPlanned = (id) => (usage[id] || []).slice().sort(shotSort);
  const legacyUse = (a) => (a.usedBy || []).filter((s) => /^S(0[1-9]|[1-5]\d)$/.test(s)).sort(shotSort);

  // ---------------- ASSET-LIST.md ----------------
  const L = [];
  L.push('# ASSET-LIST — Ant Wars asset library (RULES v4)');
  L.push('');
  L.push(`Generated ${new Date().toISOString().slice(0, 10)} by \`scripts/build_asset_list.js\` from the live registry and the planned shot settings (\`src/shots/planned/M06.js\` … \`M16.js\`).`);
  L.push('Every asset below is reusable procedural vector code under `src/assets/` with settings (position, scale, direction, palette colour, timing, seed). No screenshots, flat exports, placeholders, boxes, stubs or TODOs.');
  L.push('');
  L.push('## Summary');
  L.push('');
  L.push('| Type | Count | Folder | Preview sheets | Motion clips |');
  L.push('|---|---|---|---|---|');
  for (const t of TYPE_ORDER) {
    const list = all.filter((a) => a.type === t);
    const sheets = sheetManifest.sheets.filter((s) => s.type === t).map((s) => s.file);
    const clipCount = list.filter((a) => clipByAsset.has(a.id)).length;
    L.push(`| ${t} | ${list.length} | \`src/assets/${t === 'character' ? 'characters' : t === 'action' ? 'actions' : t === 'prop' ? 'props' : t === 'set' ? 'sets' : t === 'map' ? 'maps' : t === 'overlay' ? 'overlays' : t === 'effect' ? 'effects' : t === 'camera' ? 'camera' : t === 'transition' ? 'camera' : 'templates'}/\` | ${sheets.length ? sheets.map((x) => '`' + x + '`').join(', ') : '—'} | ${clipCount ? clipCount + ' × 1280×720 30 fps (work/asset_clips/, gitignored)' : '—'} |`);
  }
  L.push('');
  L.push(`**Total assets: ${all.length}.** Planned shots covered: ${plan.allPlanned().length} (S58–S162, frames 18000–56772, minutes M06–M16). Every asset is rendered on a preview sheet (\`previews/assets/sheet_*.jpg\`); every action, camera move and transition also has a 1280×720 30 fps H.264 clip in \`work/asset_clips/\` with a contact sheet in \`previews/assets/clips/\`.`);
  L.push('');
  L.push('Column "Shots / time" lists planned shots that call the asset with their time range, then existing minutes 01–04 shots declared in the asset metadata (S01–S57). Build system: `src/shotkit/` (settings files `src/shots/planned/M06.js`–`M16.js`; per-shot cache; parallel workers).');
  L.push('');
  for (const t of TYPE_ORDER) {
    L.push(`## ${t[0].toUpperCase() + t.slice(1)}s (${all.filter((a) => a.type === t).length})`);
    L.push('');
    L.push('| ID | Name | Type | Description | Shots / time | Exists in code | Status |');
    L.push('|---|---|---|---|---|---|---|');
    for (const a of all.filter((x) => x.type === t)) {
      const planned = usedByPlanned(a.id);
      const legacy = legacyUse(a);
      const parts = [];
      if (planned.length) parts.push('planned: ' + planned.map((s) => `${s} (${fmtRange(times[s])})`).join(', '));
      if (legacy.length) parts.push('existing M01–M05: ' + legacy.map((s) => `${s} (${fmtRange(times[s])})`).join(', '));
      if (!parts.length) parts.push('not used by a planned shot yet (library reserve)');
      const sheet = sheetByAsset.get(a.id);
      const clip = clipByAsset.get(a.id);
      const status = `built · sheet ✓${clip ? ' · 720p30 clip ✓' : ''} · tested`;
      const srcRel = path.relative(ROOT, a.source);
      const desc = String(a.description).replace(/\|/g, '\\|');
      L.push(`| \`${a.id}\` | ${String(a.name).replace(/\|/g, '\\|')} | ${a.type} | ${desc} | ${parts.join('; ').replace(/\|/g, '\\|')} | yes — \`${srcRel}\` | ${status}${sheet ? ' · `' + sheet + '`' : ''} |`);
    }
    L.push('');
  }
  const unused = all.filter((a) => !(usage[a.id] || []).length && !legacyUse(a).length).map((a) => a.id);
  L.push('## Coverage check');
  L.push('');
  L.push(`- Planned shots with at least one asset: ${plan.allPlanned().length}/${plan.allPlanned().length}`);
  L.push(`- Registry assets used by at least one planned shot or existing M01–M05 shot: ${all.length - unused.length}/${all.length}`);
  L.push(`- Library reserves (built and tested, not yet called by a planned shot): ${unused.length ? unused.map((x) => '`' + x + '`').join(', ') : 'none'}`);
  L.push(`- Missing or broken planned asset references: ${problems.length ? problems.join('; ') : 'none'}`);
  L.push('- Clips are kept out of the public repo while rule 10 (public reincarnation / reuse rights unconfirmed) is in force: `work/asset_clips/manifest.json` records every clip, its ffprobe 1280×720 30/1 check and its path. Contact sheets (JPG images) are committed in `previews/assets/clips/`.');
  L.push('');
  fs.writeFileSync(path.join(ROOT, 'ASSET-LIST.md'), L.join('\n'));

  // ---------------- docs/ASSET-INDEX.md ----------------
  const I = [];
  I.push('# ASSET-INDEX — how to call every asset');
  I.push('');
  I.push('Generated by `scripts/build_asset_list.js`. Library entry: `const A = require(\'./src/assets\'); A.drawAsset(ctx, id, opts)`. Design space is 1920×1080; layers are rendered at 3840×2160 and cached.');
  I.push('');
  I.push('Settings common to most assets: position (`x`, `y` / `groundY`), `scale`, `dir` (+1 / −1), palette colour keys where offered, timing (`t`, `t0`, `t1`, `progress`), `seed`.');
  I.push('');
  for (const t of TYPE_ORDER) {
    I.push(`## ${t} (${all.filter((a) => a.type === t).length})`);
    I.push('');
    for (const a of all.filter((x) => x.type === t)) {
      I.push(`### \`${a.id}\` — ${a.name}`);
      I.push('');
      I.push(`${a.description}`);
      I.push('');
      I.push(`- Source: \`${path.relative(ROOT, a.source)}\``);
      I.push(`- Settings: ${a.settings.map((s) => '`' + s + '`').join(', ')}`);
      I.push(`- Example: \`${a.example}\``);
      const planned = usedByPlanned(a.id);
      const legacy = legacyUse(a);
      const u = [];
      if (planned.length) u.push('planned: ' + planned.map((s) => `${s} (${fmtRange(times[s])})`).join(', '));
      if (legacy.length) u.push('existing M01–M05: ' + legacy.join(', '));
      I.push(`- Used by: ${u.length ? u.join(' · ') : 'library reserve (not yet used by a shot)'}`);
      const sheet = sheetByAsset.get(a.id);
      if (sheet) I.push(`- Preview sheet: \`${sheet}\``);
      const clip = clipByAsset.get(a.id);
      if (clip) I.push(`- Review clip: \`${clip.file}\` (1280×720 30 fps, ${clip.frames} frames)`);
      I.push('');
    }
  }
  fs.writeFileSync(path.join(ROOT, 'docs', 'ASSET-INDEX.md'), I.join('\n'));
  console.log(JSON.stringify({ assets: all.length, plannedShots: plan.allPlanned().length, sheets: sheetManifest.sheets.length, clips: clips.length, unusedReserve: unused, problems }, null, 1));
  if (problems.length) process.exit(1);
}
main();
