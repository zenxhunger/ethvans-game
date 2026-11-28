import {
  INK,
  drawRoundedRect,
  drawCarrot,
  drawApple,
  drawBroccoliChar,
  drawBroccoliTree,
  drawSodaKing,
  drawPizza,
  drawBurger,
  drawFries,
  drawFryTower,
  drawObjectiveCrate,
  drawAimedWeapon,
  drawAimSight,
  drawCrosshair,
  drawCharacterAvatar,
} from './art.js';
import { sfx } from './audio.js';

const VS_W = 1180;
const VS_H = 700;
const PLAYER_BADGE_COLORS = ['#22c55e', '#38bdf8', '#c084fc', '#fb923c'];

// Single source of truth for playable Closet characters & their special perks!
export const CHARACTER_ROSTER = {
  healthy: [
    {
      id: 'carrot',
      name: 'Agent Carrot',
      perk: 'Balanced Hero',
      bonusHp: 0,
      swordBonus: 0,
      speedMult: 1.0,
      fireCooldown: 0.27,
      shieldRegenMult: 1.0,
      explosiveShots: false,
    },
    {
      id: 'bananaBomb',
      name: 'Banana Bomb',
      perk: 'Splash Blasts!',
      bonusHp: 0,
      swordBonus: 0,
      speedMult: 1.02,
      fireCooldown: 0.28,
      shieldRegenMult: 1.0,
      explosiveShots: true,
    },
    {
      id: 'strongStrawberry',
      name: 'Strong Strawberry',
      perk: '+2 Sword DMG',
      bonusHp: 1,
      swordBonus: 2,
      speedMult: 0.98,
      fireCooldown: 0.27,
      shieldRegenMult: 1.0,
      explosiveShots: false,
    },
    {
      id: 'waterWarrior',
      name: 'Water Warrior',
      perk: 'Fast + Shield+',
      bonusHp: 0,
      swordBonus: 0,
      speedMult: 1.16,
      fireCooldown: 0.25,
      shieldRegenMult: 1.5,
      explosiveShots: false,
    },
  ],
  junk: [
    {
      id: 'pizza',
      name: 'Captain Pizza',
      perk: 'Balanced Raider',
      bonusHp: 0,
      swordBonus: 0,
      speedMult: 1.0,
      fireCooldown: 0.27,
      shieldRegenMult: 1.0,
      explosiveShots: false,
    },
    {
      id: 'bigBurger',
      name: 'Big Burger',
      perk: '+2 Extra HP',
      bonusHp: 2,
      swordBonus: 1,
      speedMult: 0.95,
      fireCooldown: 0.27,
      shieldRegenMult: 1.15,
      explosiveShots: false,
    },
    {
      id: 'muscleMilkshake',
      name: 'Muscle Milkshake',
      perk: '+2 Sword DMG',
      bonusHp: 1,
      swordBonus: 2,
      speedMult: 0.98,
      fireCooldown: 0.27,
      shieldRegenMult: 1.0,
      explosiveShots: false,
    },
    {
      id: 'flippingFries',
      name: 'Flipping Fries',
      perk: 'Rapid Fire + Flip',
      bonusHp: 0,
      swordBonus: 0,
      speedMult: 1.14,
      fireCooldown: 0.18,
      shieldRegenMult: 1.0,
      explosiveShots: false,
    },
  ],
};

export function getCharacterDef(side, id) {
  const list = CHARACTER_ROSTER[side] || CHARACTER_ROSTER.healthy;
  return list.find((c) => c.id === id) || list[0];
}

// Single source of truth for Foodland Shop upgrades (saved per player P1-P4!)
export const SHOP_UPGRADES = [
  {
    id: 'hp',
    icon: '❤️',
    name: 'Extra Hearts',
    desc: '+1 Max HP every battle',
    costs: [40, 80, 140],
  },
  {
    id: 'sword',
    icon: '⚔️',
    name: 'Super Blade',
    desc: '+1 Sword damage',
    costs: [50, 100, 160],
  },
  {
    id: 'gun',
    icon: '🔫',
    name: 'Turbo Blaster',
    desc: '+1 Shot damage & faster fire',
    costs: [55, 110, 175],
  },
  {
    id: 'speed',
    icon: '👟',
    name: 'Rocket Sneakers',
    desc: '+10% Move speed',
    costs: [45, 90, 150],
  },
  {
    id: 'shield',
    icon: '🛡️',
    name: 'Super Shield',
    desc: '+25% Shield stamina & recharge',
    costs: [45, 90, 150],
  },
  {
    id: 'triple',
    icon: '🔱',
    name: 'Multi-Shot',
    desc: 'Fire 2 / 3 / 4 spread shots at once',
    costs: [90, 170, 260],
  },
  {
    id: 'reach',
    icon: '🌪️',
    name: 'Giant Slash',
    desc: '+22% Wider & longer sword swing',
    costs: [60, 120, 190],
  },
  {
    id: 'reflect',
    icon: '⚡',
    name: 'Super Reflect',
    desc: 'Reflected shots deal +2 DMG & explode',
    costs: [65, 130, 210],
  },
  {
    id: 'lifesteal',
    icon: '🍎',
    name: 'Victory Snack',
    desc: 'Heal +1 Heart every 5 / 4 / 3 KOs',
    costs: [70, 140, 220],
  },
  {
    id: 'magnet',
    icon: '🧲',
    name: 'Coin & Heart Magnet',
    desc: 'Pull hearts/power-ups & +25% win coins',
    costs: [55, 115, 185],
  },
];

export const COIN_REWARDS = {
  easy: { chapter: 10, bossBonus: 20, vsWin: 20 },
  medium: { chapter: 18, bossBonus: 30, vsWin: 30 },
  hard: { chapter: 25, bossBonus: 45, vsWin: 40 },
};

