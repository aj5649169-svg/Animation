'use strict';
// Field-notebook map plates for M01. All maps are stylized vector cartography rendered
// fresh; no external artwork or traced imagery is used.
const { PAL, rgba, mix, shade } = require('./palette');
const { makeRng, clamp, lerp, TAU } = require('../engine/util');
const { makeGrainTile, applyGrain, drawText } = require('../engine/draw');
const { clampFont } = require('../engine/type');

const W = 1920, H = 1080;

// ---------- shared helpers ----------
function makeProj(bbox, frame) {
  const [lonMin, lonMax, latMin, latMax] = bbox;
  const [x0, y0, x1, y1] = frame;
  return {
    x: (lon) => x0 + (lon - lonMin) / (lonMax - lonMin) * (x1 - x0),
    y: (lat) => y1 - (lat - latMin) / (latMax - latMin) * (y1 - y0),
    frame, bbox,
  };
}

function drawPaper(g, rng, grain) {
  // aged paper field
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#F1D8A2'); bg.addColorStop(0.45, '#EAD09A'); bg.addColorStop(1, '#D8B77E');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // paper stains
  for (let i = 0; i < 16; i++) {
    const sx = rng.range(0, W), sy = rng.range(0, H), sr = rng.range(60, 260);
    const sg = g.createRadialGradient(sx, sy, 0, sx, sy, sr);
    sg.addColorStop(0, rgba(PAL.clay, rng.range(0.03, 0.08))); sg.addColorStop(1, 'rgba(189,89,51,0)');
    g.fillStyle = sg; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  // folded crease lines (field map feel)
  g.strokeStyle = rgba(PAL.inkSoft, 0.10); g.lineWidth = 2;
  g.beginPath(); g.moveTo(W * 0.505, 20); g.lineTo(W * 0.5, H - 20); g.stroke();
  g.beginPath(); g.moveTo(20, H * 0.505); g.lineTo(W - 20, H * 0.495); g.stroke();
  applyGrain(g, grain, W, H, 0.65, 'multiply');
}

function drawMapFrame(g) {
  // double ruled border inside the 5 % safe margin
  g.strokeStyle = rgba(PAL.ink, 0.75); g.lineWidth = 4; g.strokeRect(70, 46, W - 140, H - 92);
  g.strokeStyle = rgba(PAL.ink, 0.45); g.lineWidth = 1.6; g.strokeRect(80, 56, W - 160, H - 112);
  // corner ticks
  for (const [cx, cy, sx, sy] of [[80, 56, 1, 1], [W - 80, 56, -1, 1], [80, H - 56, 1, -1], [W - 80, H - 56, -1, -1]]) {
    g.strokeStyle = rgba(PAL.ink, 0.8); g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx + sx * 26, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * 26); g.stroke();
  }
}

function drawGraticule(g, proj, step, alpha = 0.22, label = true) {
  const [lonMin, lonMax, latMin, latMax] = proj.bbox;
  const [x0, y0, x1, y1] = proj.frame;
  g.save();
  g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  for (let lon = Math.ceil(lonMin / step) * step; lon <= lonMax; lon += step) {
    g.strokeStyle = rgba(PAL.parchment, alpha); g.lineWidth = 1.2; g.setLineDash([6, 9]);
    g.beginPath(); g.moveTo(proj.x(lon), y0); g.lineTo(proj.x(lon), y1); g.stroke();
  }
  for (let lat = Math.ceil(latMin / step) * step; lat <= latMax; lat += step) {
    g.strokeStyle = rgba(PAL.parchment, alpha); g.lineWidth = 1.2; g.setLineDash([6, 9]);
    g.beginPath(); g.moveTo(x0, proj.y(lat)); g.lineTo(x1, proj.y(lat)); g.stroke();
  }
  g.setLineDash([]);
  g.restore();
  if (label) {
    const inside = label === 'inside'; // keep labels inside the map plate (5 % margin, no clipped graph marks)
    g.fillStyle = inside ? rgba(PAL.parchment, 0.62) : rgba(PAL.inkSoft, 0.65);
    g.font = clampFont('500 17px "Inter"'); g.textBaseline = 'middle';
    for (let lon = Math.ceil(lonMin / step) * step; lon <= lonMax; lon += step) {
      const x = proj.x(lon); if (x < x0 || x > x1) continue;
      const labelTxt = `${Math.abs(lon)}°${lon < 0 ? 'W' : lon > 0 ? 'E' : ''}`;
      if (inside) {
        if (x < x0 + 34 || x > x1 - 34) continue;
        if (lon > -60 && lon < -20) continue; // Greenland tip sits on the top edge here
        g.textAlign = 'center'; g.fillText(labelTxt, x, y0 + 15);
      } else {
        g.textAlign = 'center'; g.fillText(labelTxt, x, y1 + 18);
      }
    }
    for (let lat = Math.ceil(latMin / step) * step; lat <= latMax; lat += step) {
      const y = proj.y(lat); if (y < y0 || y > y1) continue;
      const labelTxt = `${Math.abs(lat)}°${lat < 0 ? 'S' : lat > 0 ? 'N' : ''}`;
      if (inside) {
        if (y < y0 + 30 || y > y1 - 80) continue; // bottom band holds the legend + Antarctica note
        g.textAlign = 'left'; g.fillText(labelTxt, x0 + 12, y);
      } else {
        g.textAlign = 'right'; g.fillText(labelTxt, x0 - 12, y);
      }
    }
  }
}

function polyPath(g, pts) {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

function drawCompass(g, x, y, r) {
  g.save(); g.translate(x, y);
  g.strokeStyle = rgba(PAL.ink, 0.7); g.lineWidth = 2.4;
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.strokeStyle = rgba(PAL.ink, 0.45); g.lineWidth = 1.2;
  g.beginPath(); g.arc(0, 0, r * 0.74, 0, TAU); g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU - Math.PI / 2;
    const len = i % 2 === 0 ? r * 1.16 : r * 0.82;
    g.fillStyle = i % 4 === 0 ? PAL.clay : rgba(PAL.ink, 0.75);
    g.beginPath(); g.moveTo(Math.cos(a) * len, Math.sin(a) * len);
    g.lineTo(Math.cos(a + 0.34) * r * 0.26, Math.sin(a + 0.34) * r * 0.26);
    g.lineTo(Math.cos(a - 0.34) * r * 0.26, Math.sin(a - 0.34) * r * 0.26); g.closePath(); g.fill();
  }
  drawText(g, 'N', 0, -r * 1.38, { font: '600 26px "EB Garamond"', fill: PAL.ink, align: 'center', baseline: 'middle' });
  g.restore();
}

function drawScaleBar(g, x, y, px, km, label) {
  // white-lettered small legend box
  g.save();
  g.fillStyle = rgba(PAL.petrolDeep, 0.72); g.strokeStyle = rgba(PAL.goldPale, 0.5); g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(x, y, px + 92, 58, 6); g.fill(); g.stroke();
  g.fillStyle = PAL.parchment;
  g.fillRect(x + 16, y + 30, px / 2, 8); g.fillStyle = PAL.clay; g.fillRect(x + 16 + px / 2, y + 30, px / 2, 8);
  g.strokeStyle = PAL.parchment; g.lineWidth = 1.5; g.strokeRect(x + 16, y + 28, px, 12);
  drawText(g, `${km} km`, x + 16 + px + 10, y + 38, { font: '600 22px "Inter"', fill: PAL.parchment, baseline: 'middle' });
  drawText(g, label || 'scale', x + 16, y + 16, { font: '500 17px "Inter"', fill: rgba(PAL.parchment, 0.85), baseline: 'middle' });
  g.restore();
}

function circleDot(g, x, y, r, fill, ring) {
  g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  if (ring) { g.strokeStyle = ring; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r * 1.9, 0, TAU); g.stroke(); }
}

// ---------- detail drawing families ----------
function drawMountains(g, rng, x0, y0, x1, y1, n, sc = 1, color = rgba(PAL.clayDeep, 0.6)) {
  for (let i = 0; i < n; i++) {
    const mx = rng.range(x0, x1), my = rng.range(y0, y1), s = rng.range(10, 20) * sc;
    g.strokeStyle = color; g.lineWidth = 1.8 * sc; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(mx - s, my + s * 0.55); g.lineTo(mx, my - s * 0.55); g.lineTo(mx + s, my + s * 0.55); g.stroke();
    g.strokeStyle = rgba(PAL.parchment, 0.45); g.lineWidth = 1.0 * sc;
    g.beginPath(); g.moveTo(mx - s * 0.2, my - s * 0.12); g.lineTo(mx - s * 0.55, my + s * 0.38); g.stroke();
  }
}
function drawForestGlyphs(g, rng, x0, y0, x1, y1, n, color = rgba(PAL.leafDeep, 0.55), sc = 1) {
  for (let i = 0; i < n; i++) {
    const fx = rng.range(x0, x1), fy = rng.range(y0, y1), s = rng.range(5, 9) * sc;
    g.fillStyle = color;
    g.beginPath(); g.moveTo(fx, fy - s); g.lineTo(fx - s * 0.7, fy + s * 0.5); g.lineTo(fx + s * 0.7, fy + s * 0.5); g.closePath(); g.fill();
    g.fillStyle = rgba(PAL.clayDeep, 0.6); g.fillRect(fx - 0.9 * sc, fy + s * 0.5, 1.8 * sc, s * 0.5);
  }
}
function drawHatchRegion(g, rng, clipFn, x0, y0, x1, y1, n, color = rgba(PAL.clayDeep, 0.25), len = 26, ang = -0.5) {
  g.save(); clipFn(); g.strokeStyle = color; g.lineWidth = 1.4; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const hx = rng.range(x0, x1), hy = rng.range(y0, y1), l = rng.range(len * 0.5, len);
    const a = ang + rng.range(-0.2, 0.2);
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a) * l, hy + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}
function drawRiver(g, pts, color = rgba(PAL.petrolMid, 0.72), width = 2.4) {
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); g.stroke();
}
function drawCoastStipple(g, rng, poly, n, color = rgba(PAL.parchment, 0.5), spread = 14, inward = true) {
  // scatter stipple inside land near edges (deterministic seeds)
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const k = rng.int(0, poly.length - 1), p = poly[k], q = poly[(k + 1) % poly.length];
    const t = rng();
    const px = lerp(p[0], q[0], t), py = lerp(p[1], q[1], t);
    const nx = -(q[1] - p[1]), ny = q[0] - p[0]; const nl = Math.hypot(nx, ny) || 1;
    const d = (inward ? 1 : -1) * rng.range(2, spread);
    g.beginPath(); g.arc(px + nx / nl * d, py + ny / nl * d, rng.range(0.8, 1.8), 0, TAU); g.fill();
  }
}

