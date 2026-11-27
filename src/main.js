import { drawFoodlandBackdrop, drawCharacterAvatar } from './art.js?v=2';
import { sfx } from './audio.js?v=2';
import { CutscenePlayer } from './cutscenes.js?v=2';
import { FoodlandGame, DIFFICULTIES, CHARACTER_ROSTER, getCharacterDef } from './game.js?v=2';
import { OnlineManager, normalizeRoomCode } from './net.js?v=2';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const titleOverlay = document.getElementById('titleOverlay');
const modePills = document.querySelectorAll('.mode-switcher .mode-pill');
const diffPills = document.querySelectorAll('.diff-pill');
const modeTagline = document.getElementById('modeTagline');
const sideGrid = document.getElementById('sideGrid');
const vsPanel = document.getElementById('vsPanel');
const vsP1Name = document.getElementById('vsP1Name');
const vsP2Name = document.getElementById('vsP2Name');
const healthyTag = document.getElementById('healthyTag');
const healthyDesc = document.getElementById('healthyDesc');
const junkTag = document.getElementById('junkTag');
const junkDesc = document.getElementById('junkDesc');

const closetDialog = document.getElementById('closetDialog');
const closetSubtitle = document.getElementById('closetSubtitle');
const closetHealthyGrid = document.getElementById('closetHealthyGrid');
const closetJunkGrid = document.getElementById('closetJunkGrid');
const closetPlayerTabs = document.querySelectorAll('[data-closet-player]');

const onlineDialog = document.getElementById('onlineDialog');
const btnOnlineRoom = document.getElementById('btnOnlineRoom');
const onlineBanner = document.getElementById('onlineBanner');
const onlineDot = document.getElementById('onlineDot');
const onlineStatusText = document.getElementById('onlineStatusText');
const onlineShareBox = document.getElementById('onlineShareBox');
const onlineCodeValue = document.getElementById('onlineCodeValue');
const btnCopyRoomLink = document.getElementById('btnCopyRoomLink');
const btnHostRoom = document.getElementById('btnHostRoom');
const joinCodeInput = document.getElementById('joinCodeInput');
const btnJoinRoom = document.getElementById('btnJoinRoom');
const btnLeaveRoom = document.getElementById('btnLeaveRoom');

const cutsceneOverlay = document.getElementById('cutsceneOverlay');
const cutsceneProgress = document.getElementById('cutsceneProgress');
const btnCutscenePause = document.getElementById('btnCutscenePause');
const btnCutsceneNext = document.getElementById('btnCutsceneNext');
const btnCutsceneSkip = document.getElementById('btnCutsceneSkip');

const hudStatus = document.getElementById('hudStatus');
const hudHearts = document.getElementById('hudHearts');
const hudHeartsP2 = document.getElementById('hudHeartsP2');
const hudObjective = document.getElementById('hudObjective');
const hudScore = document.getElementById('hudScore');

const controlsBar = document.getElementById('controlsBar');
const controlsHint = document.getElementById('controlsHint');
const touchControls = document.getElementById('touchControls');

const endOverlay = document.getElementById('endOverlay');
const endBadge = document.getElementById('endBadge');
const endTitle = document.getElementById('endTitle');
const endSummary = document.getElementById('endSummary');
const endStats = document.getElementById('endStats');

const btnMenu = document.getElementById('btnMenu');
const btnSound = document.getElementById('btnSound');
const btnHelp = document.getElementById('btnHelp');
const helpDialog = document.getElementById('helpDialog');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Safari fallback for <dialog closedby="any"> & command/commandfor per modern web guidance
if (!('commandForElement' in HTMLButtonElement.prototype)) {
  document.querySelectorAll('button[command="show-modal"][commandfor]').forEach((btn) => {
    const dlg = document.getElementById(btn.getAttribute('commandfor'));
    if (dlg) {
      btn.addEventListener('click', () => {
        if (!dlg.open) dlg.showModal();
      });
    }
  });
}

if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  });
}

for (const dlg of [helpDialog, closetDialog, onlineDialog]) {
  dlg.addEventListener('close', () => {
    dlg.returnValue = '';
  });
}

// Closet character selections (persisted in localStorage)
const STORAGE_KEY = 'foodland_closet_v1';
const rosterChoices = {
  p1: { healthy: 'carrot', junk: 'pizza' },
  p2: { healthy: 'waterWarrior', junk: 'bigBurger' },
};
let closetEditingPlayer = 1;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved?.p1?.healthy) rosterChoices.p1.healthy = saved.p1.healthy;
  if (saved?.p1?.junk) rosterChoices.p1.junk = saved.p1.junk;
  if (saved?.p2?.healthy) rosterChoices.p2.healthy = saved.p2.healthy;
  if (saved?.p2?.junk) rosterChoices.p2.junk = saved.p2.junk;
} catch {
  // Ignore storage access errors in restricted contexts
}