export const DIFFICULTIES = {
  easy: {
    key: 'easy',
    label: 'Easy',
    crates: 6,
    worldW: 1780,
    worldH: 1140,
    crateHp: 3,
    guardCount: 8,
    enemyHpScale: 0.6, // Lower opponent health (2–3 HP)
    bossHpSolo: 16,
    bossHpCoop: 22,
    alarmEvery: 3,
    alarmCount: 2,
    playerMaxHp: 6,
    enemySpeedScale: 0.82,
  },
  medium: {
    key: 'medium',
    label: 'Medium',
    crates: 15,
    worldW: 2260,
    worldH: 1460,
    crateHp: 4,
    guardCount: 14,
    enemyHpScale: 1.0, // Normal opponent health (4–5 HP)
    bossHpSolo: 26,
    bossHpCoop: 34,
    alarmEvery: 3,
    alarmCount: 3,
    playerMaxHp: 5,
    enemySpeedScale: 0.95,
  },
  hard: {
    key: 'hard',
    label: 'Hard',
    crates: 22,
    worldW: 2680,
    worldH: 1680,
    crateHp: 5,
    guardCount: 20,
    enemyHpScale: 1.55, // High opponent health (6–8 HP)
    bossHpSolo: 38,
    bossHpCoop: 48,
    alarmEvery: 4,
    alarmCount: 4,
    playerMaxHp: 5,
    enemySpeedScale: 1.05,
  },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class FoodlandGame {
  // playerMode: '1p' | 'coop' | 'vs'
  // difficulty: 'easy' | 'medium' | 'hard'
  // playerCount: 1..4
  // storyChapter: null (VS) | 1 | 2 | 3 (1P & Co-Op 3-Chapter Story Mode!)
  // vsTeams: array of 'healthy' | 'junk' per player slot (optional)
  constructor(side, {
    playerMode = '1p',
    playerCount = null,
    difficulty = 'medium',
    storyChapter = null,
    vsTeams = null,
    rosterChoices = null,
    shopUpgrades = null,
    onEnd,
    reducedMotion = false,
  }) {
    this.side = side;
    this.playerMode = playerMode;
    this.storyChapter = playerMode !== 'vs' ? storyChapter : null;
    this.diff = DIFFICULTIES[difficulty] || DIFFICULTIES.medium;
    this.shopUpgrades = shopUpgrades || {};
    this.onEnd = onEnd;
    this.reducedMotion = reducedMotion;

    const count = playerMode === '1p'
      ? 1
      : clamp(playerCount || 2, 2, 4);
    this.playerCount = count;
    this.vsKoGoal = count >= 3 ? 5 : 3;

    const defaults = [
      { healthy: 'carrot', junk: 'pizza' },
      { healthy: 'waterWarrior', junk: 'bigBurger' },
      { healthy: 'strongStrawberry', junk: 'muscleMilkshake' },
      { healthy: 'bananaBomb', junk: 'flippingFries' },
    ];
    const pickAvatar = (slotIdx, s) => {
      const key = `p${slotIdx + 1}`;
      return rosterChoices?.[key]?.[s] || defaults[slotIdx][s];
    };

    if (playerMode === 'vs') {
      this.worldW = VS_W;
      this.worldH = VS_H;
    } else if (this.storyChapter === 3) {
      // Dedicated Royal Throne Yard duel arena for Day 3 Boss Showdown!
      this.worldW = 1220;
      this.worldH = 780;
    } else if (this.storyChapter === 1 || this.storyChapter === 2) {
      this.worldW = Math.round(this.diff.worldW * 0.78);
      this.worldH = Math.round(this.diff.worldH * 0.82);
    } else {
      this.worldW = this.diff.worldW;
      this.worldH = this.diff.worldH;
    }
    this.bossGateX = this.storyChapter === 3 ? 40 : (this.storyChapter ? this.worldW - 80 : this.worldW - 420);

    this.time = 0;
    this.score = 0;
    this.shake = 0;
    this.ended = false;
    this.alarmWavesTriggered = 0;

    // Live in-game comic radio dialogue box for Story Mode!
    this.storyDialogue = null;
    this._storyMilestones = { firstCrate: false, halfCrates: false, lowHp: false };

    this.camera = { x: 0, y: 0, zoom: 1 };
    this.obstacles = [];
    this.crates = [];
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.popups = [];
    this.bossUnlocked = this.storyChapter === 3;
    this.boss = null;
    this.mouseScreen = { active: false, x: 0, y: 0 };
    this._nextEnemyId = 1;
    this._netPopups = [];
    this._netBursts = [];

    // VS mode state
    this.vsScores = { p1: 0, p2: 0 };
    this.vsPowerupTimer = 5.5;
    this.vsGuardRespawn = { p1: 0, p2: 0 };

    if (playerMode === 'vs') {
      const vsTitle = count >= 3 ? `${count}P TEAM SHOWDOWN` : '2P SHOWDOWN';
      this.bannerText = `${vsTitle} (${this.diff.label.toUpperCase()})! First team to ${this.vsKoGoal} KOs wins!`;
      this.bannerTimer = 3.6;

      const defaultSides = ['healthy', 'junk', 'healthy', 'junk'];
      const chosenSides = [];
      for (let i = 0; i < count; i++) {
        chosenSides.push(vsTeams?.[i] === 'junk' || vsTeams?.[i] === 'healthy' ? vsTeams[i] : defaultSides[i]);
      }

      const healthyIndices = chosenSides.map((s, i) => (s === 'healthy' ? i : -1)).filter((i) => i >= 0);
      const junkIndices = chosenSides.map((s, i) => (s === 'junk' ? i : -1)).filter((i) => i >= 0);

      this.players = [];
      for (let i = 0; i < count; i++) {
        const pSide = chosenSides[i];
        const isHealthyTeam = pSide === 'healthy';
        const teamList = isHealthyTeam ? healthyIndices : junkIndices;
        const posInTeam = teamList.indexOf(i);
        const y = teamList.length === 1
          ? VS_H / 2
          : (VS_H / 2 + (posInTeam - (teamList.length - 1) / 2) * 165);
        const x = isHealthyTeam ? 140 : (VS_W - 140);
        const team = isHealthyTeam ? 'p1' : 'p2';

        const pl = this._makePlayer(i + 1, x, y, pSide, pickAvatar(i, pSide), team, 5);
        pl.spawnX = x;
        pl.spawnY = y;
        pl.facing = isHealthyTeam ? 1 : -1;
        pl.aimAngle = isHealthyTeam ? 0 : Math.PI;
        this.players.push(pl);
      }
      this._buildVSArena();
    } else {
      const isHealthy = side === 'healthy';
      this.players = [];
      const spacing = count >= 4 ? 54 : 68;
      for (let i = 0; i < count; i++) {
        const offsetY = (i - (count - 1) / 2) * spacing;
        const pl = this._makePlayer(
          i + 1,
          170,
          this.worldH / 2 + offsetY,
          side,
          pickAvatar(i, side),
          'heroes',
          this.diff.playerMaxHp
        );
        this.players.push(pl);
      }

      if (this.storyChapter === 3) {
        this._buildBossDuelChapter();
      } else {
        this._buildCampaignLevel();
      }

      const heroName = this._heroCallout();
      if (this.storyChapter === 1) {
        this.bannerText = isHealthy
          ? `DAY 1 — THE FRY BORDER (${this.crates.length} Weapon Crates)`
          : `DAY 1 — THE BROCCOLI WOODS (${this.crates.length} Supply Crates)`;
        this.bannerTimer = 3.2;
        this.showStoryLine(
          isHealthy ? 'apple' : 'sodaKing',
          isHealthy ? 'Apple Guard (Radio)' : 'Soda Can King',
          isHealthy
            ? `Psst, ${heroName}! Smash the ${this.crates.length} weapon crates along the Fry Border!`
            : `${heroName}! Grab the ${this.crates.length} Healthy supply crates in the Broccoli Woods!`,
          5.0
        );
      } else if (this.storyChapter === 2) {
        this.bannerText = isHealthy
          ? `DAY 2 — THE GREASE ARMORY (${this.crates.length} Weapon Crates)`
          : `DAY 2 — VEGGIE PLAZA (${this.crates.length} Supply Crates)`;
        this.bannerTimer = 3.2;
        this.showStoryLine(
          isHealthy ? 'carrotKing' : 'sodaKing',
          isHealthy ? 'Carrot King' : 'Soda Can King',
          isHealthy
            ? `Almost there, ${heroName}! Destroy the final ${this.crates.length} weapon crates to reach the Junk King!`
            : `Veggie Plaza is right ahead, ${heroName}! Seize the final ${this.crates.length} crates!`,
          5.0
        );
      } else if (this.storyChapter === 3) {
        this.bannerText = isHealthy
          ? 'DAY 3 — DEFEAT THE SODA CAN JUNK KING!'
          : 'DAY 3 — DEFEAT THE CROWNED CARROT KING!';
        this.bannerTimer = 3.5;
        this.showStoryLine(
          isHealthy ? 'sodaKing' : 'carrotKing',
          isHealthy ? 'Soda Can Junk King' : 'Carrot King',
          isHealthy
            ? `No more hiding, ${heroName}! Taste the fizz of the Junk King!`
            : `For the Broccoli Trees and Foodland — en garde, ${heroName}!`,
          4.8
        );
      } else {
        this.bannerText = isHealthy
          ? `${this.diff.label.toUpperCase()}: Smash all ${this.diff.crates} Junk Weapon Crates!`
          : `${this.diff.label.toUpperCase()}: Capture all ${this.diff.crates} Healthy Supply Crates!`;
        this.bannerTimer = 4.0;
      }
    }
  }

  _heroCallout() {
    if (this.players.length <= 1) return this.players[0]?.charName || 'Hero';
    if (this.players.length === 2) return `${this.players[0].charName} & ${this.players[1].charName}`;
    return `${this.players[0].charName} & squad`;
  }

  showStoryLine(speaker, title, text, duration = 4.6) {
    if (!this.storyChapter) return;
    this.storyDialogue = { speaker, title, text, timer: duration, maxTimer: duration };
  }

  _makePlayer(id, x, y, side, avatar, team, baseMaxHp) {
    const def = getCharacterDef(side, avatar);
    const upg = this.shopUpgrades?.[`p${id}`] || {};
    const hpLvl = Math.max(0, Math.min(3, upg.hp || 0));
    const swordLvl = Math.max(0, Math.min(3, upg.sword || 0));
    const gunLvl = Math.max(0, Math.min(3, upg.gun || 0));
    const speedLvl = Math.max(0, Math.min(3, upg.speed || 0));
    const shieldLvl = Math.max(0, Math.min(3, upg.shield || 0));
    const tripleLvl = Math.max(0, Math.min(3, upg.triple || 0));
    const reachLvl = Math.max(0, Math.min(3, upg.reach || 0));
    const reflectLvl = Math.max(0, Math.min(3, upg.reflect || 0));
    const lifestealLvl = Math.max(0, Math.min(3, upg.lifesteal || 0));
    const magnetLvl = Math.max(0, Math.min(3, upg.magnet || 0));

    const maxHp = baseMaxHp + def.bonusHp + hpLvl;
    const maxShieldEnergy = 100 + shieldLvl * 25;
    const slashReachMult = 1 + reachLvl * 0.22;
    return {
      id,
      x,
      y,
      r: 22,
      side,
      avatar: def.id,
      charName: def.name,
      charDef: def,
      upgrades: {
        hp: hpLvl,
        sword: swordLvl,
        gun: gunLvl,
        speed: speedLvl,
        shield: shieldLvl,
        triple: tripleLvl,
        reach: reachLvl,
        reflect: reflectLvl,
        lifesteal: lifestealLvl,
        magnet: magnetLvl,
      },
      swordBonus: (def.swordBonus || 0) + swordLvl,
      gunBonus: gunLvl,
      fireCooldownBase: Math.max(0.13, (def.fireCooldown || 0.27) - gunLvl * 0.025),
      speedMult: (def.speedMult || 1) * (1 + speedLvl * 0.1),
      shieldRegenMult: (def.shieldRegenMult || 1) * (1 + shieldLvl * 0.25),
      slashReachMult,
      slashRadius: Math.round(56 * slashReachMult),
      snackKills: 0,
      maxShieldEnergy,
      team,
      hp: maxHp,
      maxHp,
      facing: 1,
      aimAngle: 0,
      activeWeapon: 'gun',
      walk: 0,
      invuln: 0,
      slashCooldown: 0,
      slashTimer: 0,
      slashAngle: 0,
      shootCooldown: 0,
      shielding: false,
      shieldEnergy: maxShieldEnergy,
      shieldBroken: 0,
      downed: false,
      reviveProgress: 0,
      respawnTimer: 0,
      tripleShotTimer: 0,
      speedBoostTimer: 0,
    };
  }

  _buildBossDuelChapter() {
    const isHealthy = this.side === 'healthy';
    const propKind = isHealthy ? 'fryTower' : 'broccoliTree';
    // 4 tactical cover pillars around the Royal Throne Arena
    for (const [x, y] of [[370, 210], [370, 570], [830, 210], [830, 570]]) {
      this.obstacles.push({ x, y, r: 34, kind: propKind });
    }
    // 2 royal bodyguards at the start of the duel
    const kinds = isHealthy ? ['pizza', 'fries'] : ['carrot', 'apple'];
    this._spawnEnemy(740, 260, kinds[0], 'enemies', true);
    this._spawnEnemy(740, 520, kinds[1], 'enemies', true);

    const extraPlayers = Math.max(0, this.playerCount - 2);
    const bossHp = this.playerMode === 'coop'
      ? this.diff.bossHpCoop + extraPlayers * 6
      : this.diff.bossHpSolo;
    this.boss = {
      x: 980,
      y: this.worldH / 2,
      r: 35,
      hp: bossHp,
      maxHp: bossHp,
      facing: -1,
      walk: 0,
      hitFlash: 0,
      attackTimer: 1.3,
      telegraphTimer: 0,
      pendingDashVx: 0,
      pendingDashVy: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVy: 0,
      dashComboLeft: 0,
      enraged: false,
      minionCooldown: 7.5,
      alive: true,
      name: isHealthy ? 'Soda Can Junk King' : 'Carrot King',
    };
  }

  _buildCampaignLevel() {
    const isHealthy = this.side === 'healthy';
    const propKind = isHealthy ? 'fryTower' : 'broccoliTree';
    const isStoryStage = this.storyChapter === 1 || this.storyChapter === 2;
    const minX = 330;
    const maxX = isStoryStage ? (this.worldW - 140) : (this.bossGateX - 110);
    const minY = 135;
    const maxY = this.worldH - 135;

    // Scenic cover obstacles neatly distributed on a staggered grid
    const obsCols = this.diff.key === 'hard' ? 4 : 3;
    const obsRows = this.diff.key === 'hard' ? 4 : 3;
    for (let c = 0; c < obsCols; c++) {
      for (let r = 0; r < obsRows; r++) {
        const x = minX + ((c + 0.5) / obsCols) * (maxX - minX) + (r % 2 === 0 ? -36 : 36);
        const y = minY + ((r + 0.5) / obsRows) * (maxY - minY);
        if (Math.abs(y - this.worldH / 2) < 110) continue;
        this.obstacles.push({ x, y, r: 34, kind: propKind });
      }
    }

    // Exact crate split across Story Day 1 + Day 2: Easy 3+3=6, Medium 7+8=15, Hard 10+12=22!
    let targetCrates = this.diff.crates;
    if (this.storyChapter === 1) {
      targetCrates = Math.floor(this.diff.crates / 2);
    } else if (this.storyChapter === 2) {
      targetCrates = Math.ceil(this.diff.crates / 2);
    }

    const cols = targetCrates <= 4 ? 2 : targetCrates <= 8 ? 3 : targetCrates <= 15 ? 4 : 6;
    const rows = Math.ceil(targetCrates / cols);
    let created = 0;
    for (let r = 0; r < rows && created < targetCrates; r++) {
      const remaining = targetCrates - created;
      const inThisRow = Math.min(cols, remaining);
      for (let c = 0; c < inThisRow; c++) {
        let cx = minX + ((c + 0.5) / inThisRow) * (maxX - minX) + ((r % 2) ? 26 : -26);
        let cy = minY + ((r + 0.5) / rows) * (maxY - minY);

        for (const ob of this.obstacles) {
          const d = Math.hypot(cx - ob.x, cy - ob.y);
          if (d < 85) {
            cy += cy < this.worldH / 2 ? -58 : 58;
          }
        }
        cx = clamp(cx, minX, maxX);
        cy = clamp(cy, minY, maxY);

        this.crates.push({
          id: created,
          x: cx,
          y: cy,
          r: 27,
          hp: this.diff.crateHp,
          maxHp: this.diff.crateHp,
          broken: false,
          hitFlash: 0,
        });
        created += 1;
      }
    }

    // Kingdom Guards defending the crates (scaled cleanly for Chapter 1 vs Chapter 2!)
    const kinds = isHealthy ? ['pizza', 'burger', 'fries'] : ['carrot', 'broccoli', 'apple'];
    const guardCount = this.storyChapter === 1
      ? Math.max(4, Math.floor(this.diff.guardCount * 0.5))
      : this.storyChapter === 2
        ? Math.max(5, Math.ceil(this.diff.guardCount * 0.65))
        : this.diff.guardCount;

    for (let i = 0; i < guardCount; i++) {
      const crate = this.crates[i % this.crates.length];
      const ang = (i * 2.39996) % (Math.PI * 2);
      const gx = clamp(crate.x + Math.cos(ang) * 95, 320, maxX + 30);
      const gy = clamp(crate.y + Math.sin(ang) * 95, 110, this.worldH - 110);
      this._spawnEnemy(gx, gy, kinds[i % kinds.length], 'enemies');
    }

    // Standard campaign (Co-Op) includes the Boss right behind the East Gate;
    // Story Mode Chapters 1 & 2 transition into Day 2 / Day 3 cutscenes instead!
    if (!isStoryStage) {
      const extraPlayers = Math.max(0, this.playerCount - 2);
      const bossHp = this.playerMode === 'coop'
        ? this.diff.bossHpCoop + extraPlayers * 6
        : this.diff.bossHpSolo;
      this.boss = {
        x: this.worldW - 210,
        y: this.worldH / 2,
        r: 35,
        hp: bossHp,
        maxHp: bossHp,
        facing: -1,
        walk: 0,
        hitFlash: 0,
        attackTimer: 1.2,
        telegraphTimer: 0,
        pendingDashVx: 0,
        pendingDashVy: 0,
        dashTimer: 0,
        dashVx: 0,
        dashVy: 0,
        dashComboLeft: 0,
        enraged: false,
        minionCooldown: 7.0,
        alive: true,
        name: isHealthy ? 'Soda Can Junk King' : 'Carrot King',
      };
    }
  }

  _buildVSArena() {
    const leftTrees = [[310, 175], [310, 525], [470, 350]];
    const rightTowers = [[VS_W - 310, 175], [VS_W - 310, 525], [VS_W - 470, 350]];
    for (const [x, y] of leftTrees) {
      this.obstacles.push({ x, y, r: 32, kind: 'broccoliTree' });
    }
    for (const [x, y] of rightTowers) {
      this.obstacles.push({ x, y, r: 32, kind: 'fryTower' });
    }

    this._spawnEnemy(250, 260, 'apple', 'p1');
    this._spawnEnemy(250, 440, 'carrot', 'p1');
    this._spawnEnemy(VS_W - 250, 260, 'fries', 'p2');
    this._spawnEnemy(VS_W - 250, 440, 'pizza', 'p2');
  }

  _spawnEnemy(x, y, kind, team = 'enemies', alerted = false) {
    const ranged = kind === 'fries' || kind === 'apple';
    const charger = kind === 'burger' || kind === 'broccoli';
    const rusher = kind === 'pizza' || kind === 'carrot';

    const baseHp = charger ? 5 : 4;
    const coopBonus = this.playerMode === 'coop' ? 1 : 0;
    const scaledHp = Math.max(2, Math.round(baseHp * this.diff.enemyHpScale) + coopBonus);
    const speedBase = charger ? 72 : ranged ? 74 : rusher ? 98 : 82;

    this.enemies.push({
      id: this._nextEnemyId++,
      x,
      y,
      homeX: x,
      homeY: y,
      kind,
      team,
      r: charger ? 24 : 21,
      hp: scaledHp,
      maxHp: scaledHp,
      speed: speedBase * this.diff.enemySpeedScale,
      ranged,
      charger,
      alerted,
      facing: team === 'p1' ? 1 : -1,
      walk: Math.random() * 5,
      shootTimer: 1.0 + Math.random() * 0.9,
      burstLeft: 0,
      burstDelay: 0,
      dashCooldown: 1.9 + Math.random() * 1.4,
      telegraphTimer: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVy: 0,
      hitFlash: 0,
      knockX: 0,
      knockY: 0,
    });
  }

  _spawnAlarmWave() {
    this.alarmWavesTriggered += 1;
    sfx.alarm();
    const isHealthy = this.side === 'healthy';
    const kinds = isHealthy ? ['pizza', 'burger', 'fries', 'pizza'] : ['carrot', 'broccoli', 'apple', 'carrot'];
    const maxEnemies = 22;
    const room = Math.max(0, maxEnemies - this.enemies.length);
    const count = Math.min(room, this.diff.alarmCount + (this.playerMode === 'coop' ? 1 : 0));
    const anchor = this.players.find((p) => !p.downed) || this.players[0];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const sx = clamp(anchor.x + Math.cos(angle) * 430, 80, this.bossGateX - 50);
      const sy = clamp(anchor.y + Math.sin(angle) * 360, 80, this.worldH - 80);
      this._spawnEnemy(sx, sy, kinds[i % kinds.length], 'enemies', true);
      this.burstParticles(sx, sy, '#ef4444', 10);
    }

    this.bannerText = `ALARM WAVE ${this.alarmWavesTriggered}! Reinforcements inbound!`;
    this.bannerTimer = 3.0;
    if (!this.reducedMotion) this.shake = 7;
  }

  get remainingCrates() {
    return this.crates.filter((c) => !c.broken).length;
  }

  get destroyedCrates() {
    return this.crates.length - this.remainingCrates;
  }

  get objectiveText() {
    if (this.playerMode === 'vs') {
      return `Healthy ${this.vsScores.p1} - ${this.vsScores.p2} Junk (First to ${this.vsKoGoal} KOs)`;
    }
    const chPrefix = this.storyChapter ? `Day ${this.storyChapter}/3 • ` : '';
    if (!this.bossUnlocked) {
      return this.side === 'healthy'
        ? `${chPrefix}Weapons: ${this.destroyedCrates} / ${this.crates.length}`
        : `${chPrefix}Supplies: ${this.destroyedCrates} / ${this.crates.length}`;
    }
    const rageTag = this.boss.enraged ? ' [RAGE!]' : '';
    return this.side === 'healthy'
      ? `${chPrefix}Soda Can King${rageTag}: ${Math.max(0, this.boss.hp)}/${this.boss.maxHp} HP`
      : `${chPrefix}Carrot King${rageTag}: ${Math.max(0, this.boss.hp)}/${this.boss.maxHp} HP`;
  }

  addPopup(x, y, text, color = '#ffd84d') {
    if (this.popups.length >= 24) this.popups.shift();
    this.popups.push({ x, y, text, color, life: 0.78, maxLife: 0.78 });
    if (this._netPopups.length < 12) this._netPopups.push([Math.round(x), Math.round(y), text, color]);
  }

  burstParticles(x, y, color, count = 10) {
    const cappedCount = Math.min(count, 14);
    if (this._netBursts.length < 10) {
      this._netBursts.push([Math.round(x), Math.round(y), color, Math.min(cappedCount, 10)]);
    }
    const maxParticles = 120;
    const overflow = this.particles.length + cappedCount - maxParticles;
    if (overflow > 0) this.particles.splice(0, overflow);
    for (let i = 0; i < cappedCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 185;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 4.5,
        color,
        life: 0.36 + Math.random() * 0.22,
      });
    }
  }

  triggerSlash(playerIndex = 0) {
    const p = this.players[playerIndex];
    if (!p || this.ended || p.downed || p.respawnTimer > 0 || p.slashCooldown > 0) return;

    p.activeWeapon = 'sword';
    p.slashCooldown = 0.27;
    p.slashTimer = 0.16;
    p.slashAngle = p.aimAngle;
    sfx.slash();

    const reachMult = p.slashReachMult || 1;
    const reach = 78 * reachMult;
    const sx = p.x + Math.cos(p.slashAngle) * (38 * reachMult);
    const sy = p.y + Math.sin(p.slashAngle) * (38 * reachMult);
    const swordEnemyDmg = 4 + (p.swordBonus ?? p.charDef?.swordBonus ?? 0);

    for (const c of this.crates) {
      if (!c.broken && Math.hypot(c.x - sx, c.y - sy) < reach) {
        this._damageCrate(c, 2 + ((p.swordBonus ?? p.charDef?.swordBonus ?? 0) > 0 ? 1 : 0));
      }
    }

    for (const e of this.enemies) {
      if (e.hp > 0 && e.team !== p.team && Math.hypot(e.x - sx, e.y - sy) < reach + e.r * 0.5) {
        this._damageEnemy(e, swordEnemyDmg, Math.cos(p.slashAngle) * 260, Math.sin(p.slashAngle) * 260, p);
      }
    }

    if (this.boss && this.bossUnlocked && this.boss.alive) {
      if (Math.hypot(this.boss.x - sx, this.boss.y - sy) < reach + this.boss.r) {
        this._damageBoss(swordEnemyDmg);
      }
    }

    if (this.playerMode === 'vs') {
      const pvpSwordDmg = 2 + ((p.upgrades?.sword || 0) >= 2 ? 1 : 0);
      for (const other of this.players) {
        if (other !== p && other.team !== p.team && !other.downed && other.respawnTimer <= 0) {
          if (Math.hypot(other.x - sx, other.y - sy) < reach + other.r * 0.5) {
            this._hurtPlayer(other, pvpSwordDmg, p.x, p.y);
          }
        }
      }
    }
  }

  triggerShoot(playerIndex = 0) {
    const p = this.players[playerIndex];
    if (!p || this.ended || p.downed || p.respawnTimer > 0 || p.shootCooldown > 0) return;

    p.activeWeapon = 'gun';
    p.shootCooldown = p.fireCooldownBase || p.charDef?.fireCooldown || 0.27;
    sfx.shoot();

    const baseAngle = p.aimAngle;
    const shotCount = Math.min(5, 1 + (p.upgrades?.triple || 0) + (p.tripleShotTimer > 0 ? 2 : 0));
    const spreadStep = shotCount >= 4 ? 0.16 : 0.21;
    const angles = [];
    for (let i = 0; i < shotCount; i++) {
      angles.push(baseAngle + (i - (shotCount - 1) / 2) * spreadStep);
    }
    // Spinach Pistol fires leafy green bolts; Hot Dog Gun fires sizzling ketchup/mustard blasts!
    const isHealthy = p.side === 'healthy';
    const shotDmg = 2 + (p.gunBonus || 0);

    for (const a of angles) {
      if (this.projectiles.length >= 60) this.projectiles.shift();
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      this.projectiles.push({
        x: p.x + dx * 28,
        y: p.y + dy * 28,
        vx: dx * 560,
        vy: dy * 560,
        r: p.charDef?.explosiveShots ? 10 : 8.5,
        dmg: shotDmg,
        explosive: Boolean(p.charDef?.explosiveShots),
        team: p.team,
        ownerPlayer: p,
        color: p.charDef?.explosiveShots ? '#facc15' : (isHealthy ? '#22c55e' : '#ef4444'),
        coreColor: p.charDef?.explosiveShots ? '#f97316' : (isHealthy ? '#bbf7d0' : '#fde047'),
        life: 1.3,
      });
    }
  }

  _damageCrate(c, dmg) {
    c.hp -= dmg;
    c.hitFlash = 0.14;
    this.burstParticles(c.x, c.y, '#facc15', 7);

    for (const e of this.enemies) {
      if (dist(e, c) < 520) e.alerted = true;
    }

    if (c.hp <= 0) {
      c.broken = true;
      this.score += 175;
      sfx.crateBreak();
      this.burstParticles(c.x, c.y, this.side === 'healthy' ? '#f97316' : '#4ade80', 18);
      this.addPopup(c.x, c.y - 16, this.side === 'healthy' ? 'SMASHED!' : 'CAPTURED!', '#ffd84d');
      if (!this.reducedMotion) this.shake = 6;

      const anyoneHurt = this.players.some((pl) => pl.hp < pl.maxHp);
      const dropChance = this.diff.key === 'easy' ? 0.65 : this.diff.key === 'medium' ? 0.48 : 0.38;
      if (anyoneHurt && Math.random() < dropChance) {
        this.pickups.push({ x: c.x, y: c.y, r: 14, kind: 'heart', life: 16 });
      }

      if (this.remainingCrates === 0) {
        if (this.storyChapter === 1 || this.storyChapter === 2) {
          this._finish({ won: true, chapterClear: true });
          return;
        }
        if (!this.bossUnlocked) {
          this.bossUnlocked = true;
          sfx.bossGate();
          this.bannerText = this.side === 'healthy'
            ? 'GATE OPEN! Soda Can Junk King awaits to the EAST!'
            : 'GATE OPEN! Crowned Carrot King awaits to the EAST!';
          this.bannerTimer = 4.6;
        }
      } else {
        // Story Mode live comic radio reactions!
        if (this.storyChapter && !this._storyMilestones.firstCrate) {
          this._storyMilestones.firstCrate = true;
          const isHealthy = this.side === 'healthy';
          const callout = this._heroCallout();
          this.showStoryLine(
            isHealthy ? 'sodaKing' : 'apple',
            isHealthy ? 'Soda Can King' : 'Apple Guard',
            isHealthy
              ? `Hey! Who's smashing my weapons?! Guards — stop ${callout}!`
              : `Alert! ${callout} is taking our supplies! Stop them!`,
            4.2
          );
        } else if (this.storyChapter && !this._storyMilestones.halfCrates && this.destroyedCrates >= Math.ceil(this.crates.length / 2)) {
          this._storyMilestones.halfCrates = true;
          const isHealthy = this.side === 'healthy';
          const callout = this._heroCallout();
          this.showStoryLine(
            isHealthy ? 'carrotKing' : 'sodaKing',
            isHealthy ? 'Carrot King' : 'Soda Can King',
            isHealthy
              ? `Halfway there, ${callout}! Only ${this.remainingCrates} crates left!`
              : `Yes! Keep pushing, ${callout} — only ${this.remainingCrates} crates left!`,
            4.2
          );
        }
        if (this.destroyedCrates % this.diff.alarmEvery === 0) {
          this._spawnAlarmWave();
        }
      }
    } else {
      sfx.hit();
      this.addPopup(c.x, c.y - 12, 'CRACK!', '#fef08a');
    }
  }

  _damageEnemy(e, dmg, kx = 0, ky = 0, killerPlayer = null) {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    e.alerted = true;
    e.knockX = kx;
    e.knockY = ky;
    sfx.hit();
    this.burstParticles(e.x, e.y, '#fbbf24', 8);
    if (e.hp <= 0) {
      this.score += 120;
      this.addPopup(e.x, e.y - 12, 'POW!', '#fde047');
      this.burstParticles(e.x, e.y, '#ef4444', 14);
      if (killerPlayer && !killerPlayer.downed && killerPlayer.upgrades?.lifesteal > 0) {
        const needed = 6 - killerPlayer.upgrades.lifesteal; // Lv1: 5, Lv2: 4, Lv3: 3
        killerPlayer.snackKills = (killerPlayer.snackKills || 0) + 1;
        if (killerPlayer.snackKills >= needed) {
          killerPlayer.snackKills = 0;
          if (killerPlayer.hp < killerPlayer.maxHp) {
            killerPlayer.hp = Math.min(killerPlayer.maxHp, killerPlayer.hp + 1);
            sfx.heal();
            this.addPopup(killerPlayer.x, killerPlayer.y - 30, '+1 SNACK!', '#86efac');
            this.burstParticles(killerPlayer.x, killerPlayer.y, '#86efac', 10);
          } else {
            this.score += 50;
            this.addPopup(killerPlayer.x, killerPlayer.y - 30, '+50 SNACK!', '#fde047');
          }
        }
      }
      const anyLow = this.players.some((pl) => pl.hp <= 2);
      if (anyLow && Math.random() < 0.3) {
        this.pickups.push({ x: e.x, y: e.y, r: 14, kind: 'heart', life: 12 });
      }
    }
  }

  _damageBoss(dmg) {
    const b = this.boss;
    b.hp -= dmg;
    b.hitFlash = 0.14;
    sfx.hit();
    this.burstParticles(b.x, b.y, '#ffd84d', 10);
    this.addPopup(b.x, b.y - 30, 'WHAM!', '#fde047');
    if (!this.reducedMotion) this.shake = 5;

    if (!b.enraged && b.hp > 0 && b.hp <= b.maxHp / 2) {
      b.enraged = true;
      sfx.rage();
      this.bannerText = `${b.name.toUpperCase()} ENTERS ROYAL RAGE!`;
      this.bannerTimer = 3.5;
      this.addPopup(b.x, b.y - 54, 'ROYAL RAGE!', '#ef4444');
      this.showStoryLine(
        this.side === 'healthy' ? 'sodaKing' : 'carrotKing',
        b.name,
        this.side === 'healthy'
          ? 'ENOUGH! Feel the full fizz of ROYAL RAGE!!'
          : 'I will never surrender Foodland — ROYAL RAGE!!',
        4.4
      );
      if (!this.reducedMotion) this.shake = 10;
      this._spawnBossMinions(this.diff.key === 'easy' ? 1 : 2);
    }

    if (b.hp <= 0) {
      b.alive = false;
      this.score += 750;
      this.burstParticles(b.x, b.y, '#ffd84d', 40);
      this._finish({ won: true });
    }
  }

  _spawnBossMinions(count) {
    const isHealthy = this.side === 'healthy';
    const kinds = isHealthy ? ['pizza', 'fries'] : ['carrot', 'apple'];
    for (let i = 0; i < count; i++) {
      const sy = this.boss.y + (i === 0 ? -150 : 150);
      this._spawnEnemy(
        clamp(this.boss.x - 110, this.bossGateX + 40, this.worldW - 80),
        clamp(sy, 110, this.worldH - 110),
        kinds[i % kinds.length],
        'enemies',
        true
      );
    }
  }

  _hurtPlayer(p, amount, srcX, srcY) {
    if (p.invuln > 0 || p.downed || p.respawnTimer > 0 || this.ended) return;

    if (p.shielding && p.shieldBroken <= 0) {
      sfx.block();
      p.shieldEnergy = Math.max(0, p.shieldEnergy - 22);
      if (p.shieldEnergy <= 0) {
        p.shieldBroken = 1.8;
        p.shielding = false;
        this.addPopup(p.x, p.y - 28, 'GUARD BREAK!', '#fca5a5');
      } else {
        this.addPopup(p.x, p.y - 26, p.side === 'healthy' ? 'EGG BLOCK!' : 'NUGGET BLOCK!', '#7dd3fc');
      }
      this.burstParticles(p.x, p.y, '#bae6fd', 8);
      return;
    }

    p.hp = Math.max(0, p.hp - amount);
    p.invuln = 0.68;
    sfx.hurt();
    if (!this.reducedMotion) this.shake = 7;
    this.addPopup(p.x, p.y - 24, 'OUCH!', '#fca5a5');

    const a = Math.atan2(p.y - srcY, p.x - srcX);
    p.x = clamp(p.x + Math.cos(a) * 26, 48, this.worldW - 48);
    p.y = clamp(p.y + Math.sin(a) * 26, 48, this.worldH - 48);

    if (this.storyChapter && p.hp <= 2 && p.hp > 0 && !this._storyMilestones.lowHp) {
      this._storyMilestones.lowHp = true;
      const isHealthy = this.side === 'healthy';
      this.showStoryLine(
        isHealthy ? 'carrotKing' : 'sodaKing',
        isHealthy ? 'Carrot King' : 'Soda Can King',
        `Hang in there, ${p.charName}! Use your Shield to reflect shots and grab hearts from crates!`,
        4.5
      );
    }

    if (p.hp <= 0) {
      if (this.playerMode === 'vs') {
        const scorerKey = p.team === 'p1' ? 'p2' : 'p1';
        this.vsScores[scorerKey] += 1;
        this.burstParticles(p.x, p.y, '#ffd84d', 24);
        this.addPopup(p.x, p.y - 30, 'KO!', '#ffd84d');
        sfx.crateBreak();
        if (this.vsScores[scorerKey] >= this.vsKoGoal) {
          this._finish({ won: true, vsWinner: scorerKey === 'p1' ? 1 : 2 });
        } else {
          p.respawnTimer = 2.2;
          const teamName = scorerKey === 'p1' ? 'Team Healthy' : 'Team Junk';
          this.bannerText = `${teamName} scores a KO! (${this.vsScores.p1} - ${this.vsScores.p2})`;
          this.bannerTimer = 2.4;
        }
      } else if (this.playerMode === 'coop') {
        p.downed = true;
        p.reviveProgress = 0;
        this.addPopup(p.x, p.y - 32, 'DOWNED!', '#ef4444');
        const allDown = this.players.every((pl) => pl.downed);
        if (allDown) {
          this._finish({ won: false });
        } else {
          this.bannerText = `P${p.id} is DOWN! Stand next to them to REVIVE!`;
          this.bannerTimer = 3.2;
        }
      } else {
        this._finish({ won: false });
      }
    }
  }

  _finish(extra) {
    this.ended = true;
    if (extra.won) sfx.victory();
    else sfx.defeat();

    this.onEnd({
      won: extra.won,
      chapterClear: Boolean(extra.chapterClear),
      storyChapter: this.storyChapter,
      vsWinner: extra.vsWinner || null,
      vsScores: { ...this.vsScores },
      winningPlayerIds: this.playerMode === 'vs'
        ? this.players.filter((pl) => pl.team === (extra.vsWinner === 1 ? 'p1' : 'p2')).map((pl) => pl.id)
        : (extra.won ? this.players.map((pl) => pl.id) : []),
      playerMode: this.playerMode,
      difficultyKey: this.diff.key,
      difficultyLabel: this.diff.label,
      side: this.side,
      score: this.score,
      cratesDone: this.destroyedCrates,
      cratesTotal: this.crates.length,
      timeSeconds: Math.round(this.time),
    });
  }

  _resolveObstacles(ent, isPlayer = false) {
    ent.x = clamp(ent.x, 48, this.worldW - 48);
    ent.y = clamp(ent.y, 48, this.worldH - 48);

    if (this.playerMode !== 'vs' && !this.storyChapter && !this.bossUnlocked && isPlayer && ent.x > this.bossGateX - 18) {
      ent.x = this.bossGateX - 18;
    }

    for (const ob of this.obstacles) {
      const dx = ent.x - ob.x;
      const dy = ent.y - ob.y;
      const d = Math.hypot(dx, dy);
      const minD = ent.r + ob.r;
      if (d > 0 && d < minD) {
        const push = minD - d;
        ent.x += (dx / d) * push;
        ent.y += (dy / d) * push;
      }
    }
  }

  _findNearestPlayerForEnemy(e) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.downed || p.respawnTimer > 0) continue;
      if (e.team === p.team) continue;
      const d = dist(e, p);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return { target: best, distance: bestD };
  }

  update(dt, inputs, viewW, viewH) {
    if (this.ended) return;

    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    if (this.storyDialogue) {
      this.storyDialogue.timer -= dt;
      if (this.storyDialogue.timer <= 0) this.storyDialogue = null;
    }

    // Track mouse screen coordinates for comic crosshair
    if (inputs[0]?.hasPointerAim) {
      this.mouseScreen.active = true;
      this.mouseScreen.x = inputs[0].pointerX;
      this.mouseScreen.y = inputs[0].pointerY;
    } else {
      this.mouseScreen.active = false;
    }

    this.players.forEach((p, idx) => {
      const inp = inputs[idx] || {};
      p.invuln = Math.max(0, p.invuln - dt);
      p.slashCooldown = Math.max(0, p.slashCooldown - dt);
      p.slashTimer = Math.max(0, p.slashTimer - dt);
      p.shootCooldown = Math.max(0, p.shootCooldown - dt);
      p.shieldBroken = Math.max(0, p.shieldBroken - dt);
      p.tripleShotTimer = Math.max(0, p.tripleShotTimer - dt);
      p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);

      if (p.respawnTimer > 0) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.hp = p.maxHp;
          p.invuln = 1.6;
          p.shieldEnergy = p.maxShieldEnergy || 100;
          p.shieldBroken = 0;
          p.x = p.spawnX ?? (p.team === 'p1' ? 140 : VS_W - 140);
          p.y = p.spawnY ?? VS_H / 2;
          this.burstParticles(p.x, p.y, '#7dd3fc', 14);
        }
        return;
      }

      if (p.downed) return;

      // Shield stamina
      const maxSh = p.maxShieldEnergy || 100;
      const wantsShield = Boolean(inp.shield) && p.shieldBroken <= 0 && p.shieldEnergy > 2;
      p.shielding = wantsShield;
      if (p.shielding) {
        p.shieldEnergy = Math.max(0, p.shieldEnergy - 44 * dt);
        if (p.shieldEnergy <= 0) {
          p.shieldBroken = 1.8;
          p.shielding = false;
          this.addPopup(p.x, p.y - 28, 'GUARD BREAK!', '#fca5a5');
        }
      } else if (p.shieldBroken <= 0) {
        p.shieldEnergy = Math.min(maxSh, p.shieldEnergy + 30 * (p.shieldRegenMult || p.charDef?.shieldRegenMult || 1) * dt);
      }

      // Dedicated aim rotation keys (Q/E for P1, U/O for P2)
      const rotInput = (inp.aimRight ? 1 : 0) - (inp.aimLeft ? 1 : 0);
      if (rotInput !== 0) {
        inp.hasPointerAim = false;
        p.aimAngle += rotInput * 3.8 * dt;
      }

      // Movement — last-key-pressed wins on opposite axes (SOCD) so pressing W always moves UP immediately!
      let mx = 0;
      if (inp.left && inp.right) mx = (inp.rightAt || 0) >= (inp.leftAt || 0) ? 1 : -1;
      else if (inp.right) mx = 1;
      else if (inp.left) mx = -1;

      let my = 0;
      if (inp.up && inp.down) my = (inp.downAt || 0) >= (inp.upAt || 0) ? 1 : -1;
      else if (inp.down) my = 1;
      else if (inp.up) my = -1;
      const mag = Math.hypot(mx, my);
      if (mag > 0) {
        mx /= mag;
        my /= mag;
        const baseSpeed = (p.speedBoostTimer > 0 ? 335 : 262) * (p.speedMult || p.charDef?.speedMult || 1);
        const speed = p.shielding ? baseSpeed * 0.58 : baseSpeed;
        p.x += mx * speed * dt;
        p.y += my * speed * dt;
        p.walk += dt;
        // Aim automatically follows your facing/movement direction (unless manually rotating with Q/E or U/O)
        if (rotInput === 0) {
          inp.hasPointerAim = false;
          p.aimAngle = Math.atan2(my, mx);
        }
      }

      // Optional 360° mouse aim when actively clicking/pointing while stationary
      if (idx === 0 && inp.hasPointerAim) {
        const worldAimX = inp.pointerX / this.camera.zoom + this.camera.x;
        const worldAimY = inp.pointerY / this.camera.zoom + this.camera.y;
        const adx = worldAimX - p.x;
        const ady = worldAimY - p.y;
        if (Math.hypot(adx, ady) > 8) {
          p.aimAngle = Math.atan2(ady, adx);
        }
      }

      p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;

      this._resolveObstacles(p, true);

      if (inp.slash) this.triggerSlash(idx);
      if (inp.shoot) this.triggerShoot(idx);
    });

    // Co-Op soft squad tether & teammate revive (supports 2–4 players!)
    if (this.playerMode === 'coop' && this.players.length >= 2) {
      const living = this.players.filter((p) => !p.downed);
      if (living.length >= 2) {
        let cx = 0;
        let cy = 0;
        for (const p of living) { cx += p.x; cy += p.y; }
        cx /= living.length;
        cy /= living.length;
        const maxRadius = 480;
        for (const p of living) {
          const d = Math.hypot(p.x - cx, p.y - cy);
          if (d > maxRadius) {
            const pull = d - maxRadius;
            p.x -= ((p.x - cx) / d) * pull;
            p.y -= ((p.y - cy) / d) * pull;
          }
        }
      }

      for (const downP of this.players) {
        if (!downP.downed) continue;
        const hasHelper = living.some((h) => dist(downP, h) < 82);
        if (hasHelper) {
          downP.reviveProgress += dt / 2.0;
          if (downP.reviveProgress >= 1) {
            downP.downed = false;
            downP.hp = Math.min(downP.maxHp, 3);
            downP.invuln = 1.6;
            downP.shieldEnergy = downP.maxShieldEnergy || 100;
            downP.reviveProgress = 0;
            sfx.revive();
            this.addPopup(downP.x, downP.y - 30, 'REVIVED!', '#86efac');
            this.burstParticles(downP.x, downP.y, '#86efac', 18);
          }
        } else {
          downP.reviveProgress = Math.max(0, downP.reviveProgress - dt * 0.4);
        }
      }
    }

    // VS Mode periodic power-ups & guard respawns
    if (this.playerMode === 'vs') {
      this.vsPowerupTimer -= dt;
      if (this.vsPowerupTimer <= 0 && this.pickups.length < 2) {
        this.vsPowerupTimer = 7.5;
        const kinds = ['triple', 'speed', 'heart'];
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        this.pickups.push({
          x: VS_W / 2 + (Math.random() - 0.5) * 90,
          y: 160 + Math.random() * (VS_H - 320),
          r: 17,
          kind,
          life: 16,
        });
        this.addPopup(VS_W / 2, 110, 'POWER-UP SPAWNED!', '#fde047');
      }

      for (const team of ['p1', 'p2']) {
        const aliveCount = this.enemies.filter((e) => e.team === team).length;
        if (aliveCount < 2) {
          this.vsGuardRespawn[team] += dt;
          if (this.vsGuardRespawn[team] > 9.5) {
            this.vsGuardRespawn[team] = 0;
            const sx = team === 'p1' ? 240 : VS_W - 240;
            const sy = Math.random() < 0.5 ? 220 : 480;
            const kind = team === 'p1'
              ? (Math.random() < 0.5 ? 'apple' : 'carrot')
              : (Math.random() < 0.5 ? 'fries' : 'pizza');
            this._spawnEnemy(sx, sy, kind, team);
          }
        }
      }
    }

    for (const c of this.crates) {
      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
    }

    // Enemies AI
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (Math.hypot(e.knockX, e.knockY) > 5) {
        e.x += e.knockX * dt;
        e.y += e.knockY * dt;
        e.knockX *= Math.pow(0.05, dt);
        e.knockY *= Math.pow(0.05, dt);
      }

      const { target, distance: dToTarget } = this._findNearestPlayerForEnemy(e);
      const aggroRange = e.alerted ? 900 : (this.playerMode === 'vs' ? 370 : 470);

      if (target && dToTarget < aggroRange) {
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const len = dToTarget || 1;
        e.facing = dx >= 0 ? 1 : -1;

        if (e.charger) {
          if (e.dashTimer > 0) {
            e.dashTimer -= dt;
            e.x += e.dashVx * dt;
            e.y += e.dashVy * dt;
            e.walk += dt * 2.2;
          } else if (e.telegraphTimer > 0) {
            e.telegraphTimer -= dt;
            if (e.telegraphTimer <= 0) {
              e.dashTimer = 0.42;
              e.dashCooldown = 2.6;
            }
          } else {
            e.x += (dx / len) * e.speed * dt;
            e.y += (dy / len) * e.speed * dt;
            e.walk += dt;
            e.dashCooldown -= dt;
            if (e.dashCooldown <= 0 && dToTarget < 310) {
              e.telegraphTimer = 0.5;
              e.dashVx = (dx / len) * 245;
              e.dashVy = (dy / len) * 245;
            }
          }
        } else {
          if (!e.ranged || dToTarget > 235) {
            e.x += (dx / len) * e.speed * dt;
            e.y += (dy / len) * e.speed * dt;
            e.walk += dt;
          } else if (e.ranged && dToTarget < 140) {
            e.x -= (dx / len) * (e.speed * 0.6) * dt;
            e.y -= (dy / len) * (e.speed * 0.6) * dt;
            e.walk += dt;
          }
        }

        if (e.ranged) {
          const burstSize = this.diff.key === 'easy' ? 2 : 3;
          if (e.burstLeft > 0) {
            e.burstDelay -= dt;
            if (e.burstDelay <= 0) {
              e.burstLeft -= 1;
              e.burstDelay = 0.16;
              const spread = (Math.random() - 0.5) * 0.12;
              const ang = Math.atan2(dy, dx) + spread;
              this.projectiles.push({
                x: e.x,
                y: e.y,
                vx: Math.cos(ang) * 335,
                vy: Math.sin(ang) * 335,
                r: 7,
                team: e.team,
                color: (e.kind === 'apple' || e.kind === 'carrot') ? '#22c55e' : '#facc15',
                life: 2.0,
              });
            }
          } else {
            e.shootTimer -= dt;
            if (e.shootTimer <= 0) {
              e.shootTimer = this.diff.key === 'easy' ? 2.4 : 2.0;
              e.burstLeft = burstSize;
              e.burstDelay = 0;
            }
          }
        }

        if (dToTarget < e.r + target.r - 2) {
          this._hurtPlayer(target, 1, e.x, e.y);
        }
      } else {
        const patX = e.homeX + Math.sin(this.time + e.homeY * 0.01) * 48;
        const patY = e.homeY + Math.cos(this.time * 0.8 + e.homeX * 0.01) * 38;
        const pdx = patX - e.x;
        const pdy = patY - e.y;
        const pd = Math.hypot(pdx, pdy);
        if (pd > 4) {
          e.x += (pdx / pd) * 34 * dt;
          e.y += (pdy / pd) * 34 * dt;
          e.walk += dt * 0.6;
        }
      }

      this._resolveObstacles(e);
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);

    // 2-Phase Kingdom Boss (NO MECH!)
    if (this.boss && this.bossUnlocked && this.boss.alive) {
      const b = this.boss;
      b.hitFlash = Math.max(0, b.hitFlash - dt);
      const { target, distance: d } = this._findNearestPlayerForEnemy({ ...b, team: 'enemies' });

      if (target) {
        const dx = target.x - b.x;
        const dy = target.y - b.y;
        const len = d || 1;
        b.facing = dx >= 0 ? 1 : -1;

        if (b.enraged) {
          b.minionCooldown -= dt;
          if (b.minionCooldown <= 0 && this.enemies.length < 6) {
            b.minionCooldown = 8.5;
            this._spawnBossMinions(this.diff.key === 'easy' ? 1 : 2);
            this.addPopup(b.x, b.y - 46, 'GUARDS!', '#fde047');
          }
        }

        if (b.dashTimer > 0) {
          b.dashTimer -= dt;
          b.x += b.dashVx * dt;
          b.y += b.dashVy * dt;
          b.walk += dt * 2.4;
          if (b.dashTimer <= 0 && b.dashComboLeft > 0) {
            b.dashComboLeft -= 1;
            b.telegraphTimer = 0.3;
            b.pendingDashVx = (dx / len) * 295;
            b.pendingDashVy = (dy / len) * 295;
          }
        } else if (b.telegraphTimer > 0) {
          b.telegraphTimer -= dt;
          if (b.telegraphTimer <= 0) {
            b.dashTimer = 0.48;
            b.dashVx = b.pendingDashVx;
            b.dashVy = b.pendingDashVy;
            this.addPopup(b.x, b.y - 42, 'CHARGE!', '#fde047');
          }
        } else if (d < 760) {
          const moveSpd = (b.enraged ? 98 : 76) * this.diff.enemySpeedScale;
          b.x += (dx / len) * moveSpd * dt;
          b.y += (dy / len) * moveSpd * dt;
          b.walk += dt;

          b.attackTimer -= dt;
          if (b.attackTimer <= 0) {
            b.attackTimer = b.enraged ? 1.3 : 1.7;
            const roll = Math.random();
            const shotColor = this.side === 'healthy' ? '#ef4444' : '#22c55e';

            if (b.enraged && roll < 0.4) {
              const base = Math.atan2(dy, dx);
              for (let i = 0; i < 8; i++) {
                const a = base + (i / 8) * Math.PI * 2;
                this.projectiles.push({
                  x: b.x,
                  y: b.y,
                  vx: Math.cos(a) * 350,
                  vy: Math.sin(a) * 350,
                  r: 9,
                  team: 'enemies',
                  color: shotColor,
                  life: 2.3,
                });
              }
              this.addPopup(b.x, b.y - 44, 'ROYAL NOVA!', '#fca5a5');
            } else if (roll < 0.68) {
              const base = Math.atan2(dy, dx);
              const spreads = this.diff.key === 'easy' ? [-0.25, 0, 0.25] : [-0.42, -0.21, 0, 0.21, 0.42];
              for (const spread of spreads) {
                this.projectiles.push({
                  x: b.x,
                  y: b.y,
                  vx: Math.cos(base + spread) * 345,
                  vy: Math.sin(base + spread) * 345,
                  r: 9,
                  team: 'enemies',
                  color: shotColor,
                  life: 2.2,
                });
              }
            } else {
              b.telegraphTimer = 0.42;
              b.pendingDashVx = (dx / len) * (b.enraged ? 300 : 250);
              b.pendingDashVy = (dy / len) * (b.enraged ? 300 : 250);
              b.dashComboLeft = b.enraged ? 1 : 0;
            }
          }
        }

        b.x = clamp(b.x, this.bossGateX + 40, this.worldW - 60);
        b.y = clamp(b.y, 110, this.worldH - 110);

        for (const p of this.players) {
          if (!p.downed && dist(b, p) < b.r + p.r - 2) {
            this._hurtPlayer(p, 1, b.x, b.y);
          }
        }
      }
    }

    // Projectiles
    for (const pr of this.projectiles) {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;

      if (pr.x < 24 || pr.x > this.worldW - 24 || pr.y < 24 || pr.y > this.worldH - 24) {
        pr.life = 0;
        continue;
      }

      for (const ob of this.obstacles) {
        if (Math.hypot(pr.x - ob.x, pr.y - ob.y) < ob.r + pr.r) {
          pr.life = 0;
          this.burstParticles(pr.x, pr.y, pr.color, 4);
          break;
        }
      }
      if (pr.life <= 0) continue;

      if (pr.team === 'heroes') {
        for (const c of this.crates) {
          if (!c.broken && Math.hypot(pr.x - c.x, pr.y - c.y) < c.r + pr.r) {
            pr.life = 0;
            this._damageCrate(c, 1);
            break;
          }
        }
        if (pr.life <= 0) continue;
      }

      for (const e of this.enemies) {
        if (e.hp > 0 && e.team !== pr.team && Math.hypot(pr.x - e.x, pr.y - e.y) < e.r + pr.r) {
          pr.life = 0;
          this._damageEnemy(e, pr.dmg || 1, pr.vx * 0.25, pr.vy * 0.25, pr.ownerPlayer || null);
          if (pr.explosive) this._bananaBlast(pr.x, pr.y, pr.team, e);
          break;
        }
      }
      if (pr.life <= 0) continue;

      if (this.boss && pr.team === 'heroes' && this.bossUnlocked && this.boss.alive) {
        if (Math.hypot(pr.x - this.boss.x, pr.y - this.boss.y) < this.boss.r + pr.r) {
          pr.life = 0;
          this._damageBoss(pr.dmg || 2);
          if (pr.explosive) this._bananaBlast(pr.x, pr.y, pr.team, null);
          continue;
        }
      }

      for (const p of this.players) {
        if (p.downed || p.respawnTimer > 0 || p.team === pr.team) continue;
        if (Math.hypot(pr.x - p.x, pr.y - p.y) < p.r + pr.r + (p.shielding ? 14 : 0)) {
          if (p.shielding && p.shieldBroken <= 0) {
            const refLvl = p.upgrades?.reflect || 0;
            const refSpd = 520 + refLvl * 90;
            pr.team = p.team;
            pr.ownerPlayer = p;
            pr.dmg = 3 + refLvl * 2;
            pr.explosive = pr.explosive || refLvl > 0;
            pr.vx = Math.cos(p.aimAngle) * refSpd;
            pr.vy = Math.sin(p.aimAngle) * refSpd;
            pr.color = refLvl > 0 ? '#facc15' : '#38bdf8';
            pr.coreColor = '#e0f2fe';
            pr.life = 1.4;
            p.shieldEnergy = Math.max(0, p.shieldEnergy - 12);
            sfx.block();
            this.addPopup(p.x, p.y - 28, refLvl > 0 ? 'SUPER REFLECT!' : 'REFLECT!', refLvl > 0 ? '#fde047' : '#7dd3fc');
          } else {
            pr.life = 0;
            this._hurtPlayer(p, 1, pr.x, pr.y);
          }
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);

    // Pickups (with Coin & Heart Magnet pull!)
    for (const pk of this.pickups) {
      pk.life -= dt;
      let pullTarget = null;
      let pullBestD = Infinity;
      for (const p of this.players) {
        if (p.downed || p.respawnTimer > 0) continue;
        const magLvl = p.upgrades?.magnet || 0;
        if (magLvl > 0) {
          const d = Math.hypot(pk.x - p.x, pk.y - p.y);
          if (d < 120 + magLvl * 75 && d < pullBestD) {
            pullBestD = d;
            pullTarget = p;
          }
        }
      }
      if (pullTarget && pullBestD > 4) {
        const pullSpd = 175 + (pullTarget.upgrades?.magnet || 1) * 65;
        pk.x += ((pullTarget.x - pk.x) / pullBestD) * pullSpd * dt;
        pk.y += ((pullTarget.y - pk.y) / pullBestD) * pullSpd * dt;
      }
      for (const p of this.players) {
        if (p.downed || p.respawnTimer > 0) continue;
        if (Math.hypot(pk.x - p.x, pk.y - p.y) < pk.r + p.r + 6) {
          pk.life = 0;
          if (pk.kind === 'heart') {
            const healAmt = this.playerMode === 'vs' ? 2 : 1;
            if (p.hp < p.maxHp) {
              p.hp = Math.min(p.maxHp, p.hp + healAmt);
              this.addPopup(p.x, p.y - 24, `+${healAmt} HEART!`, '#86efac');
            } else {
              this.score += 75;
              this.addPopup(p.x, p.y - 24, '+75 BONUS!', '#fde047');
            }
            sfx.heal();
          } else if (pk.kind === 'triple') {
            p.tripleShotTimer = 7.5;
            sfx.powerup();
            this.addPopup(p.x, p.y - 26, 'TRIPLE SHOT!', '#fde047');
          } else if (pk.kind === 'speed') {
            p.speedBoostTimer = 6.5;
            sfx.powerup();
            this.addPopup(p.x, p.y - 26, 'SUPER SPEED!', '#38bdf8');
          }
          break;
        }
      }
    }
    this.pickups = this.pickups.filter((pk) => pk.life > 0);

    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.15, dt);
      pt.vy *= Math.pow(0.15, dt);
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const pop of this.popups) {
      pop.y -= 36 * dt;
      pop.life -= dt;
    }
    this.popups = this.popups.filter((pop) => pop.life > 0);

    this._updateCamera(dt, viewW, viewH);
  }

  // Host exports compact state snapshot (~15Hz) for Online Guest (with velocities for 60fps interpolation!)
  getNetSnapshot() {
    const pops = this._netPopups.splice(0);
    const bursts = this._netBursts.splice(0);
    const snap = {
      t: Math.round(this.time * 100) / 100,
      sc: this.score,
      btm: Math.round(this.bannerTimer * 10) / 10,
      bu: this.bossUnlocked ? 1 : 0,
      vs: this.vsScores,
      pl: this.players.map((p) => ({
        x: Math.round(p.x),
        y: Math.round(p.y),
        hp: p.hp,
        mhp: p.maxHp,
        f: p.facing,
        a: Math.round(p.aimAngle * 100) / 100,
        aw: p.activeWeapon,
        w: Math.round(p.walk * 100) / 100,
        iv: Math.round(p.invuln * 100) / 100,
        st: Math.round(p.slashTimer * 100) / 100,
        sa: Math.round(p.slashAngle * 100) / 100,
        sh: p.shielding ? 1 : 0,
        se: Math.round(p.shieldEnergy),
        sb: Math.round(p.shieldBroken * 10) / 10,
        dn: p.downed ? 1 : 0,
        rp: Math.round(p.reviveProgress * 100) / 100,
        rt: Math.round(p.respawnTimer * 10) / 10,
      })),
      cr: this.crates.map((c) => [c.hp, c.broken ? 1 : 0, c.hitFlash > 0 ? 1 : 0]),
      en: this.enemies.map((e) => [
        e.id, Math.round(e.x), Math.round(e.y), e.kind, e.team, e.r,
        e.hp, e.maxHp, e.facing, Math.round(e.walk * 10) / 10,
        e.telegraphTimer > 0 ? 1 : 0, e.hitFlash > 0 ? 1 : 0,
      ]),
      bs: this.boss ? {
        x: Math.round(this.boss.x),
        y: Math.round(this.boss.y),
        hp: this.boss.hp,
        mhp: this.boss.maxHp,
        f: this.boss.facing,
        w: Math.round(this.boss.walk * 10) / 10,
        hf: this.boss.hitFlash > 0 ? 1 : 0,
        tg: this.boss.telegraphTimer > 0 ? 1 : 0,
        er: this.boss.enraged ? 1 : 0,
        al: this.boss.alive ? 1 : 0,
      } : null,
      pr: this.projectiles.slice(-45).map((pr) => [
        Math.round(pr.x), Math.round(pr.y), Math.round(pr.vx || 0), Math.round(pr.vy || 0),
        pr.r, pr.color, pr.coreColor || '',
      ]),
      pk: this.pickups.map((pk) => [Math.round(pk.x), Math.round(pk.y), pk.kind]),
      pop: pops,
      br: bursts,
    };
    if (this.bannerTimer > 0 && this.bannerText) snap.bt = this.bannerText;
    if (this.storyDialogue) {
      snap.sd = [this.storyDialogue.speaker, this.storyDialogue.title, this.storyDialogue.text, Math.round(this.storyDialogue.timer * 10) / 10];
    } else {
      snap.sd = null;
    }
    return snap;
  }

  // Online Guest applies Host state snapshot with smooth interpolation targets!
  applyNetSnapshot(s) {
    if (!s) return;
    this.time = s.t ?? this.time;
    this.score = s.sc ?? this.score;
    if (s.bt) this.bannerText = s.bt;
    this.bannerTimer = s.btm ?? 0;
    this.bossUnlocked = Boolean(s.bu);
    if (s.vs) this.vsScores = { ...s.vs };
    if (Array.isArray(s.sd)) {
      const [speaker, title, text, timer] = s.sd;
      this.storyDialogue = { speaker, title, text, timer, maxTimer: Math.max(timer, 4.5) };
    } else if ('sd' in s) {
      this.storyDialogue = null;
    }

    if (Array.isArray(s.pl)) {
      s.pl.forEach((sp, i) => {
        const p = this.players[i];
        if (!p) return;
        if (Math.hypot(sp.x - p.x, sp.y - p.y) > 180 || p._tx === undefined) {
          p.x = sp.x;
          p.y = sp.y;
        }
        p._tx = sp.x;
        p._ty = sp.y;
        p.hp = sp.hp;
        p.maxHp = sp.mhp;
        p.facing = sp.f;
        p.aimAngle = sp.a;
        p.activeWeapon = sp.aw;
        p.walk = sp.w;
        p.invuln = sp.iv;
        p.slashTimer = sp.st;
        p.slashAngle = sp.sa;
        p.shielding = Boolean(sp.sh);
        p.shieldEnergy = sp.se;
        p.shieldBroken = sp.sb;
        p.downed = Boolean(sp.dn);
        p.reviveProgress = sp.rp;
        p.respawnTimer = sp.rt;
      });
    }

    if (Array.isArray(s.cr)) {
      s.cr.forEach(([hp, broken, flash], i) => {
        const c = this.crates[i];
        if (!c) return;
        if (!c.broken && broken) sfx.crateBreak();
        c.hp = hp;
        c.broken = Boolean(broken);
        c.hitFlash = flash ? 0.12 : 0;
      });
    }

    if (Array.isArray(s.en)) {
      const prevById = new Map();
      for (const old of this.enemies) {
        if (old.id != null) prevById.set(old.id, old);
      }
      this.enemies = s.en.map(([id, x, y, kind, team, r, hp, maxHp, facing, walk, tg, hf]) => {
        const prev = prevById.get(id);
        const curX = prev && Math.hypot(x - prev.x, y - prev.y) < 160 ? prev.x : x;
        const curY = prev && Math.hypot(x - prev.x, y - prev.y) < 160 ? prev.y : y;
        return {
          id, x: curX, y: curY, _tx: x, _ty: y, kind, team, r, hp, maxHp, facing, walk,
          telegraphTimer: tg ? 0.2 : 0,
          hitFlash: hf ? 0.12 : 0,
        };
      });
    }

    if (s.bs && this.boss) {
      if (Math.hypot(s.bs.x - this.boss.x, s.bs.y - this.boss.y) > 200 || this.boss._tx === undefined) {
        this.boss.x = s.bs.x;
        this.boss.y = s.bs.y;
      }
      this.boss._tx = s.bs.x;
      this.boss._ty = s.bs.y;
      this.boss.hp = s.bs.hp;
      this.boss.maxHp = s.bs.mhp;
      this.boss.facing = s.bs.f;
      this.boss.walk = s.bs.w;
      this.boss.hitFlash = s.bs.hf ? 0.12 : 0;
      this.boss.telegraphTimer = s.bs.tg ? 0.2 : 0;
      this.boss.enraged = Boolean(s.bs.er);
      this.boss.alive = Boolean(s.bs.al);
    }

    if (Array.isArray(s.pr)) {
      this.projectiles = s.pr.map(([x, y, vx, vy, r, color, coreColor]) => ({
        x, y, vx, vy, r, color, coreColor: coreColor || null,
      }));
    }

    if (Array.isArray(s.pk)) {
      this.pickups = s.pk.map(([x, y, kind]) => ({ x, y, r: 15, kind }));
    }

    if (Array.isArray(s.pop)) {
      for (const [x, y, text, color] of s.pop) {
        if (this.popups.length >= 24) this.popups.shift();
        this.popups.push({ x, y, text, color, life: 0.75, maxLife: 0.75 });
      }
    }

    if (Array.isArray(s.br)) {
      for (const [x, y, color, count] of s.br) {
        const capped = Math.min(count, 10);
        const overflow = this.particles.length + capped - 120;
        if (overflow > 0) this.particles.splice(0, overflow);
        for (let i = 0; i < capped; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 75 + Math.random() * 170;
          this.particles.push({
            x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
            r: 3 + Math.random() * 4, color, life: 0.35 + Math.random() * 0.2,
          });
        }
      }
    }
  }

  // Smooth 60 FPS interpolation & projectile motion for Online Guests between Host snapshots!
  updateRemoteVisuals(dt, viewW, viewH) {
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    if (this.storyDialogue) {
      this.storyDialogue.timer -= dt;
      if (this.storyDialogue.timer <= 0) this.storyDialogue = null;
    }
    const lerp = Math.min(1, dt * 18);
    for (const p of this.players) {
      if (p._tx !== undefined) {
        p.x += (p._tx - p.x) * lerp;
        p.y += (p._ty - p.y) * lerp;
      }
      if (p.slashTimer > 0) p.slashTimer = Math.max(0, p.slashTimer - dt);
    }
    for (const e of this.enemies) {
      if (e._tx !== undefined) {
        e.x += (e._tx - e.x) * lerp;
        e.y += (e._ty - e.y) * lerp;
      }
    }
    if (this.boss && this.boss._tx !== undefined) {
      this.boss.x += (this.boss._tx - this.boss.x) * lerp;
      this.boss.y += (this.boss._ty - this.boss.y) * lerp;
    }
    for (const pr of this.projectiles) {
      if (pr.vx || pr.vy) {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
      }
    }
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.15, dt);
      pt.vy *= Math.pow(0.15, dt);
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const pop of this.popups) {
      pop.y -= 36 * dt;
      pop.life -= dt;
    }
    this.popups = this.popups.filter((pop) => pop.life > 0);
    this._updateCamera(dt, viewW, viewH);
  }

  _updateCamera(dt, viewW, viewH) {
    if (this.playerMode === 'vs') {
      const topSafe = 66;
      const bottomSafe = 44;
      const availW = Math.max(300, viewW - 20);
      const availH = Math.max(240, viewH - topSafe - bottomSafe);
      this.camera.zoom = Math.min(availW / VS_W, availH / VS_H);
      this.camera.x = -(viewW / this.camera.zoom - VS_W) / 2;
      this.camera.y = -(viewH / this.camera.zoom - VS_H) / 2 - (topSafe - bottomSafe) / (2 * this.camera.zoom);
      return;
    }

    const active = this.players.filter((p) => !p.downed);
    const focusList = active.length ? active : this.players;
    let avgX = 0;
    let avgY = 0;
    for (const p of focusList) {
      avgX += p.x;
      avgY += p.y;
    }
    avgX /= focusList.length;
    avgY /= focusList.length;

    let targetZoom = 1;
    if (this.playerMode === 'coop' && this.players.length >= 2) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of focusList) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const spreadX = (maxX - minX) + 340;
      const spreadY = (maxY - minY) + 270;
      targetZoom = clamp(Math.min(viewW / spreadX, viewH / spreadY, 1), 0.78, 1);
    }
    this.camera.zoom += (targetZoom - this.camera.zoom) * Math.min(1, dt * 6);

    const effW = viewW / this.camera.zoom;
    const effH = viewH / this.camera.zoom;
    const targetX = clamp(avgX - effW / 2, 0, Math.max(0, this.worldW - effW));
    const targetY = clamp(avgY - effH / 2, 0, Math.max(0, this.worldH - effH));
    this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 8);
    this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 8);
  }

  _findCompassTarget(p) {
    let best = null;
    let bestD = Infinity;
    for (const c of this.crates) {
      if (c.broken) continue;
      const d = dist(p, c);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    if (!best && this.boss && this.bossUnlocked && this.boss.alive) {
      return this.boss;
    }
    return best;
  }

  _bananaBlast(x, y, team, excludeEnemy) {
    this.burstParticles(x, y, '#f97316', 14);
    this.burstParticles(x, y, '#fde047', 10);
    this.addPopup(x, y - 22, 'BOOM!', '#fde047');
    for (const e of this.enemies) {
      if (e !== excludeEnemy && e.hp > 0 && e.team !== team && Math.hypot(e.x - x, e.y - y) < 88) {
        this._damageEnemy(e, 2, 0, 0);
      }
    }
    if (team === 'heroes') {
      for (const c of this.crates) {
        if (!c.broken && Math.hypot(c.x - x, c.y - y) < 88) {
          this._damageCrate(c, 1);
        }
      }
    }
  }

  _drawAvatar(ctx, p) {
    const flipSpin = (p.avatar === 'flippingFries' && p.slashTimer > 0)
      ? (1 - p.slashTimer / 0.16) * Math.PI * 2 * p.facing
      : 0;

    drawCharacterAvatar(ctx, p.avatar, p.x, p.y, {
      scale: 1.08,
      walk: p.walk,
      facing: p.facing,
      time: this.time,
      flipSpin,
      crying: p.downed,
      knockedOut: p.downed,
      expression: p.downed ? 'shock' : 'cool',
    });

    if (!p.downed) {
      drawAimedWeapon(ctx, p.x, p.y, {
        side: p.side,
        activeWeapon: p.activeWeapon,
        aimAngle: p.aimAngle,
        shielding: p.shielding,
        slashTimer: p.slashTimer,
      });
    }
  }

  render(ctx, viewW, viewH) {
    ctx.fillStyle = '#10172b';
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const zoom = this.camera.zoom;
    const camX = Math.round(this.camera.x);
    const camY = Math.round(this.camera.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX + sx, -camY + sy);

    // Viewport culling bounds in world coordinates (skips drawing offscreen obstacles/enemies/tiles!)
    const pad = 110;
    const visMinX = camX - pad;
    const visMinY = camY - pad;
    const visMaxX = camX + viewW / zoom + pad;
    const visMaxY = camY + viewH / zoom + pad;

    if (this.playerMode === 'vs') {
      this._renderVSGround(ctx);
    } else {
      this._renderCampaignGround(ctx, visMinX, visMinY, visMaxX, visMaxY);
    }

    for (const ob of this.obstacles) {
      if (ob.x < visMinX || ob.x > visMaxX || ob.y < visMinY || ob.y > visMaxY) continue;
      if (ob.kind === 'fryTower') drawFryTower(ctx, ob.x, ob.y, 1.05);
      else drawBroccoliTree(ctx, ob.x, ob.y, 1.05);
    }

    for (const c of this.crates) {
      if (c.broken || c.x < visMinX || c.x > visMaxX || c.y < visMinY || c.y > visMaxY) continue;
      ctx.save();
      if (c.hitFlash > 0) ctx.globalAlpha = 0.65;
      drawObjectiveCrate(ctx, c.x, c.y, this.side, this.time + c.id, c.hp / c.maxHp);
      ctx.restore();
    }

    for (const pk of this.pickups) {
      if (pk.x < visMinX || pk.x > visMaxX || pk.y < visMinY || pk.y > visMaxY) continue;
      const bob = Math.sin(this.time * 6 + pk.x) * 4;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      if (pk.kind === 'heart') {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-5, -2, 7, 0, Math.PI * 2);
        ctx.arc(5, -2, 7, 0, Math.PI * 2);
        ctx.moveTo(-11, 1);
        ctx.lineTo(0, 13);
        ctx.lineTo(11, 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = pk.kind === 'triple' ? '#facc15' : '#38bdf8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '900 12px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pk.kind === 'triple' ? '3X' : 'SPD', 0, 1);
      }
      ctx.restore();
    }

    for (const e of this.enemies) {
      if (e.x < visMinX || e.x > visMaxX || e.y < visMinY || e.y > visMaxY) continue;
      ctx.save();
      if (e.hitFlash > 0) ctx.globalAlpha = 0.55;

      if (e.telegraphTimer > 0) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = '900 22px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', e.x, e.y - 44);
      }

      if (e.kind === 'pizza') drawPizza(ctx, e.x, e.y, { walk: e.walk, facing: e.facing });
      else if (e.kind === 'burger') drawBurger(ctx, e.x, e.y, { walk: e.walk, facing: e.facing });
      else if (e.kind === 'fries') drawFries(ctx, e.x, e.y, { walk: e.walk });
      else if (e.kind === 'apple') drawApple(ctx, e.x, e.y, { walk: e.walk, facing: e.facing, hasPistol: true });
      else if (e.kind === 'broccoli') drawBroccoliChar(ctx, e.x, e.y, { walk: e.walk, facing: e.facing });
      else if (e.kind === 'carrot') drawCarrot(ctx, e.x, e.y, { walk: e.walk, facing: e.facing, hasSword: true });

      if (e.hp < e.maxHp) {
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(e.x - 18, e.y - 40, 36, 6);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(e.x - 17, e.y - 39, 34 * (e.hp / e.maxHp), 4);
      }
      ctx.restore();
    }

    if (this.boss && this.boss.alive) {
      const b = this.boss;
      ctx.save();

      if (b.enraged) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 54 + Math.sin(this.time * 10) * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (b.telegraphTimer > 0) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 64, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (b.hitFlash > 0) ctx.globalAlpha = 0.55;
      if (this.side === 'healthy') {
        drawSodaKing(ctx, b.x, b.y, { scale: 1.48, walk: b.walk, expression: 'angry', facing: b.facing });
      } else {
        drawCarrot(ctx, b.x, b.y, { scale: 1.48, isKing: true, walk: b.walk, facing: b.facing, hasSword: true, expression: 'shout' });
      }

      ctx.fillStyle = '#1b1f2a';
      drawRoundedRect(ctx, b.x - 70, b.y - 90, 140, 16, 6);
      ctx.fill();
      ctx.fillStyle = b.enraged ? '#ef4444' : '#ffd84d';
      drawRoundedRect(ctx, b.x - 67, b.y - 87, 134 * Math.max(0, b.hp / b.maxHp), 10, 4);
      ctx.fill();
      ctx.restore();
    }

    // Players
    for (const p of this.players) {
      if (p.respawnTimer > 0) continue;

      // Visible directional aim sight reticle!
      if (!p.downed) {
        const sightColor = PLAYER_BADGE_COLORS[(p.id - 1) % PLAYER_BADGE_COLORS.length];
        drawAimSight(ctx, p.x, p.y, p.aimAngle, sightColor);
      }

      ctx.save();
      if (p.downed) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 44, 0, Math.PI * 2);
        ctx.stroke();
        if (p.reviveProgress > 0) {
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.reviveProgress);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.65;
      } else if (p.invuln > 0 && Math.floor(this.time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      this._drawAvatar(ctx, p);
      ctx.restore();

      if (this.players.length > 1) {
        ctx.save();
        ctx.fillStyle = PLAYER_BADGE_COLORS[(p.id - 1) % PLAYER_BADGE_COLORS.length];
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        drawRoundedRect(ctx, p.x - 16, p.y - 60, 32, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '900 11px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`P${p.id}`, p.x, p.y - 50.5);
        ctx.restore();
      }

      if (p.downed) {
        ctx.save();
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.font = '900 13px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('REVIVE ME!', p.x, p.y + 48);
        ctx.fillText('REVIVE ME!', p.x, p.y + 48);
        ctx.restore();
        continue;
      }

      const maxSh = p.maxShieldEnergy || 100;
      if (p.shieldEnergy < maxSh - 1 || p.shieldBroken > 0) {
        ctx.save();
        ctx.fillStyle = '#1b1f2a';
        ctx.fillRect(p.x - 20, p.y + 39, 40, 6);
        ctx.fillStyle = p.shieldBroken > 0 ? '#ef4444' : '#38bdf8';
        ctx.fillRect(p.x - 19, p.y + 40, 38 * Math.min(1, p.shieldEnergy / maxSh), 4);
        ctx.restore();
      }

      if (p.slashTimer > 0) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.slashAngle);
        ctx.strokeStyle = p.side === 'healthy' ? '#fb923c' : '#facc15';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, p.slashRadius || 56, -0.95, 0.95);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      if (this.playerMode !== 'vs') {
        const target = this._findCompassTarget(p);
        if (target) {
          const a = Math.atan2(target.y - p.y, target.x - p.x);
          const ax = p.x + Math.cos(a) * 52;
          const ay = p.y + Math.sin(a) * 52;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(a);
          ctx.fillStyle = '#ffd84d';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-6, -6);
          ctx.lineTo(-3.5, 0);
          ctx.lineTo(-6, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    for (const pr of this.projectiles) {
      if (pr.x < visMinX || pr.x > visMaxX || pr.y < visMinY || pr.y > visMaxY) continue;
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (pr.coreColor) {
        ctx.fillStyle = pr.coreColor;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const pt of this.particles) {
      if (pt.x < visMinX || pt.x > visMaxX || pt.y < visMinY || pt.y > visMaxY) continue;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.popups.length > 0) {
      ctx.font = '900 18px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      for (const pop of this.popups) {
        if (pop.x < visMinX || pop.x > visMaxX || pop.y < visMinY || pop.y > visMaxY) continue;
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // Screen-space mouse aim crosshair
    if (this.mouseScreen.active && !this.ended) {
      drawCrosshair(ctx, this.mouseScreen.x, this.mouseScreen.y, '#ffd84d');
    }

    // Screen-space live comic radio dialogue box for 1-Player Story Mode!
    if (this.storyDialogue && !this.ended) {
      this._renderStoryDialogue(ctx, viewW, viewH);
    }

    // Screen-space announcement banner (skip if story dialogue is active so they never overlap)
    if (this.bannerTimer > 0 && !this.storyDialogue) {
      ctx.save();
      const isNarrow = viewW < 640;
      const bw = Math.min(viewW - 28, 600);
      const bx = (viewW - bw) / 2;
      const by = isNarrow ? 116 : 76;
      const bh = isNarrow ? 40 : 46;
      ctx.fillStyle = '#ffd84d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      drawRoundedRect(ctx, bx, by, bw, bh, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `900 ${isNarrow ? 13 : 16}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.bannerText, viewW / 2, by + bh / 2);
      ctx.restore();
    }
  }

  _renderStoryDialogue(ctx, viewW, viewH) {
    const dlg = this.storyDialogue;
    const isNarrow = viewW < 640;
    const bw = Math.min(viewW - 24, 590);
    const bh = isNarrow ? 72 : 76;
    const bx = (viewW - bw) / 2;
    const by = isNarrow ? 104 : 68;

    ctx.save();
    // Comic drop shadow
    ctx.fillStyle = INK;
    drawRoundedRect(ctx, bx + 4, by + 4, bw, bh, 16);
    ctx.fill();

    // Paper card
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    drawRoundedRect(ctx, bx, by, bw, bh, 16);
    ctx.fill();
    ctx.stroke();

    // Portrait frame on left
    const prSize = bh - 16;
    ctx.fillStyle = dlg.speaker === 'sodaKing' ? '#fee2e2' : '#dcfce7';
    drawRoundedRect(ctx, bx + 10, by + 8, prSize, prSize, 12);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx + 10, by + 8, prSize, prSize, 12);
    ctx.clip();
    const px = bx + 10 + prSize / 2;
    const py = by + 8 + prSize * 0.62;
    const ps = prSize / 82;
    if (dlg.speaker === 'carrotKing') {
      drawCarrot(ctx, px, py, { scale: ps, isKing: true, facing: 1 });
    } else if (dlg.speaker === 'sodaKing') {
      drawSodaKing(ctx, px, py, { scale: ps * 0.9, expression: 'angry', facing: 1 });
    } else if (dlg.speaker === 'apple') {
      drawApple(ctx, px, py, { scale: ps, facing: 1, hasPistol: true });
    } else {
      drawCharacterAvatar(ctx, dlg.speaker, px, py, { scale: ps, facing: 1, time: this.time });
    }
    ctx.restore();

    // Speaker name tag
    const tx = bx + 18 + prSize;
    ctx.fillStyle = '#ffd84d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.font = `900 ${isNarrow ? 11 : 12}px "Trebuchet MS", sans-serif`;
    const tagW = Math.min(ctx.measureText(dlg.title).width + 16, bw - prSize - 32);
    drawRoundedRect(ctx, tx, by + 8, tagW, 20, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(dlg.title, tx + 8, by + 18.5);

    // Wrapped comic dialogue line
    ctx.font = `700 ${isNarrow ? 12 : 14}px "Trebuchet MS", sans-serif`;
    const maxW = bw - prSize - 32;
    const words = dlg.text.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    lines.slice(0, 2).forEach((ln, idx) => {
      ctx.fillText(ln, tx + 2, by + 40 + idx * (isNarrow ? 14 : 16));
    });

    ctx.restore();
  }

  _renderCampaignGround(ctx, visMinX = 0, visMinY = 0, visMaxX = this.worldW, visMaxY = this.worldH) {
    const isHealthy = this.side === 'healthy';
    if (this.storyChapter === 3) {
      // Royal Throne Yard Duel Arena!
      ctx.fillStyle = isHealthy ? '#7f1d1d' : '#166534';
      ctx.fillRect(0, 0, this.worldW, this.worldH);
      ctx.fillStyle = isHealthy ? '#991b1b' : '#15803d';
      ctx.globalAlpha = 0.25;
      const startX = Math.max(0, Math.floor(visMinX / 110) * 110);
      const endX = Math.min(this.worldW, visMaxX);
      const startY = Math.max(0, Math.floor(visMinY / 110) * 110);
      const endY = Math.min(this.worldH, visMaxY);
      for (let gx = startX; gx < endX; gx += 110) {
        for (let gy = startY; gy < endY; gy += 110) {
          if (((gx + gy) / 110) % 2 === 0) {
            ctx.fillRect(gx, gy, 110, 110);
          }
        }
      }
      ctx.globalAlpha = 1;
      // Royal center carpet
      ctx.fillStyle = isHealthy ? '#f97316' : '#facc15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.fillRect(40, this.worldH / 2 - 75, this.worldW - 80, 150);
      ctx.strokeRect(40, this.worldH / 2 - 75, this.worldW - 80, 150);
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 8;
      ctx.strokeRect(24, 24, this.worldW - 48, this.worldH - 48);
      return;
    }

    ctx.fillStyle = isHealthy ? '#d97706' : '#4ade80';
    ctx.fillRect(Math.max(0, visMinX), Math.max(0, visMinY), Math.min(this.worldW, visMaxX) - Math.max(0, visMinX), Math.min(this.worldH, visMaxY) - Math.max(0, visMinY));

    ctx.fillStyle = isHealthy ? '#b45309' : '#22c55e';
    ctx.globalAlpha = 0.16;
    const startX = Math.max(0, Math.floor(visMinX / 120) * 120);
    const endX = Math.min(this.worldW, visMaxX);
    const startY = Math.max(0, Math.floor(visMinY / 120) * 120);
    const endY = Math.min(this.worldH, visMaxY);
    for (let gx = startX; gx < endX; gx += 120) {
      for (let gy = startY; gy < endY; gy += 120) {
        if (((gx + gy) / 120) % 2 === 0) {
          ctx.fillRect(gx, gy, 120, 120);
        }
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = isHealthy ? '#92400e' : '#fef3c7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.fillRect(0, this.worldH / 2 - 72, this.worldW, 144);
    ctx.beginPath();
    ctx.moveTo(0, this.worldH / 2 - 72);
    ctx.lineTo(this.worldW, this.worldH / 2 - 72);
    ctx.moveTo(0, this.worldH / 2 + 72);
    ctx.lineTo(this.worldW, this.worldH / 2 + 72);
    ctx.stroke();

    // Only draw the East Throne Yard Gate in non-story Co-Op campaign
    if (!this.storyChapter) {
      ctx.fillStyle = isHealthy ? '#7f1d1d' : '#166534';
      ctx.fillRect(this.bossGateX, 40, this.worldW - this.bossGateX - 40, this.worldH - 80);
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 5;
      ctx.strokeRect(this.bossGateX, 40, this.worldW - this.bossGateX - 40, this.worldH - 80);

      if (!this.bossUnlocked) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
        ctx.fillRect(this.bossGateX - 4, 40, 16, this.worldH - 80);
        ctx.fillStyle = '#fffdf5';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, this.bossGateX - 105, this.worldH / 2 - 28, 210, 56, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '900 13.5px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          isHealthy ? `SMASH ALL ${this.crates.length} WEAPONS` : `CAPTURE ALL ${this.crates.length} SUPPLIES`,
          this.bossGateX,
          this.worldH / 2 - 8
        );
        ctx.fillText('TO UNLOCK BOSS GATE!', this.bossGateX, this.worldH / 2 + 12);
      }
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, this.worldW - 40, this.worldH - 40);
  }

  _renderVSGround(ctx) {
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 0, VS_W / 2, VS_H);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(VS_W / 2, 0, VS_W / 2, VS_H);

    for (let gx = 0; gx < VS_W; gx += 100) {
      for (let gy = 0; gy < VS_H; gy += 100) {
        if (((gx + gy) / 100) % 2 === 0) {
          ctx.fillStyle = gx < VS_W / 2 ? '#22c55e' : '#c2410c';
          ctx.globalAlpha = 0.2;
          ctx.fillRect(gx, gy, 100, 100);
        }
      }
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 6;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(VS_W / 2, 20);
    ctx.lineTo(VS_W / 2, VS_H - 20);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(255, 216, 77, 0.28)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(VS_W / 2, VS_H / 2, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(27, 31, 42, 0.28)';
    ctx.font = '900 28px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HEALTHY SIDE', VS_W * 0.25, 62);
    ctx.fillText('JUNK SIDE', VS_W * 0.75, 62);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, VS_W - 40, VS_H - 40);
  }
}
