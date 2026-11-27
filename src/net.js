// Zero-dependency Online Multiplayer over standard TLS WebSockets (MQTT 3.1.1)
// Works reliably across Mac Wi-Fi, iPhone 5G/cellular, iPad, Safari, Chrome, and strict NAT/firewalls
// without needing WebRTC STUN/TURN or external CDN scripts!
// Star topology: 1 Host (P1) + up to 3 Guests (P2, P3, P4) = up to 4 players!

export const MAX_ONLINE_PLAYERS = 4;
export const PUBLIC_GAME_URL = 'https://zenxhunger.github.io/junk-food-vs-healthy-stuff/';

const TOPIC_PREFIX = 'foodland/jfhs/v1/';
const BROKER_URLS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt',
];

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

function buildConnectPacket(clientId) {
  const varHeader = [0, 4, 77, 81, 84, 84, 4, 2, 0, 45]; // MQTT 3.1.1, CleanSession, KeepAlive 45s
  const payload = encodeUtf8Field(clientId);
  const rem = varHeader.length + payload.length;
  return new Uint8Array([0x10, ...encodeVarLen(rem), ...varHeader, ...payload]);
}

function buildSubscribePacket(packetId, topic) {
  const varHeader = [(packetId >> 8) & 0xff, packetId & 0xff];
  const payload = [...encodeUtf8Field(topic), 0x00]; // QoS 0
  const rem = varHeader.length + payload.length;
  return new Uint8Array([0x82, ...encodeVarLen(rem), ...varHeader, ...payload]);
}

function buildPublishPacket(topic, jsonObj) {
  const topicField = encodeUtf8Field(topic);
  const payload = enc.encode(JSON.stringify(jsonObj));
  const rem = topicField.length + payload.length;
  const header = [0x30, ...encodeVarLen(rem), ...topicField];
  const out = new Uint8Array(header.length + payload.length);
  out.set(header, 0);
  out.set(payload, header.length);
  return out;
}

// Minimal pure-JS MQTT 3.1.1 over native browser WebSocket (with multi-broker failover!)
class MiniMqttClient {
  constructor({ onConnect, onMessage, onClose, onError }) {
    this.onConnect = onConnect || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onClose = onClose || (() => {});
    this.onError = onError || (() => {});
    this.ws = null;
    this.connected = false;
    this.closed = false;
    this.buf = new Uint8Array(0);
    this.nextPacketId = 1;
    this.pingTimer = null;
    this.connectTimer = null;
  }

  connect(brokerIndex = 0) {
    if (this.closed) return;
    if (brokerIndex >= BROKER_URLS.length) {
      this.onError(new Error('Could not reach online relay servers. Check your internet connection.'));
      return;
    }

    const url = BROKER_URLS[brokerIndex];
    const clientId = `fl_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    let settled = false;

    const failAndTryNext = () => {
      if (settled || this.closed) return;
      settled = true;
      this._clearTimers();
      try { this.ws?.close(); } catch {}
      this.ws = null;
      this.connect(brokerIndex + 1);
    };

    try {
      this.ws = new WebSocket(url, 'mqtt');
      this.ws.binaryType = 'arraybuffer';
    } catch {
      failAndTryNext();
      return;
    }

    this.connectTimer = setTimeout(failAndTryNext, 5500);

    this.ws.onopen = () => {
      if (this.closed) return;
      try {
        this.ws.send(buildConnectPacket(clientId));
      } catch {
        failAndTryNext();
      }
    };

    this.ws.onmessage = (ev) => {
      if (this.closed) return;
      const chunk = new Uint8Array(ev.data);
      const merged = new Uint8Array(this.buf.length + chunk.length);
      merged.set(this.buf, 0);
      merged.set(chunk, this.buf.length);
      this.buf = merged;
      this._parseBuffer(() => {
        if (!settled) {
          settled = true;
          clearTimeout(this.connectTimer);
          this.connectTimer = null;
          this.connected = true;
          this.pingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch {}
            }
          }, 20000);
          this.onConnect(url);
        }
      });
    };

    this.ws.onerror = () => {
      if (!settled) failAndTryNext();
    };

    this.ws.onclose = () => {
      this._clearTimers();
      if (!settled) {
        failAndTryNext();
      } else if (!this.closed) {
        this.connected = false;
        this.onClose();
      }
    };
  }

  _clearTimers() {
    if (this.connectTimer) { clearTimeout(this.connectTimer); this.connectTimer = null; }
    if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
  }

  _parseBuffer(onConnack) {
    while (this.buf.length >= 2) {
      const header = this.buf[0];
      const pktType = header >> 4;
      let mult = 1;
      let remLen = 0;
      let idx = 1;
      let completeVarLen = false;

      while (idx < this.buf.length && idx <= 4) {
        const b = this.buf[idx++];
        remLen += (b & 127) * mult;
        if ((b & 128) === 0) {
          completeVarLen = true;
          break;
        }
        mult *= 128;
      }

      if (!completeVarLen || this.buf.length < idx + remLen) break;

      const body = this.buf.subarray(idx, idx + remLen);
      this.buf = this.buf.subarray(idx + remLen);

      if (pktType === 2) {
        // CONNACK (return code 0 = accepted)
        if (body[1] === 0) onConnack();
      } else if (pktType === 3) {
        // PUBLISH
        const qos = (header >> 1) & 0x03;
        const topicLen = (body[0] << 8) | body[1];
        const topic = dec.decode(body.subarray(2, 2 + topicLen));
        let payloadStart = 2 + topicLen;
        if (qos > 0) payloadStart += 2; // Skip packet ID if broker echoed QoS > 0
        const text = dec.decode(body.subarray(payloadStart));
        try {
          const msg = JSON.parse(text);
          this.onMessage(topic, msg);
        } catch {
          // Ignore malformed JSON
        }
      }
    }
  }

  subscribe(topic) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const pid = this.nextPacketId++;
    if (this.nextPacketId > 65000) this.nextPacketId = 1;
    try {
      this.ws.send(buildSubscribePacket(pid, topic));
    } catch {}
  }

  publish(topic, obj) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(buildPublishPacket(topic, obj));
    } catch {}
  }

  close() {
    this.closed = true;
    this.connected = false;
    this._clearTimers();
    if (this.ws) {
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
  }
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FOOD-${suffix}`;
}

export function normalizeRoomCode(raw) {
  const cleaned = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 16);
  if (!cleaned) return '';
  if (/^FOOD[A-Z0-9]{4}$/.test(cleaned)) {
    return `FOOD-${cleaned.slice(4)}`;
  }
  return cleaned;
}

