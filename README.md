# Ethvan's Game

**Play online:** https://zenxhunger.github.io/ethvans-game/

A collection of browser games designed by Ethan & Evan and built with AI.

## Games

| Game | Built | AI Tool | Live Play | Highlights |
|---|---|---|---|---|
| **[Foodland: Junk Food VS Healthy Stuff](./foodland/)** | Nov 26–27, 2026 | Gemini (Antigravity) | [Play Foodland](https://zenxhunger.github.io/ethvans-game/foodland/) | Original world from 3 hand-drawn comic pages; 1P & 2–4P Co-Op 3-Day Story Campaign, 2–4P Team VS, custom online room codes, Closet heroes, 10-item Shop, cross-device cloud accounts (~10,773 LOC, zero dependencies). |
| **[Orbit (Space Impostor)](./orbit/)** | Sep 6, 2026 | GPT-6 (Codex) | [Play Orbit Local](https://zenxhunger.github.io/ethvans-game/orbit/local.html) | Social deduction game built in 8 hours (39 tests, ~1,055 LOC). Play the 2–4P shared-keyboard edition online, or run `cd orbit && npm install && npm run dev` locally for the full 2–15P server-authoritative multiplayer mode with maze corridors and special roles. |

## Local Development

- **Foodland**: `cd foodland && python3 serve.py 8000` → http://127.0.0.1:8000
- **Orbit (full multiplayer)**: `cd orbit && npm install && npm run dev` → http://localhost:8081
- **Orbit tests**: `cd orbit && npm test`
