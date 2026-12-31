---
name: 3d-skill-shorts
description: Make animated story shorts (vertical 1080x1920, 30 fps, ~20–60 s) with flat 2D bean-head card characters inside a lit, inked, painted 3D world. Supports FOUR routes — (1) Audio-Short route (idea → 10 verified ideas → script → voiceover → finished MP4 via three.js + Playwright, no Remotion/Blender, exact -6 dB gated-RMS audio mix), (2) Fast Preview route (Remotion + three.js starter with automated checks), (3) Studio / Blender pro route (Cycles headless background render), and (4) horizontal 16:9 "what-if style" cartoons. Use for any animated cartoon short, story/history short, voiceover-to-MP4 request, or "What if you..." video.
---

# 3D-skill-shorts — Unified Animated Shorts Studio

Build animated shorts where every frame is deterministic code: flat 2D bean-head card characters (ink outline, luminous faces, fixed shine) inside a painted, lit 3D world with real shadows, atmospheric depth, smooth gliding cameras, and tightly timed audio.

**Core principle:** Every mistake becomes a check that runs before a human sees the video. A passing number is NOT approval — always inspect a stills contact sheet next to the reference at the same size.

## Pick the right route (tell the user which one you are on)

| Route | Folder | Best for | Output | Needs |
|---|---|---|---|---|
| **Audio-Short** *(idea → script → voiceover → MP4)* | `audio-short/` | Starting from scratch, needing 10 story ideas, scripting, or turning an uploaded voiceover directly into a finished MP4 with synthesized music + SFX at **50 % (−6 dB)** | 1080×1920, 30 fps, exact voiceover length | Node 22.6+, Python 3 (`numpy`, `Pillow`), FFmpeg, Playwright Chromium (no Remotion, no Blender) |
| **Fast Preview** | `starter/` | Blocking shots fast in Remotion + three.js, learning the 8-step measured workflow, running the starter exercise | 1080×1920, 30 fps | Node 18+, Python 3 (`numpy`, `opencv-python`), FFmpeg |
| **Studio / Blender Pro** | `studio/` & `blender/` | Final published look (Cycles headless background render, real bounced light, fire/sparks, painted 3D world & puppets — user never opens Blender) | 540×960 draft → 1080×1920 final, 30 fps | Blender 5.x (free from blender.org), Node 18+, Python 3 (`numpy`, `opencv-python`) |
| **What-If Style** | `styles/what-if/` | Horizontal **"What if you..."** explainer cartoons — read `styles/what-if/STYLE.md` and follow ONLY that guide | 1920×1080, 30 fps, no subtitles | Node 20+, no Blender |

**Routing shortcut:**
- If the user attaches a voiceover audio file, asks for **video ideas**, asks to **write a short script**, or wants the lightweight **no-Remotion / no-Blender MP4** pipeline → jump straight to **Route A: Audio-Short** below.
- If the user says **"what-if style"** or brings a **"What if you..."** idea → read `styles/what-if/STYLE.md` and copy `styles/what-if/project/` first.
- Otherwise use the **8-step measured workflow** (Route B: `starter/` or Route C: `studio/`).

## Rules that never change (all routes)
- **Originality:** Stories, characters, and shots are always original. Never recreate another creator's video shot for shot; offer an original take instead.
- **No living people / logos:** No real, named living people as characters (especially as the butt of a joke), and no brand mascots or logos.
- **Deterministic frames:** Never use `Math.random()` — use seeded `hash()` helpers. Every frame is a pure function of frame index.
- **Timing & reactions:** Never alter or speed up the user's voice beyond natural fit (Audio-Short leaves voiceover 100 % unchanged). Visual reactions land within **0–3 frames** of their stressed word (`±2 f` in the 8-step workflow).
- **Opening first:** Grade the opening line and frame 0 against `reference/OPENINGS.md` before animating (`PROMPTS.md` → *"Grade my first three seconds"*). Report `Somebody laughs: yes` or `no` and flag repeated opening devices.
- **Framing & readability:** Frame 0 is already mid-action. Full figures 25–50 % of frame height in story shots (dialogue 34–44 %). Faces stay clear of props, pillars, rails, and captions (only add captions when requested, or use clean diegetic unmirrored text).
- **Progress visibility:** Keep the user informed with a task list and send a small stills contact sheet (~800 px) naming any failures before launching long renders.

