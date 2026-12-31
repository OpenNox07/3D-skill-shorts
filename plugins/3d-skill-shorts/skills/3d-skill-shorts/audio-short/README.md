# 3D-skill-shorts · Audio-Short Route

Voiceover-first vertical cartoon shorts (**idea → script → voiceover → finished MP4**).
2D bean-head card characters inside an inked, painted 3D world rendered via three.js in headless Chromium (**no Remotion and no Blender required**), with synthesized music and SFX locked at **50 % (−6 dB)** of the voice level.

## What's inside
- `engine/` — lightweight WebGL renderer: toon world helpers, cards, ink outline pass, 48-tap DOF, colour grade (`main.js`), procedural canvas textures (`paint.js`), character card drawing (`roman.js` extending `toon.ts`), gliding camera & idle motion helpers (`motion.js`).
- `example/soldier/` — worked example **"The Soldier Who Never Left"** (`story.js` shot plan, `audio.py` stem synthesizer, `stills.jpg` contact sheet).
- `tools/`:
  - `setup.py` — cross-platform setup (Windows PowerShell, macOS, Linux).
  - `setup.sh` — bash setup alternative.
  - `timing.py` — word/phrase timestamps (uses `faster-whisper` / `whisper` when installed, or silence-segment DP alignment with `script.txt`, UTF-8 safe).
  - `mix.py` — exact gated-RMS mixer: music locked to **−6.0 dB (50 %)** vs voice, SFX capped at **<= 50 %** RMS and **<= 0.7×** voice peak (no ducking, no compression).
  - `render.mjs` — Playwright headless Chromium frame renderer (`RESUME=1` supported).
  - `sheet.py` — contact sheet generator.
  - `finish.sh` — linear loudness normalization (`-14 LUFS`, `-1 dBFS` peak ceiling), H.264 CRF 17 + AAC encode, freeze/black QA, and `out/qa_sheet.jpg`.

## Quick start (Windows / macOS / Linux)
Requires **Node 22.6+**, **Python 3** with `numpy` + `Pillow`, **FFmpeg**, **Git**, and **Playwright Chromium** (`npm i -g playwright && npx playwright install chromium`).

```bash
python tools/setup.py ~/shorts/my-short
cd ~/shorts/my-short
python timing.py voice.mp3 script.txt --out work
# ...plan shots in work/PLAN.md, edit web/story.js, web/main.js, web/roman.js, audio.py...
node render.mjs stills/a "5,40,90"
python sheet.py stills/a stills/sheet_a.jpg
python audio.py
python mix.py voice.mp3 music.wav sfx.wav
node render.mjs frames "0-591"
bash finish.sh "My Short Title"
```

*(Note: after editing `web/roman.js`, concatenate `web/toonbase.js` + `web/roman.js` into `web/toon.js`.)*

## Credits
Built on [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT): `toon.ts` Pen library, look values, and readability rules. `three.js` r160 (MIT).
