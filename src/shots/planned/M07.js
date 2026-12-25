'use strict';
// M07 [21600, 25200) = 360-420 s. Genetic drift, shifted barcode, enemies not brothers, two factions,
// permanent civil war, identical species and identical tactics, structured warfare.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S68', minute: 'M07', start: 21600, end: 21890, title: 'Lake Hodges colony: slight genetic drift marked on the county plate',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('map.lakeHodges', { overscan: 1.1, mode: 'hodges' })],
      overlays: [OV('overlay.scentPattern', { x: 1100, y: 470, r: 120, color: AMBER, label: 'slight drift' }), plate('a slight genetic drift', 'illustrative · cause uncertain'), foot('illustrative map')] } },
  { id: 'S69', minute: 'M07', start: 21890, end: 22230, title: 'Possible causes: diet change, minor mutation, a few generations',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.iconList', { x: 260, y: 360, title: 'what could shift a barcode?', items: [{ icon: 'document', label: 'diet changed' }, { icon: 'coin', label: 'minor mutation' }, { icon: 'battery', label: 'a few generations' }] }),
        OV('overlay.barcode', { x: 1060, y: 420, w: 680, h: 160, pattern: 'shifted', shift: 0.12, label: 'shifted' })],
      overlays: [OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'illustrative possibilities · not confirmed' })] } },
  { id: 'S70', minute: 'M07', start: 22230, end: 22550, title: 'Barcode comparison: main empire versus shifted Lake Hodges strip',
    template: 'template.splitCompare', shot: {
      t0: 370.4, t1: 375.8,
      left: [L('set.title.backdrop', { overscan: 1.02 }), L('action.idle', { x: 480, groundY: 780, scale: 2.2, seed: 3 }),
        OV('overlay.barcode', { x: 140, y: 350, w: 660, h: 130, pattern: 'main', label: 'main empire' })],
      right: [L('set.title.backdrop', { overscan: 1.02 }), L('action.idle', { x: 1440, groundY: 780, scale: 2.2, dir: -1, seed: 9 }),
        OV('overlay.barcode', { x: 1120, y: 350, w: 660, h: 130, pattern: 'shifted', shift: 0.16, label: 'Lake Hodges' })],
      overlays: [plate('slightly different barcode', 'conceptual overlay'), foot('conceptual · barcode pattern is illustrative')] } },
  { id: 'S71', minute: 'M07', start: 22550, end: 22900, title: 'Shifted scent reads as enemy: target reticle and fracture line on the county map',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('map.lakeHodges', { overscan: 1.12, mode: 'factions' })],
      overlays: [OV('overlay.targetRing', { x: 1080, y: 470, r: 170 }), OV('overlay.fractureLine', { x: 900, y0: 300, y1: 840, progressFrom: true }),
        chip('slightly different = enemy', AMBER, { x: 1180, y: 128 })] } },
  { id: 'S72', minute: 'M07', start: 22900, end: 23250, title: 'Main empire now sees Lake Hodges workers as targets, not brothers',
    template: 'template.mapPlate', shot: {
      camera: cam('pull', { from: 1.08, to: 1.0 }),
      layers: [L('map.lakeHodges', { overscan: 1.12, mode: 'factions' })],
      overlays: [OV('overlay.targetRing', { x: 1100, y: 470, r: 190 }), OV('overlay.targetRing', { x: 560, y: 340, r: 120 }),
        plate('not brothers: targets', 'interpretive framing · illustrative map'), foot('illustrative map')] } },
  { id: 'S73', minute: 'M07', start: 23250, end: 23650, title: 'Lake Hodges colony is massive too: size outline on the county plate',
    template: 'template.mapPlate', shot: {
      camera: cam('pan', { fromX: -80, fromY: 20, toX: 80, toY: -20, scale: 1.12 }),
      layers: [L('map.lakeHodges', { overscan: 1.16, mode: 'factions' })],
      overlays: [OV('overlay.callout', { ax: 1010, ay: 520, x: 1180, y: 220, w: 520, h: 96, title: 'massive colony' }), plate('Lake Hodges is massive too', 'illustrative map')] } },
  { id: 'S74', minute: 'M07', start: 23650, end: 24100, title: 'Thirty-plus miles of border: no quick victory for the main empire',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('map.lakeHodges', { overscan: 1.12, mode: 'factions' })],
      overlays: [OV('overlay.arrow', { x1: 520, y1: 760, x2: 1420, y2: 420, color: CYAN, dash: true, progressFrom: true }),
        chip('30+ miles of border', CYAN, { x: 1160, y: 128 }), foot('illustrative map · length approximate; published figures vary')] } },
  { id: 'S75', minute: 'M07', start: 24100, end: 24450, title: 'Permanent civil war: two massive factions of one species at the border',
    template: 'template.crowdFront', shot: {
      camera: cam('track', { fromX: -60, toX: 60, scale: 1.06 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.14 }), L('action.frontLine', { x: 960, groundY: 780, scale: 1.8, perSide: 5, rows: 3, line: true, accent: 'amber', seed: 6 }),
        L('effect.dust', { x: 340, y: 800, w: 1240, count: 9, seed: 's75' })],
      overlays: [plate('permanent civil war', 'two factions · one species'), chip('two factions, one species', AMBER, { x: 1160, y: 128 })] } },
  { id: 'S76', minute: 'M07', start: 24450, end: 24700, title: 'Same species, same tactics: bodies thrown at a chemical misunderstanding',
    template: 'template.crowdFront', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('action.swarm', { x: 960, groundY: 790, scale: 1.7, count: 32, rows: 4, dust: true, seed: 's76' }),
        L('action.frontLine', { x: 960, groundY: 760, scale: 1.6, perSide: 4, rows: 2, line: true, accent: 'amber', seed: 8 })],
      overlays: [plate('same species · same tactics', 'chemical misunderstanding'), foot('illustrative reconstruction')] } },
  { id: 'S77', minute: 'M07', start: 24700, end: 25200, title: 'Battles are highly structured warfare: coordinated ranks at a front line',
    template: 'template.crowdFront', shot: {
      camera: cam('track', { fromX: -70, toX: 70, scale: 1.07 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('action.frontLine', { x: 960, groundY: 790, scale: 1.9, perSide: 6, rows: 3, line: true, accent: 'cyan', seed: 11 }),
        L('effect.motes', { x: 420, y: 280, w: 1080, h: 460, count: 14, seed: 's77' }), L('effect.dust', { x: 320, y: 800, w: 1280, count: 8, seed: 's77d' })],
      overlays: [plate('highly structured warfare', 'illustrative reconstruction'), foot('illustrative reconstruction · not a survey')] } },
];
