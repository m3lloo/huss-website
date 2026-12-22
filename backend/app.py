"""HUSS website server.

Serves the built React app from ../frontend/dist and one small JSON API:

  GET /api/release   latest APK from the GitHub Releases page of the app
  GET /api/health    liveness check

Run everything with one command:   python app.py
It installs the frontend's packages and builds it when needed, then serves the
site and the API together at http://127.0.0.1:5000.

Live-editing the React code instead:   python app.py --dev
(starts the Vite dev server too, at http://localhost:5173, with hot reload)
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

try:
    from flask import Flask, jsonify, send_from_directory
except ModuleNotFoundError:
    # First run on this Python: install Flask into it, then carry on.
    print("Flask is not installed for this Python. Installing it now...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-r",
                           str(Path(__file__).resolve().parent / "requirements.txt")])
    from flask import Flask, jsonify, send_from_directory

REPO = os.environ.get("HUSS_REPO", "m3lloo/huss")
RELEASES_PAGE = f"https://github.com/{REPO}/releases/latest"
API_URL = f"https://api.github.com/repos/{REPO}/releases?per_page=100"
CACHE_SECONDS = 600
# Shown when GitHub cannot be reached. Matches `version:` in the app's pubspec.yaml.
FALLBACK = {"version": "1.2.0", "apk_url": RELEASES_PAGE, "size_mb": None,
            "published": None, "notes_url": RELEASES_PAGE, "downloads": None, "source": "fallback"}

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"
DIST = FRONTEND / "dist"

app = Flask(__name__, static_folder=None)

# Vercel's filesystem is read-only except for the temp folder.
CACHE_FILE = (Path(tempfile.gettempdir()) / "huss-release-cache.json") if os.environ.get("VERCEL") else (Path(__file__).resolve().parent / ".release_cache.json")

_lock = threading.Lock()
_cache: dict = {"at": 0.0, "data": None}


def _fetch_release() -> dict:
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "huss-website"}
    token = os.environ.get("GITHUB_TOKEN")  # optional: lifts GitHub's 60 requests/hour limit
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(API_URL, headers=headers)
    with urllib.request.urlopen(req, timeout=5) as res:
        releases = [r for r in json.load(res) if not r.get("draft")]
    if not releases:
        raise ValueError("no releases")
    body = next((r for r in releases if not r.get("prerelease")), releases[0])

    def apks(r):
        return [a for a in r.get("assets", []) if a.get("name", "").endswith(".apk")]

    apk = next(iter(apks(body)), None)
    # Real counts from GitHub: every APK download across all releases.
    downloads = sum(a.get("download_count", 0) for r in releases for a in apks(r))
    return {
        "version": str(body.get("tag_name", "")).lstrip("v") or FALLBACK["version"],
        "apk_url": apk["browser_download_url"] if apk else RELEASES_PAGE,
        "size_mb": round(apk["size"] / 1_000_000, 1) if apk else None,
        "published": (body.get("published_at") or "")[:10] or None,
        "notes_url": body.get("html_url") or RELEASES_PAGE,
        "downloads": downloads,
        "source": "github",
    }


def latest_release() -> dict:
    now = time.time()
    with _lock:
        if _cache["data"] and now - _cache["at"] < CACHE_SECONDS:
            return _cache["data"]
    try:
        data = _fetch_release()
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError):
        with _lock:
            # GitHub unreachable or rate limited: serve the last good answer (memory, then disk).
            if _cache["data"]:
                return _cache["data"]
        try:
            return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return FALLBACK
    with _lock:
        _cache.update(at=now, data=data)
    try:
        CACHE_FILE.write_text(json.dumps(data), encoding="utf-8")
    except OSError:
        pass
    return data


@app.get("/api/release")
def release():
    resp = jsonify(latest_release())
    resp.headers["Cache-Control"] = "no-store"
    return resp


@app.get("/api/health")
def health():
    return jsonify(status="ok")


@app.after_request
def secure(resp):
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return resp


@app.get("/", defaults={"path": ""})
@app.get("/<path:path>")
def frontend(path: str):
    if path.startswith("api/"):
        return jsonify(error="not found"), 404
    if not DIST.exists():
        return ("Frontend not built yet. Run `npm install && npm run build` in frontend/.", 503)
    target = DIST / path
    if path and target.is_file():
        resp = send_from_directory(DIST, path)
        if path.startswith("assets/"):
            resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        return resp
    resp = send_from_directory(DIST, "index.html")
    resp.headers["Cache-Control"] = "no-cache"
    return resp


def _npm(*args: str) -> None:
    npm = shutil.which("npm")
    if not npm:
        sys.exit("Node.js is required to build the frontend. Install it from https://nodejs.org and run again.")
    subprocess.run([npm, *args], cwd=FRONTEND, check=True)


def _newest_source() -> float:
    files = [p for d in ("src", "public") for p in (FRONTEND / d).rglob("*") if p.is_file()]
    files += [FRONTEND / n for n in ("index.html", "package.json", "vite.config.ts")]
    return max(p.stat().st_mtime for p in files if p.exists())


def ensure_frontend() -> None:
    """Install packages and build the React app if it is missing or out of date."""
    if not (FRONTEND / "node_modules").exists():
        print("Installing frontend packages (first run only)...")
        _npm("install", "--no-audit", "--no-fund")
    index = DIST / "index.html"
    if not index.exists() or index.stat().st_mtime < _newest_source():
        print("Building the frontend...")
        _npm("run", "build")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    dev = "--dev" in sys.argv
    # The reloader restarts the server when this file changes; the child re-runs this block, so set up once, in the parent.
    if os.environ.get("WERKZEUG_RUN_MAIN") != "true":
        if dev:
            if not (FRONTEND / "node_modules").exists():
                _npm("install", "--no-audit", "--no-fund")
            npm = shutil.which("npm") or "npm"
            vite = subprocess.Popen([npm, "run", "dev"], cwd=FRONTEND)
            import atexit
            atexit.register(vite.terminate)
            print("Frontend with hot reload: http://localhost:5173")
        else:
            ensure_frontend()
            print(f"HUSS website: http://127.0.0.1:{port}")
    app.run(host="127.0.0.1", port=port, debug=dev, use_reloader=True)
