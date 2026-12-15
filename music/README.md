# Default background music

Put ONE audio file named `default.mp3` (or .wav, .m4a, .ogg) in this folder. Every short then uses it automatically as the quiet music bed under the voice
(about 7 dB below the narration; it plays from the start of the track and stops dead when the speech ends).

- One project only: put `music.mp3` (any audio type) next to that project's narration, in `projects/<name>/audio/`. It wins over the default.
- No music for one project: add an empty file called `nomusic` in `projects/<name>/audio/`.
- With no file here, a plain synthesised pad plays instead.

This repo is public, so everything in this folder can be downloaded by anyone. Only put music here that you have the right to use and share.
