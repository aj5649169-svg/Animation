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

function shotForFrame(frame, minute = 'M01') {
  if (minute !== 'M01') throw new Error('minute ' + minute + ' scenes are not built yet');
  return M01_SHOTS.find((s) => frame >= s.start && frame < s.end) || null;
}

class Renderer {
  constructor(minute = 'M01') {
    registerFonts();
    if (minute !== 'M01') throw new Error('minute ' + minute + ' scenes are not built yet');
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
    if (entry) summary = entry.scene.summary();
    else {
      // metadata scene builds are cheap and deterministic
      const scene = this._build(shot);
      summary = scene.summary();
      if (!this.scenes.has(shot.id)) this.scenes.delete(shot.id);
    }
    return summary;
  }
  allDetails() {
    return M01_SHOTS.map((shot) => ({
      shotId: shot.id, startFrame: shot.start, endFrame: shot.end,
      start: +(shot.start / FPS).toFixed(3), end: +(shot.end / FPS).toFixed(3),
      title: shot.title, cues: shot.cues, details: this.summaryForShot(shot),
    }));
  }
}

module.exports = { FPS, TOTAL_FRAMES, MINUTES, M01_SHOTS, shotForFrame, Renderer };
