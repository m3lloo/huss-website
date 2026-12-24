"""Redraws frontend/public/world from the app: python tools/world_shots.py ../Huss"""

import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "frontend" / "public" / "world"

app = Path(sys.argv[1] if len(sys.argv) > 1 else HERE.parent.parent / "Huss").resolve()
flutter = shutil.which("flutter") or sys.exit("Flutter is not on the PATH.")
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run([flutter, "test", str(HERE / "world_shots_test.dart")], cwd=app, check=True, env={**os.environ, "SHOT_DIR": tmp})
    OUT.mkdir(parents=True, exist_ok=True)
    for shot in sorted(Path(tmp).glob("*.png")):
        picture = Image.open(shot).convert("RGB")
        for w in (800, 480) if shot.stem.startswith("film-") else (1280, 720):
            picture.resize((w, w * 9 // 16), Image.LANCZOS).save(OUT / f"{shot.stem}-{w}.webp", quality=80, method=6)
print(f"Wrote {OUT}")
