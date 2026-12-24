# Asset recipes (editable vector components)

All assets are procedurally drawn from code with seeded randomness (`makeRng(name)`), no bitmaps are
traced or imported. Design space is 1920×1080 units; native layers are cached at 3840×2160 and drawn
with `ctx.scale(2,2)`. Re-run any recipe by previewing a frame: `node src/preview.js frames --minute M01 --frames 60 --scale 0.5`.

## Ant rig — `src/rig/ant.js` (`AntRig`)
- **Anatomy (order):** gaster (banded, dorsal highlight, wear marks), petiole scale, mesosoma (three
  sclerite lobes), neck, head (heart-shaped capsule), compound eye, two elbowed antennae
  (scape + funiculus segments), two mandibles with teeth, six legs.
- **Legs:** three per side attached at mesosoma hips `HIPS = [36, 4, -34]`; two-bone IK (femur 25,
  tibia 27) to foot targets; alternating tripod gait; stance phase 62 % with feet planted at world
  positions derived from cumulative walking distance (`dist` in local ant units) so feet do not slide.
- **Pose parameters (drive joints, not a flattened sprite):** `crouch`, `lean`, `brace`, `mandible`
  (0 closed → 1 open), `headTilt`, `recoil`, `antNear/antFar {base, fun, curl}`, `carry`
  (`husk`, `egg`, `leafbit`, `sugar`, `worker`), `strideScale`, `walk`.
- **Quality LOD:** 0 = distant silhouette (basic shapes), 1 = medium (no wear/hairs), 2 = hero
  (cuticle highlights, hairs, joint sheen, wear marks).
- **Shadows:** a flattened contact shadow ellipse per worker, offset opposite the sun.
- **Fallen worker:** `drawFallenWorkerSmall` and the pose system let a worker roll upright
  (S05) instead of vanishing.

## Environment: backyard — `src/scenes/s01_backyard.js`
Cached layer: sky band, sun disc and shaft fan, hedge blobs, fence slats, lawn blades (46), terracotta
pot with rim chips, coiled hose with corrugation ridges, puddle with reflected sky, central leaf with
midrib/veins/tears/dew beads, soil crumbs, pebbles, seed husks. Animated: hero dew drop (sliding with
caustic, rim glint, refracted leaf tint), foreground blade sway, pollen motes, breathing light.
Detail families logged: fg 150 / bg 187.

## Environment: wet pavement — `src/art/pavement.js` + `src/scenes/s02_drop.js`
`buildPavement(env, cfg)` draws 16 wet slabs with bevels, 22 cracks, chips, husks, grass, paint flecks,
damp mirror streaks, distant worker line; `grassBlade` and `drawSeedHusk` are reusable. S02 adds the
puddle surface with crown splash, ripple rings, refraction wipe and the dive to ant height.
Detail families: S02 fg 265–296 / bg 327–355 depending on frame.

## Front line builders — `src/scenes/s04_battle.js`
`buildS04/S05/S06/S07` share one cached front-line layer (sun rays, fence, hedge, grass, chips, husks,
cracks, grain) and add rigs per shot: jaw-lock duel + arriving ranks (S04), fallen-worker recovery +
strike pair + recoil (S05), tracking heap with two husk carriers + 8 pairs (S06), wide 12 pairs +
two converging columns (S07). Overscan 70/36 px on S05/S06 to keep edges filled during drift.

## Top-down sidewalk — `src/scenes/s08_sidewalk.js`
Cached layer: hose coil (rings + nozzle), terracotta pot, slab with crack spine, grass wedges, leaf
with tears, dandelion, pebbles, husks, chips, ant trails, paint flecks. Dynamic: two tiny streams of
rigs (LOD 0/1) flowing along the crack, a duel pair at the seam, four swaying grass tips, label plate.
Detail families: fg 150 / bg 392.

## Maps — `src/art/maps.js`, `src/scenes/s09_maps.js`
Stylised, explicitly labelled as generalised/illustrative (not survey maps): `buildWorldMap`
(continents, rivers, ports, illustrative routes, workers, legend), `buildRegionMap` (western North
America, cities, contours, dashed routes, compass, scale bars), `buildCaliforniaMap` (state plate,
cities, roads, contour hatching), `buildCountyMap` (San Diego County plate with towns, roads, county
outline, compass, scale bars, graticule ticks), plus the animated combat-corridor overlay and the
Texas-style inset card for the Amazon note. County bbox [-117.88, -115.82, 32.32, 33.72].

## Encounter / boundary — `src/scenes/s11_encounter.js`
Reuses the front-line layer, crack spine and pebble landmark; two hero rigs at scale 2.5 with
absolute-time states (walk `50 px/s`, antenna touch, rear-back, lunge, shove, brace), support workers
arriving after 58.2 s, cyan colony-border line with ticks along the crack, label plate. Exposes a
tint-free state that continues past t = 60.0 s for M02 continuity.

## Detail logging
`DetailTracker.add(side, family, n)` in build code; `scene_details.json` reports raw counts by family
and passes only when fg ≥ 100 and bg ≥ 100 for every shot. Counts exclude particles/pixels used only
to inflate totals; only grouped, visible designed elements are tracked.
