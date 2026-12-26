'use strict';
// Final asset library: counted layered environments (29 set assets).
const { defineAsset } = require('../registry');
const sets = require('../../final/sets');

const S = ['t', 'variant', 'flood', 'rain', 'mood', 'backlit', 'dry', 'topdown', 'storm', 'highWater', 'mode', 'warm'];
function reg(id, name, desc, render, exampleOpts = { t: 1.2 }) {
  defineAsset({ id, type: 'set', name, description: desc, settings: S, example: `drawAsset(ctx, '${id}', exampleOpts)`, exampleOpts, render });
}
reg('f.set.backyard.dawn', 'Backyard at dawn', 'Garden-hose-height backyard: fence, hedge, leaf, pot, hose and puddle', (ctx, o) => sets.backyard(ctx, o.t ?? 0, { variant: 'dawn', rain: o.rain || 0 }));
reg('f.set.backyard.golden', 'Backyard golden hour', 'Warm low sun backyard with leaf and puddle', (ctx, o) => sets.backyard(ctx, o.t ?? 0, { variant: 'golden', rain: o.rain || 0 }));
reg('f.set.backyard.dusk', 'Backyard dusk', 'Cooler end-of-day backyard', (ctx, o) => sets.backyard(ctx, o.t ?? 0, { variant: 'dusk', rain: o.rain || 0 }));
reg('f.set.backyard.rain', 'Backyard in rain', 'Rainy backyard with wet sheen and rain streaks', (ctx, o) => sets.backyard(ctx, o.t ?? 0, { variant: 'dawn', rain: 1 }));
reg('f.set.pavement.day', 'Pavement at ant height, day', 'Cracked pavement, picket fence, hedge, sunlight and grass', (ctx, o) => sets.pavement(ctx, o.t ?? 0, { mood: 'day' }));
reg('f.set.pavement.dusk', 'Pavement at dusk', 'Dusk-lit pavement and terrain for the border sequence', (ctx, o) => sets.pavement(ctx, o.t ?? 0, { mood: 'dusk' }));
reg('f.set.pavement.backlit', 'Pavement with backlight rays', 'Backlit pavement for wide battle beats', (ctx, o) => sets.pavement(ctx, o.t ?? 0, { mood: 'day', backlit: 1 }));
reg('f.set.pavement.rain', 'Pavement in rain', 'Rain-wet pavement with streaks and sheen', (ctx, o) => sets.pavement(ctx, o.t ?? 0, { mood: 'day', rain: 0.9 }));
reg('f.set.sidewalk.day', 'Top-down sidewalk, day', 'Concrete slab with crack, grass wedges, hose and pot seen from above', (ctx, o) => sets.topdownSidewalk(ctx, o.t ?? 0, { time: 'day' }));
reg('f.set.sidewalk.dusk', 'Top-down sidewalk, dusk', 'Dusk version of the cracked sidewalk', (ctx, o) => sets.topdownSidewalk(ctx, o.t ?? 0, { time: 'dusk' }));
reg('f.set.garden.sunny', 'Sunny garden soil', 'Warm garden floor with clover, grass, crumbs and sun shafts', (ctx, o) => sets.gardenSoil(ctx, o.t ?? 0, { variant: 'sunny' }));
reg('f.set.garden.cloudy', 'Cloudy garden soil', 'Cooler garden floor under passing cloud shadows', (ctx, o) => sets.gardenSoil(ctx, o.t ?? 0, { variant: 'cloudy', cloudShadows: true }));
reg('f.set.garden.dry', 'Dry sunlit garden soil', 'Dry cracked earth, hot sun, shimmer and dry grass', (ctx, o) => sets.gardenSoil(ctx, o.t ?? 0, { variant: 'dry' }));
reg('f.set.garden.topdown', 'Top-down garden soil', 'Garden soil from above with corner foliage', (ctx, o) => sets.gardenSoil(ctx, o.t ?? 0, { topdown: true }));
reg('f.set.queenChamber', 'Underground queen chamber', 'Soil cross-section with root-lined chamber and warm glow', (ctx, o) => sets.gardenCrossSection(ctx, o.t ?? 0, { mode: 'queen' }));
reg('f.set.refuseChamber', 'Underground refuse chamber', 'Darker soil cross-section with refuse chamber and tunnels', (ctx, o) => sets.gardenCrossSection(ctx, o.t ?? 0, { mode: 'refuse' }));
reg('f.set.riverbank.low', 'Low riverbank cross-section', 'Storm sky, low river, soil bank with chambers and tunnels', (ctx, o) => sets.riverbank(ctx, o.t ?? 0, { flood: 0, rain: 0, storm: true }));
reg('f.set.riverbank.storm', 'Riverbank in rain', 'Riverbank cross-section with rain and high water', (ctx, o) => sets.riverbank(ctx, o.t ?? 0, { flood: 0.45, rain: 1, storm: true }));
reg('f.set.riverbank.flood', 'Riverbank flooding', 'Floodwater spilling over the bank and filling the soil', (ctx, o) => sets.riverbank(ctx, o.t ?? 0, { flood: 0.82, rain: 0.9, storm: true }));
reg('f.set.riverbank.spill', 'Riverbank spill', 'Floodwater sheet crossing the bank top', (ctx, o) => sets.riverbank(ctx, o.t ?? 0, { flood: 0.62, rain: 1, storm: true }));
reg('f.set.riverbank.highwater', 'Flooded riverbank', 'High water over the whole lowland', (ctx, o) => sets.riverbank(ctx, o.t ?? 0, { flood: 1, rain: 0.5, storm: true, highWater: true }));
reg('f.set.water.flood', 'Top-down flood water', 'Flood water with ripples, debris, rain rings and glints', (ctx, o) => sets.waterTopdown(ctx, o.t ?? 0, { storm: true }));
reg('f.set.chaparral', 'Chaparral in dry heat', 'Dry hills, shrubs, cracked earth and heat shimmer', (ctx, o) => sets.chaparral(ctx, o.t ?? 0, {}));
reg('f.set.orchard.leaf', 'Orchard leaf macro', 'Giant leaf surface with veins, cells and dew drops', (ctx, o) => sets.orchardLeaf(ctx, o.t ?? 0, {}));
reg('f.set.cargo.hold', 'Cargo hold interior', 'Wooden hold with planks, beams, lantern light, straw and beans', (ctx, o) => sets.cargoHold(ctx, o.t ?? 0, {}));
reg('f.set.bench.tray', 'Garden bench and field tray', 'Bench top with wooden slats and stitched field tray', (ctx, o) => sets.bench(ctx, o.t ?? 0, {}));
reg('f.set.petri.dish', 'Petri dish on garden soil', 'Top-down agar dish with rim ticks, specks and glare on garden soil', (ctx, o) => sets.petri(ctx, o.t ?? 0, {}));
reg('f.set.title.main', 'Title backdrop with leaf', 'Deep petrol title backdrop with engraved leaf, arcs and dust', (ctx, o) => sets.titleBackdrop(ctx, o.t ?? 0, { variant: 'main', showLeaf: true }));
reg('f.set.title.end', 'Title backdrop, end card', 'Clean deep petrol end-card backdrop with dust and arcs', (ctx, o) => sets.titleBackdrop(ctx, o.t ?? 0, { variant: 'end', showLeaf: false }));
