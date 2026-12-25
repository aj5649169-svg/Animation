'use strict';
// M14 [46800, 50400) = 780-840 s. Coastal horned lizard, harvester ants wiped out, too small to nourish,
// starving lizard, sugar and aphids, sap and honeydew, farming and herding aphids, milking, ladybirds,
// ecological disaster.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S137', minute: 'M14', start: 46800, end: 47220, title: 'Coastal horned lizard in chaparral; its main prey is the native harvester ant',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.chaparral', { overscan: 1.16 }),
        L('character.lizard.horned', { x: 1160, groundY: 820, scale: 2.0, dir: -1, t0: 780, t1: 787.2, seed: 5, pose: { crouch: 2.2, head: 0.14 } }),
        L('character.worker.harvester', { x: 700, groundY: 810, scale: 1.8, dir: 1, seed: 75 }),
        L('character.worker.harvester', { x: 840, groundY: 822, scale: 1.7, dir: 1, seed: 76 })],
      overlays: [plate('the coastal horned lizard', 'chaparral · specialised diet'), chip('prey: harvester ants', AMBER, { x: 1160, y: 128 }), foot('illustrative reconstruction')] } },
  { id: 'S138', minute: 'M14', start: 47220, end: 47580, title: 'Harvester ants gone: Argentine workers fill the ground the lizard needs',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.chaparral', { overscan: 1.16 }),
        L('character.lizard.horned', { x: 1180, groundY: 820, scale: 2.0, dir: -1, t0: 787.2, t1: 793, seed: 5, pose: { crouch: 1.6, head: 0.4 } }),
        L('action.group', { x: 640, groundY: 820, scale: 1.5, count: 10, rows: 2, dir: 1, seed: 's138' })],
      overlays: [plate('harvester ants are gone', 'Argentine ants took their place'), chip('native prey wiped out', AMBER, { x: 1140, y: 128 }), foot('illustrative reconstruction')] } },
  { id: 'S139', minute: 'M14', start: 47580, end: 47880, title: 'Too small and too few nutrients: Argentine worker beside the lizard snout',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.chaparral', { overscan: 1.16 }), L('character.lizard.horned', { x: 1240, groundY: 830, scale: 2.8, dir: -1, seed: 5, pose: { crouch: 1.4, head: 0.55, mouth: 0.1 } }),
        L('character.worker.argentine', { x: 640, groundY: 840, scale: 1.2, dir: 1, seed: 71 })],
      overlays: [anno('too small · too little nutrition', 'size comparison'), plate('not enough to live on', 'Argentine workers are tiny'), foot('illustrative scale')] } },
  { id: 'S140', minute: 'M14', start: 47880, end: 48180, title: 'The lizard grows weaker: lowered head, hollow flanks, no prey',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.chaparral', { overscan: 1.14 }), L('character.lizard.horned', { x: 980, groundY: 850, scale: 2.6, dir: -1, seed: 5, pose: { crouch: 0.9, head: 0.85, mouth: 0.05, ribs: 1.6 } }),
        L('effect.dust', { x: 600, y: 840, w: 760, count: 5, seed: 's140' })],
      overlays: [plate('the lizard is starving', 'no native prey left'), foot('illustrative reconstruction')] } },
  { id: 'S141', minute: 'M14', start: 48180, end: 48570, title: 'Instead the ants farm sugar: orchard leaf with an aphid colony',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.orchard.leafUnderside', { overscan: 1.16 }),
        L('prop.aphidColony', { x: 940, y: 780, scale: 1.5, seed: 3 }),
        L('action.walk', { groundY: 840, scale: 1.9, dir: 1, startX: 360, endX: 900, t0: 803, t1: 809.5, seed: 77 }),
        L('action.carry', { groundY: 800, scale: 1.7, dir: 1, startX: 1040, endX: 1620, t0: 803, t1: 809.5, carry: { type: 'dew' }, seed: 78 })],
      overlays: [plate('aphids: the sugar source', 'ants protect pests for honeydew'), foot('illustrative reconstruction')] } },
  { id: 'S142', minute: 'M14', start: 48570, end: 48870, title: 'Aphids close-up: tiny green sap-feeding insects on the leaf',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.orchard.leafUnderside', { overscan: 1.2 }), L('character.aphid', { x: 720, groundY: 800, scale: 4.2, dir: 1, seed: 11, pose: { suck: 0.6 } }),
        L('character.aphid', { x: 1160, groundY: 790, scale: 3.6, dir: -1, seed: 17, pose: { suck: 0.4 } })],
      overlays: [OV('overlay.callout', { ax: 720, ay: 560, x: 240, y: 220, w: 420, h: 90, title: 'aphid' }), anno('tiny green sap-feeders', 'on the leaf underside'), foot('illustrative reconstruction')] } },
  { id: 'S143', minute: 'M14', start: 48870, end: 49200, title: 'Aphids suck sap and excrete honeydew; a worker collects the droplet',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.orchard.leafUnderside', { overscan: 1.18 }), L('character.aphid', { x: 820, groundY: 790, scale: 4.0, dir: 1, seed: 11, pose: { suck: 1.0 } }),
        L('prop.honeydewDrop', { x: 980, y: 690, scale: 1.4 }), L('character.worker.argentine', { x: 1180, groundY: 840, scale: 2.0, dir: -1, seed: 79 })],
      overlays: [OV('overlay.callout', { ax: 980, ay: 690, x: 1200, y: 260, w: 420, h: 90, title: 'honeydew' }), plate('sap in, honeydew out', 'conceptual overlay'), foot('illustrative reconstruction')] } },
  { id: 'S144', minute: 'M14', start: 49200, end: 49590, title: 'Herding aphids onto crop plants: workers move the colony along the stem',
    template: 'template.sideView', shot: {
      camera: cam('track', { fromX: -70, toX: 70, scale: 1.06 }),
      layers: [L('set.orchard.leafUnderside', { overscan: 1.14 }),
        L('action.herd', { groundY: 800, scale: 2.0, dir: 1, startX: 420, endX: 1080, t0: 820, t1: 826.5, seed: 3 }),
        L('prop.aphidColony', { x: 1400, y: 790, scale: 1.4, seed: 5 })],
      overlays: [plate('farmed, not eaten', 'aphids herded onto crops'), foot('illustrative reconstruction')] } },
  { id: 'S145', minute: 'M14', start: 49590, end: 49890, title: 'Milking: a worker strokes an aphid for honeydew while a ladybird approaches',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.orchard.leafUnderside', { overscan: 1.18 }),
        L('action.milk', { x: 820, groundY: 820, scale: 2.3, dir: 1, seed: 5 }),
        L('prop.honeydewDrop', { x: 1000, y: 700, scale: 1.2 }),
        L('character.ladybird', { x: 1520, groundY: 830, scale: 2.2, dir: -1, seed: 7, pose: { crouch: 1.4 } })],
      overlays: [anno('milking the aphids', 'worker strokes the abdomen'), plate('honeydew on demand', 'a farmed food source'), foot('illustrative reconstruction')] } },
  { id: 'S146', minute: 'M14', start: 49890, end: 50280, title: 'Ladybirds are the aphids’ predators; workers swarm to drive them off',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.orchard.leafUnderside', { overscan: 1.14 }),
        L('character.ladybird', { x: 1180, groundY: 810, scale: 2.3, dir: -1, seed: 7, pose: { crouch: 1.1 } }),
        L('action.group', { x: 760, groundY: 820, scale: 1.9, count: 8, rows: 2, dir: 1, seed: 's146' }),
        L('effect.dust', { x: 560, y: 830, w: 700, count: 6, seed: 's146d' })],
      overlays: [chip('ladybirds: natural predators', AMBER, { x: 1080, y: 128 }), plate('the ants fight back', 'farm defenders'), foot('illustrative reconstruction')] } },
  { id: 'S147', minute: 'M14', start: 50280, end: 50400, title: 'Native food chain broken while crop pests survive protected by ants',
    template: 'template.splitCompare', shot: {
      t0: 838, t1: 840,
      left: [L('set.chaparral', { overscan: 1.02, alpha: 0.82 }), L('character.lizard.horned', { x: 480, groundY: 800, scale: 1.7, dir: 1, seed: 5, pose: { crouch: 0.8, head: 0.9, ribs: 1.4 } }),
        chip('native food chain broken', AMBER, { x: 470, y: 140, w: 560 })],
      right: [L('set.orchard.leafUnderside', { overscan: 1.02 }), L('prop.aphidColony', { x: 1420, y: 760, scale: 1.5, seed: 3 }),
        chip('crop pests protected', CYAN, { x: 1280, y: 140, w: 560 })],
      overlays: [foot('illustrative comparison')] } },
];
