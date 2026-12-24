'use strict';
// M02 map/diagram scenes: S14 territory map, S17 survey transect, S19/S20 generic war map.
// Each builder returns { id, layer, draw(ctx,t), summary } in 1920x1080 design space.
const { PAL, rgba, mix } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeOutCubic, pulse, TAU } = require('../engine/util');
const { drawText, roundRect, softEllipse, registerFonts } = require('../engine/draw');
const { DetailTracker } = require('../engine/detail');
const { buildTerritory, buildSurvey, buildWarMap } = require('../art/m02maps');

const W = 1920, H = 1080;

function plate(ctx, x, y, w, h, title, sub, accent, alpha, align) {
  if (alpha <= 0.004) return;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(10,32,38,0.86)'; ctx.strokeStyle = rgba(accent, 0.75); ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = accent; roundRect(ctx, x, y + 10, 5, h - 20, 2); ctx.fill();
  drawText(ctx, title, x + 22, y + (sub ? h * 0.40 : h * 0.58), { font: '600 28px "Inter"', fill: PAL.parchment, baseline: 'middle', align: align || 'left' });
  if (sub) drawText(ctx, sub, x + 22, y + h * 0.74, { font: 'italic 500 21px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.82), baseline: 'middle', align: align || 'left' });
  ctx.restore();
}
function chip(ctx, cx, cy, text, accent, alpha, size) {
  if (alpha <= 0.004) return;
  size = size || 22;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = `600 ${size}px "Inter"`;
  const w = ctx.measureText(text).width + 34, h = size + 22;
  ctx.fillStyle = 'rgba(10,32,38,0.88)'; ctx.strokeStyle = rgba(accent, 0.8); ctx.lineWidth = 1.8;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 7); ctx.fill(); ctx.stroke();
  drawText(ctx, text, cx, cy + 1, { font: `600 ${size}px "Inter"`, fill: PAL.parchment, align: 'center', baseline: 'middle' });
  ctx.restore();
}

// =====================================================================================
// S14 [3705, 4110) 61.75 - 68.50 — "territory map": zoom out, front line draws across blocks.
// =====================================================================================
function buildS14(env) {
  const tracker = new DetailTracker('S14-territory');
  registerFonts(env);
  const terr = buildTerritory({ createCanvas: env.createCanvas, tracker });
  return {
    id: 'S14', layer: terr.layer, tracker,
    summary: 'Territory block map; camera pulls out from crack; illustrative front line draws on with 30 mile ticks + scale bar',
    draw(ctx, t) {
      const u = easeInOut(clamp((t - 61.80) / 1.85, 0, 1));
      const z = lerp(2.15, 1.0, u);
      // continuous slow push after the pull-out (no camera plateau: keeps parallax alive through the draw-on)
      const u2 = clamp((t - 63.15) / 5.35, 0, 1);
      const zz = z * (1 + 0.065 * u2);
      let cx = lerp(930, 960, u) - 60 * u2, cy = lerp(560, 540, u) + 20 * u2;
      const hw = 960 / zz, hh = 540 / zz;
      cx = clamp(cx, hw, W - hw); cy = clamp(cy, hh, H - hh);
      ctx.save();
      ctx.translate(960, 540); ctx.scale(zz, zz); ctx.translate(-cx, -cy);
      ctx.drawImage(terr.layer, 0, 0, W, H);
      ctx.restore();

      // front line overlay in layer (design) space
      ctx.save();
      ctx.translate(960, 540); ctx.scale(zz, zz); ctx.translate(-cx, -cy);
      const p = clamp((t - 62.75) / 3.3, 0, 1);
      const d = p * terr.total;
      if (d > 1) {
        const pts = [];
        for (let x = 0; x <= d; x += 14) pts.push(terr.P(x));
        pts.push(terr.P(d));
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(PAL.overlayAmber, 0.26 + 0.06 * Math.sin(TAU * 0.8 * t)); ctx.lineWidth = 24;
        ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
        ctx.strokeStyle = rgba(PAL.ink, 0.55); ctx.lineWidth = 10;
        ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
        ctx.strokeStyle = PAL.overlayAmber; ctx.lineWidth = 6; ctx.setLineDash([20, 12]); ctx.lineDashOffset = -t * 46;
        ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,244,214,0.75)'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 26]); ctx.lineDashOffset = -t * 70;
        ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
        ctx.setLineDash([]);
      }
      // drawing head
      if (p > 0 && p < 1) {
        const h = terr.P(d);
        const r = 16 + 7 * Math.sin(TAU * 2.2 * t);
        ctx.fillStyle = rgba(PAL.overlayAmber, 0.28); ctx.beginPath(); ctx.arc(h[0], h[1], r + 12, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FFF3D2'; ctx.beginPath(); ctx.arc(h[0], h[1], 9, 0, TAU); ctx.fill();
        ctx.strokeStyle = PAL.overlayAmber; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h[0], h[1], r + 12, 0, TAU); ctx.stroke();
      }
      // travelling survey pulses along the finished line
      if (t > 65.6) {
        const n = 2, span = 1.75;
        for (let i = 0; i < n; i++) {
          const ph = ((t - 65.6) / span + i / n) % 1;
          const q = terr.P(ph * terr.total);
          const a = 0.85 * Math.sin(Math.PI * ph);
          ctx.fillStyle = rgba(PAL.overlayAmber, 0.25 * a); ctx.beginPath(); ctx.arc(q[0], q[1], 46, 0, TAU); ctx.fill();
          ctx.fillStyle = rgba('#FFF3D2', a); ctx.beginPath(); ctx.arc(q[0], q[1], 8, 0, TAU); ctx.fill();
          ctx.strokeStyle = rgba(PAL.overlayCyan, 0.85 * a); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q[0], q[1], 26, 0, TAU); ctx.stroke();
        }
      }
      // leader + anchor on the line
      const aLag = smoothstep(64.5, 65.2, t);
      if (aLag > 0) {
        const anchor = terr.P(terr.total * 0.42);
        ctx.save(); ctx.translate(960, 540); ctx.scale(zz, zz); ctx.translate(-cx, -cy); ctx.restore();
        const sx = (anchor[0] - cx) * zz + 960, sy = (anchor[1] - cy) * zz + 540;
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.8 * aLag); ctx.lineWidth = 2.4; ctx.setLineDash([8, 7]);
        const ax = 1400, ay = 792;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ax + 40, ay); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = PAL.overlayCyan; ctx.beginPath(); ctx.arc(sx, sy, 6 + 2 * Math.sin(TAU * 1.6 * t), 0, TAU); ctx.fill();
      }
      ctx.restore();

      plate(ctx, 1310, 786, 470, 92, 'the front line', 'illustrative map \u00b7 one tick \u2248 1 mile', PAL.overlayAmber, smoothstep(64.6, 65.2, t) * (1 - smoothstep(68.35, 68.5, t)));
      chip(ctx, 250, 152, 'these are actual, defined borders', PAL.overlayAmber, smoothstep(61.95, 62.35, t) * (1 - smoothstep(67.2, 67.6, t)), 24);
    },
  };
}