## What is in this folder

| Path | What |
|---|---|
| `PROMPTS.md` | The 7 prompts in order, *"Grade my first three seconds"*, and correction prompts. |
| `audio-short/` | **Audio-Short Route kit:** `engine/` (three.js toon + ink + 48-tap DOF + cards + motion), `example/soldier/` (*"The Soldier Who Never Left"*), `tools/` (`setup.py` cross-platform, `setup.sh`, `timing.py`, `mix.py` exact −6 dB mixer, `render.mjs`, `sheet.py`, `finish.sh`). |
| `starter/` | **Fast Preview Route:** Remotion + three.js (TRAMO1 afternoon look default; `v1.json` tutorial look). |
| `studio/` | **Studio Route:** `studio.py` one-command pipeline (`check`, `forge`, `blank`), `puppets/`, `world/`, `fx/`, `cards/`, `render/`, `example_forge/`, `blank_stage/`. |
| `blender/` | **Blender Pro Route:** `build_shot.py` headless Cycles render from `starter/npm run export-direction`. |
| `styles/what-if/` | **What-If Style:** 12 rules, 10 prompts, `project/` with framing check (`npm run check`). |
| `reference/` | `STYLE_NUMBERS.md` (measured targets), `GATE.md` (27-row gate), `OPENINGS.md` (31 published openings + the wall), `FINAL_LOOK.md` (TRAMO1 lighting recipe). |
| `templates/` | `ONE_SHEET.md` (shot table), `NOTES.md` (numbered user notes), `DIRECTION.md` (gag timing sheet). |
| `checks/` | `still_frame.py`, `smooth_camera.py`, `side_by_side.py`, `ground_colour.py`, `held_pose.py`, `pass_through.py`. |

---

## Route A: Audio-Short (idea → script → voiceover → finished MP4)

Output: **1080×1920, 30 fps**, exact duration of the user's voiceover. Voiceover is unchanged. Synthesized music bed sits at **50 % (−6.0 dB gated RMS)** of the voice; SFX sit at **<= 50 %** with peaks capped at **0.7× voice peak**. Proven on *"The Soldier Who Never Left"* (19.7 s, 8 shots).

### Stage 1: Intake (always first)
- If an **audio file** is already attached, skip to Stage 4 (use any supplied script text for exact timing).
- Otherwise ask one question: **"Where are you starting from?"**
  - **Voiceover ready:** request upload (+ script text if available) → Stage 4.
  - **I have a script, need the voiceover:** tighten per Stage 3 if needed, return with recording tips, ask for upload → Stage 4.
  - **Need video ideas and a script:** → Stage 2.
- Default target length: **20–30 s** (45–60 s allowed).

### Stage 2: 10 video ideas
Deliver **exactly 10 numbered ideas** in one reply and ask the user to pick a number (or say `"more"`). For each idea include:
- **Title** (5–8 words, curiosity-driven, e.g. *"The Soldier Who Never Left"*).
- **Hook line** — first spoken sentence; a paradox stated as fact (*"A man sold the Eiffel Tower. Twice."*).
- **Twist** in one line — the ironic payoff ending the short.
- **Why it animates well** — 2–3 strong visual moments (collapse, reveal, chase).
- **True or legend** — state plainly whether it is documented history, disputed, or folklore.

Verify key facts with web search before presenting anything as true (frame viral legends as *"legend says"*). Mix across eras and themes (ancient, medieval, 1800s, modern, science, animals, inventions, disasters, weird laws, lucky accidents). No graphic, political, or living-person mockery.