// ---------- WORLD MAP ----------
function buildWorldMap(env) {
  const rng = makeRng('m01-worldmap-v2');
  const tracker = env.tracker;
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 71), 'repeat');
  drawPaper(g, rng, grain);
  const frame = [120, 150, 1800, 900];
  const proj = makeProj([-180, 180, -72, 84], frame);
  // ocean plate
  const ocean = g.createLinearGradient(0, frame[1], 0, frame[3]);
  ocean.addColorStop(0, '#12383F'); ocean.addColorStop(0.5, '#0D2930'); ocean.addColorStop(1, '#092127');
  g.fillStyle = ocean; g.fillRect(frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]);
  g.save(); g.beginPath(); g.rect(frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]); g.clip();
  // engraved ocean currents / wave hatch groups (bg: ocean_wave_hatches)
  for (let i = 0; i < 26; i++) {
    const wx = rng.range(frame[0] + 20, frame[2] - 40), wy = rng.range(frame[1] + 20, frame[3] - 20);
    const l = rng.range(30, 86);
    g.strokeStyle = rgba(PAL.petrolLight, rng.range(0.25, 0.5)); g.lineWidth = rng.range(1.4, 2.6); g.lineCap = 'round';
    g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + l * 0.5, wy - 7, wx + l, wy); g.stroke();
    g.beginPath(); g.moveTo(wx + 8, wy + 8); g.quadraticCurveTo(wx + l * 0.5, wy + 2, wx + l * 0.8, wy + 8); g.stroke();
    tracker.add('bg', 'ocean_wave_hatches');
  }
  g.restore();
  drawGraticule(g, proj, 30, 0.20, 'inside');
  drawMapFrame(g);

  const landPolys = {
    northAmerica: [[-168, 66], [-156, 71], [-130, 70], [-105, 73], [-82, 74], [-62, 61], [-55, 50], [-65, 45], [-71, 42], [-76, 35], [-81, 25], [-90, 29], [-97, 26], [-105, 20], [-113, 29], [-124, 40], [-125, 48], [-135, 58], [-152, 60], [-166, 55]],
    southAmerica: [[-80, 10], [-72, 12], [-62, 8], [-52, 4], [-39, -3], [-34, -9], [-38, -17], [-48, -25], [-54, -34], [-62, -40], [-68, -50], [-73, -54], [-76, -45], [-72, -33], [-71, -20], [-81, -5]],
    africa: [[-17, 15], [-6, 35], [10, 37], [32, 31], [35, 22], [43, 11], [51, 10], [42, -2], [40, -15], [35, -24], [25, -34], [18, -35], [12, -18], [8, -5], [9, 4], [-8, 5], [-16, 12]],
    europe: [[-10, 36], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 55], [10, 58], [20, 60], [30, 60], [40, 50], [30, 45], [28, 41], [24, 38], [20, 40], [15, 40], [12, 45], [5, 43], [-2, 36]],
    asia: [[30, 60], [60, 70], [100, 76], [140, 72], [170, 66], [180, 62], [160, 55], [140, 45], [130, 35], [122, 25], [108, 20], [100, 8], [95, 5], [90, 22], [80, 10], [72, 20], [60, 25], [50, 30], [40, 38], [35, 45]],
    australia: [[114, -22], [122, -18], [130, -12], [142, -11], [146, -19], [153, -28], [150, -38], [140, -38], [130, -33], [118, -35], [113, -27]],
    antarctica: [[-180, -72], [-140, -75], [-100, -74], [-60, -78], [-20, -72], [20, -70], [60, -70], [100, -68], [140, -68], [180, -72], [180, -84], [-180, -84]],
    greenland: [[-58, 78], [-36, 82], [-22, 74], [-30, 62], [-44, 60], [-54, 68]],
    madagascar: [[45, -14], [50, -16], [48, -25], [44, -24]],
    japan: [[130, 32], [136, 35], [142, 40], [145, 44], [140, 42], [135, 36], [130, 33]],
    indonesia: [[96, 5], [106, -6], [120, -9], [132, -4], [142, -6], [134, 0], [118, 1], [104, 2]],
    uk: [[-6, 50], [-2, 52], [-2, 57], [-5, 58], [-6, 54]],
    nz: [[168, -35], [176, -38], [174, -44], [168, -46], [166, -41]],
  };
  const landColors = {
    northAmerica: '#D9B57C', southAmerica: '#D5AE76', africa: '#D0A56E', europe: '#D9BD8A', asia: '#D6B27A',
    australia: '#D6B078', antarctica: '#E6D3AC', greenland: '#E2CCA0', madagascar: '#D2A973', japan: '#D8B884',
    indonesia: '#D0B07B', uk: '#D8B987', nz: '#D2B07C',
  };
  const projected = {};
  for (const key of Object.keys(landPolys)) {
    const pts = landPolys[key].filter(([lon, lat]) => lon !== 180 || key === 'antarctica').map(([lon, lat]) => [proj.x(lon), proj.y(lat)]);
    projected[key] = pts;
    // drop shadow
    g.save(); g.translate(5, 6); g.fillStyle = 'rgba(4,14,18,0.45)'; polyPath(g, pts); g.fill(); g.restore();
    // fill with warm gradient
    const lg = g.createLinearGradient(0, frame[1], 0, frame[3]);
    lg.addColorStop(0, shade(landColors[key], 0.12)); lg.addColorStop(1, mix(landColors[key], PAL.clay, 0.28));
    g.fillStyle = lg; polyPath(g, pts); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.85); g.lineWidth = 2.6; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = rgba(PAL.goldPale, 0.45); g.lineWidth = 1.2; g.stroke();
  }
  // continents: interior engraved detail families (bg)
  const detailBoxes = {
    northAmerica: [proj.x(-165), proj.y(70), proj.x(-60), proj.y(28)],
    southAmerica: [proj.x(-78), proj.y(8), proj.x(-38), proj.y(-50)],
    africa: [proj.x(-15), proj.y(32), proj.x(48), proj.y(-32)],
    europe: [proj.x(-8), proj.y(58), proj.x(38), proj.y(38)],
    asia: [proj.x(35), proj.y(70), proj.x(165), proj.y(12)],
    australia: [proj.x(116), proj.y(-14), proj.x(150), proj.y(-36)],
  };
  // hatch clusters inside continents (bg: continent_hatches)
  for (const key of Object.keys(detailBoxes)) {
    const [x0, y0, x1, y1] = detailBoxes[key];
    const pts = projected[key];
    drawHatchRegion(g, rng, () => { polyPath(g, pts); g.clip(); }, x0, y0, x1, y1, 9, rgba(PAL.clayDeep, 0.22), 30, -0.55);
    tracker.add('bg', 'continent_hatches', 9);
    // coastal stipple (bg: coastal_stipple)
    drawCoastStipple(g, rng, pts, 6, rgba(PAL.clayDeep, 0.5), 12, true);
    tracker.add('bg', 'coastal_stipple', 6);
    // mountain glyphs (bg: mountain_glyphs)
    drawMountains(g, rng, x0, y0, x1, y1, 6, 0.62, rgba(PAL.clayDeep, 0.55));
    tracker.add('bg', 'mountain_glyphs', 6);
    // forest glyph clusters (bg: forest_glyphs)
    g.save(); polyPath(g, pts); g.clip();
    drawForestGlyphs(g, rng, x0, y0, x1, y1, 4, rgba(PAL.leafDeep, 0.5), 0.72);
    g.restore();
    tracker.add('bg', 'forest_glyphs', 4);
    // rivers (bg: river_lines)
    for (let r = 0; r < 2; r++) {
      const rx = rng.range(x0, x1), ry = rng.range(y0, y1), l = rng.range(30, 80) * (x1 - x0) / 300;
      const ptsR = [[rx, ry], [rx + l * 0.3, ry - l * 0.25], [rx + l * 0.55, ry - l * 0.1], [rx + l * 0.8, ry - l * 0.4]];
      g.save(); polyPath(g, pts); g.clip();
      drawRiver(g, ptsR, rgba(PAL.petrolMid, 0.65), 1.8);
      g.restore();
      tracker.add('bg', 'river_lines');
    }
  }
  // graticule line count (bg: graticule_lines)
  const [lonMin, lonMax, latMin, latMax] = proj.bbox;
  for (let lon = -150; lon <= 150; lon += 30) tracker.add('bg', 'graticule_lines');
  for (let lat = -60; lat <= 60; lat += 30) tracker.add('bg', 'graticule_lines');

  // Antarctica label (no routes): small honest note
  drawText(g, 'Antarctica — outside the introduced range', proj.x(0), proj.y(-80) + 4, { font: 'italic 500 21px "EB Garamond Italic"', fill: rgba(PAL.ink, 0.78), align: 'center', baseline: 'middle' });
  drawText(g, 'Illustrative range map · routes generalised', 180, H - 74, { font: 'italic 500 22px "EB Garamond Italic"', fill: rgba(PAL.inkSoft, 0.82) });
  drawText(g, 'ARGENTINE ANT · GLOBAL SPREAD', 1740, H - 74, { font: '600 22px "Inter"', fill: rgba(PAL.inkSoft, 0.85), align: 'right' });
  drawCompass(g, 1730, 240, 58);
  // legend box (fg? decorative, not counted as family)
  g.save();
  g.fillStyle = rgba(PAL.petrolDeep, 0.74); g.beginPath(); g.roundRect(140, 800, 290, 78, 6); g.fill();
  g.strokeStyle = rgba(PAL.goldPale, 0.5); g.lineWidth = 1.4; g.stroke();
  g.strokeStyle = PAL.overlayAmber; g.lineWidth = 4; g.setLineDash([10, 6]);
  g.beginPath(); g.moveTo(160, 824); g.quadraticCurveTo(210, 810, 262, 824); g.stroke(); g.setLineDash([]);
  drawText(g, 'illustrative spread route', 276, 831, { font: '500 19px "Inter"', fill: PAL.parchment, baseline: 'middle' });
  g.fillStyle = PAL.overlayCyan; g.beginPath(); g.arc(170, 856, 6, 0, TAU); g.fill();
  drawText(g, 'introduced population (generalised)', 186, 861, { font: '500 19px "Inter"', fill: PAL.parchment, baseline: 'middle' });
  g.restore();

  // route endpoints & arcs (foreground overlay families counted for the scene)
  // Origin (Paraná basin) -> global introduced regions; all generalised, illustrative.
  const P = (lon, lat) => [proj.x(lon), proj.y(lat)];
  const origin = P(-58, -31); // Paraná basin
  const routeSpecs = [
    // North America
    { to: P(-117, 33), via: P(-82, 10), i: 0 }, { to: P(-122, 38), via: P(-100, 18), i: 0 }, { to: P(-95, 30), via: P(-70, 12), i: 0 },
    { to: P(-80, 26), via: P(-60, 15), i: 0 }, { to: P(-122, 47), via: P(-100, 22), i: 0 }, { to: P(-105, 40), via: P(-80, 20), i: 0 },
    // Europe
    { to: P(-9, 39), via: P(-30, 10), i: 1 }, { to: P(2, 44), via: P(-20, 6), i: 1 }, { to: P(12, 42), via: P(-10, 2), i: 1 },
    { to: P(-5, 50), via: P(-25, 15), i: 1 }, { to: P(23, 38), via: P(-5, 5), i: 1 }, { to: P(30, 56), via: P(5, 20), i: 1 },
    // Africa
    { to: P(18, -34), via: P(-10, -20), i: 2 }, { to: P(28, -26), via: P(-5, -15), i: 2 }, { to: P(9, 4), via: P(-15, -8), i: 2 },
    // Asia
    { to: P(138, 35), via: P(40, 20), i: 3 }, { to: P(127, 37), via: P(55, 10), i: 3 }, { to: P(121, 31), via: P(70, 5), i: 3 },
    { to: P(78, 22), via: P(30, 5), i: 3 }, { to: P(101, 14), via: P(50, 0), i: 3 },
    // Australia / NZ
    { to: P(151, -34), via: P(20, -40), i: 4 }, { to: P(145, -38), via: P(10, -45), i: 4 }, { to: P(174, -41), via: P(60, -50), i: 4 },
    // extra feeder arcs / island routes for network density
    { to: P(-117, 33), via: P(-125, -20), i: 0 }, { to: P(-99, 19), via: P(-105, -10), i: 0 }, { to: P(-74, 40), via: P(-50, 20), i: 0 },
    { to: P(4, 52), via: P(-15, 28), i: 1 }, { to: P(35, 31), via: P(15, 15), i: 1 }, { to: P(31, -30), via: P(5, -25), i: 2 },
    { to: P(116, -32), via: P(70, -35), i: 4 }, { to: P(135, -25), via: P(95, -15), i: 4 }, { to: P(104, 1), via: P(65, -8), i: 3 },
    { to: P(131, -12), via: P(95, -18), i: 4 }, { to: P(166, -46), via: P(100, -48), i: 4 }, { to: P(-64, -42), via: P(-48, -36), i: 5 },
  ];
  const nodes = [];
  for (const r of routeSpecs) nodes.push(r.to);
  nodes.push(origin);
  // Foreground overlay families drawn by the scene: routes, nodes, glyphs, ticks, compass
  tracker.add('fg', 'route_arcs', routeSpecs.length);
  tracker.add('fg', 'port_nodes', nodes.length);
  tracker.add('fg', 'traveling_worker_glyphs', 20);
  for (let i = 0; i < 24; i++) tracker.add('fg', 'frame_ticks');
  tracker.add('fg', 'compass_rose', 1);
  tracker.add('fg', 'legend_symbols', 2);

  g.restore();
  return { layer, proj, origin, routes: routeSpecs, nodes, frame };
}