function saveCloset() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rosterChoices));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function renderClosetGrid(container, side) {
  container.innerHTML = '';
  const pKey = closetEditingPlayer === 1 ? 'p1' : 'p2';
  const equippedId = rosterChoices[pKey][side];

  for (const ch of CHARACTER_ROSTER[side]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `char-card${ch.id === equippedId ? ' is-equipped' : ''}`;
    btn.setAttribute('aria-pressed', ch.id === equippedId ? 'true' : 'false');

    const portrait = document.createElement('canvas');
    portrait.className = 'char-portrait';
    portrait.width = 144;
    portrait.height = 144;
    const pctx = portrait.getContext('2d');
    pctx.save();
    pctx.scale(2, 2);
    drawCharacterAvatar(pctx, ch.id, 36, 40, { scale: 0.9, facing: 1, time: 0.5 });
    pctx.restore();

    const nameEl = document.createElement('span');
    nameEl.className = 'char-name';
    nameEl.textContent = ch.name;

    const perkEl = document.createElement('span');
    perkEl.className = 'char-perk';
    perkEl.textContent = ch.id === equippedId ? `✓ ${ch.perk}` : ch.perk;

    btn.append(portrait, nameEl, perkEl);
    btn.addEventListener('click', () => {
      sfx.unlock();
      sfx.click();
      rosterChoices[pKey][side] = ch.id;
      saveCloset();
      if (net.isGuest && pKey === 'p2') {
        net.send({ type: 'closet', healthy: rosterChoices.p2.healthy, junk: rosterChoices.p2.junk });
      }
      if (net.isHost) {
        net.send({ type: 'lobby', playerMode, difficulty, rosterChoices });
      }
      renderCloset();
      syncSelectors();
    });
    container.appendChild(btn);
  }
}

function renderCloset() {
  closetPlayerTabs.forEach((tab) => {
    tab.classList.toggle('is-selected', Number(tab.dataset.closetPlayer) === closetEditingPlayer);
  });
  closetSubtitle.textContent = closetEditingPlayer === 1
    ? 'Customizing Player 1 — pick your Healthy Side & Junk Side heroes!'
    : 'Customizing Player 2 (2P Co-Op & 2P VS) — pick your Healthy & Junk heroes!';
  renderClosetGrid(closetHealthyGrid, 'healthy');
  renderClosetGrid(closetJunkGrid, 'junk');
}

closetPlayerTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    sfx.unlock();
    sfx.click();
    closetEditingPlayer = Number(tab.dataset.closetPlayer);
    renderCloset();
  });
});

document.getElementById('btnHomeCloset').addEventListener('click', () => {
  sfx.unlock();
  sfx.click();
  if (net.isGuest) closetEditingPlayer = 2;
  renderCloset();
});

// Online Multiplayer Manager (WebRTC P2P via PeerJS)
const guestLocalInput = makeInput();
let netStateAccum = 0;
let netInputAccum = 0;

function sendGuestInputNow() {
  if (!net.isGuest || mode !== 'playing') return;
  net.send({
    type: 'input',
    up: guestLocalInput.up,
    down: guestLocalInput.down,
    left: guestLocalInput.left,
    right: guestLocalInput.right,
    upAt: guestLocalInput.upAt,
    downAt: guestLocalInput.downAt,
    leftAt: guestLocalInput.leftAt,
    rightAt: guestLocalInput.rightAt,
    aimLeft: guestLocalInput.aimLeft,
    aimRight: guestLocalInput.aimRight,
    slash: guestLocalInput.slash,
    shoot: guestLocalInput.shoot,
    shield: guestLocalInput.shield,
  });
}

function updateOnlineUI(info) {
  onlineDot.dataset.state = info.status;
  onlineStatusText.textContent = info.text;

  const hasRoom = Boolean(info.roomCode && (info.status === 'waiting' || info.status === 'connected'));
  onlineShareBox.hidden = !hasRoom || info.role !== 'host';
  if (hasRoom) onlineCodeValue.textContent = info.roomCode;

  btnLeaveRoom.hidden = info.status === 'offline';
  btnOnlineRoom.classList.toggle('is-connected', info.isOnline);
  btnOnlineRoom.textContent = info.isOnline
    ? `Online: ${info.roomCode}`
    : (info.status === 'waiting' ? `Waiting: ${info.roomCode}` : 'Online Room');

  if (info.isOnline) {
    onlineBanner.hidden = false;
    onlineBanner.textContent = info.role === 'host'
      ? `Online Room ${info.roomCode} • You are Host (P1) — Player 2 connected!`
      : `Online Room ${info.roomCode} • Connected as Player 2 — Waiting for Host to start!`;
    if (info.role === 'host' && playerMode === '1p') {
      playerMode = 'coop';
    }
    if (info.role === 'guest') {
      net.send({ type: 'closet', healthy: rosterChoices.p2.healthy, junk: rosterChoices.p2.junk });
    } else if (info.role === 'host') {
      net.send({ type: 'lobby', playerMode, difficulty, rosterChoices });
    }
  } else if (info.status === 'waiting') {
    onlineBanner.hidden = false;
    onlineBanner.textContent = `Room ${info.roomCode} open — Share code with Player 2 to join!`;
  } else {
    onlineBanner.hidden = true;
  }

  syncSelectors();
  syncUI();
}

