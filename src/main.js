import { drawFoodlandBackdrop, drawCharacterAvatar } from './art.js?v=18';
import { sfx } from './audio.js?v=18';
import { CutscenePlayer } from './cutscenes.js?v=18';
import { FoodlandGame, DIFFICULTIES, CHARACTER_ROSTER, getCharacterDef, SHOP_UPGRADES, COIN_REWARDS } from './game.js?v=18';
import { OnlineManager, normalizeRoomCode, buildInviteUrl, MAX_ONLINE_PLAYERS } from './net.js?v=18';
import { AccountStore, makeEmptyUpgrades } from './accounts.js?v=18';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

// UI Elements
const titleOverlay = document.getElementById('titleOverlay');
const modePills = document.querySelectorAll('.mode-switcher .mode-pill');
const diffPills = document.querySelectorAll('.diff-pill');
const modeTagline = document.getElementById('modeTagline');
const sideGrid = document.getElementById('sideGrid');
const vsPanel = document.getElementById('vsPanel');
const vsTeam1Label = document.getElementById('vsTeam1Label');
const vsTeam2Label = document.getElementById('vsTeam2Label');
const vsTeam1Controls = document.getElementById('vsTeam1Controls');
const vsTeam2Controls = document.getElementById('vsTeam2Controls');
const vsP1Name = document.getElementById('vsP1Name');
const vsP2Name = document.getElementById('vsP2Name');
const vsPlayerChips = document.getElementById('vsPlayerChips');
const btnSwapVSSides = document.getElementById('btnSwapVSSides');
const healthyTag = document.getElementById('healthyTag');
const healthyDesc = document.getElementById('healthyDesc');
const junkTag = document.getElementById('junkTag');
const junkDesc = document.getElementById('junkDesc');

const closetDialog = document.getElementById('closetDialog');
const closetSubtitle = document.getElementById('closetSubtitle');
const closetHealthyGrid = document.getElementById('closetHealthyGrid');
const closetJunkGrid = document.getElementById('closetJunkGrid');
const closetPlayerTabs = document.querySelectorAll('[data-closet-player]');

const shopDialog = document.getElementById('shopDialog');
const btnHomeShop = document.getElementById('btnHomeShop');
const btnEndShop = document.getElementById('btnEndShop');
const shopCoinBalance = document.getElementById('shopCoinBalance');
const shopSubtitle = document.getElementById('shopSubtitle');
const shopGrid = document.getElementById('shopGrid');
const shopPlayerTabs = document.querySelectorAll('[data-shop-player]');

const accountDialog = document.getElementById('accountDialog');
const btnHomeAccount = document.getElementById('btnHomeAccount');
const accountPlayerTabs = document.querySelectorAll('[data-account-player]');
const accountSubtitle = document.getElementById('accountSubtitle');
const accFeedback = document.getElementById('accFeedback');
const accAuthForm = document.getElementById('accAuthForm');
const accUsernameInput = document.getElementById('accUsernameInput');
const accPasswordInput = document.getElementById('accPasswordInput');
const accImportGuestRow = document.getElementById('accImportGuestRow');
const accImportGuest = document.getElementById('accImportGuest');
const accImportGuestLabel = document.getElementById('accImportGuestLabel');
const btnAccLogin = document.getElementById('btnAccLogin');
const btnAccSignup = document.getElementById('btnAccSignup');
const accSavedList = document.getElementById('accSavedList');
const accProfileView = document.getElementById('accProfileView');
const accProfileName = document.getElementById('accProfileName');
const accProfileSlot = document.getElementById('accProfileSlot');
const accProfileCoins = document.getElementById('accProfileCoins');
const accProfileStats = document.getElementById('accProfileStats');
const btnAccOpenShop = document.getElementById('btnAccOpenShop');
const btnAccSyncNow = document.getElementById('btnAccSyncNow');
const btnAccCopyBackup = document.getElementById('btnAccCopyBackup');
const btnAccLogout = document.getElementById('btnAccLogout');
const accTransferInput = document.getElementById('accTransferInput');
const btnAccImportCode = document.getElementById('btnAccImportCode');

const onlineDialog = document.getElementById('onlineDialog');
const btnOnlineRoom = document.getElementById('btnOnlineRoom');
const onlineBanner = document.getElementById('onlineBanner');
const onlineDot = document.getElementById('onlineDot');
const onlineStatusText = document.getElementById('onlineStatusText');
const onlineShareBox = document.getElementById('onlineShareBox');
const onlineCodeValue = document.getElementById('onlineCodeValue');
const btnCopyRoomLink = document.getElementById('btnCopyRoomLink');
const hostCodeInput = document.getElementById('hostCodeInput');
const btnHostRoom = document.getElementById('btnHostRoom');
const joinCodeInput = document.getElementById('joinCodeInput');
const btnJoinRoom = document.getElementById('btnJoinRoom');
const btnLeaveRoom = document.getElementById('btnLeaveRoom');

const cutsceneOverlay = document.getElementById('cutsceneOverlay');
const cutsceneProgress = document.getElementById('cutsceneProgress');
const btnCutscenePause = document.getElementById('btnCutscenePause');
const btnCutsceneSkip = document.getElementById('btnCutsceneSkip');

const hudStatus = document.getElementById('hudStatus');
const hudHeartsWrap = document.getElementById('hudHeartsWrap');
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
const endGuestNote = document.getElementById('endGuestNote');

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

for (const dlg of [helpDialog, closetDialog, shopDialog, accountDialog, onlineDialog]) {
  dlg.addEventListener('close', () => {
    dlg.returnValue = '';
  });
}

// Account Store (Username + Password accounts with per-player slot login!)
const accounts = new AccountStore();
let accountEditingPlayer = 1;

// Closet character selections for up to 4 players (Guest fallback + Account-backed!)
const STORAGE_KEY = 'foodland_closet_v2';
const defaultClosetMap = () => ({
  p1: { healthy: 'carrot', junk: 'pizza' },
  p2: { healthy: 'waterWarrior', junk: 'bigBurger' },
  p3: { healthy: 'strongStrawberry', junk: 'muscleMilkshake' },
  p4: { healthy: 'bananaBomb', junk: 'flippingFries' },
});
const guestRosterChoices = defaultClosetMap();
const rosterChoices = defaultClosetMap();
let closetEditingPlayer = 1;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem('foodland_closet_v1') || 'null');
  for (const k of ['p1', 'p2', 'p3', 'p4']) {
    if (saved?.[k]?.healthy) guestRosterChoices[k].healthy = saved[k].healthy;
    if (saved?.[k]?.junk) {
      guestRosterChoices[k].junk = saved[k].junk === 'marshmallowMuscle' ? 'muscleMilkshake' : saved[k].junk;
    }
  }
} catch {
  // Ignore storage access errors in restricted contexts
}

