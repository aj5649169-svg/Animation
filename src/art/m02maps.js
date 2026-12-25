'use strict';
// M02 original top-down plates: territory block map (S14), survey transect diagram (S17)
// and the generic "in most wars" push map (S19/S20). All drawn from scratch in the ANT WARS
// palette; every visible designed element is counted through the DetailTracker.
const { PAL, rgba, mix } = require('./palette');
const { makeRng, clamp, lerp, smoothstep, easeInOut, easeOutCubic, TAU } = require('../engine/util');
const { makeGrainTile, roundRect } = require('../engine/draw');
const { clampFont } = require('../engine/type');

const W = 1920, H = 1080;

function paperBackdrop(g, createCanvas, seed) {
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#F1D8A2'); bg.addColorStop(0.55, '#EBD09A'); bg.addColorStop(1, '#DEC089');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(createCanvas, 512, seed), 'repeat');
  g.save(); g.globalAlpha = 0.5; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
}

function mapFrame(g, x0, y0, x1, y1) {
  g.strokeStyle = rgba(PAL.ink, 0.9); g.lineWidth = 4; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = rgba(PAL.ink, 0.55); g.lineWidth = 1.6; g.strokeRect(x0 + 9, y0 + 9, x1 - x0 - 18, y1 - y0 - 18);
  g.strokeStyle = rgba(PAL.goldPale, 0.5); g.lineWidth = 1; g.strokeRect(x0 + 3, y0 + 3, x1 - x0 - 6, y1 - y0 - 6);
}

