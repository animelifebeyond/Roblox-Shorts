# Sound library: what each sound is for

This repo is public, so it holds only public-domain (CC0) sounds plus two synthesised ones. Credits: `credits.json`.

| Sound | Kind | Use it for |
|---|---|---|
| `hit` | built in (synthesised) | a low thump on about a third of the cuts |
| `whoosh` | built in (synthesised) | camera whips and fast moves |
| `pop` | one-shot | something appearing |
| `drip` | one-shot | a small water drip, a quiet beat |
| `hiss` | one-shot | steam, a fizzle, something deflating |
| `splash` | one-shot | water impact |
| `thunder` | one-shot | a storm hit, a big dramatic beat |
| `crowd_cheer` | layer | a cheering crowd (give it `dur`) |
| `crowd_panic` | layer | a panicking crowd (give it `dur`) |
| `rain_light`, `rain_heavy` | layer | rain under a whole scene |
| `fire` | layer | flames under a whole scene |

Use only the sounds in this table. Any other name makes `build-video.ts`/`mix_audio.py` fail with "sound is not built in".
Placement rules: pops and hits go on the frame something appears; layers run for the length of the scene; never place the same one-shot twice in a row.

Made for this studio (public domain, generated): `bell` (3.5 s, a big struck bell, give it a `word` or `at`), `bell_hum` (5 s low humming drone, use as a background layer: `"dur": "shot", "gain": -10`).