export function buildInviteUrl(roomCode) {
  const isLocal = window.location.hostname === '127.0.0.1'
    || window.location.hostname === 'localhost'
    || window.location.protocol === 'file:';
  const base = isLocal ? PUBLIC_GAME_URL : `${window.location.origin}${window.location.pathname}`;
  const url = new URL(base);
  url.searchParams.set('room', roomCode);
  return url.toString();
}

export class OnlineManager {
  constructor({ onStatus, onMessage, onGuestLeave, onDisconnect }) {
    this.onStatus = onStatus || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onGuestLeave = onGuestLeave || (() => {});
    this.onDisconnect = onDisconnect || (() => {});

    this.client = null;
    this.myId = `p_${Math.random().toString(36).slice(2, 10)}`;
    this.guests = new Map(); // Host only: slot (2|3|4) -> { id, lastSeen }
    this.role = null;        // 'host' | 'guest' | null
    this.mySlot = 1;
    this.roomCode = '';
    this.knownPlayerCount = 1;
    this.status = 'offline'; // 'offline' | 'connecting' | 'waiting' | 'connected' | 'error'
    this.statusText = 'Not connected to an online room.';

    this._timers = [];
    this._lastHostSeen = 0;

    window.addEventListener('beforeunload', () => {
      if (this.client && this.client.connected && this.roomCode) {
        if (this.role === 'host') {
          this.client.publish(this._fromHostTopic, { type: 'hostLeft' });
        } else if (this.role === 'guest') {
          this.client.publish(this._toHostTopic, { type: 'leave', from: this.myId });
        }
      }
    });
  }

  get _toHostTopic() {
    return `${TOPIC_PREFIX}${this.roomCode.toLowerCase()}/to-host`;
  }

  get _fromHostTopic() {
    return `${TOPIC_PREFIX}${this.roomCode.toLowerCase()}/from-host`;
  }

  _clearTimers() {
    for (const id of this._timers) {
      clearInterval(id);
      clearTimeout(id);
    }
    this._timers = [];
  }

  get activeSlots() {
    if (this.role === 'host') {
      return [1, ...Array.from(this.guests.keys()).sort((a, b) => a - b)];
    }
    if (this.role === 'guest' && this.isOnline) {
      return Array.from({ length: this.knownPlayerCount }, (_, i) => i + 1);
    }
    return [1];
  }

  get playerCount() {
    if (this.role === 'host') return this.activeSlots.length;
    if (this.role === 'guest' && this.isOnline) return Math.max(2, this.knownPlayerCount);
    return 1;
  }

  get isOnline() {
    if (!this.client || !this.client.connected) return false;
    if (this.role === 'host') return this.guests.size > 0;
    if (this.role === 'guest') return this.status === 'connected';
    return false;
  }

  get isHost() {
    return this.role === 'host' && this.isOnline;
  }

  get isGuest() {
    return this.role === 'guest' && this.isOnline;
  }

