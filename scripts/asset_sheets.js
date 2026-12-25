#!/usr/bin/env node
'use strict';
// Builds a preview sheet (JPG, 1600x1000, 4x3 cells) for every asset in src/assets.
// Every asset is drawn through drawAsset with its own example/exampleOpts. No asset is skipped.
// Output: previews/assets/sheet_<type>_<n>.jpg and previews/assets/asset_sheets_manifest.json
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const A = require('../src/assets');
const { registerFonts } = require('../src/engine/draw');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'previews', 'assets');
const TYPES = ['character', 'action', 'prop', 'set', 'map', 'overlay', 'effect', 'camera', 'transition', 'template'];
const COLS = 3, ROWS = 2, PER_SHEET = COLS * ROWS;
const SHEET_W = 1600, CELL_W = 512, CELL_H = 288, PAD = 16, CAP_H = 34, HEAD_H = 46;

function drawExample(ctx, a) {
  const o = { ...(a.exampleOpts || {}) };
  if (a.type === 'camera') o.draw = (c) => { c.fillStyle = '#658461'; c.fillRect(0, 0, 1920, 1080); c.fillStyle = '#0D2930'; c.fillRect(0, 860, 1920, 220); c.fillStyle = '#FFBC53'; c.fillRect(820, 420, 280, 240); c.fillStyle = '#F5DFAC'; c.fillRect(880, 480, 160, 120); };
  if (a.type === 'transition') {
    o.a = (c) => { c.fillStyle = '#12363C'; c.fillRect(0, 0, 1920, 1080); c.fillStyle = '#6FD7D9'; c.fillRect(140, 160, 640, 420); c.fillStyle = '#F5DFAC'; c.beginPath(); c.arc(460, 700, 120, 0, Math.PI * 2); c.fill(); };
    o.b = (c) => { c.fillStyle = '#BD5933'; c.fillRect(0, 0, 1920, 1080); c.fillStyle = '#FFBC53'; c.fillRect(1120, 300, 520, 520); };
    if (o.progress === undefined || o.progress === null) o.progress = 0.55;
  }
  A.drawAsset(ctx, a.id, o);
}

function main() {
  registerFonts();
  fs.mkdirSync(OUT, { recursive: true });
  const all = A.listAssets();
  const manifest = { generatedAt: new Date().toISOString(), total: all.length, sheets: [], types: {} };
  const cellCv = createCanvas(CELL_W, CELL_H), cellCtx = cellCv.getContext('2d');
  for (const type of TYPES) {
    const list = all.filter((a) => a.type === type);
    manifest.types[type] = list.length;
    for (let start = 0, part = 1; start < list.length; start += PER_SHEET, part++) {
      const chunk = list.slice(start, start + PER_SHEET);
      const cv = createCanvas(SHEET_W, HEAD_H + ROWS * (CELL_H + PAD + CAP_H) + PAD);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#0D2026'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#F5DFAC'; ctx.font = 'bold 24px "Barlow Condensed", sans-serif'; ctx.textBaseline = 'middle';
      ctx.fillText(`${type.toUpperCase()} — sheet ${part} (${start + 1}–${start + chunk.length} of ${list.length})`, PAD, HEAD_H / 2 + 4);
      chunk.forEach((a, i) => {
        const col = i % COLS, row = Math.floor(i / COLS);
        const x = PAD + col * (CELL_W + PAD), y = HEAD_H + row * (CELL_H + PAD + CAP_H);
        cellCtx.setTransform(1, 0, 0, 1, 0, 0);
        cellCtx.fillStyle = '#123039'; cellCtx.fillRect(0, 0, CELL_W, CELL_H);
        try {
          cellCtx.save(); cellCtx.scale(CELL_W / 1920, CELL_H / 1080);
          let failed = null;
          try { drawExample(cellCtx, a); } catch (e) { failed = e.message; }
          cellCtx.restore();
          if (failed) {
            cellCtx.fillStyle = '#BD3D33'; cellCtx.fillRect(8, 8, CELL_W - 16, 36);
            cellCtx.fillStyle = '#fff'; cellCtx.font = '14px sans-serif'; cellCtx.textAlign = 'left'; cellCtx.textBaseline = 'middle';
            cellCtx.fillText('ERROR: ' + failed.slice(0, 44), 14, 26);
          }
        } catch (e) { /* draw failure reported below */ }
        ctx.drawImage(cellCv, x, y);
        ctx.strokeStyle = 'rgba(245,223,172,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, CELL_W, CELL_H);
        ctx.fillStyle = '#F5DFAC'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(a.id, x + 2, y + CELL_H + 3);
        ctx.fillStyle = '#A8C4BE'; ctx.font = '13px sans-serif';
        ctx.fillText(String(a.name || '').slice(0, 46), x + 2, y + CELL_H + 19);
      });
      const file = path.join(OUT, `sheet_${type}_${part}.jpg`);
      fs.writeFileSync(file, cv.toBuffer('image/jpeg', 88));
      manifest.sheets.push({ type, part, file: path.relative(ROOT, file), count: chunk.length, assets: chunk.map((a) => a.id), width: cv.width, height: cv.height });
      console.log('sheet', path.relative(ROOT, file), chunk.length, 'assets');
    }
  }
  fs.writeFileSync(path.join(OUT, 'asset_sheets_manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify({ total: manifest.total, types: manifest.types, sheets: manifest.sheets.length }));
}
main();
