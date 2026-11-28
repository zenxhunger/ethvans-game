# Junk Food VS Healthy Stuff

- **Language**: Communicate in English for this project (overrides global language preference).
- **Design spec**: See `PRODUCT.md` (single source of truth for game design, story, and invariants).
- **Run locally**:
  ```sh
  python3 serve.py 8000
  ```
  Then open `http://127.0.0.1:8000` in a browser (`serve.py` sends `Cache-Control: no-store` so refreshes always load the latest JS/CSS).
- **Project structure**:
  - `index.html` — Main entry point and UI overlays (title, HUD, cutscene controls, native `<dialog>` help modal).
  - `styles.css` — Responsive comic-book styling and mobile touch controls.
  - `src/audio.js` — Web Audio API retro comic sound effects (muteable, unlocked on user gesture).
  - `src/art.js` — Canvas 2D hand-drawn comic renderer for Foodland, characters, broccoli trees, fry towers, burger hills, and weapons.
  - `src/cutscenes.js` — Animated Healthy Side and Junk Side comic cutscenes.
  - `src/game.js` — Top-down 2D action engine, AI enemies, weapon crates, boss battles (no mechs!), and HUD state.
  - `src/main.js` — Screen router, input handling (keyboard + touch), and game loop.
