# Changelog

## v1.7.0

- **Merged Audio-Short Route (`audio-short/`):** full **idea → 10 verified ideas → script → voiceover → finished MP4** workflow inside `3d-skill-shorts` (lightweight three.js + Playwright headless renderer with ink outlines, 48-tap DOF, gliding Catmull-Rom cameras, and synthesized music/SFX — no Remotion or Blender needed).
- **New `audio-short/tools/mix.py`:** exact gated-RMS mixer that locks music to **50 % (−6.0 dB)** of voice RMS and caps SFX at `<= 50 %` RMS and `<= 0.7x` voice peak with **no ducking or dynamic compression**. Updated `example/soldier/audio.py` to output clean separate stems (`music.wav`, `sfx.wav`) instead of hand-mixing.
- **Cross-platform `audio-short/tools/setup.py`:** native Windows/macOS/Linux project setup (plus updated `setup.sh` and `finish.sh` linear loudness pass). Fixed UTF-8 file handling in `timing.py`.
- **Unified `SKILL.md`:** clear route selector table connecting Audio-Short, Fast Preview (`starter/`), Studio/Blender Pro (`studio/` & `blender/`), and What-If Style (`styles/what-if/`).
- **Metadata & code comments:** updated `owner`/`author` to `3D-skill-shorts` and translated/improved all 25 Spanish reference-comment files in `starter/` to English.

## v1.6.0

- New style pack `styles/what-if/`: horizontal (1920x1080) "What if you..." cartoons. Paper-card characters painted to look round (hard crescent on the head, dark core in every sleeve, eyes on a sphere, no neck), inside a painted 3D school yard with a side sun and real cast shadows.
- `STYLE.md`: 12 measured rules, the head and sleeve paint layer by layer, the colour ranges, the cut rhythm (one cut every ~1.6 s, slow push-in on ~40 % of the shots), the witness rule and the giant-shot recipe.
- `PROMPTS.md`: the ten prompts from the video, in order.
- `project/`: its own Remotion + three.js project. Parametric character rig (palette, hair, clothes, size), the yard and the town, ready cameras (`src/shots.ts`), ready moves (`src/acting.ts`: clap, wave, point, sit, pick up and hand over, crowd, copies), a 6-second example with a neutral character, a framing check (`npm run check`: cut heads, feet in the air, piled figures, small faces, missing shadows) and `checks/measure.py`.
- Needs Node 20 or newer. Python is only for the optional measuring step. No Blender.
- `SKILL.md`: a "Styles" section sends Claude to `styles/what-if/STYLE.md` when the user says "Use the what-if style".

## v1.5.0

- New `reference/OPENINGS.md`: the opening line of our 31 published shorts with views, stayed to watch, average percentage viewed and "somebody laughs in the first 12 s", sorted by stayed to watch, with "the wall" marked (21 shorts at 73.4 % or more, 10 at 71.8 % or less).
- New prompt in `PROMPTS.md`, "Grade my first three seconds": before anything is animated, Claude finds the three closest openings in the table, answers four questions, reports "Somebody laughs: yes/no", flags a repeated opening device, says which side of the wall the opening predicts and rewrites it if it lands below. A short version uses your own last 10 openings instead of ours.
- The file states its limits: it is one channel, stayed to watch does not explain the two viral shorts, and two is not a pattern.
- `SKILL.md`: the opening is graded before anything is animated.

## v1.4.0

- New `studio/` folder: the recipe our published shorts are made with, portable (Windows, macOS, Linux; no fixed paths). Puppets drawn by code, a painted world built by code, the light, fire and sparks, the card material and the double shadow, shot assembly and the render recipe (OptiX, CUDA, HIP, oneAPI, Metal or the processor, chosen automatically). One command: `python studio/studio.py forge`.
- Worked example `studio/example_forge/`: the first shot of "The red-hot iron" with its written direction, acting data and approved camera. A neutral `blank_stage/` with the same light.
- The ten models of the forge yard are downloaded by script: four CC0 models from Poly Haven and six CC BY 4.0 models in one pack (`forge_models_v1.zip`, in `assets/` of this repository). Authors and links in `CREDITS.md`.
- `PROMPTS.md` opens with "The 7 prompts, in order", each with a quick test by eye; then "after every fix" and the final gate. The earlier prompts are kept below.
- Four checks that work on any project: `checks/side_by_side.py`, `checks/ground_colour.py`, `checks/held_pose.py`, `checks/pass_through.py`.
- `SKILL.md` explains the two routes (fast three.js preview, studio route) and what has to be installed, in plain words.

## v1.3.0

- Hook defaults to the first 150 frames of the rum short (TRAMO1), including the fractional voice timing, acting, barrel contacts and camera path. Select `v1` in Studio or use `--props=v1.json` for tutorial 4. The Blender export stays on the tutorial set.
- Bundled both ships, rock formations, the afternoon HDR environment, textures, Neutral tone mapping, lanterns, sea and distance haze inside the starter.
- Ported the opening's muneco3 rig, paint shader, shine and cylinder profile. Turning the clothes preserves the silhouette.
- Added the lighting recipe, asset credits, Montserrat license and a full-frame comparison script with SSIM and colour measurements for all 150 frames. The collision check now compiles with TypeScript and supports both decks.
