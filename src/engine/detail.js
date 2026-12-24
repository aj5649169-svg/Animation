'use strict';
// Records the designed, actually visible element families per scene layer.
// RULES section 6: at least 100 visible designed foreground elements and 100
// visible background elements per scene, in addition to the main subject.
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
    const out = { scene: this.sceneId, foreground: { total: this.total('fg'), families: { ...this.layers.fg } },
      background: { total: this.total('bg'), families: { ...this.layers.bg } }, notes: this.notes };
    out.pass = out.foreground.total >= 100 && out.background.total >= 100;
    return out;
  }
}
module.exports = { DetailTracker };
