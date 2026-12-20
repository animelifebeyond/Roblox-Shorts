# Character and set options added in this repo

## Outfits (`outfit.torso.kind`)
plain, varsity, stripes, plaid, coat (original) plus:
- `hoodie` {color, trim}: pocket, drawstrings, ribbed hem
- `overalls` {color = denim, shirt}: bib, straps, gold buttons
- `graphic` {color, emblem: star|heart|bolt|smile|skull, emblemColor}
- `jacket` {color, shirt, trim}: zip jacket over a tee
- `dress` {color, trim}: bodice with waist band (add the `skirt` accessory)

## Accessories (`accessories`, up to 6 per character)
glasses {color?, shape: round|square}, sunglasses, cap {color, brim?} (use hair bald or tufts), headphones, backpack {color, strap?},
scarf {color, color2?}, cape {color, lining?}, bowtie, tie, watch, crown, topHat {color, band?}, skirt {color, color2?}

## Suburb set (`"set": "suburb"`) and looks
Looks: `DAY_SUBURB`, `GOLDEN_SUBURB` (evening), `NIGHT_SUBURB` (use `setParams: {"glow": 1}` so windows and the street lamp light up).
setParams: `clear` [[x,z,radius]] keeps tall grass away from standing spots, `trees` [[x,z,scale]], `fence` true/false, `path` null to remove the stones.
Houses face +Z at z=-26, pitch 20 wide (centres x = -30, -10, 10, 30); path leads to the house at x=10. Pavement at z=13.5, road beyond.

## Effects
`{"type":"gnome","pos":[x,0,z],"rotY":deg,"scale":0.75,"pedestal":true,"hat":"#c4262e","coat":"#2a5fb0"}`

## Collisions
`build-video.ts` prints WARNING lines when characters or the gnome stand inside each other. Keep characters at least 2.3 studs apart.

## Added later
- Hair styles: messy, afro, pigtails, mohawk, braid, buzz, topknot, fringeBob (plus the older ones).
- Legs `detail`: plain, jeans (stitching, pockets, worn knees, turned-up hem), cargo (pocket with flap), track (side stripes), slacks (crease). Every shoe now has a sole, laces and a seam.
- Crowds: palettes fire, water, town (modern clothes), cozy (village colours). Members never stand inside each other, in a walking lane, or inside this shot's characters or gnome.
  Standing members breathe, shift their weight, look around, chat in pairs (taking turns to talk and gesture) or point; `focus: [x, z]` makes the crowd turn towards a spot; `pairs` 0..1 sets how many chat; `sep` sets the spacing (default 2.9).
  Walkers keep to lanes 3.4 studs apart and loop round at the ends of the rectangle, so make the rectangle longer than the picture. `walk: 1, walkDir: 90` walks along x; `bothWays: true` alternates lane directions.
- Shot field `"ao": {"radius": 2.5, "intensity": 0.9}` turns on ambient occlusion (soft contact shadows). It is slower to render.
- `scripts/crowd_check.ts` and `scripts/vfx_smoke.ts` check a story: `npx tsx scripts/crowd_check.ts projects/<name>`.
- Set kit: `src/engine/sets/kit.ts` has textures (planks, stone blocks, cobble, plaster, roof tiles, floor tiles, stripes) and props (window, door, awning, sign, lamppost, bench, crate, barrel, planter, fence, bunting, clutter) for building one detailed set per story.
- Crowd members now wear complete outfits built by the same avatar code as the main characters (hoodies, graphic tees, jackets, overalls, dresses with skirts, jeans/cargo/track/slacks, laced shoes), all hair styles, glasses, caps, headphones, backpacks, scarves and watches, plus a few children. Between 6 and 20 outfit variants are created per crowd.
- Suburb set realism: textured asphalt and pavement, driveways with parked cars, bins, a basketball hoop, utility poles with sagging wires, a hydrant, a street sign, chalk drawings, leaves, curtains, porch lights, door wreaths and house numbers. Driveways are at x = -20 and 20 (keep the middle clear for the action). `npx tsx scripts/set_smoke.ts suburb` test-builds a set.

## Cinematic upgrade (see ENGINE_UPGRADE.md)
- Shot fields: `"dof": {"aperture": 0.00022, "maxblur": 0.011, "subject": 0}` (depth of field, sharp on the chosen actor), `"ao"` (ambient occlusion) is already on in the `CINEMA_DAY`, `CINEMA_GOLDEN`, `CINEMA_NIGHT` looks.
- Actor field `"lookAt": [x, z]`: the head turns to that ground point. Clips blend into each other; a breathing/sway layer is always on.
- New clips: nod, shakeHead, shrug, laughLoop, startle, jump, sit, turnAround, turnLeft, lookAround (rootYaw turns the whole body).
- Camera helper: `scripts/cine.py` (see its header). Demonstration scene: `projects/cinema-demo`.

## Round 3 options
- Cast `face`: `{"brows": "#7a3a14", "freckles": true, "lashes": true, "wrinkles": 0.8, "stubble": "#9a9a9e", "mole": true, "eyeColor": "#3a7a5a", "blush": 0.6}` (all optional).
- Pose tracks `L.elbow`, `R.elbow`, `L.knee`, `R.knee` (degrees; elbow bends the forearm forward, knee bends the shin back). If a clip leaves them out they follow the arm and leg automatically.
- Clips: `sitSofa`, `sitChair` (plus `sit`).
- Sets: `room` (setParams: style living|bedroom, width, depth, height, wall, floor, trim, sofa, accent, glow), `shopStreet` (names, colors, glow), `park`. Rooms: back wall z = -depth/2, window wall x = -width/2, open to +Z; use look INTERIOR_NEUTRAL and put a `lightshafts` effect at the window (pos [-width/2 + 0.3, 10, -3], dir [0.8, -0.5, 0.25]).
- Effect `lightshafts`: pos, dir, length, width, count, spread, intensity, color, dust, flicker.

## Snow Village set and orb effect
- Set `snowVillage` (snowy Japanese mountain village): setParams `lanterns` 0..1, `shoji` 0..1 (window glow), `lastGlow` 0..1 (the last yuzu glows and lights its tree), `hero` false (the last fruit is gone), `snow`. Main yuzu tree at (0,0,-6), last fruit at (0.9, 5.4, -2.7), village rule sign at (-3.8, 3.3, -1.5), houses at z = -16, paper lanterns on a line at z = 2.2.
- Effect `orb`: a glowing ball with halo and light (`pos`, `radius`, `color`, `intensity`, `light`, `halo`).
- Snow: `{"type":"embers","count":800,"centre":[0,9,2],"box":[64,22,30],"rise":-2.3,"wind":[0.5,0],"size":0.13,"hot":"#ffffff","cool":"#cfe4ff","gain":1.5}`.
- Story: `projects/yuzu-last-fruit` (30 seconds, 120 words).
