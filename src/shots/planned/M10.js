'use strict';
// M10 [32400, 36000) = 540-600 s. No generals or treaties; the psychology difference; no morale,
// fear or self-preservation; an injured worker drags itself forward; the never-ending meat grinder;
// the California sceptic question.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S96', minute: 'M10', start: 32400, end: 32830, title: 'No generals, no treaty table, no supply shortages in an ant war',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.iconList', { x: 260, y: 360, title: 'human war machinery', items: [{ icon: 'document', label: 'generals at a table', cross: true }, { icon: 'battery', label: 'peace treaties', cross: true }, { icon: 'coin', label: 'supply shortages', cross: true }] }),
        L('action.frontLine', { x: 1360, groundY: 860, scale: 1.5, perSide: 3, rows: 2, line: true, accent: 'amber', seed: 31 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 210, title: 'no staff, no treaty table', sub: 'illustrative comparison', align: 'center', size: 60 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual comparison' })] } },
  { id: 'S97', minute: 'M10', start: 32830, end: 33300, title: 'The biggest difference is psychology: human wars end when people tire',
    template: 'template.splitCompare', shot: {
      t0: 547.1, t1: 555,
      left: [L('set.title.backdrop', { overscan: 1.02 }), L('action.walk', { groundY: 800, scale: 2.0, dir: 1, startX: 160, endX: 760, t0: 547.1, t1: 555, seed: 3 }),
        OV('overlay.meter', { x: 150, y: 330, w: 600, h: 44, value: 0.28, label: 'morale', valueText: 'drops', fill: AMBER })],
      right: [L('set.title.backdrop', { overscan: 1.02 }), L('action.walk', { groundY: 800, scale: 2.0, dir: -1, startX: 1760, endX: 1160, t0: 547.1, t1: 555, seed: 9 }),
        OV('overlay.meter', { x: 1130, y: 330, w: 600, h: 44, value: 0.96, label: 'workers still fighting', valueText: 'unchanged', fill: CYAN })],
      overlays: [plate('the psychology', 'human war vs ant war'), foot('illustrative comparison')] } },
  { id: 'S98', minute: 'M10', start: 33300, end: 33750, title: 'Soldiers can refuse to fight; ants have no morale, no fear and no PTSD',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.iconList', { x: 260, y: 360, title: 'ants do not have', items: [{ icon: 'document', label: 'morale' }, { icon: 'battery', label: 'fear' }, { icon: 'coin', label: 'PTSD' }] }),
        L('action.walk', { groundY: 880, scale: 2.2, dir: 1, startX: 1120, endX: 1680, t0: 555, t1: 562.5, seed: 5 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 210, title: 'no morale, no fear, no PTSD', sub: 'behavioural contrast', align: 'center', size: 62 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual comparison' })] } },
  { id: 'S99', minute: 'M10', start: 33750, end: 34160, title: 'Zero self-preservation: a worker missing three legs still drags forward',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.07 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.18 }), L('action.walk', { groundY: 810, scale: 2.6, dir: 1, startX: 430, endX: 800, t0: 562.5, t1: 569.3, seed: 6 }),
        L('character.worker.injured', { x: 1120, groundY: 805, scale: 2.3, dir: 1, seed: 33, pose: { crouch: 5, lean: 0.42, pitch: 0.06, mandible: 0.5 } })],
      overlays: [anno('three legs missing: still moving forward', 'illustrative reconstruction'), plate('zero self-preservation', 'an injured worker advances', { x: 130, y: 880, w: 660 }), foot('illustrative reconstruction')] } },
  { id: 'S100', minute: 'M10', start: 34160, end: 34560, title: 'Hardwired to fight until dead: the injured worker bites one last time',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('action.bite', { x: 820, groundY: 810, scale: 2.5, dir: 1, t0: 569.3, t1: 576, seed: 35 }),
        L('character.worker.native', { x: 1180, groundY: 800, scale: 2.3, dir: -1, seed: 37, pose: { crouch: 3.2, brace: 0.6, mandible: 0.4 } }),
        L('effect.dust', { x: 520, y: 812, w: 880, count: 6, seed: 's100' })],
      overlays: [plate('hardwired to fight', 'until the end'), foot('illustrative reconstruction')] } },
  { id: 'S101', minute: 'M10', start: 34560, end: 34950, title: 'Scale it up: a never-ending meat grinder across the whole front',
    template: 'template.crowdFront', shot: {
      camera: cam('pull', { from: 1.1, to: 1.0 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.18 }), L('action.frontLine', { x: 960, groundY: 780, scale: 1.8, perSide: 6, rows: 3, line: true, accent: 'amber', seed: 39 }),
        L('action.scavenge', { x: 1480, groundY: 800, scale: 1.25, count: 8, scavenger: 'beetle', seed: 'grinder' }),
        L('effect.dust', { x: 300, y: 800, w: 1320, count: 10, seed: 's101' })],
      overlays: [plate('a never-ending meat grinder', 'illustrative reconstruction'), OV('overlay.dayNightDial', { x: 1720, y: 250, r: 84, progress: 0.35 }), foot('illustrative reconstruction')] } },
  { id: 'S102', minute: 'M10', start: 34950, end: 35380, title: 'A California sidewalk: if 30 million die each year, where are the bodies?',
    template: 'template.topDown', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.human.sidewalk', { overscan: 1.16 }), L('action.frontLine', { x: 960, groundY: 660, scale: 0.5, perSide: 6, rows: 2, line: true, accent: 'amber', seed: 41 }),
        L('character.fallen', { x: 700, y: 660, scale: 0.5, rot: 0.2 }), L('character.fallen', { x: 1220, y: 686, scale: 0.5, rot: -0.3 })],
      overlays: [OV('overlay.counter', { x: 960, y: 200, w: 640, value: 30000000, max: 30000000, label: 'workers a year', sub: 'researchers’ estimate · published figures vary', badge: 'ESTIMATE' }),
        plate('where are the bodies?', 'the annual figure sounds impossible', { y: 880, w: 660, h: 88, x: 130 }), foot('illustrative top-down sidewalk')] } },
  { id: 'S103', minute: 'M10', start: 35380, end: 35730, title: 'Why not a crunchy carpet of casualties? Ants are incredibly small',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.human.sidewalk', { overscan: 1.16 }), L('character.worker.argentine', { x: 900, groundY: 720, scale: 1.1, dir: 1, seed: 51 }),
        L('prop.pebble', { x: 1220, y: 700, scale: 2.4, seed: 3 })],
      overlays: [anno('ants are incredibly small', 'worker beside the landmark pebble'), plate('why no carpet of bodies?', 'size is the first reason', { x: 130, y: 880, w: 660 }), foot('illustrative scale')] } },
  { id: 'S104', minute: 'M10', start: 35730, end: 36000, title: 'Even a million dead workers in one spot take up very little volume',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), OV('overlay.chartVolume', { x: 960, y: 560, scale: 1.05, alpha: 1 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 190, title: 'a million bodies, one spot', sub: 'volume comparison · illustrative', align: 'center', size: 58 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'illustrative estimate · not a count' })] } },
];
