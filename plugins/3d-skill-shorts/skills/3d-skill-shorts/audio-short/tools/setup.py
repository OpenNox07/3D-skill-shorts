#!/usr/bin/env python3
"""Cross-platform project setup for the 3D-skill-shorts Audio-Short Route.

Works on Windows, macOS, and Linux (no bash or /tmp required).
Usage:
  python setup.py <project_dir>
"""
import os
import shutil
import subprocess
import sys
import tempfile


def run(cmd, cwd=None, check=True):
    return subprocess.run(cmd, cwd=cwd, check=check)


def main():
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python setup.py <project_dir>")
    kit = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    proj = os.path.abspath(sys.argv[1])

    for sub in ("web/lib", "work", "stills", "out", "frames"):
        os.makedirs(os.path.join(proj, sub), exist_ok=True)

    # Copy engine files
    eng = os.path.join(kit, "engine")
    for fn in os.listdir(eng):
        if fn.endswith((".js", ".html")):
            shutil.copy2(os.path.join(eng, fn), os.path.join(proj, "web", fn))

    # Copy starter story and stem-based audio template
    shutil.copy2(os.path.join(kit, "example", "soldier", "story.js"), os.path.join(proj, "web", "story.js"))
    shutil.copy2(os.path.join(kit, "example", "soldier", "audio.py"), os.path.join(proj, "audio.py"))

    # Copy tools
    tools = os.path.join(kit, "tools")
    for fn in os.listdir(tools):
        if fn.endswith((".mjs", ".py", ".sh")):
            shutil.copy2(os.path.join(tools, fn), os.path.join(proj, fn))

    # Fetch three.js r160 module build if missing
    three_dst = os.path.join(proj, "web", "lib", "three.module.js")
    if not os.path.exists(three_dst):
        with tempfile.TemporaryDirectory() as td:
            ok = False
            try:
                run(["npm", "pack", "three@0.160.0"], cwd=td, check=True)
                tgz = [f for f in os.listdir(td) if f.endswith(".tgz")][0]
                run(["tar", "-xzf", tgz], cwd=td, check=True)
                shutil.copy2(os.path.join(td, "package", "build", "three.module.js"), three_dst)
                ok = True
            except Exception:
                pass
            if not ok:
                t3 = os.path.join(td, "t3")
                run(["git", "clone", "-q", "--depth", "1", "--filter=blob:none", "--sparse", "--branch", "r160", "https://github.com/mrdoob/three.js", t3])
                run(["git", "sparse-checkout", "set", "build"], cwd=t3)
                shutil.copy2(os.path.join(t3, "build", "three.module.js"), three_dst)

    # Fetch vendor toon.ts (MIT, mromidev/claude-animated-shorts) if missing
    vendor_dir = os.path.join(kit, "vendor")
    toon_ts = os.path.join(vendor_dir, "toon.ts")
    if not os.path.exists(toon_ts):
        os.makedirs(vendor_dir, exist_ok=True)
        with tempfile.TemporaryDirectory() as td:
            cas = os.path.join(td, "cas")
            run(["git", "clone", "-q", "--depth", "1", "https://github.com/mromidev/claude-animated-shorts", cas])
            shutil.copy2(os.path.join(cas, "templates", "bridge", "toon.ts"), toon_ts)

    # Strip TypeScript types with Node 22.6+ module.stripTypeScriptTypes
    toonbase_js = os.path.join(proj, "web", "toonbase.js")
    strip_js = (
        "const m=require('node:module'),fs=require('fs');"
        f"fs.writeFileSync({toonbase_js!r}, m.stripTypeScriptTypes(fs.readFileSync({toon_ts!r},'utf8'), {{mode:'transform'}}));"
    )
    run(["node", "-e", strip_js])

    # Concatenate toonbase.js + roman.js -> toon.js (UTF-8)
    with open(toonbase_js, encoding="utf-8") as a, open(os.path.join(proj, "web", "roman.js"), encoding="utf-8") as b:
        with open(os.path.join(proj, "web", "toon.js"), "w", encoding="utf-8") as out:
            out.write(a.read())
            out.write("\n")
            out.write(b.read())

    # Hint about Playwright installation
    print(f"ready: {proj}")
    print("Next:")
    print("  1. Ensure Playwright is installed: npm i -g playwright && npx playwright install chromium")
    print("     (or locally inside the project: npm install playwright)")
    print("  2. After editing cast code (web/roman.js), rebuild web/toon.js by concatenating web/toonbase.js + web/roman.js.")
    print("  3. Run: python timing.py voice.mp3 script.txt --out work")
    print("  4. Run: python audio.py && python mix.py voice.mp3 music.wav sfx.wav")


if __name__ == "__main__":
    main()
