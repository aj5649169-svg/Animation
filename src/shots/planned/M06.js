'use strict';
// M06 [18000, 21600) = 300-360 s. Chemical recognition: one shared barcode, California fracture,
// scent recognition, scanning, match / mismatch, century of one barcode, Lake Hodges colony.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S58', minute: 'M06', start: 18000, end: 18230, title: 'Megacolony network continues: one shared chemical barcode across six continents',
    template: 'template.mapPlate', shot: {
      camera: cam('pan', { fromX: 110, fromY: -20, toX: -110, toY: 20, scale: 1.12 }),
      layers: [L('map.world', { overscan: 1.18 })],
      overlays: [OV('overlay.pathArc', { points: [[300, 760], [960, 220], [1600, 700]], color: CYAN, pulse: true, nodeDots: true }),
        OV('overlay.pathArc', { points: [[420, 380], [980, 760], [1540, 420]], color: CYAN, pulse: true, nodeDots: true }),
        plate('one chemical barcode', 'illustrative network, not a survey'), foot('illustrative map · connectivity conceptual')] } },
  { id: 'S59', minute: 'M06', start: 18230, end: 18580, title: 'Largest known cooperative unit: barcode strip and scale card with estimate caveat',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), OV('overlay.barcode', { x: 360, y: 460, w: 1200, h: 150, pattern: 'main', label: 'one shared hydrocarbon barcode' })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 250, title: 'the largest known cooperative unit', sub: 'researchers’ description · illustrative', align: 'center', size: 64 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual overlay · estimate framing' })] } },
  { id: 'S60', minute: 'M06', start: 18580, end: 18990, title: 'California inset: one cooperative network fractures into two fighting factions',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('map.lakeHodges', { overscan: 1.1, mode: 'factions' })],
      overlays: [OV('overlay.fractureLine', { x: 960, y0: 300, y1: 860, progressFrom: true }), plate('in California: fighting itself', 'fracture inside one species'), foot('illustrative map · generalised')] } },
  { id: 'S61', minute: 'M06', start: 18990, end: 19390, title: 'Two workers meet; scent recognition overlay (conceptual) between their antennae',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.pavement.wet', { overscan: 1.16 }), L('action.meet', { x: 960, groundY: 790, scale: 2.6, t0: 315.9, t1: 323.2, pass: false, seed: 12, ring: true })],
      overlays: [OV('overlay.scentPattern', { x: 960, y: 470, r: 170, color: CYAN, label: 'conceptual scent pattern' }), anno('recognition is chemical', 'conceptual overlay')] } },
  { id: 'S62', minute: 'M06', start: 19390, end: 19790, title: 'Close-up cuticle: cuticular hydrocarbon barcode overlay (conceptual)',
    template: 'template.specimenCard', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), L('character.worker.argentine', { x: 960, groundY: 700, scale: 3.2, seed: 5, quality: 2, pose: { crouch: 1.8, lean: 0.12, mandible: 0.12 } }),
        OV('overlay.barcode', { x: 360, y: 800, w: 1200, h: 110, pattern: 'main', label: 'cuticular hydrocarbons' })],
      overlays: [anno('a mixture of hydrocarbons', 'conceptual overlay', { y: 150 }), OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual · not a measurement' })] } },
  { id: 'S63', minute: 'M06', start: 19790, end: 20150, title: 'Barcode scan: two workers bump, barcode strips compared',
    template: 'template.splitCompare', shot: {
      t0: 329.8, t1: 335.8,
      left: [L('set.title.backdrop', { overscan: 1.02 }), L('action.idle', { x: 480, groundY: 790, scale: 2.2, seed: 2 }),
        OV('overlay.barcode', { x: 150, y: 280, w: 640, h: 120, pattern: 'main', label: 'worker A · barcode' })],
      right: [L('set.title.backdrop', { overscan: 1.02 }), L('action.idle', { x: 1440, groundY: 790, scale: 2.2, dir: -1, seed: 8 }),
        OV('overlay.barcode', { x: 1130, y: 280, w: 640, h: 120, pattern: 'main', label: 'worker B · barcode' })],
      overlays: [plate('they scan the barcode', 'conceptual overlay'), OV('overlay.arrow', { x1: 850, y1: 620, x2: 1080, y2: 620, color: CYAN, progressFrom: true }), foot('conceptual explanation · chemical barcode')] } },
  { id: 'S64', minute: 'M06', start: 20150, end: 20490, title: 'Barcode match: two workers tap antennae and pass without fighting',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.pavement.wet', { overscan: 1.16 }), L('action.meet', { x: 960, groundY: 790, scale: 2.6, t0: 335.8, t1: 341.2, pass: true, seed: 21 })],
      overlays: [OV('overlay.barcode', { x: 420, y: 860, w: 1080, h: 90, pattern: 'main', label: 'match' }), chip('match: move on', CYAN, { x: 1220, y: 128 })] } },
  { id: 'S65', minute: 'M06', start: 20490, end: 20820, title: 'Barcode mismatch: mandibles open and attack begins',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.pavement.wet', { overscan: 1.16 }), L('action.fight', { x: 960, groundY: 790, scale: 2.6, seed: 14 }),
        L('effect.dust', { x: 520, y: 802, w: 880, count: 7, seed: 's65' })],
      overlays: [OV('overlay.barcode', { x: 420, y: 860, w: 1080, h: 90, pattern: 'shifted', label: 'mismatch' }), chip('no match: attack', AMBER, { x: 1200, y: 128 })] } },
  { id: 'S66', minute: 'M06', start: 20820, end: 21170, title: 'Over a century with one shared barcode: timeline over the global network',
    template: 'template.mapPlate', shot: {
      camera: cam('pan', { fromX: 90, toX: -90, scale: 1.1 }),
      layers: [L('map.world', { overscan: 1.16 })],
      overlays: [OV('overlay.timeline', { x: 220, y: 900, w: 1480, ticks: ['1850s', '1900', '1950', '2000', 'today'], progressFrom: true, label: 'one shared barcode for over a century' }),
        plate('one barcode for a century', 'illustrative network'), foot('illustrative map · timeline generalised')] } },
  { id: 'S67', minute: 'M06', start: 21170, end: 21600, title: 'Lake Hodges colony named on the San Diego County plate; slight shift begins',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('map.lakeHodges', { overscan: 1.1, mode: 'hodges' })],
      overlays: [OV('overlay.targetRing', { x: 1100, y: 470, r: 150 }), plate('Lake Hodges colony', 'San Diego County · illustrative'), foot('illustrative map · boundaries generalised')] } },
];
