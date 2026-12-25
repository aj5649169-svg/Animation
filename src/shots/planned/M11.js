'use strict';
// M11 [36000, 39600) = 600-660 s. The annual toll question, tiny volume, trash bags, spread over a
// 30-mile border, bodies do not stay, scavengers move in, casualties feed the ecosystem, refuse chambers.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S105', minute: 'M11', start: 36000, end: 36300, title: 'Thirty million a year: counter and estimate badge over the city sidewalk',
    template: 'template.topDown', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.human.sidewalk', { overscan: 1.12 }), L('action.frontLine', { x: 960, groundY: 650, scale: 0.42, perSide: 5, rows: 2, line: true, accent: 'amber', seed: 43 })],
      overlays: [OV('overlay.counter', { x: 960, y: 220, w: 680, value: 30000000, max: 30000000, label: 'dead workers a year', sub: 'researchers’ estimate · published figures vary', badge: 'ESTIMATE' }),
        plate('on your way to work', 'a sidewalk in California'), foot('illustrative top-down sidewalk')] } },
  { id: 'S106', minute: 'M11', start: 36300, end: 36660, title: 'Why not tripping over bodies? A worker is smaller than a sidewalk grain',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.pavement.wet', { overscan: 1.16 }), L('character.worker.argentine', { x: 900, groundY: 800, scale: 1.6, dir: 1, seed: 12, pose: { crouch: 1.4 } }),
        L('prop.crumb', { x: 1180, y: 790, scale: 2.0, seed: 5 }), L('prop.pebble', { x: 520, y: 812, scale: 2.0, seed: 7 })],
      overlays: [anno('tiny next to a crumb and a grain of grit', 'relative size'), plate('ants are incredibly small', 'scale comparison', { x: 130, y: 880, w: 660 }), foot('illustrative scale')] } },
  { id: 'S107', minute: 'M11', start: 36660, end: 37188, title: 'A million dead workers fill about two standard trash bags: volume gauge',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), OV('overlay.chartVolume', { x: 760, y: 560, scale: 1.0 }),
        L('prop.trashBag', { x: 1300, y: 660, scale: 2.3, seed: 2 }), L('prop.trashBag', { x: 1510, y: 690, scale: 2.1, seed: 5 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 190, title: 'about two standard trash bags', sub: 'volume estimate · illustrative', align: 'center', size: 58 }),
        OV('overlay.meter', { x: 1180, y: 350, w: 420, h: 34, value: 0.62, label: 'bag volume', valueText: '≈ 2 bags', fill: AMBER }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'illustrative estimate · not a measurement' })] } },
  { id: 'S108', minute: 'M11', start: 37188, end: 37530, title: 'Spread across a 30-mile border over a whole year, the bags occupy a thin band',
    template: 'template.mapPlate', shot: {
      camera: cam('pan', { fromX: -80, toX: 80, scale: 1.1 }),
      layers: [L('map.frontDensity', { overscan: 1.16 })],
      overlays: [plate('two bags, one border, one year', 'thin spread · illustrative', { x: 1010, y: 108, w: 700 }), OV('overlay.meter', { x: 1180, y: 900, w: 520, h: 36, value: 0.16, label: 'density along the front', valueText: 'low', fill: CYAN }),
        foot('illustrative diagram · not a survey')] } },
  { id: 'S109', minute: 'M11', start: 37530, end: 37860, title: 'Body density is far too low to visibly alter the landscape',
    template: 'template.sideView', shot: {
      camera: cam('track', { fromX: -60, toX: 60, scale: 1.05 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.14 }), L('action.frontLine', { x: 960, groundY: 790, scale: 1.7, perSide: 5, rows: 3, line: true, accent: 'amber', seed: 45 }),
        L('character.fallen', { x: 520, y: 812, scale: 1.4, rot: 0.2 }), L('character.fallen', { x: 1460, y: 790, scale: 1.2, rot: -0.2 })],
      overlays: [plate('the landscape looks unchanged', 'density too low to show'), foot('illustrative reconstruction')] } },
  { id: 'S110', minute: 'M11', start: 37860, end: 38280, title: 'Bodies do not sit there: a fallen pile draws the first scavenger',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.garden.dry', { overscan: 1.16 }),
        L('action.scavenge', { x: 960, groundY: 800, scale: 1.7, count: 10, scavenger: 'beetle', seed: 's110' }),
        L('character.spider', { x: 1260, groundY: 820, scale: 1.1, dir: -1, seed: 3, pose: { crouch: 2.0 } }),
        L('character.beetle', { x: 620, groundY: 826, scale: 2.0, dir: 1, seed: 9 })],
      overlays: [plate('an open buffet', 'anything with a pulse moves in'), foot('illustrative reconstruction')] } },
  { id: 'S111', minute: 'M11', start: 38280, end: 38700, title: 'Spiders, beetles, centipedes and birds move in to scavenge the battlefield',
    template: 'template.sideView', shot: {
      camera: cam('pan', { fromX: -70, toX: 70, scale: 1.06 }),
      layers: [L('set.garden.dry', { overscan: 1.14 }),
        L('character.spider', { x: 460, groundY: 820, scale: 1.05, dir: 1, seed: 5, pose: { crouch: 1.5 } }),
        L('action.scavenge', { x: 860, groundY: 800, scale: 1.6, count: 8, scavenger: 'beetle', seed: 's111' }),
        L('character.centipede', { x: 1180, groundY: 832, scale: 1.3, dir: -1 }),
        L('character.bird', { x: 1560, groundY: 790, scale: 1.05, dir: -1, t0: 625, t1: 634, pose: { crouch: 1.9, peck: 0.4 } })],
      overlays: [plate('scavengers arrive', 'spiders · beetles · centipedes · birds'), foot('illustrative reconstruction')] } },
  { id: 'S112', minute: 'M11', start: 38700, end: 39090, title: 'Casualties feed the local food web; worker carriers clean up the rest',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.iconList', { x: 240, y: 340, title: 'where the bodies go', items: [{ icon: 'document', label: 'scavengers eat' }, { icon: 'battery', label: 'soil recycles' }, { icon: 'coin', label: 'workers carry the rest' }] }),
        L('action.drag', { groundY: 880, scale: 1.6, dir: 1, startX: 1020, endX: 1540, t0: 645, t1: 651.5, seed: 11 })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 210, title: 'the casualties feed the ecosystem', sub: 'illustrative food-web sketch', align: 'center', size: 56 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual diagram · illustrative' })] } },
  { id: 'S113', minute: 'M11', start: 39090, end: 39390, title: 'Workers drag the dead deep underground into refuse chambers',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.root.chamber', { overscan: 1.16 }),
        L('action.carry', { groundY: 840, scale: 1.9, dir: 1, startX: 380, endX: 980, t0: 651.5, t1: 656.5, carry: { type: 'body' }, seed: 13 }),
        L('prop.refuseChamber', { x: 1320, y: 780, scale: 1.5, seed: 4 })],
      overlays: [plate('refuse chambers', 'deep underground, away from the nest'), foot('illustrative reconstruction')] } },
  { id: 'S114', minute: 'M11', start: 39390, end: 39600, title: 'Refuse chambers decompose safely away from the main colony',
    template: 'template.diagram', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.root.chamber', { overscan: 1.04 }), L('prop.refuseChamber', { x: 960, y: 560, scale: 2.2, seed: 4 }),
        L('effect.motes', { x: 660, y: 360, w: 600, h: 320, count: 12, seed: 's114' }), L('effect.bubbles', { x: 700, y: 640, w: 520, h: 260, count: 8, seed: 's114b' })],
      overlays: [OV('overlay.callout', { ax: 1080, ay: 560, x: 1220, y: 300, w: 480, h: 96, title: 'decomposition chamber' }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'illustrative cutaway' })] } },
];
