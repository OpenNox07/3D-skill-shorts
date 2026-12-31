# 3D-skill-shorts - free skill for ChatGPT (GPT-6.3 Astra) and Claude

The 3D-skill-shorts workflow, packaged as a Claude and Codex skill.
2D card characters in a lit 3D world, made 100 % with code, with **four production routes**, prompts,
measured style targets, and automated quality checks.

## What you get
- `SKILL.md` - unified guide covering all 4 routes: **Audio-Short** (`idea → script → voiceover → MP4`), **Fast Preview** (Remotion + three.js), **Studio / Blender Pro** (Cycles headless), and **What-If Style** (16:9).
- **New in 1.7.0: `audio-short/` (Audio-Short Route)** - complete voiceover-first cartoon short kit (no Remotion, no Blender required): Intake → 10 fact-checked story ideas → ~3.7 words/s script + recording tips → WebGL/Playwright render with 48-tap DOF & ink outlines → exact **−6.0 dB (50 %)** gated-RMS mixer (`tools/mix.py`) → H.264 MP4 + freeze/black QA. Includes cross-platform `tools/setup.py` for Windows/macOS/Linux and the *"The Soldier Who Never Left"* example.
- `PROMPTS.md` - every prompt from the video plus the correction prompts, ready to paste.
- `reference/STYLE_NUMBERS.md` - measured targets: colour, light, framing, acting timing, camera.
- `reference/GATE.md` - the 27-row quality gate every shot must pass before you look at it.
- `templates/` - one sheet per short, the numbered notes list, the gag direction sheet.
- `starter/` - a working Remotion + three.js project with the first five seconds of the rum short and the four-second tutorial shot. Both use camera-facing heads and cylinder-wrapped clothes.
- `checks/still_frame.py` - still-frame meter. `checks/smooth_camera.py` - smooth-camera test. `starter/checks/collisions.ts` - collision check on every frame.
- `blender/` - the Blender (pro) route: the v1 tutorial shot rebuilt and rendered in Cycles, headless.
- **New in 1.6.0: the what-if style (`styles/what-if/`)** - horizontal "What if you..." cartoons: paper-card characters painted to look round, inside a painted 3D school yard. 12 measured rules, the ten prompts from the video in order, a character rig you recolour, ready cameras and moves, a framing check and a 6-second example. After installing, tell Claude: "Use the what-if style, and follow its numbers, not your taste." Needs Node 20 or newer; no Blender.
- **New in 1.5.0: `reference/OPENINGS.md` and the prompt "Grade my first three seconds"** - the opening line of our 31 published shorts with their YouTube numbers. Claude grades your opening against them before it animates anything.
- **New in 1.4.0: `studio/`** - the recipe our published shorts are made with: drawn puppets, a painted world built by code, the light, fire and sparks, shadows, the render recipe, and the first shot of "The red-hot iron" as a worked example you can rebuild with one command. Blender runs in the background; you never open it.
- **New in 1.4.0: "The 7 prompts, in order"** at the top of `PROMPTS.md`, each with a quick test you do by eye.
- **New in 1.4.0: four checks that work on any project** - `checks/side_by_side.py`, `ground_colour.py`, `held_pose.py`, `pass_through.py`.

## Choose the look

Hook defaults to **final**, the rum pour and the approach to the gunship in daylight. Use the **look** prop in Studio or render the tutorial 4 version with
`npx remotion still Hook out/tutorial.png --frame=60 --props=v1.json` from the starter folder.
The [lighting and puppet recipe](plugins/3d-skill-shorts/skills/3d-skill-shorts/reference/FINAL_LOOK.md)
includes the measurements and comparison method. See also the [asset credits](CREDITS.md).

## Install
**Using ChatGPT (GPT-6.3 Astra)? Three steps, no terminal.**
1. Download the ChatGPT app for your computer and sign in (ChatGPT Plus). Codex is already inside it.
2. On this page click **Code**, then **Download ZIP**, and unzip it into a new folder.
3. In the ChatGPT app open **Codex**, choose that folder and pick **GPT-6.3 Astra** in the model menu.

Then type: `Use the 3d-skill-shorts skill. Read its guides first.` and paste a prompt from `PROMPTS.md`.
If your PC is missing a tool (Node, Python or FFmpeg), Astra tells you and offers to set it up.

**Using Claude?** Same skill, same prompts:
The skill lives in `plugins/3d-skill-shorts/skills/3d-skill-shorts/`.

**Option A - as a plugin (2 commands).** In a terminal with Claude Code installed:
```
claude plugin marketplace add ./   # or <owner>/3D-skill-shorts after you push it
claude plugin install 3d-skill-shorts@3d-skill-shorts
```
(Inside a Claude Code session you can type the same thing as `/plugin marketplace add ...` and `/plugin install ...`.
In the Claude desktop app: Code tab, click + next to the prompt box, then Add plugins.)
The files are copied to
`~/.claude/plugins/cache/3d-skill-shorts/3d-skill-shorts/` (Windows: `C:\Users\<you>\.claude\plugins\cache\...`).

**Option B - by hand.** Download the ZIP (green Code button), then copy the folder
`plugins/3d-skill-shorts/skills/3d-skill-shorts` into `~/.claude/skills/`
(Windows: `C:\Users\<you>\.claude\skills\`). Claude picks it up without a restart; type `/` to check.

**Then the starter.** Copy the skill's `starter` folder to where you keep your projects (do not edit it inside the plugin cache).
Install Node 18+, Python 3 and ffmpeg, then in that folder:
```
npm ci
npm run preview          # renders out/hook_half.mp4
npm run collisions       # NO COLLISIONS
pip install numpy opencv-python
python <skill folder>/checks/smooth_camera.py out/hook_half.mp4
python <skill folder>/checks/still_frame.py out/hook_half.mp4
```
Then tell Claude: "Use the 3d-skill-shorts skill. My story is: ..."

## Studio route (v1.4.0)
```
python studio/studio.py check     # tells you what is missing (Blender is a free download; Claude sets up the rest)
python studio/studio.py forge     # rebuilds the first shot of "The red-hot iron": three stills at 540x960
python studio/studio.py blank     # your characters on a neutral stage with the same light
```
No graphics card needed (it falls back to the processor: about a minute per test still). The six credited models come as one
5.6 MB download from the `assets/` folder of this repository; the other four from Poly Haven. Credits: `CREDITS.md`.
The order of the 7 prompts matters: characters, world, light, acting, nothing goes through anything, camera, first three seconds.

## Blender (pro) route
Same direction file, but Claude builds the shot in Blender. You never touch Blender. It runs in the background.
```
cd starter && npm run export-direction        # bakes direction.ts to blender/direction.json
blender -b -P blender/build_shot.py -- --frames 1-120 --res 540x960 --out out/blender/
```
Cycles on the GPU (20 spp, OIDN denoise): real bounced light, soft shadows, a polished floor that reflects the lamps.
About 0.6-1 s/frame at 540x960 and 2.5 s/frame at 1080x1920 on an RTX 3060 Ti. Needs Blender 5.0+.
See `blender/README.md`.

## Read this before you start
The skill gives you the method, the numbers and the tools. It does NOT press a button and give you a finished short.
The quality comes from the loop: render, look at your frame next to the reference at the same size, run the checks,
tell Claude exactly what is wrong ("what are they doing that we aren't?"), fix, check again. Expect several rounds per shot.
Your first exercise is in SKILL.md: the v1 starter hook passes two checks and fails the still-frame meter on purpose.

Nothing from Ricks Clips is included: no frames, characters or audio. You measure your own reference shorts (step 1).
Not affiliated with Ricks Clips. MIT licence.