// =====================================================================================
// S14 — territory map: a suburban block map, the front line drawn across it.
// =====================================================================================
function buildTerritory(env) {
  const tracker = env.tracker;
  const rng = makeRng('m02-territory-v1');
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  paperBackdrop(g, env.createCanvas, 31);
  tracker.add('bg', 'paper_grain');

  // map window
  const X0 = 120, Y0 = 130, X1 = 1800, Y1 = 900;
  const wgrad = g.createLinearGradient(X0, Y0, X1, Y1);
  wgrad.addColorStop(0, '#E4C68E'); wgrad.addColorStop(1, '#D6B57C');
  g.fillStyle = wgrad; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  tracker.add('bg', 'map_window');
  // frame ticks all around (24)
  for (let i = 0; i < 24; i++) {
    const tx = X0 + 12 + (i / 23) * (X1 - X0 - 24);
    g.strokeStyle = rgba(PAL.ink, 0.6); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx, Y0 - 4); g.lineTo(tx, Y0 + 10); g.stroke();
    tracker.add('fg', 'frame_ticks');
  }
  g.save();
  g.beginPath(); g.rect(X0, Y0, X1 - X0, Y1 - Y0); g.clip();

  // street grid: 4 avenues + 5 streets
  const avenuesY = [262, 442, 622, 802], streetsX = [330, 630, 930, 1230, 1530];
  g.fillStyle = 'rgba(205,175,122,0.85)';
  for (const y of avenuesY) g.fillRect(X0, y - 22, X1 - X0, 44);
  for (const x of streetsX) g.fillRect(x - 20, Y0, 40, Y1 - Y0);
  g.strokeStyle = rgba(PAL.inkSoft, 0.5); g.lineWidth = 2;
  for (const y of avenuesY) { g.beginPath(); g.moveTo(X0, y - 22); g.lineTo(X1, y - 22); g.moveTo(X0, y + 22); g.lineTo(X1, y + 22); g.stroke(); }
  for (const x of streetsX) { g.beginPath(); g.moveTo(x - 20, Y0); g.lineTo(x - 20, Y1); g.moveTo(x + 20, Y0); g.lineTo(x + 20, Y1); g.stroke(); }
  // street centre dashes (counted)
  g.strokeStyle = rgba(PAL.ink, 0.5); g.lineWidth = 2.4; g.setLineDash([14, 14]);
  for (const y of avenuesY) { g.beginPath(); g.moveTo(X0, y); g.lineTo(X1, y); g.stroke(); for (let k = 0; k < 8; k++) tracker.add('bg', 'street_dashes'); }
  for (const x of streetsX) { g.beginPath(); g.moveTo(x, Y0); g.lineTo(x, Y1); g.stroke(); for (let k = 0; k < 5; k++) tracker.add('bg', 'street_dashes'); }
  g.setLineDash([]);

  // blocks between streets/avenues: roofs, lawns, trees, garden rows, driveways
  const colX = [X0, ...streetsX, X1], rowY = [Y0, ...avenuesY, Y1];
  const roofs = [], trees = [];
  for (let ci = 0; ci < colX.length - 1; ci++) {
    for (let ri = 0; ri < rowY.length - 1; ri++) {
      const bx0 = colX[ci] + 30, bx1 = colX[ci + 1] - 30, by0 = rowY[ri] + 32, by1 = rowY[ri + 1] - 32;
      if (bx1 - bx0 < 80 || by1 - by0 < 60) continue;
      tracker.add('bg', 'city_blocks');
      // lawn patch
      g.fillStyle = rgba(PAL.leaf, 0.22 + rng.range(0, 0.1));
      g.beginPath(); g.ellipse((bx0 + bx1) / 2 + rng.range(-10, 10), (by0 + by1) / 2 + rng.range(-6, 6), (bx1 - bx0) * 0.40, (by1 - by0) * 0.38, 0, 0, TAU); g.fill();
      tracker.add('bg', 'lawn_patches');
      // 2 roofs per block
      for (let k = 0; k < 2; k++) {
        const rw = rng.range(42, 64), rh = rng.range(30, 42);
        const rx = lerp(bx0 + rw * 0.6, bx1 - rw * 0.6, k === 0 ? 0.18 : 0.82) + rng.range(-6, 6), ry = (by0 + by1) / 2 + rng.range(-10, 10);
        g.fillStyle = 'rgba(20,16,10,0.22)'; g.fillRect(rx - rw / 2 + 3, ry - rh / 2 + 4, rw, rh);
        g.fillStyle = k === 0 ? '#B9683F' : '#9B5637'; g.fillRect(rx - rw / 2, ry - rh / 2, rw, rh);
        g.strokeStyle = rgba(PAL.ink, 0.7); g.lineWidth = 1.6; g.strokeRect(rx - rw / 2, ry - rh / 2, rw, rh);
        g.beginPath(); g.moveTo(rx - rw / 2, ry); g.lineTo(rx, ry - rh / 2); g.lineTo(rx + rw / 2, ry); g.stroke();
        tracker.add('bg', 'roofs'); roofs.push([rx, ry, rw, rh]);
      }
      // driveway strip from roof to nearest street
      if (rng.chance(0.6)) {
        const dx = bx0 + rng.range(10, Math.max(12, bx1 - bx0 - 24));
        g.fillStyle = 'rgba(226,203,158,0.8)'; g.fillRect(dx, by0 - 4, 10, rng.range(26, 50));
        tracker.add('bg', 'driveways');
      }
      // garden rows (small parallel strokes) in some blocks
      if (rng.chance(0.5)) {
        const gx = bx1 - 46, gy = by0 + 8;
        g.strokeStyle = rgba(PAL.leafDark, 0.6); g.lineWidth = 2;
        for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(gx, gy + j * 6); g.lineTo(gx + 30, gy + j * 6 - 4); g.stroke(); tracker.add('bg', 'garden_rows'); }
      }
      // tree crowns
      const nt = rng.int(1, 2);
      for (let k = 0; k < nt; k++) {
        const tx = rng.range(bx0 + 6, bx1 - 6), ty = rng.range(by0 + 6, by1 - 6), tr = rng.range(9, 15);
        g.fillStyle = 'rgba(20,26,14,0.22)'; g.beginPath(); g.arc(tx + 3, ty + 3, tr, 0, TAU); g.fill();
        g.fillStyle = rng.chance(0.5) ? '#5E7F5B' : '#6F8D63'; g.beginPath(); g.arc(tx, ty, tr, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,224,160,0.28)'; g.beginPath(); g.arc(tx - tr * 0.3, ty - tr * 0.3, tr * 0.5, 0, TAU); g.fill();
        g.strokeStyle = rgba(PAL.leafDeep, 0.55); g.lineWidth = 1.3; g.beginPath(); g.arc(tx, ty, tr, 0, TAU); g.stroke();
        tracker.add('bg', 'tree_crowns'); trees.push([tx, ty, tr]);
      }
    }
  }
  // parked cars along avenues (10)
  const carPos = [[220, 262], [760, 262], [1420, 262], [520, 442], [1680, 442], [200, 622], [1050, 622], [1360, 802], [640, 802], [1710, 802]];
  for (const [cx, cy] of carPos) {
    g.fillStyle = '#2C5158'; roundRect(g, cx - 16, cy + 8, 32, 13, 4); g.fill();
    g.fillStyle = '#8FB9BA'; roundRect(g, cx - 9, cy + 10, 18, 6, 2); g.fill();
    tracker.add('bg', 'parked_cars');
  }
  // lot corner marks (20)
  for (let i = 0; i < 20; i++) {
    const lx = 180 + (i % 10) * 168 + rng.range(-10, 10), ly = (i < 10 ? 210 : 850) + rng.range(-8, 8);
    g.strokeStyle = rgba(PAL.clayDark, 0.6); g.lineWidth = 2;
    g.beginPath(); g.moveTo(lx - 6, ly); g.lineTo(lx, ly); g.lineTo(lx, ly - 6); g.moveTo(lx + 6, ly); g.lineTo(lx, ly); g.lineTo(lx, ly + 6); g.stroke();
    tracker.add('fg', 'lot_corner_marks');
  }
  // survey crosses grid (36)
  for (let i = 0; i < 36; i++) {
    const sx = 200 + (i % 9) * 178, sy = 196 + Math.floor(i / 9) * 190;
    g.strokeStyle = rgba(PAL.overlayCyan, 0.7); g.lineWidth = 2;
    g.beginPath(); g.moveTo(sx - 7, sy); g.lineTo(sx + 7, sy); g.moveTo(sx, sy - 7); g.lineTo(sx, sy + 7); g.stroke();
    tracker.add('fg', 'survey_crosses');
  }
  // locator pins (8) at chosen streets
  const pins = [[330, 442], [630, 262], [930, 622], [1230, 442], [1530, 802], [330, 802], [1530, 262], [630, 802]];
  for (const [px, py] of pins) {
    g.fillStyle = PAL.overlayAmber; g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(20,14,8,0.8)'; g.lineWidth = 1.6; g.stroke();
    g.beginPath(); g.moveTo(px, py - 5); g.lineTo(px, py - 18); g.stroke();
    g.fillStyle = PAL.overlayAmber; g.beginPath(); g.moveTo(px, py - 18); g.lineTo(px + 12, py - 14); g.lineTo(px, py - 10); g.closePath(); g.fill();
    tracker.add('fg', 'locator_pins');
  }

  // front line geometry (shared with the animated overlay)
  const line = [[150, 806], [286, 768], [420, 698], [556, 706], [694, 628], [818, 606], [930, 526], [1060, 546], [1182, 456], [1320, 474], [1452, 394], [1580, 412], [1690, 326], [1782, 300]];
  let total = 0; const segLen = [];
  for (let i = 1; i < line.length; i++) { const d = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); segLen.push(d); total += d; }
  const P = (d) => {
    let rem = clamp(d, 0, total);
    for (let i = 0; i < segLen.length; i++) {
      if (rem <= segLen[i] || i === segLen.length - 1) { const u = rem / segLen[i]; return [lerp(line[i][0], line[i + 1][0], u), lerp(line[i][1], line[i + 1][1], u)]; }
      rem -= segLen[i];
    }
    return line[line.length - 1];
  };
  // static soft underlay of the future line corridor + milestone ticks (30, one per mile on the approx scale)
  const MI = total / 30;
  for (let k = 1; k <= 30; k++) {
    const p = P(k * MI - MI * 0.5), pa = P(k * MI - MI * 0.5 - 6), pb = P(k * MI - MI * 0.5 + 6);
    const tx = -(pb[1] - pa[1]), ty = pb[0] - pa[0]; const tl = Math.hypot(tx, ty) || 1;
    g.strokeStyle = rgba(PAL.ink, 0.75); g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(p[0] - tx / tl * 8, p[1] - ty / tl * 8); g.lineTo(p[0] + tx / tl * 8, p[1] + ty / tl * 8); g.stroke();
    tracker.add('fg', 'milestone_ticks');
    if (k % 5 === 0 && k < 30) {
      const lp = P(k * MI - MI * 0.5);
      g.fillStyle = rgba(PAL.ink, 0.82); g.font = clampFont('600 15px "Inter"'); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(k), lp[0] + tx / tl * 22, lp[1] + ty / tl * 22 + (k < 15 ? -2 : 2));
      tracker.add('fg', 'milestone_labels');
    }
  }
  // end cap arrowhead at the line end
  g.fillStyle = rgba(PAL.overlayAmber, 0.95); g.strokeStyle = rgba(PAL.ink, 0.8); g.lineWidth = 2;
  g.beginPath(); g.moveTo(1798, 292); g.lineTo(1764, 284); g.lineTo(1774, 314); g.closePath(); g.fill(); g.stroke();
  tracker.add('fg', 'line_arrowhead');

  // scale bar (bottom-left inside the window): 5 mi = 260 design px
  g.fillStyle = 'rgba(13,41,48,0.88)'; g.strokeStyle = rgba(PAL.overlayAmber, 0.6); g.lineWidth = 1.6;
  roundRect(g, 150, 846, 310, 44, 6); g.fill(); g.stroke();
  const sbx = 166, sby = 872, miPx = MI;
  g.fillStyle = PAL.parchment; g.fillRect(sbx, sby, miPx * 5, 6);
  g.fillStyle = PAL.parchmentShade; g.fillRect(sbx + miPx * 2.5, sby, miPx * 2.5, 6);
  for (let i = 0; i <= 5; i++) { g.fillStyle = PAL.parchment; g.fillRect(sbx + i * miPx - 1, sby - 5, 2, 16); }
  g.fillStyle = PAL.goldPale; g.font = clampFont('600 15px "Inter"'); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText('0', sbx - 2, sby - 8); g.fillText('5 mi', sbx + miPx * 5 - 20, sby - 8);
  g.fillStyle = rgba(PAL.parchment, 0.8); g.font = clampFont('italic 400 14px "EB Garamond Italic"'); g.fillText('approximate block scale', sbx + miPx * 5 + 16, sby + 4);
  tracker.add('fg', 'scale_bar');
  g.restore(); // window clip

  mapFrame(g, 60, 60, 1860, 1020);
  // footer
  g.fillStyle = rgba(PAL.inkSoft, 0.9); g.font = clampFont('600 19px "Inter"'); g.textAlign = 'right'; g.textBaseline = 'alphabetic';
  g.fillText('TERRITORY MAP · ILLUSTRATIVE FRONT LINE', 1770, 964);
  g.restore();
  return { layer, line, P, total, MI, closest: (pt) => { let best = 0, bd = 1e9; for (let d = 0; d <= total; d += 8) { const p = P(d); const dd = Math.hypot(p[0] - pt[0], p[1] - pt[1]); if (dd < bd) { bd = dd; best = d; } } return best; } };
}