function saveCloset() {
  for (let i = 1; i <= 4; i++) {
    const k = `p${i}`;
    if (accounts.getActiveAccount(i)) {
      accounts.syncSlotShopAndCloset(i, { closet: rosterChoices[k] });
    } else {
      guestRosterChoices[k] = { ...rosterChoices[k] };
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guestRosterChoices));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function renderClosetGrid(container, side) {
  container.innerHTML = '';
  const pKey = `p${closetEditingPlayer}`;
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
      if (net.isGuest && closetEditingPlayer === net.mySlot) {
        net.send({ type: 'closet', healthy: rosterChoices[pKey].healthy, junk: rosterChoices[pKey].junk });
      }
      if (net.isHost) {
        net.send({ type: 'lobby', playerMode, difficulty, playerCount: getActivePlayerCount(), rosterChoices });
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
  const roleHint = closetEditingPlayer % 2 === 1 ? 'Healthy in VS' : 'Junk in VS';
  closetSubtitle.textContent = `Customizing Player ${closetEditingPlayer} (${roleHint}) — pick your Healthy & Junk heroes!`;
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
  if (net.isGuest) closetEditingPlayer = net.mySlot;
  renderCloset();
});

// Foodland Shop: per-player coins & permanent upgrades (Guest fallback + Account-backed!)
const SHOP_STORAGE_KEY = 'foodland_shop_v1';
const makeDefaultShopProfile = () => ({ coins: 0, upgrades: makeEmptyUpgrades() });
const guestShop = {
  p1: makeDefaultShopProfile(),
  p2: makeDefaultShopProfile(),
  p3: makeDefaultShopProfile(),
  p4: makeDefaultShopProfile(),
};
const playerShop = {
  p1: makeDefaultShopProfile(),
  p2: makeDefaultShopProfile(),
  p3: makeDefaultShopProfile(),
  p4: makeDefaultShopProfile(),
};
const remoteShopUpgrades = {}; // Host-only map of online guest slot ('p2'..'p4') -> upgrades
let shopEditingPlayer = 1;

try {
  const savedShop = JSON.parse(localStorage.getItem(SHOP_STORAGE_KEY) || 'null');
  for (const k of ['p1', 'p2', 'p3', 'p4']) {
    if (savedShop?.[k]) {
      const c = Number(savedShop[k].coins);
      if (Number.isFinite(c) && c >= 0) guestShop[k].coins = Math.floor(c);
      if (savedShop[k].upgrades) {
        for (const u of SHOP_UPGRADES) {
          const lvl = Number(savedShop[k].upgrades[u.id]);
          if (Number.isFinite(lvl)) {
            guestShop[k].upgrades[u.id] = Math.max(0, Math.min(u.costs.length, Math.floor(lvl)));
          }
        }
      }
    }
  }
} catch {
  // Ignore storage access errors in restricted contexts
}

function applyActiveProfilesToRuntime() {
  for (let i = 1; i <= 4; i++) {
    const k = `p${i}`;
    const acc = accounts.getActiveAccount(i);
    if (acc) {
      playerShop[k] = { coins: acc.coins, upgrades: { ...makeEmptyUpgrades(), ...acc.upgrades } };
      rosterChoices[k] = { ...acc.closet };
    } else {
      playerShop[k] = { coins: guestShop[k].coins, upgrades: { ...makeEmptyUpgrades(), ...guestShop[k].upgrades } };
      rosterChoices[k] = { ...guestRosterChoices[k] };
    }
  }
}

function saveShop() {
  for (let i = 1; i <= 4; i++) {
    const k = `p${i}`;
    if (accounts.getActiveAccount(i)) {
      accounts.syncSlotShopAndCloset(i, {
        coins: playerShop[k].coins,
        upgrades: playerShop[k].upgrades,
      });
    } else {
      guestShop[k] = {
        coins: playerShop[k].coins,
        upgrades: { ...playerShop[k].upgrades },
      };
    }
  }
  try {
    localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify(guestShop));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

applyActiveProfilesToRuntime();

function getActiveShopUpgrades() {
  const out = {};
  for (const k of ['p1', 'p2', 'p3', 'p4']) {
    out[k] = (net.isHost && k !== 'p1' && remoteShopUpgrades[k])
      ? { ...remoteShopUpgrades[k] }
      : { ...playerShop[k].upgrades };
  }
  return out;
}

function updateShopButtonBadge() {
  const activeSlot = net.isGuest ? net.mySlot : 1;
  const coins = playerShop[`p${activeSlot}`]?.coins || 0;
  btnHomeShop.textContent = `Shop (🪙 ${coins})`;
}

function awardCoinsToPlayer(slotNum, amount) {
  if (!amount || amount <= 0) return 0;
  const key = `p${slotNum}`;
  if (!playerShop[key]) return 0;
  const magnetLvl = playerShop[key].upgrades.magnet || 0;
  const boosted = Math.round(amount * (1 + magnetLvl * 0.25));
  playerShop[key].coins += boosted;
  saveShop();
  updateShopButtonBadge();
  return boosted;
}

function renderShop() {
  shopPlayerTabs.forEach((tab) => {
    tab.classList.toggle('is-selected', Number(tab.dataset.shopPlayer) === shopEditingPlayer);
  });
  const pKey = `p${shopEditingPlayer}`;
  const profile = playerShop[pKey];
  const activeAcc = accounts.getActiveAccount(shopEditingPlayer);
  shopCoinBalance.textContent = `🪙 ${profile.coins} Coins`;
  shopSubtitle.textContent = activeAcc
    ? `Shopping for P${shopEditingPlayer} (${activeAcc.username}) — saved to ${activeAcc.username}'s account!`
    : `Shopping for Player ${shopEditingPlayer} (Guest) — sign in to save upgrades to your account!`;

  shopGrid.innerHTML = '';
  for (const item of SHOP_UPGRADES) {
    const lvl = profile.upgrades[item.id] || 0;
    const maxLvl = item.costs.length;
    const isMaxed = lvl >= maxLvl;
    const nextCost = isMaxed ? 0 : item.costs[lvl];
    const canAfford = !isMaxed && profile.coins >= nextCost;

    const card = document.createElement('div');
    card.className = `shop-card${isMaxed ? ' is-maxed' : ''}`;

    const top = document.createElement('div');
    top.className = 'shop-card__top';
    const title = document.createElement('div');
    title.className = 'shop-card__title';
    title.innerHTML = `<span class="shop-card__icon" aria-hidden="true">${item.icon}</span><span>${item.name}</span>`;
    const lvlBadge = document.createElement('span');
    lvlBadge.className = 'shop-card__lvl';
    lvlBadge.textContent = `Lv ${lvl} / ${maxLvl}`;
    top.append(title, lvlBadge);

    const desc = document.createElement('p');
    desc.className = 'shop-card__desc';
    desc.textContent = item.desc;

    const pips = document.createElement('div');
    pips.className = 'shop-pips';
    for (let i = 0; i < maxLvl; i++) {
      const pip = document.createElement('span');
      pip.className = `shop-pip${i < lvl ? ' is-filled' : ''}`;
      pips.appendChild(pip);
    }

    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = `comic-btn ${isMaxed ? 'comic-btn--secondary' : 'comic-btn--primary'} shop-buy-btn`;
    buyBtn.dataset.upgradeId = item.id;
    buyBtn.textContent = isMaxed ? 'MAXED! ✓' : `Buy Upgrade • 🪙 ${nextCost}`;
    buyBtn.disabled = isMaxed || !canAfford;

    buyBtn.addEventListener('click', () => {
      if (isMaxed || profile.coins < nextCost) return;
      sfx.unlock();
      sfx.powerup();
      profile.coins -= nextCost;
      profile.upgrades[item.id] = lvl + 1;
      saveShop();
      updateShopButtonBadge();
    updateAccountButtonBadge();
      if (net.isGuest && shopEditingPlayer === net.mySlot) {
        net.send({ type: 'shop', upgrades: profile.upgrades });
      }
      renderShop();
    });

    card.append(top, desc, pips, buyBtn);
    shopGrid.appendChild(card);
  }
  updateShopButtonBadge();
}

shopPlayerTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    sfx.unlock();
    sfx.click();
    shopEditingPlayer = Number(tab.dataset.shopPlayer);
    renderShop();
  });
});

