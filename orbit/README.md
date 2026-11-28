# Orbit

> **Play online (full 11-room maze + Solo Preview with 3 bots + 2–15P online rooms):** https://zenxhunger.github.io/ethvans-game/orbit/
> **Original Turn-1 classic single-screen map (2–4P shared keyboard):** https://zenxhunger.github.io/ethvans-game/orbit/local.html
>
> On static hosting (GitHub Pages), the host browser runs the exact same `server/engine.js` in-browser and syncs remote players over TLS WebSockets (MQTT relay) plus `BroadcastChannel` for same-browser tabs. You can also run the standalone Node server locally via `npm run dev` (see Development below).

A 2–15 player space impostor game. Create a room, share its link or code, and join from separate screens. Computers and mobile phones can mix in the same room, with up to fifteen players total. Each player sees only their own role and tasks. The original shared-keyboard version is available at `/local.html`.

The expanded online station is 1800 × 1000 units, with Reactor, Security, Storage, Oxygen, Shields, and Cargo Bay added to the original five task rooms. Three tasks per crewmate rotate across the whole station each round; the close-up exploration view is preserved. The rooms are separated by solid walls and connected by winding corridors. Living players slide along walls; ghosts can pass through walls while staying within the station bounds. Movement updates each animation frame and small network corrections ease out smoothly; attacks, reports, and task interactions require an unobstructed passage. Other players and bodies are hidden behind walls during play. Existing positions outside the new floor plan recover to the nearest safe floor. The original local-only game keeps its classic map.

Each eligible player gets a 50% special-role roll, in random order, while unique roles remain available. At most one impostor gets Phantom. Crewmates can get Scientist or Noisemaker, with no duplicate special roles. Scientist can open a private alive/dead vitals panel without locations. Rooms support 2–15 players: 2–4 players get one impostor, 5–7 get two, and 8–15 get three. Impostors know their teammates and cannot kill them; crew must eject every impostor or complete all tasks. Phantom impostors become invisible to all other players for 15 seconds after each kill. Living Noisemaker crewmates get one private arrow to the next killed player’s body; the arrow clears at a meeting and cannot trigger again that round. Meetings cancel Phantom invisibility. Standard roles have no special ability.

## Play

- Host creates a room; friends enter their names and the room code. 3–4 players recommended.
- Host launches. Everyone privately reads their role during a five-second countdown, then play starts automatically.
- Your view zooms in and follows your character during play, hiding distant parts of the station. Meetings return to the station view.
- On phones, open the public invite in Safari or Chrome, enter your own name, and join the room. Drag the movement stick with one thumb and hold the action button with the other. Touch controls stay on screen in portrait and landscape. Keep the game open during the round. The Share to phone button shares the room link (or copies it when native sharing is unavailable).
- On separate devices, use WASD or arrows and hold E or Space to interact. On-screen controls also work.
- On one computer, use Add player tab and join each window as a different player in the same browser/profile. For multiple monitors, open the game in Chrome, Edge, or Safari, drag the new tab out of the tab bar, and move its window to the other screen. Embedded preview tabs cannot be detached by the website. Keep any one game window focused: it forwards each player’s keys to their own window. Coral uses WASD / E, Azure arrows / slash, Violet IJKL / O, and Gold TFGH / Y. All windows must remain open; the browser cannot receive keyboard input while another app is focused.
- Copied tabs cannot take over a player already open elsewhere; choose Join as a different player.
- The impostor waits 10 seconds before the first kill, after each kill, and after a meeting.
- Tasks take 4 seconds. Reporting and meeting calls take 0.6 seconds. Killing takes a single press or tap, with no hold; range, walls, and the 10-second cooldown still apply.
- Report nearby bodies or use the central meeting button. Each player gets one emergency meeting per round; body reports are unlimited.
- Discuss in meeting chat, then vote once within 30 seconds. Missing votes become Skip when the timer expires; voting ends early if everyone votes. The timer pauses during a disconnection. Ties and skips eject nobody. Vote results show for three seconds, then play resumes automatically without Ready buttons.
- Crewmates win by completing all tasks (including ghost tasks) or ejecting the impostor. The impostor team wins when no living crewmates remain, or when exactly one living crewmate and one living impostor remain. A two-player round therefore ends in an impostor win after the role reveal.
- Brief disconnects pause play. Refreshing the same tab restores its seat. After a 60-second absence the round ends; the remaining crew can return to the lobby. Rooms expire after two inactive hours.

## Development

Node 22 or newer. `npm install`, then `npm run dev` serves http://localhost:8081. Other devices on the same network can use this computer's LAN address and port 8081. The local server uses transient in-memory rooms; restarting it clears those rooms. Do not use the old Python static server for multiplayer.

`npm test` covers the shared-keyboard game and authoritative multiplayer rules, API concurrency, session authentication, private snapshots, reconnects, and SQLite-backed D1 queries. `npm run build` produces the Worker and static client in `dist`.

## Hosting

The hosted Worker uses a D1 binding (`DB`), with migrations generated from `db/schema.ts`. Room state uses compare-and-swap updates to avoid overwriting simultaneous inputs. Each tab holds a private seat token in sessionStorage; credentials are never part of invite links. Roles are filtered on the server. Clients batch sequenced input over HTTPS, predict their own movement immediately, reconcile server acknowledgements, and interpolate other players. Browser locks and server ownership leases prevent two windows controlling one seat. A same-origin BroadcastChannel relays shared keyboard input without sharing private seat tokens or roles. The server caps movement and uses server time for actions and cooldowns.

Site access is separate from room membership: visitors must be permitted by the Site sharing setting before an invite can open. A room code admits up to fifteen players before the round begins. There is no public room directory. Internet latency still affects remote players and actions; play is intended for small casual rooms.