const net = new OnlineManager({
  onStatus: updateOnlineUI,
  onDisconnect: () => {
    clearInputs();
    if (mode !== 'title') {
      showTitle(true);
    }
  },
  onMessage: (msg) => {
    if (net.isHost) {
      if (msg.type === 'closet') {
        if (msg.healthy) rosterChoices.p2.healthy = msg.healthy;
        if (msg.junk) rosterChoices.p2.junk = msg.junk;
        syncSelectors();
        renderCloset();
        net.send({ type: 'lobby', playerMode, difficulty, rosterChoices });
      } else if (msg.type === 'input') {
        p2Input.up = Boolean(msg.up);
        p2Input.down = Boolean(msg.down);
        p2Input.left = Boolean(msg.left);
        p2Input.right = Boolean(msg.right);
        p2Input.upAt = msg.upAt || 0;
        p2Input.downAt = msg.downAt || 0;
        p2Input.leftAt = msg.leftAt || 0;
        p2Input.rightAt = msg.rightAt || 0;
        p2Input.aimLeft = Boolean(msg.aimLeft);
        p2Input.aimRight = Boolean(msg.aimRight);
        p2Input.slash = Boolean(msg.slash);
        p2Input.shoot = Boolean(msg.shoot);
        p2Input.shield = Boolean(msg.shield);
      }
      return;
    }

    if (net.isGuest) {
      if (msg.type === 'lobby') {
        if (msg.playerMode) playerMode = msg.playerMode;
        if (msg.difficulty) difficulty = msg.difficulty;
        if (msg.rosterChoices?.p1) {
          rosterChoices.p1 = { ...msg.rosterChoices.p1 };
        }
        syncSelectors();
      } else if (msg.type === 'startCutscene') {
        if (onlineDialog.open) onlineDialog.close();
        playerMode = msg.playerMode || 'coop';
        difficulty = msg.difficulty || difficulty;
        activeSide = msg.side;
        clearInputs();
        mode = 'cutscene';
        cutscene = new CutscenePlayer(msg.side, () => {}, () => syncUI(), msg.heroes || []);
        syncUI();
      } else if (msg.type === 'cutsceneSync' && cutscene) {
        if (typeof msg.index === 'number') {
          cutscene.index = msg.index;
          cutscene.panelTime = 0;
        }
        if (typeof msg.paused === 'boolean') cutscene.paused = msg.paused;
        syncUI();
      } else if (msg.type === 'startGame') {
        if (onlineDialog.open) onlineDialog.close();
        playerMode = msg.playerMode || 'coop';
        difficulty = msg.difficulty || difficulty;
        if (msg.rosterChoices) {
          rosterChoices.p1 = { ...msg.rosterChoices.p1 };
          rosterChoices.p2 = { ...msg.rosterChoices.p2 };
        }
        startGameplay(msg.side, true);
      } else if (msg.type === 'state' && mode === 'playing' && game) {
        game.applyNetSnapshot(msg.s);
        updateHUD();
      } else if (msg.type === 'end') {
        showEndScreen(msg.result, true);
      } else if (msg.type === 'menu') {
        showTitle(true);
      }
    }
  },
});

btnHostRoom.addEventListener('click', () => {
  sfx.unlock();
  sfx.click();
  net.hostRoom();
});

btnJoinRoom.addEventListener('click', () => {
  sfx.unlock();
  sfx.click();
  net.joinRoom(joinCodeInput.value);
});

joinCodeInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    net.joinRoom(joinCodeInput.value);
  }
});

btnLeaveRoom.addEventListener('click', () => {
  sfx.click();
  net.disconnect();
});

btnCopyRoomLink.addEventListener('click', async () => {
  sfx.click();
  const url = new URL(window.location.href);
  url.searchParams.set('room', net.roomCode);
  try {
    await navigator.clipboard.writeText(url.toString());
    btnCopyRoomLink.textContent = 'Copied Link!';
    setTimeout(() => { btnCopyRoomLink.textContent = 'Copy Invite Link'; }, 1800);
  } catch {
    btnCopyRoomLink.textContent = net.roomCode;
  }
});

// App State: 'title' | 'cutscene' | 'playing' | 'end'
let mode = 'title';
let playerMode = '1p'; // '1p' | 'coop' | 'vs'
let difficulty = 'medium'; // 'easy' | 'medium' | 'hard'
let activeSide = 'healthy';
let cutscene = null;
let game = null;
let bgTime = 0;

function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    upAt: 0,
    downAt: 0,
    leftAt: 0,
    rightAt: 0,
    aimLeft: false,
    aimRight: false,
    slash: false,
    shoot: false,
    shield: false,
    hasPointerAim: false,
    pointerX: 0,
    pointerY: 0,
  };
}

let keySeq = 0;
function setDirKey(inp, dir, isDown) {
  inp[dir] = isDown;
  if (isDown) {
    keySeq += 1;
    inp[`${dir}At`] = keySeq;
  }
}

const p1Input = makeInput();
const p2Input = makeInput();