// =====================================================================================
// S17 — survey transect diagram: quadrats along the front line; ≈30,000,000 a year (estimate).
// =====================================================================================
function buildSurvey(env) {
  const tracker = env.tracker;
  const rng = makeRng('m02-survey-v1');
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0B252C'); bg.addColorStop(1, '#123841');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 41), 'repeat');
  g.save(); g.globalAlpha = 0.35; g.fillStyle = grain; g.fillRect(0, 0, W, H); g.restore();
  tracker.add('bg', 'diagram_ground');
  // panel frames
  g.strokeStyle = rgba(PAL.goldPale, 0.55); g.lineWidth = 3;
  roundRect(g, 90, 90, 1740, 900, 18); g.stroke();
  g.strokeStyle = rgba(PAL.overlayCyan, 0.35); g.lineWidth = 2;
  roundRect(g, 104, 104, 1712, 872, 14); g.stroke();
  tracker.add('bg', 'panel_frames');
  // background strata / contour lines outside the band
  for (let i = 0; i < 10; i++) {
    const y = 178 + i * 22; g.strokeStyle = rgba(PAL.overlayCyan, 0.10); g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(130, y); g.bezierCurveTo(560, y - 14, 1200, y + 12, 1790, y - 4); g.stroke();
    tracker.add('bg', 'strata_lines');
  }
  for (let i = 0; i < 18; i++) {
    const y = 640 + (i % 6) * 9, x = 160 + i * 88;
    g.strokeStyle = rgba(PAL.leaf, 0.14); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y + 340); g.lineTo(x + 34, y + 332); g.stroke();
    tracker.add('bg', 'contour_lines');
  }
  // title
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = PAL.parchment; g.font = clampFont('600 44px "EB Garamond"'); g.fillText('Surveying the front line', 140, 172);
  g.fillStyle = rgba(PAL.parchment, 0.75); g.font = clampFont('italic 500 23px "EB Garamond Italic"'); g.fillText('illustrative transect diagram · not to scale', 142, 204);
  // transect band
  const BX0 = 140, BX1 = 1780, BY0 = 330, BY1 = 600, CY = 465;
  const bandG = g.createLinearGradient(0, BY0, 0, BY1);
  bandG.addColorStop(0, '#1B444A'); bandG.addColorStop(0.5, '#0F2F37'); bandG.addColorStop(1, '#1B444A');
  g.fillStyle = bandG; g.fillRect(BX0, BY0, BX1 - BX0, BY1 - BY0);
  tracker.add('bg', 'zone_band');
  // gravel chips inside the band (72)
  for (let i = 0; i < 72; i++) {
    const cx = rng.range(BX0 + 14, BX1 - 14), cy = rng.range(BY0 + 12, BY1 - 12), cr = rng.range(1.6, 4.2);
    g.fillStyle = rng.chance(0.5) ? rgba(PAL.parchmentShade, rng.range(0.25, 0.5)) : rgba(PAL.clayLight, rng.range(0.2, 0.42));
    g.beginPath(); g.ellipse(cx, cy, cr, cr * rng.range(0.55, 0.85), rng.range(0, 3), 0, TAU); g.fill();
    tracker.add('bg', 'gravel_chips');
  }
  // dashed zone borders (counted per dash)
  for (const [yy, col] of [[BY0, PAL.overlayAmber], [BY1, PAL.overlayCyan]]) {
    g.strokeStyle = rgba(col, 0.8); g.lineWidth = 3; g.setLineDash([16, 10]);
    g.beginPath(); g.moveTo(BX0, yy); g.lineTo(BX1, yy); g.stroke(); g.setLineDash([]);
    for (let k = 0; k < 24; k++) tracker.add('bg', 'border_dashes');
  }
  // inner dead-zone strip tint
  g.fillStyle = rgba(PAL.overlayAmber, 0.06); g.fillRect(BX0, CY - 36, BX1 - BX0, 72);
  // survey crosses (36) in a grid above/below the band
  for (let i = 0; i < 36; i++) {
    const sx = 200 + (i % 12) * 138, sy = (i < 12 ? 252 : i < 24 ? 296 : 640) + ((i * 7) % 3) * 6;
    g.strokeStyle = rgba(PAL.overlayCyan, 0.6); g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(sx - 6, sy); g.lineTo(sx + 6, sy); g.moveTo(sx, sy - 6); g.lineTo(sx, sy + 6); g.stroke();
    tracker.add('fg', 'survey_crosses');
  }
  // quadrats (10) centred on the line
  const quadX = [];
  for (let i = 0; i < 10; i++) {
    const qx = 232 + i * 155; quadX.push(qx);
    g.fillStyle = rgba(PAL.overlayCyan, 0.10); g.fillRect(qx - 30, CY - 30, 60, 60);
    g.strokeStyle = rgba(PAL.overlayCyan, 0.85); g.lineWidth = 2.2; g.strokeRect(qx - 30, CY - 30, 60, 60);
    g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(qx - 30, CY - 16); g.lineTo(qx - 30, CY - 30); g.lineTo(qx - 16, CY - 30);
    g.moveTo(qx + 30, CY + 16); g.lineTo(qx + 30, CY + 30); g.lineTo(qx + 16, CY + 30); g.stroke();
    tracker.add('fg', 'quadrats');
  }
  // pegs with flags (14) along the borders
  for (let i = 0; i < 14; i++) {
    const px = 186 + i * 120, top = i % 2 === 0;
    const py = top ? BY0 - 26 : BY1 + 26; const fy = top ? py + 22 : py - 22;
    g.strokeStyle = PAL.parchment; g.lineWidth = 2.4; g.beginPath(); g.moveTo(px, py); g.lineTo(px, fy); g.stroke();
    g.fillStyle = top ? PAL.overlayAmber : PAL.overlayCyan;
    g.beginPath(); g.moveTo(px, fy); g.lineTo(px + 16, fy + (top ? 5 : -5)); g.lineTo(px, fy + (top ? 10 : -10)); g.closePath(); g.fill();
    tracker.add('fg', 'pegs');
  }
  // scale ticks row (16) under the band
  for (let i = 0; i < 16; i++) {
    const tx = 180 + i * 102;
    g.strokeStyle = rgba(PAL.parchment, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(tx, 610); g.lineTo(tx, i % 4 === 0 ? 628 : 620); g.stroke();
    tracker.add('fg', 'scale_ticks');
  }
  // lower-left readout panel
  g.fillStyle = 'rgba(7,26,31,0.72)'; g.strokeStyle = rgba(PAL.goldPale, 0.45); g.lineWidth = 2;
  roundRect(g, 140, 660, 960, 280, 12); g.fill(); g.stroke();
  g.fillStyle = rgba(PAL.parchment, 0.82); g.font = clampFont('600 22px "Inter"'); g.textAlign = 'left';
  g.fillText('ESTIMATED CASUALTIES ALONG THIS FRONT LINE', 176, 702);
  g.fillStyle = PAL.goldPale; g.font = clampFont('600 78px "EB Garamond"'); g.textAlign = 'left';
  g.fillText('≈ 30,000,000', 172, 796);
  g.fillStyle = rgba(PAL.parchment, 0.86); g.font = clampFont('italic 500 25px "EB Garamond Italic"'); g.fillText('workers a year, by researchers\u2019 estimate', 176, 838);
  g.fillStyle = rgba(PAL.parchment, 0.55); g.font = clampFont('400 19px "Inter"'); g.fillText('published figures vary · a modelled estimate, not a census', 176, 900);
  // estimate badge (pulsing outline)
  g.strokeStyle = rgba(PAL.overlayAmber, 0.9); g.lineWidth = 2.4; roundRect(g, 846, 674, 218, 40, 8); g.stroke();
  g.fillStyle = PAL.overlayAmber; g.font = clampFont('600 20px "Inter"'); g.textAlign = 'center'; g.fillText('ESTIMATE', 955, 701);
  tracker.add('fg', 'estimate_badge');
  // lower-right tally sheet panel
  g.fillStyle = 'rgba(7,26,31,0.72)'; g.strokeStyle = rgba(PAL.overlayCyan, 0.4); g.lineWidth = 2;
  roundRect(g, 1140, 660, 640, 280, 12); g.fill(); g.stroke();
  g.fillStyle = rgba(PAL.parchment, 0.82); g.font = clampFont('600 21px "Inter"'); g.textAlign = 'left'; g.fillText('FIELD TALLIES · ILLUSTRATIVE SAMPLE', 1168, 702);
  // tally strokes (28 strokes in 7 groups of 4)
  for (let grp = 0; grp < 7; grp++) {
    const gx = 1180 + grp * 82, gy = 742 + (grp % 2) * 64;
    for (let s = 0; s < 4; s++) {
      g.strokeStyle = rgba(PAL.parchment, 0.9); g.lineWidth = 3.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(gx + s * 10, gy); g.lineTo(gx + s * 10 - 3, gy + 42); g.stroke();
      tracker.add('fg', 'tally_strokes');
    }
  }
  g.strokeStyle = rgba(PAL.parchment, 0.4); g.lineWidth = 1.4; g.beginPath(); g.moveTo(1168, 880); g.lineTo(1752, 880); g.stroke();
  g.fillStyle = rgba(PAL.parchment, 0.55); g.font = clampFont('italic 400 18px "EB Garamond Italic"'); g.fillText('each group = one sampling station at the border', 1168, 910);
  tracker.add('fg', 'tally_sheet');
  for (let i = 0; i < 12; i++) { // corner registration marks on the panels
    const cx = i < 6 ? 140 + (i % 2) * 940 : 1160 + (i % 2) * 600, cy = i % 2 === 0 ? 676 : 924;
    g.strokeStyle = rgba(PAL.overlayCyan, 0.6); g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - 6, cy); g.lineTo(cx, cy); g.lineTo(cx, cy - 6); g.stroke();
    tracker.add('fg', 'registration_marks');
  }
  g.restore();
  return { layer, quadX, CY, BX0, BX1, BY0, BY1 };
}

