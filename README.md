# Roblox shorts studio (GitHub-powered)

Makes narrated, captioned, blocky 3D story shorts in the style of your reference video.
Everything is drawn by code (Three.js + Remotion); no AI video generator and no per-video fee.
The rendering runs on GitHub's computers, so a phone is enough to control it.

## How a video is made (all from your phone)
1. **Story + script:** open this repo in Claude Code (Claude app > Code, pick this repo) and say
   `make a blocky story video`. It offers 10 ideas, you pick one, it writes the script, cast and storyboard,
   and you approve each step. When you approve, it commits the project and a `render.txt` file.
2. **Render:** the commit starts the **Render short** workflow by itself. (Or: Actions tab > Render short > Run workflow >
   type the project folder name.)
3. **Download:** when the run finishes (green tick), open **Releases** in the repo and download the MP4.

The workflow makes the voice-over (free edge-tts), times the captions, mixes sound, splits the render across
8 machines, joins the pieces and publishes the MP4. Bigger "chunks" number = faster.

## One-time setup (phone browser, github.com)
GitHub's website cannot upload folders, so the files go in as one zip that a small workflow unpacks:
1. Create a **public** repo (public = Actions are free and unlimited; everything in it and every released video is visible to everyone).
2. Settings > Actions > General > Workflow permissions: **Read and write permissions**, save.
3. Add file > Create new file. Name it `.github/workflows/unpack.yml`, paste the contents of `unpack.yml`, commit.
4. Add file > Upload files > upload `roblox-shorts-studio.zip`, commit. Wait for the "Unpack studio zip" run (Actions tab) to turn green.
5. Add file > Create new file. Name it `.github/workflows/render.yml`, paste the contents of `render.yml`, commit.
   (GitHub does not let a workflow create workflow files, so this one is pasted by hand.)

## If a run fails
Open the failed run, open the red step, copy the last 30 lines of its log and give them to Claude.
This workflow was written without being able to run a full render here, so the first run may need a fix.

## Notes
- Default size is 720x1280 (9:16). The engine was tuned at 720x960; if framing looks off, run with size `720x960`.
- Sounds: only public-domain ones are in the repo (`sfx/credits.json`). Music: put a file at
  `projects/<name>/audio/music.wav` yourself, and only if you have the right to use it.
- Your own recording: save it as `projects/<name>/audio/narration.wav` and it is used instead of the generated voice.

## First story: town-bell ("Don't Wake The Town Bell")
Render: Actions > Render short > Run workflow > project `town-bell`, chunks `20`. Voice: default `en-US-GuyNeural`; a child-like voice to try is `en-US-AnaNeural`.
Check the look first (optional): Actions > Preview stills > project `town-bell`, every `4`, then open `previews/town-bell/sheet.jpg`.