function clearInputs() {
  for (const inp of [p1Input, p2Input, guestLocalInput]) {
    inp.up = false;
    inp.down = false;
    inp.left = false;
    inp.right = false;
    inp.aimLeft = false;
    inp.aimRight = false;
    inp.slash = false;
    inp.shoot = false;
    inp.shield = false;
  }
}

// Never leave movement keys stuck if the window blurs, tab hides, or a modal opens
window.addEventListener('blur', clearInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInputs();
});

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function syncSelectors() {
  modePills.forEach((pill) => {
    pill.classList.toggle('is-selected', pill.dataset.mode === playerMode);
  });
  diffPills.forEach((pill) => {
    pill.classList.toggle('is-selected', pill.dataset.diff === difficulty);
  });

  const d = DIFFICULTIES[difficulty];
  const hpLabel = difficulty === 'easy' ? 'lower enemy HP' : difficulty === 'medium' ? 'normal enemy HP' : 'high enemy HP';
  const p1H = getCharacterDef('healthy', rosterChoices.p1.healthy).name;
  const p1J = getCharacterDef('junk', rosterChoices.p1.junk).name;
  const p2H = getCharacterDef('healthy', rosterChoices.p2.healthy).name;
  const p2J = getCharacterDef('junk', rosterChoices.p2.junk).name;

  vsP1Name.textContent = p1H;
  vsP2Name.textContent = p2J;

  if (playerMode === 'vs') {
    modeTagline.textContent = `2-Player Showdown (${d.label}: ${hpLabel} for arena guards)! Pick heroes in Closet — first to 3 KOs wins!`;
    sideGrid.hidden = true;
    vsPanel.hidden = false;
  } else if (playerMode === 'coop') {
    modeTagline.textContent = `2P Co-Op (${d.label}: ${d.crates} crates, ${hpLabel})! Customize P1 & P2 in Closet, then team up!`;
    sideGrid.hidden = false;
    vsPanel.hidden = true;
    healthyTag.textContent = `2P CO-OP • ${d.label.toUpperCase()} (${d.crates})`;
    healthyDesc.textContent = `P1 ${p1H} + P2 ${p2H} smash ${d.crates} Junk weapon crates and defeat the Soda Can King!`;
    junkTag.textContent = `2P CO-OP • ${d.label.toUpperCase()} (${d.crates})`;
    junkDesc.textContent = `P1 ${p1J} + P2 ${p2J} capture ${d.crates} Healthy supply crates and defeat the Carrot King!`;
  } else {
    modeTagline.textContent = `${d.label} Difficulty: ${d.crates} crates & ${hpLabel}. Open Closet to swap characters anytime!`;
    sideGrid.hidden = false;
    vsPanel.hidden = true;
    healthyTag.textContent = `${d.label.toUpperCase()} • ${d.crates} CRATES`;
    healthyDesc.textContent = `Playing as ${p1H}! Smash ${d.crates} Junk weapon crates and beat the Soda Can King.`;
    junkTag.textContent = `${d.label.toUpperCase()} • ${d.crates} CRATES`;
    junkDesc.textContent = `Playing as ${p1J}! Seize ${d.crates} Healthy supply crates and beat the Carrot King.`;
  }
  const isGuestLocked = net.isGuest;
  document.getElementById('pickHealthy').disabled = isGuestLocked;
  document.getElementById('pickJunk').disabled = isGuestLocked;
  document.getElementById('btnStartVS').disabled = isGuestLocked;
  modePills.forEach((pill) => {
    pill.disabled = isGuestLocked || (net.isHost && pill.dataset.mode === '1p');
  });
  diffPills.forEach((pill) => {
    pill.disabled = isGuestLocked;
  });
}

function syncUI() {
  titleOverlay.hidden = mode !== 'title';
  cutsceneOverlay.hidden = mode !== 'cutscene';
  hudStatus.hidden = mode !== 'playing';
  controlsBar.hidden = mode !== 'playing';
  // Show touch controls on touch screens in 1P OR Online (where each player has their own device!)
  touchControls.hidden = mode !== 'playing' || (playerMode !== '1p' && !net.isOnline);
  endOverlay.hidden = mode !== 'end';
  btnMenu.hidden = mode === 'title' || net.isGuest;
  hudHeartsP2.hidden = playerMode === '1p';
  hudScore.hidden = playerMode === 'vs';

  // Keep normal pointer cursor visible; aim follows facing direction on movement
  canvas.style.cursor = 'default';

  if (mode === 'playing') {
    if (net.isOnline) {
      const roleTag = net.isHost ? 'ONLINE HOST (P1)' : 'ONLINE GUEST (P2)';
      controlsHint.textContent = `${roleTag} • Move: WASD / Arrows • Sword: Space / F • Gun: G / K • Shield: Shift / H`;
    } else {
      controlsHint.textContent = playerMode === '1p'
        ? 'Move: WASD/Arrows • Aim: Facing or Q/E • Sword: Space/F/Left Click • Gun: G/Right Click • Shield: Shift/H'
        : 'P1: WASD + Q/E Aim + F Sword / G Gun / H Shield   |   P2: Arrows + U/O Aim + J Sword / K Gun / L Shield';
    }
  }

  if (mode === 'cutscene' && cutscene) {
    cutsceneProgress.textContent = cutscene.progressText;
    btnCutscenePause.textContent = cutscene.paused ? 'Play' : 'Pause';
    btnCutsceneNext.textContent = cutscene.isLastPanel ? 'Start Mission! ▸' : 'Next ▸';
    btnCutscenePause.hidden = net.isGuest;
    btnCutsceneNext.hidden = net.isGuest;
    btnCutsceneSkip.hidden = net.isGuest;
  }
}