  _emitStatus(status, text) {
    this.status = status;
    this.statusText = text;
    this.onStatus({
      status,
      text,
      role: this.role,
      mySlot: this.mySlot,
      roomCode: this.roomCode,
      playerCount: this.playerCount,
      maxPlayers: MAX_ONLINE_PLAYERS,
      activeSlots: this.activeSlots,
      isOnline: this.isOnline,
    });
  }

  _refreshHostStatus() {
    const count = this.activeSlots.length;
    if (count <= 1) {
      this._emitStatus('waiting', `Room ${this.roomCode} is open (1 / ${MAX_ONLINE_PLAYERS})! Share the code or invite link.`);
    } else {
      const slotsLabel = this.activeSlots.map((s) => `P${s}`).join(', ');
      this._emitStatus('connected', `Room ${this.roomCode}: ${count} / ${MAX_ONLINE_PLAYERS} players (${slotsLabel})! Ready to start.`);
    }
  }

  _findSlotByGuestId(guestId) {
    for (const [slot, info] of this.guests.entries()) {
      if (info.id === guestId) return slot;
    }
    return null;
  }

  hostRoom(customCode = '') {
    const rawTrimmed = String(customCode || '').trim();
    const cleaned = normalizeRoomCode(rawTrimmed);
    if (rawTrimmed && cleaned.length < 2) {
      this._emitStatus('error', 'Pick a room code with at least 2 letters or numbers (or leave blank for a random code).');
      return;
    }
    this.disconnect(true);
    const code = cleaned || generateRoomCode();
    this.role = 'host';
    this.mySlot = 1;
    this.roomCode = code;
    this._emitStatus('connecting', `Creating room ${code}...`);

    this.client = new MiniMqttClient({
      onConnect: () => {
        this.client.subscribe(this._toHostTopic);
        this._refreshHostStatus();

        // Host heartbeat + stale-guest cleanup (12s timeout)
        this._timers.push(setInterval(() => {
          if (!this.client?.connected) return;
          this.client.publish(this._fromHostTopic, {
            type: 'hostHeartbeat',
            playerCount: this.playerCount,
            activeSlots: this.activeSlots,
          });
          const now = Date.now();
          let removedAny = false;
          for (const [slot, info] of this.guests.entries()) {
            if (now - info.lastSeen > 12000) {
              this.guests.delete(slot);
              this.onGuestLeave(slot);
              removedAny = true;
            }
          }
          if (removedAny) {
            this._refreshHostStatus();
            this.broadcast({ type: 'roomRoster', playerCount: this.playerCount, activeSlots: this.activeSlots });
            if (this.guests.size === 0) this.onDisconnect();
          }
        }, 2500));
      },
      onMessage: (_topic, msg) => {
        if (!msg || typeof msg !== 'object' || !msg.from) return;
        const guestId = msg.from;
        let slot = this._findSlotByGuestId(guestId);

        if (msg.type === 'join') {
          if (!slot) {
            for (let s = 2; s <= MAX_ONLINE_PLAYERS; s++) {
              if (!this.guests.has(s)) {
                slot = s;
                break;
              }
            }
            if (!slot) {
              this.broadcast({ type: 'full', to: guestId, maxPlayers: MAX_ONLINE_PLAYERS });
              return;
            }
            this.guests.set(slot, { id: guestId, lastSeen: Date.now() });
          } else {
            this.guests.get(slot).lastSeen = Date.now();
          }
          this.broadcast({
            type: 'welcome',
            to: guestId,
            slot,
            playerCount: this.playerCount,
            activeSlots: this.activeSlots,
          });
          this._refreshHostStatus();
          this.broadcast({
            type: 'roomRoster',
            playerCount: this.playerCount,
            activeSlots: this.activeSlots,
          });
          return;
        }

        if (!slot) return;
        this.guests.get(slot).lastSeen = Date.now();

        if (msg.type === 'leave') {
          this.guests.delete(slot);
          this.onGuestLeave(slot);
          this._refreshHostStatus();
          this.broadcast({ type: 'roomRoster', playerCount: this.playerCount, activeSlots: this.activeSlots });
          if (this.guests.size === 0) this.onDisconnect();
          return;
        }
        if (msg.type === 'ping') return;

        this.onMessage(msg, slot);
      },
      onClose: () => {
        if (this.role === 'host') {
          this._emitStatus('error', 'Online relay disconnected. Click Create Online Room to reopen.');
        }
      },
      onError: (err) => {
        this._emitStatus('error', err.message || 'Could not start online room.');
      },
    });
    this.client.connect(0);
  }

