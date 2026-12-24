'use strict';
// M01 S11 [3090,3420) 51.50-57.00 s: county map zooms in ("stretching for miles"),
// then cuts to two workers bumping on the sidewalk ("a few bugs bumping into each other").
// M01 S12 [3420,3600) 57.00-60.00 s: "getting aggressive. These are actual defined borders."
// The same module continues past 60.0 s so M02 can start from the identical exit state.
const { PAL, rgba, mix } = require('../art/palette');
const { clamp, lerp, smoothstep, easeInOut, easeInCubic, easeOutCubic, TAU } = require('../engine/util');
const { DetailTracker } = require('../engine/detail');
const { buildPavement } = require('../art/pavement');
const { buildCountyMap } = require('../art/maps');
const { AntRig } = require('../rig/ant');
const { drawText, roundRect, softEllipse } = require('../engine/draw');
const { registerFonts } = require('../engine/draw');

const W = 1920, H = 1080;
const CRACK = [[-40, 880], [260, 846], [540, 816], [820, 800], [1100, 792], [1380, 772], [1660, 742], [1960, 716]];

function build(tStart = 53.45) {
  registerFonts();
  const trackerMap = new DetailTracker('S11a-countyzoom');
  const trackerPav = new DetailTracker('S11b-S12-encounter');
  const county = buildCountyMap({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker: trackerMap });
  const pav = buildPavement({ createCanvas: require('@napi-rs/canvas').createCanvas, tracker: trackerPav },
    { seed: 'm01-s12-dry', wet: false, sunX: 430, crack: CRACK, landmark: [640, 806, 86, 52] });
  const tCut = tStart; // 53.45
  const rig = {
    L: new AntRig(1201), R: new AntRig(1202),
    SL: new AntRig(1211), SR: new AntRig(1212),
    BL: new AntRig(1221), BR: new AntRig(1222),
  };

  // ------- map part (51.5 - 53.45) -------
  function drawCountyZoom(ctx, t) {
    ctx.save();
    // corridor already drawn from S10; zoom toward the San Diego urban corridor
    const u = easeInOut(clamp((t - 51.5) / 1.8, 0, 1));
    const z = lerp(1.0, 1.5, u);
    const target = county.P(-117.12, 32.72);
    // clamp the pan so the 4K layer always covers the frame (no transparent bar) and the plate footer
    // line stays below the frame during the zoom (no clipped text at the frame edge)
    const cx = lerp(960, Math.min(target[0], 685), u), cy = lerp(540, 510, u);
    ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-cx, -cy);
    ctx.drawImage(county.layer, 0, 0, W, H);
    // completed combat-zone overlays (same geometry as S10)
    const drawLineFull = (pts, phase) => {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = rgba(PAL.overlayAmber, 0.28); ctx.lineWidth = 22;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
      ctx.strokeStyle = PAL.overlayAmber; ctx.lineWidth = 7; ctx.setLineDash([18, 12]); ctx.lineDashOffset = -t * 34;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const mx = lerp(a[0], b[0], 0.5), my = lerp(a[1], b[1], 0.5);
        const bob = 1 + 0.22 * Math.sin(TAU * 2.2 * t + i * 1.7 + phase);
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.95); ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(mx - 9 * bob, my - 9 * bob); ctx.lineTo(mx + 9 * bob, my + 9 * bob);
        ctx.moveTo(mx + 9 * bob, my - 9 * bob); ctx.lineTo(mx - 9 * bob, my + 9 * bob); ctx.stroke();
        ctx.strokeStyle = rgba(PAL.goldPale, 0.9); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(mx - 14, my + 14); ctx.lineTo(mx - 4, my + 22); ctx.moveTo(mx + 14, my + 14); ctx.lineTo(mx + 4, my + 22); ctx.stroke();
      }
      ctx.restore();
    };
    drawLineFull(county.corridor, 0);
    drawLineFull(county.corridor2, 1.3);
    // moving pulse ring along the corridor ("stretching for miles")
    const cp = county.corridor;
    const seg = clamp(((t - 51.5) / 1.9) * (cp.length - 1), 0, cp.length - 1);
    const si = Math.min(cp.length - 2, Math.floor(seg)), st = seg - si;
    const px = lerp(cp[si][0], cp[si + 1][0], st), py = lerp(cp[si][1], cp[si + 1][1], st);
    ctx.strokeStyle = rgba(PAL.overlayCyan, 0.9); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(px, py, 34 + 8 * Math.sin(TAU * 1.4 * t), 0, TAU); ctx.stroke();
    ctx.fillStyle = rgba(PAL.overlayCyan, 0.25); ctx.beginPath(); ctx.arc(px, py, 22, 0, TAU); ctx.fill();
    // label
    const la = smoothstep(51.6, 52.0, t);
    ctx.save(); ctx.globalAlpha = la;
    // screen-fixed label in map transform coords near top-right margin
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // (we are inside scaled 1920-design canvas; keep coordinates in design units)
    ctx.restore();
    ctx.restore();
    // label drawn in screen space
    ctx.save(); ctx.globalAlpha = smoothstep(51.7, 52.1, t) * (1 - smoothstep(53.25, 53.45, t));
    ctx.fillStyle = 'rgba(13,41,48,0.88)'; ctx.strokeStyle = 'rgba(255,188,83,0.65)'; ctx.lineWidth = 2;
    roundRect(ctx, 1290, 818, 372, 80, 10); ctx.fill(); ctx.stroke();
    drawText(ctx, 'front corridor', 1312, 852, { font: '600 32px "EB Garamond"', fill: PAL.goldPale });
    drawText(ctx, 'stretching for miles · illustrative', 1312, 878, { font: 'italic 500 21px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.82) });
    ctx.restore();
  }

  // ------- encounter part -------
  // absolute-time motion so S12 and M02 share the exact exit state
  const X_START_L = 650, X_STOP_L = 800, X_START_R = 1292, X_STOP_R = 1142;
  const V_WALK = 50; // design px / s
  const T_STOP = 56.45;
  const S = 2.5;
  const scaleSize = (rigObj) => rigObj.size;

  function heroX(t, side) {
    // constant-speed approach with a smooth settle to the stop mark; after T_STOP stays put
    const x0 = side === 'L' ? X_START_L : X_START_R;
    const xs = side === 'L' ? X_STOP_L : X_STOP_R;
    const dir = side === 'L' ? 1 : -1;
    if (t <= T_STOP) return { x: x0 + dir * V_WALK * (t - tCut), moving: 1 };
    const settle = easeOutCubic(clamp((t - T_STOP) / 0.28, 0, 1));
    const endOfWalk = xs - dir * V_WALK * 0.14;
    const x = lerp(endOfWalk, xs, settle);
    const back = smoothstep(57.05, 57.3, t) * (1 - smoothstep(57.42, 57.6, t)) * 14; // rear back before the lunge
    const lunge = smoothstep(57.45, 57.8, t) * 17; // lunge forward once mandibles are open
    const push = Math.sin(TAU * 2.6 * t) * 5 * smoothstep(57.55, 57.9, t);
    return { x: x + dir * (-back + lunge + push), moving: 0 };
  }

  function heroPose(t, side) {
    // phase flags
    const stopped = smoothstep(T_STOP, T_STOP + 0.35, t);
    const contact = smoothstep(56.55, 56.85, t); // antennae touch
    const tap = Math.sin(TAU * 1.6 * t);
    const rear = smoothstep(57.02, 57.28, t) * (1 - smoothstep(57.42, 57.62, t));
    const aggro = smoothstep(57.35, 57.75, t);
    const snap = smoothstep(57.08, 57.3, t); // mandibles open
    const thrust = 0.5 + 0.5 * Math.sin(TAU * 2.6 * t);
    // antennae reach forward to touch, then recoil slightly and lash
    const touchBase = 0.68 + 0.06 * tap * contact;
    const touchFun = -0.02 + 0.1 * tap * contact;
    const walkBase = 1.12 + 0.2 * Math.sin(TAU * 0.55 * t + (side === 'R' ? 1.7 : 0));
    const walkFun = 0.08 + 0.28 * Math.sin(TAU * 0.72 * t + (side === 'R' ? 1.7 : 0) + 0.9);
    const base = lerp(walkBase, touchBase, contact) + rear * 0.35 + aggro * (0.1 * Math.sin(TAU * 5.2 * t + (side === 'R' ? 1.2 : 0)));
    const fun = lerp(walkFun, touchFun, contact) - rear * 0.25 + aggro * (0.22 * Math.sin(TAU * 6.8 * t + (side === 'R' ? 0.8 : 0)));
    const curl = lerp(-0.45, -0.32, contact) + aggro * 0.18 * Math.sin(TAU * 4.4 * t + 1);
    const both = (extra) => Object.assign({}, extra, { antNear: { base, fun, curl }, antFar: { base: base - 0.08, fun: fun + 0.06, curl: curl - 0.05 } });
    return both({
      crouch: 1.5 + 3.5 * aggro + 1.0 * rear + 1.2 * pushCrouch(t),
      lean: 0.15 * rear * -1 + 0.55 * smoothstep(57.45, 57.85, t) + 0.08 * smoothstep(59.2, 59.7, t),
      brace: aggro,
      mandible: 0.18 * smoothstep(56.8, 57.05, t) + 0.82 * snap - 0.2 * aggro * thrust,
      headTilt: 0.07 * contact - 0.12 * rear + 0.05 * aggro * Math.sin(TAU * 2.6 * t + 0.5),
      recoil: 0.25 * rear,
    });
  }
  function pushCrouch(t) { return smoothstep(57.55, 57.9, t); }

  function drawEncounter(ctx, t) {
    ctx.save();
    // slow push-in that tightens as the encounter escalates
    const z = 1 + 0.05 * easeInOut(clamp((t - tCut) / (60.0 - tCut)));
    ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -548);
    ctx.drawImage(pav.layer, 0, 0, W, H);

    // background column workers passing behind the encounter (depth plane)
    // (kept sparse so the hero pair stays legible; they walk across and remain in frame)
    const bgCols = [
      { rig: rig.BL, x0: 330, y: 706, s: 0.9, dir: 1, v: 20 },
      { rig: rig.BR, x0: 1640, y: 712, s: 0.86, dir: -1, v: -18 },
    ];
    for (const c of bgCols) {
      const x = c.x0 + c.v * (t - tCut);
      c.rig.draw(ctx, { x, groundY: c.y, scale: c.s, dir: c.dir, t, dist: Math.abs(c.v) * (t - tCut) / c.s + 10, quality: 2, bodyHeight: 33 * c.s, shadow: true, pose: { crouch: 2, mandible: 0.2 } });
    }

    // support workers arrive once aggression is clear
    const supports = [
      { rig: rig.SL, x0: 260, xs: 520, y: 750, dir: 1, s: 1.85, t0: 58.55, t1: 59.75 },
      { rig: rig.SR, x0: 1680, xs: 1430, y: 760, dir: -1, s: 1.85, t0: 58.55, t1: 59.75 },
    ];
    for (const sp of supports) {
      const u = clamp((t - sp.t0) / (sp.t1 - sp.t0));
      const x = lerp(sp.x0, sp.xs, easeOutCubic(u));
      const arrived = u >= 0.985;
      const distLocal = Math.abs(x - sp.x0) / sp.s + 8;
      sp.rig.draw(ctx, { x, groundY: sp.y, scale: sp.s, dir: sp.dir, t, dist: arrived ? 26 : distLocal, quality: 0, bodyHeight: 33 * sp.s, shadow: true,
        pose: arrived ? { crouch: 4, lean: 0.3, brace: 0.7, mandible: 0.55, headTilt: 0.04, antNear: { base: 0.62, fun: 0.04, curl: -0.2 }, antFar: { base: 0.5, fun: 0.12, curl: -0.24 } }
          : { crouch: 2, lean: 0.8, mandible: 0.2, headTilt: -0.03, antNear: { base: 1.0, fun: 0.15, curl: -0.32 }, antFar: { base: 0.85, fun: 0.22, curl: -0.36 } } });
    }

    // hero pair
    const XL = heroX(t, 'L'), XR = heroX(t, 'R');
    // gait phase is driven by true local-unit distance so planted tarsi hold the ground
    const distL = Math.abs(XL.x - X_START_L) / S + 6;
    const distR = Math.abs(XR.x - X_START_R) / S + 6;
    const poseL = heroPose(t, 'L'), poseR = heroPose(t, 'R');
    rig.L.draw(ctx, { x: XL.x, groundY: 748, scale: S, dir: 1, t, dist: XL.moving ? distL : distL, quality: 0, bodyHeight: 33 * S, pose: poseL, shadow: true, walk: XL.moving });
    rig.R.draw(ctx, { x: XR.x, groundY: 757, scale: S, dir: -1, t, dist: distR, quality: 0, bodyHeight: 33 * S, pose: poseR, shadow: true, walk: XR.moving });

    // antenna touch glint (subtle cyan cue only while they tap; "recognition cue")
    const touchA = smoothstep(56.62, 56.9, t) * (1 - smoothstep(57.05, 57.25, t));
    if (touchA > 0.01) {
      const gx = 968, gy = 566 + 6 * Math.sin(TAU * 3 * t);
      const gg = ctx.createRadialGradient(gx, gy, 2, gx, gy, 58);
      gg.addColorStop(0, `rgba(111,215,217,${0.5 * touchA})`); gg.addColorStop(1, 'rgba(111,215,217,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(gx, gy, 58, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(255,236,196,${0.75 * touchA})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(gx, gy, 10 + 8 * (1 - touchA), 0, TAU); ctx.stroke();
    }

    // border overlay: cyan/amber surveyed line along the crack, drawn on "defined borders"
    const drawOn = smoothstep(58.42, 59.2, t);
    if (drawOn > 0.01) {
      ctx.save();
      const xStart = 310, xEnd = 1630;
      // partial reveal from the centre outwards
      const half = (xEnd - xStart) / 2 * drawOn;
      const cxB = 960;
      const segs = [[Math.max(xStart, cxB - half), Math.min(cxB - 250, cxB + half)], [Math.max(cxB + 250, cxB - half), Math.min(xEnd, cxB + half)]];
      for (const [xa, xb] of segs) {
        if (xb <= xa) continue;
        // follow the crack line
        const pts = [];
        for (let x = xa; x <= xb; x += 24) {
          let y = 800;
          for (let i = 0; i < CRACK.length - 1; i++) {
            if (x >= CRACK[i][0] && x <= CRACK[i + 1][0]) {
              const u = (x - CRACK[i][0]) / (CRACK[i + 1][0] - CRACK[i][0]);
              y = lerp(CRACK[i][1], CRACK[i + 1][1], u);
              break;
            }
          }
          pts.push([x, y - 4]);
        }
        if (pts.length < 2) continue;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.26); ctx.lineWidth = 18;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.95); ctx.lineWidth = 4.5; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -t * 28;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
        ctx.setLineDash([]);
        // survey ticks along the line
        for (let k = 0; k < pts.length; k += 2) {
          ctx.strokeStyle = rgba(PAL.overlayAmber, 0.9); ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(pts[k][0], pts[k][1] - 10); ctx.lineTo(pts[k][0], pts[k][1] + 10); ctx.stroke();
        }
      }
      // label plate
      const la = smoothstep(58.85, 59.25, t);
      if (la > 0.01) {
        ctx.globalAlpha = la;
        ctx.strokeStyle = rgba(PAL.overlayCyan, 0.95); ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(1330, 838); ctx.lineTo(1330, 900); ctx.stroke();
        ctx.fillStyle = PAL.overlayCyan; ctx.beginPath(); ctx.arc(1330, 836, 6, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(13,41,48,0.9)'; ctx.strokeStyle = 'rgba(111,215,217,0.75)'; ctx.lineWidth = 2.4;
        roundRect(ctx, 1200, 902, 320, 70, 10); ctx.fill(); ctx.stroke();
        drawText(ctx, 'colony border', 1222, 934, { font: '600 34px "EB Garamond"', fill: PAL.goldPale });
        drawText(ctx, 'an invisible chemical line', 1222, 958, { font: 'italic 500 21px "EB Garamond Italic"', fill: rgba(PAL.parchment, 0.85) });
      }
      ctx.restore();
    }

    // contact dust at feet once they shove
    const shove = smoothstep(57.55, 58.0, t);
    if (shove > 0.01) {
      for (let i = 0; i < 6; i++) {
        const p = ((t * 1.0 + i * 0.19) % 1);
        ctx.fillStyle = `rgba(245,223,172,${0.22 * shove * (1 - p)})`;
        ctx.beginPath(); ctx.arc(900 + (i % 2 ? 120 : 0) + Math.sin(i * 2.1) * 20, 742 - p * 26, 8 + p * 16, 0, TAU); ctx.fill();
      }
    }
    // drifting motes + warm light breath
    for (let i = 0; i < 12; i++) {
      const bx = 100 + (i * 173) % 1700, by = 220 + (i * 97) % 620;
      const x = bx + Math.sin(TAU * 0.07 * t + i * 1.7) * 26, y = by + Math.cos(TAU * 0.06 * t + i * 0.9) * 16;
      const a = clamp(0.2 + 0.2 * Math.sin(TAU * 0.17 * t + i), 0, 0.5);
      ctx.fillStyle = `rgba(255,232,180,${a})`;
      ctx.beginPath(); ctx.arc(x, y, 2.2 + (i % 3) * 0.8, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = `rgba(255,196,100,${0.02 + 0.015 * Math.sin(TAU * 0.14 * t)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function draw(ctx, t) {
    if (t < tCut) drawCountyZoom(ctx, t);
    else drawEncounter(ctx, t);
  }
  return {
    id: 'S11-S12', draw, drawEncounter,
    summary: () => {
      const a = trackerMap.summary(), b = trackerPav.summary();
      return { scene: 'S11b/S12 encounter', subscenes: { countyZoom: a, encounter: b }, foreground: { total: Math.min(a.foreground.total, b.foreground.total) }, background: { total: Math.min(a.background.total, b.background.total) }, pass: a.pass && b.pass };
    },
    layer: pav.layer, tCut,
  };
}

module.exports = { build };