function showTitle(fromNet = false) {
  clearInputs();
  mode = 'title';
  cutscene = null;
  game = null;
  if (net.isHost && !fromNet) {
    net.send({ type: 'menu' });
  }
  syncSelectors();
  syncUI();
}

function startSide(side) {
  if (net.isGuest) return;
  sfx.unlock();
  sfx.click();
  activeSide = side;
  clearInputs();
  mode = 'cutscene';
  const heroes = [getCharacterDef(side, rosterChoices.p1[side])];
  if (playerMode === 'coop') {
    heroes.push(getCharacterDef(side, rosterChoices.p2[side]));
  }
  if (net.isHost) {
    net.send({
      type: 'startCutscene',
      side,
      playerMode,
      difficulty,
      heroes: heroes.map((h) => ({ id: h.id, name: h.name })),
    });
  }
  cutscene = new CutscenePlayer(
    side,
    () => startGameplay(side),
    () => {
      syncUI();
      if (net.isHost && cutscene) {
        net.send({ type: 'cutsceneSync', index: cutscene.index, paused: cutscene.paused });
      }
    },
    heroes
  );
  syncUI();
}

function startGameplay(side, fromNet = false) {
  clearInputs();
  activeSide = side;
  mode = 'playing';
  cutscene = null;
  if (net.isHost && !fromNet) {
    net.send({
      type: 'startGame',
      side,
      playerMode,
      difficulty,
      rosterChoices,
    });
  }
  game = new FoodlandGame(side, {
    playerMode,
    difficulty,
    rosterChoices,
    reducedMotion,
    onEnd: (res) => showEndScreen(res, false),
  });
  syncUI();
  updateHUD();
  if (document.activeElement && document.activeElement !== canvas) {
    document.activeElement.blur();
  }
  canvas.focus({ preventScroll: true });
}

function showEndScreen(result, fromNet = false) {
  clearInputs();
  mode = 'end';
  if (net.isHost && !fromNet) {
    net.send({ type: 'end', result });
  }

  const switchBtn = document.getElementById('btnSwitchSide');
  const playAgainBtn = document.getElementById('btnPlayAgain');
  const backTitleBtn = document.getElementById('btnBackTitle');
  playAgainBtn.hidden = net.isGuest;
  backTitleBtn.hidden = net.isGuest;

  if (result.playerMode === 'vs') {
    const p1Won = result.vsWinner === 1;
    const p1Name = getCharacterDef('healthy', rosterChoices.p1.healthy).name;
    const p2Name = getCharacterDef('junk', rosterChoices.p2.junk).name;
    endBadge.textContent = `2-PLAYER SHOWDOWN (${result.difficultyLabel.toUpperCase()})`;
    endTitle.textContent = p1Won
      ? `Player 1 (${p1Name}) Wins!`
      : `Player 2 (${p2Name}) Wins!`;
    endSummary.textContent = p1Won
      ? `${p1Name} ruled the Foodland arena with the Carrot Sword & Spinach Pistol!`
      : `${p2Name} dominated Foodland with the French Fry Sword, Hot Dog Gun & Chicken Nugget Shield!`;
    endStats.innerHTML = `
      <span class="stat-chip">P1 Healthy KOs: ${result.vsScores.p1}</span>
      <span class="stat-chip">P2 Junk KOs: ${result.vsScores.p2}</span>
      <span class="stat-chip">Time: ${result.timeSeconds}s</span>
    `;
    switchBtn.hidden = true;
  } else {
    const isHealthy = result.side === 'healthy';
    switchBtn.hidden = net.isGuest;
    if (result.won) {
      endBadge.textContent = `${result.difficultyLabel.toUpperCase()} VICTORY!`;
      endTitle.textContent = isHealthy ? 'Healthy Side Wins!' : 'Junk Food Side Wins!';
      endSummary.textContent = isHealthy
        ? `You smashed all ${result.cratesTotal} Junk weapon crates and defeated the Soda Can Junk King!`
        : `You captured all ${result.cratesTotal} Healthy supply crates with your French Fry Sword & Hot Dog Gun and defeated the Carrot King!`;
    } else {
      endBadge.textContent = `${result.difficultyLabel.toUpperCase()} — MISSION FAILED`;
      endTitle.textContent = result.playerMode === 'coop' ? 'Both Heroes Down!' : 'Try Again, Hero!';
      endSummary.textContent = isHealthy
        ? 'The Junk Kingdom guards overwhelmed you. Aim your Spinach Pistol, time your Egg Shield reflects, and jump back in!'
        : 'The Healthy Kingdom guards held the line. Aim your Hot Dog Gun, block with your Chicken Nugget Shield, and raid again!';
    }
    endStats.innerHTML = `
      <span class="stat-chip">Difficulty: ${result.difficultyLabel}</span>
      <span class="stat-chip">Score: ${result.score}</span>
      <span class="stat-chip">${isHealthy ? 'Weapons Smashed' : 'Supplies Taken'}: ${result.cratesDone} / ${result.cratesTotal}</span>
      <span class="stat-chip">Time: ${result.timeSeconds}s</span>
    `;
    switchBtn.textContent = isHealthy ? 'Play Junk Food Side' : 'Play Healthy Side';
  }

  syncUI();
}

