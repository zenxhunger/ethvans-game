// Foodland Accounts: Username + Password accounts with per-player slot login (P1-P4)
// Saves coins, all Shop upgrades, Closet heroes, and battle progress in localStorage
// with salted SHA-256 password hashing and portable Transfer Codes for moving devices.

import { SHOP_UPGRADES } from './game.js';

const ACCOUNTS_STORAGE_KEY = 'foodland_accounts_v1';
const DIFF_RANK = { easy: 1, medium: 2, hard: 3 };

export function makeEmptyUpgrades() {
  return Object.fromEntries(SHOP_UPGRADES.map((u) => [u.id, 0]));
}

export function makeDefaultProgress() {
  return {
    healthyStoryWins: 0,
    junkStoryWins: 0,
    healthyBestDiff: null,
    junkBestDiff: null,
    vsWins: 0,
    totalWins: 0,
    cratesCleared: 0,
    bestScore: 0,
  };
}

function sanitizeUpgrades(raw) {
  const out = makeEmptyUpgrades();
  if (!raw || typeof raw !== 'object') return out;
  for (const item of SHOP_UPGRADES) {
    const lvl = Number(raw[item.id]);
    if (Number.isFinite(lvl)) {
      out[item.id] = Math.max(0, Math.min(item.costs.length, Math.floor(lvl)));
    }
  }
  return out;
}

function sanitizeProgress(raw) {
  const base = makeDefaultProgress();
  if (!raw || typeof raw !== 'object') return base;
  for (const k of ['healthyStoryWins', 'junkStoryWins', 'vsWins', 'totalWins', 'cratesCleared', 'bestScore']) {
    const n = Number(raw[k]);
    if (Number.isFinite(n) && n >= 0) base[k] = Math.floor(n);
  }
  if (raw.healthyBestDiff in DIFF_RANK) base.healthyBestDiff = raw.healthyBestDiff;
  if (raw.junkBestDiff in DIFF_RANK) base.junkBestDiff = raw.junkBestDiff;
  return base;
}

function sanitizeCloset(raw) {
  const healthy = typeof raw?.healthy === 'string' && raw.healthy ? raw.healthy : 'carrot';
  let junk = typeof raw?.junk === 'string' && raw.junk ? raw.junk : 'pizza';
  if (junk === 'marshmallowMuscle') junk = 'muscleMilkshake';
  return { healthy, junk };
}

export function normalizeUsernameKey(raw) {
  return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
}

export function validateCredentials(rawUsername, rawPassword) {
  const display = String(rawUsername || '').trim();
  const key = normalizeUsernameKey(display);
  const password = String(rawPassword || '');
  if (display.length < 2 || display.length > 18 || key.length < 2) {
    return { ok: false, error: 'Username must be 2–18 letters or numbers.' };
  }
  if (password.length < 3 || password.length > 48) {
    return { ok: false, error: 'Password must be at least 3 characters.' };
  }
  return { ok: true, display, key, password };
}

