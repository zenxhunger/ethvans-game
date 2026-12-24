# Ethvan's Game

**Play online:** https://zenxhunger.github.io/ethvans-game/

A collection of browser games designed by two young brothers and built with AI.

## Games

| Game | Built | AI Tool | Live Play | Highlights |
|---|---|---|---|---|
| **[Foodland: Junk Food VS Healthy Stuff](./foodland/)** | Nov 26–27, 2026 | Gemini (Antigravity) | [Play Foodland](https://zenxhunger.github.io/ethvans-game/foodland/) | Original world from 3 hand-drawn comic pages; 1P & 2–4P Co-Op 3-Day Story Campaign, 2–4P Team VS, custom online room codes, Closet heroes, 10-item Shop, cross-device cloud accounts (~10,773 LOC, zero dependencies). |
| **[Orbit (Space Impostor)](./orbit/)** | Sep 6, 2026 | GPT-6 (Codex) | [Play Orbit (Full Maze + Solo Bots)](https://zenxhunger.github.io/ethvans-game/orbit/) · [Turn-1 Classic Local](https://zenxhunger.github.io/ethvans-game/orbit/local.html) | Social deduction game built in 8 hours (39 tests, ~1,055 core LOC). Full **1800×1000 11-room maze**, 2.2× zoomed camera, solid wall sightline occlusion (fog of war), Phantom / Scientist / Noisemaker special roles, 1-click **Solo Preview (1P + 3 bots)**, and cross-device 2–15P online rooms (browser-hosted via WSS MQTT relay on GitHub Pages, or local Node server via `npm run dev`). |

## Local Development

- **Foodland**: `cd foodland && python3 serve.py 8000` → http://127.0.0.1:8000
- **Orbit (with local Node server)**: `cd orbit && npm install && npm run dev` → http://localhost:8081
- **Orbit tests**: `cd orbit && npm test`