for (const openShopBtn of [btnHomeShop, btnEndShop]) {
  openShopBtn.addEventListener('click', () => {
    sfx.unlock();
    sfx.click();
    if (net.isGuest) shopEditingPlayer = net.mySlot;
    renderShop();
  });
}

// Foodland Account Modal logic
function showAccountFeedback(text, kind = 'ok') {
  if (!text) {
    accFeedback.hidden = true;
    accFeedback.textContent = '';
    return;
  }
  accFeedback.hidden = false;
  accFeedback.dataset.kind = kind;
  accFeedback.textContent = text;
}

function updateAccountButtonBadge() {
  const activeSlot = net.isGuest ? net.mySlot : 1;
  const acc = accounts.getActiveAccount(activeSlot);
  btnHomeAccount.classList.toggle('is-signed-in', Boolean(acc));
  btnHomeAccount.textContent = acc ? `👤 ${acc.username}` : '👤 Account';
}

function syncAccountChangeToGame(slotNum) {
  applyActiveProfilesToRuntime();
  updateAccountButtonBadge();
  updateShopButtonBadge();
  renderCloset();
  renderShop();
  syncSelectors();
  if (net.isGuest && slotNum === net.mySlot) {
    const k = `p${slotNum}`;
    net.send({ type: 'closet', healthy: rosterChoices[k].healthy, junk: rosterChoices[k].junk });
    net.send({ type: 'shop', upgrades: playerShop[k].upgrades });
  } else if (net.isHost) {
    net.send({ type: 'lobby', playerMode, difficulty, playerCount: getActivePlayerCount(), rosterChoices, vsSides });
  }
}

function renderAccountDialog(clearFeedback = false) {
  if (clearFeedback) showAccountFeedback('');
  accountPlayerTabs.forEach((tab) => {
    tab.classList.toggle('is-selected', Number(tab.dataset.accountPlayer) === accountEditingPlayer);
  });

  const slot = accountEditingPlayer;
  const k = `p${slot}`;
  const acc = accounts.getActiveAccount(slot);
  updateAccountButtonBadge();

  if (acc) {
    accAuthForm.hidden = true;
    accProfileView.hidden = false;
    accountSubtitle.textContent = `Signed in as ${acc.username} on Player ${slot}. Coins, Shop upgrades, Closet heroes & wins auto-sync across all devices!`;
    accProfileName.textContent = `👤 ${acc.username}`;
    accProfileSlot.textContent = `Active on Player ${slot} • ☁️ Cloud sync enabled`;
    accProfileCoins.textContent = `🪙 ${acc.coins} Coins`;

    const totalUpgradeLvls = Object.values(acc.upgrades || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
    const maxUpgradeLvls = SHOP_UPGRADES.reduce((sum, u) => sum + u.costs.length, 0);
    const pr = acc.progress;
    const fmtDiff = (d) => (d ? d.toUpperCase() : 'None yet');

    accProfileStats.innerHTML = `
      <div class="account-stat-box"><small>Shop Upgrades</small><strong>${totalUpgradeLvls} / ${maxUpgradeLvls}</strong></div>
      <div class="account-stat-box"><small>Total Battles Won</small><strong>${pr.totalWins}</strong></div>
      <div class="account-stat-box"><small>Healthy Story</small><strong>${pr.healthyStoryWins} Wins (Best: ${fmtDiff(pr.healthyBestDiff)})</strong></div>
      <div class="account-stat-box"><small>Junk Story</small><strong>${pr.junkStoryWins} Wins (Best: ${fmtDiff(pr.junkBestDiff)})</strong></div>
      <div class="account-stat-box"><small>VS Showdown Wins</small><strong>${pr.vsWins}</strong></div>
      <div class="account-stat-box"><small>Best Score</small><strong>${pr.bestScore}</strong></div>
    `;
  } else {
    accAuthForm.hidden = false;
    accProfileView.hidden = true;
    accountSubtitle.textContent = `Player ${slot} is not signed in. Log in or create an account to keep your bought items & progress!`;

    const gShop = guestShop[k];
    const gUpgradeCount = Object.values(gShop.upgrades || {}).reduce((s, n) => s + (Number(n) || 0), 0);
    const hasGuestData = gShop.coins > 0 || gUpgradeCount > 0;
    accImportGuestRow.hidden = !hasGuestData;
    if (hasGuestData) {
      accImportGuestLabel.textContent = `Keep P${slot}'s current 🪙 ${gShop.coins} coins & ${gUpgradeCount} upgrades in this new account`;
    }

    const existing = accounts.listUsernames();
    if (existing.length > 0) {
      accSavedList.hidden = false;
      accSavedList.textContent = `Accounts on this device: ${existing.join(', ')}`;
    } else {
      accSavedList.hidden = true;
    }
  }
}

accountPlayerTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    sfx.unlock();
    sfx.click();
    accountEditingPlayer = Number(tab.dataset.accountPlayer);
    renderAccountDialog(true);
  });
});

btnHomeAccount.addEventListener('click', () => {
  sfx.unlock();
  sfx.click();
  if (net.isGuest) accountEditingPlayer = net.mySlot;
  renderAccountDialog(true);
});

accAuthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  sfx.unlock();
  sfx.click();
  btnAccLogin.disabled = true;
  btnAccSignup.disabled = true;
  showAccountFeedback('☁️ Checking cloud for your account...', 'ok');
  try {
    const res = await accounts.login(accountEditingPlayer, accUsernameInput.value, accPasswordInput.value);
    if (!res.ok) {
      showAccountFeedback(res.error, 'error');
      return;
    }
    accPasswordInput.value = '';
    sfx.powerup();
    syncAccountChangeToGame(accountEditingPlayer);
    renderAccountDialog(false);
    showAccountFeedback(
      res.pulledFromCloud
        ? `☁️ Welcome back, ${res.account.username}! Synced your items & progress from cloud.`
        : `Welcome back, ${res.account.username}! Loaded your saved items & progress.`,
      'ok'
    );
  } finally {
    btnAccLogin.disabled = false;
    btnAccSignup.disabled = false;
  }
});

btnAccSignup.addEventListener('click', async () => {
  sfx.unlock();
  sfx.click();
  const slot = accountEditingPlayer;
  const k = `p${slot}`;
  const seed = (!accImportGuestRow.hidden && accImportGuest.checked)
    ? { coins: guestShop[k].coins, upgrades: guestShop[k].upgrades, closet: guestRosterChoices[k] }
    : { closet: guestRosterChoices[k] };
  btnAccLogin.disabled = true;
  btnAccSignup.disabled = true;
  showAccountFeedback('☁️ Creating account & saving to cloud...', 'ok');
  try {
    const res = await accounts.createAccount(slot, accUsernameInput.value, accPasswordInput.value, seed);
    if (!res.ok) {
      showAccountFeedback(res.error, 'error');
      return;
    }
    accPasswordInput.value = '';
    sfx.powerup();
    syncAccountChangeToGame(slot);
    renderAccountDialog(false);
    showAccountFeedback(
      res.cloudSaved
        ? `☁️ Account "${res.account.username}" created & saved to cloud! You can now log in on any device.`
        : `Account "${res.account.username}" created on this device! Click Sync Cloud once online.`,
      'ok'
    );
  } finally {
    btnAccLogin.disabled = false;
    btnAccSignup.disabled = false;
  }
});