// =====================================================================================
// S17 [4860, 5460) 81.00 - 91.00 — survey transect; counter rolls to ~30,000,000 / year.
// =====================================================================================
function buildS17(env) {
  const tracker = new DetailTracker('S17-survey');
  registerFonts(env);
  const sv = buildSurvey({ createCanvas: env.createCanvas, tracker });
  return {
    id: 'S17', layer: sv.layer, tracker,
    summary: 'Survey transect diagram with quadrats, pegs and sweep beam; estimate counter rolls to ~30,000,000 workers a year',
    draw(ctx, t) {
      ctx.save();
      const z = 1 + 0.055 * clamp((t - 81.0) / 10.0, 0, 1);
      const hw = 960 / z, hh = 540 / z;
      const cx = clamp(960, hw, W - hw), cy = clamp(500 + 20 * clamp((t - 81) / 10, 0, 1), hh, H - hh);
      ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-cx, -cy);
      ctx.drawImage(sv.layer, 0, 0, W, H);

      // sweep beam across the transect band
      const span = sv.BX1 - sv.BX0;
      const ph = (((t - 81.0) / 1.5) % 1 + 1) % 1;
      const bx = sv.BX0 + ph * span;
      ctx.save(); ctx.beginPath(); ctx.rect(sv.BX0 - 2, sv.BY0 - 54, span + 4, sv.BY1 - sv.BY0 + 108); ctx.clip();
      const grad = ctx.createLinearGradient(bx - 130, 0, bx + 30, 0);
      grad.addColorStop(0, rgba(PAL.overlayCyan, 0)); grad.addColorStop(0.8, rgba(PAL.overlayCyan, 0.20)); grad.addColorStop(1, rgba('#FFF3D2', 0.34));
      ctx.fillStyle = grad; ctx.fillRect(bx - 130, sv.BY0 - 44, 160, sv.BY1 - sv.BY0 + 88);
      ctx.strokeStyle = rgba('#FFF3D2', 0.85); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, sv.BY0 - 50); ctx.lineTo(bx, sv.BY1 + 50); ctx.stroke();
      ctx.restore();
      // quadrat sampled ring when the beam passes
      for (let i = 0; i < sv.quadX.length; i++) {
        const qx = sv.quadX[i];
        const dd = Math.abs(qx - bx);
        if (dd < 90) {
          const a = 1 - dd / 90;
          ctx.strokeStyle = rgba(PAL.overlayAmber, 0.9 * a); ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(qx, sv.CY, 34 + 8 * a, 0, TAU); ctx.stroke();
          ctx.fillStyle = rgba(PAL.overlayAmber, 0.55 * a);
          for (let k = 0; k < 5; k++) { const ang = k * 1.3 + i; ctx.beginPath(); ctx.arc(qx + Math.cos(ang) * 16, sv.CY + Math.sin(ang) * 16, 3.4, 0, TAU); ctx.fill(); }
        }
      }
      // estimate badge pulse
      const bad = 0.55 + 0.45 * Math.sin(TAU * 0.9 * t);
      ctx.strokeStyle = rgba(PAL.overlayAmber, 0.35 + 0.6 * bad); ctx.lineWidth = 2.4 + 1.4 * bad;
      roundRect(ctx, 846, 674, 218, 40, 8); ctx.stroke();

      // rolling estimate counter: drawn in layer (design) space so it exactly covers the baked number
      const roll = easeOutCubic(clamp((t - 82.2) / 5.0, 0, 1));
      ctx.fillStyle = '#0C2930'; roundRect(ctx, 160, 728, 792, 88, 8); ctx.fill();
      const val = Math.round(30000000 * roll);
      const txt = '\u2248 ' + val.toLocaleString('en-US');
      drawText(ctx, txt, 172, 796, { font: '600 78px "EB Garamond"', fill: PAL.goldPale, baseline: 'alphabetic' });
      ctx.restore();
      // sweep readout chip (screen space, top of the transect band)
      chip(ctx, 330, 292, (roll >= 1 ? 'estimate complete' : 'sampling quadrats'), PAL.overlayCyan, clamp(0.55 + 0.45 * Math.sin(TAU * 0.7 * t), 0.4, 1), 20);
    },
  };
}

