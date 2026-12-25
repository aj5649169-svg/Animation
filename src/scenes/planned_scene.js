'use strict';
// Adapter: exposes a planned shot-settings file (M06-M16) as a scene object for the
// streaming renderer, the detail CLI and the live QA label audit. All drawing stays in the
// asset library / shotkit templates; this file contains no shot art.
const { renderFrame, renderPreview } = require('../shotkit/render');

function build(shot) {
  return {
    id: shot.id,
    layer: null,
    shot,
    summary: 'planned shot template',
    draw(ctx, t) {
      return renderFrame(ctx, shot, t, { width: 1920, height: 1080 });
    },
    details() {
      const mid = (shot.start + shot.end) / 2 / 60;
      return renderPreview(shot, mid, 640, 360).detail;
    },
  };
}

module.exports = { build };
