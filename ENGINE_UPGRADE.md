# Engine upgrade: analysis, plan and status

## 1. What the engine is (analysed before changing anything)
- **Technology:** TypeScript, three.js scene graph, rendered frame by frame by Remotion in headless Chrome (WebGL through SwiftShader on GitHub's CPU machines). Output is H.264 video, 9:16.
- **Rendering path** (`src/engine/post/pipeline.ts`): HDR render target with 4x MSAA, optional GTAO ambient occlusion, bloom, tone mapping, colour grade, vignette. Shadows: one directional light, 4096 px PCF-soft map. Fog, procedural sky with clouds, hemisphere fill.
- **Characters** (`avatar/`): rigged blocky avatar (hips, shoulders, head, rigid limbs like Roblox R6), outfits drawn as canvas textures, hair/face builders, accessories, procedural pose clips sampled as pure functions of the frame (so any frame can be rendered on any machine).
- **Environments** (`sets/`): procedural three.js sets registered by name, with looks (lighting/sky/post presets) chosen per shot. Effects (`vfx/`): flames, embers, rain, steam, props, gnome. Crowds (`avatar/crowd.ts`), cameras (`camera/eval.ts`: keyed positions, spherical interpolation, shake, roll, automatic motion blur from camera speed).
- **Limits that cannot be removed without a different renderer:** no real global illumination, no screen-space reflections, no hand-modelled assets or skeletal skinning (characters are rigid blocky parts, which is also true of Roblox R6), CPU-only rendering on GitHub, no image-based lighting from photos.

## 2. Gap against the reference video (frames studied: gnome lawn, craftsman street, bathroom, close-ups)
| Reference | Engine before this round | Now |
|---|---|---|
| Soft rounded part edges, soft shading | hard cubes | bevelled parts (`avatar/rounded.ts`), keeps every texture aligned |
| Layered chunky hair with volume | single-piece hair | 8 new styles (messy, afro, pigtails, mohawk, braid, topknot, bob...) |
| Rich clothing detail, accessories | flat colours | hoodies, jackets, overalls, dresses, graphic tees, 13 accessories, jeans/cargo/track/slacks, laced shoes |
| Leafy trees, hedges, bushes | blobby low-poly spheres | leaf-card foliage (hundreds of cards per tree, lit top to bottom), clipped hedges, shrubs |
| Grass with tall bent blades, daisies on stems | spikes and flat discs | fine blades, textured petal daisies with stems, patchy lawn colour |
| Wooded hills and hazy distance | flat grey sphere | grassy hills with ~900 tree blobs, fog |
| Streets with cars, poles, bins, signs | bare | textured asphalt/pavement (with relief), driveways, cars, poles with wires, hoop, hydrant, sign, chalk art |
| Surface relief on brick, siding, roof | flat colour | bump-mapped brick, siding, shingles, road, lawn |
| Depth of field, soft atmosphere | none | depth-of-field pass (follows the chosen character), ambient occlusion in the CINEMA looks |
| Natural background people | coloured blocks | full outfits, 26 hair styles, accessories, children, idle/chat/point behaviour, never overlapping |
| Cinematic camera work | hand-written keys | `scripts/cine.py`: establish, wide, medium, close-up, extreme close-up, low angle, over-the-shoulder, two-shot, track, orbit, push/pull, whip, handheld; automatic framing for 9:16 |
| Natural acting | clips snap between poses | 3-frame blending between clips, always-on breathing/weight-shift/head drift, `lookAt`, new clips: nod, shakeHead, shrug, laughLoop, startle, jump, sit, turnAround, turnLeft, lookAround |

## 3. Tests that exist now
- `npx tsx scripts/build-video.ts projects/<name>` : validates the story, prints collision warnings.
- `npx tsx scripts/vfx_smoke.ts projects/<name>` : builds every effect once.
- `npx tsx scripts/crowd_check.ts [projects/<name>]` : crowds never closer than 2.2 studs over 20 seconds of motion.
- `npx tsx scripts/set_smoke.ts suburb` : builds a set and reports meshes and triangles (about 100k for the suburb).
- Preview workflow renders real pictures of every shot (see README).

## 4. Known weaknesses (honest list)
- Nothing here has been compared to a render by me; only your Preview pictures can show me the real result, so each round needs one.
- Depth of field and ambient occlusion are new to the CPU renderer and slower; the first run may be slow or may need a fix.
- Characters are still rigid-limbed (no bending knees/elbows); sitting is Roblox-R6 style.
- Face detail is still the drawn-face set (no wrinkles or per-person brows).
- Leaf cards do not receive ambient occlusion (they are skipped on purpose to avoid dark halos).
- Interiors (kitchen, courtyard) have not had the realism pass the suburb has.

## 5. Next upgrades, by expected visual gain
1. Interior set kit pass (rooms, furniture, window light).
2. Face upgrade: eyebrows, freckles, wrinkles, more mouths.
3. Gnome and prop detail (lantern, boots, stone with moss).
4. More set types built from the kit: shop street, park, playground, school corridor, bedroom.
5. Soft light shafts and dust motes for windows and trees.

## 6. Round 2 (from the first preview sheets)
Seen in the pictures and fixed: camera helper now scales framing to the subject (gnome gets its own eye height), mediums can be taken from a side angle, a new `establish_along` neighbourhood view replaces the empty far shot, depth of field can be focused on a point (`Cine.dof_at`) so it works on props, grass blades are finer and a dense short turf layer covers the action area, roofs are lighter with white fascia boards.
Still open: faces, interiors, light shafts, a stronger contact shadow under characters.

## 7. Round 3: the weakness list
| Weakness | Fix |
|---|---|
| Rigid limbs | arms and legs are now two segments with elbows and knees; every pose gets automatic bending (forearms trail the swing, back-swung and seated legs fold); `L.elbow`, `R.elbow`, `L.knee`, `R.knee` can be keyed in clips; sitting folds the knees; crowds bend too |
| Plain faces | per-character face details in the cast file: `face: {brows, freckles, lashes, wrinkles 0..1, stubble, mole, eyeColor, blush}`; crowd members get random ones |
| No light shafts | `{"type": "lightshafts", ...}` effect: crossed soft beams with drifting dust motes (see the header in `vfx/index.ts`) |
| Soft shadow under characters | every character now has a wide soft shadow plus a tight dark core under the feet |
| Interiors not realistic | new `room` set (living room or bedroom: window with sky view, curtains, sofa, TV, bookshelf, bed, wardrobe, desk, rug, lamps, plants, pictures, skirting and crown moulding) and a furniture library (`sets/furniture.ts`) |
| Few set types | new `shopStreet` (cobbled high street of five shops with awnings, signs, displays, planters, lamps, bunting) and `park` (pond, winding path, swings, slide, seesaw, sandbox, benches, trees) |
| Gnome and props plain | gnome carries a glowing lantern and stands on a mossy stone |
| Sitting on furniture | clips `sitSofa` and `sitChair` lift the hips to the seat |
Test scene for all of it: `projects/world-demo`.
Still open: nothing here has been seen rendered by me; wrinkles/brows are drawn flat; cloth does not simulate; no reflections.
