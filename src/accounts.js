// Foodland Accounts: Cross-Device Username + Password Accounts (P1-P4)
// Saves coins, all Shop upgrades, Closet heroes, and battle progress both locally
// (localStorage offline cache) AND to dual cloud MQTT retained relays so you can
// log in from any device (Mac, iPhone, iPad, GitHub Pages, or localhost)!

import { SHOP_UPGRADES } from './game.js';

const ACCOUNTS_STORAGE_KEY = 'foodland_accounts_v1';
const CLOUD_TOPIC_PREFIX = 'foodland/jfhs/acct/v1/';
const CLOUD_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];
const DIFF_RANK = { easy: 1, medium: 2, hard: 3 };

const enc = new TextEncoder();
const dec = new TextDecoder();

function encodeVarLen(n) {
  const out = [];
  let x = n;
  do {
    let byte = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) byte |= 128;
    out.push(byte);
  } while (x > 0);
  return out;
}

function encodeUtf8Field(str) {
  const bytes = enc.encode(str);
  return [(bytes.length >> 8) & 0xff, bytes.length & 0xff, ...bytes];
}

function buildConnectPkt(clientId) {
  const vh = [0, 4, 77, 81, 84, 84, 4, 2, 0, 30];
  const payload = encodeUtf8Field(clientId);
  return new Uint8Array([0x10, ...encodeVarLen(vh.length + payload.length), ...vh, ...payload]);
}

function buildSubscribePkt(pid, topic) {
  const payload = [...encodeUtf8Field(topic), 0x00];
  return new Uint8Array([0x82, ...encodeVarLen(2 + payload.length), (pid >> 8) & 0xff, pid & 0xff, ...payload]);
}

function buildRetainedPublishPkt(topic, jsonObj) {
  const tf = encodeUtf8Field(topic);
  const payload = enc.encode(JSON.stringify(jsonObj));
  const rem = tf.length + payload.length;
  // 0x31 = PUBLISH, QoS 0, RETAIN = 1
  const header = [0x31, ...encodeVarLen(rem), ...tf];
  const out = new Uint8Array(header.length + payload.length);
  out.set(header, 0);
  out.set(payload, header.length);
  return out;
}

function parseMqttPackets(buf, onPacket) {
  let view = buf;
  while (view.length >= 2) {
    const header = view[0];
    const pktType = header >> 4;
    let mult = 1;
    let remLen = 0;
    let idx = 1;
    let complete = false;
    while (idx < view.length && idx <= 4) {
      const b = view[idx++];
      remLen += (b & 127) * mult;
      if ((b & 128) === 0) {
        complete = true;
        break;
      }
      mult *= 128;
    }
    if (!complete || view.length < idx + remLen) break;
    const body = view.subarray(idx, idx + remLen);
    view = view.subarray(idx + remLen);
    onPacket(pktType, header, body);
  }
  return view;
}

function fetchFromBroker(url, topic, timeoutMs = 2600) {
  return new Promise((resolve) => {
    if (typeof WebSocket === 'undefined') { resolve(null); return; }
    let ws = null;
    let settled = false;
    let buf = new Uint8Array(0);
    let subWaitTimer = null;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(overallTimer);
      clearTimeout(subWaitTimer);
      try { ws?.close(); } catch {}
      resolve(val);
    };
    const overallTimer = setTimeout(() => finish(null), timeoutMs);
    try {
      ws = new WebSocket(url, 'mqtt');
      ws.binaryType = 'arraybuffer';
    } catch {
      finish(null);
      return;
    }
    ws.onopen = () => {
      try {
        ws.send(buildConnectPkt(`fl_af_${Math.random().toString(36).slice(2, 10)}`));
      } catch {
        finish(null);
      }
    };
    ws.onmessage = (ev) => {
      const chunk = new Uint8Array(ev.data);
      const merged = new Uint8Array(buf.length + chunk.length);
      merged.set(buf, 0);
      merged.set(chunk, buf.length);
      buf = parseMqttPackets(merged, (pktType, header, body) => {
        if (pktType === 2 && body[1] === 0) {
          try { ws.send(buildSubscribePkt(1, topic)); } catch { finish(null); }
        } else if (pktType === 9) {
          // SUBACK received: retained message arrives immediately if it exists, wait 450ms then assume empty
          clearTimeout(subWaitTimer);
          subWaitTimer = setTimeout(() => finish(null), 450);
        } else if (pktType === 3) {
          const qos = (header >> 1) & 0x03;
          const topicLen = (body[0] << 8) | body[1];
          let start = 2 + topicLen;
          if (qos > 0) start += 2;
          const text = dec.decode(body.subarray(start));
          if (!text) { finish(null); return; }
          try {
            finish(JSON.parse(text));
          } catch {
            finish(null);
          }
        }
      });
    };
    ws.onerror = () => finish(null);
    ws.onclose = () => finish(null);
  });
}

