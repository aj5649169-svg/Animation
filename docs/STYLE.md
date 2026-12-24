# Original art direction — traits written in words

No DEBUNKER video, thumbnail, frame or layout was fetched, watched, traced or sampled for this
production. The traits below were defined in words from the production brief and the supplied
palette study (`02 - Ant Wars - Visual Direction.png`, viewed only as colour/mood reference), and
every shot, asset, pose and diagram is newly designed in code (`src/art`, `src/rig`, `src/scenes`).

## Look
- **A field notebook coming alive at ant height.** Layered flat vector planes with paper grain, matte
  drop shadows (no glossy plastic, no neon), engraved hairline contours and quiet warm light.
- **Palette (locked):** dark petrol `#0D2930` for shade, clay `#BD5933`, warm parchment `#F5DFAC`,
  leaf green `#658461`, gold `#FFBC53` for light. Muted supporting tints are mixed only from these
  five (`src/art/palette.js`). Cyan `#4FD8D8` and amber `#FFB020` appear only as explanatory overlays
  (leader lines, contact ring, colony-border line) — never as decorative colour or team colours.
- **Both sides of every fight share one species anatomy** (Argentine ant, *Linepithema humile*):
  matte dark-brown cuticle, lighter clay joints, six legs, elbowed antennae, single petiole scale,
  rounded gaster with faint banding and tiny wear marks so returning workers stay recognisable.
- **Light:** one warm low sun per exterior location, from the upper right in the backyard and front
  line; raking shafts through fence slats; soft caustic under the dew drop; cool petrol shadow.
- **Composition:** a clean focus area (the action) framed by grouped, low-contrast detail families
  (pebbles, husks, chips, grass, veins, cracks, map strokes) around cluttered silhouettes.
- **Line weight:** 1.5–3 px design units for engraved detail at 1920×1080 design coordinates
  (rendered natively by 2× scale = 3–6 px at 3840×2160); hero outlines 5–7 design px.
- **Motion rhythm:** slow push-ins (3–12 % over a shot), hard cuts for argument beats, continuous
  absolute-time motion inside shots; walking in tripod gait with planted feet; antennae lead every
  contact — touch, hold, recoil or aggression.
- **Labels:** rare in-scene plates, dark petrol on parchment or parchment on petrol, gold hairline
  border, cyan only for the explanatory leader; EB Garamond for titles, Inter for functional callouts;
  placed inside a 5 % safe margin and never over a face or the action; sized for phone legibility
  (48 px callout titles at 1920 design width).

## Typography
- `EB Garamond` (OFL) — map titles, editorial display words, italic subtitles.
- `Inter` (OFL) — label plates and small functional text.
- Fonts in `assets/fonts/` with their OFL licence files.

## Motif link
- The crack in the concrete becomes the front line, the corridor on the county map, and then the
  colony border drawn in cyan along the same crack at ant height (M01 S08 → S10/S11 → S12; continues
  in later minutes as the brief's link motif).
