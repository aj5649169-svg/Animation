'use strict';
// Shot timeline: docs/shots.csv owns timing; src/final/shots.js owns the visual direction.
const fs = require('fs');
const path = require('path');
const { list: CONFIG } = require('./shots');

const FPS = 60;
const TOTAL_FRAMES = 56772;
const MINUTES = ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12', 'M13', 'M14', 'M15', 'M16'];

function parseCsv(text) {
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.length > 2 && r[0].trim());
}

let cached = null;
function load() {
  if (cached) return cached;
  const csv = fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'shots.csv'), 'utf8');
  const raw = parseCsv(csv);
  const head = raw.shift();
  const cfgById = new Map(CONFIG.map((c) => [c.id, c]));
  const csvIds = new Set();
  const shots = raw.map((r) => {
    const id = r[0].trim();
    csvIds.add(id);
    const cfg = cfgById.get(id);
    if (!cfg) throw new Error(`Missing final shot config for ${id}`);
    const startFrame = parseInt(r[1], 10), endFrame = parseInt(r[2], 10);
    const minuteIdx = Math.max(0, Math.min(15, Math.floor(startFrame / 3600)));
    return {
      id, startFrame, endFrame,
      startSec: parseFloat(r[3]), endSec: parseFloat(r[4]),
      minute: MINUTES[minuteIdx], minuteIdx,
      cue: r[6] || '', subject: r[6] || '', description: r[7] || '',
      cfg,
    };
  });
  const missingCfg = CONFIG.filter((c) => !csvIds.has(c.id)).map((c) => c.id);
  if (missingCfg.length) throw new Error(`Config shots not in CSV: ${missingCfg.join(', ')}`);
  // Validate timeline continuity.
  let prev = 0;
  for (const s of shots) {
    if (s.startFrame !== prev) throw new Error(`Timeline gap at ${s.id}: expected start ${prev}, got ${s.startFrame}`);
    if (s.endFrame <= s.startFrame) throw new Error(`Empty shot ${s.id}`);
    prev = s.endFrame;
  }
  if (prev !== TOTAL_FRAMES) throw new Error(`Last shot ends at ${prev}, expected ${TOTAL_FRAMES}`);
  const minutes = MINUTES.map((m, i) => {
    const startFrame = i * 3600;
    const endFrame = i === 15 ? TOTAL_FRAMES : (i + 1) * 3600;
    return { id: m, index: i, startFrame, endFrame, frames: endFrame - startFrame, startSec: startFrame / FPS, endSec: endFrame / FPS, shots: shots.filter((s) => s.minute === m) };
  });
  cached = { shots, minutes, byId: new Map(shots.map((s) => [s.id, s])), FPS, TOTAL_FRAMES };
  return cached;
}

function shotAtFrame(frame) {
  const { shots } = load();
  // binary search (shots cover every frame without gap)
  let lo = 0, hi = shots.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1, s = shots[mid];
    if (frame < s.startFrame) hi = mid - 1;
    else if (frame >= s.endFrame) lo = mid + 1;
    else return s;
  }
  return shots[shots.length - 1];
}

module.exports = { load, shotAtFrame, getShots: () => load().shots, getMinutes: () => load().minutes, MINUTES, FPS, TOTAL_FRAMES };
if (require.main === module) {
  const p = load();
  console.log('shots', p.shots.length);
  for (const m of p.minutes) console.log(m.id, m.startFrame + '-' + m.endFrame, m.frames, 'frames', m.shots.length, 'shots:', m.shots.map((s) => s.id).join(' '));
}