// =====================================================================================
// S19/S20 — generic war map: arrow pushes, territory tiles flip from cyan to amber.
// =====================================================================================
function buildWarMapScene(env, id, opt) {
  const tracker = new DetailTracker(id + '-warmap');
  registerFonts(env);
  const wm = buildWarMap({ createCanvas: env.createCanvas, tracker });
  const rowOff = [8, -34, 24, -12];
  function frontX(r, p) { return lerp(wm.TX0 + 4 * wm.TW, wm.TX0 + 6 * wm.TW, p) + rowOff[r]; }
  return {
    id, layer: wm.layer, tracker,
    summary: opt.summary,
    draw(ctx, t) {
      const p = easeInOut(clamp((t - opt.pushStart) / opt.pushDur, 0, 1), 0.9);
      const settled = clamp((t - (opt.pushStart + opt.pushDur)) / 1.2, 0, 1);
      // camera: gentle push toward the moving front
      const cz = 1 + opt.zoom * clamp((t - opt.t0) / (opt.t1 - opt.t0), 0, 1);
      const hw = 960 / cz, hh = 540 / cz;
      let cx = lerp(960, 1220, p) - 50 * settled, cy = 540;
      cx = clamp(cx, hw, W - hw); cy = clamp(cy, hh, H - hh);
      ctx.save();
      ctx.translate(960, 540); ctx.scale(cz, cz); ctx.translate(-cx, -cy);
      ctx.drawImage(wm.layer, 0, 0, W, H);

      // territory tiles (bg, counted at build)
      for (const tl of wm.tiles) {
        const fx = frontX(tl.r, p);
        const cxm = tl.x + tl.w / 2;
        const q = clamp((fx - cxm) / 70 + 0.5, 0, 1);
        const base = mix('#1F4E57', '#C8823F', q);
        ctx.fillStyle = rgba(base, 0.88); roundRect(ctx, tl.x, tl.y, tl.w, tl.h, 8); ctx.fill();
        // hatch strokes
        ctx.strokeStyle = rgba(PAL.ink, 0.22); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(tl.x + 16, tl.y + 22); ctx.lineTo(tl.x + tl.w - 22, tl.y + 12);
        ctx.moveTo(tl.x + 24, tl.y + tl.h - 14); ctx.lineTo(tl.x + tl.w - 14, tl.y + tl.h - 26); ctx.stroke();
        ctx.strokeStyle = rgba(PAL.ink, 0.62); ctx.lineWidth = 2.4; roundRect(ctx, tl.x, tl.y, tl.w, tl.h, 8); ctx.stroke();
        if (q > 0.05 && q < 0.95) {
          const a = Math.sin(Math.PI * q);
          ctx.strokeStyle = rgba('#FFF3D2', 0.9 * a); ctx.lineWidth = 4; roundRect(ctx, tl.x - 3, tl.y - 3, tl.w + 6, tl.h + 6, 10); ctx.stroke();
        }
      }
      // animated advance stripes: amber hatch scrolls right on the left side, cyan hatch scrolls left on the right
      ctx.save();
      ctx.beginPath(); ctx.rect(wm.TX0, wm.TY0, 1400, wm.ROWS * wm.TH); ctx.clip();
      for (let r = 0; r < wm.ROWS; r++) {
        const fx = frontX(r, p), ry = wm.TY0 + r * wm.TH;
        ctx.save();
        ctx.beginPath(); ctx.rect(wm.TX0, ry, Math.max(0, fx - wm.TX0), wm.TH); ctx.clip();
        const off = ((t * 54) % 30 + 30) % 30;
        ctx.strokeStyle = rgba(PAL.overlayAmber, 0.20); ctx.lineWidth = 12;
        for (let x = wm.TX0 - wm.TH + off; x < fx + 40; x += 30) { ctx.beginPath(); ctx.moveTo(x, ry + wm.TH + 4); ctx.lineTo(x + wm.TH, ry - 4); ctx.stroke(); }
        ctx.restore();
        ctx.save();
        ctx.beginPath(); ctx.rect(fx, ry, Math.max(0, wm.TX0 + 1400 - fx), wm.TH); ctx.clip();
        const off2 = ((-t * 40) % 30 + 30) % 30;
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.16); ctx.lineWidth = 12;
        for (let x = fx - wm.TH + off2; x < wm.TX0 + 1400 + wm.TH; x += 30) { ctx.beginPath(); ctx.moveTo(x, ry + wm.TH + 4); ctx.lineTo(x + wm.TH, ry - 4); ctx.stroke(); }
        ctx.restore();
      }
      ctx.restore();

      // objective flags (6): planted on tiles as they fall
      for (const [c, r] of [[4, 0], [4, 2], [5, 0], [5, 1], [5, 2], [5, 3]]) {
        const fx = wm.TX0 + c * wm.TW + wm.TW / 2, fy = wm.TY0 + r * wm.TH + 52;
        const cap = clamp((frontX(r, p) - fx) / 50, 0, 1);
        if (t < opt.pushStart) continue;
        ctx.save(); ctx.globalAlpha = clamp(cap * 1.2, 0, 1);
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 34); ctx.stroke();
        ctx.fillStyle = PAL.overlayAmber; ctx.beginPath(); ctx.moveTo(fx, fy - 34); ctx.lineTo(fx + 26, fy - 26); ctx.lineTo(fx, fy - 17); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }

      // front posts (12): 3 per row on the jagged boundary
      const postPulse = 0.75 + 0.25 * Math.sin(TAU * 1.4 * t);
      for (let r = 0; r < wm.ROWS; r++) {
        const fx = frontX(r, p), ry = wm.TY0 + r * wm.TH;
        ctx.strokeStyle = 'rgba(10,26,30,0.55)'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(fx, ry + 6); ctx.lineTo(fx, ry + wm.TH - 6); ctx.stroke();
        ctx.strokeStyle = rgba(PAL.overlayAmber, postPulse); ctx.lineWidth = 3.5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 30;
        ctx.beginPath(); ctx.moveTo(fx, ry + 6); ctx.lineTo(fx, ry + wm.TH - 6); ctx.stroke(); ctx.setLineDash([]);
        for (let k = 0; k < 3; k++) {
          const py = ry + 18 + k * (wm.TH - 36) / 2;
          ctx.fillStyle = 'rgba(10,26,30,0.75)'; ctx.beginPath(); ctx.arc(fx, py, 12, 0, TAU); ctx.fill();
          ctx.fillStyle = PAL.overlayAmber; ctx.beginPath(); ctx.arc(fx, py, 6 * postPulse + 2, 0, TAU); ctx.fill();
        }
      }

      // push arrow (amber) with 3 chevrons, only once the push has started
      const aIn = smoothstep(opt.pushStart - 0.55, opt.pushStart - 0.1, t);
      if (aIn > 0) {
        const fy = wm.TY0 + wm.ROWS * wm.TH / 2 + 22;
        const fMid = (frontX(1, p) + frontX(2, p)) / 2;
        const x1 = clamp(fMid - 92, 420, 1500), x0 = x1 - 430;
        ctx.save(); ctx.globalAlpha = aIn;
        // glow
        ctx.strokeStyle = rgba(PAL.overlayAmber, 0.28); ctx.lineWidth = 54; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, fy); ctx.lineTo(x1 - 26, fy); ctx.stroke();
        // shaft
        ctx.fillStyle = '#121E1F'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5;
        roundRect(ctx, x0, fy - 19, x1 - x0 - 12, 38, 14); ctx.fill(); ctx.stroke();
        ctx.fillStyle = PAL.overlayAmber; roundRect(ctx, x0 + 6, fy - 12, x1 - x0 - 34, 24, 10); ctx.fill();
        // arrowhead
        ctx.beginPath(); ctx.moveTo(x1 + 46, fy); ctx.lineTo(x1 - 40, fy - 56); ctx.lineTo(x1 - 18, fy); ctx.lineTo(x1 - 40, fy + 56); ctx.closePath();
        ctx.fillStyle = PAL.overlayAmber; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5; ctx.stroke();
        // 3 chevrons behind the head, pulsing moves forward
        for (let k = 0; k < 3; k++) {
          const ph = ((t * 1.4 + k / 3) % 1);
          const cxk = x1 - 74 - k * 58 - ph * 18;
          const a = 0.55 + 0.35 * Math.sin(TAU * ph);
          ctx.strokeStyle = rgba('#FFF3D2', a * 0.85); ctx.lineWidth = 7; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(cxk - 16, fy - 26); ctx.lineTo(cxk + 8, fy); ctx.lineTo(cxk - 16, fy + 26); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();

      // labels (screen space)
      plate(ctx, 150, 150, 520, 88, opt.title, 'illustrative map \u00b7 not to scale', PAL.overlayAmber, smoothstep(opt.t0 + 0.25, opt.t0 + 0.75, t), 'left');
      for (const c of (opt.chips || [])) {
        const a = smoothstep(c.t, c.t + 0.4, t) * (c.until ? 1 - smoothstep(c.until, c.until + 0.3, t) : 1);
        chip(ctx, c.x || 1560, c.y || 262, c.text, c.accent || PAL.overlayAmber, a, c.size || 26);
      }
    },
  };
}

function buildS19(env) {
  return buildWarMapScene(env, 'S19', {
    t0: 93.0, t1: 102.3, pushStart: 94.2, pushDur: 5.6, zoom: 0.09,
    title: 'in most wars: the line moves',
    chips: [
      { text: 'the front pushes forward', t: 95.3, until: 97.8, x: 1560, y: 262 },
      { text: 'and takes territory', t: 97.85, x: 1560, y: 262 },
    ],
    summary: 'Generic war map: amber arrow pushes the jagged front across two columns of territory tiles; stripes scroll; camera drifts with the front',
  });
}

module.exports = { buildS14, buildS17, buildS19, plate, chip };