function formatHearts(p, prefix = '') {
  if (p.downed) return `${prefix}DOWN!`;
  if (p.respawnTimer > 0) return `${prefix}KO...`;
  const full = '❤️'.repeat(p.hp);
  const empty = '🤍'.repeat(Math.max(0, p.maxHp - p.hp));
  return `${prefix}${full}${empty}`;
}

function updateHUD() {
  if (!game) return;
  const isMulti = game.players.length > 1;
  hudHearts.textContent = formatHearts(game.players[0], isMulti ? 'P1 ' : '');
  if (isMulti) {
    hudHeartsP2.textContent = formatHearts(game.players[1], 'P2 ');
  }
  hudObjective.textContent = game.objectiveText;
  hudScore.textContent = `Score: ${game.score}`;
}

// Mode & Difficulty selector buttons
modePills.forEach((pill) => {
  pill.addEventListener('click', () => {
    if (net.isGuest) return;
    sfx.unlock();
    sfx.click();
    playerMode = pill.dataset.mode;
    if (net.isHost) net.send({ type: 'lobby', playerMode, difficulty, rosterChoices });
    syncSelectors();
  });
});

diffPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    if (net.isGuest) return;
    sfx.unlock();
    sfx.click();
    difficulty = pill.dataset.diff;
    if (net.isHost) net.send({ type: 'lobby', playerMode, difficulty, rosterChoices });
    syncSelectors();
  });
});

// Title launch buttons
document.getElementById('pickHealthy').addEventListener('click', () => startSide('healthy'));
document.getElementById('pickJunk').addEventListener('click', () => startSide('junk'));
document.getElementById('btnStartVS').addEventListener('click', () => {
  if (net.isGuest) return;
  sfx.unlock();
  sfx.click();
  startGameplay('healthy');
});

// Cutscene buttons
btnCutscenePause.addEventListener('click', () => {
  if (mode === 'cutscene' && cutscene && !net.isGuest) {
    cutscene.togglePause();
    syncUI();
    if (net.isHost) net.send({ type: 'cutsceneSync', index: cutscene.index, paused: cutscene.paused });
  }
});
btnCutsceneNext.addEventListener('click', () => {
  if (mode === 'cutscene' && cutscene && !net.isGuest) {
    cutscene.next();
    syncUI();
  }
});
btnCutsceneSkip.addEventListener('click', () => {
  if (mode === 'cutscene' && cutscene && !net.isGuest) {
    cutscene.skip();
  }
});

// Top bar & end screen buttons
btnMenu.addEventListener('click', () => {
  sfx.click();
  showTitle();
});
btnSound.addEventListener('click', () => {
  const on = sfx.toggle();
  btnSound.textContent = on ? 'Sound: ON' : 'Sound: OFF';
  if (on) sfx.click();
});
document.getElementById('btnPlayAgain').addEventListener('click', () => {
  sfx.click();
  startGameplay(activeSide);
});
document.getElementById('btnSwitchSide').addEventListener('click', () => {
  startSide(activeSide === 'healthy' ? 'junk' : 'healthy');
});
document.getElementById('btnBackTitle').addEventListener('click', () => {
  sfx.click();
  showTitle();
});

// Keyboard controls (supports both physical e.code and layout e.key fallback + last-key-wins SOCD)
function resolveKeyId(e) {
  if (e.code) return e.code;
  const k = (e.key || '').toLowerCase();
  const map = {
    w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD',
    q: 'KeyQ', e: 'KeyE', f: 'KeyF', g: 'KeyG', h: 'KeyH',
    u: 'KeyU', o: 'KeyO', j: 'KeyJ', k: 'KeyK', l: 'KeyL',
    ' ': 'Space', '/': 'Slash', '.': 'Period',
    arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight',
    enter: 'Enter', shift: 'ShiftLeft',
  };
  return map[k] || '';
}