btnAccSyncNow.addEventListener('click', async () => {
  sfx.click();
  btnAccSyncNow.disabled = true;
  showAccountFeedback('☁️ Syncing account with cloud...', 'ok');
  try {
    const res = await accounts.syncSlotNow(accountEditingPlayer);
    if (!res.ok) {
      showAccountFeedback(res.error, 'error');
      return;
    }
    sfx.powerup();
    syncAccountChangeToGame(accountEditingPlayer);
    renderAccountDialog(false);
    showAccountFeedback(
      res.pulledNewer
        ? `☁️ Synced! Pulled newer coins & upgrades for ${res.account.username} from cloud.`
        : `☁️ Synced! "${res.account.username}" is saved to cloud and ready on all devices.`,
      'ok'
    );
  } finally {
    btnAccSyncNow.disabled = false;
  }
});

btnAccLogout.addEventListener('click', () => {
  sfx.click();
  const prev = accounts.getActiveAccount(accountEditingPlayer)?.username;
  accounts.logout(accountEditingPlayer);
  syncAccountChangeToGame(accountEditingPlayer);
  renderAccountDialog(false);
  showAccountFeedback(prev ? `Signed out of ${prev}. Your items & progress are safely saved!` : 'Signed out.', 'ok');
});

btnAccOpenShop.addEventListener('click', () => {
  sfx.click();
  shopEditingPlayer = accountEditingPlayer;
  accountDialog.close();
  renderShop();
  if (!shopDialog.open) shopDialog.showModal();
});

btnAccCopyBackup.addEventListener('click', async () => {
  sfx.click();
  const code = accounts.exportTransferCode(accountEditingPlayer);
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
    showAccountFeedback('Copied Transfer Code! Paste it on another device to move your account.', 'ok');
  } catch {
    accTransferInput.value = code;
    showAccountFeedback('Transfer Code ready in the box below — copy it to another device!', 'ok');
  }
});

btnAccImportCode.addEventListener('click', () => {
  sfx.unlock();
  sfx.click();
  const res = accounts.importTransferCode(accountEditingPlayer, accTransferInput.value);
  if (!res.ok) {
    showAccountFeedback(res.error, 'error');
    return;
  }
  accTransferInput.value = '';
  sfx.powerup();
  syncAccountChangeToGame(accountEditingPlayer);
  renderAccountDialog(false);
  showAccountFeedback(`Loaded account "${res.account.username}" onto P${accountEditingPlayer}!`, 'ok');
});

// Online Multiplayer Manager (TLS WebSocket MQTT Relay)
const guestLocalInput = makeInput();
let netStateAccum = 0;
let netInputAccum = 0;
let hostPhaseSeq = 0;
let lastHostPhaseMsg = null;
let lastAppliedPhaseSeq = 0;
let phaseResyncAccum = 0;

// Reliably send authoritative screen transitions (end / startCutscene / startGame / menu)
// with a monotonic seq + short burst retries so a dropped QoS 0 packet can never desync Guests!
function sendHostPhase(msg) {
  hostPhaseSeq += 1;
  const stamped = { ...msg, seq: hostPhaseSeq };
  lastHostPhaseMsg = stamped;
  phaseResyncAccum = 0;
  if (!net.isHost) return;
  net.send(stamped);
  const mySeq = hostPhaseSeq;
  setTimeout(() => {
    if (net.isHost && hostPhaseSeq === mySeq) net.send(stamped);
  }, 260);
  setTimeout(() => {
    if (net.isHost && hostPhaseSeq === mySeq) net.send(stamped);
  }, 750);
}

function shouldApplyPhase(msg) {
  if (typeof msg.seq !== 'number') return true;
  if (msg.seq <= lastAppliedPhaseSeq) return false;
  lastAppliedPhaseSeq = msg.seq;
  return true;
}

