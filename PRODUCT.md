# Junk Food VS Healthy Stuff — PRODUCT.md

## Decisions
- **2026-11-26 (User confirmed)**: Title is **Junk Food VS Healthy Stuff** (by Ethan, No. 1), set on planet **Foodland** (a ringed planet split between the Healthy Side and the Junk Side).
- **2026-11-26 (User confirmed)**: Player chooses to play on either the **Healthy Side** or the **Junk Food Side** at the start ("The player gets to decide to be on the Junk Food side or the Healthy side.").
- **2026-11-26 (User confirmed)**: **Healthy Side cutscene**:
  - Starts with vegetables and fruits wearing sunglasses playing happily in the Healthy Kingdom surrounded by broccoli trees.
  - A Pizza from the Junk Side tells an Apple Guard that the Junk Side will attack their kingdom in 3 days.
  - The Apple Guard immediately reports this to the Healthy Side's Carrot King (wearing a crown).
  - The Carrot King sends the player (also a Carrot wearing sunglasses) to infiltrate the Junk Side's kingdom and steal and destroy their weapons. Then the cutscene ends and gameplay begins.
- **2026-11-26 (User confirmed)**: **Junk Side cutscene**:
  - Begins with junk food citizens (burgers, fries, pizzas) crying and having a bad time.
  - The Junk Side King — a crowned Soda Can (with curly mustache from the comic) — addresses the whole kingdom, saying they've had enough after losing homes, food, and many people, and has decided to take the Healthy Side's food, supplies, and everything we need.
  - He declares that in 3 days, they attack. Then the cutscene ends and gameplay begins.