function publishToBroker(url, topic, dataObj, timeoutMs = 2800) {
  return new Promise((resolve) => {
    if (typeof WebSocket === 'undefined') { resolve(false); return; }
    let ws = null;
    let settled = false;
    let buf = new Uint8Array(0);
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(overallTimer);
      try { ws?.close(); } catch {}
      resolve(ok);
    };
    const overallTimer = setTimeout(() => finish(false), timeoutMs);
    try {
      ws = new WebSocket(url, 'mqtt');
      ws.binaryType = 'arraybuffer';
    } catch {
      finish(false);
      return;
    }
    ws.onopen = () => {
      try {
        ws.send(buildConnectPkt(`fl_ap_${Math.random().toString(36).slice(2, 10)}`));
      } catch {
        finish(false);
      }
    };
    ws.onmessage = (ev) => {
      const chunk = new Uint8Array(ev.data);
      const merged = new Uint8Array(buf.length + chunk.length);
      merged.set(buf, 0);
      merged.set(chunk, buf.length);
      buf = parseMqttPackets(merged, (pktType, _header, body) => {
        if (pktType === 2 && body[1] === 0) {
          try {
            ws.send(buildRetainedPublishPkt(topic, dataObj));
            setTimeout(() => finish(true), 220);
          } catch {
            finish(false);
          }
        }
      });
    };
    ws.onerror = () => finish(false);
    ws.onclose = () => finish(false);
  });
}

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