// ---------- REGION MAP (western North America) ----------
function statePoly(coords, proj) {
  return coords.map(([lon, lat]) => [proj.x(lon), proj.y(lat)]);
}
function buildRegionMap(env) {
  const rng = makeRng('m01-regionmap-v2');
  const tracker = env.tracker;
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 83), 'repeat');
  drawPaper(g, rng, grain);
  const frame = [120, 120, 1800, 930];
  const proj = makeProj([-134, -98, 21, 53], frame); // western North America + Pacific + NW Mexico
  // ocean
  const ocean = g.createLinearGradient(frame[0], 0, frame[2], 0);
  ocean.addColorStop(0, '#0A2228'); ocean.addColorStop(0.55, '#0D2930'); ocean.addColorStop(1, '#123B43');
  g.fillStyle = ocean; g.fillRect(frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]);
  g.save(); g.beginPath(); g.rect(frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]); g.clip();
  // ocean engraving: wave rows + current curls (bg: ocean_engraving)
  for (let i = 0; i < 30; i++) {
    const wx = rng.range(frame[0] + 20, proj.x(-118)), wy = rng.range(frame[1] + 20, frame[3] - 20);
    const l = rng.range(34, 92);
    g.strokeStyle = rgba(PAL.petrolLight, rng.range(0.26, 0.5)); g.lineWidth = rng.range(1.4, 2.4); g.lineCap = 'round';
    g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + l / 2, wy - 6, wx + l, wy); g.stroke();
    g.beginPath(); g.moveTo(wx + 10, wy + 8); g.quadraticCurveTo(wx + l / 2, wy + 2, wx + l * 0.84, wy + 8); g.stroke();
    tracker.add('bg', 'ocean_engraving');
  }
  g.restore();
  drawGraticule(g, proj, 5, 0.2, true);
  drawMapFrame(g);

  // land polygons (stylized US west + Mexico)
  const CA = [[-124.4, 42.0], [-120.0, 42.0], [-120.0, 39.0], [-114.6, 35.0], [-114.7, 32.72], [-117.12, 32.55], [-117.25, 32.75], [-117.28, 33.0], [-117.5, 33.25], [-117.6, 33.46], [-117.42, 33.44], [-117.28, 33.36], [-117.42, 33.2], [-117.26, 32.96], [-117.27, 32.84], [-117.24, 32.67], [-117.12, 32.6], [-117.4, 33.42], [-118.4, 34.0], [-120.6, 34.5], [-121.9, 36.6], [-122.5, 37.8], [-123.8, 39.0], [-124.4, 40.4], [-124.2, 41.9]];
  // fix CA coast order: south border -> coast up -> north -> back
  const california = [[-117.12, 32.55], [-117.24, 32.67], [-117.27, 32.84], [-117.26, 32.96], [-117.42, 33.2], [-117.6, 33.46], [-118.4, 34.0], [-120.6, 34.5], [-121.9, 36.6], [-122.5, 37.8], [-123.8, 39.0], [-124.4, 40.4], [-124.2, 41.9], [-124.4, 42.0], [-120.0, 42.0], [-120.0, 39.0], [-114.6, 35.0], [-114.7, 32.72]];
  const states = {
    california: { pts: california, fill: '#E3BE82', label: 'CALIFORNIA', highlight: true },
    oregon: { pts: [[-124.5, 46.2], [-124.4, 42.0], [-117.0, 42.0], [-116.9, 46.2]], fill: '#D8B47C' },
    washington: { pts: [[-124.7, 49.0], [-117.0, 49.0], [-117.0, 46.2], [-124.5, 46.2]], fill: '#DBB882' },
    nevada: { pts: [[-120.0, 42.0], [-114.0, 42.0], [-114.0, 36.0], [-115.5, 35.0], [-117.0, 35.0], [-120.0, 39.0]], fill: '#D3AA72' },
    idaho: { pts: [[-117.0, 49.0], [-111.0, 44.5], [-111.0, 42.0], [-117.0, 42.0]], fill: '#D9B57D' },
    arizona: { pts: [[-114.6, 37.0], [-109.0, 37.0], [-109.0, 31.33], [-111.0, 31.33], [-114.7, 32.72], [-114.6, 35.0]], fill: '#D2A46C' },
    utah: { pts: [[-114.0, 42.0], [-111.0, 42.0], [-109.0, 41.0], [-109.0, 37.0], [-114.0, 37.0]], fill: '#D7AE78' },
    montana: { pts: [[-116.0, 49.0], [-104.0, 49.0], [-104.0, 45.0], [-111.0, 44.5], [-116.0, 46.0]], fill: '#D9B77F' },
    wyoming: { pts: [[-111.0, 45.0], [-104.0, 45.0], [-104.0, 41.0], [-111.0, 41.0]], fill: '#D6AE76' },
    colorado: { pts: [[-109.0, 41.0], [-102.0, 41.0], [-102.0, 37.0], [-109.0, 37.0]], fill: '#D3A971' },
    newMexico: { pts: [[-109.0, 37.0], [-103.0, 37.0], [-103.0, 32.0], [-106.5, 32.0], [-109.0, 31.33]], fill: '#D0A46C' },
  };
  const mexico = [[-117.12, 32.55], [-114.7, 32.72], [-111.0, 31.33], [-108.0, 31.3], [-105.0, 28.0], [-103.5, 22.0], [-105.5, 20.5], [-107.5, 24.5], [-110.0, 27.5], [-112.5, 29.5], [-114.5, 31.5], [-116.5, 31.5]];
  const baja = [[-117.12, 32.55], [-114.7, 32.72], [-114.0, 31.0], [-112.0, 28.5], [-110.0, 24.5], [-109.5, 23.2], [-111.0, 24.0], [-113.5, 27.5], [-115.5, 30.5], [-117.0, 32.2]];

  const landEntries = [
    ['mexico', mexico, '#D2A56E'], ['baja', baja, '#CE9E68'],
    ...Object.entries(states).map(([k, v]) => [k, v.pts, v.fill]),
  ];
  // draw non-highlight land first
  for (const [key, pts, fill] of landEntries) {
    const pp = statePoly(pts, proj);
    g.save(); g.translate(5, 6); g.fillStyle = 'rgba(4,14,18,0.35)'; polyPath(g, pp); g.fill(); g.restore();
    const lg = g.createLinearGradient(0, frame[1], 0, frame[3]);
    lg.addColorStop(0, shade(fill, 0.10)); lg.addColorStop(1, mix(fill, PAL.clay, 0.25));
    g.fillStyle = lg; polyPath(g, pp); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.78); g.lineWidth = key === 'california' ? 3.2 : 2.2; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = rgba(PAL.goldPale, 0.32); g.lineWidth = 1.1; g.stroke();
  }
  // California highlight sunlit glow
  {
    const pp = statePoly(california, proj);
    g.save(); polyPath(g, pp); g.clip();
    const cg = g.createRadialGradient(proj.x(-119), proj.y(36), 10, proj.x(-119), proj.y(36), 340);
    cg.addColorStop(0, 'rgba(255,214,140,0.50)'); cg.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = cg; g.fillRect(0, 0, W, H);
    g.restore();
    g.strokeStyle = rgba(PAL.overlayAmber, 0.9); g.lineWidth = 5; g.lineJoin = 'round'; polyPath(g, pp); g.stroke();
  }
  // interior details clipped per state: engraved relief, rivers, stipple, forests, cities
  const detailBoxes = [
    ['california', proj.x(-124.4), proj.y(42), proj.x(-114.2), proj.y(32.5)],
    ['oregon', proj.x(-124.5), proj.y(46.2), proj.x(-116.9), proj.y(42)], ['washington', proj.x(-124.7), proj.y(49), proj.x(-117), proj.y(46.2)],
    ['nevada', proj.x(-120), proj.y(42), proj.x(-114), proj.y(35)], ['idaho', proj.x(-117), proj.y(49), proj.x(-111), proj.y(42)],
    ['arizona', proj.x(-114.6), proj.y(37), proj.x(-109), proj.y(31.3)], ['utah', proj.x(-114), proj.y(42), proj.x(-109), proj.y(37)],
    ['montana', proj.x(-116), proj.y(49), proj.x(-104), proj.y(44.5)], ['wyoming', proj.x(-111), proj.y(45), proj.x(-104), proj.y(41)],
    ['colorado', proj.x(-109), proj.y(41), proj.x(-102), proj.y(37)], ['newMexico', proj.x(-109), proj.y(37), proj.x(-103), proj.y(32)],
    ['mexico', proj.x(-117), proj.y(32.7), proj.x(-103.5), proj.y(20.5)], ['baja', proj.x(-117), proj.y(32.5), proj.x(-109.5), proj.y(23)],
  ];
  for (const [key, x0, y0, x1, y1] of detailBoxes) {
    const entry = key === 'california' ? { pts: california } : key === 'mexico' ? { pts: mexico } : key === 'baja' ? { pts: baja } : states[key];
    const pp = statePoly(entry.pts, proj);
    g.save(); polyPath(g, pp); g.clip();
    // relief hatch (bg: relief_hatching)
    for (let r = 0; r < 4; r++) {
      const hr = rng.range(x0, x1), hy = rng.range(y0, y1), l = rng.range(22, 54);
      g.strokeStyle = rgba(PAL.clayDeep, 0.27); g.lineWidth = 1.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(hr, hy); g.lineTo(hr + l * 0.86, hy - l * 0.5); g.stroke();
      tracker.add('bg', 'relief_hatching');
    }
    // mountains (bg: mountain_glyphs)
    const mn = key === 'california' ? 10 : 5;
    drawMountains(g, rng, x0, y0, x1, y1, mn, 0.86, rgba(PAL.clayDeep, 0.58));
    tracker.add('bg', 'mountain_glyphs', mn);
    // river (bg: river_lines)
    const rl = rng.range(40, 110);
    const rx = rng.range(x0, x1 - 10), ry = rng.range(y0 + 10, y1 - 10);
    drawRiver(g, [[rx, ry], [rx + rl * 0.3, ry + rl * 0.16], [rx + rl * 0.55, ry + rl * 0.05], [rx + rl * 0.9, ry + rl * 0.4]], rgba(PAL.petrolMid, 0.72), 2.2);
    tracker.add('bg', 'river_lines');
    // forest glyphs (bg: forest_glyphs)
    const fn = key === 'california' ? 9 : 3;
    drawForestGlyphs(g, rng, x0, y0, x1, y1, fn, rgba(PAL.leafDeep, 0.52), 0.9);
    tracker.add('bg', 'forest_glyphs', fn);
    // soil contour lines (bg: contour_lines)
    for (let c = 0; c < 3; c++) {
      const cy = rng.range(y0 + 10, y1 - 10), cx = rng.range(x0 + 10, x1 - 40), cl = rng.range(40, 100);
      g.strokeStyle = rgba(PAL.parchment, 0.38); g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + cl * 0.5, cy + rng.range(-16, 16), cx + cl, cy + rng.range(-8, 8)); g.stroke();
      tracker.add('bg', 'contour_lines');
    }
    g.restore();
    // coastal stipple (bg: coastal_stipple)
    drawCoastStipple(g, rng, pp, 5, rgba(PAL.clayDeep, 0.48), 10, true);
    tracker.add('bg', 'coastal_stipple', 5);
  }

  // cities (bg: city_dots) and labels
  const cities = [
    ['San Francisco', -122.42, 37.77, 'left'], ['Los Angeles', -118.24, 34.05, 'right'], ['San Diego', -117.16, 32.72, 'right'],
    ['Sacramento', -121.49, 38.58, 'right'], ['Fresno', -119.79, 36.74, 'right'], ['Reno', -119.81, 39.53, 'right'],
    ['Las Vegas', -115.14, 36.17, 'right'], ['Phoenix', -112.07, 33.45, 'right'], ['Portland', -122.68, 45.52, 'right'],
    ['Seattle', -122.33, 47.61, 'right'], ['Tijuana', -117.04, 32.51, 'left'], ['Salt Lake City', -111.89, 40.76, 'right'],
    ['Boise', -116.2, 43.62, 'right'], ['Denver', -104.99, 39.74, 'right'], ['Albuquerque', -106.65, 35.08, 'right'],
    ['Hermosillo', -110.96, 29.07, 'right'], ['Calgary', -114.07, 51.05, 'right'], ['Vancouver', -123.12, 49.28, 'right'],
  ];
  for (const [name, lon, lat, align] of cities) {
    const [cx, cy] = [proj.x(lon), proj.y(lat)];
    if (cx < frame[0] + 8 || cx > frame[2] - 8 || cy < frame[1] + 8 || cy > frame[3] - 8) continue;
    circleDot(g, cx, cy, 4.2, PAL.clayDeep, rgba(PAL.parchment, 0.8));
    tracker.add('bg', 'city_dots');
    if (['San Francisco', 'Los Angeles', 'San Diego', 'Sacramento', 'Las Vegas', 'Tijuana'].includes(name)) {
      drawText(g, name, cx + (align === 'left' ? -10 : 10), cy - 8, { font: '500 19px "Inter"', fill: rgba(PAL.ink, 0.9), align: align === 'left' ? 'right' : 'left', shadow: { color: 'rgba(245,223,172,0.8)', blur: 4, dy: 0 } });
    }
  }
  // state labels
  drawText(g, 'CALIFORNIA', proj.x(-119.4), proj.y(36.2), { font: '600 34px "EB Garamond"', fill: rgba(PAL.ink, 0.9), align: 'center', tracking: 4, shadow: { color: 'rgba(245,223,172,0.7)', blur: 5, dy: 0 } });
  drawText(g, 'PACIFIC OCEAN', proj.x(-128), proj.y(33), { font: 'italic 500 30px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.72), align: 'center', tracking: 6 });
  drawText(g, 'UNITED STATES', proj.x(-108.5), proj.y(44.2), { font: '600 24px "Inter"', fill: rgba(PAL.inkSoft, 0.75), align: 'center', tracking: 5 });
  drawText(g, 'MEXICO', proj.x(-108), proj.y(26), { font: '600 24px "Inter"', fill: rgba(PAL.inkSoft, 0.75), align: 'center', tracking: 5 });
  // survey marks: amber ring on California coast
  g.strokeStyle = rgba(PAL.overlayAmber, 0.85); g.lineWidth = 4;
  g.beginPath(); g.arc(proj.x(-118.5), proj.y(34.5), 120, 0, TAU); g.stroke();
  g.beginPath(); g.arc(proj.x(-118.5), proj.y(34.5), 132, 0.2, 1.3); g.stroke();

  // foreground survey/overlay marks
  g.strokeStyle = rgba(PAL.overlayAmber, 0.75); g.lineWidth = 2.2; g.setLineDash([8, 7]);
  const routePairs = [[-122.42,37.77,-121.49,38.58],[-121.49,38.58,-119.79,36.74],[-119.79,36.74,-118.24,34.05],[-118.24,34.05,-117.16,32.72],[-118.24,34.05,-115.14,36.17],[-122.42,37.77,-122.68,45.52],[-122.68,45.52,-122.33,47.61],[-115.14,36.17,-112.07,33.45],[-117.16,32.72,-115.14,36.17],[-121.49,38.58,-119.81,39.53],[-119.79,36.74,-115.14,36.17],[-112.07,33.45,-106.65,35.08],[-111.89,40.76,-104.99,39.74],[-122.33,47.61,-114.07,51.05]];
  for (const [a,b,c,d] of routePairs) { g.beginPath(); g.moveTo(proj.x(a), proj.y(b)); g.lineTo(proj.x(c), proj.y(d)); g.stroke(); tracker.add('fg', 'route_lines'); }
  g.setLineDash([]);
  for (let i = 0; i < 34; i++) {
    const sx = rng.range(frame[0] + 40, frame[2] - 40), sy = rng.range(frame[1] + 40, frame[3] - 40);
    g.strokeStyle = rgba(PAL.overlayCyan, 0.65); g.lineWidth = 2;
    g.beginPath(); g.moveTo(sx - 8, sy); g.lineTo(sx + 8, sy); g.moveTo(sx, sy - 8); g.lineTo(sx, sy + 8); g.stroke();
    tracker.add('fg', 'survey_crosses');
  }
  // outline ticks on California (fg: border_ticks)
  const caPts = statePoly(california, proj);
  for (let i = 0; i < caPts.length; i++) {
    const [x, y] = caPts[i];
    g.strokeStyle = rgba(PAL.overlayAmber, 0.85); g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, 6, 0, TAU); g.stroke();
    tracker.add('fg', 'border_ticks');
  }
  // frame ruler ticks (fg)
  for (let i = 0; i < 24; i++) {
    const tx = 120 + (i / 23) * 1680;
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx, 108); g.lineTo(tx, 122); g.stroke();
    tracker.add('fg', 'frame_ticks');
  }
  // route nodes (rings around key cities) + lower ruler ticks (fg)
  for (const [lon, lat] of [[-122.42,37.77],[-121.49,38.58],[-119.79,36.74],[-118.24,34.05],[-117.16,32.72],[-115.14,36.17],[-112.07,33.45],[-122.68,45.52],[-122.33,47.61],[-119.81,39.53],[-111.89,40.76],[-104.99,39.74],[-106.65,35.08],[-110.96,29.07]]) {
    g.strokeStyle = rgba(PAL.overlayAmber, 0.8); g.lineWidth = 2.4;
    g.beginPath(); g.arc(proj.x(lon), proj.y(lat), 9, 0, TAU); g.stroke();
    tracker.add('fg', 'route_nodes');
  }
  for (let i = 0; i < 24; i++) {
    const tx = 120 + (i / 23) * 1680;
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx, 948); g.lineTo(tx, 934); g.stroke();
    tracker.add('fg', 'frame_ticks_bottom');
  }
  // Compass, scale bar, legend
  tracker.add('fg', 'compass_rose', 1);
  drawCompass(g, 1690, 250, 56);
  drawScaleBar(g, 150, 880, 266, 500, 'approximate regional scale');
  drawText(g, 'WESTERN NORTH AMERICA · OBSERVED AREA', 1740, H - 74, { font: '600 21px "Inter"', fill: rgba(PAL.inkSoft, 0.85), align: 'right' });
  g.restore();
  return { layer, proj, CA: statePoly(california, proj), frame };
}

