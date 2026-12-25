'use strict';
// Short helpers so every shot settings file stays a short list of asset calls.
const CYAN = '#6FD7D9', AMBER = '#FFB03B', GOLD = '#FFBC53', PARCH = '#F5DFAC';
const L = (asset, opts = {}) => ({ asset, opts });
const OV = (asset, opts = {}) => ({ asset, opts });
const cam = (type, extra = {}) => ({ type, ...extra });
const plate = (title, sub, extra = {}) => OV('overlay.labelPlate', { x: 130, y: 108, w: 760, h: 104, title, sub, ...extra });
const chip = (text, accent, extra = {}) => OV('overlay.chip', { x: 1280, y: 128, text, accent, ...extra });
const foot = (text) => OV('overlay.footer', { x: 960, y: 1016, text });
const anno = (text, sub, extra = {}) => OV('overlay.annotation', { x: 960, y: 176, text, sub, align: 'center', ...extra });

module.exports = { CYAN, AMBER, GOLD, PARCH, L, OV, cam, plate, chip, foot, anno };