### Stage 3: Script (after they pick)
Write narration only (no stage directions in spoken text), sized at **~3.7 words/s**: 20 s ≈ 75 words, 30 s ≈ 110 words, 60 s ≈ 220 words.
1. **Hook** (sentence 1, no setup): the absurd fact.
2. **Setting** (1–2 lines): when, where, who, one concrete detail.
3. **Escalation** (2–4 beats, each bigger): others doubt or mock; include one exaggeration joke.
4. **Pivot / mechanism:** *"But when..."* / *"You see,"* introduces the real cause, often with an everyday analogy.
5. **Twist / payoff:** short, ironic final words.

Use plain spoken prose, contractions, 8–15 word sentences, numbers written as words. Never narrate what the viewer already sees. Return:
- Script in a copyable block with word count and estimated duration.
- One-paragraph visual plan of the shots.
- Recording tips: one warm steady narrator voice (e.g. ElevenLabs deep narrator, speed 1.05–1.1, stability 45–55 %), MP3 or WAV, natural pauses at sentence ends, **no music**.
- Prompt the user to upload the voiceover when ready (keep the final script text for Stage 4 timing).

### Stage 4: Build the video (after voiceover upload)
Proceed end-to-end without stopping unless timing cannot be resolved.

1. **Setup project** (cross-platform — works on Windows, macOS, and Linux):
   ```bash
   python audio-short/tools/setup.py ~/shorts/<slug>
   # or on macOS/Linux bash:
   bash audio-short/tools/setup.sh ~/shorts/<slug>
   ```
   Copies `engine/`, `example/soldier/`, and `tools/` (`mix.py`, `timing.py`, `render.mjs`, `sheet.py`, `finish.sh`), installs `three.js` r160, strips TypeScript types from `toon.ts` via Node 22.6+ `module.stripTypeScriptTypes`, and builds `web/toon.js`. Playwright Chromium runs headless with `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist` (~3–10 s/frame CPU WebGL).

2. **Timing:**
   ```bash
   python timing.py voice.mp3 script.txt --out work
   ```
   Uses `faster-whisper` / `whisper` if installed; otherwise performs UTF-8-safe silence-segment DP alignment against `script.txt`. Verify pauses fall at sentence ends in `work/phrases.json`. `total_frames = round(duration * 30)`.

3. **Shot plan (`work/PLAN.md` before code):**
   One row per shot: frames, words, setting, light, camera move, characters/poses/expressions, effects, SFX cue. Frame 0 = hook image. Vary shot sizes (MCU → wide → two-shot → insert CU → reaction CU → payoff move). Use light for beats (day, golden drama, night-blue explanation; 6-frame white flash on time jumps). Twist gets a sting (music stops, low hit, push-in with roll).

4. **World (`web/main.js`):**
   Keep engine sections (`toon` materials, ink contract, `add`/`tbox`, sky, lights, cards, post passes, `applyLight`, `drawActors`, `swapForNd`, `renderFrame`). Replace world geometry between `// ---------- world ----------` and `// ---------- cards ----------` plus story parts of `worldAt(f)`. Use `paint.js` flat-with-dark-seams textures, `tbox` constant texel density, 2-step toon gradient, fog = horizon color, pivoted set pieces, and unmirrored planar UVs on diegetic text.

5. **Cast (`web/roman.js` → `web/toon.js`):**
   Draws on a 600×1000 design canvas (soles at `y = 975`; card is 2.25 m tall, `1 unit = 0.00225 m`). Extend `OUTFITS`, headgear, props, arm poses (`hang, spear, point, up, wave, hip, belly, temple, lift, reach, cheek, shield, cross, thumb`), and `FACE` expressions. Rebuild `web/toon.js` by concatenating `web/toonbase.js` + `web/roman.js`. Render a character test sheet before using new designs. Billboards yaw only, get contact blobs + alpha-tested shadows, never inked by the world pass. Use `q()`-rounded card cache keys.