// ---------- CALIFORNIA STATE MAP ----------
function buildCaliforniaMap(env) {
  const rng = makeRng('m01-ca-map-v2');
  const tracker = env.tracker;
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 89), 'repeat');
  drawPaper(g, rng, grain);
  const frame = [120, 120, 1800, 930];
  const proj = makeProj([-125.4, -113.4, 31.8, 42.8], frame);
  // ocean
  const ocean = g.createLinearGradient(frame[0], 0, frame[2], 0);
  ocean.addColorStop(0, '#0A2228'); ocean.addColorStop(0.6, '#0D2930'); ocean.addColorStop(1, '#123B43');
  g.fillStyle = ocean; g.fillRect(frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]);
  // ocean engraving (bg: ocean_engraving)
  g.save(); g.beginPath(); g.rect(frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]); g.clip();
  for (let i = 0; i < 34; i++) {
    const wx = rng.range(frame[0] + 20, proj.x(-119)), wy = rng.range(frame[1] + 20, frame[3] - 20), l = rng.range(40, 110);
    g.strokeStyle = rgba(PAL.petrolLight, rng.range(0.26, 0.5)); g.lineWidth = rng.range(1.4, 2.6); g.lineCap = 'round';
    g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + l / 2, wy - 8, wx + l, wy); g.stroke();
    tracker.add('bg', 'ocean_engraving');
  }
  g.restore();
  drawGraticule(g, proj, 1, 0.2, true);
  drawMapFrame(g);

  const california = [[-117.12, 32.55], [-117.24, 32.67], [-117.27, 32.84], [-117.26, 32.96], [-117.42, 33.2], [-117.6, 33.46], [-118.4, 34.0], [-120.6, 34.5], [-121.9, 36.6], [-122.5, 37.8], [-123.8, 39.0], [-124.4, 40.4], [-124.2, 41.9], [-124.4, 42.0], [-120.0, 42.0], [-120.0, 39.0], [-114.6, 35.0], [-114.7, 32.72]];
  const neighborStates = [
    { pts: [[-124.4, 42.0], [-120.0, 42.0], [-120.0, 39.0], [-114.6, 35.0], [-114.7, 32.72], [-114.7, 42.8], [-124.4, 42.8]], fill: '#D2AC77', label: 'OREGON' },
    { pts: [[-114.7, 42.8], [-114.6, 35.0], [-120.0, 39.0], [-120.0, 42.0], [-124.4, 42.0], [-124.4, 42.8]], fill: '#CFA670' },
    { pts: [[-120.0, 42.0], [-113.4, 42.0], [-113.4, 35.0], [-114.6, 35.0], [-120.0, 39.0]], fill: '#D5AE76' },
    { pts: [[-114.6, 35.0], [-113.4, 35.0], [-113.4, 31.8], [-114.7, 32.72]], fill: '#CFA36B' },
    { pts: [[-114.7, 32.72], [-113.4, 32.72], [-113.4, 31.8], [-117.12, 31.8], [-117.12, 32.55]], fill: '#D2A56E' },
  ];
  // draw neighbors then CA
  for (const n of neighborStates) {
    const pp = statePoly(n.pts, proj);
    g.fillStyle = n.fill; polyPath(g, pp); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 2; g.stroke();
  }
  const caP = statePoly(california, proj);
  g.save(); g.translate(7, 8); g.fillStyle = 'rgba(4,14,18,0.45)'; polyPath(g, caP); g.fill(); g.restore();
  const cg = g.createLinearGradient(0, frame[1], 0, frame[3]);
  cg.addColorStop(0, '#EDD09A'); cg.addColorStop(0.55, '#E2BC82'); cg.addColorStop(1, '#D6A76E');
  g.fillStyle = cg; polyPath(g, caP); g.fill();
  g.strokeStyle = rgba(PAL.ink, 0.9); g.lineWidth = 3.4; g.lineJoin = 'round'; g.stroke();
  g.strokeStyle = rgba(PAL.goldPale, 0.5); g.lineWidth = 1.2; g.stroke();

  // interior detail families inside California (bg)
  g.save(); polyPath(g, caP); g.clip();
  // relief hatching
  for (let i = 0; i < 34; i++) {
    const hx = rng.range(frame[0] + 100, frame[2] - 100), hy = rng.range(proj.y(42), proj.y(32.6)), l = rng.range(20, 52);
    g.strokeStyle = rgba(PAL.clayDeep, rng.range(0.18, 0.32)); g.lineWidth = 1.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + l * 0.86, hy - l * 0.5); g.stroke();
    tracker.add('bg', 'relief_hatching');
  }
  // mountain ranges: Sierra Nevada, Coast Ranges, Cascades (bg: mountain_glyphs)
  const ranges = [
    [[-122.0, 41.0], [-120.2, 39.5], [-118.6, 37.5], [-117.2, 35.8], [-116.5, 34.8]],
    [[-123.6, 40.2], [-122.4, 38.2], [-121.2, 36.4], [-120.0, 34.9]],
    [[-122.2, 41.4], [-121.6, 40.6]],
  ];
  for (const range of ranges) {
    for (let i = 0; i < range.length - 1; i++) {
      const [a, b] = [range[i], range[i + 1]];
      for (let k = 0; k < 5; k++) {
        const t = k / 5;
        const mx = proj.x(lerp(a[0], b[0], t)) + rng.range(-8, 8), my = proj.y(lerp(a[1], b[1], t)) + rng.range(-6, 6);
        const s = rng.range(9, 17);
        g.strokeStyle = rgba(PAL.clayDeep, 0.62); g.lineWidth = 2.0; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(mx - s, my + s * 0.55); g.lineTo(mx, my - s * 0.6); g.lineTo(mx + s, my + s * 0.55); g.stroke();
        g.strokeStyle = rgba(PAL.parchment, 0.55); g.lineWidth = 1.1;
        g.beginPath(); g.moveTo(mx - s * 0.2, my - s * 0.15); g.lineTo(mx - s * 0.55, my + s * 0.36); g.stroke();
        tracker.add('bg', 'mountain_glyphs');
      }
    }
  }
  // rivers (bg: river_lines)
  const rivers = [
    [[-121.6, 41.2], [-121.4, 39.6], [-121.0, 38.4], [-121.7, 38.1], [-122.4, 38.05]],
    [[-119.0, 37.2], [-119.8, 36.6], [-120.2, 36.2]],
    [[-121.9, 37.5], [-121.3, 37.2], [-120.8, 37.0]],
    [[-122.8, 40.4], [-122.2, 39.9], [-121.9, 39.5]],
    [[-117.2, 34.0], [-117.6, 33.9], [-117.9, 33.7]],
    [[-114.7, 33.1], [-115.5, 33.3], [-116.2, 33.4]],
  ];
  for (const r of rivers) {
    drawRiver(g, r.map(([lon, lat]) => [proj.x(lon), proj.y(lat)]), rgba(PAL.petrolMid, 0.75), 2.6);
    tracker.add('bg', 'river_lines');
  }
  // forest glyphs (bg: forest_glyphs)
  for (let i = 0; i < 24; i++) {
    const fx = rng.range(proj.x(-124.2), proj.x(-118.0)), fy = rng.range(proj.y(41.5), proj.y(33.0)), s = rng.range(6, 10);
    g.fillStyle = rgba(PAL.leafDeep, rng.range(0.32, 0.55));
    g.beginPath(); g.moveTo(fx, fy - s); g.lineTo(fx - s * 0.7, fy + s * 0.5); g.lineTo(fx + s * 0.7, fy + s * 0.5); g.closePath(); g.fill();
    tracker.add('bg', 'forest_glyphs');
  }
  // desert stipple in the southeast (bg: desert_stipple)
  for (let i = 0; i < 36; i++) {
    const dx = rng.range(proj.x(-117.6), proj.x(-114.7)), dy = rng.range(proj.y(36.0), proj.y(32.8));
    g.fillStyle = rgba(PAL.clayDark, rng.range(0.25, 0.5));
    g.beginPath(); g.arc(dx, dy, rng.range(1.2, 2.6), 0, TAU); g.fill();
    tracker.add('bg', 'desert_stipple');
  }
  // county boundaries (thin dashed lines) (bg: county_lines)
  const countyLines = [
    [[-120.2, 41.9], [-120.0, 39.0]], [[-120.0, 41.9], [-120.9, 39.2]], [[-121.8, 39.5], [-120.4, 38.6]], [[-122.6, 38.6], [-121.2, 37.9]],
    [[-121.4, 36.9], [-120.0, 36.4]], [[-119.6, 35.9], [-118.4, 35.4]], [[-117.6, 34.9], [-116.4, 34.5]], [[-115.8, 34.1], [-114.8, 33.9]],
    [[-116.9, 33.5], [-116.4, 33.2]], [[-118.4, 34.3], [-117.2, 34.0]], [[-122.7, 40.7], [-121.8, 40.2]], [[-120.7, 40.5], [-119.6, 40.0]],
  ];
  for (const cl of countyLines) {
    g.strokeStyle = rgba(PAL.inkSoft, 0.42); g.lineWidth = 1.6; g.setLineDash([5, 5]);
    g.beginPath(); g.moveTo(proj.x(cl[0][0]), proj.y(cl[0][1])); g.lineTo(proj.x(cl[1][0]), proj.y(cl[1][1])); g.stroke();
    tracker.add('bg', 'county_lines');
  }
  g.setLineDash([]);
  g.restore();

  // cities (bg: city_dots)
  const cities = [
    ['Sacramento', -121.49, 38.58, 1], ['San Francisco', -122.42, 37.77, -1], ['San Jose', -121.89, 37.33, 1],
    ['Fresno', -119.79, 36.74, 1], ['Los Angeles', -118.24, 34.05, 1], ['San Diego', -117.16, 32.72, -1],
    ['Long Beach', -118.14, 33.77, 1], ['Bakersfield', -119.02, 35.37, 1], ['Redding', -122.39, 40.59, 1],
    ['Eureka', -124.16, 40.80, -1], ['Monterey', -121.89, 36.60, -1], ['Santa Barbara', -119.70, 34.42, -1],
    ['Riverside', -117.40, 33.95, 1], ['Stockton', -121.29, 37.96, 1], ['Modesto', -120.99, 37.64, 1],
    ['Oceanside', -117.38, 33.20, -1], ['Escondido', -117.09, 33.12, 1], ['El Centro', -115.56, 32.79, 1],
    ['San Luis Obispo', -120.66, 35.28, -1], ['Palm Springs', -116.55, 33.83, 1],
  ];
  for (const [name, lon, lat, align] of cities) {
    const cx = proj.x(lon), cy = proj.y(lat);
    circleDot(g, cx, cy, 4.6, PAL.clayDeep, rgba(PAL.parchment, 0.85));
    tracker.add('bg', 'city_dots');
    if (['Sacramento', 'San Francisco', 'Los Angeles', 'San Diego', 'Fresno', 'Eureka', 'El Centro'].includes(name)) {
      drawText(g, name, cx + align * 11, cy - 9, { font: '500 22px "Inter"', fill: PAL.ink, align: align > 0 ? 'left' : 'right', shadow: { color: 'rgba(245,223,172,0.85)', blur: 5, dy: 0 } });
    }
  }
  // San Diego County locator box (explained by next shot)
  const sdc = [proj.x(-117.65), proj.y(33.52), proj.x(-116.05), proj.y(32.50)];
  g.strokeStyle = PAL.overlayCyan; g.lineWidth = 4; g.setLineDash([12, 8]);
  g.strokeRect(sdc[0], sdc[1], sdc[2] - sdc[0], sdc[3] - sdc[1]); g.setLineDash([]);
  // corner ticks on locator
  g.strokeStyle = PAL.overlayCyan; g.lineWidth = 5;
  for (const [cx, cy, sx, sy] of [[sdc[0], sdc[1], 1, 1], [sdc[2], sdc[1], -1, 1], [sdc[0], sdc[3], 1, -1], [sdc[2], sdc[3], -1, -1]]) {
    g.beginPath(); g.moveTo(cx + sx * 26, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * 26); g.stroke();
  }
  drawText(g, 'San Diego County', sdc[2] - 6, sdc[1] - 14, { font: '600 26px "EB Garamond"', fill: PAL.overlayCyan, align: 'right' });
  // CA label
  drawText(g, 'CALIFORNIA', proj.x(-121.2), proj.y(41.0), { font: '600 54px "EB Garamond"', fill: rgba(PAL.ink, 0.88), align: 'center', tracking: 10, shadow: { color: 'rgba(245,223,172,0.7)', blur: 6, dy: 0 } });
  drawText(g, 'PACIFIC OCEAN', proj.x(-124.6), proj.y(35.0), { font: 'italic 500 32px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.7), align: 'center', tracking: 7, rotate: -1.06 });
  // foreground overlay: highway-style routes between cities, survey crosses, outline ticks
  g.strokeStyle = rgba(PAL.overlayAmber, 0.78); g.lineWidth = 2.6; g.setLineDash([10, 8]);
  const caRoutes = [[-121.49,38.58,-122.42,37.77],[-121.49,38.58,-119.79,36.74],[-119.79,36.74,-119.02,35.37],[-119.02,35.37,-118.24,34.05],[-118.24,34.05,-117.16,32.72],[-118.24,34.05,-117.40,33.95],[-117.40,33.95,-116.55,33.83],[-116.55,33.83,-115.56,32.79],[-122.42,37.77,-121.89,37.33],[-121.89,37.33,-120.66,35.28],[-120.66,35.28,-119.70,34.42],[-119.70,34.42,-118.24,34.05],[-122.39,40.59,-121.49,38.58],[-124.16,40.80,-122.39,40.59],[-121.29,37.96,-120.99,37.64]];
  for (const [a,b,c,d] of caRoutes) { g.beginPath(); g.moveTo(proj.x(a), proj.y(b)); g.lineTo(proj.x(c), proj.y(d)); g.stroke(); tracker.add('fg', 'route_lines'); }
  g.setLineDash([]);
  for (let i = 0; i < 32; i++) {
    const sx = rng.range(frame[0] + 40, frame[2] - 40), sy = rng.range(frame[1] + 40, frame[3] - 40);
    g.strokeStyle = rgba(PAL.overlayCyan, 0.65); g.lineWidth = 2;
    g.beginPath(); g.moveTo(sx - 8, sy); g.lineTo(sx + 8, sy); g.moveTo(sx, sy - 8); g.lineTo(sx, sy + 8); g.stroke();
    tracker.add('fg', 'survey_crosses');
  }
  for (let i = 0; i < caP.length; i++) {
    const [x, y] = caP[i];
    g.strokeStyle = rgba(PAL.overlayAmber, 0.9); g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, 6, 0, TAU); g.stroke();
    tracker.add('fg', 'border_ticks');
  }
  for (let i = 0; i < 24; i++) {
    const tx = 120 + (i / 23) * 1680;
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx, 118); g.lineTo(tx, 132); g.stroke();
    tracker.add('fg', 'frame_ticks');
  }
  for (const [lon, lat] of [[-122.42,37.77],[-121.49,38.58],[-119.79,36.74],[-119.02,35.37],[-118.24,34.05],[-117.16,32.72],[-117.40,33.95],[-116.55,33.83],[-115.56,32.79],[-121.89,37.33],[-120.66,35.28],[-119.70,34.42],[-122.39,40.59],[-124.16,40.80]]) {
    g.strokeStyle = rgba(PAL.overlayAmber, 0.8); g.lineWidth = 2.4;
    g.beginPath(); g.arc(proj.x(lon), proj.y(lat), 9, 0, TAU); g.stroke();
    tracker.add('fg', 'route_nodes');
  }
  for (let i = 0; i < 24; i++) {
    const tx = 120 + (i / 23) * 1680;
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx, 948); g.lineTo(tx, 934); g.stroke();
    tracker.add('fg', 'frame_ticks_bottom');
  }
  tracker.add('fg', 'compass_rose', 1);
  drawCompass(g, 1700, 250, 58);
  drawScaleBar(g, 150, 878, 315, 200, 'approximate state scale');
  drawText(g, 'STATE PLATE · BOUNDARIES GENERALISED', 1740, H - 74, { font: '600 21px "Inter"', fill: rgba(PAL.inkSoft, 0.85), align: 'right' });
  g.restore();
  return { layer, proj, sdc, frame };
}