// =====================================================================================
// S19/S20 — generic war map: "in most wars, one side pushes the line and takes territory".
// =====================================================================================
function buildWarMap(env) {
  const tracker = env.tracker;
  const rng = makeRng('m02-warmap-v1');
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  paperBackdrop(g, env.createCanvas, 57);
  tracker.add('bg', 'paper_grain');
  const X0 = 120, Y0 = 130, X1 = 1800, Y1 = 900;
  g.fillStyle = '#E1C38C'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  tracker.add('bg', 'map_window');
  // contour lines (24) in the background
  for (let i = 0; i < 24; i++) {
    const y = Y0 + 30 + i * 31;
    g.strokeStyle = rgba(PAL.clayDeep, 0.16); g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(X0 + 10, y); g.bezierCurveTo(640, y - 26 - (i % 3) * 8, 1240, y + 24 + (i % 4) * 6, X1 - 10, y - 6); g.stroke();
    tracker.add('bg', 'contour_lines');
  }
  // grid ticks (20) around the window
  for (let i = 0; i < 20; i++) {
    const tx = X0 + 20 + (i / 19) * (X1 - X0 - 40);
    g.strokeStyle = rgba(PAL.ink, 0.55); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx, Y0 - 4); g.lineTo(tx, Y0 + 9); g.moveTo(tx, Y1 + 4); g.lineTo(tx, Y1 - 9); g.stroke();
    tracker.add('bg', 'grid_ticks');
  }
  // tree symbols (16) along the margins
  for (let i = 0; i < 16; i++) {
    const tx = X0 + 60 + (i % 8) * 215, ty = (i < 8 ? Y0 - 34 : Y1 + 44) + (i % 2) * 4;
    g.fillStyle = rgba(PAL.leafDark, 0.8); g.beginPath(); g.arc(tx, ty, 9, 0, TAU); g.fill();
    g.fillStyle = rgba(PAL.goldPale, 0.25); g.beginPath(); g.arc(tx - 3, ty - 3, 4, 0, TAU); g.fill();
    tracker.add('bg', 'tree_symbols');
  }
  // territory tile grid: 8 cols x 4 rows
  const COLS = 8, ROWS = 4, TX0 = 180, TY0 = 210, TW = 200, TH = 156;
  const tiles = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) tiles.push({ c, r, x: TX0 + c * TW + 5, y: TY0 + r * TH + 5, w: TW - 10, h: TH - 10 });
  tracker.add('bg', 'territory_tiles', tiles.length);
  // hatch strokes inside tiles (2 per tile, drawn under the tint: count 64)
  tracker.add('bg', 'field_hatch', tiles.length * 2);
  // road dashes (12) along a diagonal track outside the tile grid
  g.strokeStyle = rgba(PAL.inkSoft, 0.55); g.lineWidth = 3; g.setLineDash([16, 14]);
  g.beginPath(); g.moveTo(X0 + 20, Y1 - 24); g.lineTo(X1 - 20, Y1 - 24); g.stroke(); g.setLineDash([]);
  for (let k = 0; k < 12; k++) tracker.add('bg', 'road_dashes');
  // survey crosses (30) in a grid over the map
  for (let i = 0; i < 30; i++) {
    const sx = 200 + (i % 10) * 170, sy = 190 + Math.floor(i / 10) * 300;
    g.strokeStyle = rgba(PAL.overlayCyan, 0.55); g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(sx - 6, sy); g.lineTo(sx + 6, sy); g.moveTo(sx, sy - 6); g.lineTo(sx, sy + 6); g.stroke();
    tracker.add('fg', 'survey_crosses');
  }
  // corner brackets (12)
  for (let i = 0; i < 12; i++) {
    const bx = 170 + (i % 6) * 310, by = i < 6 ? 170 : 892;
    g.strokeStyle = rgba(PAL.overlayAmber, 0.8); g.lineWidth = 3;
    g.beginPath(); g.moveTo(bx, by + 8); g.lineTo(bx, by); g.lineTo(bx + 8, by); g.stroke();
    tracker.add('fg', 'corner_brackets');
  }
  // flags (6) planted at captured objectives
  const flagPos = [[6, 0], [6, 1], [5, 2], [5, 3], [7, 1], [7, 2]];
  for (const [c, r] of flagPos) {
    const fx = TX0 + c * TW + TW / 2, fy = TY0 + r * TH + 44;
    g.strokeStyle = PAL.ink; g.lineWidth = 2.4; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 26); g.stroke();
    g.fillStyle = PAL.overlayAmber; g.beginPath(); g.moveTo(fx, fy - 26); g.lineTo(fx + 20, fy - 20); g.lineTo(fx, fy - 13); g.closePath(); g.fill();
    tracker.add('fg', 'objective_flags');
  }
  // border posts (24 studs along the window edges)
  for (let i = 0; i < 24; i++) {
    const k = i % 6, side = Math.floor(i / 6);
    const px = side < 2 ? X0 + 40 + k * 320 : (side === 2 ? X0 + 18 : X1 - 18), py = side < 2 ? (side === 0 ? Y0 + 18 : Y1 - 18) : Y0 + 90 + k * 150;
    g.fillStyle = PAL.ink; g.beginPath(); g.arc(px, py, 7, 0, TAU); g.fill();
    g.fillStyle = PAL.goldPale; g.beginPath(); g.arc(px, py, 3.2, 0, TAU); g.fill();
    tracker.add('fg', 'border_posts');
  }
  // road markers (16) along the bottom track
  for (let i = 0; i < 16; i++) {
    const mx = X0 + 36 + i * 102;
    g.fillStyle = PAL.overlayAmber; g.beginPath(); g.arc(mx, Y1 - 24, 4.2, 0, TAU); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.8); g.lineWidth = 1.4; g.stroke();
    tracker.add('fg', 'road_markers');
  }
  // parcel stakes (12) on the yet-standing side
  for (let i = 0; i < 12; i++) {
    const c = 7 - (i % 2), r = i % 4, sx2 = TX0 + c * TW + 40 + (i % 3) * 52, sy2 = TY0 + r * TH + (i % 2 ? 112 : 36);
    g.strokeStyle = PAL.ink; g.lineWidth = 2.2; g.beginPath(); g.moveTo(sx2, sy2); g.lineTo(sx2, sy2 - 14); g.stroke();
    g.fillStyle = PAL.overlayCyan; g.beginPath(); g.arc(sx2, sy2 - 16, 3.6, 0, TAU); g.fill();
    tracker.add('fg', 'parcel_stakes');
  }
  mapFrame(g, 60, 60, 1860, 1020);
  g.fillStyle = rgba(PAL.inkSoft, 0.9); g.font = clampFont('600 19px "Inter"'); g.textAlign = 'right'; g.textBaseline = 'alphabetic';
  g.fillText('GENERIC WAR MAP · ILLUSTRATIVE', 1768, 960);
  g.restore();
  return { layer, tiles, TX0, TY0, TW, TH, COLS, ROWS };
}

module.exports = { buildTerritory, buildSurvey, buildWarMap };
