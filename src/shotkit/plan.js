'use strict';
// Planned shot settings loader for M06-M16 (S58-S165).
// Every planned shot is a short settings object: template, camera, layer/overlay asset calls.
const fs = require('fs');
const path = require('path');
require('../assets');
const { getAsset, hasAsset } = require('../assets/registry');

const ROOT = path.join(__dirname, '..', '..');
const PLANNED_DIR = path.join(ROOT, 'src', 'shots', 'planned');
const MINUTES = ['M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12', 'M13', 'M14', 'M15', 'M16'];
const MINUTE_RANGES = {
  M06: [18000, 21600], M07: [21600, 25200], M08: [25200, 28800], M09: [28800, 32400],
  M10: [32400, 36000], M11: [36000, 39600], M12: [39600, 43200], M13: [43200, 46800],
  M14: [46800, 50400], M15: [50400, 54000], M16: [54000, 56772],
};
let cache = null;

function loadPlanned() {
  if (cache) return cache;
  const shots = [];
  for (const m of MINUTES) {
    const file = path.join(PLANNED_DIR, m + '.js');
    const list = require(file);
    for (const s of list) shots.push(s);
  }
  shots.sort((a, b) => a.start - b.start);
  cache = shots;
  return shots;
}

function reloadPlanned() { cache = null; return loadPlanned(); }
function allPlanned() { return loadPlanned(); }
function getShot(id) { const s = loadPlanned().find((x) => x.id === id); if (!s) throw new Error('unknown planned shot ' + id); return s; }
function shotsForMinute(m) { return loadPlanned().filter((s) => s.minute === m); }
function shotsInRange(a, b) {
  const list = loadPlanned();
  const i = list.findIndex((s) => s.id === a), j = list.findIndex((s) => s.id === b);
  if (i < 0 || j < 0 || j < i) throw new Error('bad range ' + a + '..' + b);
  return list.slice(i, j + 1);
}

// Walk a settings object and collect every registered asset id it calls (template, layers,
// left/right panels, overlays, camera move).
function collectAssets(shot) {
  const found = new Set();
  const visit = (v) => {
    if (v == null) return;
    if (typeof v === 'string') {
      if (hasAsset(v)) found.add(v);
      return;
    }
    if (Array.isArray(v)) { v.forEach(visit); return; }
    if (typeof v === 'object') {
      if (typeof v.asset === 'string' && hasAsset(v.asset)) found.add(v.asset);
      if (typeof v.id === 'string' && hasAsset(v.id)) found.add(v.id);
      for (const k of Object.keys(v)) if (k !== 'asset') visit(v[k]);
    }
  };
  if (shot.template) visit(shot.template);
  visit(shot.shot);
  return [...found].sort();
}
function collectCameras(shot) {
  const out = [];
  const visit = (v) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach(visit); return; }
    if (v.type && v.camera === undefined && (v.fromX !== undefined || v.from !== undefined || v.to !== undefined || v.fromX !== undefined || v.type === 'locked' || v.type === 'handheldDrift') && typeof v.type === 'string') {
      const id = 'camera.' + v.type;
      if (getAsset(id)) out.push(id);
    }
    for (const k of Object.keys(v)) visit(v[k]);
  };
  visit(shot.shot);
  return [...new Set(out)];
}

// Structural validation of the planned plan.
function validatePlan() {
  const shots = loadPlanned();
  const errors = [];
  const seen = new Set();
  for (const s of shots) {
    if (seen.has(s.id)) errors.push('duplicate shot id ' + s.id);
    seen.add(s.id);
    if (!s.id || !/^S\d{2,3}$/.test(s.id)) errors.push('bad id ' + s.id);
    if (!MINUTE_RANGES[s.minute]) errors.push(s.id + ': bad minute ' + s.minute);
    else if (s.start < MINUTE_RANGES[s.minute][0] || s.end > MINUTE_RANGES[s.minute][1]) errors.push(s.id + ': frames outside ' + s.minute);
    if (!(s.end > s.start)) errors.push(s.id + ': empty duration');
    if (!s.template || !getAsset(s.template)) errors.push(s.id + ': unknown template ' + s.template);
    else if (getAsset(s.template).type !== 'template') errors.push(s.id + ': ' + s.template + ' is not a template');
    const assets = collectAssets(s);
    if (!assets.length) errors.push(s.id + ': no assets');
    for (const id of assets) if (!getAsset(id)) errors.push(s.id + ': unknown asset ' + id);
    if (!s.title) errors.push(s.id + ': missing title');
  }
  // continuity per minute
  for (const m of MINUTES) {
    const list = shots.filter((s) => s.minute === m);
    if (!list.length) { errors.push(m + ': no shots'); continue; }
    const [a, b] = MINUTE_RANGES[m];
    if (list[0].start !== a) errors.push(m + ': first shot starts ' + list[0].start + ' not ' + a);
    if (list[list.length - 1].end !== b) errors.push(m + ': last shot ends ' + list[list.length - 1].end + ' not ' + b);
    for (let i = 1; i < list.length; i++) if (list[i].start !== list[i - 1].end) errors.push(m + ': gap/overlap between ' + list[i - 1].id + ' and ' + list[i].id);
  }
  // full coverage of 18000..56772
  if (shots.length) {
    if (shots[0].start !== 18000) errors.push('plan does not start at 18000');
    const last = shots[shots.length - 1];
    if (last.end !== 56772) errors.push('plan does not end at 56772 (ends ' + last.end + ')');
  }
  return { ok: errors.length === 0, errors, shots: shots.length };
}

// Every asset id referenced by the plan, with the shots that use it.
function usageMap() {
  const map = {};
  for (const s of loadPlanned()) {
    for (const id of collectAssets(s)) (map[id] = map[id] || []).push(s.id);
  }
  return map;
}

module.exports = { ROOT, PLANNED_DIR, MINUTES, MINUTE_RANGES, loadPlanned, reloadPlanned, allPlanned, getShot, shotsForMinute, shotsInRange, collectAssets, collectCameras, validatePlan, usageMap };
