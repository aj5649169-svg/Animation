'use strict';
// M01 shot registry. Range [0,3600) frames at 60 fps. Absolute time = frame / 60.
const { createCanvas } = require('@napi-rs/canvas');
const { registerFonts } = require('../engine/draw');
const { DetailTracker } = require('../engine/detail');

const FPS = 60;
const TOTAL_FRAMES = 56772; // 946.2 s * 60
const MINUTES = {
  M01: { start: 0, end: 3600 },
  M02: { start: 3600, end: 7200 },
  M03: { start: 7200, end: 10800 },
  M04: { start: 10800, end: 14400 },
  M05: { start: 14400, end: 18000 },
  M06: { start: 18000, end: 21600 },
  M07: { start: 21600, end: 25200 },
  M08: { start: 25200, end: 28800 },
  M09: { start: 28800, end: 32400 },
  M10: { start: 32400, end: 36000 },
  M11: { start: 36000, end: 39600 },
  M12: { start: 39600, end: 43200 },
  M13: { start: 43200, end: 46800 },
  M14: { start: 46800, end: 50400 },
  M15: { start: 50400, end: 54000 },
  M16: { start: 54000, end: 56772 },
};

// M01 shots: zero-based, end-exclusive frame ranges.
const M01_SHOTS = [
  { id: 'S01', start: 0, end: 345, title: 'Backyard at hose height: dew drop slides down the blade',
    cues: '"Picture this... backyard. The grass is still. The neighborhood is quiet."', scene: 's01_backyard' },
  { id: 'S02', start: 345, end: 675, title: 'Drop falls, breaks the puddle surface, view sinks to ant height: two worker files under the viewer',
    cues: '"...perfectly peaceful. But right beneath your feet, there is"', scene: 's02_drop' },
  { id: 'S03', start: 675, end: 990, title: 'First clash on the pavement, then world map with illustrative spread routes',
    cues: '"a war going on. This is a global conflict spanning every single continent on Earth."', scene: 's03_worldmap' },
  { id: 'S04', start: 990, end: 1140, title: 'Ant-height fight: mandibles lock, nobody backs down',
    cues: '"There are no peace treaties."', scene: 's04_battle' },
  { id: 'S05', start: 1140, end: 1345, title: 'A fallen worker rights itself and walks back into the fight',
    cues: '"There are no surrenders. There is only absolute,"', scene: 's04_battle' },
  { id: 'S06', start: 1345, end: 1800, title: 'Tracking along the front line: fighting pairs, carriers adding to the body heap',
    cues: '"unyielding extermination. Millions of bodies are piled up every single day with absolutely zero hesitation."', scene: 's04_battle' },
  { id: 'S07', start: 1800, end: 1975, title: 'Wide backlit front line with converging columns',
    cues: '"It is a true world war."', scene: 's04_battle' },
  { id: 'S08', start: 1975, end: 2250, title: 'Top-down suburban sidewalk: two tiny streams at the crack; scale label',
    cues: '"But entirely by ants."', scene: 's08_sidewalk' },
  { id: 'S09', start: 2250, end: 2755, title: 'Western North America map; Amazon inset recedes; California focus',
    cues: '"To actually understand the scale... where the fighting is the heaviest. And you don\'t have to go to some remote jungle in the Amazon to find it."', scene: 's09_maps' },
  { id: 'S10', start: 2755, end: 3090, title: 'California plate -> San Diego County plate; combat-zone corridor draws on',
    cues: '"You just have to go to California. In San Diego County alone, there are massive combat zones"', scene: 's09_maps' },
  { id: 'S11', start: 3090, end: 3420, title: 'County corridor zooms in, then cuts to two workers approaching on the crack',
    cues: '"stretching for miles. We are talking about a few bugs bumping into each other on the sidewalk and"', scene: 's11_encounter' },
  { id: 'S12', start: 3420, end: 3600, title: 'Antennae touch; mandibles open, legs brace; colony-border line draws along the crack (continues into M02)',
    cues: '"getting aggressive. These are actual defined borders."', scene: 's11_encounter' },
];


