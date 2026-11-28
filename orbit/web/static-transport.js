// Static hosting transport for Orbit (GitHub Pages / any static file server).
// Runs the exact same authoritative ../server/engine.js inside the host browser,
// syncing remote players over zero-dependency TLS WebSocket MQTT (plus
// BroadcastChannel for zero-latency same-browser tabs), and supports a 1-click
// Solo Preview mode with 3 maze-navigating AI bots.

import {apply, addPlayer, createRoom, view, targetFor, GameError, CENTER} from '../server/engine.js';
import {STATIONS, WORLD, canStand, clearPassage} from './map.js';

const TOPIC_PREFIX = 'ethvans-orbit/v1/';
const BROKER_URLS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt',
];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = ['Nova (Bot)', 'Pulse (Bot)', 'Echo (Bot)'];

const enc = new TextEncoder();
const dec = new TextDecoder();

function randomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), n => CODE_CHARS[n % CODE_CHARS.length]).join('');
}

function randomToken() {
  return crypto.randomUUID() + crypto.randomUUID();
}

// --- Minimal pure-JS MQTT 3.1.1 over browser WebSocket ---

function encodeVarLen(n) {
  const out = [];
  let x = n;
  do {
    let b = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) b |= 128;
    out.push(b);
  } while (x > 0);
  return out;
}

function encodeUtf8(str) {
  const bytes = enc.encode(str);
  return [(bytes.length >> 8) & 0xff, bytes.length & 0xff, ...bytes];
}

function connectPacket(clientId) {
  const vh = [0, 4, 77, 81, 84, 84, 4, 2, 0, 45];
  const pl = encodeUtf8(clientId);
  return new Uint8Array([0x10, ...encodeVarLen(vh.length + pl.length), ...vh, ...pl]);
}

function subscribePacket(pid, topic) {
  const vh = [(pid >> 8) & 0xff, pid & 0xff];
  const pl = [...encodeUtf8(topic), 0x00];
  return new Uint8Array([0x82, ...encodeVarLen(vh.length + pl.length), ...vh, ...pl]);
}

function publishPacket(topic, obj) {
  const tf = encodeUtf8(topic);
  const pl = enc.encode(JSON.stringify(obj));
  const head = [0x30, ...encodeVarLen(tf.length + pl.length), ...tf];
  const out = new Uint8Array(head.length + pl.length);
  out.set(head, 0);
  out.set(pl, head.length);
  return out;
}

class MiniMqtt {
  constructor(onMessage) {
    this.onMessage = onMessage;
    this.ws = null;
    this.buf = new Uint8Array(0);
    this.pid = 1;
    this.closed = false;
    this.ready = false;
    this.pingTimer = null;
    this.pendingSubs = [];
    this.pendingPubs = [];
    this.readyPromise = new Promise((resolve, reject) => {
      this._resolve = resolve;
      this._reject = reject;
    });
    this._connect(0);
  }