6. **Motion (`web/motion.js`):**
   `camFromKeys(keys, f, {kicks})` with smootherstep glides (18–45 f), `easeOut` reveals, Catmull-Rom `path` via-points, subtle creep on holds (nothing static for 4+ frames), 3–5° drama rolls, 7-frame impact kicks. Apply `idle(f, seed)`, `blinkAt`, word-beat head bobs, anticipation → `back` overshoot → `spring` settle, secondary motion (banners, leaves, water, Zzz/dust), planted `walk()`. DOF (`cInf` 8–14 px) on close-ups/mediums; sharp wides; ~14 f racks.

7. **Look check (before full render):**
   ```bash
   node render.mjs stills/a "5,40,90,..."
   python sheet.py stills/a stills/sheet_a.jpg
   ```
   Check vertical narrow FOV (`hfov = 2·atan(tan(vfov/2)·0.5625)` — at 4 m and FOV 40, horizontal half-width is only ±0.8 m, so stage in depth), railings/posts across faces, camera clipping walls/bushes, foreground props < 2 m, mirrored text, detached-part offsets, Extrude material groups (`0 = caps`, `1 = sides+top`), and ink radius (~2.5 px at 1080p). Send contact sheet + one-line shot summary to the user before starting the full render.

8. **Sound (stems → exact `mix.py`):**
   Edit `audio.py` cue table and write **only separate stems** (`music.wav` and `sfx.wav`, 48 kHz mono 16-bit PCM). **Never duck or hand-mix inside `audio.py`.** Mix strictly with:
   ```bash
   python audio.py
   python mix.py voice.mp3 music.wav sfx.wav
   ```
   Confirm `mix.py` prints music at **−6.00 dB (50.0 %)** vs voice and SFX **<= −6.00 dB** with peak **<= 0.70×** voice peak. Lock picture timing before finalizing audio.

9. **Render + QA + Finish:**
   ```bash
   node render.mjs frames "0-<N-1>"    # RESUME=1 continues after interruption
   bash finish.sh "Title Of Short"
   ```
   `finish.sh` applies linear loudness gain (`-14 LUFS`, `-1.0 dBFS` peak ceiling), encodes H.264 CRF 17 + AAC 192k, runs freeze (`>= 0.4 s`) & black-frame checks, and outputs `out/qa_sheet.jpg`. Inspect `out/qa_sheet.jpg`, fix any issue, deliver the MP4, and offer captions, tweaks, or the next idea.

#### Audio-Short Engine Gotchas (preserve if editing `web/main.js`)
- `#include <fog_vertex>` / `<fog_fragment>` must sit on their own lines.
- Final pass writes `linearToOutputTexel(...)` (HalfFloat linear render targets).
- Normal+depth pass swaps materials per mesh: world → normal/depth, cards → alpha-tested mask (`rgb 0`, `a = depth`), blobs/clouds/sky hidden, water → flat normal; fog and shadows disabled during the pass.
- Ink sits on the near side of depth jumps only; creases from normal dot product; card neighbors skipped; ink fades ~140–520 m.
- DOF uses 48 taps with per-sample CoC testing (no foreground bleed).
- Sun driven by `az`/`el` per light preset; shadow camera centered on each shot's action.

---

## Route B & C: The 8-step workflow (Fast Preview `starter/` & Studio/Blender `studio/`)

Setup for `starter/`: Node 18+, `cd starter && npm ci`, preview with `npx remotion studio`, render with `npx remotion render Hook out/hook.mp4`. Checks require Python 3 (`numpy`, `opencv-python`) and FFmpeg on `PATH`. Default look is `final` (TRAMO1 afternoon look); use `--props=v1.json` for tutorial 4.

Studio route quick commands:
```bash
python studio/studio.py check       # reports missing tools (Blender is a free download)
python studio/studio.py forge       # rebuilds "The red-hot iron" shot 1 (540x960 test stills)
python studio/studio.py blank       # characters on neutral stage under matching light
```
Blender pro route:
```bash
cd starter && npm run export-direction
blender -b -P blender/build_shot.py -- --frames 1-120 --res 540x960 --out out/blender/
```