function sanitizeAccountRecord(raw, fallbackKey = '') {
  if (!raw || typeof raw !== 'object' || !raw.passwordHash || !raw.salt) return null;
  const key = normalizeUsernameKey(raw.username || fallbackKey);
  if (!key) return null;
  const createdAt = Number(raw.createdAt) || Date.now();
  return {
    username: String(raw.username || key).slice(0, 18),
    salt: String(raw.salt),
    passwordHash: String(raw.passwordHash),
    createdAt,
    updatedAt: Number(raw.updatedAt) || createdAt,
    coins: Math.max(0, Math.floor(Number(raw.coins) || 0)),
    upgrades: sanitizeUpgrades(raw.upgrades),
    closet: sanitizeCloset(raw.closet),
    progress: sanitizeProgress(raw.progress),
  };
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
      const bytes = enc.encode(input);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below for non-secure local HTTP contexts
  }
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
  constructor(storage = globalThis.localStorage, { cloudEnabled = true } = {}) {
    this.storage = storage || null;
    this.cloudEnabled = cloudEnabled;
    this.users = {};
    this.activeSlots = { p1: null, p2: null, p3: null, p4: null };
    this._pushTimers = new Map();
    this._load();
  }

  _load() {
    if (!this.storage) return;
    try {
      const raw = JSON.parse(this.storage.getItem(ACCOUNTS_STORAGE_KEY) || 'null');
      if (raw?.users && typeof raw.users === 'object') {
        for (const [k, u] of Object.entries(raw.users)) {
          const clean = sanitizeAccountRecord(u, k);
          if (clean) this.users[normalizeUsernameKey(k)] = clean;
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
    const uKey = this.activeSlots[`p${slotNum}`];
    return uKey && this.users[uKey] ? this.users[uKey] : null;
  }

  getActiveKey(slotNum) {
    return this.activeSlots[`p${slotNum}`] || null;
  }

  listUsernames() {
    return Object.values(this.users).map((u) => u.username).sort((a, b) => a.localeCompare(b));
  }

  async _fetchCloudAccount(userKey) {
    if (!this.cloudEnabled || !userKey) return null;
    const topic = `${CLOUD_TOPIC_PREFIX}${userKey}`;
    const results = await Promise.all(CLOUD_BROKERS.map((url) => fetchFromBroker(url, topic)));
    let best = null;
    for (const raw of results) {
      const clean = sanitizeAccountRecord(raw, userKey);
      if (clean && (!best || clean.updatedAt > best.updatedAt)) {
        best = clean;
      }
    }
    return best;
  }

  async _pushCloudAccount(userKey, account) {
    if (!this.cloudEnabled || !userKey || !account) return false;
    const topic = `${CLOUD_TOPIC_PREFIX}${userKey}`;
    const results = await Promise.all(CLOUD_BROKERS.map((url) => publishToBroker(url, topic, account)));
    return results.some(Boolean);
  }

  _scheduleCloudPush(userKey) {
    if (!this.cloudEnabled || !userKey || !this.users[userKey]) return;
    clearTimeout(this._pushTimers.get(userKey));
    const id = setTimeout(() => {
      this._pushTimers.delete(userKey);
      if (this.users[userKey]) {
        this._pushCloudAccount(userKey, this.users[userKey]);
      }
    }, 350);
    this._pushTimers.set(userKey, id);
  }

  // Sync every local account with the cloud on startup (pushes pre-existing local accounts up & pulls newer progress down!)
  async syncAllWithCloud() {
    if (!this.cloudEnabled) return { changed: false, syncedCount: 0 };
    const keys = Object.keys(this.users);
    if (keys.length === 0) return { changed: false, syncedCount: 0 };
    let changed = false;
    let syncedCount = 0;

    await Promise.all(keys.map(async (key) => {
      const local = this.users[key];
      if (!local) return;
      const remote = await this._fetchCloudAccount(key);
      if (remote && remote.passwordHash === local.passwordHash && remote.updatedAt > local.updatedAt) {
        this.users[key] = remote;
        changed = true;
        syncedCount += 1;
      } else {
        const ok = await this._pushCloudAccount(key, local);
        if (ok) syncedCount += 1;
      }
    }));

    if (changed) this.save();
    return { changed, syncedCount };
  }

  async syncSlotNow(slotNum) {
    const key = this.getActiveKey(slotNum);
    if (!key || !this.users[key]) return { ok: false, error: 'Not signed in.' };
    if (!this.cloudEnabled) return { ok: false, error: 'Cloud sync is offline.' };

    const local = this.users[key];
    const remote = await this._fetchCloudAccount(key);
    let pulledNewer = false;
    if (remote && remote.passwordHash === local.passwordHash && remote.updatedAt > local.updatedAt) {
      this.users[key] = remote;
      this.save();
      pulledNewer = true;
    }
    const pushed = await this._pushCloudAccount(key, this.users[key]);
    if (!pushed && !pulledNewer) {
      return { ok: false, error: 'Could not reach cloud sync right now. Saved safely on this device!' };
    }
    return { ok: true, pulledNewer, account: this.users[key] };
  }

  async createAccount(slotNum, rawUsername, rawPassword, seed = null) {
    const check = validateCredentials(rawUsername, rawPassword);
    if (!check.ok) return check;

    // Check BOTH local cache and cloud so nobody overwrites an existing username on another device!
    if (this.users[check.key]) {
      return { ok: false, error: `Username "${check.display}" already exists! Click Log In instead.` };
    }
    const existingCloud = await this._fetchCloudAccount(check.key);
    if (existingCloud) {
      this.users[check.key] = existingCloud;
      this.save();
      return { ok: false, error: `Username "${existingCloud.username}" already exists! Click Log In instead.` };
    }

    const now = Date.now();
    const salt = randomSalt();
    const passwordHash = await hashPassword(check.password, salt);
    const account = {
      username: check.display,
      salt,
      passwordHash,
      createdAt: now,
      updatedAt: now,
      coins: Math.max(0, Math.floor(Number(seed?.coins) || 0)),
      upgrades: sanitizeUpgrades(seed?.upgrades),
      closet: sanitizeCloset(seed?.closet),
      progress: makeDefaultProgress(),
    };
    this.users[check.key] = account;
    this._assignToSlot(slotNum, check.key);
    this.save();
    const cloudSaved = await this._pushCloudAccount(check.key, account);
    return { ok: true, account, cloudSaved };
  }

  async login(slotNum, rawUsername, rawPassword) {
    const check = validateCredentials(rawUsername, rawPassword);
    if (!check.ok) return check;

    const local = this.users[check.key] || null;
    const remote = await this._fetchCloudAccount(check.key);

    let account = local;
    let pulledFromCloud = false;
    if (remote && (!local || remote.updatedAt >= local.updatedAt)) {
      account = remote;
      pulledFromCloud = true;
    }

    if (!account) {
      return { ok: false, error: `No account named "${check.display}" found. Click Create Account to make it!` };
    }

    const attempted = await hashPassword(check.password, account.salt);
    if (attempted !== account.passwordHash) {
      return { ok: false, error: 'Wrong password! Please try again.' };
    }

    this.users[check.key] = account;
    this._assignToSlot(slotNum, check.key);
    this.save();

    // If local was newer (or cloud didn't have it yet), heal the cloud immediately!
    if (!remote || (local && local.updatedAt > remote.updatedAt)) {
      this._pushCloudAccount(check.key, account);
    }
    return { ok: true, account, pulledFromCloud };
  }

  _assignToSlot(slotNum, userKey) {
    const targetSlot = `p${slotNum}`;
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
    const key = this.getActiveKey(slotNum);
    const acc = this.getActiveAccount(slotNum);
    if (!acc || !key) return;
    if (typeof coins === 'number' && Number.isFinite(coins)) {
      acc.coins = Math.max(0, Math.floor(coins));
    }
    if (upgrades) acc.upgrades = sanitizeUpgrades(upgrades);
    if (closet) acc.closet = sanitizeCloset(closet);
    acc.updatedAt = Date.now();
    this.save();
    this._scheduleCloudPush(key);
  }

  recordBattleWin(slotNum, { mode, side, difficultyKey, score = 0, cratesDone = 0, storyComplete = false }) {
    const key = this.getActiveKey(slotNum);
    const acc = this.getActiveAccount(slotNum);
    if (!acc || !key) return;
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
    acc.updatedAt = Date.now();
    this.save();
    this._scheduleCloudPush(key);
  }

  exportTransferCode(slotNum) {
    const acc = this.getActiveAccount(slotNum);
    if (!acc) return '';
    const payload = JSON.stringify(acc);
    const bytes = enc.encode(payload);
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
      const parsed = JSON.parse(dec.decode(bytes));
      const clean = sanitizeAccountRecord(parsed);
      if (!clean) {
        return { ok: false, error: 'Transfer Code is corrupted or incomplete.' };
      }
      const key = normalizeUsernameKey(clean.username);
      clean.updatedAt = Math.max(clean.updatedAt, Date.now());
      this.users[key] = clean;
      this._assignToSlot(slotNum, key);
      this.save();
      this._scheduleCloudPush(key);
      return { ok: true, account: clean };
    } catch {
      return { ok: false, error: 'Could not read Transfer Code. Make sure you copied the whole code.' };
    }
  }
}
