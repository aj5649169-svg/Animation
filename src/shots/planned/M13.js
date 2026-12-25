'use strict';
// M13 [43200, 46800) = 720-780 s. Shared weakness; a hypothetical pathogen; no natural firewall;
// sharing food and grooming; theoretical collapse in months; strength as flaw; collateral damage;
// native ants eradicated; ripple effects; the coastal horned lizard introduced.
const { CYAN, AMBER, L, OV, cam, plate, chip, foot, anno } = require('./_helpers');

module.exports = [
  { id: 'S126', minute: 'M13', start: 43200, end: 43560, title: 'Every clone shares the same weakness: one target reticle over the global network',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('map.world', { overscan: 1.12 })],
      overlays: [OV('overlay.targetRing', { x: 960, y: 470, r: 150 }), plate('one shared weakness', 'near-identical clones'), foot('illustrative map · conceptual')] } },
  { id: 'S127', minute: 'M13', start: 43560, end: 43920, title: 'A hypothetical pathogen evolves past the colony defences; conceptual fungus overlay',
    template: 'template.closeUp', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('set.pavement.frontLine', { overscan: 1.16 }), L('character.worker.argentine', { x: 760, groundY: 800, scale: 2.6, dir: 1, seed: 71 }),
        L('character.fungus', { x: 1200, groundY: 800, scale: 2.8, seed: 11 }),
        L('effect.driftParticles', { x: 620, y: 300, w: 920, h: 420, count: 16, color: AMBER, label: 'spores (conceptual)' })],
      overlays: [anno('hypothetical pathogen', 'conceptual · no outbreak described'), plate('a pathogen', 'could evolve to bypass defences', { w: 660 }), OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'hypothetical scenario · conceptual overlay' })] } },
  { id: 'S128', minute: 'M13', start: 43920, end: 44220, title: 'Nothing stops it: the hypothetical spread crosses the whole network unchecked',
    template: 'template.mapPlate', shot: {
      camera: cam('pull', { from: 1.08, to: 1.0 }),
      layers: [L('map.world', { overscan: 1.16 })],
      overlays: [OV('overlay.scentPattern', { x: 600, y: 340, r: 150, color: AMBER, label: 'hypothetical' }), OV('overlay.scentPattern', { x: 1300, y: 660, r: 170, color: AMBER, label: 'hypothetical' }),
        plate('no natural firewall', 'theoretical spread · not a prediction'), foot('hypothetical scenario · illustrative map')] } },
  { id: 'S129', minute: 'M13', start: 44220, end: 44610, title: 'Ants share food, groom each other and move freely between nests: contagion pathway',
    template: 'template.diagram', shot: {
      camera: cam('handheldDrift', { scale: 1.03 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }),
        OV('overlay.iconList', { x: 220, y: 360, title: 'contact pathways', items: [{ icon: 'document', label: 'shared food' }, { icon: 'battery', label: 'mutual grooming' }, { icon: 'coin', label: 'free movement between nests' }] }),
        L('action.meet', { x: 1340, groundY: 800, scale: 1.9, t0: 737, t1: 743.6, pass: true, seed: 81 })],
      overlays: [OV('overlay.supplyLine', { x: 980, y: 880, w: 760, h: 80, progressFrom: true }), OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'conceptual pathway' })] } },
  { id: 'S130', minute: 'M13', start: 44610, end: 44940, title: 'A theoretical collapse in months: timeline marker with explicit scenario framing',
    template: 'template.diagram', shot: {
      camera: cam('push', { from: 1.0, to: 1.04 }),
      layers: [L('set.title.backdrop', { overscan: 1.06 }), OV('overlay.timeline', { x: 220, y: 560, w: 1480, ticks: ['month 1', 'month 3', 'month 6', 'month 9'], progressFrom: true, label: 'theoretical timeline' })],
      overlays: [OV('overlay.titleCard', { x: 960, y: 240, title: 'a theoretical collapse in months', sub: 'hypothetical scenario · not a prediction', align: 'center', size: 58 }),
        OV('overlay.illustrativeTag', { x: 96, y: 1004, text: 'speculative scenario · not observed' })] } },
  { id: 'S131', minute: 'M13', start: 44940, end: 45270, title: 'Strongest trait becomes the fatal flaw: barcode versus shield comparison',
    template: 'template.splitCompare', shot: {
      t0: 749, t1: 754.5,
      left: [L('set.title.backdrop', { overscan: 1.02 }), OV('overlay.barcode', { x: 150, y: 360, w: 640, h: 130, pattern: 'main', label: 'one barcode' }),
        OV('overlay.chartBars', { x: 150, y: 540, w: 620, h: 220, bars: [{ label: 'cooperation', value: 0.95, accent: CYAN }], max: 1, title: 'strength' })],
      right: [L('set.title.backdrop', { overscan: 1.02 }), OV('overlay.chartBars', { x: 1130, y: 360, w: 620, h: 220, bars: [{ label: 'diversity', value: 0.05, accent: AMBER }], max: 1, title: 'flaw' }),
        OV('overlay.meter', { x: 1130, y: 700, w: 620, h: 40, value: 0.05, label: 'genetic diversity', valueText: 'near zero', fill: AMBER })],
      overlays: [plate('greatest strength = greatest flaw', 'illustrative comparison'), foot('conceptual comparison')] } },
  { id: 'S132', minute: 'M13', start: 45270, end: 45630, title: 'While no super-fungus appears, the ants keep causing damage across habitats',
    template: 'template.sideView', shot: {
      camera: cam('track', { fromX: -60, toX: 60, scale: 1.06 }),
      layers: [L('set.chaparral', { overscan: 1.14 }), L('action.swarm', { x: 960, groundY: 800, scale: 1.5, count: 34, rows: 3, dust: true, seed: 's132' })],
      overlays: [plate('meanwhile, no super-fungus', 'the ants keep spreading'), foot('hypothetical framing · illustrative scene')] } },
  { id: 'S133', minute: 'M13', start: 45630, end: 45960, title: 'Collateral damage: the spread overruns native ground and native workers retreat',
    template: 'template.sideView', shot: {
      camera: cam('pan', { fromX: 70, toX: -70, scale: 1.07 }),
      layers: [L('set.garden.dry', { overscan: 1.14 }),
        L('action.swarm', { x: 1180, groundY: 800, scale: 1.55, count: 26, rows: 3, dir: 1, seed: 's133' }),
        L('character.worker.native', { x: 520, groundY: 800, scale: 2.1, dir: -1, seed: 73, pose: { crouch: 3.0, lean: 0.24 } })],
      overlays: [chip('collateral damage', AMBER, { x: 1140, y: 128 }), plate('native ground overrun', 'illustrative reconstruction'), foot('illustrative reconstruction')] } },
  { id: 'S134', minute: 'M13', start: 45960, end: 46260, title: 'In a new area Argentine ants displace native ant species',
    template: 'template.topDown', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.garden.calm', { overscan: 1.12 }), L('action.frontLine', { x: 960, groundY: 620, scale: 1.5, perSide: 4, rows: 3, line: true, accent: 'amber', seed: 85 }),
        L('character.worker.native', { x: 560, groundY: 840, scale: 1.5, dir: -1, seed: 74, pose: { crouch: 2.2, lean: 0.3 } }),
        L('effect.dust', { x: 300, y: 640, w: 1320, count: 8, seed: 's134' })],
      overlays: [plate('native ants disappear', 'a new area is taken over'), OV('overlay.barcode', { x: 420, y: 900, w: 1080, h: 76, pattern: 'shifted', label: 'new front' }), foot('illustrative reconstruction')] } },
  { id: 'S135', minute: 'M13', start: 46260, end: 46530, title: 'Massive ripple effects: concentric rings spread out from the invaded patch',
    template: 'template.mapPlate', shot: {
      camera: cam('push', { from: 1.0, to: 1.06 }),
      layers: [L('map.region', { overscan: 1.12 })],
      overlays: [OV('overlay.scentPattern', { x: 960, y: 500, r: 190, color: AMBER, label: 'ripple effects' }), OV('overlay.scentPattern', { x: 960, y: 500, r: 300, color: CYAN, label: '' }),
        plate('massive ripple effects', 'illustrative diagram'), foot('illustrative diagram')] } },
  { id: 'S136', minute: 'M13', start: 46530, end: 46800, title: 'The ripple reaches chaparral specialists: native harvester workers on dry ground',
    template: 'template.sideView', shot: {
      camera: cam('push', { from: 1.0, to: 1.05 }),
      layers: [L('set.chaparral', { overscan: 1.16 }),
        L('character.worker.harvester', { x: 760, groundY: 810, scale: 1.9, dir: 1, seed: 75 }),
        L('character.worker.harvester', { x: 980, groundY: 822, scale: 1.8, dir: 1, seed: 76 })],
      overlays: [plate('next in the ripple', 'chaparral specialists'), foot('illustrative reconstruction')] } },
];