Follow the **7 prompts in order** (`PROMPTS.md`: characters, world, light, acting, nothing goes through anything, camera, first three seconds) and these 8 steps:

### 1. Measure who you copy
- Collect 10–30 reference shorts on disk (never stream-watch) and extract **full frames** for every shot type.
- Measure brightness, colourfulness, and shadow tint (`reference/STYLE_NUMBERS.md`).
- Run `python checks/still_frame.py ref <folder>` once for hook motion thresholds.
- Judge every frame next to its reference at the same size (`checks/side_by_side.py`).

### 2. One sheet per short
- Build `templates/ONE_SHEET.md`: every shot, what we see, and the **word** each gag lands on.
- Anchor gags to words, not seconds; fit script to natural voice speed (never speed up > 2–3 %).
- Log every user note immediately in `templates/NOTES.md` and check future frames against all of it.

### 3. Build the world once
- Modular reusable functions (`starter/src/world.ts`, `studio/world/painted.py`). Closed sets (no wall ends in camera path).
- Neutral tone mapping (ACES greys painted colors), warm key light + real pools + violet-indigo shadows (never grey/blue-black).
- Shared finishing pass: distance-only fog, floating dust, 3–5 tone painted textures, worn edges.

### 4. Characters that feel 3D
- Camera-facing heads; torso keeps constant silhouette while UV-wrapped clothes slide around (`starter/src/puppet.ts`, `starter/src/opening/kit/muneco3/`).
- Face shadows follow scene lights; fixed shine on head, hair, and clothes. Faces swap in 1 frame (or blink-masked 8–10 f transitions) and hold.
- Check poses before tuning motion; vary uniform copies so neighbors are never identical.

### 5. Acting and camera
- Every gesture and turn needs a scene motivation.
- Fast action: anticipation 4–6 f, snap 1–2 f, overshoot, settle 6–10 f, follow-through lag 2.5–3 f. Chain reactions 6–9 f later.
- Hook: frame 0 mid-action, protagonist looking at lens. Camera: smooth bell per move (ease in, one peak, ease out), **never shake**.
- Write `templates/DIRECTION.md` before building each gag.

### 6. Turn every mistake into a check
Run before showing anything:
```bash
npm run collisions                            # (in starter/) -> NO COLLISIONS
python checks/smooth_camera.py out/shot.mp4   # -> PASS
python checks/still_frame.py out/shot.mp4     # -> FAILS 0
```
On the studio route also run:
```bash
python checks/side_by_side.py --ours out/f_0000.png out/f_0042.png out/f_0100.png --ref ref/a.png ref/b.png ref/c.png --out sheet.jpg
python checks/ground_colour.py out/f_0042.png [--ref ref/b.png]
python checks/held_pose.py out/strip/ --box hero:0.1,0.2,0.5,0.7
blender -b work/forge_shot.blend --python checks/pass_through.py -- step=4 "allow=p2d_herrero*:barra_hierro"
```
**Never satisfy `still_frame` with fake camera shakes** — add real acting instead. Turn every user-found bug into a rule in `NOTES.md` and an automated check.

### 7. Sound and colour
- Pin SFX to frames (~3/s); music bed well below voice (Audio-Short locks **−6 dB**; long narration shorts ~−20 LU under voice).
- Grade: strong contrast, saturation ~×1.3, warm highlights, violet shadows without muddy blue.

### 8. The result and the gate
- Fill every row of `reference/GATE.md` with evidence and inspect the 0.5 s motion strip next to the reference. One failed row = not shown.
- Report honestly where the reference still wins and make it note #1 for the next short.

## Starter exercise (Remotion route)
Render `npx remotion render Hook out/hook.mp4 --scale=0.5 --props=v1.json` and run `npm run collisions -- v1`, `smooth_camera.py`, and `still_frame.py`. Collisions and camera pass while `still_frame` flags `<MED` in the first 3 s — fix with bigger physical acting and earlier reactions, never shakes.
