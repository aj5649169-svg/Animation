'use strict';
// M15 [50400, 54000) = 840-900 s. Ecological disaster summary; every human war had a goal;
// resources/territory/ideology/survival; win -> treaty -> war ends; ants sign nothing; no interest in
// food or land; two barcodes in one space; no peace strategy; still different at Lake Hodges;
// chemical programming; independent of common sense.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S148', minute: 'M15', start: 50400, end: 50940, title: 'An ecological disaster: the balance sheet of a supercolony',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.iconList', { x: 260, y: 360, title: 'ecological balance sheet', items: [{ icon: 'document', label: 'native ants lost' }, { icon: 'battery', label: 'specialists starve' }, { icon: 'coin', label: 'crop pests protected' }] }),
        L('action.frontLine', { x: 1340, groundY: 860, scale: 1.4, perSide: 3, rows: 2, line: true, accent: 'amber', seed: 49 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 210, title: 'a massive ecological disaster', sub: 'summary · illustrative', align: 'center', size: 58 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'summary diagram' })] } },
  { id: 'S149', minute: 'M15', start: 50940, end: 51500, title: 'Every human war had a goal: resources, territory, ideology, survival',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('map.war', { overscan: 1.12 })],
      overlays: [OV('overlay.iconList', { x: 1240, y: 300, title: 'human war aims', items: [{ icon: 'document', label: 'resources' }, { icon: 'battery', label: 'territory' }, { icon: 'coin', label: 'ideology' }, { icon: 'coin', label: 'survival' }] }),
        plate('every human war has a goal', 'illustrative war map'), foot('illustrative map · generalised')] } },
  { id: 'S150', minute: 'M15', start: 51500, end: 51820, title: 'Win, sign a treaty, the war ends: the front line stops and the map settles',
    template: 'template.diagram', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), OV('overlay.timeline', { x: 220, y: 560, w: 1480, ticks: ['win', 'treaty', 'war ends'], progressFrom: true }),
        L('prop.treaty', { x: 1320, y: 790, scale: 1.6, seed: 2 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 230, title: 'win → treaty → war ends', sub: 'human wars reach an objective', align: 'center', size: 64 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual sequence' })] } },
  { id: 'S151', minute: 'M15', start: 51820, end: 52200, title: 'Argentine ants are not signing treaties: the line keeps moving, no objective table',
    template: 'template.splitCompare', shot: {
      t0: 863.7, t1: 870,
      left: [L('set.title.backdrop', { overscan: 1.02 }), L('prop.treaty', { x: 470, y: 620, scale: 1.7, seed: 2 }),
        chip('human war: treaty signed', CYAN, { x: 470, y: 140, w: 600 })],
      right: [L('set.pavement.frontLine', { overscan: 1.02 }), L('action.frontLine', { x: 1440, groundY: 780, scale: 1.3, perSide: 4, rows: 2, line: true, accent: 'amber', seed: 51 }),
        chip('ant war: no treaty, no goal', AMBER, { x: 1440, y: 140, w: 600 })],
      overlays: [foot('illustrative comparison')] } },
  { id: 'S152', minute: 'M15', start: 52200, end: 52500, title: 'Zero interest in the sugar or the land: the fight stays at the chemical seam',
    template: 'template.topDown', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.garden.calm', { overscan: 1.14 }),
        L('prop.crumb', { x: 560, y: 760, scale: 2.4, seed: 5 }), L('prop.dewDrop', { x: 700, y: 620, scale: 1.6 }),
        L('action.frontLine', { x: 1060, groundY: 700, scale: 1.5, perSide: 4, rows: 2, line: true, accent: 'amber', seed: 53 })],
      overlays: [plate('no interest in food or land', 'neither objective ends the fight'), foot('illustrative reconstruction')] } },
  { id: 'S153', minute: 'M15', start: 52500, end: 52920, title: 'Two barcodes in the same physical space: fighting has no other purpose',
    template: 'template.splitCompare', shot: {
      t0: 875, t1: 882,
      left: [L('set.title.backdrop', { overscan: 1.02 }), OV('overlay.barcode', { x: 150, y: 340, w: 640, h: 120, pattern: 'main', label: 'barcode A' })],
      right: [L('set.title.backdrop', { overscan: 1.02 }), OV('overlay.barcode', { x: 1110, y: 340, w: 640, h: 120, pattern: 'shifted', shift: 0.16, label: 'barcode B' })],
      overlays: [OV('overlay.arrow', { x1: 810, y1: 640, x2: 1110, y2: 640, color: AMBER, progress: 0.72 }),
        OV('overlay.fractureLine', { x: 960, y0: 520, y1: 860, progress: 0.8 }),
        plate('two barcodes, one space', 'the entire cause of the war'), foot('conceptual overlay')] } },
  { id: 'S154', minute: 'M15', start: 52920, end: 53340, title: 'No strategy for peace and no ceasefire mechanism: the line never stops',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.iconList', { x: 240, y: 340, title: 'missing from the ant system', items: [{ icon: 'document', label: 'peace strategy', cross: true }, { icon: 'battery', label: 'ceasefire mechanism', cross: true }] }),
        L('action.frontLine', { x: 1360, groundY: 860, scale: 1.5, perSide: 4, rows: 3, line: true, accent: 'amber', seed: 55 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 200, title: 'no strategy for peace', sub: 'no ceasefire mechanism exists', align: 'center', size: 58 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual diagram' })] } },
  { id: 'S155', minute: 'M15', start: 53340, end: 53640, title: 'While Lake Hodges smells different, the two factions keep tearing at each other',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('map.lakeHodges', { overscan: 1.14, mode: 'factions' })],
      overlays: [OV('overlay.fractureLine', { x: 960, y0: 300, y1: 860, progressFrom: true }), OV('overlay.barcode', { x: 360, y: 900, w: 1200, h: 76, pattern: 'shifted', label: 'still different' }),
        plate('still different, still at war', 'illustrative map'), foot('illustrative map')] } },
  { id: 'S156', minute: 'M15', start: 53640, end: 54000, title: 'Evolution did not design this war to be won: chemical programming, independent of common sense',
    template: 'template.diagram', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), OV('overlay.barcode', { x: 360, y: 720, w: 1200, h: 120, pattern: 'shifted', label: 'chemical programme' }),
        L('action.walk', { groundY: 880, scale: 1.8, dir: 1, startX: 300, endX: 780, t0: 894, t1: 900, seed: 57 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 250, title: 'chemical programming', sub: 'the war has no victory condition', align: 'center', size: 64 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual' })] } },
];