  joinRoom(rawCode) {
    const code = normalizeRoomCode(rawCode);
    if (!code || code.length < 2) {
      this._emitStatus('error', 'Please enter a valid room code (like PIZZA or FOOD-4821).');
      return;
    }

    this.disconnect(true);
    this.role = 'guest';
    this.mySlot = 2;
    this.roomCode = code;
    this.knownPlayerCount = 2;
    this._lastHostSeen = Date.now();
    this._emitStatus('connecting', `Joining room ${code}...`);

    this.client = new MiniMqttClient({
      onConnect: () => {
        this.client.subscribe(this._fromHostTopic);
        const sendJoin = () => {
          if (this.client?.connected) {
            this.client.publish(this._toHostTopic, { type: 'join', from: this.myId });
          }
        };
        // Send join right away and retry every 1s until Host replies
        setTimeout(sendJoin, 120);
        const retryId = setInterval(() => {
          if (this.status === 'connected') {
            clearInterval(retryId);
            return;
          }
          sendJoin();
        }, 1000);
        this._timers.push(retryId);

        // Timeout if no Host responds within 10s
        this._timers.push(setTimeout(() => {
          if (this.status === 'connecting') {
            this.disconnect(true);
            this._emitStatus('error', `Room ${code} was not found. Make sure the Host clicked "Create Online Room" first!`);
          }
        }, 10000));

        // Guest keepalive ping + host-dropout check
        this._timers.push(setInterval(() => {
          if (this.status !== 'connected' || !this.client?.connected) return;
          this.client.publish(this._toHostTopic, { type: 'ping', from: this.myId });
          if (Date.now() - this._lastHostSeen > 12000) {
            this.disconnect(true);
            this._emitStatus('offline', 'Host disconnected from the room.');
            this.onDisconnect();
          }
        }, 3000));
      },
      onMessage: (_topic, msg) => {
        if (!msg || typeof msg !== 'object') return;
        if (msg.to && msg.to !== this.myId) return;
        this._lastHostSeen = Date.now();

        if (msg.type === 'full') {
          this.disconnect(true);
          this._emitStatus('error', `Room is full (${msg.maxPlayers || MAX_ONLINE_PLAYERS} / ${MAX_ONLINE_PLAYERS} players)!`);
          return;
        }
        if (msg.type === 'hostLeft') {
          const wasConnected = this.status === 'connected';
          this.disconnect(true);
          this._emitStatus('offline', 'Host closed the online room.');
          if (wasConnected) this.onDisconnect();
          return;
        }
        if (msg.type === 'welcome') {
          this.mySlot = msg.slot || 2;
          this.knownPlayerCount = msg.playerCount || 2;
          this._emitStatus(
            'connected',
            `Connected to ${this.roomCode} as Player ${this.mySlot} (${this.knownPlayerCount} / ${MAX_ONLINE_PLAYERS} players)! Waiting for Host.`
          );
          this.onMessage(msg, 1);
          return;
        }
        if (msg.type === 'roomRoster' || msg.type === 'hostHeartbeat') {
          if (this.status === 'connected' && msg.playerCount && msg.playerCount !== this.knownPlayerCount) {
            this.knownPlayerCount = msg.playerCount;
            this._emitStatus(
              'connected',
              `Connected to ${this.roomCode} as Player ${this.mySlot} (${this.knownPlayerCount} / ${MAX_ONLINE_PLAYERS} players)!`
            );
          }
          return;
        }
        if (this.status === 'connected') {
          this.onMessage(msg, 1);
        }
      },
      onClose: () => {
        const wasConnected = this.status === 'connected';
        this.disconnect(true);
        this._emitStatus('offline', 'Disconnected from online room.');
        if (wasConnected) this.onDisconnect();
      },
      onError: (err) => {
        this._emitStatus('error', err.message || 'Could not join online room.');
      },
    });
    this.client.connect(0);
  }

  broadcast(msg) {
    if (this.client && this.client.connected && this.roomCode) {
      this.client.publish(this._fromHostTopic, msg);
    }
  }

  send(msg) {
    if (!this.client || !this.client.connected || !this.roomCode) return;
    if (this.role === 'host') {
      this.client.publish(this._fromHostTopic, msg);
    } else if (this.role === 'guest') {
      this.client.publish(this._toHostTopic, { ...msg, from: this.myId });
    }
  }

  disconnect(silent = false) {
    const wasOnline = this.isOnline;
    if (this.client && this.client.connected && this.roomCode) {
      if (this.role === 'host') {
        this.client.publish(this._fromHostTopic, { type: 'hostLeft' });
      } else if (this.role === 'guest') {
        this.client.publish(this._toHostTopic, { type: 'leave', from: this.myId });
      }
    }
    this._clearTimers();
    if (this.client) {
      this.client.close();
      this.client = null;
    }
    this.guests.clear();
    this.role = null;
    this.mySlot = 1;
    this.roomCode = '';
    this.knownPlayerCount = 1;
    if (!silent) {
      this._emitStatus('offline', 'Not connected to an online room.');
      if (wasOnline) this.onDisconnect();
    }
  }
}