let lastGuestInputSig = '';
function sendGuestInputNow(force = false) {
  if (!net.isGuest || mode !== 'playing') return;
  const sig = `${guestLocalInput.up ? 1 : 0}${guestLocalInput.down ? 1 : 0}${guestLocalInput.left ? 1 : 0}${guestLocalInput.right ? 1 : 0}${guestLocalInput.aimLeft ? 1 : 0}${guestLocalInput.aimRight ? 1 : 0}${guestLocalInput.slash ? 1 : 0}${guestLocalInput.shoot ? 1 : 0}${guestLocalInput.shield ? 1 : 0}`;
  if (!force && sig === lastGuestInputSig) return;
  lastGuestInputSig = sig;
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

function getActivePlayerCount() {
  if (net.isOnline) return Math.max(2, Math.min(MAX_ONLINE_PLAYERS, net.playerCount));
  return playerMode === '1p' ? 1 : 2;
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
    ? `Online (${info.playerCount}/${info.maxPlayers}): ${info.roomCode}`
    : (info.status === 'waiting' ? `Waiting (1/${info.maxPlayers}): ${info.roomCode}` : 'Online Room');

  if (info.isOnline) {
    onlineBanner.hidden = false;
    onlineBanner.textContent = info.role === 'host'
      ? `Online Room ${info.roomCode} (${info.playerCount}/${info.maxPlayers} players) • You are Host (P1)!`
      : `Online Room ${info.roomCode} (${info.playerCount}/${info.maxPlayers} players) • Connected as P${info.mySlot}!`;
    if (info.role === 'host' && playerMode === '1p') {
      playerMode = 'coop';
    }
    if (info.role === 'guest') {
      const myKey = `p${info.mySlot}`;
      net.send({ type: 'closet', healthy: rosterChoices[myKey].healthy, junk: rosterChoices[myKey].junk });
      net.send({ type: 'shop', upgrades: playerShop[myKey].upgrades });
    } else if (info.role === 'host') {
      net.send({ type: 'lobby', playerMode, difficulty, playerCount: getActivePlayerCount(), rosterChoices, vsSides });
    }
    updateShopButtonBadge();
    updateAccountButtonBadge();
  } else if (info.status === 'waiting') {
    onlineBanner.hidden = false;
    onlineBanner.textContent = `Room ${info.roomCode} open (1/${info.maxPlayers}) — Share code for up to 4 players!`;
  } else {
    onlineBanner.hidden = true;
  }

  syncSelectors();
  syncUI();
}

const net = new OnlineManager({
  onStatus: updateOnlineUI,
  onGuestLeave: (slot) => {
    const inp = playerInputs[slot - 1];
    if (inp) resetInput(inp);
    delete remoteShopUpgrades[`p${slot}`];
  },
  onDisconnect: () => {
    clearInputs();
    lastAppliedPhaseSeq = 0;
    lastHostPhaseMsg = null;
    for (const k of Object.keys(remoteShopUpgrades)) delete remoteShopUpgrades[k];
    updateShopButtonBadge();
    updateAccountButtonBadge();
    if (mode !== 'title') {
      showTitle(true);
    }
  },
  onMessage: (msg, fromSlot) => {
    if (net.isHost) {
      const slotIdx = Math.max(1, Math.min(MAX_ONLINE_PLAYERS - 1, (fromSlot || 2) - 1));
      const pKey = `p${slotIdx + 1}`;
      if (msg.type === 'closet') {
        if (msg.healthy) rosterChoices[pKey].healthy = msg.healthy;
        if (msg.junk) rosterChoices[pKey].junk = msg.junk;
        syncSelectors();
        renderCloset();
        net.send({ type: 'lobby', playerMode, difficulty, playerCount: getActivePlayerCount(), rosterChoices, vsSides });
      } else if (msg.type === 'shop' && msg.upgrades) {
        remoteShopUpgrades[pKey] = { ...makeEmptyUpgrades(), ...msg.upgrades };
      } else if (msg.type === 'vsSide') {
        if (msg.side === 'healthy' || msg.side === 'junk') {
          vsSides[slotIdx] = msg.side;
          syncSelectors();
          net.send({ type: 'lobby', playerMode, difficulty, playerCount: getActivePlayerCount(), rosterChoices, vsSides });
        }
      } else if (msg.type === 'input') {
        const target = playerInputs[slotIdx];
        if (!target) return;
        target.up = Boolean(msg.up);
        target.down = Boolean(msg.down);
        target.left = Boolean(msg.left);
        target.right = Boolean(msg.right);
        target.upAt = msg.upAt || 0;
        target.downAt = msg.downAt || 0;
        target.leftAt = msg.leftAt || 0;
        target.rightAt = msg.rightAt || 0;
        target.aimLeft = Boolean(msg.aimLeft);
        target.aimRight = Boolean(msg.aimRight);
        target.slash = Boolean(msg.slash);
        target.shoot = Boolean(msg.shoot);
        target.shield = Boolean(msg.shield);
      }
      return;
    }

    if (net.isGuest) {
      if (msg.type === 'welcome') {
        lastAppliedPhaseSeq = 0;
      } else if (msg.type === 'lobby') {
        if (msg.playerMode) playerMode = msg.playerMode;
        if (msg.difficulty) difficulty = msg.difficulty;
        if (Array.isArray(msg.vsSides) && msg.vsSides.length >= 2) {
          for (let i = 0; i < 4; i++) {
            if (msg.vsSides[i] === 'healthy' || msg.vsSides[i] === 'junk') vsSides[i] = msg.vsSides[i];
          }
        }
        if (msg.rosterChoices) {
          for (const k of ['p1', 'p2', 'p3', 'p4']) {
            if (msg.rosterChoices[k] && k !== `p${net.mySlot}`) {
              rosterChoices[k] = { ...msg.rosterChoices[k] };
            }
          }
        }
        syncSelectors();
      } else if (msg.type === 'startCutscene') {
        if (!shouldApplyPhase(msg)) return;
        if (msg.chapterCoins > 0) awardCoinsToPlayer(net.mySlot, msg.chapterCoins);
        if (onlineDialog.open) onlineDialog.close();
        playerMode = msg.playerMode || 'coop';
        difficulty = msg.difficulty || difficulty;
        activeSide = msg.side;
        clearInputs();
        mode = 'cutscene';
        game = null;
        cutscene = new CutscenePlayer(msg.side, () => {}, () => syncUI(), msg.heroes || [], msg.deck || 'intro');
        syncUI();
      } else if (msg.type === 'cutsceneSync' && cutscene) {
        if (typeof msg.index === 'number') {
          cutscene.index = msg.index;
          cutscene.panelTime = 0;
        }
        if (typeof msg.paused === 'boolean') cutscene.paused = msg.paused;
        syncUI();
      } else if (msg.type === 'startGame') {
        if (!shouldApplyPhase(msg)) return;
        if (onlineDialog.open) onlineDialog.close();
        playerMode = msg.playerMode || 'coop';
        difficulty = msg.difficulty || difficulty;
        if (Array.isArray(msg.vsSides)) {
          for (let i = 0; i < 4; i++) {
            if (msg.vsSides[i] === 'healthy' || msg.vsSides[i] === 'junk') vsSides[i] = msg.vsSides[i];
          }
        }
        if (msg.rosterChoices) {
          for (const k of ['p1', 'p2', 'p3', 'p4']) {
            if (msg.rosterChoices[k]) rosterChoices[k] = { ...msg.rosterChoices[k] };
          }
        }
        startGameplay(msg.side, true, msg.playerCount || net.playerCount, msg.storyChapter ?? null, msg.shopUpgrades || null);
      } else if (msg.type === 'state' && mode === 'playing' && game) {
        game.applyNetSnapshot(msg.s);
        updateHUD();
      } else if (msg.type === 'end') {
        if (!shouldApplyPhase(msg)) return;
        const res = msg.result || {};
        if (res.coinsPerWinner > 0 && Array.isArray(res.winningPlayerIds) && res.winningPlayerIds.includes(net.mySlot)) {
          awardCoinsToPlayer(net.mySlot, res.coinsPerWinner);
          accounts.recordBattleWin(net.mySlot, {
            mode: res.playerMode,
            side: res.side,
            difficultyKey: res.difficultyKey || difficulty,
            score: res.score || 0,
            cratesDone: res.cratesDone || 0,
            storyComplete: Boolean(res.storyComplete),
          });
        }
        showEndScreen(res, true);
      } else if (msg.type === 'menu') {
        if (!shouldApplyPhase(msg)) return;
        showTitle(true);
      }
    }
  },
});

btnHostRoom.addEventListener('click', () => {
  sfx.unlock();
  sfx.click();
  net.hostRoom(hostCodeInput.value);
});

hostCodeInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    sfx.unlock();
    sfx.click();
    net.hostRoom(hostCodeInput.value);
  }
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
  const inviteUrl = buildInviteUrl(net.roomCode);
  try {
    await navigator.clipboard.writeText(inviteUrl);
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
const vsSides = ['healthy', 'junk', 'healthy', 'junk']; // Configurable per player in VS (2–4P)!
let cutscene = null;
let game = null;
let bgTime = 0;

// 1-Player & Co-Op 3-Day Story Campaign state
let storyState = {
  chapter: 1,
  totalScore: 0,
  totalCrates: 0,
  totalTime: 0,
  coinsEarned: 0,
};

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
const p3Input = makeInput();
const p4Input = makeInput();
const playerInputs = [p1Input, p2Input, p3Input, p4Input];

function resetInput(inp) {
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

function clearInputs() {
  for (const inp of [...playerInputs, guestLocalInput]) {
    resetInput(inp);
  }
}

// Never leave movement keys stuck if the window blurs, tab hides, or a modal opens
window.addEventListener('blur', clearInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInputs();
});

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let bgDrawAccum = 1;
function resizeCanvas() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  bgDrawAccum = 1;
  // Keep crisp 1:1 on large screens (cuts Retina 4x pixel fill lag in Co-Op!) and 1.25x on phones
  const maxDpr = viewW >= 1000 ? 1 : 1.25;
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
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
  const count = getActivePlayerCount();
  const hpLabel = difficulty === 'easy' ? 'lower enemy HP' : difficulty === 'medium' ? 'normal enemy HP' : 'high enemy HP';
  const hNames = [1, 2, 3, 4].slice(0, count).map((i) => getCharacterDef('healthy', rosterChoices[`p${i}`].healthy).name);
  const jNames = [1, 2, 3, 4].slice(0, count).map((i) => getCharacterDef('junk', rosterChoices[`p${i}`].junk).name);

  const activeVSCount = Math.max(2, count);
  const healthySlots = [];
  const junkSlots = [];
  for (let i = 0; i < activeVSCount; i++) {
    if (vsSides[i] === 'junk') junkSlots.push(i + 1);
    else healthySlots.push(i + 1);
  }

  vsTeam1Label.textContent = healthySlots.length
    ? `TEAM HEALTHY (${healthySlots.map((n) => `P${n}`).join(' & ')})`
    : 'TEAM HEALTHY (NONE)';
  vsTeam2Label.textContent = junkSlots.length
    ? `TEAM JUNK (${junkSlots.map((n) => `P${n}`).join(' & ')})`
    : 'TEAM JUNK (NONE)';
  vsP1Name.textContent = healthySlots.length
    ? healthySlots.map((n) => getCharacterDef('healthy', rosterChoices[`p${n}`].healthy).name).join(' + ')
    : 'Pick at least 1 player!';
  vsP2Name.textContent = junkSlots.length
    ? junkSlots.map((n) => getCharacterDef('junk', rosterChoices[`p${n}`].junk).name).join(' + ')
    : 'Pick at least 1 player!';

  const formatTeamControls = (slots) => {
    if (net.isOnline) return 'Online Devices • Full Controls';
    if (slots.length === 1 && slots[0] === 1) return 'P1: WASD • Q/E Aim • F Slash • G Shoot • H Shield';
    if (slots.length === 1 && slots[0] === 2) return 'P2: Arrows • U/O Aim • J Slash • K Shoot • L Shield';
    return slots.map((n) => (n === 1 ? 'P1 WASD' : n === 2 ? 'P2 Arrows' : `P${n}`)).join(' + ');
  };
  vsTeam1Controls.textContent = formatTeamControls(healthySlots);
  vsTeam2Controls.textContent = formatTeamControls(junkSlots);

  // Interactive per-player Healthy / Junk toggle chips in VS panel
  vsPlayerChips.innerHTML = '';
  for (let i = 0; i < activeVSCount; i++) {
    const pNum = i + 1;
    const sideChoice = vsSides[i];
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `vs-chip vs-chip--${sideChoice}`;
    chip.textContent = `P${pNum}: ${sideChoice === 'healthy' ? 'Healthy' : 'Junk'}`;
    chip.disabled = net.isGuest && pNum !== net.mySlot;
    chip.addEventListener('click', () => {
      sfx.unlock();
      sfx.click();
      const nextSide = vsSides[i] === 'healthy' ? 'junk' : 'healthy';
      vsSides[i] = nextSide;
      // In 2P local or host 2P, clicking one chip cleanly swaps the other so teams stay 1v1!
      if (activeVSCount === 2 && !net.isGuest) {
        vsSides[1 - i] = nextSide === 'healthy' ? 'junk' : 'healthy';
      }
      if (net.isGuest && pNum === net.mySlot) {
        net.send({ type: 'vsSide', side: nextSide });
      } else if (net.isHost) {
        net.send({ type: 'lobby', playerMode, difficulty, playerCount: getActivePlayerCount(), rosterChoices, vsSides });
      }
      syncSelectors();
    });
    vsPlayerChips.appendChild(chip);
  }

  const vsBalanced = healthySlots.length > 0 && junkSlots.length > 0;
  btnSwapVSSides.disabled = net.isGuest;

  if (playerMode === 'vs') {
    const koGoal = count >= 3 ? 5 : 3;
    modeTagline.textContent = vsBalanced
      ? `${activeVSCount}P VS Showdown (${d.label}: ${hpLabel})! Click a player or Swap Sides — first to ${koGoal} KOs wins!`
      : 'Put at least 1 player on Healthy and 1 player on Junk to start VS!';
    sideGrid.hidden = true;
    vsPanel.hidden = false;
  } else if (playerMode === 'coop') {
    modeTagline.textContent = `${count}P Co-Op 3-Day Story (${d.label}: ${d.crates} crates, ${hpLabel})! Cutscenes, live radio comms, revives & Boss Duel!`;
    sideGrid.hidden = false;
    vsPanel.hidden = true;
    healthyTag.textContent = `${count}P CO-OP STORY • ${d.label.toUpperCase()} (${d.crates})`;
    healthyDesc.textContent = `${hNames.join(' + ')} play Day 1, Day 2 & Day 3 across Foodland to stop the Soda Can King!`;
    junkTag.textContent = `${count}P CO-OP STORY • ${d.label.toUpperCase()} (${d.crates})`;
    junkDesc.textContent = `${jNames.join(' + ')} march across Day 1, Day 2 & Day 3 to feed the Junk Kingdom and face the Carrot King!`;
  } else {
    modeTagline.textContent = `1P 3-Day Story Mode (${d.label}: ${d.crates} crates, ${hpLabel})! Cutscenes, live radio comms & Boss Duel!`;
    sideGrid.hidden = false;
    vsPanel.hidden = true;
    healthyTag.textContent = `3-DAY STORY • ${d.label.toUpperCase()} (${d.crates})`;
    healthyDesc.textContent = `Star as ${hNames[0]}! Play Day 1, Day 2 & Day 3 across Foodland to stop the Soda Can King!`;
    junkTag.textContent = `3-DAY STORY • ${d.label.toUpperCase()} (${d.crates})`;
    junkDesc.textContent = `Star as ${jNames[0]}! March across Day 1, Day 2 & Day 3 to feed the Junk Kingdom and face the Carrot King!`;
  }
  const isGuestLocked = net.isGuest;
  document.getElementById('pickHealthy').disabled = isGuestLocked;
  document.getElementById('pickJunk').disabled = isGuestLocked;
  document.getElementById('btnStartVS').disabled = isGuestLocked || !vsBalanced;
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
  hudScore.hidden = playerMode === 'vs';

  // Keep normal pointer cursor visible; aim follows facing direction on movement
  canvas.style.cursor = 'default';

  if (mode === 'playing') {
    if (net.isOnline) {
      const roleTag = net.isHost ? `ONLINE HOST (P1)` : `ONLINE GUEST (P${net.mySlot})`;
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
    btnCutscenePause.hidden = net.isGuest;
    btnCutsceneSkip.hidden = net.isGuest;
  }
}

function showTitle(fromNet = false) {
  clearInputs();
  mode = 'title';
  cutscene = null;
  game = null;
  if (net.isHost && !fromNet) {
    sendHostPhase({ type: 'menu' });
  }
  syncSelectors();
  syncUI();
}

function startStoryCutscene(side, deck, onDone, chapterCoins = 0) {
  clearInputs();
  if (document.activeElement && document.activeElement !== document.body) {
    document.activeElement.blur();
  }
  activeSide = side;
  mode = 'cutscene';
  game = null;
  const count = getActivePlayerCount();
  const heroes = [];
  for (let i = 1; i <= count; i++) {
    heroes.push(getCharacterDef(side, rosterChoices[`p${i}`][side]));
  }
  if (net.isHost) {
    sendHostPhase({
      type: 'startCutscene',
      side,
      deck,
      chapterCoins,
      playerMode,
      difficulty,
      playerCount: count,
      heroes: heroes.map((h) => ({ id: h.id, name: h.name })),
    });
  }
  cutscene = new CutscenePlayer(
    side,
    onDone,
    () => {
      syncUI();
      if (net.isHost && cutscene) {
        net.send({ type: 'cutsceneSync', index: cutscene.index, paused: cutscene.paused });
      }
    },
    heroes,
    deck
  );
  syncUI();
}

function startSide(side) {
  if (net.isGuest) return;
  sfx.unlock();
  sfx.click();
  if (document.activeElement && document.activeElement !== document.body) {
    document.activeElement.blur();
  }
  activeSide = side;
  clearInputs();
  const count = getActivePlayerCount();
  storyState = { chapter: 1, totalScore: 0, totalCrates: 0, totalTime: 0, coinsEarned: 0 };
  startStoryCutscene(side, 'intro', () => startGameplay(side, false, count, 1));
}

function startGameplay(side, fromNet = false, forcedCount = null, storyChapter = null, forcedShopUpgrades = null) {
  clearInputs();
  activeSide = side;
  mode = 'playing';
  cutscene = null;
  const count = forcedCount || getActivePlayerCount();
  const activeStoryChapter = playerMode !== 'vs' ? (storyChapter || storyState.chapter || 1) : null;
  const activeShopUpgrades = forcedShopUpgrades || getActiveShopUpgrades();
  if (activeStoryChapter) {
    storyState.chapter = activeStoryChapter;
  }
  if (net.isHost && !fromNet) {
    sendHostPhase({
      type: 'startGame',
      side,
      playerMode,
      difficulty,
      playerCount: count,
      storyChapter: activeStoryChapter,
      vsSides,
      rosterChoices,
      shopUpgrades: activeShopUpgrades,
    });
  }
  game = new FoodlandGame(side, {
    playerMode,
    playerCount: count,
    difficulty,
    storyChapter: activeStoryChapter,
    vsTeams: vsSides,
    rosterChoices,
    shopUpgrades: activeShopUpgrades,
    reducedMotion,
    onEnd: (res) => handleGameEnd(res),
  });
  syncUI();
  updateHUD();
  if (document.activeElement && document.activeElement !== canvas) {
    document.activeElement.blur();
  }
  canvas.focus({ preventScroll: true });
}

function handleGameEnd(result) {
  const rewardTable = COIN_REWARDS[result.difficultyKey || difficulty] || COIN_REWARDS.medium;

  // 1-Player & Co-Op (2–4P) 3-Day Story Campaign progression!
  if (result.playerMode !== 'vs' && result.storyChapter) {
    const count = getActivePlayerCount();
    if (result.won && result.storyChapter === 1) {
      storyState.totalScore += result.score;
      storyState.totalCrates += result.cratesDone;
      storyState.totalTime += result.timeSeconds;
      storyState.coinsEarned += rewardTable.chapter;
      storyState.chapter = 2;
      if (net.isHost) {
        awardCoinsToPlayer(1, rewardTable.chapter);
      } else {
        for (let i = 1; i <= count; i++) awardCoinsToPlayer(i, rewardTable.chapter);
      }
      startStoryCutscene(result.side, 'day2', () => startGameplay(result.side, false, count, 2), rewardTable.chapter);
      return;
    }
    if (result.won && result.storyChapter === 2) {
      storyState.totalScore += result.score;
      storyState.totalCrates += result.cratesDone;
      storyState.totalTime += result.timeSeconds;
      storyState.coinsEarned += rewardTable.chapter;
      storyState.chapter = 3;
      if (net.isHost) {
        awardCoinsToPlayer(1, rewardTable.chapter);
      } else {
        for (let i = 1; i <= count; i++) awardCoinsToPlayer(i, rewardTable.chapter);
      }
      startStoryCutscene(result.side, 'day3', () => startGameplay(result.side, false, count, 3), rewardTable.chapter);
      return;
    }
    if (result.won && result.storyChapter === 3) {
      const finalWinCoins = rewardTable.chapter + rewardTable.bossBonus;
      storyState.totalScore += result.score;
      storyState.totalTime += result.timeSeconds;
      storyState.coinsEarned += finalWinCoins;
      const winMeta = {
        mode: result.playerMode,
        side: result.side,
        difficultyKey: result.difficultyKey || difficulty,
        score: storyState.totalScore,
        cratesDone: storyState.totalCrates,
        storyComplete: true,
      };
      if (net.isHost) {
        awardCoinsToPlayer(1, finalWinCoins);
        accounts.recordBattleWin(1, winMeta);
      } else {
        for (let i = 1; i <= count; i++) {
          awardCoinsToPlayer(i, finalWinCoins);
          accounts.recordBattleWin(i, winMeta);
        }
      }
      const fullResult = {
        ...result,
        storyComplete: true,
        score: storyState.totalScore,
        cratesDone: storyState.totalCrates,
        cratesTotal: DIFFICULTIES[difficulty].crates,
        timeSeconds: storyState.totalTime,
        coinsPerWinner: finalWinCoins,
        totalCoinsEarned: storyState.coinsEarned,
      };
      startStoryCutscene(result.side, 'epilogue', () => showEndScreen(fullResult, false));
      return;
    }
  }

  // VS (2–4P) win coins & account progress awarded to winning team's player slot(s)!
  if (result.playerMode === 'vs' && result.won) {
    const vsCoins = rewardTable.vsWin;
    const winners = Array.isArray(result.winningPlayerIds) ? result.winningPlayerIds : [];
    const winMeta = {
      mode: 'vs',
      side: result.side,
      difficultyKey: result.difficultyKey || difficulty,
      score: 0,
      cratesDone: 0,
      storyComplete: false,
    };
    if (net.isHost) {
      if (winners.includes(1)) {
        awardCoinsToPlayer(1, vsCoins);
        accounts.recordBattleWin(1, winMeta);
      }
    } else {
      for (const pid of winners) {
        awardCoinsToPlayer(pid, vsCoins);
        accounts.recordBattleWin(pid, winMeta);
      }
    }
    showEndScreen({ ...result, coinsPerWinner: vsCoins, totalCoinsEarned: vsCoins }, false);
    return;
  }

  showEndScreen(result, false);
}

function showEndScreen(result, fromNet = false) {
  clearInputs();
  mode = 'end';
  game = null;
  cutscene = null;
  if (fromNet) {
    if (result?.won) sfx.victory();
    else sfx.defeat();
  }
  if (net.isHost && !fromNet) {
    sendHostPhase({ type: 'end', result });
  }

  const switchBtn = document.getElementById('btnSwitchSide');
  const playAgainBtn = document.getElementById('btnPlayAgain');
  const backTitleBtn = document.getElementById('btnBackTitle');
  playAgainBtn.hidden = net.isGuest;
  backTitleBtn.hidden = net.isGuest;
  endGuestNote.hidden = !net.isGuest;
  if (net.isGuest) {
    endGuestNote.textContent = result?.won
      ? 'Waiting for Host (P1) to replay or return to Foodland...'
      : `Waiting for Host (P1) to retry Day ${result?.storyChapter || 1} or return to Foodland...`;
  }

  if (result.playerMode === 'vs') {
    const p1Won = result.vsWinner === 1;
    const winnersLabel = Array.isArray(result.winningPlayerIds) && result.winningPlayerIds.length
      ? result.winningPlayerIds.map((id) => `P${id}`).join(' & ')
      : '';
    const coinChip = result.totalCoinsEarned > 0
      ? `<span class="stat-chip stat-chip--coins">🪙 +${result.totalCoinsEarned} Coins (${winnersLabel})</span>`
      : '';
    endBadge.textContent = `TEAM SHOWDOWN (${result.difficultyLabel.toUpperCase()})`;
    endTitle.textContent = p1Won
      ? 'Team Healthy Wins!'
      : 'Team Junk Food Wins!';
    endSummary.textContent = p1Won
      ? 'The Healthy Side squad ruled Foodland with Carrot Swords & Spinach Pistols!'
      : 'The Junk Food squad dominated Foodland with French Fry Swords, Hot Dog Guns & Chicken Nugget Shields!';
    endStats.innerHTML = `
      <span class="stat-chip">Healthy KOs: ${result.vsScores.p1}</span>
      <span class="stat-chip">Junk KOs: ${result.vsScores.p2}</span>
      <span class="stat-chip">Time: ${result.timeSeconds}s</span>
      ${coinChip}
    `;
    switchBtn.hidden = true;
  } else {
    const isHealthy = result.side === 'healthy';
    const count = getActivePlayerCount();
    const heroNames = result.playerMode === 'coop'
      ? [1, 2, 3, 4].slice(0, count).map((i) => getCharacterDef(result.side, rosterChoices[`p${i}`][result.side]).name).join(' & ')
      : getCharacterDef(result.side, rosterChoices.p1[result.side]).name;
    switchBtn.hidden = net.isGuest;
    if (result.won) {
      endBadge.textContent = result.storyComplete
        ? `3-DAY STORY COMPLETE (${result.difficultyLabel.toUpperCase()})!`
        : `${result.difficultyLabel.toUpperCase()} VICTORY!`;
      endTitle.textContent = isHealthy ? 'Healthy Side Wins!' : 'Junk Food Side Wins!';
      endSummary.textContent = isHealthy
        ? `${heroNames} completed the 3-day mission, smashed all ${result.cratesTotal} Junk weapon crates, and defeated the Soda Can Junk King!`
        : `${heroNames} completed the 3-day march, seized all ${result.cratesTotal} Healthy supply crates, and defeated the Carrot King!`;
      playAgainBtn.textContent = result.storyComplete ? 'Replay Full Story' : 'Play Again';
    } else {
      endBadge.textContent = result.storyChapter
        ? `DAY ${result.storyChapter} / 3 — DEFEATED`
        : `${result.difficultyLabel.toUpperCase()} — MISSION FAILED`;
      endTitle.textContent = result.playerMode === 'coop' ? 'All Heroes Down!' : 'Try Again, Hero!';
      endSummary.textContent = isHealthy
        ? `${heroNames} fell on Day ${result.storyChapter || 1}! Time your Egg Shield reflects and try again!`
        : `${heroNames} fell on Day ${result.storyChapter || 1}! Block with your Chicken Nugget Shield and raid again!`;
      playAgainBtn.textContent = result.storyChapter ? `Retry Day ${result.storyChapter}` : 'Play Again';
    }
    const coinChip = result.totalCoinsEarned > 0
      ? `<span class="stat-chip stat-chip--coins">🪙 +${result.totalCoinsEarned} Coins Earned!</span>`
      : '';
    endStats.innerHTML = `
      <span class="stat-chip">Difficulty: ${result.difficultyLabel}</span>
      <span class="stat-chip">Score: ${result.score}</span>
      <span class="stat-chip">${isHealthy ? 'Weapons Smashed' : 'Supplies Taken'}: ${result.cratesDone} / ${result.cratesTotal}</span>
      <span class="stat-chip">Time: ${result.timeSeconds}s</span>
      ${coinChip}
    `;
    switchBtn.textContent = isHealthy ? 'Play Junk Food Story' : 'Play Healthy Story';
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

let lastHudObj = '';
let lastHudScore = '';
function updateHUD() {
  if (!game) return;
  const isMulti = game.players.length > 1;
  while (hudHeartsWrap.children.length < game.players.length) {
    const pill = document.createElement('div');
    const idx = hudHeartsWrap.children.length + 1;
    pill.className = `hud-pill hud-hearts${idx > 1 ? ` hud-hearts--p${idx}` : ''}`;
    hudHeartsWrap.appendChild(pill);
  }
  while (hudHeartsWrap.children.length > game.players.length) {
    hudHeartsWrap.lastChild.remove();
  }
  game.players.forEach((p, idx) => {
    const pill = hudHeartsWrap.children[idx];
    if (pill) {
      const nextText = formatHearts(p, isMulti ? `P${p.id} ` : '');
      if (pill.textContent !== nextText) pill.textContent = nextText;
    }
  });
  const nextObj = game.objectiveText;
  if (nextObj !== lastHudObj) {
    lastHudObj = nextObj;
    hudObjective.textContent = nextObj;
  }
  const nextScore = `Score: ${game.score}`;
  if (nextScore !== lastHudScore) {
    lastHudScore = nextScore;
    hudScore.textContent = nextScore;
  }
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
btnSwapVSSides.addEventListener('click', () => {
  if (net.isGuest) return;
  sfx.unlock();
  sfx.click();
  for (let i = 0; i < 4; i++) {
    vsSides[i] = vsSides[i] === 'healthy' ? 'junk' : 'healthy';
  }
  if (net.isHost) {
    net.send({ type: 'lobby', playerMode, difficulty, playerCount: getActivePlayerCount(), rosterChoices, vsSides });
  }
  syncSelectors();
});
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
  if (playerMode !== 'vs') {
    if (document.getElementById('btnPlayAgain').textContent.includes('Replay Full Story')) {
      startSide(activeSide);
    } else {
      startGameplay(activeSide, false, getActivePlayerCount(), storyState.chapter);
    }
  } else {
    startGameplay(activeSide);
  }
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
  if (helpDialog.open || closetDialog.open || shopDialog.open || accountDialog.open || onlineDialog.open) return;

  if (mode === 'cutscene') {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
      e.preventDefault();
    }
    return;
  }

  if (mode !== 'playing') return;
  if (e.repeat) {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    return;
  }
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

// Main animation loop — always schedules next frame first so transitions can NEVER freeze the game!
let lastTs = performance.now();
function loop(ts) {
  requestAnimationFrame(loop);

  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  const modalOpen = helpDialog.open || closetDialog.open || shopDialog.open || accountDialog.open || onlineDialog.open;

  if (mode === 'title' || mode === 'end') {
    if (mode === 'end' && net.isHost && lastHostPhaseMsg?.type === 'end') {
      phaseResyncAccum += dt;
      if (phaseResyncAccum >= 1.5) {
        phaseResyncAccum = 0;
        net.send(lastHostPhaseMsg);
      }
    }
    if (!modalOpen) {
      bgTime += reducedMotion ? dt * 0.2 : dt;
      bgDrawAccum += dt;
      // Smooth 30fps starfield/planet bobbing saves ~50% GPU/CPU on menus!
      if (bgDrawAccum >= 1 / 30) {
        bgDrawAccum = 0;
        drawFoodlandBackdrop(ctx, viewW, viewH, bgTime);
      }
    }
    return;
  }

  if (mode === 'cutscene' && cutscene) {
    if (!modalOpen && !net.isGuest) {
      cutscene.update(dt);
    } else if (net.isGuest) {
      cutscene.panelTime += dt;
    }
  } else if (mode === 'playing' && game) {
    if (net.isGuest) {
      game.updateRemoteVisuals(dt, viewW, viewH);
      netInputAccum += dt;
      if (netInputAccum >= 1 / 10) {
        netInputAccum = 0;
        sendGuestInputNow(true);
      }
    } else {
      if (!modalOpen) {
        game.update(dt, playerInputs, viewW, viewH);
      }
      if (mode === 'playing' && game && net.isHost) {
        netStateAccum += dt;
        if (netStateAccum >= 1 / 15) {
          netStateAccum = 0;
          net.send({ type: 'state', s: game.getNetSnapshot() });
        }
      }
    }
  }

  // Render based on CURRENT mode (handles mid-frame Day 1 -> Day 2 -> Day 3 -> Epilogue -> End transitions safely!)
  if (mode === 'title' || mode === 'end') {
    bgTime += reducedMotion ? dt * 0.2 : dt;
    bgDrawAccum = 0;
    drawFoodlandBackdrop(ctx, viewW, viewH, bgTime);
  } else if (mode === 'cutscene' && cutscene) {
    cutscene.render(ctx, viewW, viewH);
  } else if (mode === 'playing' && game) {
    game.render(ctx, viewW, viewH);
    updateHUD();
  }
}

renderCloset();
renderShop();
updateAccountButtonBadge();
syncSelectors();
syncUI();

// Auto-sync accounts with the cloud in the background on startup!
accounts.syncAllWithCloud().then((res) => {
  if (res.changed) {
    applyActiveProfilesToRuntime();
    updateAccountButtonBadge();
    updateShopButtonBadge();
    renderCloset();
    renderShop();
    syncSelectors();
    if (accountDialog.open) renderAccountDialog(false);
  }
});

// Auto-fill and open Online Room dialog if user opened an invite link (?room=FOOD-XXXX)
const urlRoom = normalizeRoomCode(new URLSearchParams(window.location.search).get('room'));
if (urlRoom) {
  joinCodeInput.value = urlRoom;
  if (!onlineDialog.open) onlineDialog.showModal();
}

requestAnimationFrame(loop);
