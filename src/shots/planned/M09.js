'use strict';
// M09 [28800, 32400) = 480-540 s. Casualty handling and hygiene, scale to human size,
// New York to Chicago comparison, continuous 24/7 combat across that distance.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S88', minute: 'M09', start: 28800, end: 29080, title: 'A worker dies at the front; a nestmate lifts it and carries it back',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('action.drag', { groundY: 810, scale: 2.3, dir: 1, startX: 560, endX: 1180, t0: 480, t1: 485.4, seed: 8 }),
        L('character.fallen', { x: 420, y: 800, scale: 2.0, rot: 0.2, marks: 1 })],
      overlays: [plate('casualties are collected', 'carried to a mass graveyard'), foot('illustrative reconstruction')] } },
  { id: 'S89', minute: 'M09', start: 29080, end: 29390, title: 'A carrier brings a fallen worker to the graveyard and turns back for more',
    template: 'template.sideView', shot: {
      camera: cam('track', { fromX: -50, toX: 50, scale: 1.06 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.14 }),
        L('action.scavenge', { x: 1280, groundY: 800, scale: 1.5, count: 12, scavenger: 'beetle', seed: 'grave' }),
        L('action.drag', { groundY: 820, scale: 2.2, dir: 1, startX: 380, endX: 980, t0: 485.4, t1: 490.2, seed: 9 })],
      overlays: [plate('the designated graveyard', 'illustrative reconstruction'), foot('illustrative reconstruction')] } },
  { id: 'S90', minute: 'M09', start: 29390, end: 29780, title: 'Hygiene in the war machine: corpses moved away to limit disease spread',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.iconList', { x: 220, y: 360, title: 'why move the dead?', items: [{ icon: 'document', label: 'disease spreads in ranks' }, { icon: 'battery', label: 'carriers keep working' }, { icon: 'coin', label: 'colony stays healthy' }] }),
        OV('overlay.supplyLine', { x: 980, y: 660, w: 760, h: 110, progressFrom: true })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 220, title: 'hygiene in the meat grinder', sub: 'illustrative explanation', align: 'center', size: 60 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual diagram · illustrative' })] } },
  { id: 'S91', minute: 'M09', start: 29780, end: 30220, title: 'The scale of a 30-mile front line is hard to picture',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('map.frontDensity', { overscan: 1.1 })],
      overlays: [OV('overlay.timeline', { x: 220, y: 900, w: 1480, ticks: ['day', 'week', 'month', 'year'], progressFrom: true, label: 'a front-line year' }),
        plate('a 30-mile front line', 'illustrative diagram', { x: 1160, y: 108, w: 640 }), foot('illustrative diagram · not to scale')] } },
  { id: 'S92', minute: 'M09', start: 30220, end: 30760, title: 'Scale an ant to human size and the front becomes a vast combat zone',
    template: 'template.diagram', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.title.backdrop', { overscan: 1.08 }), L('map.scaleRoute', { overscan: 1.02, alpha: 0.96 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 150, title: 'scaled up to human size', sub: 'illustrative comparison only', align: 'center', size: 64 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'illustrative comparison · not a real scale drawing' })] } },
  { id: 'S93', minute: 'M09', start: 30760, end: 31320, title: 'New York to Chicago: the equivalent active combat zone at human scale',
    template: 'template.mapPlate', shot: {
      camera: cam('pan', { fromX: 100, fromY: -30, toX: -100, toY: 30, scale: 1.1 }),
      layers: [L('map.scaleRoute', { overscan: 1.16 })],
      overlays: [OV('overlay.arrow', { x1: 1560, y1: 650, x2: 700, y2: 480, color: AMBER, dash: true, progressFrom: true, curve: -160 }),
        plate('New York to Chicago', '30 miles × human scale · illustrative'), foot('illustrative comparison · routes generalised')] } },
  { id: 'S94', minute: 'M09', start: 31320, end: 31800, title: 'A huge distance of continuous combat, day and night',
    template: 'template.crowdFront', shot: {
      camera: cam('track', { fromX: -80, toX: 80, scale: 1.08 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('action.frontLine', { x: 960, groundY: 790, scale: 1.9, perSide: 6, rows: 3, line: true, accent: 'amber', seed: 23 }),
        L('effect.dayNight', { progress: 0.45 }), L('effect.dust', { x: 300, y: 800, w: 1320, count: 9, seed: 's94' })],
      overlays: [OV('overlay.dayNightDial', { x: 300, y: 250, r: 92, progress: 0.6 }), plate('combat that does not pause', 'illustrative reconstruction'),
        OV('overlay.timeline', { x: 1240, y: 880, w: 540, ticks: ['day', 'night', 'day', 'night', 'day'], progress: 0.72 }), foot('illustrative reconstruction')] } },
  { id: 'S95', minute: 'M09', start: 31800, end: 32400, title: 'Across the whole distance, hand-to-hand combat runs 24 hours a day, all year',
    template: 'template.crowdFront', shot: {
      camera: cam('pull', { from: 1.1, to: 1.0 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.18 }), L('action.swarm', { x: 960, groundY: 800, scale: 1.75, count: 40, rows: 4, dust: true, seed: 's95' }),
        L('effect.dayNight', { progress: 0.7 }), L('action.frontLine', { x: 960, groundY: 760, scale: 1.6, perSide: 5, rows: 2, line: true, accent: 'amber', seed: 27 })],
      overlays: [OV('overlay.dayNightDial', { x: 1720, y: 250, r: 84, progress: 0.85 }), plate('years without a pause', 'illustrative reconstruction'),
        OV('overlay.timeline', { x: 220, y: 900, w: 1480, ticks: ['year 1', 'year 2', 'year 3', 'year 4'], progressFrom: true }), foot('illustrative reconstruction')] } },
];