- **2026-11-26 (User confirmed)**: **No mechs** — "no carrot mech or soda mech."
- **2026-11-26 (User confirmed)**: Project communicates in English (`AGENTS.md` overrides global Chinese preference).
- **2026-11-26 (User confirmed)**: **Much harder difficulty & local multiplayer** — "Please make the game much harder and multiplayer." Added 3 modes on the title screen (**1 Player**, **2P Co-Op**, **2P VS Battle**) and ramped up enemy count, alarm reinforcement waves, telegraphed dash-ramming guards, 3-round sniper volleys, Shield Stamina, and 2-phase enraged Kingdom Bosses (strictly on foot, no mechs).
- **2026-11-26 (User confirmed)**: **Aimable weapons, custom Junk Side weapons, and Difficulty selector** — "Make it so that you can aim the player's weapons. Also for the junk side, make the weapons so the shield is a chicken nugget, the sword is a french fry, and the gun is a hot dog. make it so you can change the difficulty. Easy: 6 crates and opponents health lower. Medium: 15 crates and opponents normal health. Hard: 22 crates and opponents high health."
- **2026-11-26 (User confirmed)**: **Closet Character Selection** — "can you add a character selection. you just press a button on the home screen called closet, you can change your character Healthy side: Banana Bomb, Strong Strawberry, Water Warrior. Junk Side: Big Burger, Marshmallow Muscle, Flipping Fries." Added a **Closet** button on the home screen opening a native `<dialog>` character picker (supporting P1 & P2) with live comic portraits and unique gameplay perks for all Healthy and Junk heroes.
- **2026-11-26 (User confirmed)**: **Online Play & GitHub Pages Hosting** — "can you make this game able to be played online" / "you can do both if that's what you want. I at least want you to do the second option". Added **Online Room-Code Multiplayer** (WebRTC P2P via lazy-loaded PeerJS 1.5.5) and published the static site to **GitHub Pages** (`https://zenxhunger.github.io/junk-food-vs-healthy-stuff/`, with raw sketchbook camera photos gitignored).
- **2026-11-26 (User confirmed)**: **Up to 4 Players Online** — "can you make the max for players abl to play 4 players". Upgraded Online Rooms to host up to **4 players** (1 Host + up to 3 Guests: P1–P4) for **2–4P Co-Op** (with squad revives, multi-hero cutscenes, and boss scaling) and **2–4P VS Team Battle** (P1 & P3 Healthy vs P2 & P4 Junk, no friendly fire, 5 KO target for 3–4P matches). Closet supports P1–P4 hero picks synced over WebRTC.
- **2026-11-26 (User confirmed)**: **1-Player Story Campaign** — "when you play 1 player, can you make it more story-like". Turned 1-Player mode into a 3-Chapter Story Campaign (**Day 1**, **Day 2**, **Day 3**) on both Healthy and Junk sides, with live in-game comic radio dialogue (with speaker portraits), between-chapter story cutscenes, a dedicated Chapter 3 Throne Duel against the King (on foot, no mechs), a 2-panel Victory Epilogue cutscene starring the equipped Closet hero, and a **Retry Chapter** option on defeat. Crate totals across Chapters 1 + 2 remain exact: Easy = 6, Medium = 15, Hard = 22.
- **2026-11-26 (User confirmed)**: **Muscle Milkshake** — "can you replace the marshmallow muscle with a character called Muscle Milkshake". Replaced Marshmallow Muscle in the Junk Side Closet roster with **Muscle Milkshake** (buff strawberry milkshake cup with whipped cream, cherry, striped bendy straw, red headband, and flexing biceps; retains `+2 Sword DMG` & `+1 HP` perks, with automatic migration for saved Closet selections).
- **2026-11-27 (User confirmed)**: **Choose Sides in VS (2–4P) & Reliable WSS Online Relay** — "can you make it able to choose sides on the vs (2-4p)? waht i mean is so when i choose sides, p1 is junk side and p2 is healthy side. also, the online room isn't working". Added per-player Healthy/Junk side toggle chips and a **Swap Sides** button in the VS matchup panel (letting P1 play Junk and P2 play Healthy, or custom 2–4P team splits). Replaced STUN-only WebRTC PeerJS in `src/net.js` with a zero-dependency pure-JS MQTT 3.1.1 client over TLS WebSockets (`wss://broker.hivemq.com:8884/mqtt` primary with `wss://broker.emqx.io:8084/mqtt` failover) plus sequenced reliable transition sync (`end`, `startCutscene`, `startGame`, `menu`) so Online Rooms connect reliably and never miss end/chapter screens across Mac Wi-Fi, iPhone 5G/cellular, Safari, Chrome, and strict NATs.
- **2026-11-27 (User confirmed)**: **Auto-Play Cutscenes Only (No Next Panel Button or Spacebar Advance)** — "can you just not have the "Next Panel" button or access to pressing the space bar to next panel". Removed the manual Next Panel button (`#btnCutsceneNext`) and disabled Spacebar / Enter / ArrowRight / canvas-click manual panel skipping during cutscenes; panels advance automatically on timer with `Pause` / `Play` and `Skip` controls only.
- **2026-11-27 (User confirmed)**: **Co-Op 3-Day Story Campaign (Local & Online 2–4P)** — "can you make the Co-op story too? Same as the 1p story". Upgraded **Co-Op Story (2–4P)** to run the exact same 3-Day Story Campaign as 1P Story (Intro cutscene → Day 1 crates → Day 2 cutscene → Day 2 crates → Day 3 pre-boss cutscene & Throne Duel against the Co-Op scaled King → 2-panel Victory Epilogue cutscene), starring the whole Co-Op squad in every cutscene and live comic radio dialogue, with Retry Chapter on defeat and full Online Room sync (chapter cutscenes + live radio dialogue).
- **2026-11-27 (User confirmed)**: **Custom Online Room Codes** — "So, Mr. Gemini, if you do an online room, they should get to pick the code." / "can you make it so you can pick your room code". Added an optional custom room code input (`#hostCodeInput`, 2–16 letters/numbers/hyphens, e.g. `PIZZA`, `ETHAN`, `TACO1`) right next to `Create Room (Host P1)` — leaving it blank still auto-generates a `FOOD-XXXX` code.
- **2026-11-27 (User confirmed)**: **Foodland Shop (Per-Player Persistent Upgrades & Battle Coin Rewards)** — "can you create a shop where you can buy upgrades, which will be saved into your player. WHat i mean is let's say player 1 buys something. the next time he plays he still has the upgrades he bought when he uses p1. You can buy the upgrades using coins that you get from winning battles." Added a **Shop** button (`#btnHomeShop` + `#btnEndShop` on End Screen) opening `#shopDialog` with P1–P4 tabs, per-player coin wallets, and 5 permanent 3-level upgrades (`Extra Hearts`, `Super Blade`, `Turbo Blaster`, `Rocket Sneakers`, `Super Shield`) saved per player in `localStorage` (`foodland_shop_v1`) and synced over Online Rooms. Winning Story chapters (Easy +30, Medium +50, Hard +75 + Day 3 Boss bonus +50/+80/+120) or VS matches (Easy +60, Medium +80, Hard +100) awards coins to the winning player(s).

## Current Design & Invariants
- **Platform**: Zero-dependency vanilla HTML5 Canvas + CSS + ES Modules web game (`index.html`, `styles.css`, `src/`), playable directly on desktop (1P or shared-keyboard 2P) and mobile/tablet (on-screen touch controls).
- **Art Direction**: Colorful hand-drawn comic book aesthetic faithful to Ethan's 3 sketchbook pages (`PXL_20261126_232853221.jpg`, `PXL_20261126_232858197.jpg`, `PXL_20261126_232904332.jpg`) — ink outlines, bold speech bubbles, ringed planet Foodland, sunglasses-wearing healthy veggies/fruits, broccoli trees, crowned Carrot King, crowned mustachioed Soda Can Junk King, Pizza scouts, Burger hills, giant Fry towers.
- **Aimable Weapons**:
  - Every player has a visible **360° aim sight / reticle** and their held weapon rotates smoothly to point along their exact `aimAngle` (mouse cursor aiming in 1P + P1 optional mouse aim, 8-way directional aiming on movement, plus dedicated aim-rotate keys `Q`/`E` for P1 and `U`/`O` for P2).
  - **Healthy Side Gear**: **Carrot Sword** (melee), **Spinach Pistol** (ranged), **Egg Shield** (block & reflect).
  - **Junk Side Gear**: **French Fry Sword** (melee), **Hot Dog Gun** (ranged), **Chicken Nugget Shield** (block & reflect).
