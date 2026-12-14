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
