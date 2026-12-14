# Instructions for Claude working in this repo (read first)

This repo makes blocky Roblox-style story shorts in the style of the reference video. The skill is in
`.claude/skills/blocky-3d-story-video/` and its pipeline applies, with these changes for this repo:

1. **Linux, not Windows.** Use `.venv/bin/python` (or `python`) wherever the skill says `.venv/Scripts/python`.
2. **Never render here.** Stage 7 (render) is done by GitHub Actions (`.github/workflows/render.yml`), not on this machine.
   Never run `remotion render` for a full video. Stills for the storyboard are fine only if the browser installs.
3. **Voice-over is generated**, the user asked for this: skip stage 3's "ask the user to record". The workflow makes the
   narration with edge-tts, aligns it and tightens the pauses by itself. You only write `script.txt`.
   If the user supplies a recording, save it as `projects/<name>/audio/narration.wav` and the workflow uses it instead.
4. **Sounds:** use only the sounds listed in `sfx/usage.md` (public-domain plus built-in `hit` and `whoosh`). Do not run
   `sfx_fetch.py` for more unless the user agrees; it needs the internet.
5. **Story file:** `projects/<name>/story.json` must have `"audio": "audio/<name>.wav"` (same `<name>` as the folder).
   Folder names: lowercase letters, digits and hyphens only.
6. **Length:** default to about 60 to 75 seconds (190 to 240 words) for Shorts, unless the user asks for the 2-minute length.
7. **Frame size:** the workflow renders 720x1280 (9:16). Keep faces in the upper 45% of the frame as the skill says.
8. **Finish by committing:** when the user approves the project, commit `projects/<name>/` and also create the file
   `projects/<name>/render.txt` (any text) in a final commit. Pushing that file starts the render automatically.
   Tell the user the finished MP4 will appear under the repo's Releases page.
9. Original stories only. Never copy the reference video's story, characters or designs.