function handleKey(e, isDown) {
  const code = resolveKeyId(e);
  const keyLower = (e.key || '').toLowerCase();

  // macOS swallows letter keyups while Command (Meta) is held — clear inputs on Meta release
  if (code === 'MetaLeft' || code === 'MetaRight') {
    if (!isDown) clearInputs();
    return;
  }

  if (playerMode === '1p' || net.isOnline) {
    const targetInp = net.isGuest ? guestLocalInput : p1Input;
    if (code === 'KeyW' || keyLower === 'w' || code === 'ArrowUp') { setDirKey(targetInp, 'up', isDown); e.preventDefault(); sendGuestInputNow(); return; }
    if (code === 'KeyS' || keyLower === 's' || code === 'ArrowDown') { setDirKey(targetInp, 'down', isDown); e.preventDefault(); sendGuestInputNow(); return; }
    if (code === 'KeyA' || keyLower === 'a' || code === 'ArrowLeft') { setDirKey(targetInp, 'left', isDown); e.preventDefault(); sendGuestInputNow(); return; }
    if (code === 'KeyD' || keyLower === 'd' || code === 'ArrowRight') { setDirKey(targetInp, 'right', isDown); e.preventDefault(); sendGuestInputNow(); return; }
    if (code === 'KeyQ' || keyLower === 'q' || code === 'KeyU' || keyLower === 'u') { targetInp.aimLeft = isDown; sendGuestInputNow(); return; }
    if (code === 'KeyE' || keyLower === 'e' || code === 'KeyO' || keyLower === 'o') { targetInp.aimRight = isDown; sendGuestInputNow(); return; }
    if (code === 'Space' || code === 'KeyF' || keyLower === 'f' || code === 'KeyJ' || keyLower === 'j') { targetInp.slash = isDown; e.preventDefault(); sendGuestInputNow(); return; }
    if (code === 'KeyG' || keyLower === 'g' || code === 'KeyK' || keyLower === 'k') { targetInp.shoot = isDown; e.preventDefault(); sendGuestInputNow(); return; }
    if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyH' || keyLower === 'h' || code === 'KeyL' || keyLower === 'l') { targetInp.shield = isDown; sendGuestInputNow(); return; }
    return;
  }

  // 2-Player shared keyboard mapping (P1 = WASD + Q/E + F/G/H, P2 = Arrows + U/O + J/K/L)
  // Player 1
  if (code === 'KeyW' || keyLower === 'w') { setDirKey(p1Input, 'up', isDown); e.preventDefault(); return; }
  if (code === 'KeyS' || keyLower === 's') { setDirKey(p1Input, 'down', isDown); e.preventDefault(); return; }
  if (code === 'KeyA' || keyLower === 'a') { setDirKey(p1Input, 'left', isDown); e.preventDefault(); return; }
  if (code === 'KeyD' || keyLower === 'd') { setDirKey(p1Input, 'right', isDown); e.preventDefault(); return; }
  if (code === 'KeyQ' || keyLower === 'q') { p1Input.aimLeft = isDown; return; }
  if (code === 'KeyE' || keyLower === 'e') { p1Input.aimRight = isDown; return; }
  if (code === 'KeyF' || keyLower === 'f' || code === 'Space') { p1Input.slash = isDown; e.preventDefault(); return; }
  if (code === 'KeyG' || keyLower === 'g') { p1Input.shoot = isDown; e.preventDefault(); return; }
  if (code === 'KeyH' || keyLower === 'h' || code === 'ShiftLeft') { p1Input.shield = isDown; return; }

  // Player 2
  if (code === 'ArrowUp') { setDirKey(p2Input, 'up', isDown); e.preventDefault(); return; }
  if (code === 'ArrowDown') { setDirKey(p2Input, 'down', isDown); e.preventDefault(); return; }
  if (code === 'ArrowLeft') { setDirKey(p2Input, 'left', isDown); e.preventDefault(); return; }
  if (code === 'ArrowRight') { setDirKey(p2Input, 'right', isDown); e.preventDefault(); return; }
  if (code === 'KeyU' || keyLower === 'u') { p2Input.aimLeft = isDown; return; }
  if (code === 'KeyO' || keyLower === 'o') { p2Input.aimRight = isDown; return; }
  if (code === 'KeyJ' || keyLower === 'j' || code === 'Slash' || code === 'Enter') { p2Input.slash = isDown; e.preventDefault(); return; }
  if (code === 'KeyK' || keyLower === 'k' || code === 'Period') { p2Input.shoot = isDown; e.preventDefault(); return; }
  if (code === 'KeyL' || keyLower === 'l' || code === 'ShiftRight') { p2Input.shield = isDown; return; }
}

window.addEventListener('keydown', (e) => {
  if (helpDialog.open || closetDialog.open || onlineDialog.open) return;

  if (mode === 'cutscene' && !net.isGuest && (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight')) {
    e.preventDefault();
    cutscene.next();
    syncUI();
    return;
  }

  if (mode !== 'playing') return;
  handleKey(e, true);
}, true);

window.addEventListener('keyup', (e) => {
  if (mode !== 'playing') {
    clearInputs();
    return;
  }
  handleKey(e, false);
}, true);

// Optional mouse click-to-aim & attack (movement keys always turn aim to your facing direction)
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && mode === 'playing' && e.buttons > 0) {
    p1Input.hasPointerAim = true;
    p1Input.pointerX = e.clientX;
    p1Input.pointerY = e.clientY;
  }
});

canvas.addEventListener('pointerleave', () => {
  p1Input.hasPointerAim = false;
});