function randomSalt() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < 12; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}:foodland_v1`;
  try {
    if (globalThis.crypto?.subtle) {
      const bytes = new TextEncoder().encode(input);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below for non-secure local HTTP contexts
  }
  // Deterministic salted fallback hash
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let r = 0; r < 64; r++) {
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i) ^ (r & 0xff);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + r), 0x85ebca6b) >>> 0;
    }
  }
  return `fb_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export class AccountStore {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage || null;
    this.users = {};
    this.activeSlots = { p1: null, p2: null, p3: null, p4: null };
    this._load();
  }

  _load() {
    if (!this.storage) return;
    try {
      const raw = JSON.parse(this.storage.getItem(ACCOUNTS_STORAGE_KEY) || 'null');
      if (raw?.users && typeof raw.users === 'object') {
        for (const [k, u] of Object.entries(raw.users)) {
          if (!u || typeof u !== 'object' || !u.passwordHash || !u.salt) continue;
          const key = normalizeUsernameKey(k);
          if (!key) continue;
          this.users[key] = {
            username: String(u.username || key).slice(0, 18),
            salt: String(u.salt),
            passwordHash: String(u.passwordHash),
            createdAt: Number(u.createdAt) || Date.now(),
            coins: Math.max(0, Math.floor(Number(u.coins) || 0)),
            upgrades: sanitizeUpgrades(u.upgrades),
            closet: sanitizeCloset(u.closet),
            progress: sanitizeProgress(u.progress),
          };
        }
      }
      if (raw?.activeSlots && typeof raw.activeSlots === 'object') {
        for (const slot of ['p1', 'p2', 'p3', 'p4']) {
          const uKey = normalizeUsernameKey(raw.activeSlots[slot]);
          this.activeSlots[slot] = uKey && this.users[uKey] ? uKey : null;
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(
        ACCOUNTS_STORAGE_KEY,
        JSON.stringify({ users: this.users, activeSlots: this.activeSlots })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  getActiveAccount(slotNum) {
    const slotKey = `p${slotNum}`;
    const uKey = this.activeSlots[slotKey];
    return uKey && this.users[uKey] ? this.users[uKey] : null;
  }

  getActiveKey(slotNum) {
    return this.activeSlots[`p${slotNum}`] || null;
  }

  listUsernames() {
    return Object.values(this.users).map((u) => u.username).sort((a, b) => a.localeCompare(b));
  }

  async createAccount(slotNum, rawUsername, rawPassword, seed = null) {
    const check = validateCredentials(rawUsername, rawPassword);
    if (!check.ok) return check;
    if (this.users[check.key]) {
      return { ok: false, error: `Username "${check.display}" already exists! Click Log In instead.` };
    }

    const salt = randomSalt();
    const passwordHash = await hashPassword(check.password, salt);
    const account = {
      username: check.display,
      salt,
      passwordHash,
      createdAt: Date.now(),
      coins: Math.max(0, Math.floor(Number(seed?.coins) || 0)),
      upgrades: sanitizeUpgrades(seed?.upgrades),
      closet: sanitizeCloset(seed?.closet),
      progress: makeDefaultProgress(),
    };
    this.users[check.key] = account;
    this._assignToSlot(slotNum, check.key);
    this.save();
    return { ok: true, account };
  }

  async login(slotNum, rawUsername, rawPassword) {
    const check = validateCredentials(rawUsername, rawPassword);
    if (!check.ok) return check;
    const account = this.users[check.key];
    if (!account) {
      return { ok: false, error: `No account named "${check.display}" found on this device. Click Create Account!` };
    }
    const attempted = await hashPassword(check.password, account.salt);
    if (attempted !== account.passwordHash) {
      return { ok: false, error: 'Wrong password! Please try again.' };
    }
    this._assignToSlot(slotNum, check.key);
    this.save();
    return { ok: true, account };
  }

  _assignToSlot(slotNum, userKey) {
    const targetSlot = `p${slotNum}`;
    // Prevent the exact same account from being signed into two slots simultaneously
    for (const s of ['p1', 'p2', 'p3', 'p4']) {
      if (this.activeSlots[s] === userKey && s !== targetSlot) {
        this.activeSlots[s] = null;
      }
    }
    this.activeSlots[targetSlot] = userKey;
  }

  logout(slotNum) {
    this.activeSlots[`p${slotNum}`] = null;
    this.save();
  }

  syncSlotShopAndCloset(slotNum, { coins, upgrades, closet }) {
    const acc = this.getActiveAccount(slotNum);
    if (!acc) return;
    if (typeof coins === 'number' && Number.isFinite(coins)) {
      acc.coins = Math.max(0, Math.floor(coins));
    }
    if (upgrades) acc.upgrades = sanitizeUpgrades(upgrades);
    if (closet) acc.closet = sanitizeCloset(closet);
    this.save();
  }

  recordBattleWin(slotNum, { mode, side, difficultyKey, score = 0, cratesDone = 0, storyComplete = false }) {
    const acc = this.getActiveAccount(slotNum);
    if (!acc) return;
    const pr = acc.progress;
    pr.totalWins += 1;
    pr.cratesCleared += Math.max(0, Math.floor(cratesDone || 0));
    if (score > pr.bestScore) pr.bestScore = Math.floor(score);

    if (mode === 'vs') {
      pr.vsWins += 1;
    } else if (storyComplete) {
      if (side === 'healthy') {
        pr.healthyStoryWins += 1;
        if (!pr.healthyBestDiff || (DIFF_RANK[difficultyKey] || 0) > (DIFF_RANK[pr.healthyBestDiff] || 0)) {
          pr.healthyBestDiff = difficultyKey in DIFF_RANK ? difficultyKey : pr.healthyBestDiff;
        }
      } else if (side === 'junk') {
        pr.junkStoryWins += 1;
        if (!pr.junkBestDiff || (DIFF_RANK[difficultyKey] || 0) > (DIFF_RANK[pr.junkBestDiff] || 0)) {
          pr.junkBestDiff = difficultyKey in DIFF_RANK ? difficultyKey : pr.junkBestDiff;
        }
      }
    }
    this.save();
  }

  exportTransferCode(slotNum) {
    const acc = this.getActiveAccount(slotNum);
    if (!acc) return '';
    const payload = JSON.stringify(acc);
    const bytes = new TextEncoder().encode(payload);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return `FOODACCT1:${btoa(bin)}`;
  }

  importTransferCode(slotNum, rawCode) {
    const trimmed = String(rawCode || '').trim();
    if (!trimmed.startsWith('FOODACCT1:')) {
      return { ok: false, error: 'Invalid Transfer Code. It should start with FOODACCT1:.' };
    }
    try {
      const bin = atob(trimmed.slice('FOODACCT1:'.length));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      const key = normalizeUsernameKey(parsed?.username);
      if (!key || !parsed?.passwordHash || !parsed?.salt) {
        return { ok: false, error: 'Transfer Code is corrupted or incomplete.' };
      }
      this.users[key] = {
        username: String(parsed.username).slice(0, 18),
        salt: String(parsed.salt),
        passwordHash: String(parsed.passwordHash),
        createdAt: Number(parsed.createdAt) || Date.now(),
        coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
        upgrades: sanitizeUpgrades(parsed.upgrades),
        closet: sanitizeCloset(parsed.closet),
        progress: sanitizeProgress(parsed.progress),
      };
      this._assignToSlot(slotNum, key);
      this.save();
      return { ok: true, account: this.users[key] };
    } catch {
      return { ok: false, error: 'Could not read Transfer Code. Make sure you copied the whole code.' };
    }
  }
}