  _connect(idx) {
    if (this.closed) return;
    if (idx >= BROKER_URLS.length) {
      this._reject(new Error('Could not reach online relay servers.'));
      return;
    }
    const url = BROKER_URLS[idx];
    const cid = `orb_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    let settled = false;
    const fail = () => {
      if (settled || this.closed) return;
      settled = true;
      clearTimeout(timer);
      try { this.ws?.close(); } catch {}
      this.ws = null;
      this._connect(idx + 1);
    };
    let timer = setTimeout(fail, 5000);
    try {
      this.ws = new WebSocket(url, 'mqtt');
      this.ws.binaryType = 'arraybuffer';
    } catch {
      fail();
      return;
    }
    this.ws.onopen = () => {
      if (this.closed) return;
      try { this.ws.send(connectPacket(cid)); } catch { fail(); }
    };
    this.ws.onmessage = ev => {
      if (this.closed) return;
      const chunk = new Uint8Array(ev.data);
      const merged = new Uint8Array(this.buf.length + chunk.length);
      merged.set(this.buf, 0);
      merged.set(chunk, this.buf.length);
      this.buf = merged;
      this._parse(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          this.ready = true;
          const hadSubs = this.pendingSubs.length > 0;
          for (const t of this.pendingSubs) this._sendSub(t);
          this.pendingSubs = [];
          const queuedPubs = this.pendingPubs;
          this.pendingPubs = [];
          if (queuedPubs.length) {
            setTimeout(() => {
              for (const [t, o] of queuedPubs) this._sendPub(t, o);
            }, hadSubs ? 120 : 0);
          }
          this.pingTimer = setInterval(() => {
            if (this.ws?.readyState === WebSocket.OPEN) {
              try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch {}
            }
          }, 20000);
          this._resolve(url);
        }
      });
    };
    this.ws.onerror = () => { if (!settled) fail(); };
    this.ws.onclose = () => {
      clearTimeout(timer);
      clearInterval(this.pingTimer);
      if (!settled) fail();
      else this.ready = false;
    };
  }

  _parse(onConnack) {
    while (this.buf.length >= 2) {
      const h = this.buf[0], type = h >> 4;
      let mult = 1, rem = 0, i = 1, ok = false;
      while (i < this.buf.length && i <= 4) {
        const b = this.buf[i++];
        rem += (b & 127) * mult;
        if ((b & 128) === 0) { ok = true; break; }
        mult *= 128;
      }
      if (!ok || this.buf.length < i + rem) break;
      const body = this.buf.subarray(i, i + rem);
      this.buf = this.buf.subarray(i + rem);
      if (type === 2 && body[1] === 0) onConnack();
      else if (type === 3) {
        const qos = (h >> 1) & 3;
        const tl = (body[0] << 8) | body[1];
        const topic = dec.decode(body.subarray(2, 2 + tl));
        const start = 2 + tl + (qos > 0 ? 2 : 0);
        try {
          this.onMessage(topic, JSON.parse(dec.decode(body.subarray(start))));
        } catch {}
      }
    }
  }

  _sendSub(topic) {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    const pid = this.pid++;
    if (this.pid > 65000) this.pid = 1;
    try { this.ws.send(subscribePacket(pid, topic)); } catch {}
  }

  _sendPub(topic, obj) {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    try { this.ws.send(publishPacket(topic, obj)); } catch {}
  }

  subscribe(topic) {
    if (this.ready) this._sendSub(topic);
    else this.pendingSubs.push(topic);
  }

  publish(topic, obj) {
    if (this.ready) this._sendPub(topic, obj);
    else this.pendingPubs.push([topic, obj]);
  }

  close() {
    this.closed = true;
    this.ready = false;
    clearInterval(this.pingTimer);
    try { this.ws?.close(); } catch {}
    this.ws = null;
  }
}

// --- Lightweight 40px Grid BFS Pathfinding for Solo Preview Bots ---

const CELL = 40;
const COLS = Math.ceil(WORLD.width / CELL);
const ROWS = Math.ceil(WORLD.height / CELL);
let navGrid = null;

function getNavGrid() {
  if (navGrid) return navGrid;
  navGrid = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (canStand(c * CELL + CELL / 2, r * CELL + CELL / 2)) {
        navGrid[r * COLS + c] = 1;
      }
    }
  }
  return navGrid;
}

function nearestWalkableCell(x, y) {
  const g = getNavGrid();
  const c0 = Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL)));
  const r0 = Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL)));
  if (g[r0 * COLS + c0]) return [c0, r0];
  for (let rad = 1; rad <= 5; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        const c = c0 + dc, r = r0 + dr;
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS && g[r * COLS + c]) return [c, r];
      }
    }
  }
  return [Math.floor(CENTER.x / CELL), Math.floor(CENTER.y / CELL)];
}

function findPath(from, to) {
  const g = getNavGrid();
  const [sc, sr] = nearestWalkableCell(from.x, from.y);
  const [tc, tr] = nearestWalkableCell(to.x, to.y);
  const startIdx = sr * COLS + sc;
  const targetIdx = tr * COLS + tc;
  if (startIdx === targetIdx) return [{x: to.x, y: to.y}];

  const prev = new Int32Array(COLS * ROWS).fill(-1);
  const queue = [startIdx];
  prev[startIdx] = startIdx;
  let head = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === targetIdx) break;
    const c = cur % COLS, r = Math.floor(cur / COLS);
    for (const [dc, dr] of dirs) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const ni = nr * COLS + nc;
      if (prev[ni] !== -1 || !g[ni]) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (prev[targetIdx] === -1) return [{x: to.x, y: to.y}];
  const pts = [];
  let cur = targetIdx;
  while (cur !== startIdx) {
    pts.push({x: (cur % COLS) * CELL + CELL / 2, y: Math.floor(cur / COLS) * CELL + CELL / 2});
    cur = prev[cur];
  }
  pts.reverse();
  pts.push({x: to.x, y: to.y});
  return pts;
}

function createBotController(room, botTokens) {
  const brains = new Map();
  for (const b of botTokens) {
    brains.set(b.id, {
      token: b.token,
      clientId: `bot-${b.id}`,
      seq: 0,
      sampleId: 0,
      path: [],
      goalStation: null,
      pauseUntil: 0,
      meetingKey: '',
      chatSent: false,
      voteAt: 0,
    });
  }

  let lastTick = Date.now();

  function pickGoal(player, brain) {
    if (!player.impostor) {
      const unfinished = player.tasks.filter(idx => !player.completed.includes(idx));
      if (unfinished.length) {
        const idx = unfinished[Math.floor(Math.random() * unfinished.length)];
        brain.goalStation = idx;
        return STATIONS[idx];
      }
    }
    const idx = Math.floor(Math.random() * STATIONS.length);
    brain.goalStation = idx;
    return STATIONS[idx];
  }

  return function tickBots(now = Date.now()) {
    const dt = Math.min(0.15, Math.max(0.02, (now - lastTick) / 1000));
    lastTick = now;
    for (const [id, brain] of brains) {
      const p = room.players.find(q => q.id === id);
      if (!p || p.left) continue;
      try {
        if (room.phase === 'playing') {
          const target = targetFor(room, p);
          // Impostor bot kills a nearby crewmate when cooldown is ready
          if (p.impostor && p.alive && target?.kind === 'kill' && room.clock >= p.cooldown) {
            apply(room, brain.token, {type: 'attack', seq: ++brain.seq, clientId: brain.clientId}, now);
            brain.path = [];
            continue;
          }
          // Crewmate bot reports a visible body
          if (!p.impostor && p.alive && target?.kind === 'report') {
            const samples = [];
            for (let i = 0; i < 4; i++) samples.push({id: ++brain.sampleId, x: 0, y: 0, action: true, dt: 0.04});
            apply(room, brain.token, {type: 'sync', seq: ++brain.seq, clientId: brain.clientId, inputEpoch: room.inputEpoch || 0, samples}, now);
            continue;
          }
          // Hold action on assigned station (or fake a task briefly if impostor)
          const atOwnTask = target?.kind === 'task' && !p.impostor && p.tasks.includes(target.index) && !p.completed.includes(target.index);
          const atFakeTask = target?.kind === 'task' && p.impostor && target.index === brain.goalStation && now < brain.pauseUntil;
          if (atOwnTask || atFakeTask) {
            const steps = Math.max(1, Math.ceil(dt / 0.04));
            const stepDt = dt / steps;
            const samples = [];
            for (let i = 0; i < steps; i++) samples.push({id: ++brain.sampleId, x: 0, y: 0, action: true, dt: stepDt});
            apply(room, brain.token, {type: 'sync', seq: ++brain.seq, clientId: brain.clientId, inputEpoch: room.inputEpoch || 0, samples}, now);
            continue;
          }
          // Choose or follow maze path
          if (!brain.path.length) {
            const dest = pickGoal(p, brain);
            brain.path = findPath(p, dest);
            if (p.impostor) brain.pauseUntil = now + 2600;
          }
          while (brain.path.length && Math.hypot(brain.path[0].x - p.x, brain.path[0].y - p.y) < 20) {
            brain.path.shift();
          }
          let ix = 0, iy = 0;
          if (brain.path.length) {
            const wp = brain.path[0];
            const dx = wp.x - p.x, dy = wp.y - p.y;
            const d = Math.hypot(dx, dy) || 1;
            ix = dx / d;
            iy = dy / d;
            // If direct line to final station is clear and close, head straight there
            if (brain.path.length === 1 && clearPassage(p, wp) && d < 32) {
              brain.path.shift();
            }
          }
          const steps = Math.max(1, Math.ceil(dt / 0.04));
          const stepDt = dt / steps;
          const samples = [];
          for (let i = 0; i < steps; i++) samples.push({id: ++brain.sampleId, x: ix, y: iy, action: false, dt: stepDt});
          apply(room, brain.token, {type: 'sync', seq: ++brain.seq, clientId: brain.clientId, inputEpoch: room.inputEpoch || 0, samples}, now);
        } else if (room.phase === 'meeting' && p.alive) {
          const mKey = `${room.round}:${room.meeting?.number}`;
          if (brain.meetingKey !== mKey) {
            brain.meetingKey = mKey;
            brain.chatSent = false;
            brain.voteAt = now + 2500 + Math.floor(Math.random() * 2500);
          }
          if (!brain.chatSent && now >= brain.voteAt - 1200) {
            brain.chatSent = true;
            const lines = [
              'I was working on tasks in the corridors.',
              'Did anyone see who left Cafeteria?',
              'Not sure yet — skipping for now.',
              'Watch the dark corners around Reactor and Security.',
            ];
            const text = lines[Math.floor(Math.random() * lines.length)];
            apply(room, brain.token, {type: 'chat', text, seq: ++brain.seq, clientId: brain.clientId}, now);
          } else if (now >= brain.voteAt && !Object.hasOwn(room.meeting.votes, p.id)) {
            apply(room, brain.token, {type: 'vote', target: 'skip', seq: ++brain.seq, clientId: brain.clientId}, now);
          } else {
            apply(room, brain.token, {type: 'sync', seq: ++brain.seq, clientId: brain.clientId}, now);
          }
        } else {
          // Keep bot heartbeat fresh in lobby / reveal / results / ended
          apply(room, brain.token, {type: 'sync', seq: ++brain.seq, clientId: brain.clientId}, now);
        }
      } catch {
        // Ignore transient bot errors during phase switches
      }
    }
  };
}

// --- Static Host + Guest Transport ---

class StaticOrbitTransport {
  constructor() {
    this.hostRoom = null;
    this.hostMqtt = null;
    this.hostBc = null;
    this.botTimer = null;
    this.tickBots = null;

    this.guestCode = null;
    this.guestMqtt = null;
    this.guestBc = null;
    this.pendingReqs = new Map();
    this.seenReqs = new Set();
  }

  _teardownHost() {
    clearInterval(this.botTimer);
    this.botTimer = null;
    this.tickBots = null;
    this.hostMqtt?.close();
    this.hostMqtt = null;
    this.hostBc?.close();
    this.hostBc = null;
    this.hostRoom = null;
  }

  _teardownGuest() {
    this.guestMqtt?.close();
    this.guestMqtt = null;
    this.guestBc?.close();
    this.guestBc = null;
    this.guestCode = null;
    for (const [, p] of this.pendingReqs) {
      clearTimeout(p.timer);
      p.reject(new Error('Disconnected from room.'));
    }
    this.pendingReqs.clear();
  }

  _handleRemoteRequest(msg, replyFn) {
    if (!this.hostRoom || !msg?.reqId) return;
    if (this.seenReqs.has(msg.reqId)) return;
    this.seenReqs.add(msg.reqId);
    if (this.seenReqs.size > 400) {
      const first = this.seenReqs.values().next().value;
      this.seenReqs.delete(first);
    }
    const now = Date.now();
    try {
      if (msg.kind === 'join') {
        const secret = randomToken();
        const p = addPlayer(this.hostRoom, secret, msg.body?.name, now);
        const cid = typeof msg.body?.clientId === 'string' ? msg.body.clientId.slice(0, 80) : null;
        if (cid) { p.controllerId = cid; p.controllerSeen = now; }
        this.hostRoom.updated = now;
        this.hostRoom.expires = now + 7200000;
        replyFn({reqId: msg.reqId, ok: true, data: {token: secret, state: view(this.hostRoom, p, now)}});
      } else if (msg.kind === 'command') {
        const next = apply(this.hostRoom, msg.token, msg.body || {}, now);
        replyFn({reqId: msg.reqId, ok: true, data: next});
      }
    } catch (e) {
      replyFn({
        reqId: msg.reqId,
        ok: false,
        error: e instanceof GameError ? e.message : 'Connection problem.',
        status: e.status || 500,
        code: e.code,
      });
    }
  }

  async create(name, clientId, {soloBots = false} = {}) {
    this._teardownHost();
    this._teardownGuest();
    const now = Date.now();
    const code = randomCode();
    const secret = randomToken();
    const room = createRoom(code, secret, name, now);
    if (clientId) {
      room.players[0].controllerId = clientId;
      room.players[0].controllerSeen = now;
    }
    this.hostRoom = room;

    if (soloBots) {
      const botTokens = [];
      for (const botName of BOT_NAMES) {
        const bt = randomToken();
        const bp = addPlayer(room, bt, botName, now);
        bp.controllerId = `bot-${bp.id}`;
        bp.controllerSeen = now;
        botTokens.push({id: bp.id, token: bt});
      }
      this.tickBots = createBotController(room, botTokens);
      this.botTimer = setInterval(() => {
        if (this.hostRoom && this.tickBots) this.tickBots(Date.now());
      }, 140);
      // Launch straight into the 5-second Role Reveal -> 11-room maze!
      const state = apply(room, secret, {type: 'start', seq: 1, clientId}, now);
      return {token: secret, state, initialSeq: 1};
    }

    // Wire BroadcastChannel (same-browser tabs)
    if (typeof BroadcastChannel === 'function') {
      this.hostBc = new BroadcastChannel(`orbit-static-room-${code}`);
      this.hostBc.onmessage = ev => {
        const msg = ev.data;
        if (msg?.dir === 'req') {
          this._handleRemoteRequest(msg, res => this.hostBc?.postMessage({dir: 'res', ...res}));
        }
      };
    }

    // Wire WSS MQTT relay (cross-device phones & computers)
    const reqTopic = `${TOPIC_PREFIX}${code}/req`;
    const resPrefix = `${TOPIC_PREFIX}${code}/res/`;
    this.hostMqtt = new MiniMqtt((topic, msg) => {
      if (topic === reqTopic) {
        this._handleRemoteRequest(msg, res => {
          this.hostMqtt?.publish(`${resPrefix}${msg.replyTo}`, res);
        });
      }
    });
    this.hostMqtt.subscribe(reqTopic);
    // Do not block room creation if offline; same-browser tabs still work immediately
    this.hostMqtt.readyPromise.catch(() => {});

    return {token: secret, state: view(room, room.players[0], now), initialSeq: 0};
  }

  _ensureGuestChannels(code) {
    if (this.guestCode === code && (this.guestMqtt || this.guestBc)) return;
    this._teardownGuest();
    this.guestCode = code;
    this.replySlot = Math.random().toString(36).slice(2, 10);

    const handleRes = res => {
      const pending = this.pendingReqs.get(res?.reqId);
      if (!pending) return;
      clearTimeout(pending.timer);
      this.pendingReqs.delete(res.reqId);
      if (res.ok) pending.resolve(res.data);
      else {
        const err = new Error(res.error || 'Could not connect.');
        err.status = res.status;
        err.code = res.code;
        pending.reject(err);
      }
    };

    if (typeof BroadcastChannel === 'function') {
      this.guestBc = new BroadcastChannel(`orbit-static-room-${code}`);
      this.guestBc.onmessage = ev => {
        if (ev.data?.dir === 'res') handleRes(ev.data);
      };
    }

    const resTopic = `${TOPIC_PREFIX}${code}/res/${this.replySlot}`;
    this.guestMqtt = new MiniMqtt((topic, msg) => {
      if (topic === resTopic) handleRes(msg);
    });
    this.guestMqtt.subscribe(resTopic);
  }

  _sendGuest(code, payload, timeoutMs = 6000) {
    this._ensureGuestChannels(code);
    const reqId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const reqMsg = {reqId, replyTo: this.replySlot, ...payload};
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingReqs.delete(reqId);
        const err = new Error('Could not reach the room host. Check the room code and make sure the host tab is open.');
        err.status = 504;
        reject(err);
      }, timeoutMs);
      this.pendingReqs.set(reqId, {resolve, reject, timer});
      if (this.guestBc) this.guestBc.postMessage({dir: 'req', ...reqMsg});
      if (this.guestMqtt) {
        this.guestMqtt.publish(`${TOPIC_PREFIX}${code}/req`, reqMsg);
      }
    });
  }

  async join(code, name, clientId) {
    if (this.hostRoom?.code === code) {
      const now = Date.now();
      const secret = randomToken();
      const p = addPlayer(this.hostRoom, secret, name, now);
      if (clientId) { p.controllerId = clientId; p.controllerSeen = now; }
      return {token: secret, state: view(this.hostRoom, p, now)};
    }
    return this._sendGuest(code, {kind: 'join', body: {name, clientId}}, 7500);
  }

  async command(code, token, body) {
    if (this.hostRoom?.code === code) {
      const now = Date.now();
      const state = apply(this.hostRoom, token, body, now);
      if (body?.type === 'leave') this._teardownHost();
      return state;
    }
    const state = await this._sendGuest(code, {kind: 'command', token, body}, 5000);
    if (body?.type === 'leave') this._teardownGuest();
    return state;
  }

  detach(code, token, seq, clientId) {
    if (this.hostRoom?.code === code) {
      try { apply(this.hostRoom, token, {type: 'detach', seq, clientId}, Date.now()); } catch {}
      this._teardownHost();
    } else if (this.guestCode === code && this.guestBc) {
      this.guestBc.postMessage({dir: 'req', reqId: `d-${Date.now()}`, kind: 'command', token, body: {type: 'detach', seq, clientId}});
      this._teardownGuest();
    }
  }
}

export const staticTransport = new StaticOrbitTransport();