// M02 shots [3600, 7200) 60-120 s.
const M02_SHOTS = [
  { id: 'S13', start: 3600, end: 3705, title: 'Colony border encounter holds (continues M01 S12): braced hero pair; camera keeps pushing in',
    cues: '"getting aggressive. These are actual defined borders."', scene: 's11_encounter' },
  { id: 'S14', start: 3705, end: 4110, title: 'Territory block map: camera pulls out from crack; illustrative front line draws across the blocks with mile ticks and scale bar',
    cues: '"You\'d find a literal front line that stretches over 30 miles long."', scene: 'm02_map' },
  { id: 'S15', start: 4110, end: 4440, title: 'Two columns march in from both sides of the dashed invisible line and brace; "one side: one army" / "the other side: the enemy"',
    cues: '"On one side of this invisible line is one army, and on the other side is the enemy. And right in the middle is a permanent"', scene: 'm02_side' },
  { id: 'S16', start: 4440, end: 4860, title: 'No man\'s land: strip between dashed fronts; fallen workers accumulate as walkers advance from both sides, topple and stay',
    cues: '"no man\'s land, where millions of soldiers are sent to die. And they really do die."', scene: 'm02_side' },
  { id: 'S17', start: 4860, end: 5460, title: 'Survey transect diagram: sweep beam over quadrats and pegs; estimate counter rolls to ~30,000,000 workers a year (estimate badge)',
    cues: '"Researchers who have studied these specific Californian borders estimate that roughly 30 million casualties occur along this single front line every year."', scene: 'm02_map' },
  { id: 'S18', start: 5460, end: 5580, title: 'Locked wide: foragers approach the border marker, tap antennae and hold; light shifts morning to evening, the line stays put',
    cues: '"But the weirdest part about this specific battleground is that the borders never actually move."', scene: 'm02_side' },
  { id: 'S19', start: 5580, end: 6138, title: 'Generic war map: amber push arrow advances the jagged front; territory tiles flip to amber; "in most wars: the line moves", "and takes territory"',
    cues: '"Usually in a war, one side eventually gains the upper hand, pushes the line forward, and takes territory. But here,"', scene: 'm02_map' },
  { id: 'S20', start: 6138, end: 6330, title: '"but here,": two arrows drive in from both sides and clash at the border in pulses; workers brace; the line does not give',
    cues: '"But here, the combat is so evenly matched"', scene: 'm02_side' },
  { id: 'S21', start: 6330, end: 6828, title: 'Endless reinforcements arrive in a steady stream from both sides and brace on the same line; year ticks fill a timeline; "permanent stalemate"',
    cues: '"and the reinforcements are so endless, that the front line has remained in the exact same place for years. It\'s a permanent stalemate."', scene: 'm02_side' },
  { id: 'S22', start: 6828, end: 7200, title: 'Meat grinder: old pile plus fresh waves walk in and fall at the line; light shifts yesterday to today; "the line has not moved"',
    cues: '"Millions of bodies are thrown into the meat grinder daily, just to keep the border exactly where it was yesterday."', scene: 'm02_side' },
];

