# HUSS website

A one-page site for downloading the HUSS Android app. Flask serves the API and the built React (TypeScript) frontend.

## Run it (one command)

```
cd backend
pip install -r requirements.txt   # once
python app.py
```

Open http://127.0.0.1:5000. The first run installs the frontend packages and builds it; later runs rebuild only when the frontend source changed. Needs Python 3.10+ and Node.js 18+.

Editing the React code? `python app.py --dev` also starts Vite with hot reload at http://localhost:5173.

## The download button

`GET /api/release` asks GitHub for the latest release of `m3lloo/huss` and returns the `.apk` asset's direct link, the version and the size (cached 10 minutes). Every download button on the page uses that link, so publishing a new release updates the site by itself. If GitHub cannot be reached it falls back to the releases page. Use another repo with `HUSS_REPO=owner/name`.

## Deploy on Vercel

`vercel.json` deploys this as one project with two services: `backend` (Flask, public only under `/api/*`) and `frontend` (Vite, everything else). Neither service calls the other from the server, so there are no bindings; the browser calls `/api/release` through the rewrite. Optional environment variable: `GITHUB_TOKEN` (raises GitHub's rate limit for the download count). Test locally with `vercel dev`.

## The characters

`frontend/src/character/` is a TypeScript port of the app's own `blocky_character.dart` and `avatar_config.dart`: the same blocks, lighting, faces, parts, colour palettes and Eras looks, drawn on a canvas. `solid.ts` ports `solid.dart`, which draws each character as one solid so parts never flicker through each other. It does not use the external town-story-engine repo, in line with PLAN.md (reference only). `MATCH_LOOKS` in `avatar.ts` is the app's Match tab (outfits for two). If you change the character in the app, mirror it in `avatar.ts` and `blocky.ts`, and compare against the app's own sheets (`SHOTS=1 SHOT_DIR=<folder> flutter test test/solid_shot_test.dart`). When the app gets a new version, also update the fallback version in `backend/app.py` and `frontend/src/api.ts`.

## The world pictures

`frontend/public/world/` holds pictures of the app's "Our little world" and its four films, drawn by the app's own painters with the site's sample characters. To redo them after the app changes (needs Flutter, Pillow and a checkout of the app):

```
python tools/world_shots.py ../Huss
```

Places, camera angles and film moments are at the top of `tools/world_shots_test.dart`; the names and captions are in `World.tsx`.

## Motion

[Motion](https://motion.dev) (`motion/react`) handles the nav (sliding active pill, scroll progress, mobile menu sheet), scroll reveals, tab and layout transitions and press feedback. [Anime.js](https://animejs.com) handles the HUSS pops and ripple when you press the button, the Double HUSS waves, the accent-colour wave and the closing characters. Everything respects `prefers-reduced-motion`.

## Layout

- `backend/app.py`: Flask app, `/api/release`, serves `frontend/dist`
- `frontend/src`: React + TypeScript, `styles/` holds the theme tokens and page CSS
- `frontend/public`: the app icon, its two fonts (Bricolage, Plus Jakarta Sans) and the real HUSS sound

The app screens on the page are rebuilt in HTML with sample friends (Sam, Ines, Theo). To use real phone screenshots instead, put images in the `data-slot` frames (`home`, `moment`, `cast`).