// ---------- SAN DIEGO COUNTY MAP ----------
function buildCountyMap(env) {
  const rng = makeRng('m01-county-map-v3');
  const tracker = env.tracker;
  const layer = env.createCanvas(3840, 2160);
  const g = layer.getContext('2d');
  g.save(); g.scale(2, 2);
  const grain = g.createPattern(makeGrainTile(env.createCanvas, 512, 97), 'repeat');
  drawPaper(g, rng, grain);
  // bbox around SD county
  const frame = [120, 130, 1800, 900];
  const proj = makeProj([-117.88, -115.82, 32.32, 33.72], frame);
  const P = (lon, lat) => [proj.x(lon), proj.y(lat)];
  // ocean
  const ocean = g.createLinearGradient(frame[0], 0, frame[2], 0);
  ocean.addColorStop(0, '#0A2228'); ocean.addColorStop(0.5, '#0D2930'); ocean.addColorStop(1, '#123B43');
  g.fillStyle = ocean; g.fillRect(frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]);
  g.save(); g.beginPath(); g.rect(frame[0], frame[1], frame[2] - frame[0], frame[3] - frame[1]); g.clip();
  // ocean engraving (bg: ocean_engraving)
  for (let i = 0; i < 40; i++) {
    const wx = rng.range(frame[0] + 20, proj.x(-117.4)), wy = rng.range(frame[1] + 20, frame[3] - 20), l = rng.range(34, 90);
    g.strokeStyle = rgba(PAL.petrolLight, rng.range(0.26, 0.55)); g.lineWidth = rng.range(1.4, 2.6); g.lineCap = 'round';
    g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + l / 2, wy - 7, wx + l, wy); g.stroke();
    tracker.add('bg', 'ocean_engraving');
  }
  // bathymetric contour arcs (bg: bathymetry)
  for (let i = 0; i < 14; i++) {
    const cx = proj.x(-117.7), cy = proj.y(32.6), r = 160 + i * 34;
    g.strokeStyle = rgba(PAL.petrolLight, 0.20); g.lineWidth = 1.6;
    g.beginPath(); g.arc(cx, cy, r, Math.PI * 1.15, Math.PI * 1.94); g.stroke();
    tracker.add('bg', 'bathymetry');
  }
  g.restore();

  drawGraticule(g, proj, 0.5, 0.22, false);
  // land: San Diego County polygon (stylized, generalised boundary)
  const sdc = [[-117.60, 33.46], [-117.42, 33.44], [-117.28, 33.36], [-117.42, 33.20], [-117.26, 32.96], [-117.27, 32.84], [-117.24, 32.67], [-117.12, 32.60], [-117.12, 32.54], [-116.10, 32.62], [-116.08, 33.10], [-116.32, 33.24], [-116.62, 33.34], [-116.92, 33.42], [-117.32, 33.46]];
  // neighboring land: Orange/Riverside (north), Imperial (east), Mexico (south)
  const northLand = [[-117.60, 33.46], [-117.32, 33.46], [-116.92, 33.42], [-116.62, 33.34], [-116.32, 33.24], [-116.08, 33.10], [-115.7, 33.1], [-115.7, 34.05], [-118.0, 34.05], [-118.0, 33.55], [-117.75, 33.55], [-117.60, 33.5]];
  const eastLand = [[-116.08, 33.10], [-116.32, 33.24], [-116.62, 33.34], [-116.92, 33.42], [-117.32, 33.46], [-116.92, 34.05], [-115.7, 34.05], [-115.7, 32.62], [-116.10, 32.62]];
  // actually east land should be to the right of county; draw a bigger landmass behind all and then clip county on top
  const landAll = [[-117.75, 33.55], [-117.72, 33.72], [-115.82, 33.72], [-115.82, 32.32], [-117.12, 32.32], [-117.12, 32.54], [-117.60, 33.46]];
  const southLand = [[-117.12, 32.54], [-117.12, 32.32], [-115.82, 32.32], [-115.82, 32.62], [-116.10, 32.62]];
  // draw neighbor land (muted)
  for (const [pts, fill, label, lp] of [
    [landAll, '#D8B57E', 'ORANGE / RIVERSIDE COUNTIES', [-116.75, 33.58]],
    [southLand, '#CB9F68', 'MEXICO', [-116.25, 32.42]],
  ]) {
    const pp = pts.map(([lon, lat]) => P(lon, lat));
    g.fillStyle = fill; polyPath(g, pp); g.fill();
    g.strokeStyle = rgba(PAL.ink, 0.6); g.lineWidth = 2; g.stroke();
  }
  // county shadow + fill
  const sdcP = sdc.map(([lon, lat]) => P(lon, lat));
  g.save(); g.translate(8, 9); g.fillStyle = 'rgba(4,14,18,0.42)'; polyPath(g, sdcP); g.fill(); g.restore();
  const cg = g.createLinearGradient(proj.x(-117.6), proj.y(33.5), proj.x(-116.1), proj.y(32.5));
  cg.addColorStop(0, '#F0D5A0'); cg.addColorStop(0.5, '#E5C086'); cg.addColorStop(1, '#D9AC72');
  g.fillStyle = cg; polyPath(g, sdcP); g.fill();
  g.strokeStyle = rgba(PAL.ink, 0.92); g.lineWidth = 4; g.lineJoin = 'round'; g.stroke();
  g.strokeStyle = rgba(PAL.goldPale, 0.5); g.lineWidth = 1.3; g.stroke();
  // county boundary dashed overlay (cyan explanatory)
  g.strokeStyle = rgba(PAL.overlayCyan, 0.9); g.lineWidth = 3.4; g.setLineDash([14, 9]);
  polyPath(g, sdcP); g.stroke(); g.setLineDash([]);

  // county interior details (bg families)
  g.save(); polyPath(g, sdcP); g.clip();
  // street grid / urban blocks (bg: street_blocks): clusters along coast corridor
  const urbanCenters = [
    [-117.16, 32.72, 120, 1.0], [-117.08, 32.64, 80, 0.85], [-117.09, 33.12, 90, 0.8], [-117.38, 33.20, 76, 0.75],
    [-116.96, 32.79, 70, 0.7], [-117.35, 33.16, 60, 0.65], [-117.29, 33.04, 52, 0.6], [-116.85, 33.04, 40, 0.5],
  ];
  let streetCount = 0;
  for (const [lon, lat, rad, inten] of urbanCenters) {
    const cx = proj.x(lon), cy = proj.y(lat);
    for (let i = 0; i < 10; i++) {
      const gx = cx + rng.range(-rad, rad), gy = cy + rng.range(-rad * 0.62, rad * 0.62);
      g.strokeStyle = rgba(PAL.inkSoft, 0.26 * inten + 0.08); g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(gx - rng.range(8, 24), gy); g.lineTo(gx + rng.range(8, 24), gy + rng.range(-3, 3)); g.stroke();
      if (i % 2 === 0) { g.beginPath(); g.moveTo(gx, gy - rng.range(8, 18)); g.lineTo(gx + rng.range(-3, 3), gy + rng.range(8, 18)); g.stroke(); }
      streetCount++; tracker.add('bg', 'street_blocks');
    }
    // tiny block fills around the center
    for (let i = 0; i < 5; i++) {
      const bx = cx + rng.range(-rad * 0.7, rad * 0.7), by = cy + rng.range(-rad * 0.42, rad * 0.42), bw = rng.range(5, 11);
      g.fillStyle = rgba(PAL.clayDark, 0.22 * inten + 0.06); g.fillRect(bx, by, bw, bw * 0.6);
      tracker.add('bg', 'street_blocks');
    }
  }
  // relief hatch & mountains (bg: mountain_glyphs, relief_hatching)
  for (let i = 0; i < 40; i++) {
    const hx = rng.range(proj.x(-117.3), proj.x(-116.1)), hy = rng.range(proj.y(33.4), proj.y(32.6)), l = rng.range(16, 40);
    g.strokeStyle = rgba(PAL.clayDeep, rng.range(0.16, 0.3)); g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + l * 0.86, hy - l * 0.5); g.stroke();
    tracker.add('bg', 'relief_hatching');
  }
  // mountain ranges (Peninsular + Laguna) (bg: mountain_glyphs)
  for (const rngPts of [
    [[-116.6, 33.4], [-116.45, 33.15], [-116.35, 32.9], [-116.25, 32.68]],
    [[-116.85, 32.95], [-116.72, 32.72], [-116.62, 32.62]],
    [[-117.1, 33.35], [-116.95, 33.2], [-116.85, 33.1]],
  ]) {
    for (let k = 0; k < rngPts.length - 1; k++) {
      const a = rngPts[k], b = rngPts[k + 1];
      for (let j = 0; j < 5; j++) {
        const t = j / 5, mx = proj.x(lerp(a[0], b[0], t)) + rng.range(-5, 5), my = proj.y(lerp(a[1], b[1], t)) + rng.range(-5, 5), s = rng.range(8, 15);
        g.strokeStyle = rgba(PAL.clayDeep, 0.6); g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(mx - s, my + s * 0.55); g.lineTo(mx, my - s * 0.6); g.lineTo(mx + s, my + s * 0.55); g.stroke();
        g.strokeStyle = rgba(PAL.parchment, 0.5); g.lineWidth = 1.0;
        g.beginPath(); g.moveTo(mx - s * 0.2, my - s * 0.15); g.lineTo(mx - s * 0.55, my + s * 0.36); g.stroke();
        tracker.add('bg', 'mountain_glyphs');
      }
    }
  }
  // rivers / creeks (bg: river_lines)
  for (const r of [
    [[-117.28, 33.12], [-117.2, 33.06], [-117.12, 33.04], [-117.02, 32.98]],
    [[-117.02, 33.38], [-116.95, 33.2], [-116.9, 33.08]],
    [[-116.8, 32.86], [-116.72, 32.76], [-116.68, 32.66]],
    [[-116.55, 33.25], [-116.5, 33.1], [-116.42, 32.98]],
    [[-117.5, 33.3], [-117.42, 33.2], [-117.36, 33.08]],
    [[-116.3, 32.8], [-116.2, 32.68], [-116.14, 32.6]],
  ]) {
    drawRiver(g, r.map(([lon, lat]) => P(lon, lat)), rgba(PAL.petrolMid, 0.78), 3.0);
    tracker.add('bg', 'river_lines');
  }
  // forest / chaparral glyphs (bg: forest_glyphs)
  for (let i = 0; i < 28; i++) {
    const fx = rng.range(proj.x(-116.95), proj.x(-116.15)), fy = rng.range(proj.y(33.4), proj.y(32.65)), s = rng.range(5, 9);
    g.fillStyle = rgba(PAL.leafDeep, rng.range(0.3, 0.55));
    g.beginPath(); g.moveTo(fx, fy - s); g.lineTo(fx - s * 0.7, fy + s * 0.5); g.lineTo(fx + s * 0.7, fy + s * 0.5); g.closePath(); g.fill();
    g.fillStyle = rgba(PAL.clayDeep, 0.55); g.fillRect(fx - 0.8, fy + s * 0.5, 1.6, s * 0.45);
    tracker.add('bg', 'forest_glyphs');
  }
  // desert stipple east (bg: desert_stipple)
  for (let i = 0; i < 44; i++) {
    const dx = rng.range(proj.x(-116.5), proj.x(-116.1)), dy = rng.range(proj.y(33.25), proj.y(32.62));
    g.fillStyle = rgba(PAL.clayDark, rng.range(0.25, 0.5));
    g.beginPath(); g.arc(dx, dy, rng.range(1.2, 2.8), 0, TAU); g.fill();
    tracker.add('bg', 'desert_stipple');
  }
  // coastal stipple (bg: coastal_stipple)
  drawCoastStipple(g, rng, sdcP, 26, rgba(PAL.clayDeep, 0.5), 12, true);
  tracker.add('bg', 'coastal_stipple', 26);
  // contour lines (bg: contour_lines)
  for (let i = 0; i < 14; i++) {
    const cx = rng.range(proj.x(-117.3), proj.x(-116.2)), cy = rng.range(proj.y(33.4), proj.y(32.7)), cl = rng.range(30, 80);
    g.strokeStyle = rgba(PAL.parchment, 0.42); g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + cl * 0.5, cy + rng.range(-14, 14), cx + cl, cy + rng.range(-6, 6)); g.stroke();
    tracker.add('bg', 'contour_lines');
  }
  g.restore();

  // city/town dots + labels (bg: city_dots)
  const towns = [
    ['Oceanside', -117.38, 33.20], ['Carlsbad', -117.35, 33.16], ['Encinitas', -117.29, 33.04], ['Escondido', -117.09, 33.12],
    ['San Diego', -117.16, 32.72], ['Chula Vista', -117.08, 32.64], ['El Cajon', -116.96, 32.79], ['Julian', -116.60, 33.08],
    ['Alpine', -116.77, 32.84], ['Ramona', -116.86, 33.04], ['Vista', -117.24, 33.20], ['San Marcos', -117.17, 33.14],
    ['Santee', -117.0, 32.84], ['Coronado', -117.18, 32.68], ['Imperial Beach', -117.12, 32.58], ['Borrego Springs', -116.38, 33.26],
  ];
  for (const [name, lon, lat] of towns) {
    const [cx, cy] = P(lon, lat);
    circleDot(g, cx, cy, 5.2, PAL.clayDeep, rgba(PAL.parchment, 0.85));
    tracker.add('bg', 'city_dots');
    if (['Oceanside', 'Escondido', 'San Diego', 'Chula Vista', 'El Cajon', 'Julian', 'Borrego Springs'].includes(name)) {
      drawText(g, name, cx + 11, cy - 8, { font: '500 24px "Inter"', fill: PAL.ink, shadow: { color: 'rgba(245,223,172,0.9)', blur: 5, dy: 0 } });
    }
  }
  // labels
  const titlePt = P(-116.98, 33.36), oceanPt = P(-117.63, 32.95), mexicoPt = P(-116.45, 32.42);
  drawText(g, 'San Diego County', titlePt[0], titlePt[1], { font: '600 66px "EB Garamond"', fill: PAL.ink, align: 'center', tracking: 2, shadow: { color: 'rgba(245,223,172,0.75)', blur: 6, dy: 0 } });
  drawText(g, 'PACIFIC OCEAN', oceanPt[0], oceanPt[1], { font: 'italic 500 28px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.75), align: 'center', tracking: 4, rotate: -0.2 });
  drawText(g, 'MEXICO', mexicoPt[0], mexicoPt[1], { font: '600 24px "Inter"', fill: rgba(PAL.inkSoft, 0.78), align: 'center', tracking: 5 });
  // survey marks: cyan border ticks along county boundary (fg)
  for (let i = 0; i < sdc.length; i++) {
    const [x, y] = P(sdc[i][0], sdc[i][1]);
    g.strokeStyle = rgba(PAL.overlayCyan, 0.9); g.lineWidth = 4;
    g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 10, y); g.moveTo(x, y - 10); g.lineTo(x, y + 10); g.stroke();
    tracker.add('fg', 'border_ticks');
  }
  // combat-zone corridor overlay (illustrative, explanatory amber/cyan): along urban coast corridor
  const corridor = [
    [-117.42, 33.22], [-117.35, 33.14], [-117.29, 33.04], [-117.26, 32.95], [-117.22, 32.86], [-117.16, 32.76], [-117.12, 32.66], [-117.08, 32.6],
  ];
  const corridorPts = corridor.map(([lon, lat]) => P(lon, lat));
  // route ticks/segments counted as fg overlay families: 24 front segments + 12 clash markers + 8 focus rings
  for (let k = 0; k < 24; k++) tracker.add('fg', 'front_line_segments');
  for (let k = 0; k < 12; k++) tracker.add('fg', 'clash_markers');
  for (let k = 0; k < 8; k++) tracker.add('fg', 'focus_rings');
  // inland second corridor (Escondido–El Cajon)
  const corridor2 = [[-117.09, 33.14], [-117.03, 33.05], [-116.97, 32.85], [-116.96, 32.79], [-117.02, 32.70]];
  for (let k = 0; k < 10; k++) tracker.add('fg', 'front_line_segments');
  // graticule line count (bg)
  for (let lon = -118; lon <= -116; lon += 0.5) tracker.add('bg', 'graticule_lines');
  for (let lat = 32.5; lat <= 34; lat += 0.5) tracker.add('bg', 'graticule_lines');
  // foreground overlay families: survey crosses, road links, frame ticks
  for (let i = 0; i < 18; i++) {
    const sx = rng.range(frame[0] + 50, frame[2] - 50), sy = rng.range(frame[1] + 50, frame[3] - 50);
    g.strokeStyle = rgba(PAL.overlayCyan, 0.6); g.lineWidth = 2;
    g.beginPath(); g.moveTo(sx - 8, sy); g.lineTo(sx + 8, sy); g.moveTo(sx, sy - 8); g.lineTo(sx, sy + 8); g.stroke();
    tracker.add('fg', 'survey_crosses');
  }
  const cRoads = [[-117.38,33.20,-117.35,33.16],[-117.35,33.16,-117.29,33.04],[-117.29,33.04,-117.16,32.72],[-117.16,32.72,-117.08,32.64],[-117.16,32.72,-116.96,32.79],[-117.09,33.12,-117.0,32.84],[-117.0,32.84,-116.96,32.79],[-117.09,33.12,-116.86,33.04],[-116.86,33.04,-116.6,33.08],[-117.16,32.72,-116.77,32.84],[-117.38,33.20,-117.09,33.12],[-117.29,33.04,-116.86,33.04]];
  g.strokeStyle = rgba(PAL.overlayAmber, 0.72); g.lineWidth = 2.2; g.setLineDash([8, 6]);
  for (const [a,b,c,d] of cRoads) { g.beginPath(); g.moveTo(P(a,b)[0], P(a,b)[1]); g.lineTo(P(c,d)[0], P(c,d)[1]); g.stroke(); tracker.add('fg', 'route_lines'); }
  g.setLineDash([]);
  for (let i = 0; i < 24; i++) {
    const tx = 120 + (i / 23) * 1680;
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx, 118); g.lineTo(tx, 132); g.stroke();
    tracker.add('fg', 'frame_ticks');
  }
  tracker.add('fg', 'compass_rose', 1);
  drawMapFrame(g);
  drawCompass(g, 1700, 250, 56);
  drawScaleBar(g, 150, 880, 235, 30, 'approximate county scale');
  drawText(g, 'SAN DIEGO COUNTY · ILLUSTRATIVE FRONT CORRIDOR', 1740, H - 74, { font: '600 20px "Inter"', fill: rgba(PAL.inkSoft, 0.85), align: 'right' });

  g.restore();
  return { layer, proj, corridor: corridorPts, corridor2: corridor2.map(([lon, lat]) => P(lon, lat)), P, sdcP };
}

module.exports = { buildWorldMap, buildRegionMap, buildCaliforniaMap, buildCountyMap, makeProj, drawCompass, drawScaleBar, circleDot };
