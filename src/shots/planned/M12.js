'use strict';
// M12 [39600, 43200) = 660-720 s. Evidence hidden by nature; the global conquest; success as a liability;
// the same scent means no internal war; near-zero genetic diversity; the diversity shield and its absence.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S115', minute: 'M12', start: 39600, end: 40020, title: 'War everywhere, evidence hidden: the refuse chamber and a clean sidewalk side by side',
    template: 'template.splitCompare', shot: {
      t0: 660, t1: 667,
      left: [L('set.root.chamber', { overscan: 1.02 }), L('prop.refuseChamber', { x: 470, y: 620, scale: 1.5, seed: 4 })],
      right: [L('set.human.sidewalk', { overscan: 1.02 }), L('action.frontLine', { x: 1440, groundY: 790, scale: 0.4, perSide: 4, rows: 2, line: true, seed: 47 })],
      overlays: [plate('nature hides the evidence', 'underground vs pavement'), foot('illustrative comparison')] } },
  { id: 'S116', minute: 'M12', start: 40020, end: 40420, title: 'The war is real but the surface looks clean; the global network keeps expanding',
    template: 'template.mapPlate', shot: {
      camera: cam('pan', { fromX: 90, toX: -90, scale: 1.1 }),
      layers: [L('map.world', { overscan: 1.16 })],
      overlays: [OV('overlay.pathArc', { points: [[320, 700], [900, 260], [1560, 640]], color: CYAN, pulse: true, nodeDots: true }),
        OV('overlay.pathArc', { points: [[460, 360], [1020, 720], [1500, 400]], color: CYAN, pulse: true, nodeDots: true }),
        plate('the war is real', 'the surface hides it'), foot('illustrative map')] } },
  { id: 'S117', minute: 'M12', start: 40420, end: 40880, title: 'Conquering the globe: the only serious rival is itself',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('map.world', { overscan: 1.12 })],
      overlays: [OV('overlay.targetRing', { x: 960, y: 470, r: 130 }), plate('unstoppable?', 'one rival remains'),
        chip('only threat: itself', AMBER, { x: 1160, y: 128 }), foot('illustrative map')] } },
  { id: 'S118', minute: 'M12', start: 40880, end: 41267, title: 'The mechanism of success is the liability: a world map with one shared flag',
    template: 'template.mapPlate', shot: {
      camera: cam('pull', { from: 1.07, to: 1.0 }),
      layers: [L('map.world', { overscan: 1.12 })],
      overlays: [OV('overlay.barcode', { x: 360, y: 840, w: 1200, h: 80, pattern: 'main', label: 'one shared barcode' }), plate('success becomes a liability', 'the same mechanism that made it strong'), foot('illustrative map')] } },
  { id: 'S119', minute: 'M12', start: 41267, end: 41558, title: 'Networks inside the megacolony do not fight: same scent across the whole range',
    template: 'template.splitCompare', shot: {
      t0: 687.8, t1: 692.6,
      left: [L('set.title.backdrop', { overscan: 1.02 }), L('action.meet', { x: 470, groundY: 790, scale: 1.8, t0: 687.8, t1: 692.6, pass: true, seed: 51 }),
        OV('overlay.barcode', { x: 140, y: 280, w: 660, h: 100, pattern: 'main', label: 'nest A' })],
      right: [L('set.title.backdrop', { overscan: 1.02 }), L('action.meet', { x: 1430, groundY: 790, scale: 1.8, t0: 687.8, t1: 692.6, pass: true, seed: 53 }),
        OV('overlay.barcode', { x: 1110, y: 280, w: 660, h: 100, pattern: 'main', label: 'nest B' })],
      overlays: [chip('same scent: no war inside', CYAN, { x: 1140, y: 128 }), foot('conceptual overlay')] } },
  { id: 'S120', minute: 'M12', start: 41558, end: 41824, title: 'One scent worldwide means virtually zero genetic diversity',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.chartBars', { x: 300, y: 380, w: 1320, h: 300, bars: [{ label: 'normal colony', value: 0.72 }, { label: 'global megacolony', value: 0.06, accent: AMBER }], max: 1, title: 'genetic diversity' })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 200, title: 'virtually zero genetic diversity', sub: 'schematic · illustrative values', align: 'center', size: 54 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'schematic chart · not a measurement' })] } },
  { id: 'S121', minute: 'M12', start: 41824, end: 42157, title: 'Identical clones: a single barcode strip repeated across the swarm',
    template: 'template.diagram', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.barcode', { x: 260, y: 380, w: 1400, h: 130, pattern: 'main', label: 'one clone line' }),
        L('action.group', { x: 960, groundY: 900, scale: 1.7, count: 12, rows: 2, dir: 1, seed: 's121' })],
      overlays: [anno('billions of near-identical clones', 'illustrative'), foot('conceptual diagram')] } },
  { id: 'S122', minute: 'M12', start: 42157, end: 42520, title: 'Diversity is a shield: a normal colony has resistant individuals; a pathogen meets varied defences',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.garden.dry', { overscan: 1.05 }),
        L('character.worker.native', { x: 460, groundY: 790, scale: 2.0, dir: 1, seed: 61 }),
        L('character.worker.native', { x: 760, groundY: 800, scale: 2.0, dir: -1, seed: 62, variant: 'sick' }),
        L('character.worker.native', { x: 1060, groundY: 790, scale: 2.0, dir: 1, seed: 63 }),
        L('character.fungus', { x: 1380, groundY: 810, scale: 2.6, seed: 7 })],
      overlays: [OV('overlay.iconList', { x: 220, y: 160, title: 'a varied colony', items: [{ icon: 'document', label: 'varied defences' }, { icon: 'battery', label: 'some resist' }, { icon: 'coin', label: 'some sicken' }] }),
        chip('genetic diversity = shield', CYAN, { x: 1180, y: 128 }), foot('illustrative · disease response conceptual')] } },
  { id: 'S123', minute: 'M12', start: 42520, end: 42893, title: 'Weak individuals die, resistant ones survive, the species carries on',
    template: 'template.splitCompare', shot: {
      t0: 708.7, t1: 714.9,
      left: [L('set.garden.dry', { overscan: 1.02 }), L('character.fungus', { x: 480, y: 640, scale: 2.0, seed: 9 }),
        OV('overlay.meter', { x: 150, y: 300, w: 620, h: 40, value: 0.3, label: 'resistant lineages', valueText: 'survive', fill: CYAN })],
      right: [L('set.garden.dry', { overscan: 1.02, alpha: 0.9 }), L('action.group', { x: 1420, groundY: 790, scale: 1.8, count: 8, rows: 2, dir: -1, seed: 's123' }),
        OV('overlay.meter', { x: 1120, y: 300, w: 620, h: 40, value: 0.82, label: 'population after outbreak', valueText: 'recovers', fill: CYAN })],
      overlays: [plate('weak die · resistant survive', 'the species lives on'), foot('illustrative · conceptual disease model')] } },
  { id: 'S124', minute: 'M12', start: 42893, end: 43200, title: 'No shield for the global megacolony: near-identical clones share one weakness',
    template: 'template.mapPlate', shot: {
      camera: cam('pull', { from: 1.08, to: 1.0 }),
      layers: [L('map.world', { overscan: 1.12 }), L('effect.chemicalPlume', { x: 960, y: 420, len: 300, count: 12, angle: 1.2 })],
      overlays: [OV('overlay.meter', { x: 620, y: 860, w: 680, h: 44, value: 0.04, label: 'genetic diversity in the megacolony', valueText: 'near zero', fill: AMBER }),
        OV('overlay.targetRing', { x: 960, y: 460, r: 150 }), plate('no shield', 'billions of near-identical clones'), foot('illustrative map · conceptual')] } },
];
