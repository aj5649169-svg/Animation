'use strict';
// M16 [54000, 56772) = 900-946.2 s. Independent of common sense; a war that never ends beneath our
// feet; watch your step in California; do not wander into a 30-mile war zone; return to the
// peaceful opening yard in reverse; closing question card; DEBUNKER brand stamp end card.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S157', minute: 'M16', start: 54000, end: 54500, title: 'Independent of common sense: a world war that never ends, soldiers never surrender in the dirt beneath us',
    template: 'template.crowdFront', shot: {
      camera: cam('pull', { from: 1.12, to: 1.0 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.18 }), L('action.frontLine', { x: 960, groundY: 780, scale: 1.8, perSide: 6, rows: 3, line: true, accent: 'amber', seed: 59 }),
        L('effect.dust', { x: 300, y: 800, w: 1320, count: 10, seed: 's157' }), L('effect.motes', { x: 420, y: 280, w: 1080, h: 420, count: 14, seed: 's157m' })],
      overlays: [plate('a war that will never end', 'independent of common sense'), foot('illustrative reconstruction')] } },
  { id: 'S158', minute: 'M16', start: 54500, end: 55020, title: 'Beneath our feet: watch your step on a California sidewalk',
    template: 'template.topDown', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.human.sidewalk', { overscan: 1.14 }), L('action.frontLine', { x: 960, groundY: 680, scale: 0.55, perSide: 5, rows: 2, line: true, accent: 'amber', seed: 61 }),
        L('character.fallen', { x: 660, y: 700, scale: 0.5, rot: 0.25 })],
      overlays: [plate('the war beneath our feet', 'watch your step'), foot('illustrative top-down sidewalk')] } },
  { id: 'S159', minute: 'M16', start: 55020, end: 55380, title: 'Do not wander into an active 30-mile insect war zone: regional map with the front marked',
    template: 'template.mapPlate', shot: {
      camera: cam('pan', { fromX: 80, toX: -80, scale: 1.1 }),
      layers: [L('map.region', { overscan: 1.16 })],
      overlays: [OV('overlay.targetRing', { x: 1040, y: 500, r: 130 }), plate('an active war zone', '30 miles of front · illustrative'),
        chip('do not wander in', AMBER, { x: 1180, y: 128 }), foot('illustrative map · boundaries generalised')] } },
  { id: 'S160', minute: 'M16', start: 55380, end: 55860, title: 'Return to the opening yard in reverse: hose, dew drop, puddle, calm garden',
    template: 'template.sideView', shot: {
      camera: cam('pull', { from: 1.16, to: 1.0, fromY: -30, toY: 0 }),
      layers: [L('set.backyard.hoseLevel', { overscan: 1.2 }), L('prop.hose.coil', { x: 520, y: 820, scale: 1.6 }),
        L('prop.dewDrop', { x: 980, y: 480, scale: 1.4 }), L('effect.ripples', { x: 1300, y: 840, r0: 90, r1: 360, count: 2 }),
        L('effect.windGrass', { x: 0, y: 720, w: 1920, h: 260, count: 16, seed: 's160' }), L('effect.motes', { x: 300, y: 240, w: 1320, h: 500, count: 16, seed: 's160m' })],
      overlays: [foot('illustrative reconstruction · original scene')] } },
  { id: 'S161', minute: 'M16', start: 55860, end: 56190, title: 'Closing question card: what turns neighbours into enemies?',
    template: 'template.diagram', shot: {
      camera: cam('push', { from: 1.0, to: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), OV('overlay.questionCard', { x: 960, y: 520, line1: 'What turns neighbours into enemies?', line2: 'Territory, or chemistry?', align: 'center', size: 76 })],
      overlays: [foot('one shared barcode · one slight shift')] } },
  { id: 'S162', minute: 'M16', start: 56190, end: 56772, title: 'DEBUNKER stamp end card with a worker trail crossing the frame',
    template: 'template.diagram', shot: {
      camera: cam('locked', { scale: 1.0 }),
      layers: [L('set.title.backdrop', { overscan: 1.04 }),
        L('action.walk', { groundY: 800, scale: 1.6, dir: 1, startX: 300, endX: 1500, t0: 936.5, t1: 941, seed: 91 }),
        L('overlay.brandStamp', { x: 960, y: 500, scale: 1.0, label: 'DEBUNKER', handle: '@DEBUNKER69', sub: 'thanks for watching', progress: 1 })],
      overlays: [OV('overlay.footer', { x: 960, y: 1000, text: 'illustrated explainer · sources and corrections in the description' })] } },
];