// M03 shots [7200, 10800) 120-180 s.
const M03_SHOTS = [
  { id: 'S23', start: 7200, end: 7380, title: 'Calm garden soil: one ordinary worker walks alone in warm light; drifting pollen',
    cues: '"Obviously, normal insects don\'t operate like this."', scene: 'm03_scenes' },
  { id: 'S24', start: 7380, end: 7680, title: 'Two ordinary workers walk in, tussle over a dead caterpillar, one drags it away and the other follows',
    cues: '"If a normal ant colony runs into another ant colony, they might fight over a dead caterpillar."', scene: 'm03_scenes' },
  { id: 'S25', start: 7680, end: 8040, title: 'Two nest mounds far apart, a small scuffle between neighbours; measuring tape draws across and is struck through: not a 30-mile border',
    cues: '"But they aren\'t establishing 30 mile militarized borders."', scene: 'm03_scenes' },
  { id: 'S26', start: 8040, end: 8220, title: 'Species card: ant specimen in spotlight; THE COMBATANTS IN THIS ENDLESS WAR / the Argentine ant / Linepithema humile',
    cues: '"The combatants in this endless war are a species called the Argentine ant."', scene: 'm03_scenes' },
  { id: 'S27', start: 8220, end: 8520, title: 'Illustrative South America map: Paraná River draws on through the hatched drainage basin; origin and flood-prone lowlands labels',
    cues: '"Originally, these ants were only found around the Paraná River drainage basin in South America."', scene: 'm03_scenes' },
  { id: 'S28', start: 8520, end: 8760, title: 'Storm over the riverbank: rain, river rises over the bank edge, chamber workers stir in the soil cross-section',
    cues: '"The environment there is incredibly harsh and prone to severe flooding."', scene: 'm03_scenes' },
  { id: 'S29', start: 8760, end: 9120, title: 'Same bank: floodwater climbs and submerges the nest chambers; workers climb up through the soil, bubbles rise',
    cues: '"For an ant colony living in the dirt, a massive flood means, well, you\'re probably all gonna die."', scene: 'm03_scenes' },
  { id: 'S30', start: 9120, end: 9360, title: 'High water: a bobbing FOR SALE sign stands in the flood, bubbles from the drowned mound, workers cling to the last grass tips',
    cues: '"It\'s not exactly great for real estate."', scene: 'm03_scenes' },
  { id: 'S31', start: 9360, end: 9540, title: 'Petrol beat: ant specimen rim-lit in amber beside TO SURVIVE / they had to adapt; underline draws on',
    cues: '"So, to survive, the Argentine ants had to adapt."', scene: 'm03_scenes' },
  { id: 'S32', start: 9540, end: 9900, title: 'Two ordinary nest mounds: workers rush in, a hero pair locks mandibles, one is killed and falls',
    cues: '"Instead of acting like normal ants, which are highly territorial and will instantly kill any ant from a neighboring nest,"', scene: 'm03_scenes' },
  { id: 'S33', start: 9900, end: 10260, title: 'Low river: two Argentine workers walk in, tap antennae and stay together; rain starts, water rises, a small living cluster forms',
    cues: '"the Argentine ants learned to cooperate. When the floodwaters rose,"', scene: 'm03_scenes' },
  { id: 'S34', start: 10260, end: 10800, title: 'Top-down flood: two clusters of linked workers drift together and merge into one floating raft; three queens walk into the protected centre (continues into M04)',
    cues: '"different colonies would actually merge together to build floating rafts out of their own bodies, saving the queens and ensuring the survival of the species. Which is both incredibly genius and"', scene: 'm03_scenes' },
];
const SHOTS_BY_MINUTE = { M01: M01_SHOTS, M02: M02_SHOTS, M03: M03_SHOTS };
function shotsForMinute(minute) {
  const s = SHOTS_BY_MINUTE[minute];
  if (!s) throw new Error('minute ' + minute + ' scenes are not built yet');
  return s;
}

function shotForFrame(frame, minute = 'M01') {
  return shotsForMinute(minute).find((s) => frame >= s.start && frame < s.end) || null;
}

function sceneSummary(scene) {
  if (typeof scene.summary === 'function') return scene.summary();
  if (scene.tracker && typeof scene.tracker.summary === 'function') return scene.tracker.summary();
  throw new Error('scene has no detail tracker summary');
}

function buildEnv(tracker) {
  // scenes that build their own DetailTracker receive it through env; those that build a
  // tracker internally accept the same shape.
  return { createCanvas, tracker, trackerOverride: tracker };
}

