'use strict';
// M01 S09 [2250,2755) 37.50-45.92 s region map ("where the fighting is the heaviest"
//          + the Amazon is not the place) and S10 [2755,3090) 45.92-51.50 s
//          (California -> San Diego County -> combat zones).
const { PAL, rgba, mix } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeOutCubic, TAU } = require('../engine/util');
const { DetailTracker } = require('../engine/detail');
const { buildRegionMap, buildCaliforniaMap, buildCountyMap } = require('../art/maps');
const { drawText, roundRect, softEllipse } = require('../engine/draw');

const W = 1920, H = 1080;

// ---------- S09 ----------
function buildS09() {
  const tracker = new DetailTracker('S09-regionmap');
  const region = buildRegionMap({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker });
  const t0 = 37.5, t1 = 45.92;
  function drawAmazonInset(ctx, t, x, y, w, h, alpha) {
    if (alpha <= 0.01) return;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(4,14,18,0.55)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#123B43'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.save(); roundRect(ctx, x, y, w, h, 12); ctx.clip();
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#3D5643'); g.addColorStop(1, '#163A32');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    // winding river (the Amazon cue)
    ctx.strokeStyle = '#C9B57A'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 10, y + h * 0.62); ctx.bezierCurveTo(x + w * 0.25, y + h * 0.25, x + w * 0.55, y + h * 0.85, x + w + 10, y + h * 0.4); ctx.stroke();
    ctx.strokeStyle = '#6FD7D9'; ctx.globalAlpha = alpha * 0.8; ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
    ctx.beginPath(); ctx.moveTo(x - 10, y + h * 0.62); ctx.bezierCurveTo(x + w * 0.25, y + h * 0.25, x + w * 0.55, y + h * 0.85, x + w + 10, y + h * 0.4); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = alpha;
    // tributary + jungle canopy glyphs
    ctx.strokeStyle = 'rgba(201,181,122,0.6)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + w * 0.35, y - 4); ctx.quadraticCurveTo(x + w * 0.42, y + h * 0.4, x + w * 0.5, y + h * 0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w * 0.78, y + h + 4); ctx.quadraticCurveTo(x + w * 0.7, y + h * 0.6, x + w * 0.62, y + h * 0.42); ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const px = x + 22 + (i * 53) % (w - 40), py = y + 24 + ((i * 37) % (h - 60));
      const s = 9 + (i % 4) * 3;
      ctx.fillStyle = rgba(i % 2 ? '#22362B' : '#2E4B3A', 0.85);
      ctx.beginPath(); ctx.arc(px, py, s, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba('#92A877', 0.35);
      ctx.beginPath(); ctx.arc(px - s * 0.3, py - s * 0.3, s * 0.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = rgba(PAL.goldPale, 0.75); ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 12); ctx.stroke();
    drawText(ctx, 'Amazon basin', x + 22, y + 40, { font: '600 30px "EB Garamond"', fill: PAL.parchment, shadow: { color: 'rgba(7,26,31,0.9)', blur: 5, dy: 2 } });
    drawText(ctx, 'not the front line', x + 22, y + 70, { font: 'italic 500 22px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.85), shadow: { color: 'rgba(7,26,31,0.9)', blur: 5, dy: 2 } });
    // soft cyan strike-through
    ctx.strokeStyle = rgba(PAL.overlayCyan, 0.95); ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 22, y + h - 30); ctx.lineTo(x + 22 + 170, y + h - 30); ctx.stroke();
    ctx.restore();
  }
  function draw(ctx, t) {
    ctx.save();
    // slow drift on the western map
    const u = easeInOut(clamp((t - t0) / (t1 - t0)));
    const z = lerp(1.06, 1.01, u);
    ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960 + lerp(-20, 14, u), -560);
    ctx.drawImage(region.layer, 0, 0, W, H);

    // pulsing focus ring on California / heaviest fighting area
    const P = region.proj;
    const fx = P.x(-118.6), fy = P.y(34.6);
    const pulse = 0.5 + 0.5 * Math.sin(TAU * 0.9 * t);
    ctx.strokeStyle = rgba(PAL.overlayAmber, 0.55 + 0.35 * pulse); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(fx, fy, 128 + 15 * pulse, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(PAL.overlayCyan, 0.5); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(fx, fy, 154 + 8 * pulse, 0.4, 2.1); ctx.stroke();

    // "remote jungle in the Amazon" inset appears with the cue, then recedes
    const aIn = smoothstep(43.35, 43.85, t) * (1 - smoothstep(45.15, 45.75, t));
    drawAmazonInset(ctx, t, 150, 150, 360, 250, aIn);
    // arrow from the inset toward California after it fades: "to find it"
    const aArrow = smoothstep(45.05, 45.5, t);
    if (aArrow > 0.01) {
      ctx.save(); ctx.globalAlpha = aArrow;
      ctx.strokeStyle = rgba(PAL.overlayAmber, 0.95); ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 24;
      ctx.beginPath(); ctx.moveTo(520, 310); ctx.quadraticCurveTo(900, 250, fx - 140, fy - 20); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PAL.overlayAmber;
      ctx.beginPath(); ctx.moveTo(fx - 160, fy - 14); ctx.lineTo(fx - 196, fy - 34); ctx.lineTo(fx - 190, fy + 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // gentle warm vignette
    ctx.fillStyle = `rgba(255,196,100,${0.015 + 0.012 * Math.sin(TAU * 0.12 * t)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  return { id: 'S09', draw, summary: () => tracker.summary() };
}

// ---------- S10 ----------
function buildS10() {
  const trackerA = new DetailTracker('S10a-california');
  const trackerB = new DetailTracker('S10b-county');
  const ca = buildCaliforniaMap({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker: trackerA });
  const county = buildCountyMap({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker: trackerB });
  const tCut = 48.0, t0 = 45.92, t1 = 51.5;

  function drawCalifornia(ctx, t) {
    ctx.save();
    // start close on the San Diego locator, pull out to full California
    const u = easeInOut(clamp((t - 45.92) / (47.85 - 45.92)));
    const z = lerp(1.5, 1.0, u);
    // clamp the camera centre so the 4K layer always covers the whole frame (no transparent/black edge)
    const halfW = 960 / z, halfH = 540 / z;
    const boxCx = clamp(lerp((ca.sdc[0] + ca.sdc[2]) / 2, 960, u), halfW, W - halfW);
    const boxCy = clamp(lerp((ca.sdc[1] + ca.sdc[3]) / 2, 540, u), halfH, H - halfH);
    ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-boxCx, -boxCy);
    ctx.drawImage(ca.layer, 0, 0, W, H);
    // pulsing locator corners (corner brackets only, so the underlying 'San Diego' label stays readable)
    const pulse = 0.5 + 0.5 * Math.sin(TAU * 1.1 * t);
    ctx.strokeStyle = rgba(PAL.overlayCyan, 0.6 + 0.38 * pulse); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const lx0 = ca.sdc[0] - 8, ly0 = ca.sdc[1] - 8, lx1 = ca.sdc[2] + 8, ly1 = ca.sdc[3] + 8, leg = 34;
    ctx.beginPath();
    ctx.moveTo(lx0 + leg, ly0); ctx.lineTo(lx0, ly0); ctx.lineTo(lx0, ly0 + leg);
    ctx.moveTo(lx1 - leg, ly0); ctx.lineTo(lx1, ly0); ctx.lineTo(lx1, ly0 + leg);
    ctx.moveTo(lx0 + leg, ly1); ctx.lineTo(lx0, ly1); ctx.lineTo(lx0, ly1 - leg);
    ctx.moveTo(lx1 - leg, ly1); ctx.lineTo(lx1, ly1); ctx.lineTo(lx1, ly1 - leg);
    ctx.stroke();
    // in-scene label repeats place name large on the state when spoken
    const la = smoothstep(46.15, 46.55, t) * (1 - smoothstep(47.65, 47.95, t));
    ctx.globalAlpha = la;
    ctx.translate(boxCx, boxCy); ctx.scale(1 / z, 1 / z); ctx.translate(-boxCx, -boxCy);
    drawText(ctx, 'California', 1330, 360, { font: 'italic 600 78px "EB Garamond Italic"', fill: PAL.parchment, align: 'center', shadow: { color: 'rgba(7,26,31,0.9)', blur: 10, dy: 3 } });
    ctx.restore();
  }

  function drawCorridor(ctx, t, startT, speed = 1) {
    // animated combat-zone overlay along the urban corridor(s), in the county map's coordinates
    const P = county.P;
    const p1 = clamp((t - startT) / (1.7 * speed), 0, 1);
    const p2 = clamp((t - startT - 0.55 * speed) / (1.7 * speed), 0, 1);
    const drawLine = (pts, prog, phase) => {
      if (prog <= 0.01) return;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const total = pts.length - 1;
      const lim = prog * total;
      // outer glow
      ctx.strokeStyle = rgba(PAL.overlayAmber, 0.28); ctx.lineWidth = 22;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= Math.min(total, Math.ceil(lim)); i++) {
        const a = pts[i - 1], b = pts[i], seg = Math.min(1, lim - (i - 1));
        ctx.lineTo(lerp(a[0], b[0], seg), lerp(a[1], b[1], seg));
      }
      ctx.stroke();
      // main dashed front line
      ctx.strokeStyle = PAL.overlayAmber; ctx.lineWidth = 7; ctx.setLineDash([18, 12]); ctx.lineDashOffset = -t * 34;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= Math.min(total, Math.ceil(lim)); i++) {
        const a = pts[i - 1], b = pts[i], seg = Math.min(1, lim - (i - 1));
        ctx.lineTo(lerp(a[0], b[0], seg), lerp(a[1], b[1], seg));
      }
      ctx.stroke(); ctx.setLineDash([]);
      // clash markers along the drawn part
      for (let i = 1; i <= Math.min(total, Math.ceil(lim)); i++) {
        const a = pts[i - 1], b = pts[i], seg = Math.min(1, lim - (i - 1));
        const mx = lerp(a[0], b[0], seg * 0.5), my = lerp(a[1], b[1], seg * 0.5);
        const bob = 1 + 0.25 * Math.sin(TAU * 2.2 * t + i * 1.7 + phase);
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.95); ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(mx - 9 * bob, my - 9 * bob); ctx.lineTo(mx + 9 * bob, my + 9 * bob);
        ctx.moveTo(mx + 9 * bob, my - 9 * bob); ctx.lineTo(mx - 9 * bob, my + 9 * bob); ctx.stroke();
        // small amber tick pair (front line marks)
        ctx.strokeStyle = rgba(PAL.goldPale, 0.9); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(mx - 14, my + 14); ctx.lineTo(mx - 4, my + 22); ctx.moveTo(mx + 14, my + 14); ctx.lineTo(mx + 4, my + 22); ctx.stroke();
      }
      ctx.restore();
    };
    drawLine(county.corridor, p1, 0);
    drawLine(county.corridor2, p2, 1.3);
    // pulsing hotspot ripples along the corridor hubs: continuous local motion for the whole plate
    // (replaces the static hold that existed before the corridor draw-on started)
    const hubs = [county.corridor[1], county.corridor[3], county.corridor[4], county.corridor[5], county.corridor2[2]];
    const pulseIn = smoothstep(startT, startT + 0.06, t);
    hubs.forEach((pt, i) => {
      for (let j = 0; j < 3; j++) {
        const cyc = 0.5;
        const age = ((((t - startT + i * 0.09 + j * 0.1667) % cyc) + cyc) % cyc) / cyc;
        const a = Math.max(0, 1 - age) * 0.78 * pulseIn;
        if (a <= 0.01) continue;
        ctx.strokeStyle = rgba(PAL.overlayCyan, a); ctx.lineWidth = 12;
        ctx.beginPath(); ctx.arc(pt[0], pt[1], 12 + 122 * age, 0, TAU); ctx.stroke();
      }
      ctx.fillStyle = rgba(PAL.overlayAmber, 0.9 * pulseIn);
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 9, 0, TAU); ctx.fill();
    });
  }

  function drawCounty(ctx, t, startT = 48.0, zoomOut = false) {
    ctx.save();
    // Locked 1.0 framing for the county plate: the full plate (scale bar, footer, all town labels)
    // stays inside the frame; S11a then takes over the camera and zooms in from this exact state.
    const z = 1.0, cx = 960, cy = 540;
    ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-cx, -cy);
    ctx.drawImage(county.layer, 0, 0, W, H);
    // combat zone overlay draws 49.75-51.25, timed to "massive combat zones"
    drawCorridor(ctx, t, 48.12, 1);
    // label "combat zones"
    const la = smoothstep(50.35, 50.75, t) * (1 - smoothstep(51.85, 52.25, t));
    if (la > 0.01) {
      const anchor = county.corridor[4];
      ctx.save(); ctx.globalAlpha = la;
      ctx.strokeStyle = rgba(PAL.overlayCyan, 0.95); ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(anchor[0] + 22, anchor[1] - 40); ctx.lineTo(1460, 300); ctx.lineTo(1780, 300); ctx.stroke();
      ctx.fillStyle = 'rgba(13,41,48,0.88)'; ctx.strokeStyle = 'rgba(255,188,83,0.65)'; ctx.lineWidth = 2;
      roundRect(ctx, 1290, 262, 310, 74, 10); ctx.fill(); ctx.stroke();
      drawText(ctx, 'combat zones', 1312, 296, { font: '600 34px "EB Garamond"', fill: PAL.goldPale });
      drawText(ctx, 'illustrative front corridor', 1312, 320, { font: 'italic 500 21px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.8) });
      ctx.restore();
    }
    // pulsing highlight on the county border mark
    ctx.fillStyle = `rgba(255,200,110,${0.012 + 0.01 * Math.sin(TAU * 0.12 * t)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function draw(ctx, t) {
    if (t < tCut) drawCalifornia(ctx, t);
    else drawCounty(ctx, t, tCut);
  }
  return {
    id: 'S10', draw,
    summary: () => {
      const a = trackerA.summary(), b = trackerB.summary();
      return { scene: 'S10', subscenes: { california: a, county: b }, foreground: { total: Math.min(a.foreground.total, b.foreground.total) }, background: { total: Math.min(a.background.total, b.background.total) }, pass: a.pass && b.pass };
    },
    county, ca, drawCounty, drawCorridor,
  };
}

module.exports = { buildS09, buildS10 };