canvas.addEventListener('pointerdown', (e) => {
  if (mode === 'cutscene' && cutscene) {
    cutscene.next();
    syncUI();
    return;
  }
  if (mode !== 'playing' || e.pointerType !== 'mouse') return;
  sfx.unlock();
  p1Input.hasPointerAim = true;
  p1Input.pointerX = e.clientX;
  p1Input.pointerY = e.clientY;
  if (e.button === 0 && game) game.triggerSlash(0);
  if (e.button === 2 && game) game.triggerShoot(0);
});

canvas.addEventListener('contextmenu', (e) => {
  if (mode === 'playing') e.preventDefault();
});

// Touch D-pad & Action buttons (1P mobile + Online mobile!)
document.querySelectorAll('.dpad-btn').forEach((btn) => {
  const dir = btn.dataset.dir;
  const setDir = (on) => {
    const targetInp = net.isGuest ? guestLocalInput : p1Input;
    targetInp.hasPointerAim = false;
    setDirKey(targetInp, dir, on);
    sendGuestInputNow();
    btn.classList.toggle('is-active', on);
  };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sfx.unlock();
    setDir(true);
  });
  btn.addEventListener('pointerup', () => setDir(false));
  btn.addEventListener('pointerleave', () => setDir(false));
  btn.addEventListener('pointercancel', () => setDir(false));
});

const touchSlash = document.getElementById('touchSlash');
const touchShoot = document.getElementById('touchShoot');
const touchShield = document.getElementById('touchShield');

touchSlash.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sfx.unlock();
  touchSlash.classList.add('is-active');
  if (net.isGuest) {
    guestLocalInput.slash = true;
    sendGuestInputNow();
  } else if (game) {
    game.triggerSlash(0);
  }
});
const releaseSlash = () => {
  touchSlash.classList.remove('is-active');
  if (net.isGuest) { guestLocalInput.slash = false; sendGuestInputNow(); }
};
touchSlash.addEventListener('pointerup', releaseSlash);
touchSlash.addEventListener('pointercancel', releaseSlash);

touchShoot.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sfx.unlock();
  touchShoot.classList.add('is-active');
  if (net.isGuest) {
    guestLocalInput.shoot = true;
    sendGuestInputNow();
  } else if (game) {
    game.triggerShoot(0);
  }
});
const releaseShoot = () => {
  touchShoot.classList.remove('is-active');
  if (net.isGuest) { guestLocalInput.shoot = false; sendGuestInputNow(); }
};
touchShoot.addEventListener('pointerup', releaseShoot);
touchShoot.addEventListener('pointercancel', releaseShoot);

touchShield.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sfx.unlock();
  const targetInp = net.isGuest ? guestLocalInput : p1Input;
  targetInp.shield = true;
  sendGuestInputNow();
  touchShield.classList.add('is-active');
});
const releaseShield = () => {
  const targetInp = net.isGuest ? guestLocalInput : p1Input;
  targetInp.shield = false;
  sendGuestInputNow();
  touchShield.classList.remove('is-active');
};
touchShield.addEventListener('pointerup', releaseShield);
touchShield.addEventListener('pointerleave', releaseShield);
touchShield.addEventListener('pointercancel', releaseShield);

// Main animation loop
let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;

  if (mode === 'title' || mode === 'end') {
    bgTime += reducedMotion ? dt * 0.2 : dt;
    drawFoodlandBackdrop(ctx, viewW, viewH, bgTime);
  } else if (mode === 'cutscene' && cutscene) {
    if (!helpDialog.open && !closetDialog.open && !onlineDialog.open && !net.isGuest) {
      cutscene.update(dt);
    } else if (net.isGuest) {
      // Animate cutscene characters smoothly on guest while Host drives panel transitions
      cutscene.panelTime += dt;
    }
    if (mode === 'cutscene' && cutscene) {
      cutscene.render(ctx, viewW, viewH);
    } else if (mode === 'playing' && game) {
      game.render(ctx, viewW, viewH);
      updateHUD();
    }
  } else if (mode === 'playing' && game) {
    if (net.isGuest) {
      game.updateRemoteVisuals(dt, viewW, viewH);
      netInputAccum += dt;
      if (netInputAccum >= 0.04) {
        netInputAccum = 0;
        sendGuestInputNow();
      }
    } else {
      if (!helpDialog.open && !closetDialog.open && !onlineDialog.open) {
        game.update(dt, [p1Input, p2Input], viewW, viewH);
      }
      if (net.isHost) {
        netStateAccum += dt;
        if (netStateAccum >= 1 / 24) {
          netStateAccum = 0;
          net.send({ type: 'state', s: game.getNetSnapshot() });
        }
      }
    }
    game.render(ctx, viewW, viewH);
    updateHUD();
  }

  requestAnimationFrame(loop);
}

renderCloset();
syncSelectors();
syncUI();

// Auto-fill and open Online Room dialog if user opened an invite link (?room=FOOD-XXXX)
const urlRoom = normalizeRoomCode(new URLSearchParams(window.location.search).get('room'));
if (urlRoom) {
  joinCodeInput.value = urlRoom;
  if (!onlineDialog.open) onlineDialog.showModal();
}

requestAnimationFrame(loop);