class Renderer {
  constructor(minute = 'M01') {
    registerFonts();
    shotsForMinute(minute);
    this.minute = minute;
    this.scenes = new Map(); // shot id -> { module, scene, shot }
    this.detailsDone = new Map();
    this.buildCount = 0;
  }
  _build(shot) {
    const mod = require('../scenes/' + shot.scene);
    let scene;
    switch (shot.scene + ':' + shot.id) {
      case 's01_backyard:S01':
        scene = mod.build({ createCanvas, tracker: new DetailTracker('S01-backyard') });
        break;
      case 's02_drop:S02':
        scene = mod.build({ createCanvas, tracker: new DetailTracker('S02-drop-reveal'), startTime: shot.start / FPS });
        break;
      case 's03_worldmap:S03':
        scene = mod.build({ createCanvas, tracker: new DetailTracker('S03-clash-worldmap') });
        break;
      case 's04_battle:S04': scene = mod.buildS04(); break;
      case 's04_battle:S05': scene = mod.buildS05(); break;
      case 's04_battle:S06': scene = mod.buildS06(); break;
      case 's04_battle:S07': scene = mod.buildS07(); break;
      case 's08_sidewalk:S08': scene = mod.build({ createCanvas, tracker: new DetailTracker('S08-sidewalk') }); break;
      case 's09_maps:S09': scene = mod.buildS09(); break;
      case 's09_maps:S10': scene = mod.buildS10(); break;
      case 's11_encounter:S11': scene = mod.build(53.45); break;
      case 's11_encounter:S12': scene = mod.build(53.45); break;
      case 's11_encounter:S13': scene = mod.build(53.45); break;
      case 'm02_map:S14': scene = mod.buildS14(buildEnv(new DetailTracker('S14-territory'))); break;
      case 'm02_map:S17': scene = mod.buildS17(buildEnv(new DetailTracker('S17-survey'))); break;
      case 'm02_map:S19': scene = mod.buildS19(buildEnv(new DetailTracker('S19-warmap'))); break;
      case 'm02_side:S15': scene = mod.buildS15(buildEnv(new DetailTracker('S15-two-sides'))); break;
      case 'm02_side:S16': scene = mod.buildS16(buildEnv(new DetailTracker('S16-nomansland'))); break;
      case 'm02_side:S18': scene = mod.buildS18(buildEnv(new DetailTracker('S18-unmoved-border'))); break;
      case 'm02_side:S20': scene = mod.buildBorderHold(buildEnv(new DetailTracker('S20-collide')), 'S20', { t0: 102.3, t1: 105.5 }); break;
      case 'm02_side:S21': scene = mod.buildS21(buildEnv(new DetailTracker('S21-stalemate'))); break;
      case 'm02_side:S22': scene = mod.buildS22(buildEnv(new DetailTracker('S22-meatgrinder'))); break;
      case 'm03_scenes:S23': scene = mod.buildS23(buildEnv(new DetailTracker('S23-ordinary-ant'))); break;
      case 'm03_scenes:S24': scene = mod.buildS24(buildEnv(new DetailTracker('S24-caterpillar'))); break;
      case 'm03_scenes:S25': scene = mod.buildS25(buildEnv(new DetailTracker('S25-local-quarrel'))); break;
      case 'm03_scenes:S26': scene = mod.buildS26(buildEnv(new DetailTracker('S26-argentine-ant'))); break;
      case 'm03_scenes:S27': scene = mod.buildS27(buildEnv(new DetailTracker('S27-parana-basin'))); break;
      case 'm03_scenes:S28': scene = mod.buildS28(buildEnv(new DetailTracker('S28-storm-bank'))); break;
      case 'm03_scenes:S29': scene = mod.buildS29(buildEnv(new DetailTracker('S29-flood-nest'))); break;
      case 'm03_scenes:S30': scene = mod.buildS30(buildEnv(new DetailTracker('S30-real-estate'))); break;
      case 'm03_scenes:S31': scene = mod.buildS31(buildEnv(new DetailTracker('S31-adapt'))); break;
      case 'm03_scenes:S32': scene = mod.buildS32(buildEnv(new DetailTracker('S32-normal-fight'))); break;
      case 'm03_scenes:S33': scene = mod.buildS33(buildEnv(new DetailTracker('S33-cooperate'))); break;
      case 'm03_scenes:S34': scene = mod.buildS34(buildEnv(new DetailTracker('S34-living-raft'))); break;
      default: throw new Error('no builder for ' + shot.scene + ':' + shot.id);
    }
    this.buildCount++;
    return scene;
  }
  ensure(shot) {
    const cur = this.scenes.get(shot.id);
    if (cur) return cur.scene;
    // bounding memory: keep only the active shot plus its immediate neighbour
    for (const [id, entry] of this.scenes) {
      if (Math.abs(entry.shot.start - shot.start) >= 3600) this.scenes.delete(id);
    }
    // release older shots before building the next one
    for (const [id, entry] of [...this.scenes]) {
      if (entry.shot.end <= shot.start) this.scenes.delete(id);
    }
    const scene = this._build(shot);
    this.scenes.set(shot.id, { shot, scene });
    return scene;
  }
  draw(ctx, frame) {
    const shot = shotForFrame(frame, this.minute);
    if (!shot) throw new Error('frame out of range: ' + frame);
    const scene = this.ensure(shot);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.scale(2, 2); // 3840x2160 canvas, design space 1920x1080, vectors rendered at native pixels
    scene.draw(ctx, frame / FPS, frame);
    ctx.restore();
  }
  summaryForShot(shot) {
    // build fresh lightweight metadata if the shot was already released
    const entry = this.scenes.get(shot.id);
    let summary;
    if (entry) summary = sceneSummary(entry.scene);
    else {
      // metadata scene builds are cheap and deterministic
      const scene = this._build(shot);
      summary = sceneSummary(scene);
    }
    return summary;
  }
  allDetails() {
    return shotsForMinute(this.minute).map((shot) => ({
      shotId: shot.id, startFrame: shot.start, endFrame: shot.end,
      start: +(shot.start / FPS).toFixed(3), end: +(shot.end / FPS).toFixed(3),
      title: shot.title, cues: shot.cues, details: this.summaryForShot(shot),
    }));
  }
}

module.exports = { FPS, TOTAL_FRAMES, MINUTES, M01_SHOTS, M02_SHOTS, M03_SHOTS, SHOTS_BY_MINUTE, shotsForMinute, shotForFrame, Renderer };
