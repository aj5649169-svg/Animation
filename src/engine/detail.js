'use strict';
// Records the designed, actually visible element families per scene layer.
// RULES v4 section 8: aim for up to 100 meaningful designed elements in the foreground and
// up to 100 in the background, and NEVER fewer than 60 in each (main subject excluded).
// No filler: hidden items, identical noise, empty shapes and padding particles do not count.
class DetailTracker {
  constructor(sceneId) {
    this.sceneId = sceneId;
    this.layers = { fg: {}, bg: {} };
    this.notes = [];
  }
  // Call only for elements actually drawn inside the frame and not fully occluded.
  add(layer, family, count = 1) {
    if (!this.layers[layer]) throw new Error('unknown layer ' + layer);
    this.layers[layer][family] = (this.layers[layer][family] || 0) + count;
  }
  total(layer) {
    return Object.values(this.layers[layer]).reduce((a, b) => a + b, 0);
  }
  note(text) { this.notes.push(text); }
  summary() {
    const out = { scene: this.sceneId, rule: 'RULES v4 s.8', minPerLayer: DetailTracker.MIN_PER_LAYER, targetPerLayer: DetailTracker.TARGET_PER_LAYER,
      foreground: { total: this.total('fg'), families: { ...this.layers.fg } },
      background: { total: this.total('bg'), families: { ...this.layers.bg } }, notes: this.notes };
    out.pass = out.foreground.total >= DetailTracker.MIN_PER_LAYER && out.background.total >= DetailTracker.MIN_PER_LAYER;
    return out;
  }
}
DetailTracker.MIN_PER_LAYER = 60;
DetailTracker.TARGET_PER_LAYER = 100;
module.exports = { DetailTracker };