- **Difficulty Selector (Easy / Medium / Hard)**:
  - **Easy**: **6 crates**, lower opponent health (guards 2–3 HP, crates 3 HP, Boss 16 HP solo / 22 HP Co-Op).
  - **Medium**: **15 crates**, normal opponent health (guards 4–5 HP, crates 4 HP, Boss 26 HP solo / 34 HP Co-Op).
  - **Hard**: **22 crates**, high opponent health (guards 6–8 HP, crates 5 HP, Boss 38 HP solo / 48 HP Co-Op).
- **Game Modes & Flow**:
  1. **Title & Mode/Difficulty/Side Select Screen**: Interactive ringed planet Foodland with mode selector (**1 Player**, **2P Co-Op**, **2P VS Battle**), difficulty selector (**Easy 6**, **Medium 15**, **Hard 22**), and **Healthy Side** / **Junk Food Side** cards (or direct **2P VS Showdown** launch).
  2. **Animated Comic Cutscene** (1P & 2–4P Co-Op): Multi-panel animated storybook cutscene tailored to the chosen side, with comic speech bubbles, animated characters, procedural sound effects, automatic panel-to-panel scene advancing (with bottom progress bar + Pause/Play button), plus `Skip` (no manual Next Panel button or Spacebar advance).
  3. **Campaign Missions (Solo & 2P Co-Op)**:
     - **Healthy Side**: P1 **Agent Carrot** (+ P2 **Apple Guard** in Co-Op, both wearing sunglasses) infiltrates the Junk Kingdom to smash all 6 / 15 / 22 Weapon Crates and defeat the 2-phase **Soda Can Junk King** (on foot, no mech).
     - **Junk Side**: P1 **Captain Pizza** (+ P2 **Burger Brawler** in Co-Op) wields the **French Fry Sword**, **Hot Dog Gun**, and **Chicken Nugget Shield** to raid the Healthy Kingdom, capture all 6 / 15 / 22 Supply Crates, and defeat the 2-phase **Crowned Carrot King** (on foot, no mech).
     - **Combat & Teamwork**: Telegraphed dash-ramming Burgers/Broccoli Brutes, 3-round burst-firing Fries/Apple snipers, Alarm Reinforcement Waves, limited **Shield Stamina** bar (rewards timed projectile reflects), Boss Phase 2 (**ROYAL RAGE!** at <=50% HP), and 2-second proximity **Revive** in 2P Co-Op.
  4. **2-Player VS Battle Arena**: P1 (**Agent Carrot — Healthy**) vs P2 (**Captain Pizza — Junk**) on a split Foodland battlefield with patrolling AI guards (scaled by difficulty) and center bridge power-ups (Triple Shot, Speed Boost, Heart). First to **3 KOs** wins!
  5. **Victory / Game Over Overlay**: Clear score/KO/difficulty/time summary, Play Again, Switch Sides, or Back to Foodland.
- **Invariants**:
  - Carrot King ALWAYS wears his crown; Soda Can Junk King ALWAYS wears his crown and curly mustache.
  - Healthy vegetables and fruits ALWAYS wear sunglasses.
  - Zero carrot mechs or soda mechs anywhere in cutscenes, art, or gameplay.
  - Zero console errors; works offline with zero build step (served via any static HTTP server).

## Explicit Non-Goals
- No Carrot Mech, Soda Mech, or Size-o-tron giant robots (explicitly excluded by user).
- No backend server, accounts, or paid services.
- No heavy build toolchain or external asset downloads required to run.

## Acceptance Criteria
- Player can choose **1 Player**, **2P Co-Op**, or **2P VS Battle** on the Foodland title screen.
- Picking **Healthy Side** or **Junk Food Side** in 1P or 2P Co-Op plays the full side-specific comic cutscene and transitions cleanly into Hard Mode gameplay.
- In **2P Co-Op**, both P1 (`WASD` + `F/G/H`) and P2 (`Arrows` + `J/K/L`) move, slash, shoot, shield, and can revive each other with separate HUD health displays.
- In **2P VS Battle**, P1 (Agent Carrot) and P2 (Captain Pizza) battle head-to-head on split Foodland with AI guards, center power-ups, KO scoring, and victory at 3 KOs.
- Hard Mode presents a genuine challenge: alarm reinforcement waves, faster/smarter guards, shield stamina, and 2-phase Boss Kings (no mechs).
- Works cleanly on desktop and mobile viewports with 0 console errors.
