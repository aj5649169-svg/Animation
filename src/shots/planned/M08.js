'use strict';
// M08 [25200, 28800) = 420-480 s. No soldier caste; numbers and swarming; alarm pheromone flare;
// chemical spray from the abdomen; coordinated dismemberment of a larger native ant; logistics.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S78', minute: 'M08', start: 25200, end: 25480, title: 'No armored soldier caste: identical workers in rows, caste crossed out',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.garden.dry', { overscan: 1.16 }), L('action.group', { x: 720, groundY: 790, scale: 2.0, count: 9, rows: 3, dir: 1, seed: 's78' })],
      overlays: [OV('overlay.iconList', { x: 1120, y: 330, title: 'castes', items: [{ icon: 'document', label: 'armored soldiers', cross: true }, { icon: 'battery', label: 'identical workers', cross: false }] }),
        plate('identical workers', 'no soldier caste'), foot('illustrative reconstruction')] } },
  { id: 'S79', minute: 'M08', start: 25480, end: 25790, title: 'Numbers and swarming: a wide swarm fills three depth planes',
    template: 'template.crowdFront', shot: {
      camera: cam('track', { fromX: -70, toX: 70, scale: 1.07 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('action.swarm', { x: 960, groundY: 800, scale: 1.8, count: 44, rows: 4, dust: true, seed: 's79' })],
      overlays: [plate('numbers and swarming', 'all identical workers'), foot('illustrative reconstruction')] } },
  { id: 'S80', minute: 'M08', start: 25790, end: 26080, title: 'Scouts release alarm pheromone: amber chemical plume rises from a skirmish',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('action.fight', { x: 880, groundY: 800, scale: 2.4, seed: 15 }),
        L('action.idle', { x: 1220, groundY: 810, scale: 2.0, dir: -1, seed: 17 }),
        L('effect.chemicalPlume', { x: 1080, y: 560, len: 420, count: 18, angle: -0.2 })],
      overlays: [anno('alarm pheromone released', 'conceptual overlay'), plate('scout ant alarm', 'chemical signal · conceptual', { x: 130, y: 108, w: 620 }), foot('conceptual overlay · colour = explanatory')] } },
  { id: 'S81', minute: 'M08', start: 26080, end: 26380, title: 'Chemical flare calls reinforcements along supply lines to the contact point',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('map.territory', { overscan: 1.12 }), OV('overlay.supplyLine', { x: 240, y: 760, w: 1440, h: 140, progressFrom: true })],
      overlays: [L('effect.chemicalPlume', { x: 1080, y: 320, len: 360, count: 14, angle: 1.1 }), plate('chemical flare', 'front contact point'),
        OV('overlay.arrow', { x1: 520, y1: 640, x2: 980, y2: 420, color: AMBER, dash: true, progressFrom: true }), chip('reinforcements converge', AMBER, { x: 1180, y: 128 })] } },
  { id: 'S82', minute: 'M08', start: 26380, end: 26690, title: 'Chemical spray from the abdomen at close range; no biting needed',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('action.spray', { x: 760, groundY: 800, scale: 2.5, dir: 1 }),
        L('action.recoil', { x: 1220, groundY: 800, scale: 2.4, dir: -1 }),
        L('effect.chemicalPlume', { x: 1040, y: 590, len: 360, count: 16, angle: 0 })],
      overlays: [anno('spray from the abdomen', 'conceptual overlay'), plate('chemical spray', 'bypasses biting'), foot('conceptual overlay')] } },
  { id: 'S83', minute: 'M08', start: 26690, end: 27020, title: 'A larger native ant defends its patch against arriving Argentine workers',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.garden.dry', { overscan: 1.16 }), L('character.worker.native', { x: 1080, groundY: 800, scale: 2.6, dir: -1, seed: 44, pose: { crouch: 3.4, lean: 0.2, brace: 0.7, mandible: 0.5 } }),
        L('action.group', { x: 640, groundY: 810, scale: 1.9, count: 6, rows: 2, dir: 1, seed: 's83' }),
        L('action.run', { x: 900, groundY: 822, scale: 1.8, dir: 1, startX: 780, endX: 1060, t0: 450.3, t1: 457.3, seed: 45 })],
      overlays: [plate('a larger threat', 'native ant defending its patch'), foot('illustrative reconstruction')] } },
  { id: 'S84', minute: 'M08', start: 27020, end: 27440, title: 'Coordinated dismemberment: two hold the legs, a third grips the head',
    template: 'template.closeUp', shot: {
      camera: cam('handheldDrift', { scale: 1.04 }),
      layers: [L('set.garden.dry', { overscan: 1.1 }), L('action.dismember', { x: 960, groundY: 810, scale: 2.1, t0: 450.3, t1: 457.3 })],
      overlays: [plate('coordinated dismemberment', 'three workers, one target'), foot('illustrative reconstruction · no gore')] } },
  { id: 'S85', minute: 'M08', start: 27440, end: 27800, title: 'No prisoners: workers carry a fallen nestmate back behind the line',
    template: 'template.sideView', shot: {
      camera: cam('track', { fromX: -50, toX: 50, scale: 1.06 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.14 }), L('action.drag', { groundY: 810, scale: 2.3, dir: 1, startX: 780, endX: 1400, t0: 457.3, t1: 463.3, seed: 4 }),
        L('action.frontLine', { x: 420, groundY: 760, scale: 1.5, perSide: 3, rows: 2, line: true, accent: 'amber', seed: 19 })],
      overlays: [plate('no prisoners', 'workers collect their own'), foot('illustrative reconstruction')] } },
  { id: 'S86', minute: 'M08', start: 27800, end: 28220, title: 'Logistics: uninterrupted supply chain from rear depots to the front line',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), OV('overlay.supplyLine', { x: 220, y: 460, w: 1480, h: 240, progressFrom: true }),
        L('action.carry', { groundY: 860, scale: 1.6, dir: 1, startX: 300, endX: 760, t0: 463.3, t1: 470.3, carry: { type: 'sugar' }, seed: 6 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 250, title: 'the logistics', sub: 'an army marches on its supply chain', align: 'center', size: 70 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'schematic · illustrative' })] } },
  { id: 'S87', minute: 'M08', start: 28220, end: 28800, title: 'Dedicated carriers ferry food and sugar water to the fighting workers',
    template: 'template.sideView', shot: {
      camera: cam('track', { fromX: -70, toX: 70, scale: 1.07 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }),
        L('action.carry', { groundY: 820, scale: 2.1, dir: 1, startX: 200, endX: 1000, t0: 470.3, t1: 480, carry: { type: 'sugar' }, seed: 7 }),
        L('action.carry', { groundY: 760, scale: 1.8, dir: 1, startX: 120, endX: 900, t0: 470.3, t1: 480, carry: { type: 'husk' }, seed: 12, speed: 74 }),
        L('action.frontLine', { x: 1560, groundY: 770, scale: 1.5, perSide: 3, rows: 2, seed: 21 })],
      overlays: [plate('supply chain', 'food and sugar water to the front'), chip('dedicated carriers', CYAN, { x: 1260, y: 128 }), foot('illustrative reconstruction')] } },
];
